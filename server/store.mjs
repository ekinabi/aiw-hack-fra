import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {randomUUID} from 'node:crypto';
import {seedCases} from './knowledge.mjs';
import {HttpError} from './validation.mjs';

export function createStore(path) {
  if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
  const db=new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, data TEXT NOT NULL);');
  const get=id=>{const row=db.prepare('SELECT data FROM cases WHERE id=?').get(id);if(!row)throw new HttpError(404,'Fall nicht gefunden.');return JSON.parse(row.data);};
  const save=c=>db.prepare('INSERT OR REPLACE INTO cases (id,data) VALUES (?,?)').run(c.id,JSON.stringify(c));
  const event=(id,type,details={})=>db.prepare('INSERT INTO events(case_id,data) VALUES (?,?)').run(id,JSON.stringify({type,at:new Date().toISOString(),...details}));
  if(!db.prepare('SELECT id FROM cases LIMIT 1').get()) for(const c of seedCases) save({...c,version:1,updatedAt:new Date().toISOString(),analysis:null,review:null,demo:true});
  return {
    db,get,save,event,
    list:()=>db.prepare('SELECT data FROM cases ORDER BY rowid DESC').all().map(r=>{const c=JSON.parse(r.data);return {id:c.id,name:c.name,subject:c.subject,booking:c.booking,updatedAt:c.updatedAt,version:c.version,route:c.review?'reviewed':c.analysis?.decision.route||'new',demo:c.demo};}),
    create:input=>{const c={...input,id:'CC-'+randomUUID().slice(0,8).toUpperCase(),version:1,updatedAt:new Date().toISOString(),analysis:null,review:null,demo:false};save(c);event(c.id,'created');return c;},
    update:(id,version,input)=>{const old=get(id);if(old.version!==version)throw new HttpError(409,'Der Fall wurde zwischenzeitlich geändert. Bitte neu laden.');const c={...old,...input,version:old.version+1,updatedAt:new Date().toISOString(),analysis:null,review:null};save(c);event(id,'facts_updated',{previousVersion:old.version});return c;},
    history:id=>db.prepare('SELECT data FROM events WHERE case_id=? ORDER BY id DESC').all(id).map(r=>JSON.parse(r.data)),
    close:()=>db.close()
  };
}
