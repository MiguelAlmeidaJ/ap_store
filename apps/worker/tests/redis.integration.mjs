import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { Queue, QueueEvents } from 'bullmq';
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';

if (!process.env.REDIS_URL) throw new Error('REDIS_URL required (use isolated test Redis)');
const connection = new Redis(process.env.REDIS_URL, { maxRetriesPerRequest: null });
const queue = new Queue('health', { connection });
const events = new QueueEvents('health', { connection });
let child;
try {
  await events.waitUntilReady();
  child = spawn(process.execPath, ['dist/main.js'], { stdio: 'inherit', env: process.env });
  const job = await queue.add('ping', {}, { jobId: randomUUID() });
  assert.deepEqual(await job.waitUntilFinished(events, 15000), { status: 'ok' });
  await job.remove();
  const invalid = await queue.add('unsupported', {}, { jobId: randomUUID() });
  await assert.rejects(invalid.waitUntilFinished(events, 15000), /Unsupported job/);
  await invalid.remove();
  console.log('Redis/BullMQ worker integration passed');
} finally {
  if (child && child.exitCode === null && child.signalCode === null) {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    const timer = setTimeout(() => child.kill('SIGKILL'), 5000);
    try { await exited; } finally { clearTimeout(timer); }
  }
  await events.close();
  await queue.close();
  await connection.quit();
}
