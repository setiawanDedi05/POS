export const SCHEMA_VERSION = 4;
export const UNIT_SCHEMA =
  'CREATE TABLE IF NOT EXISTS units (name TEXT PRIMARY KEY CHECK(length(trim(name))>0 AND length(name)<=40)); CREATE INDEX IF NOT EXISTS sales_cancel_day ON sales(cancel_day); CREATE INDEX IF NOT EXISTS sale_items_sale ON sale_items(sale_id);';
// Baseline v1; Store.init applies the incremental migrations after creation.
export const SCHEMA = `
PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS categories (name TEXT PRIMARY KEY CHECK(length(trim(name)) > 0));
INSERT OR IGNORE INTO categories VALUES ('Umum');
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, name TEXT NOT NULL CHECK(length(trim(name))>0),
 category TEXT NOT NULL REFERENCES categories(name), barcode TEXT UNIQUE, unit TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(typeof(price)='integer' AND price>0 AND price<=1000000000000), active INTEGER NOT NULL CHECK(active IN (0,1)));
CREATE TABLE IF NOT EXISTS customers (id TEXT PRIMARY KEY, name TEXT NOT NULL CHECK(length(trim(name))>0), active INTEGER NOT NULL CHECK(active IN (0,1)));
CREATE TABLE IF NOT EXISTS sales (
 id TEXT PRIMARY KEY, operation_key TEXT NOT NULL UNIQUE, number TEXT NOT NULL UNIQUE,
 customer_id TEXT REFERENCES customers(id), customer_name TEXT, total INTEGER NOT NULL CHECK(typeof(total)='integer' AND total>0 AND total<=1000000000000),
 initial_paid INTEGER NOT NULL CHECK(typeof(initial_paid)='integer' AND initial_paid>=0 AND initial_paid<=total),
 tendered INTEGER NOT NULL CHECK(typeof(tendered)='integer' AND tendered>=initial_paid), method TEXT NOT NULL CHECK(method IN ('Tunai','Transfer','QRIS')),
 created_at TEXT NOT NULL, local_day TEXT NOT NULL, timezone TEXT NOT NULL,
 cancelled_at TEXT, cancel_day TEXT, cancel_reason TEXT,
 CHECK(initial_paid=total OR customer_id IS NOT NULL));
CREATE TABLE IF NOT EXISTS sale_items (
 id TEXT PRIMARY KEY, sale_id TEXT NOT NULL REFERENCES sales(id), product_id TEXT NOT NULL REFERENCES products(id),
 code TEXT NOT NULL, name TEXT NOT NULL, unit TEXT NOT NULL,
 price INTEGER NOT NULL CHECK(typeof(price)='integer' AND price>0), qty INTEGER NOT NULL CHECK(typeof(qty)='integer' AND qty>0 AND qty<=1000000),
 subtotal INTEGER NOT NULL CHECK(typeof(subtotal)='integer' AND subtotal=price*qty AND subtotal<=1000000000000));
CREATE TABLE IF NOT EXISTS payments (
 id TEXT PRIMARY KEY, operation_key TEXT NOT NULL UNIQUE, customer_id TEXT REFERENCES customers(id), sale_id TEXT UNIQUE REFERENCES sales(id),
 amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount>0 AND amount<=1000000000000), method TEXT NOT NULL CHECK(method IN ('Tunai','Transfer','QRIS')),
 note TEXT NOT NULL, created_at TEXT NOT NULL, local_day TEXT NOT NULL, cancelled_at TEXT, cancel_reason TEXT);
CREATE TABLE IF NOT EXISTS allocations (
 id TEXT PRIMARY KEY, payment_id TEXT NOT NULL REFERENCES payments(id), sale_id TEXT NOT NULL REFERENCES sales(id),
 amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount>0), reversed INTEGER NOT NULL DEFAULT 0 CHECK(reversed IN (0,1)), UNIQUE(payment_id,sale_id));
CREATE TABLE IF NOT EXISTS refunds (
 id TEXT PRIMARY KEY, allocation_id TEXT NOT NULL UNIQUE REFERENCES allocations(id), amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount>0),
 method TEXT NOT NULL CHECK(method IN ('Tunai','Transfer','QRIS')), reason TEXT NOT NULL, created_at TEXT NOT NULL, local_day TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS sales_customer_time ON sales(customer_id,created_at,id);
CREATE INDEX IF NOT EXISTS sales_day ON sales(local_day);
CREATE INDEX IF NOT EXISTS allocations_sale ON allocations(sale_id);
CREATE INDEX IF NOT EXISTS payments_day ON payments(local_day);
PRAGMA user_version = 1;
`;
export type Value = string | number | null;
export interface DB {
  execSync(sql: string): void;
  runSync(sql: string, ...params: Value[]): unknown;
  getAllSync<T>(sql: string, ...params: Value[]): T[];
  getFirstSync<T>(sql: string, ...params: Value[]): T | null;
  withTransactionSync(task: () => void): void;
}
export const TABLES = {
  settings: ['key', 'value'],
  categories: ['name'],
  units: ['name'],
  products: ['id', 'code', 'name', 'category', 'barcode', 'unit', 'price', 'active'],
  customers: ['id', 'name', 'active'],
  sales: [
    'id',
    'operation_key',
    'number',
    'customer_id',
    'customer_name',
    'total',
    'initial_paid',
    'tendered',
    'method',
    'created_at',
    'local_day',
    'timezone',
    'cancelled_at',
    'cancel_day',
    'cancel_reason',
  ],
  sale_items: ['id', 'sale_id', 'product_id', 'code', 'name', 'unit', 'price', 'qty', 'subtotal'],
  payments: [
    'id',
    'operation_key',
    'customer_id',
    'sale_id',
    'amount',
    'method',
    'note',
    'created_at',
    'local_day',
    'cancelled_at',
    'cancel_reason',
  ],
  allocations: ['id', 'payment_id', 'sale_id', 'amount', 'reversed'],
  refunds: ['id', 'allocation_id', 'amount', 'method', 'reason', 'created_at', 'local_day'],
} as const;
