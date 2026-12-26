const origin="https://xmcgame.github.io",base=Deno.env.get("SUPABASE_URL")||"",service=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")||"";
const cors={"Access-Control-Allow-Origin":origin,"Access-Control-Allow-Headers":"content-type,apikey,authorization,x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Cache-Control":"no-store","Vary":"Origin"};
const json=(data,status=200)=>Response.json(data,{status,headers:cors});
const headers={apikey:service,authorization:"Bearer "+service,"content-type":"application/json"};
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,"0")).join("");
const digest=async value=>hex(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(value)));
const token=()=>hex(crypto.getRandomValues(new Uint8Array(24)));
async function rpc(name,body){const r=await fetch(base+"/rest/v1/rpc/"+name,{method:"POST",headers,body:JSON.stringify(body)});if(!r.ok)throw Error("DATABASE");return await r.json().catch(()=>null);}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST"||req.headers.get("origin")!==origin)return json({error:"FORBIDDEN"},403);
 try{
 const raw=await req.text();if(raw.length>3000)return json({error:"FIELDS"},400);
 const {action,username,password,recoveryCode}=JSON.parse(raw);
 if(!["register","recover"].includes(action)||typeof username!=="string"||!/^[a-z0-9][a-z0-9_]{2,23}$/.test(username)||typeof password!=="string"||password.length<12||password.length>128)return json({error:"FIELDS"},400);
 const ip=(req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||req.headers.get("x-forwarded-for")||"unknown").split(",")[0].trim();
 if(!await rpc("xmcgame_member_rate",{p_key:await digest(ip),p_action:action}))return json({error:"RATE_LIMIT"},429);
 const recovery=token(),newDigest=await digest(recovery);
 if(action==="register"){
 const email=username+"@members.xmcgame.github.io";
 const r=await fetch(base+"/auth/v1/admin/users",{method:"POST",headers,body:JSON.stringify({email,password,email_confirm:true,app_metadata:{xmcgame_member:true},user_metadata:{username}})});
 if(!r.ok){const err=await r.json().catch(()=>({}));return json({error:err.error_code==="email_exists"||err.code==="email_exists"?"USERNAME_TAKEN":"REGISTER_FAILED"},409);}
 const u=await r.json();
 try{await rpc("xmcgame_member_register",{p_username:username,p_user_id:u.id,p_digest:newDigest});}catch{await fetch(base+"/auth/v1/admin/users/"+u.id,{method:"DELETE",headers});throw Error("DATABASE");}
 return json({created:true,recoveryCode:recovery});
 }
 if(typeof recoveryCode!=="string"||!/^[a-f0-9]{48}$/.test(recoveryCode))return json({error:"RECOVERY"},400);
 const oldDigest=await digest(recoveryCode);
 const id=await rpc("xmcgame_member_recover",{p_username:username,p_old_digest:oldDigest,p_new_digest:newDigest});
 if(!id)return json({error:"RECOVERY"},403);
 const r=await fetch(base+"/auth/v1/admin/users/"+id,{method:"PUT",headers,body:JSON.stringify({password})});
 if(!r.ok){await rpc("xmcgame_member_recover",{p_username:username,p_old_digest:newDigest,p_new_digest:oldDigest});return json({error:"RECOVERY_FAILED"},409);}
 return json({updated:true,recoveryCode:recovery});
 }catch{return json({error:"TEMPORARY"},503);}
});
