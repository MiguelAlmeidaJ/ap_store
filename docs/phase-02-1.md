# Fase 02.1 — Identidade e banco

User, Role, Permission, UserRole, RolePermission, Session, AuditLog. Migration aditiva; não alterar a migration inicial. Email normalizado em minúsculas; status PENDING por padrão. Hash de senha reservado para Argon2id na 02.2. Token de sessão aleatório de 256 bits, apenas SHA-256 persistido; expiração e revogação verificadas na consulta; permissões efetivas consultadas no banco. Auditoria com campos explícitos, sem payload arbitrário. Imutabilidade e retenção de auditoria exigem controles adicionais na API e no banco.

Seed explícito e transacional: cria apenas catálogo de permissões e funções CUSTOMER, SELLER, OWNER e ADMIN; não cria usuários ou credenciais nem restaura permissões removidas de funções existentes. ADMIN técnico não recebe permissões de gestão ou vendas automaticamente. Categorias comerciais independentes de RBAC. Permissões iniciais são de acesso ao ambiente; granularidade de operações e controles de escopo entram nas fases de API. A concessão de papéis administrativos exige autorização e auditoria na 02.3.

## Local
Com DATABASE_URL exportada e histórico inicial reconciliado:
- pnpm db:generate
- pnpm db:deploy
- pnpm db:seed

Teste: use exclusivamente um PostgreSQL descartável, com DATABASE_URL apontando para ele, migrations aplicadas e IDENTITY_TEST_DATABASE=1; execute pnpm db:test:integration. O CI usa banco efêmero.

Não há endpoints de login, cadastro, MFA, cookies, guards ou proteção de rotas nesta etapa. Não publicar os painéis em produção. O primeiro administrador será provisionado por processo seguro na 02.2, nunca por senha fixa. Os módulos JS internos usam dependências existentes para não alterar lockfile; tipagem e integração NestJS ficam para 02.2. A aprovação desta entrega depende do novo CI.
