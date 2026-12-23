import { Worker } from 'bullmq';
import Redis from 'ioredis';
const connection = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', { maxRetriesPerRequest: null });
const worker = new Worker('health', async (job) => {
  if (job.name !== 'ping') throw new Error('Unsupported job');
  return { status: 'ok' };
}, { connection });
worker.on('error', (error) => console.error(error.message));
async function shutdown() { await worker.close(); await connection.quit(); }
process.once('SIGTERM', () => void shutdown());
process.once('SIGINT', () => void shutdown());
