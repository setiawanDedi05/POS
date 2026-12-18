import { open, type DB as NativeDB } from '@op-engineering/op-sqlite';
import Device from '../adapters/PosDevice';
import type { DB, Value } from './schema';
import { Store } from './store';

export function adaptDatabase(native: NativeDB): DB {
  return {
    // Scripts here are static schema statements, never SQL assembled from input.
    execSync: (sql) => {
      for (const statement of sql.split(';')) {
        if (statement.trim()) {
          native.executeSync(statement);
        }
      }
    },
    runSync: (sql, ...params: Value[]) => native.executeSync(sql, params),
    getAllSync: <T>(sql: string, ...params: Value[]) => native.executeSync(sql, params).rows as T[],
    getFirstSync: <T>(sql: string, ...params: Value[]) =>
      (native.executeSync(sql, params).rows[0] as T | undefined) ?? null,
    withTransactionSync: (task) => {
      native.executeSync('BEGIN IMMEDIATE');
      try {
        task();
        native.executeSync('COMMIT');
      } catch (error) {
        native.executeSync('ROLLBACK');
        throw error;
      }
    },
  };
}
let instance: Store | undefined;
export function database() {
  if (!instance) {
    const native = open({ name: 'pos.sqlite' });
    const store = new Store(adaptDatabase(native), () => Device.newId());
    try {
      store.init();
      instance = store;
    } catch (error) {
      native.close();
      throw error;
    }
  }
  return instance;
}
export function validateInStaging(snapshot: unknown) {
  const native = open({ name: 'validation', location: ':memory:' });
  try {
    const store = new Store(adaptDatabase(native), () => Device.newId());
    store.init();
    store.replaceSnapshot(snapshot);
    return store.snapshot();
  } finally {
    native.close();
  }
}
