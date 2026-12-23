import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
test('approved palette',()=>{const tokens=readFileSync('packages/ui/src/_tokens.scss','utf8');for(const hex of ['#000000','#B49A78','#D8C7B5','#F5F1EB','#FFFFFF','#514940'])assert.ok(tokens.includes(hex));});
test('initial areas',()=>{for(const path of ['page.tsx','minha-conta/page.tsx','vendedor/page.tsx','gestao/page.tsx','admin/page.tsx'])assert.ok(existsSync('apps/web/app/'+path));});

test('official assets present',()=>{for(const p of ['apps/web/public/brand/logo_adp.png','apps/web/public/brand/logo_black_adp.png','docs/brand/ManualMarca_adp.pdf','pnpm-lock.yaml'])assert.ok(existsSync(p),p);});
test('official logo used by both shells',()=>{for(const p of ['store-shell','dashboard-shell'])assert.match(readFileSync('apps/web/components/'+p+'.tsx','utf8'),/<BrandLogo/);});
