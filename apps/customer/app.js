import {api as defaultApi,esc} from '/shared/ui.js';
import {readFiles} from '/shared/files.js';
export async function mountCustomer(root=document,{request=defaultApi,isActive=()=>true}={}){
const api=request;
const $=s=>root.querySelector(s);
let attachments=[],submissionId=crypto.randomUUID(),sending=false,reading=false,receipt=null,replyFiles=[],replyId=crypto.randomUUID(),lastMessage='',polling=false;
function error(message){$('#error').textContent=message;}
function list(){ $('#attachments').innerHTML=attachments.map((a,i)=>`<li><b class="file-icon">${esc(a.name.split('.').pop().toUpperCase())}</b><span>${esc(a.name)}${a.optimized?'<small>Für den Upload verkleinert</small>':''}</span><button class="file-remove" type="button" data-remove="${i}" aria-label="${esc(a.name)} entfernen">×</button></li>`).join('');root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{attachments.splice(Number(b.dataset.remove),1);list();});}
async function add(files){if(sending||reading)return;reading=true;$('#submit').disabled=true;$('#submit').innerHTML='<span class="spinner"></span> Dateien werden vorbereitet …';try{error('');attachments=await readFiles(files,attachments);list();}catch(e){error(e.message);}finally{reading=false;$('#submit').disabled=false;$('#submit').innerHTML='Anliegen übermitteln <span>→</span>';$('#file-input').value='';}}
$('#file-input').onchange=e=>add([...e.target.files]);
$('#dropzone').ondragover=e=>{e.preventDefault();$('#dropzone').classList.add('dragging');};$('#dropzone').ondragleave=()=>$('#dropzone').classList.remove('dragging');$('#dropzone').ondrop=e=>{e.preventDefault();$('#dropzone').classList.remove('dragging');add([...e.dataTransfer.files]);};
$('#intake-form').onsubmit=async e=>{
  e.preventDefault();if(sending||reading)return;error('');const data=new FormData(e.target);
  if(!String(data.get('message')).trim()&&!attachments.length){error('Bitte eine Nachricht oder mindestens eine Datei hinzufügen.');return;}
  sending=true;e.target.querySelectorAll('input,textarea,button').forEach(el=>el.disabled=true);$('#submit').innerHTML='<span class="spinner"></span> Wird übermittelt …';
  try{const result=await api('/intake','POST',{submissionId,message:data.get('message'),email:data.get('email'),name:data.get('name'),booking:data.get('booking'),attachments});showReceipt({id:result.id,submissionId});$('#success').setAttribute('tabindex','-1');$('#success').focus();}
  catch(e){error(e.message);}finally{sending=false;root.querySelectorAll('#intake-form input,#intake-form textarea,#intake-form button').forEach(el=>el.disabled=false);$('#submit').innerHTML='Anliegen übermitteln <span>→</span>';}
};
$('#another').onclick=()=>{receipt=null;try{sessionStorage.removeItem('condor-receipt');}catch{}attachments=[];submissionId=crypto.randomUUID();$('#intake-form').reset();list();error('');$('#success').hidden=true;$('#intro').hidden=false;$('#intake').hidden=false;root.querySelector('[name="message"]').focus();};
const mailbox=document.createElement('div');mailbox.id='mailbox';$('#success').insertBefore(mailbox,$('#another'));
function showReceipt(value){receipt=value;lastMessage='';replyFiles=[];replyId=crypto.randomUUID();mailbox.replaceChildren();$('#reference').textContent=value.id;$('#intake').hidden=true;$('#intro').hidden=true;$('#success').hidden=false;try{sessionStorage.setItem('condor-receipt',JSON.stringify(value));}catch{}refreshReceipt();}
async function refreshReceipt(){
  if(!receipt||polling||document.hidden||!isActive())return;polling=true;
  try{const result=await api('/customer/status','POST',receipt);const outgoing=result.messages.filter(m=>m.direction==='outbound'),latest=outgoing.at(-1),key=result.status+(latest?.at||'');if(key===lastMessage)return;lastMessage=key;
    mailbox.innerHTML=`<div class="mail-status">${result.status==='processing'?'Ihr Anliegen wird bearbeitet.':result.status==='reply_needed'?'Wir benötigen noch Informationen von Ihnen.':'Eine Antwort ist für Sie da.'}</div>${latest?`<article class="customer-letter"><span class="eyebrow">Customer Care</span><h3>${esc(latest.subject)}</h3><p>${esc(latest.text)}</p></article>`:''}${result.status==='reply_needed'?'<form id="reply-form"><label class="field"><span>Ihre Antwort</span><textarea name="reply" maxlength="20000" placeholder="Ergänzen Sie die angefragten Informationen …"></textarea></label><label class="field"><span>Weitere Unterlagen</span><input type="file" id="reply-files" multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.txt,.eml,.csv,.json"></label><div id="reply-file-list" class="hint"></div><div id="reply-error" class="error" role="alert"></div><button class="primary" id="reply-submit">Antwort übermitteln →</button></form>':''}<p class="hint">Demo-Postfach · Nachrichten werden hier bereitgestellt, nicht per E-Mail versendet.</p>`;
    if($('#reply-form')){$('#reply-files').onchange=async e=>{try{$('#reply-submit').disabled=true;replyFiles=await readFiles([...e.target.files],[],{remainingSourceBytes:result.remainingSourceBytes});$('#reply-file-list').textContent=replyFiles.map(a=>a.name).join(', ');$('#reply-error').textContent='';}catch(error){replyFiles=[];$('#reply-files').value='';$('#reply-file-list').textContent='';$('#reply-error').textContent=error.message;}finally{$('#reply-submit').disabled=false;}};$('#reply-form').onsubmit=async e=>{e.preventDefault();$('#reply-submit').disabled=true;try{await api('/customer/reply','POST',{...receipt,replyId,message:new FormData(e.target).get('reply'),attachments:replyFiles});replyFiles=[];replyId=crypto.randomUUID();lastMessage='';polling=false;await refreshReceipt();}catch(error){$('#reply-error').textContent=error.message;$('#reply-submit').disabled=false;}};}
  }catch(e){if(!mailbox.children.length)mailbox.textContent='Status momentan nicht erreichbar. Ihre Referenz bleibt gespeichert.';}finally{polling=false;}
}
setInterval(refreshReceipt,2000);
try{const saved=JSON.parse(sessionStorage.getItem('condor-receipt'));if(saved?.id&&saved?.submissionId)showReceipt(saved);}catch{}
try{const status=await api('/health');if(status.mode==='live')$('#mode-note').textContent='Ihre Angaben und Unterlagen werden zur Bearbeitung KI-gestützt durch OpenAI ausgewertet.';}catch(e){error(e.message);}

return {activate:refreshReceipt};
}
if(document.querySelector('#intake-form'))mountCustomer();
