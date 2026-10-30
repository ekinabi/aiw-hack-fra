import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {createPostgresStore} from '../server/postgres-store.mjs';
import {createApp} from '../server/index.mjs';
import {createHostedHandler} from '../server/hosting.mjs';
import {seedCases} from '../server/knowledge.mjs';

test('Postgres SQL persists across app instances, deduplicates intake, rejects stale writes and commits quality atomically',async t=>{
  const db=new PGlite();t.after(()=>db.close());
  const query=async(text,values)=>(await db.query(text,values)).rows;
  const store=await createPostgresStore('',{query,seed:true});
  const app=createApp({store,hosted:true,apiKey:''});t.after(()=>app.workflow.stop());
  const input={...seedCases[0],submissionId:randomUUID()};
  const [a,b]=await Promise.all([store.create(input),store.create(input)]);assert.equal(a.id,b.id);
  const second=await createPostgresStore('',{query});assert.equal((await second.findSubmission(input.submissionId)).id,a.id);
  const stale=await store.get(a.id);a.name='Updated';a.version++;await store.save(a);stale.name='Stale';stale.version++;
  await assert.rejects(store.save(stale),{status:409});assert.equal((await second.get(a.id)).name,'Updated');
  await app.workflow.enqueue('CC-1042');await app.workflow.idle();
  const c=await store.get('CC-1042');assert.equal(c.workflow.status,'quality_review');
  c.quality={decision:'approve',reason:'Synthetic example',reviewer:'Test',at:new Date().toISOString()};c.workflow.status='closed';c.version++;
  await store.completeQuality(c);assert.equal((await second.references()).length,1);
  await assert.rejects(store.completeQuality({...c,quality:{...c.quality,decision:'history_only'}}),{status:409});assert.equal((await store.references()).length,1);
  assert.equal((await store.list()).find(x=>x.id===a.id).name,'Updated');assert.ok((await store.history('CC-1042')).some(e=>e.type==='workflow_finished'));
});

test('hosted routes isolate customers, require employee credentials, handle parsed bodies and return JSON configuration errors',async t=>{
  const app=createApp({databasePath:':memory:',hosted:true,apiKey:''}),pending=[];
  const env={INTERNAL_USERNAME:'test-reviewer',INTERNAL_PASSWORD:'test-password-only'};
  let configured=true;
  const handler=createHostedHandler({env,after:p=>pending.push(p),getApp:async()=>{if(!configured){const e=new Error();e.code='CONFIG_MISSING';throw e;}return app;}});
  const server=createServer(async(req,res)=>{if(req.method==='POST'){let data='';for await(const part of req)data+=part;req.body=JSON.parse(data);}await handler(req,res);});
  server.listen(0,'127.0.0.1');await once(server,'listening');
  t.after(async()=>{await Promise.all(pending);await app.workflow.stop();await new Promise(r=>server.close(r));app.store.close();});
  const auth='Basic '+Buffer.from(`${env.INTERNAL_USERNAME}:${env.INTERNAL_PASSWORD}`).toString('base64');
  const request=async(path,{body,authenticated=false}={})=>fetch(`http://127.0.0.1:${server.address().port}${path}`,{method:body?'POST':'GET',headers:{...(body?{'Content-Type':'application/json'}:{}),...(authenticated?{Authorization:auth}:{})},body:body?JSON.stringify(body):undefined});
  assert.equal((await request('/api/cases')).status,404);
  const denied=await request('/internal/api/cases');assert.equal(denied.status,401);assert.match(denied.headers.get('www-authenticate'),/Basic/);
  assert.equal((await request('/api/dispatch?audience=internal&route=api/cases')).status,401);
  const page=await request('/internal',{authenticated:true});assert.equal(page.status,200);assert.match(await page.text(),/data-api-base="\/internal\/api"/);
  assert.equal((await request('/internal/app.js',{authenticated:true})).status,200);
  const health=await request('/api/dispatch?audience=internal&route=api/health',{authenticated:true});assert.equal((await health.json()).customerUrl,'/');
  const submissionId=randomUUID();const intake=await request('/api/intake',{body:{submissionId,email:'test@example.com',message:'Doppelte Gepäckgebühr'}});assert.equal(intake.status,202);
  const {id}=await intake.json();await app.workflow.idle();const status=await request('/api/customer/status',{body:{id,submissionId}});assert.equal((await status.json()).status,'reply_needed');
  configured=false;const missing=await request('/api/health');assert.equal(missing.status,503);assert.match((await missing.json()).error,/DATABASE_URL/);
});
