# Desenvolvimento local

Node.js 22 e pnpm 10. Execute `pnpm install`, `docker compose up -d`, exporte as variáveis de `.env.example` no shell (credenciais apenas locais), execute `pnpm db:generate`, `pnpm db:migrate`, `pnpm dev`.

Web: http://localhost:3000. API: http://localhost:3001/api/v1/health. Worker: fila health.

`pnpm build` e `pnpm lint` para verificação. PM2 é opcional após build, com variáveis exportadas: `pm2 start ecosystem.config.cjs` (PM2 instalado separadamente). A configuração Docker atual cobre apenas serviços de desenvolvimento.
