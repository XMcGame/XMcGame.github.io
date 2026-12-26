import { cleanText, okText } from './words.mjs';
const site='https://xmcgame.github.io',base=Deno.env.get('SUPABASE_URL')||'',service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')||'';
const headers={apikey:service,authorization:'Bearer '+service,'content-type':'application/json'};
const hex=(b:Uint8Array)=>Array.from(b,n=>n.toString(16).padStart(2,'0')).join('');
const hash=async(s:string)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))));
async function rpc(name:string,body:unknown){const r=await fetch(base+'/rest/v1/rpc/'+name,{method:'POST',headers,body:JSON.stringify(body)});if(!r.ok){const j=await r.json().catch(()=>({}));throw new Error(['auth','ban','fields'].includes(j.message)?j.message:'backend');}return r.json();}
Deno.serve(async req=>{
 const origin=req.headers.get('origin')||'';const cors={'Access-Control-Allow-Origin':origin===site?site:'null','Access-Control-Allow-Headers':'authorization,content-type,apikey,x-client-info','Access-Control-Allow-Methods':'POST,OPTIONS','Cache-Control':'no-store','Vary':'Origin'};
 const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:cors});
 if(origin!==site&&origin!=='null')return reply({error:'origin'},403);if(req.method==='OPTIONS')return new Response(null,{status:204,headers:cors});if(req.method!=='POST')return reply({error:'method'},405);
 try{
  const raw=await req.text();if(raw.length>2000000)return reply({error:'fields'},413);const input=JSON.parse(raw);
  if(input.action==='session'){
   if(origin!==site)return reply({error:'origin'},403);const auth=req.headers.get('authorization')||'';if(!auth.startsWith('Bearer '))return reply({error:'auth'},401);
   const check=await fetch(base+'/auth/v1/user',{headers:{apikey:service,authorization:auth}});if(!check.ok)return reply({error:'auth'},401);const u=await check.json();if(!u.id||u.is_anonymous)return reply({error:'auth'},401);
   const token=hex(crypto.getRandomValues(new Uint8Array(32)));const data=await rpc('xmcgame_jerboa_session',{p_user:u.id,p_hash:await hash(token)});return reply({token,...data});
  }
  if(input.action==='revoke'&&typeof input.token==='string'&&/^[a-f0-9]{64}$/.test(input.token))return reply({revoked:await rpc('xmcgame_jerboa_revoke',{p_hash:await hash(input.token)})});
  if(input.action!=='exchange'||typeof input.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token)||typeof input.batch!=='string'||!/^[a-f0-9-]{36}$/.test(input.batch)||!Number.isSafeInteger(input.after)||input.after<0||!Array.isArray(input.messages)||input.messages.length>50)return reply({error:'fields'},400);
  const messages=input.messages.map((m:Record<string,unknown>)=>{if(!m||typeof m!=='object')throw Error('fields');if(m.t==='chat')return {...m,x:cleanText(String(m.x||'').slice(0,120)).text};if(m.team&&typeof m.team==='object'){const team=m.team as Record<string,unknown>;m={...m,team:{...team,name:okText(String(team.name||''))?team.name:'Jerboa',names:Array.isArray(team.names)?team.names.map((v:unknown)=>okText(String(v))?String(v):'Jerboa'):[]}};}return m;});
  const result=await rpc('xmcgame_jerboa_exchange',{p_hash:await hash(input.token),p_batch:input.batch,p_after:input.after,p_messages:messages});return reply(result);
 }catch(e){const err=e instanceof Error?e.message:'backend';return reply({error:err},err==='auth'||err==='ban'?403:err==='fields'?400:503);}
});
