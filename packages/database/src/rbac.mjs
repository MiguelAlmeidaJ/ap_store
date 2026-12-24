// Initial access policy. Commercial categories are deliberately independent.
export const roles = {
  CUSTOMER: { name: 'Cliente', permissions: ['account:self'] },
  SELLER: { name: 'Vendedora', permissions: ['account:self', 'seller:access'] },
  OWNER: { name: 'Proprietária', permissions: ['account:self', 'owner:access', 'seller:access'] },
  ADMIN: { name: 'Administrador técnico', permissions: ['account:self', 'admin:access', 'identity:manage', 'audit:read'] },
};
export const permissions = {
  'account:self': 'Acesso à própria conta',
  'seller:access': 'Acesso ao ambiente de vendas',
  'owner:access': 'Acesso ao ambiente de gestão',
  'admin:access': 'Acesso ao ambiente administrativo técnico',
  'identity:manage': 'Gestão de identidades e acessos',
  'audit:read': 'Consulta à auditoria técnica',
};

// Explicit bootstrap, safe to run again. Never creates users or passwords.
// Existing role grants are not modified: changes require reviewed migrations.
export async function seedIdentity(db) {
  await db.$transaction(async tx => {
    for (const [code, description] of Object.entries(permissions)) {
      await tx.permission.upsert({ where: { code }, update: {}, create: { code, description } });
    }
    for (const [code, policy] of Object.entries(roles)) {
      const existing = await tx.role.findUnique({ where: { code } });
      if (existing) continue;
      await tx.role.create({
        data: {
          code, name: policy.name,
          permissions: { create: policy.permissions.map(p => ({ permission: { connect: { code: p } } })) },
        },
      });
    }
  });
}
