import { Injectable, Inject, UnauthorizedException, ConflictException, HttpException, OnModuleDestroy } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomBytes } from 'node:crypto';
import Redis from 'ioredis';
import { PrismaService } from '../../prisma.service';
import { hashPassword, verifyPassword } from './password';

const digest = (value: string) => createHash('sha256').update(value).digest('hex');
@Injectable()
export class AuthService implements OnModuleDestroy {
  private readonly redis = new Redis(process.env.REDIS_URL ?? 'redis://localhost:6379', { maxRetriesPerRequest: 1, connectTimeout: 3000, enableOfflineQueue: false, lazyConnect: true });
  constructor(@Inject(PrismaService) private readonly db: PrismaService) { this.redis.on('error', () => undefined); }
  async onModuleDestroy() { this.redis.disconnect(); }
  async limit(scope: string, key: string, max: number) {
    try {
      if (this.redis.status === 'wait') await this.redis.connect();
      const count = Number(await this.redis.eval("local n=redis.call('INCR',KEYS[1]); if n==1 then redis.call('EXPIRE',KEYS[1],ARGV[1]) end; return n", 1, 'ap:auth:' + scope + ':' + digest(key), 900));
      if (count > max) throw new HttpException('Muitas tentativas. Tente novamente mais tarde.', 429);
    } catch (err) {
      if (err instanceof HttpException) throw err;
      throw new HttpException('Autenticação temporariamente indisponível.', 503);
    }
  }
  async register(input: { email: string; name: string; password: string }) {
    const passwordHash = await hashPassword(input.password);
    try {
      return await this.db.$transaction(async tx => {
        const user = await tx.user.create({ data: { email: input.email, name: input.name, passwordHash, status: 'ACTIVE', roles: { create: { role: { connect: { code: 'CUSTOMER' } } } } }, select: { id: true, email: true, name: true } });
        await tx.auditLog.create({ data: { actorId: user.id, action: 'auth.register', targetType: 'User', targetId: user.id } });
        return user;
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') throw new ConflictException('Não foi possível concluir o cadastro.');
      throw err;
    }
  }
  async login(email: string, password: string) {
    const user = await this.db.user.findUnique({ where: { email } });
    const valid = await verifyPassword(password, user?.passwordHash ?? null);
    if (!valid || !user || user.status !== 'ACTIVE') {
      await this.db.auditLog.create({ data: { actorId: user?.id, action: 'auth.login.failed' } });
      throw new UnauthorizedException('Credenciais inválidas.');
    }
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + 8 * 3600000);
    await this.db.$transaction(async tx => {
      await tx.session.create({ data: { userId: user.id, tokenHash: digest(token), expiresAt } });
      await tx.auditLog.create({ data: { actorId: user.id, action: 'auth.login.success' } });
    });
    return { token, expiresAt };
  }
  async principal(token: string | undefined) {
    if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) throw new UnauthorizedException();
    const session = await this.db.session.findFirst({ where: { tokenHash: digest(token), revokedAt: null, expiresAt: { gt: new Date() }, user: { status: 'ACTIVE' } }, select: { id: true, user: { select: { id: true, email: true, name: true, roles: { select: { role: { select: { code: true, permissions: { select: { permission: { select: { code: true } } } } } } } } } } } });
    if (!session) throw new UnauthorizedException();
    const { id, email, name, roles } = session.user;
    return { sessionId: session.id, id, email, name, roles: roles.map(r => r.role.code), permissions: [...new Set(roles.flatMap(r => r.role.permissions.map(p => p.permission.code)))] };
  }
  async logout(token: string | undefined) {
    const p = await this.principal(token);
    await this.db.$transaction(async tx => {
      await tx.session.updateMany({ where: { id: p.sessionId, userId: p.id, revokedAt: null }, data: { revokedAt: new Date() } });
      await tx.auditLog.create({ data: { actorId: p.id, action: 'auth.logout' } });
    });
  }
}
