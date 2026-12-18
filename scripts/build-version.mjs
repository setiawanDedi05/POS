import { readFileSync, writeFileSync, openSync, closeSync, unlinkSync } from 'node:fs';
import { join } from 'node:path';

export function nextBuildVersion(root) {
  const path = join(root, 'android/build-version.json');
  const lock = `${path}.lock`;
  const fd = openSync(lock, 'wx');
  try {
    const { version } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));
    const { versionCode } = JSON.parse(readFileSync(path, 'utf8'));
    if (!/^\d+\.\d+\.\d+$/.test(version)) {
      throw new Error('package.json version harus berformat x.y.z.');
    }
    if (!Number.isSafeInteger(versionCode) || versionCode < 1 || versionCode >= 2100000000) {
      throw new Error('Nomor build Android tidak valid atau mencapai batas.');
    }
    const next = versionCode + 1;
    writeFileSync(path, `${JSON.stringify({ versionCode: next }, null, 2)}\n`);
    return { versionName: version, versionCode: next };
  } finally {
    closeSync(fd);
    unlinkSync(lock);
  }
}
