import {waitUntil} from '@vercel/functions';
import {createApp} from '../server/index.mjs';
import {createPostgresStore} from '../server/postgres-store.mjs';
import {createHostedHandler} from '../server/hosting.mjs';

let instance;
async function getApp(){
  if(!process.env.DATABASE_URL){const error=new Error('Missing database configuration');error.code='CONFIG_MISSING';throw error;}
  if(!instance)instance=createPostgresStore(process.env.DATABASE_URL,{seed:process.env.SEED_DEMO_CASES==='true'})
    .then(store=>createApp({store,hosted:true})).catch(error=>{instance=null;throw error;});
  return instance;
}
export default createHostedHandler({getApp,after:waitUntil});
