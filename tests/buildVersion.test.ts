import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { nextBuildVersion } from '../scripts/build-version.mjs';
test('build number increases without changing semantic version and concurrent reservations fail safely', () => {
  const root = mkdtempSync(join(tmpdir(), 'pos-version-'));
  try {
    mkdirSync(join(root, 'android'));
    writeFileSync(join(root, 'package.json'), JSON.stringify({ version: '1.0.0' }));
    const path = join(root, 'android/build-version.json');
    writeFileSync(path, JSON.stringify({ versionCode: 1 }));
    assert.deepEqual(nextBuildVersion(root), { versionName: '1.0.0', versionCode: 2 });
    assert.deepEqual(nextBuildVersion(root), { versionName: '1.0.0', versionCode: 3 });
    writeFileSync(`${path}.lock`, '');
    assert.throws(() => nextBuildVersion(root));
    assert.equal(JSON.parse(readFileSync(path, 'utf8')).versionCode, 3);
    rmSync(`${path}.lock`);
    for (const code of [0, 1.5, 2100000000, '3']) {
      writeFileSync(path, JSON.stringify({ versionCode: code }));
      assert.throws(() => nextBuildVersion(root));
      assert.equal(existsSync(`${path}.lock`), false);
    }
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
