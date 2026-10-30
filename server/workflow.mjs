import {randomUUID} from 'node:crypto';
import {HttpError} from './validation.mjs';
import {demoMapping,workflowDecision,templateDraft} from './engine.mjs';
import {readInputs} from './intake.mjs';

export const stages=[['received','Eingang'],['reading','Input lesen'],['matching','Referenzen abgleichen'],['checking','Regeln prüfen'],['drafting','Antwort erstellen']];
export const activeStates=['queued','reading','matching','checking','drafting'];
const now=()=>new Date().toISOString();

export function deliverLocally(c,kind){
  c.correspondence=[...(c.correspondence||[]),{id:randomUUID(),direction:'outbound',kind,at:now(),subject:c.analysis.draft.subject,text:c.analysis.draft.body,transport:'demo_inbox',sourceIds:c.analysis.decision.sourceIds}];
  c.workflow.status=kind==='information_request'?'waiting_customer':'quality_review';
  c.workflow.detail=kind==='information_request'?'Nachforderung im Demo-Postfach zugestellt. Warten auf Kundenantwort.':'Antwort im Demo-Postfach zugestellt. Qualitätsreview steht aus.';
  c.workflow.finishedAt=now();
}

function informationRequest(c,mapping){
  const needs=[...mapping.evidenceGaps];
  if(!c.booking)needs.push('Ihre Buchungsnummer oder Buchungsbestätigung');
  // Demo-only examples have structured, manually verified payment evidence.
  if(c.demo&&c.payments.length<2)needs.push('den fehlenden zweiten Zahlungsbeleg zur doppelten Belastung');
  if(!needs.length)return null;
  const english=c.language==='en';
  return {subject:english?'Additional information for your request':'Rückfrage zu Ihrem Anliegen',body:english?`Hello,\n\nThank you for your message. To continue reviewing your request, please provide:\n\n${needs.map(n=>'• '+n).join('\n')}\n\nYou can add your reply and supporting documents to this case.\n\nKind regards,\nCondor Customer Care`:`Guten Tag,\n\nvielen Dank für Ihre Nachricht. Damit wir Ihr Anliegen weiter prüfen können, benötigen wir noch:\n\n${needs.map(n=>'• '+n).join('\n')}\n\nSie können Ihre Antwort und die Unterlagen direkt zu diesem Anliegen ergänzen.\n\nFreundliche Grüße\nIhr Condor Customer Care Team`};
}

export function createWorkflow({store,busy,apiKey,model,mapper,drafter}) {
  const queue=[];let running=false,closed=false;
  function persist(c){c.version++;c.updatedAt=now();store.save(c);return c;}
  function transition(id,key,detail){
    const c=store.get(id),at=now();
    for(const s of c.workflow.steps)if(s.status==='active'){s.status='done';s.finishedAt=at;}
    const step=c.workflow.steps.find(s=>s.key===key);
    if(step){step.status='active';step.startedAt=at;}
    c.workflow.status=key;c.workflow.detail=detail;persist(c);
    store.event(id,'workflow_step',{state:key,detail});
  }
  async function process(id){
    const started=Date.now();let c=store.get(id),mode=c.workflow.mode;
    try {
      transition(id,'reading','Nachricht und Dateien werden eingelesen.');
      c=store.get(id);c.inputReading=readInputs(c,mode);if(!c.booking&&c.inputReading.candidates.booking)c.booking=c.inputReading.candidates.booking;persist(c);
      transition(id,'matching',mode==='live'?'Modell liest Belege und gleicht vorhandene Lösungen ab.':'Lokale Demo-Zuordnung wird ausgeführt.');
      c=store.get(id);c.approvedReferences=store.references();
      const mapping=mode==='live'?await mapper(c,{apiKey,model}):demoMapping(c);
      mapping.extractedFacts=[...c.inputReading.facts,...mapping.extractedFacts];
      // A model may report gaps; parsing failures are always retained by the server.
      mapping.conflicts=[...mapping.conflicts,...c.inputReading.issues];
      c=store.get(id);const found=mapping.caseFacts;
      if(found){if(!c.booking&&found.booking)c.booking=found.booking;if(!c.flight&&found.flight)c.flight=found.flight;if(!c.amount&&found.requestedAmount!==null)c.amount=found.requestedAmount;if(found.currency)c.currency=found.currency;persist(c);}
      transition(id,'checking','Vollständigen Fall, Nachweise und anwendbare Regeln prüfen.');
      c=store.get(id);const decision=workflowDecision(c,mapping,mode);
      transition(id,'drafting','Ein Antwortentwurf wird aus der Entscheidung erstellt.');
      const requested=decision.route==='missing'?informationRequest(c,mapping):null;
      const draft=mode==='live'?await drafter(c,mapping,decision,{apiKey,model}):(requested||templateDraft(c,decision));
      c=store.get(id);
      const at=now();for(const s of c.workflow.steps)if(s.status==='active'){s.status='done';s.finishedAt=at;}
      const requiresHuman=decision.route!=='ready';
      c.analysis={id:randomUUID(),at,mode,model:mode==='live'?model:null,mapping,decision,draft,originalDraft:structuredClone(draft),elapsedMs:Date.now()-started,referenceIds:store.references().filter(r=>r.category===mapping.issues[0]?.category).map(r=>r.id)};
      c.workflow.status=requiresHuman?'needs_human':'completed';
      c.workflow.detail=requiresHuman?'Automatik pausiert. Ein Mensch muss die offenen Punkte klären.':'Antwortentwurf automatisch vorbereitet. Kein Versand und keine Zahlung ausgeführt.';
      c.workflow.reasons=requiresHuman?[...decision.reasons,...decision.missing]:[];
      c.workflow.finishedAt=at;c.workflow.owner=null;c.review=null;c.quality=null;
      if(!requiresHuman||(mode==='demo'&&requested))deliverLocally(c,requested?'information_request':'response');
      persist(c);
      store.event(id,'workflow_finished',{state:c.workflow.status,mode,decision,mapping,draft,elapsedMs:c.analysis.elapsedMs});
    }catch(error){
      c=store.get(id);for(const s of c.workflow.steps)if(s.status==='active'){s.status='failed';s.finishedAt=now();}
      c.workflow.status='failed';c.workflow.detail='Automatische Verarbeitung unterbrochen.';
      c.workflow.reasons=[error instanceof HttpError?error.message:'Technischer Fehler. Bitte die Verarbeitung erneut starten oder den Fall übernehmen.'];persist(c);
      store.event(id,'workflow_failed',{reasons:c.workflow.reasons});
    }finally{busy.delete(id);}
  }
  async function drain(){
    if(running||closed)return;running=true;
    try{while(queue.length&&!closed)await process(queue.shift());}finally{running=false;}
  }
  function enqueue(id,{mode=apiKey?'live':'demo'}={}){
    if(closed)throw new HttpError(503,'Server wird beendet.');
    if(busy.has(id))throw new HttpError(409,'Dieser Fall wird bereits verarbeitet.');
    if(!['live','demo'].includes(mode))throw new HttpError(400,'Ungültiger Verarbeitungsmodus.');
    if(mode==='live'&&!apiKey)throw new HttpError(503,'Die Live-KI benötigt einen API-Key.');
    const c=store.get(id);
    c.workflow={status:'queued',mode,owner:null,detail:'Eingegangen. Die Verarbeitung startet automatisch.',reasons:[],startedAt:now(),steps:stages.map(([key,label])=>({key,label,status:key==='received'?'done':'pending',...(key==='received'?{finishedAt:now()}: {})}))};
    c.analysis=null;c.review=null;persist(c);store.event(id,'workflow_queued',{mode});
    busy.add(id);queue.push(id);setImmediate(drain);return c;
  }
  function resume(){
    // Durable checkpoints survive restarts; only the local inbox is used for delivery.
    for(const summary of store.list()){
      const c=store.get(summary.id);
      if(c.workflow&&activeStates.includes(c.workflow.status)){
        if(c.workflow.mode==='live'&&!apiKey){c.workflow.status='failed';c.workflow.reasons=['Live-Verarbeitung kann ohne API-Key nicht fortgesetzt werden.'];persist(c);store.event(c.id,'workflow_failed',{reasons:c.workflow.reasons});}
        else enqueue(c.id,{mode:c.workflow.mode});
      }
      else if(!c.workflow){
        if(c.review){c.workflow={status:'reviewed',mode:c.analysis?.mode||'demo',steps:stages.map(([key,label])=>({key,label,status:'done'})),detail:'Früherer Review übernommen.',reasons:[],owner:c.review.reviewer};persist(c);}
        else if(c.analysis){c.workflow={status:c.analysis.decision.route==='ready'?'completed':'needs_human',mode:c.analysis.mode,steps:stages.map(([key,label])=>({key,label,status:'done'})),detail:'Vorhandene Analyse übernommen.',reasons:[...c.analysis.decision.reasons,...c.analysis.decision.missing],owner:null};persist(c);}
        else enqueue(c.id,{mode:c.demo?'demo':apiKey?'live':'demo'});
      }
    }
  }
  return {enqueue,resume,async stop(){closed=true;while(running)await new Promise(resolve=>setTimeout(resolve,20));}};
}
