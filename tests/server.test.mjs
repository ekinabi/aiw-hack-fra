import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {request as httpRequest} from 'node:http';
import {createApp} from '../server/index.mjs';
import {createStore} from '../server/store.mjs';
import {seedCases} from '../server/knowledge.mjs';
import {demoMapping,templateDraft} from '../server/engine.mjs';

async function setup(t,options={}){
  const app=createApp({databasePath:':memory:',...options});app.server.listen(0,'127.0.0.1');await once(app.server,'listening');
  t.after(async()=>{await new Promise(resolve=>app.server.close(resolve));app.store.close();});
  const base=`http://127.0.0.1:${app.server.address().port}`;
  const request=async(path,method='GET',body,headers={})=>{const r=await fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...headers},body:body?JSON.stringify(body):undefined});return {status:r.status,data:r.headers.get('content-type')?.includes('application/json')?await r.json():await r.text(),headers:r.headers};};
  return {...app,request,base};
}
test('full workflow persists draft, review, edits and audit; blocks stale and invalid reviews',async t=>{
  const {request}=await setup(t);
  const initial=(await request('/api/cases/CC-1042')).data;
  let response=await request('/api/cases/CC-1042/analyze','POST',{version:initial.version,mode:'demo'});
  assert.equal(response.status,200);let c=response.data;assert.equal(c.analysis.decision.route,'ready');
  assert.equal((await request('/api/cases/CC-1042/review','POST',{version:c.version,reviewer:'',minutes:1,notes:'',confirmed:true})).status,400);
  assert.equal((await request('/api/cases/CC-1042/draft','PUT',{version:initial.version,draft:c.analysis.draft})).status,409);
  c=(await request('/api/cases/CC-1042/draft','PUT',{version:c.version,draft:{...c.analysis.draft,body:'Geprüfter Entwurf für die Demo.'}})).data;
  c=(await request('/api/cases/CC-1042/review','POST',{version:c.version,reviewer:'Test Reviewer',minutes:2.5,notes:'Formulierung präzisiert.',confirmed:true})).data;
  assert.equal(c.review.edited,true);assert.equal(c.review.minutes,2.5);
  const email=await request('/api/cases/CC-1042/email');assert.equal(email.status,200);assert.match(email.data,/X-Unsent: 1/);assert.match(email.data,/Content-Transfer-Encoding: base64/);
  const events=(await request('/api/cases/CC-1042/history')).data;assert.equal(events[0].type,'reviewed');assert.equal(events[0].draft.body,'Geprüfter Entwurf für die Demo.');
  c=(await request('/api/cases/CC-1042','PUT',{version:c.version,input:{...c,amount:60}})).data;assert.equal(c.analysis,null);assert.equal(c.review,null);
});
test('live mode with mocked API maps and drafts, but never approves unapproved policy',async t=>{
  let mapped=0,drafted=0;
  const {request}=await setup(t,{apiKey:'test-secret',mapper:async c=>{mapped++;return demoMapping(c);},drafter:async(c,m,d)=>{drafted++;return templateDraft(c,d);}});
  const health=await request('/api/health');assert.equal(health.data.liveAvailable,true);assert.ok(!JSON.stringify(health).includes('test-secret'));
  const r=await request('/api/cases/CC-1042/analyze','POST',{version:1,mode:'live'});assert.equal(r.status,200);assert.equal(r.data.analysis.mode,'live');assert.equal(r.data.analysis.decision.route,'specialist');assert.equal(mapped,1);assert.equal(drafted,1);
});
test('missing API key errors explicitly and retains prior case',async t=>{
  const {request}=await setup(t,{apiKey:''});const r=await request('/api/cases/CC-1042/analyze','POST',{version:1,mode:'live'});assert.equal(r.status,503);assert.equal((await request('/api/cases/CC-1042')).data.analysis,null);
});
test('failed LLM draft does not save a partial decision',async t=>{
  const {request}=await setup(t,{apiKey:'test',mapper:async c=>demoMapping(c),drafter:async()=>{throw new Error('upstream failed');}});
  assert.equal((await request('/api/cases/CC-1042/analyze','POST',{version:1,mode:'live'})).status,500);assert.equal((await request('/api/cases/CC-1042')).data.version,1);
});
test('concurrent analyses are serialized per case',async t=>{
  let release,started;
  const ready=new Promise(r=>started=r),hold=new Promise(r=>release=r);
  const {request}=await setup(t,{apiKey:'test',mapper:async c=>{started();await hold;return demoMapping(c);},drafter:async(c,m,d)=>templateDraft(c,d)});
  const first=request('/api/cases/CC-1042/analyze','POST',{version:1,mode:'live'});await ready;
  const second=await request('/api/cases/CC-1042/analyze','POST',{version:1,mode:'live'});assert.equal(second.status,409);release();assert.equal((await first).status,200);
});
test('origin restrictions, host validation, static allowlist and no-secret responses',async t=>{
  const {request,base}=await setup(t);
  assert.equal((await request('/api/cases','POST',seedCases[0],{Origin:'https://attacker.example'})).status,403);
  const hostStatus=await new Promise((resolve,reject)=>{const r=httpRequest(base+'/api/health',{headers:{Host:'attacker.example'}},res=>{res.resume();resolve(res.statusCode);});r.on('error',reject);r.end();});
  assert.equal(hostStatus,403);
  assert.equal((await request('/.env')).status,404);assert.equal((await request('/server/index.mjs')).status,404);
  const page=await request('/');assert.equal(page.status,200);assert.match(page.headers.get('content-security-policy'),/frame-ancestors 'none'/);
});
test('SQLite records survive store restart',()=>{
  const directory=mkdtempSync(join(tmpdir(),'condor-test-')),path=join(directory,'test.sqlite');
  try{let store=createStore(path);const c=store.create({...seedCases[0],name:'Persistence Test'});store.event(c.id,'test_saved');store.close();store=createStore(path);assert.equal(store.get(c.id).name,'Persistence Test');assert.equal(store.history(c.id)[0].type,'test_saved');store.close();}finally{rmSync(directory,{recursive:true,force:true});}
});
