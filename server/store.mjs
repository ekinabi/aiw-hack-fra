import {DatabaseSync} from 'node:sqlite';
import {mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {newCase,caseSummary,referenceRecord} from './records.mjs';
import {seedCases} from './knowledge.mjs';
import {HttpError} from './validation.mjs';

export function createStore(path) {
  if(path!==':memory:') mkdirSync(dirname(path),{recursive:true});
  const db=new DatabaseSync(path);
  db.exec('PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS cases (id TEXT PRIMARY KEY, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS events (id INTEGER PRIMARY KEY AUTOINCREMENT, case_id TEXT NOT NULL, data TEXT NOT NULL); CREATE TABLE IF NOT EXISTS reference_cases (case_id TEXT PRIMARY KEY, data TEXT NOT NULL);');
  const get=id=>{const row=db.prepare('SELECT data FROM cases WHERE id=?').get(id);if(!row)throw new HttpError(404,'Fall nicht gefunden.');return JSON.parse(row.data);};
  const insert=c=>db.prepare('INSERT INTO cases (id,data) VALUES (?,?)').run(c.id,JSON.stringify(c));
  const save=c=>{const changed=db.prepare("UPDATE cases SET data=? WHERE id=? AND json_extract(data,'$.version')=?").run(JSON.stringify(c),c.id,c.version-1);if(!changed.changes)throw new HttpError(409,'Der Fall wurde geändert. Bitte neu laden.');};
  const event=(id,type,details={})=>db.prepare('INSERT INTO events(case_id,data) VALUES (?,?)').run(id,JSON.stringify({type,at:new Date().toISOString(),...details}));
  if(!db.prepare('SELECT id FROM cases LIMIT 1').get()) for(const c of seedCases) insert({...c,version:1,updatedAt:new Date().toISOString(),analysis:null,review:null,demo:true});
  return {
    db,get,save,event,kind:'SQLite',
    findSubmission:key=>{const row=db.prepare("SELECT data FROM cases WHERE json_extract(data,'$.submissionId')=?").get(key);return row?JSON.parse(row.data):undefined;},
    references:()=>db.prepare('SELECT data FROM reference_cases ORDER BY rowid DESC LIMIT 20').all().map(r=>JSON.parse(r.data)),
    completeQuality:c=>{db.exec('BEGIN IMMEDIATE');try{save(c);if(c.quality.decision==='approve')db.prepare('INSERT OR REPLACE INTO reference_cases(case_id,data) VALUES (?,?)').run(c.id,JSON.stringify(referenceRecord(c)));else db.prepare('DELETE FROM reference_cases WHERE case_id=?').run(c.id);db.exec('COMMIT');}catch(e){db.exec('ROLLBACK');throw e;}},
    list:()=>db.prepare('SELECT data FROM cases ORDER BY rowid DESC').all().map(r=>caseSummary(JSON.parse(r.data))),
    create:input=>{const c=newCase(input);insert(c);event(c.id,'created');return c;},
    update:(id,version,input)=>{const old=get(id);if(old.version!==version)throw new HttpError(409,'Der Fall wurde zwischenzeitlich geändert. Bitte neu laden.');const c={...old,...input,version:old.version+1,updatedAt:new Date().toISOString(),analysis:null,review:null};save(c);event(id,'facts_updated',{previousVersion:old.version});return c;},
    history:id=>db.prepare('SELECT data FROM events WHERE case_id=? ORDER BY id DESC').all(id).map(r=>JSON.parse(r.data)),
    close:()=>db.close()
  };
}
