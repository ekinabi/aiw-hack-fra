import {PHOTO_MAX_BYTES,SOURCE_CASE_MAX_BYTES,FILE_MAX_BYTES,REQUEST_ATTACHMENT_MAX_BYTES,OPTIMIZED_PHOTO_MAX_BYTES,attachmentBytes,sourceBytes} from './upload-limits.js';
const types={txt:'text/plain',eml:'message/rfc822',csv:'text/csv',json:'application/json',pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'};
const base64=file=>new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(new Error('Die Datei konnte nicht gelesen werden.'));reader.readAsDataURL(file);});

async function optimizePhoto(file,target){
  if(file.size<=target)return file;
  let image,objectUrl;
  try{
    if(typeof createImageBitmap==='function')image=await createImageBitmap(file,{imageOrientation:'from-image'});
    else{objectUrl=URL.createObjectURL(file);image=new Image();image.src=objectUrl;await image.decode();}
    const canvas=document.createElement('canvas'),context=canvas.getContext('2d');
    if(!context)throw new Error();
    let scale=Math.min(1,3072/Math.max(image.width,image.height));
    for(let attempt=0;attempt<5;attempt++){
      canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));
      context.fillStyle='#fff';context.fillRect(0,0,canvas.width,canvas.height);context.drawImage(image,0,0,canvas.width,canvas.height);
      for(const quality of [.92,.82,.72]){
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality));
        if(blob&&blob.size<=target){canvas.width=canvas.height=1;return blob;}
      }
      scale*=.8;
    }
    throw new Error();
  }catch{throw new Error(`${file.name}: Das Foto konnte nicht aufbereitet werden. Bitte als JPG, PNG oder WebP erneut auswählen.`);}
  finally{image?.close?.();if(objectUrl)URL.revokeObjectURL(objectUrl);}
}

export async function readFiles(files,existing=[],{remainingSourceBytes=SOURCE_CASE_MAX_BYTES}={}){
  if(existing.length+files.length>5)throw new Error('Bitte höchstens fünf Dateien hinzufügen.');
  const totalLimit=Number(document.documentElement.dataset.uploadMaxBytes)||REQUEST_ATTACHMENT_MAX_BYTES;
  const originalTotal=existing.reduce((n,a)=>n+sourceBytes(a),0)+files.reduce((n,f)=>n+f.size,0);
  if(originalTotal>remainingSourceBytes)throw new Error('Die Originaldateien dürfen pro Anliegen zusammen höchstens 50 MB groß sein, einschließlich bereits eingereichter Unterlagen.');
  for(const file of files){
    const type=types[file.name.split('.').pop().toLowerCase()];
    if(!type)throw new Error(`${file.name}: Bitte PDF, JPG, PNG, WebP, TXT, EML, CSV oder JSON verwenden.`);
    const limit=type.startsWith('image/')?PHOTO_MAX_BYTES:Math.min(totalLimit,FILE_MAX_BYTES);
    if(file.size>limit)throw new Error(`${file.name}: Maximal ${limit/1024/1024} MB ${type.startsWith('image/')?'pro Foto':'pro Datei'}.`);
    if(!file.size)throw new Error(`${file.name}: Diese Datei ist leer.`);
  }
  const photos=files.filter(f=>types[f.name.split('.').pop().toLowerCase()].startsWith('image/'));
  const documentBytes=files.filter(f=>!photos.includes(f)).reduce((n,f)=>n+f.size,0);
  const photoBudget=totalLimit-existing.reduce((n,a)=>n+attachmentBytes(a),0)-documentBytes;
  if(photoBudget<0||(photos.length&&photoBudget<photos.length*128*1024))throw new Error('Bitte weniger Dateien gleichzeitig auswählen oder große PDFs aufteilen.');
  const photoTarget=Math.min(OPTIMIZED_PHOTO_MAX_BYTES,Math.floor(photoBudget/Math.max(1,photos.length)));
  const additions=[];
  for(const file of files){
    const type=types[file.name.split('.').pop().toLowerCase()];
    if(type.startsWith('text/')||['message/rfc822','application/json'].includes(type)){
      const text=await file.text();if(text.length>100000)throw new Error(`${file.name}: Maximal 100.000 Textzeichen.`);additions.push({name:file.name,type,text,sourceBytes:file.size});
    }else{
      const blob=type.startsWith('image/')?await optimizePhoto(file,photoTarget):file;
      const optimized=blob!==file;
      additions.push({name:optimized?file.name.replace(/\.[^.]+$/,'.jpg'):file.name,type:optimized?'image/jpeg':type,data:await base64(blob),sourceBytes:file.size,optimized});
    }
  }
  const all=[...existing,...additions];
  if(all.reduce((total,a)=>total+attachmentBytes(a),0)>totalLimit)throw new Error('Bitte weniger Dateien gleichzeitig auswählen oder große PDFs aufteilen.');
  return all;
}
