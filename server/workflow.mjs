import {randomUUID} from 'node:crypto';
import {HttpError} from './validation.mjs';
import {demoMapping,workflowDecision,templateDraft,DECISION_VERSION,isSimpleBagDamage} from './engine.mjs';
import {readInputs} from './intake.mjs';

export const stages=[['received','Eingang'],['reading','Input lesen'],['matching','Referenzen abgleichen'],['checking','Regeln prüfen'],['drafting','Antwort erstellen']];
export const activeStates=['queued','reading','matching','checking','drafting'];
const now=()=>new Date().toISOString();

export function deliverLocally(c,kind){
  c.correspondence=[...(c.correspondence||[]),{id:randomUUID(),direction:'outbound',kind,at:now(),subject:c.analysis.draft.subject,text:c.analysis.draft.body,transport:'demo_inbox',sourceIds:c.analysis.decision.sourceIds}];
  c.workflow.status=kind==='information_request'?'waiting_customer':'quality_review';
  if(kind==='information_request')c.workflow.informationRequests=(c.workflow.informationRequests||0)+1;
  c.workflow.detail=kind==='information_request'?'Nachforderung im Demo-Postfach zugestellt. Warten auf Kundenantwort.':'Antwort im Demo-Postfach zugestellt. Qualitätsreview steht aus.';
  c.workflow.finishedAt=now();
}

function informationRequest(c,decision){
  const needs=[...decision.missing];
  if(!needs.length)return null;
  const english=c.language==='en';
  return {subject:english?'Additional information for your request':'Rückfrage zu Ihrem Anliegen',body:english?`Hello,\n\nThank you for your message. To continue reviewing your request, please provide:\n\n${needs.map(n=>'• '+n).join('\n')}\n\nYou can add your reply and supporting documents to this case.\n\nKind regards,\nCondor Customer Care`:`Guten Tag,\n\nvielen Dank für Ihre Nachricht. Damit wir Ihr Anliegen weiter prüfen können, benötigen wir noch:\n\n${needs.map(n=>'• '+n).join('\n')}\n\nSie können Ihre Antwort und die Unterlagen direkt zu diesem Anliegen ergänzen.\n\nFreundliche Grüße\nIhr Condor Customer Care Team`};
}

export function createWorkflow({store,busy,apiKey,model,mapper,drafter,parallel=false}) {
  const queue=[],tasks=new Set();let running=false,closed=false;
  async function persist(c){c.version++;c.updatedAt=now();await store.save(c);return c;}
  async function transition(id,key,detail){
    const c=await store.get(id),at=now();
    for(const s of c.workflow.steps)if(s.status==='active'){s.status='done';s.finishedAt=at;}
    const step=c.workflow.steps.find(s=>s.key===key);
    if(step){step.status='active';step.startedAt=at;}
    c.workflow.status=key;c.workflow.detail=detail;await persist(c);
    await store.event(id,'workflow_step',{state:key,detail});
  }
  async function process(id){
    const started=Date.now();let c,mode;
    try {
      c=await store.get(id);mode=c.workflow.mode;
      await transition(id,'reading','Nachricht und Dateien werden eingelesen.');
      c=await store.get(id);c.inputReading=readInputs(c,mode);if(!c.booking&&c.inputReading.candidates.booking)c.booking=c.inputReading.candidates.booking;await persist(c);
      await transition(id,'matching',mode==='live'?'Modell liest Belege und gleicht vorhandene Lösungen ab.':'Lokale Demo-Zuordnung wird ausgeführt.');
      c=await store.get(id);c.approvedReferences=await store.references();const usedReferences=c.approvedReferences;
      let mapping;
      try{mapping=mode==='live'?await mapper(c,{apiKey,model}):demoMapping(c);}
      catch(error){
        if(!isSimpleBagDamage(c)||error.status!==502)throw error;
        mapping={...demoMapping(c),automationFallback:true,rationale:'Regelbasierte Eingangsbestätigung einer eindeutigen Gepäckschadensmeldung; Live-KI war nicht verfügbar. Keine Schadensbewertung.'};
        await store.event(id,'classification_fallback',{reason:error.message});
      }
      mapping.extractedFacts=[...c.inputReading.facts,...mapping.extractedFacts];
      // A model may report gaps; parsing failures are always retained by the server.
      mapping.conflicts=[...mapping.conflicts,...c.inputReading.issues];
      c=await store.get(id);const found=mapping.caseFacts;
      if(found){if(c.booking&&found.booking&&c.booking.toUpperCase()!==found.booking.toUpperCase())mapping.conflicts.push('Die extrahierte Buchung widerspricht der vorhandenen Referenz.');if(!c.booking&&found.booking)c.booking=found.booking.toUpperCase();if(!c.flight&&found.flight)c.flight=found.flight;if(!c.amount&&found.requestedAmount!==null)c.amount=found.requestedAmount;if(found.currency)c.currency=found.currency;await persist(c);}
      await transition(id,'checking','Vollständigen Fall, Nachweise und anwendbare Regeln prüfen.');
      c=await store.get(id);const decision=workflowDecision(c,mapping,mode);
      await transition(id,'drafting','Ein Antwortentwurf wird aus der Entscheidung erstellt.');
      const requested=decision.route==='missing'?informationRequest(c,decision):null;
      // Requests use exact server-derived gaps; model prose cannot change the next action.
      const draft=requested||(decision.action==='damaged_bag_acknowledgement'?templateDraft(c,decision):mode==='live'?await drafter(c,mapping,decision,{apiKey,model}):templateDraft(c,decision));
      c=await store.get(id);
      const at=now();for(const s of c.workflow.steps)if(s.status==='active'){s.status='done';s.finishedAt=at;}
      const requiresHuman=decision.route==='specialist';
      const actualMode=mapping.automationFallback?'demo':mode;
      if(mapping.automationFallback)c.workflow.mode='demo';
      c.analysis={id:randomUUID(),at,mode:actualMode,model:actualMode==='live'?model:null,mapping,decision,draft,originalDraft:structuredClone(draft),elapsedMs:Date.now()-started,referenceIds:usedReferences.filter(r=>r.category===mapping.issues[0]?.category).map(r=>r.id)};
      c.workflow.status=requiresHuman?'needs_human':'completed';
      c.workflow.detail=requiresHuman?'Automatik pausiert. Ein Mensch muss die offenen Punkte klären.':'Antwortentwurf automatisch vorbereitet. Kein Versand und keine Zahlung ausgeführt.';
      c.workflow.reasons=requiresHuman?[...decision.reasons,...decision.missing]:[];
      c.workflow.finishedAt=at;c.workflow.owner=null;c.review=null;c.quality=null;
      if(!requiresHuman)deliverLocally(c,requested?'information_request':'response');
      await persist(c);
      await store.event(id,'workflow_finished',{state:c.workflow.status,mode,decision,mapping,draft,elapsedMs:c.analysis.elapsedMs});
    }catch(error){
      c=await store.get(id);for(const s of c.workflow.steps)if(s.status==='active'){s.status='failed';s.finishedAt=now();}
      c.workflow.status='failed';c.workflow.detail='Automatische Verarbeitung unterbrochen.';
      c.workflow.reasons=[error instanceof HttpError?error.message:'Technischer Fehler. Bitte die Verarbeitung erneut starten oder den Fall übernehmen.'];await persist(c);
      await store.event(id,'workflow_failed',{reasons:c.workflow.reasons});
    }finally{busy.delete(id);}
  }
  async function drain(){
    if(running||closed)return;running=true;
    try{while(queue.length&&!closed)await process(queue.shift());}finally{running=false;}
  }
  async function enqueue(id,{mode=apiKey?'live':'demo',restart=false}={}){
    if(closed)throw new HttpError(503,'Server wird beendet.');
    if(busy.has(id))throw new HttpError(409,'Dieser Fall wird bereits verarbeitet.');
    if(!['live','demo'].includes(mode))throw new HttpError(400,'Ungültiger Verarbeitungsmodus.');
    if(mode==='live'&&!apiKey)throw new HttpError(503,'Die Live-KI benötigt einen API-Key.');
    const c=await store.get(id);
    if(!restart&&activeStates.includes(c.workflow?.status)&&Date.parse(c.workflow.leaseUntil)>Date.now())throw new HttpError(409,'Dieser Fall wird bereits verarbeitet.');
    c.workflow={status:'queued',mode,informationRequests:c.workflow?.informationRequests||0,leaseUntil:new Date(Date.now()+330000).toISOString(),owner:null,detail:'Eingegangen. Die Verarbeitung startet automatisch.',reasons:[],startedAt:now(),steps:stages.map(([key,label])=>({key,label,status:key==='received'?'done':'pending',...(key==='received'?{finishedAt:now()}: {})}))};
    c.analysis=null;c.review=null;await persist(c);await store.event(id,'workflow_queued',{mode});
    busy.add(id);if(parallel){const task=process(id).catch(()=>{}).finally(()=>tasks.delete(task));tasks.add(task);}else{queue.push(id);setImmediate(drain);}return c;
  }
  async function resume(){
    // Durable checkpoints survive restarts; only the local inbox is used for delivery.
    let refreshed=0;
    for(const summary of await store.list()){
      if(summary.workflow?.status==='needs_human'&&!busy.has(summary.id)){
        const c=await store.get(summary.id);
        const oldVersion=c.analysis?.decision.version;
        if((!oldVersion||(oldVersion!==DECISION_VERSION&&isSimpleBagDamage(c)))&&!c.review&&!c.workflow.owner){
          if(refreshed>=2)continue;
          refreshed++;
          try{await enqueue(c.id,{mode:c.demo?'demo':apiKey?'live':'demo'});}catch(error){if(error.status!==409)throw error;}
          continue;
        }
      }
      if(summary.workflow&&(!activeStates.includes(summary.workflow.status)||busy.has(summary.id)||(parallel&&Date.parse(summary.workflow.leaseUntil)>Date.now())))continue;
      try{
      const c=await store.get(summary.id);
      if(c.workflow&&activeStates.includes(c.workflow.status)){
        if(busy.has(c.id)||(parallel&&Date.parse(c.workflow.leaseUntil)>Date.now()))continue;
        if(parallel){c.workflow.status='failed';c.workflow.reasons=['Die Serverfunktion wurde unterbrochen. Bitte erneut starten oder übernehmen.'];try{await persist(c);}catch(e){if(e.status!==409)throw e;}continue;}
        if(c.workflow.mode==='live'&&!apiKey){c.workflow.status='failed';c.workflow.reasons=['Live-Verarbeitung kann ohne API-Key nicht fortgesetzt werden.'];await persist(c);await store.event(c.id,'workflow_failed',{reasons:c.workflow.reasons});}
        else await enqueue(c.id,{mode:c.workflow.mode,restart:true});
      }
      else if(!c.workflow){
        if(c.review){c.workflow={status:'reviewed',mode:c.analysis?.mode||'demo',steps:stages.map(([key,label])=>({key,label,status:'done'})),detail:'Früherer Review übernommen.',reasons:[],owner:c.review.reviewer};await persist(c);}
        else if(c.analysis){c.workflow={status:c.analysis.decision.route==='ready'?'completed':'needs_human',mode:c.analysis.mode,steps:stages.map(([key,label])=>({key,label,status:'done'})),detail:'Vorhandene Analyse übernommen.',reasons:[...c.analysis.decision.reasons,...c.analysis.decision.missing],owner:null};await persist(c);}
        else await enqueue(c.id,{mode:c.demo?'demo':apiKey?'live':'demo'});
      }
      }catch(error){if(error.status!==409)throw error;}
    }
  }
  return {enqueue,resume,async idle(){while(running||queue.length||tasks.size)await new Promise(resolve=>setTimeout(resolve,20));},async stop(){closed=true;while(running||tasks.size)await new Promise(resolve=>setTimeout(resolve,20));}};
}
