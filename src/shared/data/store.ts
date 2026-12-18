import { RETAIL_CATEGORIES } from '../../feature/produk/domain/categories';
import { productCodeBase, uniqueProductCode } from '../../feature/produk/domain/productCode';
import {
  MAX_PRODUCT_PHOTO_LENGTH,
  validateProductPhoto,
} from '../../feature/produk/domain/productPhoto';
import { productConflict } from '../../feature/produk/domain/productValidation';
import { RETAIL_UNITS } from '../../feature/produk/domain/units';
import { localDay, money, quantity, required } from '../domain/money';
import type {
  Allocation,
  CartItem,
  Customer,
  Method,
  Payment,
  PaymentAllocation,
  Product,
  Refund,
  Sale,
  SaleItem,
} from '../domain/types';
import { type DB, type Value, SCHEMA, SCHEMA_VERSION, TABLES, UNIT_SCHEMA } from './schema';

export type Snapshot = {
  format: 'POS-DATA';
  version: number;
  createdAt: string;
  tables: Record<string, Record<string, Value>[]>;
};
const saleSelect = `SELECT s.*, CASE WHEN s.cancelled_at IS NOT NULL THEN 0 ELSE s.total-COALESCE((SELECT SUM(a.amount) FROM allocations a WHERE a.sale_id=s.id AND a.reversed=0),0) END balance FROM sales s`;
const customerSelect = `SELECT c.*, COALESCE((SELECT SUM(s.total-COALESCE((SELECT SUM(a.amount) FROM allocations a WHERE a.sale_id=s.id AND a.reversed=0),0)) FROM sales s WHERE s.customer_id=c.id AND s.cancelled_at IS NULL),0) balance FROM customers c`;
const paymentSelect = `SELECT p.*, COALESCE((SELECT SUM(a.amount) FROM allocations a WHERE a.payment_id=p.id AND a.reversed=0),0) remaining FROM payments p`;
export class Store {
  constructor(
    readonly db: DB,
    readonly id: () => string,
    readonly clock = () => new Date(),
  ) {}
  init() {
    const version =
      this.db.getFirstSync<{ user_version: number }>('PRAGMA user_version')?.user_version ?? 0;
    if (version > SCHEMA_VERSION) {
      throw new Error('Database lebih baru dari aplikasi. Perbarui aplikasi terlebih dahulu.');
    }
    this.db.execSync('PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL; PRAGMA synchronous=FULL;');
    if (version < SCHEMA_VERSION) {
      this.db.withTransactionSync(() => {
        if (version === 0) {
          this.db.execSync(SCHEMA);
        }
        if (version < 2) {
          for (const name of RETAIL_CATEGORIES) {
            this.addCategory(name);
          }
        }
        if (version < 3) {
          this.addCategory('Rokok');
        }
        if (version < 4) {
          this.db.execSync(UNIT_SCHEMA);
          this.seedUnits();
        }
        this.db.execSync('PRAGMA user_version=4');
      });
    }
  }
  setting(key: string) {
    return (
      this.db.getFirstSync<{ value: string }>('SELECT value FROM settings WHERE key=?', key)
        ?.value ?? ''
    );
  }
  setSetting(key: string, value: string) {
    this.db.runSync(
      'INSERT INTO settings(key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value',
      key,
      value,
    );
  }
  productPhotoIds() {
    const prefix = 'productPhoto:';
    return new Set(
      this.db
        .getAllSync<{ key: string }>('SELECT key FROM settings WHERE key LIKE ?', `${prefix}%`)
        .map((row) => row.key.slice(prefix.length)),
    );
  }
  categories() {
    return this.db.getAllSync<{ name: string }>('SELECT name FROM categories ORDER BY name');
  }
  addCategory(name: string) {
    this.db.runSync('INSERT OR IGNORE INTO categories VALUES (?)', required(name, 'Kategori'));
  }
  units() {
    return this.db.getAllSync<{ name: string }>('SELECT name FROM units ORDER BY name');
  }
  addUnit(name: string) {
    this.db.runSync('INSERT OR IGNORE INTO units VALUES (?)', required(name, 'Satuan', 40));
  }
  private seedUnits() {
    for (const name of RETAIL_UNITS) {
      this.addUnit(name);
    }
    for (const row of this.db.getAllSync<{ unit: string }>('SELECT DISTINCT unit FROM products')) {
      this.addUnit(row.unit);
    }
  }
  nextProductCode(category: string, name: string, excludeId = '') {
    const base = productCodeBase(category, name);
    const codes = this.db.getAllSync<{ code: string }>(
      `SELECT code FROM products WHERE id!=? AND (code=? COLLATE NOCASE OR code LIKE ?)
      UNION SELECT barcode code FROM products WHERE id!=? AND (barcode=? COLLATE NOCASE OR barcode LIKE ?)`,
      excludeId,
      base,
      `${base}-%`,
      excludeId,
      base,
      `${base}-%`,
    );
    return uniqueProductCode(
      base,
      codes.map((p) => p.code),
    );
  }
  products(search = '', includeInactive = false, options: { includeCategory?: boolean } = {}) {
    return this.db.getAllSync<Product>(
      'SELECT * FROM products WHERE (active=1 OR ?=1) AND (name LIKE ? OR code LIKE ? OR barcode=? OR (?=1 AND category LIKE ?)) ORDER BY name,id',
      includeInactive ? 1 : 0,
      `%${search}%`,
      `%${search}%`,
      search,
      options.includeCategory ? 1 : 0,
      `%${search}%`,
    );
  }
  productsForBarcode(value: string) {
    return this.db.getAllSync<Product>(
      "SELECT * FROM products WHERE barcode=? OR (COALESCE(barcode,'')='' AND code=?)",
      value,
      value,
    );
  }
  saveProduct(input: Omit<Product, 'id'> & { id?: string }, photo?: string) {
    if (photo !== undefined) {
      validateProductPhoto(photo);
    }
    const product = {
      ...input,
      id: input.id || this.id(),
      code: input.code.trim(),
      name: required(input.name, 'Nama produk'),
      category: required(input.category, 'Kategori'),
      unit: required(input.unit, 'Satuan', 40),
      price: money(input.price),
      barcode: input.barcode?.trim() || null,
    };
    if (product.code) {
      required(product.code, 'Kode produk');
    }
    this.db.withTransactionSync(() => {
      const conflict = productConflict(this.products('', true), product);
      if (conflict) {
        throw new Error(conflict);
      }
      this.addCategory(product.category);
      this.addUnit(product.unit);
      if (!product.code) {
        product.code = this.nextProductCode(product.category, product.name, product.id);
      }
      if (!product.barcode) {
        product.barcode = product.code;
      }
      if (product.barcode.length > 100) {
        throw new Error(
          'Barcode maksimal 100 karakter. Isi barcode manual jika kode produk terlalu panjang.',
        );
      }
      this.db.runSync(
        `INSERT INTO products(id,code,name,category,barcode,unit,price,active) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET code=excluded.code,name=excluded.name,category=excluded.category,barcode=excluded.barcode,unit=excluded.unit,price=excluded.price,active=excluded.active`,
        product.id,
        product.code,
        product.name,
        product.category,
        product.barcode,
        product.unit,
        product.price,
        product.active,
      );
      if (photo !== undefined) {
        if (photo) {
          this.setSetting(`productPhoto:${product.id}`, photo);
        } else {
          this.db.runSync('DELETE FROM settings WHERE key=?', `productPhoto:${product.id}`);
        }
      }
    });
    return product.id;
  }
  productHasSales(id: string) {
    return !!this.db.getFirstSync<{ id: string }>(
      'SELECT id FROM sale_items WHERE product_id=? LIMIT 1',
      id,
    );
  }
  deleteProduct(id: string) {
    return this.db.withTransactionSync(() => {
      if (!this.db.getFirstSync<{ id: string }>('SELECT id FROM products WHERE id=?', id)) {
        throw new Error('Produk tidak ditemukan.');
      }
      const used = this.productHasSales(id);
      if (used) {
        this.db.runSync('UPDATE products SET active=0 WHERE id=?', id);
      } else {
        this.db.runSync('DELETE FROM products WHERE id=?', id);
        this.db.runSync('DELETE FROM settings WHERE key=?', `productPhoto:${id}`);
      }
    });
  }
  customers() {
    return this.db.getAllSync<Customer>(`${customerSelect} ORDER BY c.name,c.id`);
  }
  addCustomer(name: string) {
    const id = this.id();
    this.db.runSync('INSERT INTO customers VALUES (?,?,1)', id, required(name, 'Nama pelanggan'));
    return id;
  }
  sales(customerId?: string) {
    return this.db.getAllSync<Sale>(
      `${saleSelect}${customerId ? ' WHERE s.customer_id=?' : ''} ORDER BY s.created_at DESC,s.id DESC`,
      ...(customerId ? [customerId] : []),
    );
  }
  sale(id: string) {
    const sale = this.db.getFirstSync<Sale>(`${saleSelect} WHERE s.id=?`, id);
    if (!sale) {
      throw new Error('Transaksi tidak ditemukan.');
    }
    return sale;
  }
  items(id: string) {
    return this.db.getAllSync<SaleItem>(
      'SELECT * FROM sale_items WHERE sale_id=? ORDER BY rowid',
      id,
    );
  }
  payments(customerId?: string) {
    return this.db.getAllSync<Payment>(
      `${paymentSelect}${customerId ? ' WHERE p.customer_id=?' : ''} ORDER BY p.created_at DESC,p.id DESC`,
      ...(customerId ? [customerId] : []),
    );
  }
  payment(id: string) {
    const payment = this.db.getFirstSync<Payment>(`${paymentSelect} WHERE p.id=?`, id);
    if (!payment) {
      throw new Error('Pembayaran tidak ditemukan.');
    }
    return payment;
  }
  private paymentAllocations(column: 'sale_id' | 'payment_id', id: string) {
    return this.db.getAllSync<PaymentAllocation>(
      `SELECT a.*,s.number sale_number,s.customer_name,p.method,p.created_at,
      COALESCE(r.amount,0) refund_amount,r.method refund_method,r.created_at refund_at,r.reason refund_reason
      FROM allocations a JOIN payments p ON p.id=a.payment_id JOIN sales s ON s.id=a.sale_id LEFT JOIN refunds r ON r.allocation_id=a.id
      WHERE a.${column}=? ORDER BY s.created_at,s.id,p.created_at,p.id`,
      id,
    );
  }
  allocationsForSale(id: string) {
    return this.paymentAllocations('sale_id', id);
  }
  allocationsForPayment(id: string) {
    return this.paymentAllocations('payment_id', id);
  }
  saleCancellationPreview(id: string) {
    const sale = this.sale(id);
    return {
      refund: this.allocationsForSale(id)
        .filter((a) => !a.reversed)
        .reduce((sum, a) => sum + a.amount, 0),
      debt: sale.balance,
    };
  }
  checkout(
    key: string,
    cart: CartItem[],
    customerId: string | null,
    tendered: number,
    method: Method,
  ) {
    let result = '';
    this.db.withTransactionSync(() => {
      const old = this.db.getFirstSync<{ id: string }>(
        'SELECT id FROM sales WHERE operation_key=?',
        required(key, 'Identitas transaksi'),
      );
      if (old) {
        result = old.id;
        return;
      }
      if (!cart.length || cart.length > 500) {
        throw new Error('Keranjang harus berisi 1–500 baris.');
      }
      if (!['Tunai', 'Transfer', 'QRIS'].includes(method)) {
        throw new Error('Metode pembayaran tidak valid.');
      }
      const total = money(
        cart.reduce((sum, item) => sum + money(money(item.price) * quantity(item.qty)), 0),
      );
      money(tendered, true);
      if (method !== 'Tunai' && tendered > total) {
        throw new Error('Pembayaran non-tunai tidak boleh melebihi total.');
      }
      const paid = Math.min(tendered, total);
      if (paid < total && !customerId) {
        throw new Error('Pilih pelanggan untuk kasbon.');
      }
      const customer = customerId
        ? this.db.getFirstSync<{ name: string }>(
            'SELECT name FROM customers WHERE id=? AND active=1',
            customerId,
          )
        : null;
      if (customerId && !customer) {
        throw new Error('Pelanggan tidak ditemukan.');
      }
      const id = this.id();
      const now = this.clock();
      this.db.runSync(
        'INSERT INTO sales(id,operation_key,number,customer_id,customer_name,total,initial_paid,tendered,method,created_at,local_day,timezone) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)',
        id,
        key,
        `POS-${id}`,
        customerId,
        customer?.name ?? null,
        total,
        paid,
        tendered,
        method,
        now.toISOString(),
        localDay(now),
        Intl.DateTimeFormat().resolvedOptions().timeZone,
      );
      for (const item of cart) {
        let p: Product | null;
        if (item.productId) {
          p = this.db.getFirstSync<Product>(
            'SELECT * FROM products WHERE id=? AND active=1',
            item.productId,
          );
          if (!p || p.price !== item.price) {
            throw new Error('Produk atau harga berubah. Pilih ulang dari katalog.');
          }
        } else {
          const productId = this.id();
          const name = required(item.name, 'Nama produk custom');
          const category = required(item.category ?? 'Umum', 'Kategori');
          const code = this.nextProductCode(category, name);
          p = {
            id: productId,
            code,
            name,
            category,
            unit: required(item.unit, 'Satuan', 40),
            price: money(item.price),
            barcode: code,
            active: 1,
          };
          this.addCategory(category);
          this.addUnit(p.unit);
          this.db.runSync(
            'INSERT INTO products VALUES (?,?,?,?,?,?,?,?)',
            p.id,
            p.code,
            p.name,
            p.category,
            p.barcode,
            p.unit,
            p.price,
            p.active,
          );
        }
        this.db.runSync(
          'INSERT INTO sale_items VALUES (?,?,?,?,?,?,?,?,?)',
          this.id(),
          id,
          p.id,
          p.code,
          p.name,
          p.unit,
          item.price,
          item.qty,
          money(item.price * item.qty),
        );
      }
      if (paid > 0) {
        const paymentId = this.id();
        this.db.runSync(
          'INSERT INTO payments(id,operation_key,customer_id,sale_id,amount,method,note,created_at,local_day) VALUES (?,?,?,?,?,?,?,?,?)',
          paymentId,
          `checkout:${key}`,
          customerId,
          id,
          paid,
          method,
          'Pembayaran saat penjualan',
          now.toISOString(),
          localDay(now),
        );
        this.db.runSync(
          'INSERT INTO allocations VALUES (?,?,?,?,0)',
          this.id(),
          paymentId,
          id,
          paid,
        );
      }
      result = id;
    });
    return result;
  }
  payDebt(key: string, customerId: string, amount: number, method: Method, note: string) {
    let result = '';
    this.db.withTransactionSync(() => {
      const old = this.db.getFirstSync<{ id: string }>(
        'SELECT id FROM payments WHERE operation_key=?',
        required(key, 'Identitas pembayaran'),
      );
      if (old) {
        result = old.id;
        return;
      }
      money(amount);
      if (!['Tunai', 'Transfer', 'QRIS'].includes(method)) {
        throw new Error('Metode tidak valid.');
      }
      const debts = this.db
        .getAllSync<Sale>(
          `${saleSelect} WHERE s.customer_id=? AND s.cancelled_at IS NULL ORDER BY s.created_at,s.id`,
          customerId,
        )
        .filter((s) => s.balance > 0);
      if (amount > debts.reduce((sum, s) => sum + s.balance, 0)) {
        throw new Error('Pembayaran melebihi sisa kasbon.');
      }
      const id = this.id();
      const now = this.clock();
      this.db.runSync(
        'INSERT INTO payments(id,operation_key,customer_id,sale_id,amount,method,note,created_at,local_day) VALUES (?,?,?,NULL,?,?,?,?,?)',
        id,
        key,
        customerId,
        amount,
        method,
        note.trim().slice(0, 500),
        now.toISOString(),
        localDay(now),
      );
      let remaining = amount;
      for (const debt of debts) {
        if (!remaining) {
          break;
        }
        const applied = Math.min(remaining, debt.balance);
        this.db.runSync(
          'INSERT INTO allocations VALUES (?,?,?,?,0)',
          this.id(),
          id,
          debt.id,
          applied,
        );
        remaining -= applied;
      }
      result = id;
    });
    return result;
  }
  private reverse(allocations: Allocation[], reason: string, method: Method) {
    if (!['Tunai', 'Transfer', 'QRIS'].includes(method)) {
      throw new Error('Metode pengembalian tidak valid.');
    }
    const now = this.clock();
    for (const allocation of allocations) {
      this.db.runSync('UPDATE allocations SET reversed=1 WHERE id=? AND reversed=0', allocation.id);
      this.db.runSync(
        'INSERT INTO refunds VALUES (?,?,?,?,?,?,?)',
        this.id(),
        allocation.id,
        allocation.amount,
        method,
        reason,
        now.toISOString(),
        localDay(now),
      );
    }
  }
  cancelSale(
    id: string,
    reason: string,
    refundMethod: Method,
    expected?: { refund: number; debt: number },
  ) {
    this.db.withTransactionSync(() => {
      const sale = this.sale(id);
      if (sale.cancelled_at) {
        return;
      }
      const current = this.saleCancellationPreview(id);
      if (expected && (expected.refund !== current.refund || expected.debt !== current.debt)) {
        throw new Error('Data transaksi berubah. Periksa ulang nominal pengembalian dan kasbon.');
      }
      reason = required(reason, 'Alasan pembatalan', 500);
      this.reverse(
        this.db.getAllSync<Allocation>(
          'SELECT * FROM allocations WHERE sale_id=? AND reversed=0',
          id,
        ),
        reason,
        refundMethod,
      );
      const now = this.clock();
      this.db.runSync(
        'UPDATE sales SET cancelled_at=?,cancel_day=?,cancel_reason=? WHERE id=?',
        now.toISOString(),
        localDay(now),
        reason,
        id,
      );
    });
  }
  cancelPayment(id: string, reason: string, refundMethod: Method, expectedRemaining?: number) {
    this.db.withTransactionSync(() => {
      const p = this.payment(id);
      if (p.sale_id) {
        throw new Error('Batalkan penjualan untuk mengoreksi pembayaran awal.');
      }
      if (p.cancelled_at) {
        return;
      }
      if (expectedRemaining !== undefined && expectedRemaining !== p.remaining) {
        throw new Error('Data pembayaran berubah. Periksa ulang nominal pengembalian.');
      }
      reason = required(reason, 'Alasan pembatalan', 500);
      this.reverse(
        this.db.getAllSync<Allocation>(
          'SELECT * FROM allocations WHERE payment_id=? AND reversed=0',
          id,
        ),
        reason,
        refundMethod,
      );
      this.db.runSync(
        'UPDATE payments SET cancelled_at=?,cancel_reason=? WHERE id=?',
        this.clock().toISOString(),
        reason,
        id,
      );
    });
  }
  report(start: string, end: string) {
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(start) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(end) ||
      start > end ||
      Number.isNaN(Date.parse(start)) ||
      Number.isNaN(Date.parse(end))
    ) {
      throw new Error('Rentang tanggal tidak valid (YYYY-MM-DD).');
    }
    for (const day of [start, end]) {
      if (new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10) !== day) {
        throw new Error('Tanggal kalender tidak valid.');
      }
    }
    const sales = this.db.getAllSync<Sale>(
      `${saleSelect} WHERE s.local_day BETWEEN ? AND ? ORDER BY s.created_at DESC,s.id`,
      start,
      end,
    );
    const cancellations = this.db.getAllSync<Sale>(
      `${saleSelect} WHERE s.cancel_day BETWEEN ? AND ? ORDER BY s.cancelled_at DESC,s.id`,
      start,
      end,
    );
    const payments = this.db.getAllSync<Payment>(
      `${paymentSelect} WHERE p.local_day BETWEEN ? AND ? ORDER BY p.created_at DESC,p.id`,
      start,
      end,
    );
    const refunds = this.db.getAllSync<Refund & { sale_id: string; payment_id: string }>(
      'SELECT r.*,a.sale_id,a.payment_id FROM refunds r JOIN allocations a ON a.id=r.allocation_id WHERE r.local_day BETWEEN ? AND ? ORDER BY r.created_at',
      start,
      end,
    );
    const items = this.db.getAllSync<SaleItem>(
      'SELECT i.* FROM sale_items i JOIN sales s ON s.id=i.sale_id WHERE s.local_day BETWEEN ? AND ? ORDER BY s.created_at,s.id,i.rowid',
      start,
      end,
    );
    const customers = this.customers();
    return {
      sales,
      cancellations,
      payments,
      refunds,
      items,
      customers,
      gross: sales.reduce((n, s) => n + s.total, 0),
      received: payments.reduce((n, p) => n + p.amount, 0),
      returned: refunds.reduce((n, r) => n + r.amount, 0),
      cancelled: cancellations.reduce((n, s) => n + s.total, 0),
      debt: customers.reduce((n, c) => n + c.balance, 0),
    };
  }
  snapshot(): Snapshot {
    const tables: Snapshot['tables'] = {};
    this.db.withTransactionSync(() => {
      for (const table of Object.keys(TABLES)) {
        tables[table] = this.db.getAllSync(`SELECT * FROM ${table}`);
      }
    });
    return {
      format: 'POS-DATA',
      version: SCHEMA_VERSION,
      createdAt: this.clock().toISOString(),
      tables,
    };
  }
  replaceSnapshot(input: unknown) {
    const data = validateSnapshot(input);
    this.db.withTransactionSync(() => {
      for (const table of Object.keys(TABLES).reverse()) {
        this.db.execSync(`DELETE FROM ${table}`);
      }
      for (const [table, columns] of Object.entries(TABLES)) {
        for (const row of data.tables[table]) {
          this.db.runSync(
            `INSERT INTO ${table}(${columns.join(',')}) VALUES (${columns.map(() => '?').join(',')})`,
            ...columns.map((c) => row[c]),
          );
        }
      }
      if (data.version === 1) {
        for (const name of RETAIL_CATEGORIES) {
          this.addCategory(name);
        }
      }
      if (data.version < 3) {
        this.addCategory('Rokok');
      }
      if (data.version < 4) {
        this.seedUnits();
      }
      this.assertConsistent();
    });
  }
  assertConsistent() {
    if (this.db.getAllSync('PRAGMA foreign_key_check').length) {
      throw new Error('Relasi data backup tidak valid.');
    }
    const integrity = this.db.getFirstSync<{ integrity_check: string }>('PRAGMA integrity_check');
    if (integrity?.integrity_check !== 'ok') {
      throw new Error('Integritas database tidak valid.');
    }
    const badSales = this.db
      .getFirstSync(`SELECT s.id FROM sales s WHERE s.total != COALESCE((SELECT SUM(i.subtotal) FROM sale_items i WHERE i.sale_id=s.id),0)
      OR s.initial_paid != COALESCE((SELECT SUM(p.amount) FROM payments p WHERE p.sale_id=s.id),0)
      OR (s.cancelled_at IS NULL AND s.total < COALESCE((SELECT SUM(a.amount) FROM allocations a WHERE a.sale_id=s.id AND a.reversed=0),0))
      OR (s.cancelled_at IS NOT NULL AND EXISTS(SELECT 1 FROM allocations a WHERE a.sale_id=s.id AND a.reversed=0))
      OR (s.customer_id IS NULL AND s.cancelled_at IS NULL AND s.total != COALESCE((SELECT SUM(a.amount) FROM allocations a WHERE a.sale_id=s.id AND a.reversed=0),0))
      OR ((s.cancelled_at IS NULL) != (s.cancel_day IS NULL)) OR ((s.cancelled_at IS NULL) != (s.cancel_reason IS NULL)) LIMIT 1`);
    const badPayments = this.db
      .getFirstSync(`SELECT p.id FROM payments p WHERE p.amount != COALESCE((SELECT SUM(a.amount) FROM allocations a WHERE a.payment_id=p.id),0)
      OR ((p.cancelled_at IS NULL) != (p.cancel_reason IS NULL))
      OR (p.cancelled_at IS NOT NULL AND EXISTS(SELECT 1 FROM allocations a WHERE a.payment_id=p.id AND a.reversed=0)) LIMIT 1`);
    const badAllocations = this.db
      .getFirstSync(`SELECT a.id FROM allocations a JOIN sales s ON s.id=a.sale_id JOIN payments p ON p.id=a.payment_id
      WHERE (p.sale_id IS NOT NULL AND p.sale_id!=s.id) OR (p.sale_id IS NULL AND (p.customer_id IS NULL OR s.customer_id IS NULL OR p.customer_id!=s.customer_id))
      OR a.reversed != EXISTS(SELECT 1 FROM refunds r WHERE r.allocation_id=a.id AND r.amount=a.amount) LIMIT 1`);
    const badUnits = this.db.getFirstSync(
      'SELECT id FROM products WHERE unit NOT IN (SELECT name FROM units) LIMIT 1',
    );
    if (
      badSales ||
      badPayments ||
      badAllocations ||
      badUnits ||
      this.customers().some((c) => c.balance < 0)
    ) {
      throw new Error('Perhitungan atau referensi data backup tidak konsisten.');
    }
  }
}
export function validateSnapshot(value: unknown): Snapshot {
  if (!value || typeof value !== 'object') {
    throw new Error('Format backup tidak valid.');
  }
  const source = value as Snapshot;
  if (
    source.format !== 'POS-DATA' ||
    ![1, 2, 3, SCHEMA_VERSION].includes(source.version) ||
    !source.tables ||
    typeof source.createdAt !== 'string' ||
    source.createdAt.length > 64 ||
    Number.isNaN(Date.parse(source.createdAt))
  ) {
    throw new Error('Format atau versi backup tidak didukung.');
  }
  const expectedTables = Object.keys(TABLES).filter(
    (table) => source.version >= 4 || table !== 'units',
  );
  if (
    Object.keys(source.tables).length !== expectedTables.length ||
    expectedTables.some((table) => !Object.prototype.hasOwnProperty.call(source.tables, table))
  ) {
    throw new Error('Tabel backup tidak lengkap.');
  }
  const data: Snapshot = {
    ...source,
    tables: { ...source.tables, ...(source.version < 4 ? { units: [] } : {}) },
  };
  const numeric = new Set([
    'active',
    'price',
    'total',
    'initial_paid',
    'tendered',
    'qty',
    'subtotal',
    'amount',
    'reversed',
  ]);
  const nullable = new Set([
    'products.barcode',
    'sales.customer_id',
    'sales.customer_name',
    'sales.cancelled_at',
    'sales.cancel_day',
    'sales.cancel_reason',
    'payments.customer_id',
    'payments.sale_id',
    'payments.cancelled_at',
    'payments.cancel_reason',
  ]);
  let rows = 0;
  for (const [table, columns] of Object.entries(TABLES)) {
    const records = data.tables[table];
    if (!Array.isArray(records) || (rows += records.length) > 100_000) {
      throw new Error('Jumlah data backup tidak valid atau terlalu besar.');
    }
    for (const row of records) {
      if (!row || typeof row !== 'object' || Object.keys(row).length !== columns.length) {
        throw new Error('Baris backup tidak valid.');
      }
      for (const column of columns) {
        const v = row[column];
        if (v === null) {
          if (!nullable.has(`${table}.${column}`)) {
            throw new Error('Kolom wajib backup kosong.');
          }
        } else if (numeric.has(column)) {
          if (
            typeof v !== 'number' ||
            !Number.isSafeInteger(v) ||
            Math.abs(v) > 1_000_000_000_000
          ) {
            throw new Error('Angka backup tidak valid.');
          }
        } else {
          if (typeof v !== 'string') {
            throw new Error('Teks backup tidak valid.');
          }
          const isProductPhoto =
            table === 'settings' &&
            column === 'value' &&
            typeof row.key === 'string' &&
            row.key.startsWith('productPhoto:');
          if (isProductPhoto) {
            validateProductPhoto(v);
          }
          const max =
            column === 'value'
              ? isProductPhoto
                ? MAX_PRODUCT_PHOTO_LENGTH
                : 2000
              : column === 'note' || column.endsWith('reason')
                ? 500
                : column === 'barcode'
                  ? 100
                  : column === 'unit' || table === 'units'
                    ? 40
                    : 160;
          if (v.length > max) {
            throw new Error('Teks backup terlalu panjang.');
          }
          if (column !== 'value' && column !== 'note' && !v.trim()) {
            throw new Error('Teks wajib backup kosong.');
          }
        }
        if (
          column.endsWith('_day') &&
          v !== null &&
          (typeof v !== 'string' ||
            !/^\d{4}-\d{2}-\d{2}$/.test(v) ||
            Number.isNaN(Date.parse(v)) ||
            new Date(v + 'T00:00:00Z').toISOString().slice(0, 10) !== v)
        ) {
          throw new Error('Tanggal backup tidak valid.');
        }
        if (
          column.endsWith('_at') &&
          v !== null &&
          (typeof v !== 'string' || Number.isNaN(Date.parse(v)))
        ) {
          throw new Error('Waktu backup tidak valid.');
        }
      }
    }
  }
  return data;
}
