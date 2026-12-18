import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
import { Store } from '../src/shared/data/store';
import type { DB, Value } from '../src/shared/data/schema';
const native = new DatabaseSync(process.argv[2]);
let writes = 0;
const db: DB = {
  execSync: (sql) => native.exec(sql),
  runSync: (sql, ...values: Value[]) => {
    if (++writes === 4) {
      process.exit(91);
    }
    return native.prepare(sql).run(...values);
  },
  getAllSync: <T>(sql: string, ...values: Value[]) => native.prepare(sql).all(...values) as T[],
  getFirstSync: <T>(sql: string, ...values: Value[]) =>
    (native.prepare(sql).get(...values) as T) ?? null,
  withTransactionSync: (task) => {
    native.exec('BEGIN IMMEDIATE');
    try {
      task();
      native.exec('COMMIT');
    } catch (e) {
      native.exec('ROLLBACK');
      throw e;
    }
  },
};
const store = new Store(db, randomUUID);
store.init();
store.replaceSnapshot(JSON.parse(readFileSync(process.argv[3], 'utf8')));
process.exit(92);
