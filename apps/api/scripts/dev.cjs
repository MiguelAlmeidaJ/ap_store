const ts = require('typescript');
const { spawn } = require('node:child_process');
const path = require('node:path');
let server;
let stopping = false;
let restarting = Promise.resolve();
function stop() {
  const child = server;
  server = undefined;
  if (!child || child.exitCode !== null || child.signalCode !== null) return Promise.resolve();
  return new Promise(resolve => {
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
    child.once('exit', () => { clearTimeout(timer); resolve(); });
    child.kill('SIGTERM');
  });
}
function restart() {
  restarting = restarting.then(async () => {
    await stop();
    if (stopping) return;
    server = spawn(process.execPath, [path.resolve('dist/main.js')], { stdio: 'inherit', env: process.env });
    server.on('error', err => console.error('API process error:', err.code));
  });
}
const host = ts.createWatchCompilerHost('tsconfig.json', { noEmitOnError: true }, ts.sys, ts.createSemanticDiagnosticsBuilderProgram,
  d => console.error(ts.flattenDiagnosticMessageText(d.messageText, '\n')),
  d => console.log(ts.flattenDiagnosticMessageText(d.messageText, '\n')));
const original = host.afterProgramCreate;
host.afterProgramCreate = builder => {
  original?.(builder);
  const errors = ts.getPreEmitDiagnostics(builder.getProgram()).filter(d => d.category === ts.DiagnosticCategory.Error);
  if (!errors.length) restart();
};
const watcher = ts.createWatchProgram(host);
async function shutdown() {
  if (stopping) return;
  stopping = true;
  watcher.close();
  await restarting;
  await stop();
}
process.once('SIGINT', () => void shutdown());
process.once('SIGTERM', () => void shutdown());
