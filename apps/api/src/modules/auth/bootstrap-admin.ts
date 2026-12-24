import { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { hashPassword } from './password';
async function run() {
  const db = new PrismaClient();
  try {
    const email = z.string().trim().toLowerCase().email().max(254).parse(process.env.AP_ADMIN_EMAIL);
    const name = z.string().trim().min(2).max(150).parse(process.env.AP_ADMIN_NAME);
    const password = z.string().min(16).max(128).parse(process.env.AP_ADMIN_PASSWORD);
    const passwordHash = await hashPassword(password);
    await db.$transaction(async tx => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(420021)`;
      if (await tx.userRole.count({ where: { role: { code: 'ADMIN' } } })) throw new Error('Administrator already exists');
      if (await tx.systemSetting.findUnique({ where: { key: 'identity.admin.bootstrapped' } })) throw new Error('Bootstrap already used');
      const user = await tx.user.create({ data: { email, name, passwordHash, status: 'ACTIVE', roles: { create: { role: { connect: { code: 'ADMIN' } } } } } });
      await tx.systemSetting.create({ data: { key: 'identity.admin.bootstrapped', value: true } });
      await tx.auditLog.create({ data: { actorId: user.id, action: 'auth.admin.bootstrap', targetType: 'User', targetId: user.id } });
    });
    console.log('Initial technical administrator created.');
  } finally { await db.$disconnect(); }
}
void run().catch(() => { console.error('Administrator bootstrap failed. Check configuration and existing accounts.'); process.exitCode = 1; });
