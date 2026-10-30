import {neon} from '@neondatabase/serverless';
import {HttpError} from './validation.mjs';
import {seedCases} from './knowledge.mjs';
import {newCase,caseSummary,referenceRecord} from './records.mjs';

// All state lives in Postgres; no /tmp database or process-local persistence.
export async function createPostgresStore(url,{seed=false,query}={}) {
  const client=query?null:neon(url);
  const sql=query||((text,values)=>client.query(text,values,{fetchOptions:{signal:AbortSignal.timeout(15000)}}));
  await sql('CREATE TABLE IF NOT EXISTS care_cases (id TEXT PRIMARY KEY, data JSONB NOT NULL, updated_at TIMESTAMPTZ NOT NULL DEFAULT now())');
  await sql("CREATE UNIQUE INDEX IF NOT EXISTS care_submission_unique ON care_cases ((data->>'submissionId')) WHERE data->>'submissionId' IS NOT NULL");
  await sql('CREATE TABLE IF NOT EXISTS care_events (id BIGSERIAL PRIMARY KEY, case_id TEXT NOT NULL, data JSONB NOT NULL)');
  await sql('CREATE INDEX IF NOT EXISTS care_events_case ON care_events (case_id,id)');
  await sql('CREATE TABLE IF NOT EXISTS care_references (case_id TEXT PRIMARY KEY, data JSONB NOT NULL, approved_at TIMESTAMPTZ NOT NULL DEFAULT now())');
  if(seed)for(const c of seedCases)await sql('INSERT INTO care_cases(id,data) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING',[c.id,JSON.stringify({...c,version:1,updatedAt:new Date().toISOString(),analysis:null,review:null,demo:true})]);
  const get=async id=>{const rows=await sql('SELECT data FROM care_cases WHERE id=$1',[id]);if(!rows.length)throw new HttpError(404,'Fall nicht gefunden.');return rows[0].data;};
  const save=async c=>{const rows=await sql("UPDATE care_cases SET data=$2::jsonb,updated_at=now() WHERE id=$1 AND (data->>'version')::int=$3 RETURNING id",[c.id,JSON.stringify(c),c.version-1]);if(!rows.length)throw new HttpError(409,'Der Fall wurde geändert. Bitte neu laden.');};
  const event=async(id,type,details={})=>{await sql('INSERT INTO care_events(case_id,data) VALUES($1,$2::jsonb)',[id,JSON.stringify({type,at:new Date().toISOString(),...details})]);};
  const findSubmission=async key=>(await sql("SELECT data FROM care_cases WHERE data->>'submissionId'=$1",[key]))[0]?.data;
  return {
    kind:'Postgres',get,save,event,findSubmission,
    references:async()=>(await sql('SELECT data FROM care_references ORDER BY approved_at DESC LIMIT 20')).map(r=>r.data),
    list:async()=>(await sql("SELECT jsonb_build_object('id',id,'name',data->'name','subject',data->'subject','summary',data#>'{analysis,mapping,summary}','booking',data->'booking','updatedAt',data->'updatedAt','version',data->'version','demo',data->'demo','workflow',data->'workflow','attachments','[]'::jsonb,'attachmentCount',jsonb_array_length(data->'attachments')) AS data FROM care_cases ORDER BY updated_at DESC LIMIT 500")).map(r=>({...caseSummary(r.data),attachmentCount:r.data.attachmentCount})),
    create:async input=>{const c=newCase(input);const rows=await sql('INSERT INTO care_cases(id,data) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING RETURNING id',[c.id,JSON.stringify(c)]);if(!rows.length){const existing=input.submissionId&&await findSubmission(input.submissionId);if(existing)return existing;throw new HttpError(409,'Bitte die Übermittlung erneut versuchen.');}await event(c.id,'created');return c;},
    update:async(id,version,input)=>{const old=await get(id);if(old.version!==version)throw new HttpError(409,'Der Fall wurde geändert. Bitte neu laden.');const c={...old,...input,version:old.version+1,updatedAt:new Date().toISOString(),analysis:null,review:null};await save(c);await event(id,'facts_updated',{previousVersion:old.version});return c;},
    history:async id=>(await sql('SELECT data FROM care_events WHERE case_id=$1 ORDER BY id DESC LIMIT 300',[id])).map(r=>r.data),
    // The version check and reference decision commit as one SQL statement.
    completeQuality:async c=>{
      const approved=c.quality.decision==='approve';
      const mutation=approved?`INSERT INTO care_references(case_id,data) SELECT id,$4::jsonb FROM changed ON CONFLICT(case_id) DO UPDATE SET data=excluded.data,approved_at=now() RETURNING case_id`:`DELETE FROM care_references WHERE case_id IN (SELECT id FROM changed) RETURNING case_id`;
      const rows=await sql(`WITH changed AS (UPDATE care_cases SET data=$2::jsonb,updated_at=now() WHERE id=$1 AND (data->>'version')::int=$3 RETURNING id), refs AS (${mutation}) SELECT id FROM changed`,[c.id,JSON.stringify(c),c.version-1,...(approved?[JSON.stringify(referenceRecord(c))]:[])]);
      if(!rows.length)throw new HttpError(409,'Der Fall wurde geändert. Bitte neu laden.');
    },
    close(){}
  };
}
