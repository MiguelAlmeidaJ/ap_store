# Regras do projeto
- TypeScript estrito, pnpm workspaces, monólito modular NestJS.
- PostgreSQL é fonte de verdade; estoque compartilhado e transações atômicas.
- Pedidos unificados por canal; categorias de cliente dinâmicas, separadas de RBAC.
- PDV registra vendas, sem controle de caixa. Fiscal posterior; gateway online indefinido.
- Validar entradas com Zod; nunca confiar em preços ou autorização do frontend.
- Seguir docs/brand.md; não inventar produtos, fotos ou dados comerciais.
- Não commitar segredos. Testar antes de marcar uma fase concluída.
