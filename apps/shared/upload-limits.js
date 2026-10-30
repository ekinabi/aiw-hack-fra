export const PHOTO_MAX_BYTES=20*1024*1024;
export const SOURCE_CASE_MAX_BYTES=50*1024*1024;
export const FILE_MAX_BYTES=4*1024*1024;
export const REQUEST_ATTACHMENT_MAX_BYTES=8*1024*1024;
export const CASE_ATTACHMENT_MAX_BYTES=16*1024*1024;
export const OPTIMIZED_PHOTO_MAX_BYTES=1.5*1024*1024;
export const attachmentBytes=a=>a.data?Math.floor(a.data.length*3/4)-(a.data.endsWith('==')?2:a.data.endsWith('=')?1:0):new TextEncoder().encode(a.text||'').length;
export const sourceBytes=a=>a.sourceBytes??attachmentBytes(a);
