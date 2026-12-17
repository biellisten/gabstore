import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
const dir=await mkdtemp(join(tmpdir(),'gabstore-test-'));
const password='test-only-password-23';
async function boot(){
 const child=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'0',NODE_ENV:'test',DATA_DIR:dir,ADMIN_PASSWORD:password},stdio:['ignore','pipe','pipe']});
 const port=await new Promise((resolve,reject)=>{child.stdout.on('data',s=>{const m=s.toString().match(/GabStore: (\d+)/);if(m)resolve(m[1])});child.on('error',reject);child.on('exit',s=>reject(Error('Exit '+s)))});
 const url='http://localhost:'+port;
 async function call(path,method='GET',data,cookie,origin=url){const r=await fetch(url+path,{method,headers:{...(data!==undefined?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),Origin:origin},body:data===undefined?undefined:JSON.stringify(data)});return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]}}
 return {url,call,close:()=>new Promise(res=>{child.once('exit',res);child.kill()})}
}
test('catálogo, autenticação, fotos, CRUD e persistência',async()=>{
 let s=await boot();
 try{
 const initial=await s.call('/api/products');
 assert.equal(initial.data.length,13);
 for (const [id,price] of Object.entries({catraca46:5700,precisao115:5900,'lemon-tree':8900,eletrica46:11900})) {
  const kit=initial.data.find(x=>x.id===id);
  assert.equal(kit.price,price);
  assert.equal(kit.images.length,2);
  assert.equal(kit.category,'Ferramentas');
 }
 assert.equal(initial.data.find(p=>p.id==='controle').price,7900);
 assert.ok(!initial.data.some(p=>p.name.toLowerCase().includes('skate')));
 assert.equal((await s.call('/api/admin/products','POST',{})).status,401);
 assert.equal((await s.call('/api/admin/login','POST',{password},undefined,'https://evil.invalid')).status,403);
 assert.equal((await s.call('/api/admin/login','POST',{password:'wrong'})).status,401);
 const login=await s.call('/api/admin/login','POST',{password});
 assert.equal(login.status,200);assert.ok(login.cookie);
 const c=login.cookie;
 assert.equal((await s.call('/api/admin/session','GET',undefined,c)).data.authenticated,true);
 assert.equal((await s.call('/api/admin/products','POST',{},c)).status,400);
 const png='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQ1sAAAAASUVORK5CYII=';
 const upload=await s.call('/api/admin/images','POST',{image:png},c);
 assert.equal(upload.status,201);
 assert.equal((await fetch(s.url+upload.data.url)).headers.get('content-type'),'image/png');
 const created=await s.call('/api/admin/products','POST',{name:'Produto teste',price:1000,promo:800,category:'Teste',description:'Teste',specs:['Teste'],status:'disponivel',stock:2,images:[upload.data.url],featured:true},c);
 assert.equal(created.status,201);
 const id=created.data.id;
 assert.equal((await s.call('/api/admin/products/'+id,'PUT',{...created.data,status:'vendido',stock:0},c)).status,200);
 await s.close();s=await boot();
 const restored=(await s.call('/api/products')).data.find(p=>p.id===id);
 assert.equal(restored.status,'vendido');assert.equal(restored.promo,800);assert.equal(restored.stock,0);
 const newLogin=await s.call('/api/admin/login','POST',{password});
 assert.equal((await s.call('/api/admin/products/'+id,'DELETE',undefined,newLogin.cookie)).status,200);
 assert.equal((await s.call('/api/products')).data.length,13);
 assert.equal((await s.call('/api/admin/logout','POST',{},newLogin.cookie)).status,200);
 assert.equal((await s.call('/api/admin/session','GET',undefined,newLogin.cookie)).data.authenticated,false);
 }finally{await s.close();await rm(dir,{recursive:true,force:true})}
});
