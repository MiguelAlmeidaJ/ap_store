const assert = require('node:assert/strict');
const { test } = require('node:test');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { once } = require('node:events');
const { PrismaClient } = require('@prisma/client');
const { hashPassword, verifyPassword } = require('../dist/modules/auth/password.js');
test('Argon2id unique salts and verification', async () => {
  const a = await hashPassword('a long test password');
  const b = await hashPassword('a long test password');
  assert.notEqual(a,b);
  assert.match(a,/^\$argon2id\$/);
  assert.equal(await verifyPassword('a long test password',a),true);
  assert.equal(await verifyPassword('wrong',a),false);
  assert.equal(await verifyPassword('wrong',null),false);
});
test('auth HTTP lifecycle with PostgreSQL and Redis', async () => {
  assert.equal(process.env.AUTH_TEST_DATABASE,'1');
  const db = new PrismaClient();
  const origin = 'http://localhost:3000';
  const base = 'http://127.0.0.1:3199/api/v1';
  const child = spawn(process.execPath,['dist/main.js'],{env:{...process.env,PORT:'3199',AUTH_ORIGIN:origin,AUTH_SECURE_COOKIE:'true'},stdio:'inherit'});
  const email = randomUUID()+'@example.invalid';
  const password = 'a sufficiently long test password';
  let userId;
  const post = (route, body, cookie, source=origin) => fetch(base+'/auth/'+route,{method:'POST',headers:{'Content-Type':'application/json',Origin:source,'X-AP-CSRF':'1',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)});
  try {
    for(let i=0;i<60;i++){try{if((await fetch(base+'/health')).ok)break;}catch{} if(i===59)throw Error('API not ready');await new Promise(r=>setTimeout(r,500));}
    assert.equal((await post('register',{email,password,name:'Test'},undefined,'https://evil.invalid')).status,403);
    assert.equal((await post('register',{email,password,name:'Test',role:'ADMIN'})).status,400);
    const registered = await post('register',{email,password,name:'Test'});
    assert.equal(registered.status,201);
    userId=(await registered.json()).id;
    assert.equal((await post('login',{email,password:'wrong'})).status,401);
    const login=await post('login',{email,password});
    assert.equal(login.status,200);
    const header=login.headers.get('set-cookie');
    assert.match(header,/__Host-ap_session=/);assert.match(header,/HttpOnly/);assert.match(header,/Secure/);assert.match(header,/SameSite=Lax/);
    const cookie=header.split(';')[0];
    assert.equal('token' in await login.json(),false);
    const me=await fetch(base+'/auth/me',{headers:{Cookie:cookie}});
    assert.equal(me.status,200);
    const principal=await me.json();
    assert.deepEqual(principal.roles,['CUSTOMER']);
    assert.equal('passwordHash' in principal,false);
    assert.equal((await post('logout',{},cookie)).status,204);
    assert.equal((await fetch(base+'/auth/me',{headers:{Cookie:cookie}})).status,401);
    for(let i=0;i<8;i++) assert.equal((await post('login',{email,password:'wrong'})).status,401);
    assert.equal((await post('login',{email,password:'wrong'})).status,429);
    assert.ok(await db.auditLog.count({where:{actorId:userId,action:'auth.login.success'}}));
  } finally {
    if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGTERM');const timer=setTimeout(()=>child.kill('SIGKILL'),5000);try{await exited;}finally{clearTimeout(timer);}}
    if(userId){await db.auditLog.deleteMany({where:{actorId:userId}});await db.user.delete({where:{id:userId}});}
    await db.$disconnect();
  }
});
