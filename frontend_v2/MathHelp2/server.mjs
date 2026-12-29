// Run with Node.js 24+ from MathHelp2. No static directory is exposed.
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {randomBytes, randomUUID, scrypt, timingSafeEqual, createHash} from 'node:crypto';
import {promisify} from 'node:util';

const derive=promisify(scrypt);
const tokenKey=token=>createHash('sha256').update(token).digest('hex');
const ttl=8*60*60*1000;
const source=readFileSync(new URL('./index.html',import.meta.url),'utf8');
const markers=['<!-- STUDY_LAYOUT -->','<!-- END_STUDY_LAYOUT -->','<script>','/*SESSION*/null','/* STUDY_CODE */'];
const positions=markers.map(m=>source.indexOf(m));
if(positions.some((p,i)=>p<0||p!==source.lastIndexOf(markers[i])||(i>0&&positions[i-1]>=p))){
  throw Error('Không thể tách màn hình đăng nhập. Kiểm tra các mốc trong index.html.');
}
// A public request gets only the entry screen. Never fall back to serving the raw file.
const entry=source.slice(0,positions[0])+source.slice(positions[2],positions[4])+'})();\n</script></body></html>';
const escapeScript=data=>JSON.stringify(data).replaceAll('<','\\u003c');
const render=(profile,nonce)=>(profile?source:entry)
  .replace('<script>','<script nonce="'+nonce+'">')
  .replace('/*SESSION*/null',()=>escapeScript(profile||{}));

function profileData(value){
  const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  const flags=(obj,re)=>Object.fromEntries(Object.entries(obj||{}).filter(([k,v])=>re.test(k)&&v===true));
  if(!value||typeof value.name!=='string'||!value.name.trim()||value.name.length>40) return null;
  return {
    name:value.name.trim(),theme:value.theme==='dark'?'dark':'light',
    reduceMotion:value.reduceMotion===true,largeText:value.largeText===true,
    currentChapter:integer(value.currentChapter,1,14)?value.currentChapter:1,
    started:value.started===true,step:integer(value.step,0,5)?value.step:0,
    completed:flags(value.completed,/^([1-9]|1[0-4])$/),
    quizCorrect:flags(value.quizCorrect,/^(c([1-9]|1[0-4])q[12]|ex([1-9]|10))$/)
  };
}

export function makePortal({memory=false,publicOrigin='',now=Date.now}={}){
  if(publicOrigin&&(!publicOrigin.startsWith('https://')||new URL(publicOrigin).origin!==publicOrigin)) throw Error('Cần địa chỉ HTTPS hợp lệ');
  const cookieName=publicOrigin?'__Host-mathhelp2':'mh2_local_session';
  const cookie=(token,seconds)=>cookieName+'='+token+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+seconds+(publicOrigin?'; Secure':'');
  const db=new DatabaseSync(memory?':memory:':fileURLToPath(new URL('./profiles.sqlite',import.meta.url)));
  db.exec('CREATE TABLE IF NOT EXISTS profiles (id TEXT PRIMARY KEY,salt BLOB NOT NULL,verifier BLOB NOT NULL,data TEXT NOT NULL,version INTEGER NOT NULL DEFAULT 0)');
  const find=db.prepare('SELECT * FROM profiles WHERE id=?');
  const insert=db.prepare('INSERT OR IGNORE INTO profiles(id,salt,verifier,data) VALUES(?,?,?,?)');
  const update=db.prepare('UPDATE profiles SET data=?, version=version+1 WHERE id=? AND version=?');
  const sessions=new Map(),attempts=new Map();
  let pending=0;
  const sweep=setInterval(()=>{
    for(const [key,item] of sessions) if(item.expires<=now()) sessions.delete(key);
    for(const [key,item] of attempts) if(item.expires<=now()) attempts.delete(key);
  },60000).unref();

  const server=createServer(async(req,res)=>{
    const origin=publicOrigin||'http://127.0.0.1:'+server.address().port;
    const reply=(status,data={})=>{
      res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});
      res.end(JSON.stringify(data));
    };
    const fail=(status,error)=>reply(status,{error});
    const nonce=randomBytes(18).toString('base64');
    res.setHeader('Cache-Control','private, no-store');
    res.setHeader('X-Content-Type-Options','nosniff');
    res.setHeader('Referrer-Policy','no-referrer');
    res.setHeader('Content-Security-Policy',"default-src 'none'; script-src 'nonce-"+nonce+"'; style-src 'unsafe-inline'; connect-src 'self' http://127.0.0.1:11434; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    if(req.headers.host!==new URL(origin).host) return fail(403,'origin');
    const token=(req.headers.cookie||'').split(/;\s*/).find(c=>c.startsWith(cookieName+'='))?.slice(cookieName.length+1)||'';
    const key=tokenKey(token);
    const current=()=>{
      const s=sessions.get(key);
      if(s&&s.expires>now()) return s;
      sessions.delete(key);
      return null;
    };
    try{
      const path=req.url.split('?')[0];
      if(req.method==='GET'&&['/','/index.html'].includes(path)){
        const active=current();
        let profile=null;
        if(active){
          const user=find.get(active.id);
          profile={id:user.id,stamp:active.stamp,version:user.version,data:JSON.parse(user.data),
            remaining:Math.max(0,active.expires-now())};
        }
        res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'});
        return res.end(render(profile,nonce));
      }
      if(req.method!=='POST'||!['/api/check','/api/login','/api/register','/api/save','/api/logout'].includes(path)) return fail(404,'missing');
      if(req.headers.origin!==origin||req.headers['x-mathhelp']!=='1'||req.headers['content-type']?.split(';')[0]!=='application/json') return fail(403,'origin');
      const chunks=[];
      let length=0;
      for await(const chunk of req){
        length+=chunk.length;
        if(length>8192) return fail(413,'size');
        chunks.push(chunk);
      }
      let body;
      try{body=JSON.parse(Buffer.concat(chunks).toString());}catch{return fail(400,'invalid');}
      if(!body||typeof body!=='object') return fail(400,'invalid');
      if(path==='/api/login'||path==='/api/register'){
        const {id,password,name}=body;
        const signup=path==='/api/register';
        if(typeof id!=='string'||!/^[a-z0-9._]{3,32}$/.test(id)||typeof password!=='string'||!password||password.length>128) return fail(400,'invalid');
        const data=signup?profileData({name,theme:body.theme,reduceMotion:body.reduceMotion}):null;
        if(signup&&(!data||password.trim().length<10)) return fail(400,'invalid');
        const addr=req.socket.remoteAddress;
        for(const bucket of ['ip:'+addr,'user:'+id]){
          let item=attempts.get(bucket);
          if(!item||item.expires<=now()) attempts.set(bucket,item={count:0,expires:now()+60000});
          if(++item.count>(bucket.startsWith('ip:')?60:10)) return fail(429,'busy');
        }
        if(pending>=2) return fail(429,'busy');
        const user=signup?null:find.get(id);
        const salt=user?.salt||randomBytes(16);
        let digest;
        pending++;
        try{digest=await derive(password,salt,64,{N:131072,r:8,p:1,maxmem:192*1024*1024});}
        finally{pending--;}
        if(signup){
          if(!insert.run(id,salt,digest,JSON.stringify(data)).changes) return fail(409,'exists');
        }else if(!user||!timingSafeEqual(digest,user.verifier)) return fail(401,'credentials');
        attempts.delete('user:'+id);
        sessions.delete(key);
        const next=randomBytes(32).toString('base64url');
        sessions.set(tokenKey(next),{id,stamp:randomUUID(),expires:now()+ttl});
        res.setHeader('Set-Cookie',cookie(next,ttl/1000));
        return reply(200,{ok:true});
      }

      const active=current();
      if(path==='/api/logout'){
        if(active&&active.stamp!==body.stamp) return fail(401,'expired');
        sessions.delete(key);
        res.setHeader('Set-Cookie',cookie('',0));
        return reply(200,{ok:true});
      }
      if(!active||active.stamp!==body.stamp) return fail(401,'expired');
      if(path==='/api/check') return reply(200,{ok:true});
      const data=profileData(body.data);
      if(!data||!Number.isSafeInteger(body.version)) return fail(400,'invalid');
      if(!update.run(JSON.stringify(data),active.id,body.version).changes) return fail(409,'conflict');
      return reply(200,{version:body.version+1});
    }catch{
      if(!res.headersSent) fail(500,'unavailable');
    }
  });
  server.on('close',()=>{clearInterval(sweep);sessions.clear();db.close();});
  return server;
}

if(import.meta.main){
  const port=Number(process.env.MATHHELP_PORT||8793);
  const publicOrigin=process.env.MATHHELP_ORIGIN||'';
  makePortal({publicOrigin}).listen(port,'127.0.0.1',()=>console.log('MathHelp2 · '+(publicOrigin||'http://127.0.0.1:'+port+'/')));
}
