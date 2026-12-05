// No service key or reward relay secret is ever sent to the browser.
const env = (name) => Deno.env.get(name) || "";
const site = env("XMCGAME_SITE_ORIGIN") || "https://xmcgame.github.io";
const base = env("SUPABASE_URL");
const service = env("SUPABASE_SERVICE_ROLE_KEY");
const rewardUrl = env("XMCGAME_REWARD_URL");
const rewardSecret = env("XMCGAME_REWARD_RELAY_SECRET");
const bucket = "xmcgame-releases";
const uuid = (s) => typeof s === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s);
const safeHttps = (s) => {try { const u=new URL(s); return u.protocol==="https:"&&!u.username&&!u.password?u:null;} catch {return null;}};
const signedHeaders = {authorization:"Bearer "+service,apikey:service,"content-type":"application/json"};
const cors = {"Access-Control-Allow-Origin":site,"Access-Control-Allow-Headers":"content-type, apikey, authorization","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const json = (data, status = 200) => Response.json(data,{status,headers:{...cors,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
const rpc = async (fn, attrs) => {
  const response=await fetch(base+"/rest/v1/rpc/"+fn,{method:"POST",headers:signedHeaders,body:JSON.stringify(attrs)});
  if(!response.ok) throw new Error("Arcade database request failed");
  return await response.json();
};
async function verifyEvent(ticket,event,timestamp,signature) {
  if(rewardSecret.length<32 || !/^\d{10}$/.test(timestamp) || Math.abs(Date.now()/1000-Number(timestamp))>300 || !/^[0-9a-f]{64}$/i.test(signature)) return false;
  const enc=new TextEncoder();
  const key=await crypto.subtle.importKey("raw",enc.encode(rewardSecret),{name:"HMAC",hash:"SHA-256"},false,["verify"]);
  const bytes=Uint8Array.from(signature.match(/../g).map(v=>parseInt(v,16)));
  return crypto.subtle.verify("HMAC",key,bytes,enc.encode("v1."+timestamp+"."+ticket+"."+event));
}
Deno.serve(async req => {
  if(req.method==="OPTIONS") return new Response(null,{status:204,headers:cors});
  if(req.method!=="POST") return json({error:"METHOD"},405);
  const apiPath = new URL(req.url).pathname.replace(/\/+$/, "");
  const callback = apiPath.endsWith("/reward");
  if(!callback && req.headers.get("origin")!==site) return json({error:"ORIGIN"},403);
  if(!base||!service) return json({error:"NOT_CONFIGURED"},503);
  try {
    const raw=await req.text();
    if(raw.length>4096) return json({error:"PAYLOAD"},413);
    let input;
    try{input=JSON.parse(raw);}catch{return json({error:"JSON"},400);}
    if(!input||typeof input!=="object") return json({error:"PAYLOAD"},400);
    if(callback) {
      // The relay first verifies a real provider completion. This API never accepts client-side "ended" events.
      const {ticket,event}=input;
      if(!uuid(ticket)||typeof event!=="string"||!/^[A-Za-z0-9_-]{1,180}$/.test(event)||
       !(await verifyEvent(ticket,event,req.headers.get("x-xmcgame-timestamp")||"",req.headers.get("x-xmcgame-signature")||"")))
        return json({error:"UNVERIFIED_REWARD"},403);
      const granted=await rpc("xmcgame_ticket_reward",{p_ticket:ticket,p_event:event});
      return json({granted:Boolean(granted)});
    }
    const {entry,browser,ticket}=input;
    if(!uuid(browser)) return json({error:"BROWSER"},400);
    if(input.action==="prepare" && uuid(entry)) {
      const prepared=await rpc("xmcgame_ticket_prepare",{p_entry:entry,p_browser:browser});
      if(!prepared) return json({error:"UNAVAILABLE"},404);
      if(prepared.requiresAd) {
        const sponsor=safeHttps(rewardUrl);
        if(!sponsor||rewardSecret.length<32) return json({error:"ADS_NOT_READY"},503);
        sponsor.searchParams.set("ticket",prepared.ticket);
        return json({ticket:prepared.ticket,adUrl:sponsor.href});
      }
      return json({ticket:prepared.ticket});
    }
    if(input.action==="played" && uuid(ticket)) {
      return json({recorded:Boolean(await rpc("xmcgame_ticket_record",{p_ticket:ticket,p_browser:browser,p_kind:"play"}))});
    }
    if(!["claim","download"].includes(input.action)||!uuid(ticket)) return json({error:"ACTION"},400);
    const access=await rpc("xmcgame_ticket_claim",{p_ticket:ticket,p_browser:browser});
    if(!access) return json({error:"REWARD_PENDING"},409);
    if(input.action==="download"&&access.kind!=="patch") return json({error:"ACTION"},400);
    if(input.action==="claim"&&access.kind==="patch") return json({ready:true});
    const path=String(access.path).split("/").map(encodeURIComponent).join("/");
    const response=await fetch(base+"/storage/v1/object/sign/"+bucket+"/"+path,{method:"POST",headers:signedHeaders,
      body:JSON.stringify({expiresIn:access.kind==="game"?300:90})});
    if(!response.ok) return json({error:"FILE"},404);
    const result=await response.json();
    const signed=safeHttps(new URL("/storage/v1"+result.signedURL,base).href);
    if(!signed||signed.origin!==new URL(base).origin) return json({error:"FILE"},502);
    if(access.kind==="patch") {
      signed.searchParams.set("download","");
      await rpc("xmcgame_ticket_record",{p_ticket:ticket,p_browser:browser,p_kind:"download"});
    }
    return json({url:signed.href});
  } catch {
    return json({error:"TEMPORARY"},503);
  }
});
