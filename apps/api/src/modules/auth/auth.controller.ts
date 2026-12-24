import { Controller, Get, Post, Body, Req, Res, Inject, HttpCode, BadRequestException, ForbiddenException, Header } from '@nestjs/common';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { z } from 'zod';
import { AuthService } from './auth.service';
const email = z.string().trim().toLowerCase().email().max(254);
const password = z.string().min(12).max(128);
const registerSchema = z.object({ email, password, name: z.string().trim().min(2).max(150) }).strict();
const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();
export function authOrigin() { return new URL(process.env.AUTH_ORIGIN ?? 'http://localhost:3000').origin; }
function secure() { return process.env.NODE_ENV === 'production' || process.env.AUTH_SECURE_COOKIE === 'true'; }
function cookieName() { return secure() ? '__Host-ap_session' : 'ap_session'; }
function token(req: IncomingMessage) {
  return req.headers.cookie?.split(';').map(v => v.trim()).find(v => v.startsWith(cookieName() + '='))?.slice(cookieName().length + 1);
}
function setCookie(res: ServerResponse, value: string, age: number) {
  res.setHeader('Set-Cookie', cookieName() + '=' + value + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + (secure() ? '; Secure' : ''));
}
// Exact Origin + custom non-simple header: cross-site forms cannot pass; CORS allows only configured origin.
function csrf(req: IncomingMessage) {
  if (req.headers.origin !== authOrigin() || req.headers['x-ap-csrf'] !== '1') throw new ForbiddenException('Origem não autorizada.');
}
function parse<T>(schema: z.ZodType<T>, body: unknown): T {
  const r = schema.safeParse(body);
  if (!r.success) throw new BadRequestException('Dados inválidos.');
  return r.data;
}
@Controller('auth')
export class AuthController {
  constructor(@Inject(AuthService) private readonly auth: AuthService) {}
  @Post('register') @Header('Cache-Control', 'no-store')
  async register(@Req() req: IncomingMessage, @Body() body: unknown) {
    csrf(req);
    await this.auth.limit('register-ip', req.socket.remoteAddress ?? 'unknown', 10);
    return this.auth.register(parse(registerSchema, body));
  }
  @Post('login') @HttpCode(200) @Header('Cache-Control', 'no-store')
  async login(@Req() req: IncomingMessage, @Res({ passthrough: true }) res: ServerResponse, @Body() body: unknown) {
    csrf(req);
    await this.auth.limit('login-ip', req.socket.remoteAddress ?? 'unknown', 30);
    const input = parse(loginSchema, body);
    await this.auth.limit('login-email', input.email, 10);
    const session = await this.auth.login(input.email, input.password);
    setCookie(res, session.token, 28800);
    return { expiresAt: session.expiresAt };
  }
  @Get('me') @Header('Cache-Control', 'no-store')
  async me(@Req() req: IncomingMessage) { return this.auth.principal(token(req)); }
  @Post('logout') @HttpCode(204) @Header('Cache-Control', 'no-store')
  async logout(@Req() req: IncomingMessage, @Res({ passthrough: true }) res: ServerResponse) {
    csrf(req);
    await this.auth.logout(token(req));
    setCookie(res, '', 0);
  }
}
