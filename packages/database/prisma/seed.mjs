import { PrismaClient } from '@prisma/client';
import { seedIdentity } from '../src/rbac.mjs';
const db = new PrismaClient();
try { await seedIdentity(db); console.log('Identity roles and permissions initialized; no accounts created.'); }
finally { await db.$disconnect(); }
