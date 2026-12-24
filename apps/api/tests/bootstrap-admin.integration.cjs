const assert = require('node:assert/strict');
const { test } = require('node:test');
const { randomUUID } = require('node:crypto');
const { PrismaClient } = require('@prisma/client');
const { bootstrapAdmin, diagnostic } = require('../dist/modules/auth/bootstrap-admin.js');
const { verifyPassword } = require('../dist/modules/auth/password.js');
test('bootstrap validates inputs, creates exactly one administrator and rejects reuse', async () => {
  assert.equal(process.env.AUTH_TEST_DATABASE, '1');
  const db = new PrismaClient();
  const key = 'identity.admin.bootstrapped';
  const email = randomUUID() + '@example.invalid';
  const other = randomUUID() + '@example.invalid';
  const password = 'fictional test secret 123';
  const env = { AP_ADMIN_EMAIL: email, AP_ADMIN_NAME: 'Test Admin', AP_ADMIN_PASSWORD: password };
  let ownsMarker = false;
  try {
    assert.equal(await db.systemSetting.count({ where: { key } }), 0);
    assert.equal(await db.userRole.count({ where: { role: { code: 'ADMIN' } } }), 0);
    await assert.rejects(bootstrapAdmin(db, { ...env, AP_ADMIN_PASSWORD: 'short-secret' }), error => {
      const message = diagnostic(error);
      return message.includes('INVALID_INPUT') && !message.includes('short-secret');
    });
    const existing = await db.user.create({ data: { email: other, name: 'Existing account' } });
    await assert.rejects(bootstrapAdmin(db, { ...env, AP_ADMIN_EMAIL: other }), { code: 'EMAIL_EXISTS' });
    assert.equal(await db.userRole.count({ where: { userId: existing.id } }), 0);
    const results = await Promise.allSettled([bootstrapAdmin(db, env), bootstrapAdmin(db, env)]);
    ownsMarker = results.some(r => r.status === 'fulfilled');
    assert.equal(results.filter(r => r.status === 'fulfilled').length, 1);
    assert.equal(results.filter(r => r.status === 'rejected' && r.reason.code === 'ALREADY_BOOTSTRAPPED').length, 1);
    const admin = await db.user.findUniqueOrThrow({ where: { email }, include: { roles: { include: { role: true } } } });
    assert.equal(admin.status, 'ACTIVE');
    assert.deepEqual(admin.roles.map(r => r.role.code), ['ADMIN']);
    assert.equal(await verifyPassword(password, admin.passwordHash), true);
    assert.equal(await db.auditLog.count({ where: { actorId: admin.id, action: 'auth.admin.bootstrap' } }), 1);
    await assert.rejects(bootstrapAdmin(db, { ...env, AP_ADMIN_EMAIL: other }), { code: 'ALREADY_BOOTSTRAPPED' });
  } finally {
    const users = await db.user.findMany({ where: { email: { in: [email, other] } }, select: { id: true } });
    await db.auditLog.deleteMany({ where: { actorId: { in: users.map(u => u.id) } } });
    await db.user.deleteMany({ where: { id: { in: users.map(u => u.id) } } });
    if (ownsMarker) await db.systemSetting.delete({ where: { key } });
    await db.$disconnect();
  }
});
