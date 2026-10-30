import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {createStore} from './store.mjs';
import {solutions,KNOWLEDGE_VERSION} from './knowledge.mjs';
import {HttpError,validateInput,validateDraft} from './validation.mjs';
import {demoMapping,decide,templateDraft} from './engine.mjs';
import {mapWithLLM,draftWithLLM} from './llm.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
async function readJson(req) {
  if(!String(req.headers['content-type']).startsWith('application/json')) throw new HttpError(415,'JSON wird erwartet.');
  const parts=[];let size=0;
  for await(const part of req){size+=part.length;if(size>12*1024*1024)throw new HttpError(413,'Anfrage zu groß (max. 12 MB).');parts.push(part);}
  try{return JSON.parse(Buffer.concat(parts).toString());}catch{throw new HttpError(400,'Ungültiges JSON.');}
}
const metadata=a=>a.map(({data,text,...rest})=>({...rest,bytes:data?Buffer.from(data,'base64').length:Buffer.byteLength(text||'')}));

export function createApp({databasePath=process.env.DATABASE_PATH||resolve(root,'.data/care.sqlite'),apiKey=process.env.OPENAI_API_KEY,model=process.env.OPENAI_MODEL||'gpt-4.1-mini',mapper=mapWithLLM,drafter=draftWithLLM}={}) {
  const store=createStore(databasePath), busy=new Set();
  const server=createServer(async(req,res)=>{
    const json=(value,status=200)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value));};
    res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
    try {
      const host=req.headers.host||'';
      if(!/^(127\.0\.0\.1|localhost|\[::1\])(:\d+)?$/.test(host)) throw new HttpError(403,'Dieser Prototyp ist nur lokal erreichbar.');
      if(req.headers.origin&&req.headers.origin!==`http://${host}`) throw new HttpError(403,'Zugriff von fremder Herkunft blockiert.');
      const path=new URL(req.url,`http://${host}`).pathname;
      if(path==='/api/health'&&req.method==='GET') return json({ok:true,liveAvailable:!!apiKey,model,knowledgeVersion:KNOWLEDGE_VERSION,storage:'SQLite'});
      if(path==='/api/knowledge'&&req.method==='GET') return json({version:KNOWLEDGE_VERSION,solutions});
      if(path==='/api/cases') {
        if(req.method==='GET')return json(store.list());
        if(req.method==='POST')return json(store.create(validateInput(await readJson(req))),201);
      }
      const match=path.match(/^\/api\/cases\/([A-Z0-9-]+)(?:\/(analyze|draft|review|history|email))?$/);
      if(match){
        const [,id,action]=match;
        let c=store.get(id);
        if(!action&&req.method==='GET')return json(c);
        if(action==='history'&&req.method==='GET')return json(store.history(id));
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
          c=store.get(id);
          if(c.version!==body.version)throw new HttpError(409,'Der Fall wurde geändert. Bitte neu laden.');
          if(!action&&req.method==='PUT')return json(store.update(id,body.version,validateInput(body.input)));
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
              if(store.get(id).version!==c.version)throw new HttpError(409,'Falldaten wurden während der Analyse geändert.');
              c={...c,version:c.version+1,review:null,updatedAt:new Date().toISOString(),analysis:{id:randomUUID(),at:new Date().toISOString(),mode:body.mode,model:body.mode==='live'?model:null,mapping,decision,draft,originalDraft:structuredClone(draft),elapsedMs:Date.now()-started,attachmentMetadata:metadata(c.attachments)}};
              const {analysis:analysisRecord,review:reviewRecord,...inputSnapshot}=c;
              inputSnapshot.attachments=metadata(c.attachments);
              store.save(c);store.event(id,'analyzed',{version:c.version,mode:body.mode,decision,mapping,draft,inputSnapshot,elapsedMs:c.analysis.elapsedMs});return json(c);
            }finally{busy.delete(id);}
          }
          if(action==='draft'&&req.method==='PUT'){
            if(!c.analysis)throw new HttpError(409,'Zuerst analysieren.');
            const draft=validateDraft(body.draft);
            c.analysis.draft=draft;c.review=null;c.version++;c.updatedAt=new Date().toISOString();store.save(c);store.event(id,'draft_edited',{version:c.version,draft});return json(c);
          }
          if(action==='review'&&req.method==='POST'){
            if(!c.analysis||c.review)throw new HttpError(409,'Keine offene Analyse zur Prüfung vorhanden.');
            if(typeof body.reviewer!=='string'||!body.reviewer.trim()||body.reviewer.length>120||body.confirmed!==true||!Number.isFinite(body.minutes)||body.minutes<=0||body.minutes>480||typeof body.notes!=='string'||body.notes.length>3000)throw new HttpError(400,'Name, Prüfbestätigung und Bearbeitungszeit sind erforderlich.');
            const fresh=decide(c,c.analysis.mapping,c.analysis.mode);
            if(JSON.stringify(fresh)!==JSON.stringify(c.analysis.decision))throw new HttpError(409,'Regeln wurden geändert. Bitte erneut analysieren.');
            c.review={at:new Date().toISOString(),reviewer:body.reviewer.trim(),minutes:body.minutes,notes:body.notes,route:fresh.route,analysisId:c.analysis.id,edited:JSON.stringify(c.analysis.draft)!==JSON.stringify(c.analysis.originalDraft),draft:structuredClone(c.analysis.draft)};
            c.version++;c.updatedAt=new Date().toISOString();store.save(c);store.event(id,'reviewed',c.review);return json(c);
          }
        }
        throw new HttpError(405,'Methode nicht unterstützt.');
      }
      const files={'/':['index.html','text/html'],'/app.js':['app.js','text/javascript'],'/style.css':['style.css','text/css'],'/favicon.svg':['favicon.svg','image/svg+xml']};
      if(req.method==='GET'&&files[path]){const [file,type]=files[path];const data=await readFile(resolve(root,'public',file));res.writeHead(200,{'Content-Type':`${type}; charset=utf-8`});return res.end(data);}
      throw new HttpError(404,'Nicht gefunden.');
    }catch(error){json({error:error instanceof HttpError?error.message:'Interner Fehler. Bitte erneut versuchen.'},error.status||500);}
  });
  server.requestTimeout=90000;
  return {server,store};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const {server,store}=createApp();const port=Number(process.env.PORT||4180);
  server.listen(port,'127.0.0.1',()=>console.log(`Condor Care Studio · http://127.0.0.1:${port}`));
  const close=()=>server.close(()=>{store.close();process.exit(0);});process.on('SIGTERM',close);process.on('SIGINT',close);
}
