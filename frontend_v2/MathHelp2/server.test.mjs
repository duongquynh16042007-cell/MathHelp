import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {Script} from 'node:vm';
import {makePortal} from './server.mjs';

test('MathHelp2 · public entry, private course, profiles and session lifetime', async t=>{
  let clock=Date.now();
  const server=makePortal({memory:true,now:()=>clock});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>server.close());
  const origin='http://127.0.0.1:'+server.address().port;
  const post=async(action,body,cookie='',status=200)=>{
    const r=await fetch(origin+'/api/'+action,{method:'POST',headers:{origin,cookie,'X-MathHelp':'1','Content-Type':'application/json'},body:JSON.stringify(body)});
    assert.equal(r.status,status,action);
    return {cookie:r.headers.get('set-cookie')?.split(';')[0],attrs:r.headers.get('set-cookie'),data:await r.json()};
  };
  const page=async(cookie='',privatePage=false,path='/')=>{
    const response=await fetch(origin+path,{headers:{cookie}});
    const text=await response.text();
    assert.match(response.headers.get('cache-control'),/no-store/);
    const code=text.match(/<script nonce="([^"]+)">([\s\S]*)<\/script>/);
    assert.ok(response.headers.get('content-security-policy').includes('nonce-'+code[1]));
    new Script(code[2]);
    if(!privatePage){
      for(const id of ['intro','mon-hoc','cach-hoc','hoi-dap','access','transform-preview']){
        assert.ok(text.includes('id="'+id+'"'),id);
      }
      assert.match(text,/href="#dang-nhap"/);
      assert.match(text,/href="#dang-ky"/);
      assert.match(code[2],/startPublic\(\);return;/);
    }
    for(const marker of ['const CHAPTERS','const COMPREHENSIVE_EXAM','id="assistant"','id="brand-home-link"','renderRoadmap(']){
      assert.equal(text.includes(marker),privatePage,marker);
    }
    return JSON.parse(text.match(/const session=(.*);/)[1]);
  };
  const user={id:'math_test',password:randomUUID(),name:'Thử nghiệm'};
  assert.deepEqual(await page(),{});
  await page('',false,'/index.html');
  await post('save',{},'',401);
  await post('register',{...user,password:'abc'},'',400);
  const first=await post('register',user);
  assert.match(first.attrs,/HttpOnly; SameSite=Strict/);
  await post('register',user,'',409);
  await post('login',{...user,password:randomUUID()},'',401);
  const a=await page(first.cookie,true);
  assert.equal(a.id,user.id);
  const save={stamp:a.stamp,version:a.version,data:{...a.data,name:'Học viên',currentChapter:14,step:3,started:true,completed:{2:true,14:true},quizCorrect:{c2q1:true,c14q2:true,ex10:true}}};
  await post('save',save,first.cookie);
  await post('save',save,first.cookie,409);
  const second=await post('register',{...user,id:'other_test'});
  const b=await page(second.cookie,true);
  assert.deepEqual(b.data.completed,{});
  await post('save',save,second.cookie,401);
  await post('logout',{stamp:a.stamp},first.cookie);
  await page(first.cookie);
  await post('check',{stamp:a.stamp},first.cookie,401);
  const again=await post('login',user);
  const next=await page(again.cookie,true);
  assert.notEqual(a.stamp,next.stamp);
  assert.deepEqual(next.data,save.data);
  clock+=8*60*60*1000+1;
  await post('check',{stamp:next.stamp},again.cookie,401);
  await page(again.cookie);
  await page(second.cookie);
});
