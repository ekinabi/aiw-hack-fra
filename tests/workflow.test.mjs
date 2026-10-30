import {test} from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {createApp} from '../server/index.mjs';
import {intakeInput,readInputs} from '../server/intake.mjs';

async function setup(t){
  const app=createApp({databasePath:':memory:',apiKey:''});
  app.server.listen(0,'127.0.0.1');app.customerServer.listen(0,'127.0.0.1');
  await Promise.all([once(app.server,'listening'),once(app.customerServer,'listening')]);
  t.after(async()=>{await app.workflow.stop();await Promise.all([new Promise(r=>app.server.close(r)),new Promise(r=>app.customerServer.close(r))]);app.store.close();});
  const request=async(customer,path,body)=>{const r=await fetch(`http://127.0.0.1:${(customer?app.customerServer:app.server).address().port}/api${path}`,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});return {status:r.status,data:await r.json()};};
  const settle=async id=>{for(let i=0;i<100;i++){const c=app.store.get(id);if(['waiting_customer','needs_human','quality_review','failed'].includes(c.workflow?.status))return c;await new Promise(r=>setTimeout(r,5));}throw new Error('Workflow did not finish');};
  return {...app,request,settle};
}

test('kiosk serves both experiences and routes each API namespace correctly',async t=>{
  const {server,settle}=await setup(t),base=`http://127.0.0.1:${server.address().port}`;
  assert.match(await(await fetch(base)).text(),/Demo-Profil wechseln/);
  assert.match(await(await fetch(base+'/customer/view.html')).text(),/intake-form/);
  assert.match(await(await fetch(base+'/internal/view.html')).text(),/breadcrumb/);
  assert.equal((await(await fetch(base+'/customer/api/health')).json()).mode,'demo');
  assert.equal((await(await fetch(base+'/internal/api/health')).json()).liveAvailable,false);
  assert.equal((await fetch(base+'/customer/api/cases')).status,404);
  const response=await fetch(base+'/customer/api/intake',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({submissionId:randomUUID(),email:'kiosk@example.com',message:'Kiosk-Test: Gepäck doppelt berechnet.',attachments:[]})});
  assert.equal(response.status,202);const c=await settle((await response.json()).id);
  const cases=await(await fetch(base+'/internal/api/cases')).json();assert.ok(cases.some(item=>item.id===c.id));
});

test('phone-photo budget includes previous submissions without discarding existing attachments',async t=>{
  const {request,settle,store}=await setup(t),submissionId=randomUUID();
  const bytes=Buffer.alloc(1600000);bytes.set([255,216,255]);
  const photo={name:'phone.jpg',type:'image/jpeg',data:bytes.toString('base64'),sourceBytes:20*1024*1024,optimized:true};
  const result=await request(true,'/intake',{submissionId,email:'photos@example.com',message:'Bitte meine doppelte Gepäckgebühr prüfen.',attachments:[photo,photo]});
  assert.equal(result.status,202);const id=result.data.id;await settle(id);
  let c=(await request(false,`/cases/${id}/claim`,{version:store.get(id).version,reviewer:'Photo test'})).data;
  c=(await request(false,`/cases/${id}/review`,{version:c.version,reviewer:'Photo test',minutes:1,confirmed:true,notes:'Test einer Nachforderung.',action:'request_information'})).data;
  assert.equal(c.workflow.status,'waiting_customer');
  const inbox=await request(true,'/customer/status',{id,submissionId});assert.equal(inbox.data.remainingSourceBytes,10*1024*1024);
  const reply={id,submissionId,replyId:randomUUID(),message:'Noch ein Foto.',attachments:[photo]};
  assert.equal((await request(true,'/customer/reply',reply)).status,413);assert.equal(store.get(id).attachments.length,2);
  reply.attachments=[{...photo,sourceBytes:10*1024*1024}];assert.equal((await request(true,'/customer/reply',reply)).status,202);await settle(id);
  assert.equal(store.get(id).attachments.length,3);
});

test('customer intake is isolated, idempotent; reply resumes the same case; human response and quality approval create reusable reference',async t=>{
  const {request,settle,store}=await setup(t),submissionId=randomUUID();
  const body={submissionId,email:'test@example.com',message:'Mein Gepäck wurde doppelt berechnet. Bitte erstatten.',attachments:[],scopeConfirmed:true,priorRefund:false,bookingVerified:true};
  const intake=await request(true,'/intake',body);assert.equal(intake.status,202);const id=intake.data.id;
  assert.equal(store.get(id).scopeConfirmed,false);
  assert.equal((await request(true,'/intake',body)).data.id,id);
  assert.equal((await request(true,'/cases')).status,404);
  assert.equal((await request(true,'/customer/status',{id,submissionId:randomUUID()})).status,404);
  let c=await settle(id);assert.equal(c.workflow.status,'waiting_customer');
  const inbox=(await request(true,'/customer/status',{id,submissionId})).data;
  assert.equal(inbox.status,'reply_needed');assert.ok(!('analysis' in inbox));assert.ok(!('workflow' in inbox));
  const reply={id,submissionId,replyId:randomUUID(),message:'Meine Buchungsnummer ist DEMO12. Außerdem hatte mein Flug sechs Stunden Verspätung.',attachments:[]};
  assert.equal((await request(true,'/customer/reply',reply)).status,202);
  assert.equal((await request(true,'/customer/reply',reply)).status,200);
  c=await settle(id);assert.equal(c.booking,'DEMO12');assert.equal(c.workflow.status,'needs_human');
  c=(await request(false,`/cases/${id}/claim`,{version:c.version,reviewer:'Test Reviewer'})).data;assert.equal(c.workflow.status,'manual');
  assert.equal((await request(false,`/cases/${id}/claim`,{version:c.version,reviewer:'Other'})).status,409);
  c=(await request(false,`/cases/${id}/review`,{version:c.version,reviewer:'Test Reviewer',minutes:2,confirmed:true,notes:'Manuell geklärt.',action:'response'})).data;
  assert.equal(c.workflow.status,'quality_review');assert.equal(store.references().length,0);
  assert.equal((await request(false,`/cases/${id}/retry`,{version:c.version,mode:'demo'})).status,409);
  c=(await request(false,`/cases/${id}/quality`,{version:c.version,reviewer:'Quality Reviewer',decision:'approve',reason:'Eindeutige Referenz für Belegprüfung.'})).data;
  assert.equal(c.workflow.status,'closed');assert.equal(store.references().length,1);
  assert.deepEqual(store.references()[0].response,c.analysis.draft);assert.equal(store.references()[0].correction.notes,'Manuell geklärt.');
  assert.equal((await request(false,`/cases/${id}/quality`,{version:c.version,reviewer:'Q',decision:'approve',reason:'again'})).status,409);
});

test('complete demonstration case runs automatically; declined quality stays out of the library',async t=>{
  const {request,settle,workflow,store}=await setup(t);workflow.enqueue('CC-1042');
  let c=await settle('CC-1042');assert.equal(c.workflow.status,'quality_review');assert.equal(c.correspondence.at(-1).transport,'demo_inbox');
  assert.ok(c.workflow.steps.every(s=>s.status==='done'));
  c=(await request(false,'/cases/CC-1042/quality',{version:c.version,reviewer:'Q',decision:'history_only',reason:'Nicht generalisierbar.'})).data;
  assert.equal(c.workflow.status,'closed');assert.equal(store.references().length,0);
});

test('file-only intake works; structured data cannot self-approve; unread media require handoff',async t=>{
  const parsed=intakeInput({email:'test@example.com',attachments:[{name:'case.json',type:'application/json',text:JSON.stringify({booking:'DEMO99',scopeConfirmed:true,bookingVerified:true})}]});
  assert.equal(parsed.scopeConfirmed,false);assert.equal(readInputs(parsed,'demo').candidates.booking,'DEMO99');
  assert.equal(readInputs({...parsed,attachments:[{name:'bad.json',type:'application/json',text:'{broken'}]},'demo').issues.length,1);
  const {request,settle}=await setup(t);
  const r=await request(true,'/intake',{submissionId:randomUUID(),email:'test@example.com',attachments:[{name:'receipt.pdf',type:'application/pdf',data:Buffer.from('%PDF-1.4\nDemo').toString('base64')}]});
  const c=await settle(r.data.id);assert.equal(c.workflow.status,'needs_human');assert.match(c.workflow.reasons.join(' '),/nicht gelesen|Live-KI/);
});
