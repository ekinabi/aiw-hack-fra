import {test} from 'node:test';
import assert from 'node:assert/strict';
import {seedCases} from '../server/knowledge.mjs';
import {demoMapping,decide,templateDraft,workflowDecision} from '../server/engine.mjs';
import {validateInput} from '../server/validation.mjs';
import {validateMapping,structuredResponse,inputContent} from '../server/llm.mjs';
const sample=()=>structuredClone(seedCases[0]);
const assess=(c,mode='demo')=>decide(c,demoMapping(c),mode);

test('simulation automation is independent of LLM mode and cannot approve a real payment',()=>{
  const c=sample();c.demo=false;c.scopeConfirmed=c.bookingVerified=c.refundChecked=false;
  const mapping={...demoMapping(c),paymentEvidence:c.payments.map(({settled,...p})=>({...p,source:'Kundennachricht'}))};c.payments=[];
  const result=workflowDecision(c,mapping,'live');assert.equal(result.route,'ready');assert.equal(result.execution,'simulation');assert.equal(result.amount,45);assert.equal(result.requiresReview,false);
  assert.equal(decide(c,mapping,'live').route,'specialist');
  assert.equal(workflowDecision(c,{...mapping,paymentEvidence:[]},'live').route,'missing');
  assert.equal(workflowDecision(c,{...mapping,solutionId:null,paymentEvidence:[],evidenceGaps:['Zahlungsbeleg fehlt.']},'live').route,'missing');
  for(const change of [{id:mapping.paymentEvidence[0].id},{booking:'OTHER'},{amount:99},{source:'invented.pdf'}]){
    const altered=structuredClone(mapping);Object.assign(altered.paymentEvidence[1],change);assert.equal(workflowDecision(c,altered,'live').route,'specialist');
  }
  assert.equal(workflowDecision(c,{...mapping,conflicts:['Frühere Erstattung vorhanden.'],evidenceGaps:['Beleg fehlt.']},'live').route,'specialist');
  assert.equal(workflowDecision({...c,workflow:{informationRequests:3}},{...mapping,paymentEvidence:[]},'live').route,'specialist');
});

test('optimized phone photos retain original-size limits and reject invalid size metadata',()=>{
  const photo={name:'phone.jpg',type:'image/jpeg',data:Buffer.from([255,216,255,0]).toString('base64'),sourceBytes:20*1024*1024,optimized:true};
  const c=sample();c.attachments=[photo];
  assert.equal(validateInput(c).attachments[0].sourceBytes,20*1024*1024);
  assert.equal(validateInput(c).attachments[0].optimized,true);
  for(const size of [20*1024*1024+1,-1,0,3,1.5,'200']){c.attachments=[{...photo,sourceBytes:size}];assert.throws(()=>validateInput(c),/Dateigröße/);}
  c.attachments=[photo,photo,{...photo,sourceBytes:10*1024*1024}];assert.equal(validateInput(c).attachments.length,3);
  c.attachments=[photo,photo,{...photo,sourceBytes:10*1024*1024+1}];assert.throws(()=>validateInput(c),/50 MB/);
});

test('three brief scenarios: eligible, missing evidence, whole-case specialist',()=>{
  assert.deepEqual(seedCases.map(c=>assess(c).route),['ready','missing','specialist']);
  assert.equal(assess(seedCases[2]).amount,null);
});
test('live mapping cannot authorize payment under a synthetic policy',()=>{
  const d=assess(sample(),'live');assert.equal(d.route,'specialist');assert.equal(d.amount,null);assert.match(d.reasons.join(' '),/freigegebene/);
});
test('duplicate IDs, wrong booking, different service or amount cannot pass',()=>{
  for(const change of [{id:'PAY-101'},{booking:'OTHER'},{service:'Other bag'},{amount:46},{currency:'USD'}]){
    const c=sample();Object.assign(c.payments[1],change);assert.equal(assess(c).route,'specialist');
  }
});
test('unsettled payment and unverified case scope require evidence',()=>{
  const c=sample();c.payments[1].settled=false;assert.equal(assess(c).route,'missing');
  c.payments[1].settled=true;c.scopeConfirmed=false;assert.equal(assess(c).route,'missing');
});
test('prior refunds, exceptions, conflicts and linked cases are escalated',()=>{
  for(const key of ['priorRefund','exception','conflict','linked']){const c=sample();c[key]=true;assert.equal(assess(c).route,'specialist');}
});
test('unread binary attachments in demo block a ready recommendation',()=>{
  const c=sample();c.attachments=[{name:'receipt.pdf',type:'application/pdf',data:'JVBERi0='}];assert.equal(assess(c).route,'specialist');
});
test('text attachment containing another issue escalates the full case',()=>{
  const c=sample();c.attachments=[{name:'followup.txt',type:'text/plain',text:'Außerdem hatte mein Flug sechs Stunden Verspätung.'}];assert.equal(assess(c).route,'specialist');
});
test('uncertain or fabricated LLM mappings fail closed',()=>{
  const c=sample(),m=demoMapping(c);m.uncertain=true;assert.equal(decide(c,m,'demo').route,'specialist');
  assert.throws(()=>validateMapping({...m,solutionId:'invented'}));
  assert.throws(()=>validateMapping({...m,issues:[]}));
  assert.throws(()=>validateMapping({...m,evidenceGaps:'none'}));
});
test('strict input validation discards client-supplied analysis and rejects malformed payments',()=>{
  const c=sample();assert.equal(validateInput({...c,analysis:{approved:true}}).analysis,undefined);
  assert.throws(()=>validateInput({...c,payments:[{...c.payments[0],amount:'45'}]}));
  assert.throws(()=>validateInput({...c,attachments:[{name:'fake.pdf',type:'application/pdf',data:Buffer.from('not a PDF').toString('base64')}]}));
});
test('binary files become multimodal API inputs; email and mailbox access keys are omitted',()=>{
  const c=sample();c.submissionId='private-mailbox-key';c.correspondence=[{id:c.submissionId,direction:'inbound',text:'Customer reply'}];c.attachments=[{name:'receipt.pdf',type:'application/pdf',data:'JVBERi0='},{name:'photo.png',type:'image/png',data:'abc'}];const content=inputContent(c);
  assert.deepEqual(content.map(x=>x.type),['input_text','input_file','input_image']);assert.ok(!content[0].text.includes(c.email));
  assert.ok(!content[0].text.includes(c.submissionId));assert.ok(content[0].text.includes('Customer reply'));
  assert.equal(JSON.parse(inputContent({...c,amount:0})[0].text).case.amount,null);
  assert.equal(JSON.parse(content[0].text).case.amount,c.amount);
  assert.ok(!('demo' in JSON.parse(content[0].text).case));
});
test('API adapter uses Responses schema, handles success, refusal, failure and incomplete results',async()=>{
  let sent;
  const options={apiKey:'test',model:'test-model',schema:{type:'object'},name:'test',instructions:'test',content:[],fetchImpl:async(url,init)=>{sent={url,...JSON.parse(init.body)};return {ok:true,json:async()=>({status:'completed',output:[{content:[{type:'output_text',text:'{"ok":true}'}]}]})};}};
  assert.deepEqual(await structuredResponse(options),{ok:true});assert.equal(sent.store,false);assert.equal(sent.text.format.strict,true);assert.equal(sent.url,'https://api.openai.com/v1/responses');
  for(const data of [{status:'incomplete'},{status:'completed',output:[{content:[{type:'refusal'}]}]},{status:'completed',output:[{content:[{type:'output_text',text:'broken'}]}]}]){
    await assert.rejects(structuredResponse({...options,fetchImpl:async()=>({ok:true,json:async()=>data})}));
  }
  await assert.rejects(structuredResponse({...options,fetchImpl:async()=>({ok:false,status:401})}),/401/);
});
test('email drafts remain pending and support both languages',()=>{
  const c=sample();assert.match(templateDraft(c,assess(c)).body,/Eine Erstattung ist bisher nicht erfolgt/);
  c.language='en';assert.match(templateDraft(c,assess(c)).body,/No refund has been issued/);
});
