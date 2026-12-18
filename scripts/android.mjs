import { spawnSync } from 'node:child_process';
import { fileURLToPath, URL } from 'node:url';
import { nextBuildVersion } from './build-version.mjs';
const root = fileURLToPath(new URL('../', import.meta.url));
const mode = process.argv[2];
const native = mode === 'run';
if (!['run', 'build', 'test', 'qa'].includes(mode)) {
  throw new Error('Pilih run, build, test, atau qa.');
}
const extraArgs = process.argv.slice(3);
if (extraArgs.some((arg) => /^-PposVersion(Name|Code)(=|$)/.test(arg))) {
  throw new Error('Versi ditentukan otomatis oleh skrip build.');
}
const versionArgs = [];
if (mode === 'build' || mode === 'qa') {
  const version = nextBuildVersion(root);
  process.stdout.write(`Build Android ${version.versionName} (${version.versionCode})\n`);
  versionArgs.push(
    `-PposVersionName=${version.versionName}`,
    `-PposVersionCode=${version.versionCode}`,
  );
}
const result = spawnSync(
  native ? process.execPath : process.platform === 'win32' ? 'gradlew.bat' : './gradlew',
  native
    ? ['node_modules/react-native/cli.js', 'run-android', ...extraArgs]
    : [
        mode === 'test'
          ? ':app:testDebugUnitTest'
          : mode === 'qa'
            ? ':app:assembleQa'
            : ':app:assembleDebug',
        '--console=plain',
        ...versionArgs,
        ...extraArgs,
      ],
  {
    cwd: native ? root : `${root}android`,
    stdio: 'inherit',
    env: { ...process.env, NODE_BINARY: process.execPath },
  },
);
if (result.error) {
  process.stderr.write(`${result.error.message}\n`);
  process.exit(1);
}
process.exit(result.status ?? 1);
