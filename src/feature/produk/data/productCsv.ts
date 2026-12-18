import type { Store } from '../../../shared/data/store';
import { nominal, required } from '../../../shared/domain/money';
import type { Product } from '../../../shared/domain/types';

import { csv, parseCsv } from '../../../shared/domain/csvFormat';
import { validateProductPhoto } from '../domain/productPhoto';

const legacyHeaders = ['kode_produk', 'nama', 'kategori', 'barcode', 'satuan', 'harga_jual'];
const headers = [...legacyHeaders, 'foto'];
export const MAX_PRODUCT_CSV_BYTES = 32 * 1024 * 1024;
type ImportedProduct = Omit<Product, 'id'> & { photo?: string };

export const productCsv = (
  products: Product[],
  photoForProduct: (id: string) => string = () => '',
) =>
  csv([
    headers,
    ...products.map((p) => [
      p.code,
      p.name,
      p.category,
      p.barcode ?? '',
      p.unit,
      p.price,
      photoForProduct(p.id),
    ]),
  ]);
export const templateCsv = () =>
  csv([headers, ['CONTOH-001', 'Produk contoh', 'Umum', '', 'pcs', 10000, '']]);
export type ProductPreview = {
  products: ImportedProduct[];
  errors: string[];
  added: number;
  updated: number;
};
export function previewProducts(text: string, existing: Product[]): ProductPreview {
  const rows = parseCsv(text, MAX_PRODUCT_CSV_BYTES);
  const errors: string[] = [];
  const products: ImportedProduct[] = [];
  const columns = rows.shift()?.join(',');
  const withPhoto = columns === headers.join(',');
  if (!withPhoto && columns !== legacyHeaders.join(',')) {
    throw new Error('Kolom CSV tidak sesuai template.');
  }
  const codes = new Set<string>();
  for (const [i, row] of rows.entries()) {
    try {
      if (row.length !== (withPhoto ? headers.length : legacyHeaders.length)) {
        throw new Error('Jumlah kolom tidak sesuai.');
      }
      const [code, name, category, barcode, unit, price, photoCell = ''] = row;
      const photo = photoCell.trim();
      validateProductPhoto(photo);
      const p = {
        code: required(code, 'Kode'),
        name: required(name, 'Nama'),
        category: required(category, 'Kategori'),
        barcode: barcode.trim() || required(code, 'Kode'),
        unit: required(unit, 'Satuan', 40),
        price: nominal(price),
        active: 1,
        ...(photo ? { photo } : {}),
      };
      if (codes.has(p.code)) {
        throw new Error('Kode berulang dalam file.');
      }
      if (p.barcode && p.barcode.length > 100) {
        throw new Error('Barcode terlalu panjang.');
      }
      codes.add(p.code);
      products.push(p);
    } catch (e) {
      errors.push(`Baris ${i + 2}: ${(e as Error).message}`);
    }
  }
  const merged = new Map(existing.map((p) => [p.code, p]));
  for (const p of products) {
    merged.set(p.code, { ...p, id: merged.get(p.code)?.id ?? p.code });
  }
  const barcodes = new Set<string>();
  for (const p of merged.values()) {
    if (p.barcode) {
      if (barcodes.has(p.barcode)) {
        errors.push(`Barcode ${p.barcode} dipakai lebih dari satu produk.`);
      }
      barcodes.add(p.barcode);
    }
  }
  if (!rows.length) {
    errors.push('CSV tidak memiliki produk.');
  }
  const existingCodes = new Set(existing.map((p) => p.code));
  const updated = products.filter((p) => existingCodes.has(p.code)).length;
  return { products, errors, updated, added: products.length - updated };
}
export function importProducts(store: Store, text: string) {
  store.db.withTransactionSync(() => {
    const existing = store.products('', true);
    const preview = previewProducts(text, existing);
    const existingByCode = new Map(existing.map((p) => [p.code, p]));
    if (preview.errors.length) {
      throw new Error(preview.errors.join('\n'));
    }
    for (const p of preview.products) {
      store.db.runSync('UPDATE products SET barcode=NULL WHERE code=?', p.code);
    }
    for (const p of preview.products) {
      store.addCategory(p.category);
      store.addUnit(p.unit);
      const id = existingByCode.get(p.code)?.id ?? store.id();
      store.db.runSync(
        `INSERT INTO products VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(code) DO UPDATE SET name=excluded.name,category=excluded.category,barcode=excluded.barcode,unit=excluded.unit,price=excluded.price`,
        id,
        p.code,
        p.name,
        p.category,
        p.barcode,
        p.unit,
        p.price,
        p.active,
      );
      if (p.photo) {
        store.setSetting(`productPhoto:${id}`, p.photo);
      }
    }
  });
}
