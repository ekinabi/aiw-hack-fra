import {api,apiUrl} from '/shared/ui.js';

const buttons=[...document.querySelectorAll('[data-profile]')];
const status=document.querySelector('#profile-status');
const views=new Map(),loading=new Map();
const scrollPositions=new Map();
let current='',lastInternalHash='#workbench';
const validInternal=['#workbench','#knowledge','#references'];

function navigate(role){location.hash=role==='customer'?'customer':lastInternalHash;}
function stylesheet(root,href){
  return new Promise((resolve,reject)=>{
    const link=document.createElement('link');link.rel='stylesheet';link.href=href;
    link.onload=resolve;link.onerror=()=>reject(new Error('Die Ansicht konnte nicht vollständig geladen werden. Bitte die Seite neu laden.'));
    root.append(link);
  });
}
async function loadView(role){
  if(views.has(role))return views.get(role);
  if(loading.has(role))return loading.get(role);
  const promise=(async()=>{
    const host=document.querySelector(`#${role}-experience`);
    const response=await fetch(`/${role}/view.html`);
    if(!response.ok)throw new Error('Die Ansicht ist momentan nicht erreichbar. Bitte erneut versuchen.');
    const parsed=new DOMParser().parseFromString(await response.text(),'text/html');
    parsed.querySelectorAll('script').forEach(script=>script.remove());
    const root=host.shadowRoot||host.attachShadow({mode:'open'});
    host.style.visibility='hidden';
    root.replaceChildren(...parsed.body.childNodes);
    const styles=Promise.all([stylesheet(root,`/${role}/style.css`),stylesheet(root,'/kiosk/experience.css')]);
    const module=await import(`/${role}/app.js`);
    await styles;
    host.style.visibility='';
    const base=`/${role}/api`;
    const options={request:(path,method,body)=>api(path,method,body,base),url:path=>apiUrl(path,base),isActive:()=>current===role,onCustomer:()=>navigate('customer')};
    const controller=await(role==='customer'?module.mountCustomer:module.mountInternal)(root,options);
    if(role==='customer')root.querySelector('.brand').href='#customer';
    const view={host,controller};views.set(role,view);return view;
  })();
  loading.set(role,promise);
  try{return await promise;}finally{loading.delete(role);}
}
async function route(){
  const hash=location.hash;
  const role=validInternal.includes(hash)?'internal':'customer';
  if(role==='internal')lastInternalHash=hash;
  if(current===role)return;
  if(current)scrollPositions.set(current,window.scrollY);
  current=role;
  try{localStorage.setItem('condor-demo-profile',role);}catch{}
  for(const button of buttons)button.setAttribute('aria-pressed',String(button.dataset.profile===role));
  for(const name of ['customer','internal'])document.querySelector(`#${name}-experience`).hidden=name!==role;
  status.removeAttribute('data-error');status.textContent=views.has(role)?'':'Ansicht wird geladen …';
  document.title=role==='customer'?'Ihr Anliegen · Condor':'Case Operations · Condor';
  try{
    const existing=views.has(role),view=await loadView(role);
    if(current!==role)return;
    status.textContent='';
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      view.host.getAnimations().forEach(animation=>animation.cancel());
      view.host.animate([{opacity:.7},{opacity:1}],{duration:180,easing:'ease-out'});
    }
    if(existing)await view.controller.activate();
    if(current===role)window.scrollTo({top:scrollPositions.get(role)||0,behavior:'instant'});
  }catch(error){
    if(current!==role)return;
    status.dataset.error='true';status.textContent=error.message;
    current='';
  }
}
buttons.forEach(button=>button.addEventListener('click',()=>{if(button.dataset.profile===current)return;navigate(button.dataset.profile);route();}));
window.addEventListener('hashchange',route);
if(!location.hash){
  let saved;try{saved=localStorage.getItem('condor-demo-profile');}catch{}
  history.replaceState(null,'',location.pathname==='/internal'||saved==='internal'?'#workbench':'#customer');
}
route();
