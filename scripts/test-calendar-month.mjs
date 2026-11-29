import {build} from 'esbuild';
import {spawnSync} from 'node:child_process';
await build({entryPoints:['tests/calendar-month.test.ts'],outfile:'dist/calendar-month-check.mjs',bundle:true,platform:'node',format:'esm',packages:'external'});
const result=spawnSync(process.execPath,['--test','dist/calendar-month-check.mjs'],{stdio:'inherit'});process.exitCode=result.status??1;
