import {mkdir,readFile,writeFile,copyFile,cp} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
await mkdir(resolve(root,'dist/shared'),{recursive:true});
// Only customer assets are public. Internal HTML and APIs go through authentication.
for(const name of ['app.js','style.css'])await copyFile(resolve(root,'apps/customer',name),resolve(root,'dist',name));
for(const name of ['base.css','tokens.css','ui.js','files.js','upload-limits.js'])await copyFile(resolve(root,'apps/shared',name),resolve(root,'dist/shared',name));
await cp(resolve(root,'apps/shared/assets'),resolve(root,'dist/shared/assets'),{recursive:true});
const html=(await readFile(resolve(root,'apps/customer/index.html'),'utf8'))
  .replace('<html lang="de">','<html lang="de" data-upload-max-bytes="2097152">');
await writeFile(resolve(root,'dist/index.html'),html);
console.log('Vercel assets built: customer app + shared assets; employee app served behind authentication.');
