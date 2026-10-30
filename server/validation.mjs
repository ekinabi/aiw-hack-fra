import {PHOTO_MAX_BYTES,SOURCE_CASE_MAX_BYTES,FILE_MAX_BYTES,REQUEST_ATTACHMENT_MAX_BYTES,sourceBytes} from '../apps/shared/upload-limits.js';
export class HttpError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
const check = (condition, message) => { if (!condition) throw new HttpError(400, message); };
function fileMetadata(a,type,bytes){
  const original=a.sourceBytes??bytes;
  check(Number.isSafeInteger(original)&&original>=bytes&&original<=(type.startsWith('image/')?PHOTO_MAX_BYTES:FILE_MAX_BYTES),'Ungültige Dateigröße: Fotos maximal 20 MB, andere Dateien maximal 4 MB.');
  return {sourceBytes:original,optimized:a.optimized===true};
}
function str(value, label, max, required = false) {
  check(typeof value === 'string' && value.length <= max && (!required || value.trim().length > 0), `${label}: ungültig oder zu lang.`);
  return value.trim();
}
export function validateInput(raw) {
  check(raw && typeof raw === 'object', 'Falldaten fehlen.');
  const c = {};
  for (const [key, max, required] of [['name',120,true],['email',254,false],['booking',40,false],['flight',40,false],['route',200,false],['travelDate',10,false],['subject',200,true],['message',20000,true],['context',10000,false]]) {
    c[key] = str(raw[key] ?? '', key, max, required);
  }
  check(!c.email || /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(c.email), 'E-Mail-Adresse ist ungültig.');
  check(!c.travelDate || /^\d{4}-\d{2}-\d{2}$/.test(c.travelDate), 'Reisedatum ist ungültig.');
  check(['de', 'en'].includes(raw.language), 'Sprache muss de oder en sein.'); c.language = raw.language;
  check(['EUR','USD','GBP','CHF'].includes(raw.currency), 'Währung ist ungültig.'); c.currency = raw.currency;
  check(Number.isFinite(raw.amount) && raw.amount >= 0 && raw.amount <= 100000, 'Betrag ist ungültig.'); c.amount = raw.amount;
  for (const key of ['scopeConfirmed','bookingVerified','refundChecked','priorRefund','linked','conflict','exception']) {
    check(typeof raw[key] === 'boolean', `${key}: Prüfung fehlt.`); c[key] = raw[key];
  }
  check(Array.isArray(raw.payments) && raw.payments.length <= 10, 'Maximal zehn Zahlungen.');
  c.payments = raw.payments.map(p => {
    const row = {};
    for (const key of ['id','booking','service']) row[key] = str(p[key], key, 120, true);
    check(Number.isFinite(p.amount) && p.amount > 0 && p.amount <= 100000, 'Zahlungsbetrag ist ungültig.');
    check(['EUR','USD','GBP','CHF'].includes(p.currency) && typeof p.settled === 'boolean', 'Zahlungsstatus oder Währung fehlt.');
    return {...row, amount:p.amount, currency:p.currency, settled:p.settled};
  });
  check(Array.isArray(raw.attachments) && raw.attachments.length <= 5, 'Maximal fünf Anhänge.');
  let bytes = 0;
  c.attachments = raw.attachments.map(a => {
    const name = str(a.name, 'Dateiname', 160, true);
    const type = str(a.type, 'Dateityp', 100, true);
    check(['text/plain','message/rfc822','text/csv','application/json','application/pdf','image/png','image/jpeg','image/webp'].includes(type), 'Nicht unterstützter Dateityp.');
    if (type.startsWith('text/') || ['message/rfc822','application/json'].includes(type)) {
      const text = str(a.text, 'Dateiinhalt', 100000, true),size=Buffer.byteLength(text);bytes+=size;return {name,type,text,...fileMetadata(a,type,size)};
    }
    check(typeof a.data === 'string' && /^[A-Za-z0-9+/]+={0,2}$/.test(a.data), 'Ungültige Dateidaten.');
    const buffer = Buffer.from(a.data,'base64'); bytes += buffer.length;
    check(buffer.length <= FILE_MAX_BYTES, 'Ein aufbereiteter Anhang darf höchstens 4 MB groß sein. Bitte Fotos über die Dateiauswahl hochladen.');
    const valid = type === 'application/pdf' ? buffer.subarray(0,5).toString() === '%PDF-' : type === 'image/png' ? buffer.subarray(0,8).toString('hex') === '89504e470d0a1a0a' : type === 'image/jpeg' ? buffer.subarray(0,3).toString('hex') === 'ffd8ff' : buffer.subarray(0,4).toString() === 'RIFF' && buffer.subarray(8,12).toString() === 'WEBP';
    check(valid, 'Dateiinhalt passt nicht zum Dateityp.'); return {name,type,data:a.data,...fileMetadata(a,type,buffer.length)};
  });
  check(bytes <= REQUEST_ATTACHMENT_MAX_BYTES, 'Aufbereitete Anhänge zusammen maximal 8 MB. Bitte weniger Dateien gleichzeitig auswählen.');
  check(c.attachments.reduce((n,a)=>n+sourceBytes(a),0)<=SOURCE_CASE_MAX_BYTES,'Die Originaldateien dürfen zusammen höchstens 50 MB groß sein.');
  return c;
}
export function validateDraft(raw) {
  return { subject: str(raw?.subject,'Betreff',250,true).replace(/[\r\n]/g,' '), body: str(raw?.body,'E-Mail',15000,true) };
}
