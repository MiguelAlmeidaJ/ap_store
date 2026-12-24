const { spawn } = require('node:child_process');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const child = spawn(process.execPath, ['scripts/dev.mjs'], { env: { ...process.env, PORT: '3001', API_PORT: '3001' }, stdio: 'inherit', detached: true });
async function ready(url) {
  for (let i = 0; i < 90; i++) {
    if (child.exitCode !== null) throw Error('Development process stopped');
    try { if ((await fetch(url)).ok) return; } catch {}
    await new Promise(r => setTimeout(r, 1000));
  }
  throw Error('Development service did not start: ' + url);
}
(async () => {
  try {
    await Promise.all([ready('http://localhost:3001/api/v1/health'), ready('http://localhost:3000')]);
    assert.equal((await (await fetch('http://localhost:3001/api/v1/health')).json()).status, 'ok');
  } finally {
    const exited = child.exitCode === null ? once(child, 'exit') : Promise.resolve();
    try { process.kill(-child.pid, 'SIGTERM'); } catch {}
    const timer = setTimeout(() => { try { process.kill(-child.pid, 'SIGKILL'); } catch {} }, 5000);
    await exited;
    clearTimeout(timer);
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
