export const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const apiUrl=(path,base=document.documentElement.dataset.apiBase||'/api')=>base+path;
export async function api(path,method='GET',body,base){
  const response=await fetch(apiUrl(path,base),{method,headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  if(response.status===413)throw new Error('Die Unterlagen sind für diese Bereitstellung zu groß. Bitte kleinere Dateien verwenden.');
  if(!response.headers.get('content-type')?.includes('application/json'))throw new Error(`Der Server liefert keine API-Daten (HTTP ${response.status}). Bitte die API-Routen und Deployment-Konfiguration prüfen.`);
  let value;try{value=await response.json();}catch{throw new Error('Die Serverantwort ist unvollständig. Bitte erneut versuchen.');}
  if(!response.ok)throw new Error(value.error||'Die Anfrage konnte nicht verarbeitet werden.');return value;
}
export const formatTime=value=>value?new Date(value).toLocaleString('de-DE',{timeZone:'Europe/Berlin',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—';
