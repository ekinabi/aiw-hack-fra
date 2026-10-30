import {mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
await mkdir(resolve(root,'dist/shared'),{recursive:true});
// Only customer assets are public. Internal HTML and APIs go through authentication.
for(const name of ['app.js','style.css'])await copyFile(resolve(root,'apps/customer',name),resolve(root,'dist',name));
for(const name of ['base.css','tokens.css','ui.js','files.js'])await copyFile(resolve(root,'apps/shared',name),resolve(root,'dist/shared',name));
const html=(await readFile(resolve(root,'apps/customer/index.html'),'utf8'))
  .replace('<html lang="de">','<html lang="de" data-upload-max-bytes="2097152">')
  .replace('Maximal 5 Dateien, je 4 MB, zusammen 8 MB.','Maximal 5 Dateien, insgesamt 2 MB pro Anliegen.');
await writeFile(resolve(root,'dist/index.html'),html);
console.log('Vercel assets built: customer app + shared assets; employee app served behind authentication.');
