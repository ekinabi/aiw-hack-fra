import {createHash,timingSafeEqual} from 'node:crypto';

const digest=value=>createHash('sha256').update(value).digest();
const json=(res,status,error)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify({error}));};

export function createHostedHandler({getApp,after,env=process.env}) {
  return async(req,res)=>{
    const url=new URL(req.url,'https://localhost');
    let audience='customer',path=url.pathname;
    if(url.pathname==='/api/dispatch'){
      audience=url.searchParams.get('audience');path='/'+(url.searchParams.get('route')||'').replace(/^\/+/, '');
      if(!['customer','internal'].includes(audience))return json(res,404,'API-Route nicht gefunden.');
    }else if(path==='/internal'||path.startsWith('/internal/')){audience='internal';path=path.slice('/internal'.length)||'/';}
    if(audience==='internal'){
      if(!env.INTERNAL_USERNAME||!env.INTERNAL_PASSWORD)return json(res,503,'Mitarbeiterzugang fehlt: INTERNAL_USERNAME und INTERNAL_PASSWORD in Vercel setzen und erneut deployen.');
      const authorization=req.headers.authorization||'';
      const supplied=authorization.startsWith('Basic ')?Buffer.from(authorization.slice(6),'base64').toString('utf8'):'';
      if(!timingSafeEqual(digest(supplied),digest(`${env.INTERNAL_USERNAME}:${env.INTERNAL_PASSWORD}`))){
        res.setHeader('WWW-Authenticate','Basic realm="Condor Operations", charset="UTF-8"');return json(res,401,'Bitte mit dem Mitarbeiterzugang anmelden.');
      }
    }
    let app;
    try{
      app=await getApp();
      req.url=path;
      if(audience==='internal'&&path==='/api/cases'&&req.method==='GET')after(app.workflow.resume().then(()=>app.workflow.idle()).catch(()=>console.error('Workflow-Wiederaufnahme fehlgeschlagen.')));
      await (audience==='internal'?app.internalHandler:app.customerHandler)(req,res);
    }catch(error){
      if(!res.headersSent)json(res,503,error.code==='CONFIG_MISSING'?'Datenbank fehlt: Neon verbinden, DATABASE_URL in Vercel setzen und erneut deployen.':'Datenbank momentan nicht erreichbar. Bitte Konfiguration und Vercel-Logs prüfen.');
    }finally{
      if(app)after(app.workflow.idle());
    }
  };
}
