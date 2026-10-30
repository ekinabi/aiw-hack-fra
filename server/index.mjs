import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createStore} from './store.mjs';
import {solutions,KNOWLEDGE_VERSION} from './knowledge.mjs';
import {HttpError,validateInput,validateDraft} from './validation.mjs';
import {demoMapping,decide,workflowDecision,templateDraft,DECISION_VERSION} from './engine.mjs';
import {mapWithLLM,draftWithLLM} from './llm.mjs';
import {intakeInput} from './intake.mjs';
import {createWorkflow,deliverLocally,activeStates} from './workflow.mjs';
import {SOURCE_CASE_MAX_BYTES,CASE_ATTACHMENT_MAX_BYTES,sourceBytes} from '../apps/shared/upload-limits.js';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
async function readJson(req) {
  if(!String(req.headers['content-type']).startsWith('application/json')) throw new HttpError(415,'JSON wird erwartet.');
  if(req.body!==undefined){if(typeof req.body==='object'&&req.body!==null)return req.body;try{return JSON.parse(req.body);}catch{throw new HttpError(400,'Ungültiges JSON.');}}
  const parts=[];let size=0;
  for await(const part of req){size+=part.length;if(size>12*1024*1024)throw new HttpError(413,'Anfrage zu groß (max. 12 MB).');parts.push(part);}
  try{return JSON.parse(Buffer.concat(parts).toString());}catch{throw new HttpError(400,'Ungültiges JSON.');}
}
const metadata=a=>a.map(({data,text,...rest})=>({...rest,bytes:data?Buffer.from(data,'base64').length:Buffer.byteLength(text||'')}));

export function createApp({store:providedStore,hosted=false,databasePath=process.env.DATABASE_PATH||resolve(root,'.data/care.sqlite'),apiKey=process.env.OPENAI_API_KEY,model=process.env.OPENAI_MODEL||'gpt-4.1-mini',mapper=mapWithLLM,drafter=draftWithLLM}={}) {
  const store=providedStore||createStore(databasePath), busy=new Set();
  const workflow=createWorkflow({store,busy,apiKey,model,mapper,drafter,parallel:hosted});
  const checkUploadSize=attachments=>{
    if(attachments.reduce((n,a)=>n+sourceBytes(a),0)>SOURCE_CASE_MAX_BYTES)throw new HttpError(413,'Die Originaldateien dürfen pro Anliegen zusammen höchstens 50 MB groß sein, einschließlich früherer Unterlagen.');
    if(hosted&&attachments.reduce((n,a)=>n+(a.data?Buffer.from(a.data,'base64').length:Buffer.byteLength(a.text||'')),0)>2*1024*1024)throw new HttpError(413,'Diese Bereitstellung erlaubt insgesamt 2 MB aufbereitete Unterlagen. Bitte weniger Dateien auswählen.');
  };
  const handler=audience=>async(req,res)=>{
    const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const host=req.headers.host||'';
      if(!hosted&&!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) throw new HttpError(403,'Dieser Prototyp ist nur lokal erreichbar.');
      if(req.headers.origin&&req.headers.origin!==`${hosted?'https':'http'}://${host}`) throw new HttpError(403,'Zugriff von fremder Herkunft blockiert.');
      const path=new URL(req.url,`http://${host}`).pathname;
      if(audience==='customer'){
        if(path==='/api/intake'&&req.method==='POST'){
          const body=await readJson(req);
          if(typeof body.submissionId!=='string'||!/^[a-f0-9-]{36}$/.test(body.submissionId))throw new HttpError(400,'Übermittlungs-ID fehlt. Bitte die Seite neu laden.');
          const prior=await store.findSubmission(body.submissionId);
          if(prior){if(!prior.workflow)try{await workflow.enqueue(prior.id);}catch(e){if(e.status!==409)throw e;}return json({id:prior.id,received:true},200);}
          const input=intakeInput(body);checkUploadSize(input.attachments);
          const c=await store.create({...input,submissionId:body.submissionId,correspondence:[{id:body.submissionId,direction:'inbound',at:new Date().toISOString(),text:input.message,attachmentNames:input.attachments.map(a=>a.name)}]});
          if(c.workflow)return json({id:c.id,received:true});
          await workflow.enqueue(c.id);
          return json({id:c.id,received:true},202);
        }
        if(['/api/customer/status','/api/customer/reply'].includes(path)&&req.method==='POST'){
          const body=await readJson(req);let c;
          try{c=await store.get(String(body.id));}catch{throw new HttpError(404,'Anliegen nicht gefunden.');}
          if(!body.submissionId||c.submissionId!==body.submissionId)throw new HttpError(404,'Anliegen nicht gefunden.');
          if(path.endsWith('/status'))return json({id:c.id,remainingSourceBytes:Math.max(0,SOURCE_CASE_MAX_BYTES-c.attachments.reduce((n,a)=>n+sourceBytes(a),0)),status:c.workflow?.status==='waiting_customer'?'reply_needed':['quality_review','closed','reviewed'].includes(c.workflow?.status)?'answered':'processing',messages:(c.correspondence||[]).map(m=>({direction:m.direction,at:m.at,text:m.text,subject:m.subject,attachmentNames:m.attachmentNames||[]}))});
          if(typeof body.replyId!=='string'||!/^[a-f0-9-]{36}$/.test(body.replyId))throw new HttpError(400,'Antwort-ID fehlt.');
          if(c.correspondence?.some(m=>m.id===body.replyId))return json({id:c.id,received:true});
          if(c.workflow?.status!=='waiting_customer'||busy.has(c.id))throw new HttpError(409,'Der Fall wird bereits bearbeitet. Bitte den Status aktualisieren.');
          const reply=intakeInput({message:body.message,attachments:body.attachments||[],email:c.email});
          const attachments=[...c.attachments,...reply.attachments];
          const size=attachments.reduce((n,a)=>n+(a.data?Buffer.from(a.data,'base64').length:Buffer.byteLength(a.text||'')),0);
          checkUploadSize(attachments);
          if(attachments.length>10||size>CASE_ATTACHMENT_MAX_BYTES||c.message.length+reply.message.length>40000)throw new HttpError(400,'Das Anliegen erreicht die Größenbegrenzung. Bitte die zusätzlichen Informationen als kurze Textantwort senden.');
          c.attachments=attachments;c.message+='\n\nKundenantwort:\n'+reply.message;
          c.correspondence.push({id:body.replyId,direction:'inbound',at:new Date().toISOString(),text:reply.message,attachmentNames:reply.attachments.map(a=>a.name)});
          c.version++;await store.save(c);await store.event(c.id,'customer_replied',{attachmentNames:reply.attachments.map(a=>a.name)});await workflow.enqueue(c.id);return json({id:c.id,received:true},202);
        }
        if(path==='/api/health'&&req.method==='GET')return json({ok:true,mode:apiKey?'live':'demo'});
        if(path.startsWith('/api/'))throw new HttpError(404,'Nicht gefunden.');
      }
      if(path==='/api/health'&&req.method==='GET') return json({ok:true,liveAvailable:!!apiKey,model,knowledgeVersion:KNOWLEDGE_VERSION,storage:store.kind,customerUrl:hosted?'/':`http://127.0.0.1:${customerServer.address()?.port||4181}`});
      if(path==='/api/knowledge'&&req.method==='GET') return json({version:KNOWLEDGE_VERSION,solutions});
      if(path==='/api/references'&&req.method==='GET')return json(await store.references());
      const attachmentMatch=path.match(/^\/api\/cases\/([A-Z0-9-]+)\/attachments\/(\d+)$/);
      if(attachmentMatch&&req.method==='GET'){
        const a=(await store.get(attachmentMatch[1])).attachments[Number(attachmentMatch[2])];if(!a)throw new HttpError(404,'Datei nicht gefunden.');
        res.writeHead(200,{'Content-Type':a.type,'Content-Disposition':`attachment; filename*=UTF-8''${encodeURIComponent(a.name)}`});return res.end(a.data?Buffer.from(a.data,'base64'):a.text);
      }
      if(path==='/api/cases') {
        if(req.method==='GET')return json(await store.list());
        if(req.method==='POST'&&!hosted)return json(await store.create(validateInput(await readJson(req))),201);
      }
      const match=path.match(/^\/api\/cases\/([A-Z0-9-]+)(?:\/(analyze|draft|review|history|email|claim|retry|quality|escalate))?$/);
      if(match){
        const [,id,action]=match;
        let c=await store.get(id);
        if(!action&&req.method==='GET')return json(c);
        if(action==='history'&&req.method==='GET')return json(await store.history(id));
        if(action==='email'&&req.method==='GET'){
          if(!c.analysis)throw new HttpError(409,'Zuerst einen Entwurf erstellen.');
          const clean=s=>s.replace(/[\r\n]/g,' ');
          const subject=Buffer.from(c.analysis.draft.subject).toString('base64');
          const body=Buffer.from(c.analysis.draft.body.replace(/\r?\n/g,'\r\n')).toString('base64').match(/.{1,76}/g).join('\r\n');
          const email=`To: ${clean(c.email)}\r\nSubject: =?UTF-8?B?${subject}?=\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: base64\r\nX-Unsent: 1\r\n\r\n${body}\r\n`;
          res.writeHead(200,{'Content-Type':'message/rfc822','Content-Disposition':`attachment; filename="${id}-entwurf.eml"`});return res.end(email);
        }
        if(['PUT','POST'].includes(req.method)) {
          if(busy.has(id))throw new HttpError(409,'Dieser Fall wird gerade analysiert. Bitte kurz warten.');
          const body=await readJson(req);
          c=await store.get(id);
          if(busy.has(id))throw new HttpError(409,'Dieser Fall wird gerade verarbeitet.');
          if(activeStates.includes(c.workflow?.status))throw new HttpError(409,'Dieser Fall wird gerade verarbeitet.');
          if(c.version!==body.version)throw new HttpError(409,'Der Fall wurde geändert. Bitte neu laden.');
          if(action==='quality'&&req.method==='POST'){
            if(c.workflow?.status!=='quality_review'||!c.analysis)throw new HttpError(409,'Kein abgeschlossener Antwortfall für den Qualitätsreview.');
            if(!['approve','history_only'].includes(body.decision)||typeof body.reviewer!=='string'||!body.reviewer.trim()||body.reviewer.length>120||typeof body.reason!=='string'||!body.reason.trim()||body.reason.length>3000)throw new HttpError(400,'Reviewer, Begründung und Qualitätsentscheidung sind erforderlich.');
            c.quality={at:new Date().toISOString(),reviewer:body.reviewer.trim(),reason:body.reason,decision:body.decision};
            c.workflow.status='closed';c.workflow.detail=body.decision==='approve'?'Abgeschlossen und als Referenzfall freigegeben.':'Abgeschlossen. Ergebnis bleibt ausschließlich im Fallverlauf.';c.version++;await store.completeQuality(c);await store.event(id,'quality_reviewed',c.quality);return json(c);
          }
          if(action==='escalate'&&req.method==='POST'){
            if(c.workflow?.status!=='manual'||typeof body.notes!=='string'||!body.notes.trim()||body.notes.length>3000)throw new HttpError(400,'Einen übernommenen Fall und eine Eskalationsnotiz angeben.');
            c.workflow.status='needs_human';c.workflow.detail='Zur weiteren Fachprüfung eskaliert.';c.workflow.reasons=[body.notes];c.workflow.owner=null;c.version++;await store.save(c);await store.event(id,'escalated',{notes:body.notes});return json(c);
          }
          if(action==='retry'&&req.method==='POST'){
            if(c.workflow&&!['needs_human','failed','completed'].includes(c.workflow.status))throw new HttpError(409,'In diesem Zustand kann der Fall nicht erneut gestartet werden.');
            return json(await workflow.enqueue(id,{mode:body.mode||c.workflow?.mode||(apiKey?'live':'demo')}),202);
          }
          if(action==='claim'&&req.method==='POST'){
            if(!['needs_human','failed'].includes(c.workflow?.status))throw new HttpError(409,'Der Fall ist nicht zur Übernahme verfügbar.');
            if(typeof body.reviewer!=='string'||!body.reviewer.trim()||body.reviewer.length>120)throw new HttpError(400,'Bitte einen Bearbeiternamen eingeben.');
            if(!c.analysis){const mapping=demoMapping(c);mapping.uncertain=true;const decision=decide(c,mapping,c.workflow.mode),draft=templateDraft(c,decision);c.analysis={id:randomUUID(),at:new Date().toISOString(),mode:c.workflow.mode,model:null,manualFallback:true,mapping,decision,draft,originalDraft:structuredClone(draft),referenceIds:[]};}
            c.workflow.status='manual';c.workflow.owner=body.reviewer.trim();c.workflow.detail='Der Fall wird von einem Menschen bearbeitet.';c.version++;c.updatedAt=new Date().toISOString();
            await store.save(c);await store.event(id,'claimed',{reviewer:c.workflow.owner});return json(c);
          }
          if(c.workflow&&['draft','review'].includes(action)&&c.workflow.status!=='manual')throw new HttpError(409,'Bitte den Fall vor der Bearbeitung übernehmen.');
          if((hosted||c.workflow)&&((!action&&req.method==='PUT')||action==='analyze'))throw new HttpError(409,'Dieser Fall wird über den automatischen Workflow bearbeitet.');
          if(!action&&req.method==='PUT')return json(await store.update(id,body.version,validateInput(body.input)));
          if(action==='analyze'&&req.method==='POST'){
            if(!['demo','live'].includes(body.mode))throw new HttpError(400,'Analysemodus fehlt.');
            if(body.mode==='live'&&!apiKey)throw new HttpError(503,'OPENAI_API_KEY ist auf dem Server noch nicht gesetzt.');
            // Check again after async body parsing; serialize writes to the case.
            if(busy.has(id))throw new HttpError(409,'Analyse läuft bereits.');
            busy.add(id);
            try {
              const started=Date.now(),options={apiKey,model};
              const mapping=body.mode==='live'?await mapper(c,options):demoMapping(c);
              const decision=decide(c,mapping,body.mode);
              const draft=body.mode==='live'?await drafter(c,mapping,decision,options):templateDraft(c,decision);
              if((await store.get(id)).version!==c.version)throw new HttpError(409,'Falldaten wurden während der Analyse geändert.');
              c={...c,version:c.version+1,review:null,updatedAt:new Date().toISOString(),analysis:{id:randomUUID(),at:new Date().toISOString(),mode:body.mode,model:body.mode==='live'?model:null,mapping,decision,draft,originalDraft:structuredClone(draft),elapsedMs:Date.now()-started,attachmentMetadata:metadata(c.attachments)}};
              const {analysis:analysisRecord,review:reviewRecord,...inputSnapshot}=c;
              inputSnapshot.attachments=metadata(c.attachments);
              await store.save(c);await store.event(id,'analyzed',{version:c.version,mode:body.mode,decision,mapping,draft,inputSnapshot,elapsedMs:c.analysis.elapsedMs});return json(c);
            }finally{busy.delete(id);}
          }
          if(action==='draft'&&req.method==='PUT'){
            if(!c.analysis)throw new HttpError(409,'Zuerst analysieren.');
            const draft=validateDraft(body.draft);
            c.analysis.draft=draft;c.review=null;c.version++;c.updatedAt=new Date().toISOString();await store.save(c);await store.event(id,'draft_edited',{version:c.version,draft});return json(c);
          }
          if(action==='review'&&req.method==='POST'){
            if(!c.analysis||c.review)throw new HttpError(409,'Keine offene Analyse zur Prüfung vorhanden.');
            if(c.workflow&&!['response','request_information'].includes(body.action))throw new HttpError(400,'Bitte den nächsten Schritt auswählen.');
            if(typeof body.reviewer!=='string'||!body.reviewer.trim()||body.reviewer.length>120||body.confirmed!==true||!Number.isFinite(body.minutes)||body.minutes<=0||body.minutes>480||typeof body.notes!=='string'||body.notes.length>3000)throw new HttpError(400,'Name, Prüfbestätigung und Bearbeitungszeit sind erforderlich.');
            const fresh=(c.workflow?workflowDecision:decide)(c,c.analysis.mapping,c.analysis.mode);
            if(c.workflow&&c.analysis.decision.version!==DECISION_VERSION)c.analysis.decision=fresh;
            if(JSON.stringify(fresh)!==JSON.stringify(c.analysis.decision))throw new HttpError(409,'Regeln wurden geändert. Bitte erneut analysieren.');
            c.review={at:new Date().toISOString(),reviewer:body.reviewer.trim(),minutes:body.minutes,notes:body.notes,route:fresh.route,analysisId:c.analysis.id,edited:JSON.stringify(c.analysis.draft)!==JSON.stringify(c.analysis.originalDraft),draft:structuredClone(c.analysis.draft)};
            if(c.workflow){deliverLocally(c,body.action==='request_information'?'information_request':'response');}
            c.version++;c.updatedAt=new Date().toISOString();await store.save(c);await store.event(id,'reviewed',c.review);return json(c);
          }
        }
        throw new HttpError(405,'Methode nicht unterstützt.');
      }
      const files={'/':['apps/'+audience+'/index.html','text/html'],'/app.js':['apps/'+audience+'/app.js','text/javascript'],'/style.css':['apps/'+audience+'/style.css','text/css'],
        '/shared/base.css':['apps/shared/base.css','text/css'],'/shared/tokens.css':['apps/shared/tokens.css','text/css'],'/shared/files.js':['apps/shared/files.js','text/javascript'],'/shared/upload-limits.js':['apps/shared/upload-limits.js','text/javascript'],'/shared/ui.js':['apps/shared/ui.js','text/javascript']};
      for(const [name,type] of [['condor-logo.jpg','image/jpeg'],['InterVariable-latin.woff2','font/woff2'],['Inter-LICENSE.txt','text/plain']])files['/shared/assets/'+name]=['apps/shared/assets/'+name,type];
      if(audience==='internal'&&!hosted){
        files['/']=['apps/kiosk/index.html','text/html'];
        files['/internal']=['apps/kiosk/index.html','text/html'];
        for(const role of ['customer','internal']){
          files[`/${role}/view.html`]=[`apps/${role}/index.html`,'text/html'];
          files[`/${role}/app.js`]=[`apps/${role}/app.js`,'text/javascript'];
          files[`/${role}/style.css`]=[`apps/${role}/style.css`,'text/css'];
        }
        for(const file of ['app.js','style.css','experience.css'])files['/kiosk/'+file]=['apps/kiosk/'+file,file.endsWith('.js')?'text/javascript':'text/css'];
      }
      if(req.method==='GET'&&files[path]){const [file,type]=files[path];let data=await readFile(resolve(root,file));if(hosted&&audience==='internal'&&path==='/')data=Buffer.from(data.toString().replace('<html lang="de">','<html lang="de" data-api-base="/internal/api">').replace('href="./style.css"','href="/internal/style.css"').replace('src="./app.js"','src="/internal/app.js"'));res.writeHead(200,{'Content-Type':`${type}; charset=utf-8`});return res.end(data);}
      throw new HttpError(404,'Nicht gefunden.');
    }catch(error){json({error:error instanceof HttpError?error.message:'Interner Fehler. Bitte erneut versuchen.'},error.status||500);}
  };
  const internalHandler=handler('internal'),customerHandler=handler('customer');
  const kioskHandler=(req,res)=>{
    const prefix=['/customer/api/','/internal/api/'].find(prefix=>req.url.startsWith(prefix));
    if(prefix){req.url=req.url.slice('/customer'.length);return(prefix.startsWith('/customer')?customerHandler:internalHandler)(req,res);}
    return internalHandler(req,res);
  };
  const server=createServer(kioskHandler),customerServer=createServer(customerHandler);
  server.requestTimeout=90000;customerServer.requestTimeout=90000;
  return {server,customerServer,store,workflow,internalHandler,customerHandler};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {server,customerServer,store,workflow}=createApp();const port=Number(process.env.PORT||4180),customerPort=Number(process.env.CUSTOMER_PORT||4181);
  server.listen(port,'127.0.0.1',()=>{console.log(`Condor Demo · http://127.0.0.1:${port}`);workflow.resume().catch(()=>console.error('Workflow konnte nicht wiederaufgenommen werden.'));});
  customerServer.listen(customerPort,'127.0.0.1',()=>console.log(`Kunden-App · http://127.0.0.1:${customerPort}`));
  const close=async()=>{await workflow.stop();await Promise.all([new Promise(r=>server.close(r)),new Promise(r=>customerServer.close(r))]);store.close();process.exit(0);};process.on('SIGTERM',close);process.on('SIGINT',close);
}
