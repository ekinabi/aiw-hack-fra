import test from 'node:test';
import assert from 'node:assert/strict';
import {createApp} from '../server/index.mjs';
import {intakeInput} from '../server/intake.mjs';
import {demoMapping,DECISION_VERSION} from '../server/engine.mjs';

test('live intake requests missing evidence automatically, then processes the reply without manual flags',async()=>{
  let drafts=0;
  const app=createApp({databasePath:':memory:',apiKey:'test-only',mapper:async c=>demoMapping(c),drafter:async()=>{drafts++;return{subject:'Vorschlag',body:'Eine Zahlung von 45 EUR zur Erstattung vorgeschlagen; keine Zahlung ausgeführt.'};}});
  try{
    const created=app.store.create(intakeInput({email:'test@example.com',message:'Gepäckgebühr doppelt belastet.',attachments:[]}));
    await app.workflow.enqueue(created.id,{mode:'live'});await app.workflow.idle();let c=app.store.get(created.id);
    assert.equal(c.workflow.status,'waiting_customer');assert.equal(drafts,0);assert.match(c.correspondence.at(-1).text,/Transaktionsnummern/);assert.doesNotMatch(c.correspondence.at(-1).text,/manuell|intern|Freigabe/);
    const payments=['A','B'].map(id=>({id,booking:'TEST26',service:'Gepäck',amount:45,currency:'EUR'}));
    c.message+='\nMeine Buchungsnummer ist TEST26.';
    c.attachments=[{name:'zahlungen.json',type:'application/json',text:JSON.stringify({booking:'TEST26',payments})}];c.version++;app.store.save(c);
    await app.workflow.enqueue(c.id,{mode:'live'});await app.workflow.idle();c=app.store.get(c.id);
    assert.equal(c.workflow.status,'quality_review');assert.equal(c.analysis.decision.amount,45);assert.equal(c.analysis.decision.version,DECISION_VERSION);assert.equal(c.scopeConfirmed,false);assert.equal(c.bookingVerified,false);assert.deepEqual(c.payments,[]);assert.equal(drafts,1);assert.equal(c.correspondence.at(-1).transport,'demo_inbox');
  }finally{await app.workflow.stop();app.store.close();}
});

test('old automatic blockers are reevaluated once while claimed cases remain with their owner',async()=>{
  const app=createApp({databasePath:':memory:',apiKey:''});
  try{
    for(const id of ['CC-1042','CC-1043']){const c=app.store.get(id);c.workflow={status:id==='CC-1042'?'needs_human':'manual',owner:id==='CC-1043'?'Agent':null,mode:'demo'};c.analysis={decision:{route:'specialist'}};c.version++;app.store.save(c);}
    await app.workflow.resume();await app.workflow.idle();
    assert.equal(app.store.get('CC-1042').workflow.status,'quality_review');assert.equal(app.store.get('CC-1043').workflow.owner,'Agent');
    const version=app.store.get('CC-1042').version;await app.workflow.resume();await app.workflow.idle();assert.equal(app.store.get('CC-1042').version,version);
  }finally{await app.workflow.stop();app.store.close();}
});
