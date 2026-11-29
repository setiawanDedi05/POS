import {spawnSync} from 'node:child_process';
import {fileURLToPath, URL} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const mode=process.argv[2];
const native=mode==='run';
if(!['run','build','test','qa'].includes(mode)) throw new Error('Pilih run, build, test, atau qa.');
const result=spawnSync(native ? process.execPath : process.platform==='win32' ? 'gradlew.bat' : './gradlew',
  native ? ['node_modules/react-native/cli.js','run-android',...process.argv.slice(3)] : [mode==='test' ? ':app:testDebugUnitTest' : mode==='qa' ? ':app:assembleQa' : ':app:assembleDebug','--console=plain',...process.argv.slice(3)],
  {cwd:native ? root : `${root}android`,stdio:'inherit',env:{...process.env,NODE_BINARY:process.execPath}},
);
if(result.error) { process.stderr.write(`${result.error.message}\n`);process.exit(1); }
process.exit(result.status ?? 1);
