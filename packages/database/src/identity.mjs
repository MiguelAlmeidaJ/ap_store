import { createHash, randomBytes } from 'node:crypto';

export function normalizeEmail(email) {
  return email.trim().toLowerCase();
}
export function hashSessionToken(token) {
  return createHash('sha256').update(token).digest('hex');
}
// Internal primitive: caller must authenticate the user before issuance.
export async function issueSession(db, userId, ttlMs = 8 * 60 * 60 * 1000) {
  if (!Number.isSafeInteger(ttlMs) || ttlMs <= 0 || ttlMs > 30 * 86400000) throw new RangeError('Invalid session lifetime');
  const token = randomBytes(32).toString('base64url');
  const now = new Date();
  const session = await db.$transaction(async tx => {
    const user = await tx.user.findUnique({ where: { id: userId }, select: { status: true } });
    if (user?.status !== 'ACTIVE') throw new Error('Account unavailable');
    return tx.session.create({ data: { userId, tokenHash: hashSessionToken(token), createdAt: now, expiresAt: new Date(+now + ttlMs) }, select: { id: true, expiresAt: true } });
  });
  return { ...session, token };
}
export async function resolveSession(db, token, now = new Date()) {
  if (typeof token !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const session = await db.session.findFirst({
    where: { tokenHash: hashSessionToken(token), revokedAt: null, expiresAt: { gt: now }, user: { status: 'ACTIVE' } },
    select: { id: true, user: { select: { id: true, email: true, name: true, roles: { select: { role: { select: { code: true, permissions: { select: { permission: { select: { code: true } } } } } } } } } } },
  });
  if (!session) return null;
  const { id, email, name, roles } = session.user;
  return { sessionId: session.id, userId: id, email, name, roles: roles.map(r => r.role.code), permissions: [...new Set(roles.flatMap(r => r.role.permissions.map(p => p.permission.code)))] };
}
export async function revokeSession(db, userId, sessionId, now = new Date()) {
  return db.session.updateMany({ where: { id: sessionId, userId, revokedAt: null }, data: { revokedAt: now } });
}
export async function recordAudit(db, { actorId, action, targetType, targetId, requestId }) {
  // Explicit allowlist. Never store arbitrary metadata, passwords or tokens.
  return db.auditLog.create({ data: { actorId, action, targetType, targetId, requestId } });
}
