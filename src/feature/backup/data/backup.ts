import type { Snapshot, Store } from '../../../shared/data/store';
import { localDay } from '../../../shared/domain/money';
export interface BackupDevice {
  encryptBackup(text: string, password: string): Promise<string>;
  decryptBackup(text: string, password: string): Promise<string>;
  saveTextFile(name: string, mime: string, text: string): Promise<boolean>;
}
export function backupPassword(password: string, confirmation: string) {
  if (password.length < 8 || password.length > 128) {
    throw new Error('Kata sandi backup harus 8–128 karakter.');
  }
  if (password !== confirmation) {
    throw new Error('Konfirmasi kata sandi tidak sama.');
  }
}
export function backupDue(last: string, today: string) {
  return !last || last.slice(0, 10) !== today;
}
export function backupSummary(snapshot: Snapshot) {
  return {
    createdAt: snapshot.createdAt,
    storeName: String(snapshot.tables.settings.find((r) => r.key === 'storeName')?.value ?? 'Toko'),
    products: snapshot.tables.products.length,
    customers: snapshot.tables.customers.length,
    sales: snapshot.tables.sales.length,
    payments: snapshot.tables.payments.length,
  };
}
export async function saveBackup(
  store: Store,
  device: BackupDevice,
  password: string,
  name: string,
) {
  store.assertConsistent();
  const snapshot = store.snapshot();
  const encrypted = await device.encryptBackup(JSON.stringify(snapshot), password);
  return device.saveTextFile(name, 'application/json', encrypted);
}
export function hasStoreData(store: Store) {
  return !!store.db.getFirstSync<{ found: number }>(
    'SELECT (EXISTS(SELECT 1 FROM products) OR EXISTS(SELECT 1 FROM customers) OR EXISTS(SELECT 1 FROM sales) OR EXISTS(SELECT 1 FROM payments)) found',
  )?.found;
}
export async function restoreBackup(
  store: Store,
  device: BackupDevice,
  snapshot: Snapshot,
  safetyPassword: string,
  name: string,
) {
  // The modal keeps writes blocked while the safety snapshot is exported and verified.
  if (hasStoreData(store) && !(await saveBackup(store, device, safetyPassword, name))) {
    return false;
  }
  const now = store.clock();
  const overrides: Record<string, string> = {
    lastBackupAt: snapshot.createdAt,
    lastBackupDay: localDay(new Date(snapshot.createdAt)),
    lastRestoreAt: now.toISOString(),
    printerAddress: '',
    printerName: '',
  };
  const settings = [
    ...snapshot.tables.settings.filter((row) => !Object.hasOwn(overrides, String(row.key))),
    ...Object.entries(overrides).map(([key, value]) => ({ key, value })),
  ];
  store.replaceSnapshot({ ...snapshot, tables: { ...snapshot.tables, settings } });
  return true;
}
