import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { seedIdentity, roles } from '../src/rbac.mjs';
import { normalizeEmail, issueSession, resolveSession, revokeSession, recordAudit } from '../src/identity.mjs';

test('identity schema, RBAC, seed, session lifecycle and audit against isolated PostgreSQL', async () => {
  assert.equal(process.env.IDENTITY_TEST_DATABASE, '1', 'Use a disposable database and explicit opt-in');
  const db = new PrismaClient();
  const email = normalizeEmail(' Test-' + randomUUID() + '@example.invalid ');
  let userId;
  let auditId;
  try {
    const before = await db.user.count();
    await seedIdentity(db);
    await seedIdentity(db);
    assert.equal(await db.user.count(), before);
    for (const [code, policy] of Object.entries(roles)) {
      const role = await db.role.findUniqueOrThrow({ where: { code }, include: { permissions: { include: { permission: true } } } });
      assert.deepEqual(role.permissions.map(p => p.permission.code).sort(), [...policy.permissions].sort());
    }
    const user = await db.user.create({ data: { email, name: 'Integration fixture', status: 'ACTIVE', roles: { create: { role: { connect: { code: 'ADMIN' } } } } } });
    userId = user.id;
    await assert.rejects(db.user.create({ data: { email, name: 'Duplicate' } }), { code: 'P2002' });
    await assert.rejects(db.user.create({ data: { email: email.toUpperCase(), name: 'Not normalized' } }));
    const session = await issueSession(db, userId, 60000);
    const stored = await db.session.findUniqueOrThrow({ where: { id: session.id } });
    assert.notEqual(stored.tokenHash, session.token);
    assert.match(stored.tokenHash, /^[0-9a-f]{64}$/);
    const principal = await resolveSession(db, session.token);
    assert.equal(principal.userId, userId);
    assert.ok(principal.permissions.includes('admin:access'));
    assert.ok(!principal.permissions.includes('owner:access'));
    assert.ok(!principal.permissions.includes('seller:access'));
    assert.equal(await resolveSession(db, session.token, new Date(+session.expiresAt + 1)), null);
    assert.equal((await revokeSession(db, randomUUID(), session.id)).count, 0);
    assert.equal((await revokeSession(db, userId, session.id)).count, 1);
    assert.equal(await resolveSession(db, session.token), null);
    const second = await issueSession(db, userId);
    await db.user.update({ where: { id: userId }, data: { status: 'DISABLED' } });
    assert.equal(await resolveSession(db, second.token), null);
    await assert.rejects(issueSession(db, userId), /Account unavailable/);
    const audit = await recordAudit(db, { actorId: userId, action: 'identity.test', targetType: 'User', targetId: userId, password: 'not persisted' });
    auditId = audit.id;
    assert.equal(audit.actorId, userId);
    assert.equal('password' in audit, false);
  } finally {
    if (auditId) await db.auditLog.delete({ where: { id: auditId } });
    if (userId) await db.user.delete({ where: { id: userId } });
    await db.$disconnect();
  }
});
