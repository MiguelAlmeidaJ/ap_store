import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
if (existsSync('.env')) process.loadEnvFile('.env');
const child = spawn(process.execPath, [resolve('node_modules/turbo/bin/turbo'), 'dev', '--env-mode=loose'], { stdio: 'inherit', env: process.env });
child.on('error', error => { console.error(error.message); process.exitCode = 1; });
child.on('exit', code => { process.exitCode = code ?? 1; });
for (const signal of ['SIGINT', 'SIGTERM']) process.once(signal, () => { if (child.exitCode === null) child.kill(signal); });
