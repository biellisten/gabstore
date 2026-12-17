import {createServer} from 'node:http';
import {randomBytes, scryptSync, timingSafeEqual, createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {mkdirSync, readFileSync, statSync, createReadStream} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve, join, extname} from 'node:path';
import {products as seed} from './seed.mjs';

const publicDir = fileURLToPath(new URL('./public/',import.meta.url));
const dataDir = resolve(process.env.DATA_DIR || './data');
mkdirSync(dataDir,{recursive:true,mode:0o700});
const db = new DatabaseSync(join(dataDir,'gabstore.sqlite'));
db.exec(`PRAGMA journal_mode=WAL;
CREATE TABLE IF NOT EXISTS products(id TEXT PRIMARY KEY, payload TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY,value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, expires INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS images(id TEXT PRIMARY KEY, mime TEXT NOT NULL, bytes BLOB NOT NULL);
`);
if(!db.prepare("SELECT value FROM meta WHERE key='seeded'").get()){
 db.exec('BEGIN');
 try{
 const put=db.prepare('INSERT OR IGNORE INTO products VALUES (?,?)');
 for(const p of seed)put.run(p.id,JSON.stringify(p));
 db.prepare("INSERT INTO meta VALUES ('seeded','1')").run();
 db.exec('COMMIT');
 }catch(e){db.exec('ROLLBACK');throw e}
}
// Import new tools once, including on installations that already have a catalog.
if (!db.prepare("SELECT 1 FROM meta WHERE key='tools-v1'").get()) {
  db.exec('BEGIN IMMEDIATE');
  try {
    const insert=db.prepare('INSERT OR IGNORE INTO products VALUES (?,?)');
    for (const p of seed) {
      if (['catraca46','precisao115','lemon-tree','eletrica46'].includes(p.id))
        insert.run(p.id, JSON.stringify(p));
    }
    db.exec("INSERT INTO meta VALUES ('tools-v1','1'); COMMIT");
  } catch(error) { db.exec('ROLLBACK'); throw error }
}
const password=process.env.ADMIN_PASSWORD || '';
if(password && password.length<12)throw new Error('ADMIN_PASSWORD deve ter no mínimo 12 caracteres.');
const salt=randomBytes(16);
const passwordHash=password?scryptSync(password,salt,64):null;
const secure=process.env.NODE_ENV==='production';
const sessionTTL=12*60*60*1000;
const digest=s=>createHash('sha256').update(s).digest('hex');
const cookie=(token,age)=>`gab_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure?'; Secure':''}`;
const sessions=db.prepare('SELECT expires FROM sessions WHERE token=?');
db.exec('DELETE FROM sessions');
const loginAttempts=new Map();
const statusValues=['consultar','disponivel','encomenda','vendido','indisponivel'];
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8'};
function json(res,code,data){res.writeHead(code,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data))}
function fail(res,code,message){return json(res,code,{error:message})}
function tokenFrom(req){return (req.headers.cookie||'').match(/(?:^|;\s*)gab_session=([a-f0-9]{64})(?:;|$)/)?.[1]||''}
function authorized(req){if(!passwordHash)return false;const token=tokenFrom(req);if(!token)return false;const s=sessions.get(digest(token));return !!s&&s.expires>Date.now()}
function sameOrigin(req){const origin=req.headers.origin;if(!origin)return false;try{return new URL(origin).host===req.headers.host&&['http:','https:'].includes(new URL(origin).protocol)}catch{return false}}
async function body(req,limit=8*1024*1024){
 if(!/^application\/json(?:;|$)/i.test(req.headers['content-type']||''))throw Object.assign(Error('Envie JSON.'),{status:415});
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>limit)throw Object.assign(Error('Arquivo ou dados muito grandes.'),{status:413});chunks.push(chunk)}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'))}catch{throw Object.assign(Error('JSON inválido.'),{status:400})}
}
const all=()=>db.prepare('SELECT payload FROM products ORDER BY rowid').all().map(r=>JSON.parse(r.payload));
function validate(input,id){
 const str=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
 const p={id,name:str(input.name,150),price:input.price,promo:input.promo??null,category:str(input.category,80),description:str(input.description,4000),specs:Array.isArray(input.specs)?input.specs.map(s=>str(s,160)).filter(Boolean).slice(0,25):[],status:input.status,stock:input.stock??null,images:Array.isArray(input.images)?input.images.slice(0,12):[],featured:input.featured===true};
 if(!p.name||!p.category||!Number.isSafeInteger(p.price)||p.price<1||p.price>100000000||!statusValues.includes(p.status))throw Error('Preencha nome, categoria, preço e situação válidos.');
 if(p.promo!==null&&(!Number.isSafeInteger(p.promo)||p.promo<=0||p.promo>=p.price))throw Error('Preço promocional deve ser menor que o original.');
 if(p.stock!==null&&(!Number.isSafeInteger(p.stock)||p.stock<0||p.stock>100000))throw Error('Estoque inválido.');
 if(p.status==='disponivel'&&p.stock===0)throw Error('Produto disponível não pode ter estoque zero.');
 if(p.images.some(s=>typeof s!=='string'||!/^\/(?:images\/[a-z0-9-]+\.webp|api\/images\/[a-f0-9]{32})$/.test(s)|| (s.startsWith('/api/')&&!db.prepare('SELECT 1 FROM images WHERE id=?').get(s.split('/').at(-1))) || (s.startsWith('/images/')&&!seed.some(p=>p.images.includes(s)))))throw Error('Imagem inválida.');
 return p;
}
function serveFile(res,path){
 const full=join(publicDir,path);
 try{if(!statSync(full).isFile())return false;res.writeHead(200,{'Content-Type':types[extname(full)]||'application/octet-stream','Cache-Control':path.startsWith('images/')?'public, max-age=86400':'no-cache'});createReadStream(full).pipe(res);return true}catch{return false}
}
const server=createServer(async (req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff');
 res.setHeader('X-Frame-Options','DENY');
 res.setHeader('Referrer-Policy','strict-origin-when-cross-origin');
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'");
 try{
 const path=new URL(req.url,'http://localhost').pathname;
 const method=req.method;
 if(path==='/api/products'&&method==='GET')return json(res,200,all());
 if(path.startsWith('/api/images/')&&method==='GET'){
  const image=db.prepare('SELECT mime,bytes FROM images WHERE id=?').get(path.split('/').at(-1));
  if(!image)return fail(res,404,'Imagem não encontrada.');
  res.writeHead(200,{'Content-Type':image.mime,'Cache-Control':'public, max-age=31536000, immutable'});return res.end(Buffer.from(image.bytes));
 }
 if(path.startsWith('/api/')){
  if(!['GET','HEAD'].includes(method)&&!sameOrigin(req))return fail(res,403,'Origem não permitida.');
  if(path==='/api/admin/session'&&method==='GET')return json(res,200,{authenticated:authorized(req),configured:!!passwordHash});
  if(path==='/api/admin/login'&&method==='POST'){
   if(!passwordHash)return fail(res,503,'O proprietário ainda precisa configurar ADMIN_PASSWORD no servidor.');
   const ip=req.socket.remoteAddress||'unknown';const now=Date.now();
   for(const [k,v] of loginAttempts)if(v.until<=now)loginAttempts.delete(k);
   const attempt=loginAttempts.get(ip)||{count:0,until:now+15*60*1000};
   if(attempt.count>=8)return fail(res,429,'Muitas tentativas. Aguarde 15 minutos.');
   const data=await body(req,4096);
   const candidate=typeof data.password==='string'&&data.password.length<=1024?data.password:'';
   if(!timingSafeEqual(scryptSync(candidate,salt,64),passwordHash)){attempt.count++;loginAttempts.set(ip,attempt);return fail(res,401,'Senha incorreta.')}
   loginAttempts.delete(ip);
   db.prepare('DELETE FROM sessions WHERE expires<=? OR token=?').run(now,digest(tokenFrom(req)));
   const token=randomBytes(32).toString('hex');db.prepare('INSERT INTO sessions VALUES (?,?)').run(digest(token),now+sessionTTL);
   res.setHeader('Set-Cookie',cookie(token,sessionTTL/1000));return json(res,200,{authenticated:true});
  }
  if(!path.startsWith('/api/admin/'))return fail(res,404,'Rota não encontrada.');
  if(!authorized(req))return fail(res,401,'Faça login.');
  if(path==='/api/admin/logout'&&method==='POST'){
   db.prepare('DELETE FROM sessions WHERE token=?').run(digest(tokenFrom(req)));res.setHeader('Set-Cookie',cookie('',0));return json(res,200,{ok:true});
  }
  if(path==='/api/admin/images'&&method==='POST'){
   const data=await body(req);
   const m=typeof data.image==='string'&&data.image.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
   if(!m)return fail(res,400,'Selecione uma foto JPG, PNG ou WebP.');
   const bytes=Buffer.from(m[2],'base64');
   const valid=m[1]==='image/png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):m[1]==='image/jpeg'?bytes[0]===255&&bytes[1]===216&&bytes[2]===255:bytes.subarray(0,4).toString()==='RIFF'&&bytes.subarray(8,12).toString()==='WEBP';
   if(!valid||bytes.length>5*1024*1024)return fail(res,400,'Imagem inválida ou acima de 5 MB.');
   const id=randomBytes(16).toString('hex');db.prepare('INSERT INTO images VALUES (?,?,?)').run(id,m[1],bytes);
   return json(res,201,{url:'/api/images/'+id});
  }
  if(path==='/api/admin/products'&&method==='POST'){
   const input=await body(req);const id=randomBytes(8).toString('hex');
   let p;try{p=validate(input,id)}catch(e){return fail(res,400,e.message)}
   db.prepare('INSERT INTO products VALUES (?,?)').run(id,JSON.stringify(p));return json(res,201,p);
  }
  const match=path.match(/^\/api\/admin\/products\/([a-z0-9-]+)$/);
  if(match&&['PUT','DELETE'].includes(method)){
   const id=match[1];if(!db.prepare('SELECT id FROM products WHERE id=?').get(id))return fail(res,404,'Produto não encontrado.');
   if(method==='DELETE'){db.prepare('DELETE FROM products WHERE id=?').run(id);return json(res,200,{ok:true})}
   const input=await body(req);let p;try{p=validate(input,id)}catch(e){return fail(res,400,e.message)}
   db.prepare('UPDATE products SET payload=? WHERE id=?').run(JSON.stringify(p),id);return json(res,200,p);
  }
  return fail(res,404,'Rota não encontrada.');
 }
 if(method!=='GET'&&method!=='HEAD')return fail(res,405,'Método não permitido.');
 if(path==='/'||path==='/admin'||path==='/admin/'||/^\/produto\/[a-z0-9-]+\/?$/.test(path))return serveFile(res,'index.html');
 if(/^\/(?:images\/[a-z0-9-]+\.webp|app\.js|style\.css|robots\.txt)$/.test(path)&&serveFile(res,path.slice(1)))return;
 return fail(res,404,'Página não encontrada.');
 }catch(e){if(!res.headersSent){if(e.status)return fail(res,e.status,e.message);console.error(e);return fail(res,500,'Erro interno.')}res.end()}
});
server.listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('GabStore: '+server.address().port));
