const types={txt:'text/plain',eml:'message/rfc822',csv:'text/csv',json:'application/json',pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
export async function readFiles(files,existing=[]){
  if(existing.length+files.length>5)throw new Error('Bitte höchstens fünf Dateien hinzufügen.');
  const totalLimit=Number(document.documentElement.dataset.uploadMaxBytes)||8*1024*1024;
  const fileLimit=Math.min(totalLimit,4*1024*1024);
  const additions=[];
  for(const file of files){
    const type=types[file.name.split('.').pop().toLowerCase()];
    if(!type)throw new Error(`${file.name}: Bitte PDF, JPG, PNG, WebP, TXT, EML, CSV oder JSON verwenden.`);
    if(file.size>fileLimit)throw new Error(`${file.name}: Maximal ${fileLimit/1024/1024} MB pro Datei.`);
    if(!file.size)throw new Error(`${file.name}: Diese Datei ist leer.`);
    if(type.startsWith('text/')||['message/rfc822','application/json'].includes(type)){
      const text=await file.text();if(text.length>100000)throw new Error(`${file.name}: Maximal 100.000 Textzeichen.`);additions.push({name:file.name,type,text});
    }else{
      const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error(`${file.name} konnte nicht gelesen werden.`));reader.readAsDataURL(file);});
      additions.push({name:file.name,type,data});
    }
  }
  const all=[...existing,...additions];
  if(all.reduce((total,a)=>total+(a.data?Math.floor(a.data.length*3/4):new TextEncoder().encode(a.text).length),0)>totalLimit)throw new Error(`Alle Dateien zusammen dürfen maximal ${totalLimit/1024/1024} MB groß sein.`);
  return all;
}
