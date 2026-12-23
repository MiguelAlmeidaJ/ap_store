import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
test('approved palette',()=>{const tokens=readFileSync('packages/ui/src/_tokens.scss','utf8');for(const hex of ['#000000','#B49A78','#D8C7B5','#F5F1EB','#FFFFFF','#514940'])assert.ok(tokens.includes(hex));});
test('initial areas',()=>{for(const path of ['page.tsx','minha-conta/page.tsx','vendedor/page.tsx','gestao/page.tsx','admin/page.tsx'])assert.ok(existsSync('apps/web/app/'+path));});
