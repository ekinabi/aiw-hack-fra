import {validateInput,HttpError} from './validation.mjs';

// Customer-controlled inputs can never set review flags, workflow state or payment verification.
export function intakeInput(raw) {
  if(!raw||typeof raw!=='object')throw new HttpError(400,'Bitte eine Nachricht oder Datei hinzufügen.');
  const message=typeof raw.message==='string'?raw.message.trim():'';
  if(!message&&!raw.attachments?.length)throw new HttpError(400,'Bitte eine Nachricht oder Datei hinzufügen.');
  if(typeof raw.email!=='string'||!raw.email.trim())throw new HttpError(400,'Bitte Ihre E-Mail-Adresse eingeben.');
  return validateInput({name:raw.name||'Kundin / Kunde',email:raw.email,booking:raw.booking||'',flight:'',route:'',travelDate:'',language:raw.language||'de',
    subject:message?message.split('\n')[0].slice(0,160):'Anliegen aus beigefügten Unterlagen',message:message||'Bitte die beigefügten Unterlagen auswerten.',context:'',amount:0,currency:'EUR',
    payments:[],attachments:raw.attachments||[],scopeConfirmed:false,bookingVerified:false,refundChecked:false,priorRefund:false,linked:false,conflict:false,exception:false});
}

function csvRows(text) {
  const delimiter=text.split('\n')[0].includes(';')?';':',';
  const rows=[];let row=[],cell='',quoted=false;
  for(let i=0;i<text.length;i++){
    const c=text[i];
    if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++;}else quoted=!quoted;}
    else if(!quoted&&(c===delimiter||c==='\n')){row.push(cell.replace(/\r$/,''));cell='';if(c==='\n'){rows.push(row);row=[];}}
    else cell+=c;
  }
  if(quoted)throw new Error('CSV enthält ein nicht geschlossenes Anführungszeichen.');
  if(cell||row.length){row.push(cell.replace(/\r$/,''));rows.push(row);}
  return rows.filter(r=>r.some(x=>x.trim()));
}

export function readInputs(c,mode) {
  const documents=[],issues=[],facts=[],candidates={};
  const booking=c.message.match(/(?:buchung(?:snummer|sreferenz)?|booking(?: reference)?)\s*[:#]?\s*([A-Z0-9]{5,10})\b/i);
  if(booking&&/[0-9]/.test(booking[1]))candidates.booking=booking[1].toUpperCase();
  for(const a of c.attachments){
    try {
      if(a.type==='application/json'){
        const data=JSON.parse(a.text);
        documents.push({name:a.name,format:'JSON',status:'read',detail:'Struktur syntaktisch gelesen; Angaben sind ungeprüft.'});
        if(data&&typeof data==='object'&&!Array.isArray(data)) for(const key of ['name','booking','flight','route','amount','currency','message','subject']){
          if(['string','number'].includes(typeof data[key]))facts.push({fact:`${key}: ${String(data[key]).slice(0,500)}`,source:a.name});
        }
        if(data&&typeof data.booking==='string'&&data.booking.length<=40)candidates.booking=data.booking;
      }else if(a.type==='text/csv'){
        const rows=csvRows(a.text);documents.push({name:a.name,format:'CSV',status:'read',detail:`${Math.max(0,rows.length-1)} Datenzeilen · ${rows[0]?.length||0} Spalten`});
        facts.push({fact:`Tabellenspalten: ${(rows[0]||[]).join(', ').slice(0,500)}`,source:a.name});
      }else if(a.text){documents.push({name:a.name,format:a.type==='message/rfc822'?'E-Mail':'Text',status:'read',detail:'Text als Kontext erfasst.'});}
      else {documents.push({name:a.name,format:a.type==='application/pdf'?'PDF':'Bild',status:mode==='live'?'model_input':'unread',detail:mode==='live'?'Wird mit dem Modell ausgewertet.':'Ohne Live-KI nicht gelesen.'});if(mode!=='live')issues.push(`${a.name}: PDF-/Bildauswertung benötigt Live-KI.`);}
    }catch{documents.push({name:a.name,format:a.type,status:'unread',detail:'Dateistruktur konnte nicht gelesen werden.'});issues.push(`${a.name}: Dateistruktur ist ungültig.`);}
  }
  return {documents,issues,facts,candidates};
}
