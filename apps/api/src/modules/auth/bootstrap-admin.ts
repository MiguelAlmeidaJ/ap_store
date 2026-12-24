import { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { hashPassword } from './password';

export class BootstrapError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}
function fail(code: string, message: string): never { throw new BootstrapError(code, message); }
const schema = z.object({
  AP_ADMIN_EMAIL: z.string().trim().toLowerCase().email().max(254),
  AP_ADMIN_NAME: z.string().trim().min(2).max(150),
  AP_ADMIN_PASSWORD: z.string().min(16).max(128),
});
export async function bootstrapAdmin(db: PrismaClient, env: NodeJS.ProcessEnv) {
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const fields = [...new Set(parsed.error.issues.map(i => i.path[0]))].join(', ');
    fail('INVALID_INPUT', 'Confira as variáveis: ' + fields + '. Senha: 16 a 128 caracteres.');
  }
  const { AP_ADMIN_EMAIL: email, AP_ADMIN_NAME: name, AP_ADMIN_PASSWORD: password } = parsed.data;
  let passwordHash: string;
  try { passwordHash = await hashPassword(password); }
  catch { fail('CRYPTO_UNAVAILABLE', 'Falha no Argon2id; confira o runtime Node.js.'); }
  return db.$transaction(async tx => {
    // Return a supported integer instead of PostgreSQL void.
    await tx.$queryRaw`SELECT 1::integer AS locked FROM pg_advisory_xact_lock(420021)`;
    if (await tx.systemSetting.findUnique({ where: { key: 'identity.admin.bootstrapped' } }))
      fail('ALREADY_BOOTSTRAPPED', 'Provisionamento inicial já utilizado.');
    if (await tx.userRole.count({ where: { role: { code: 'ADMIN' } } }))
      fail('ADMIN_EXISTS', 'Já existe administrador técnico.');
    if (!await tx.role.findUnique({ where: { code: 'ADMIN' } }))
      fail('ROLE_MISSING', 'Função ADMIN ausente. Execute pnpm db:seed.');
    if (await tx.user.findUnique({ where: { email }, select: { id: true } }))
      fail('EMAIL_EXISTS', 'Já existe conta com esse e-mail. Nenhuma promoção foi realizada.');
    const user = await tx.user.create({
      data: { email, name, passwordHash, status: 'ACTIVE', roles: { create: { role: { connect: { code: 'ADMIN' } } } } },
      select: { id: true },
    });
    await tx.systemSetting.create({ data: { key: 'identity.admin.bootstrapped', value: true } });
    await tx.auditLog.create({ data: { actorId: user.id, action: 'auth.admin.bootstrap', targetType: 'User', targetId: user.id } });
    return user;
  }, { timeout: 15000 });
}
export function diagnostic(error: unknown): string {
  if (error instanceof BootstrapError) return error.code + ': ' + error.message;
  if (error instanceof Prisma.PrismaClientInitializationError) return 'DATABASE_CONNECTION: Confira DATABASE_URL e se o PostgreSQL está ativo.';
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (['P2021', 'P2022'].includes(error.code)) return 'SCHEMA_MISMATCH: Confira prisma migrate status e as migrations.';
    if (error.code === 'P2002') return 'CONFLICT: Conta ou marcador já existente.';
    if (error.code === 'P2028') return 'TRANSACTION: Transação expirada; tente novamente.';
    return 'DATABASE_ERROR (' + error.code + '): Confira o banco e as migrations.';
  }
  return 'UNEXPECTED: Falha inesperada. Nenhuma informação sensível foi exibida.';
}
async function run() {
  if (!process.env.DATABASE_URL?.trim()) fail('DATABASE_URL_MISSING', 'Carregue DATABASE_URL antes de executar.');
  const db = new PrismaClient();
  try { await bootstrapAdmin(db, process.env); console.log('Initial technical administrator created.'); }
  finally { await db.$disconnect(); }
}
if (require.main === module) void run().catch(error => { console.error(diagnostic(error)); process.exitCode = 1; });
