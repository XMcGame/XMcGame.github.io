import assert from "node:assert/strict";
import {test} from "node:test";
import {createHmac} from "node:crypto";
import {readFile} from "node:fs/promises";
test("The reward relay must be verified; a claim alone never starts a download",async()=>{
 const site="https://xmcgame.github.io", base="https://test.supabase.co", url=base+"/functions/v1/arcade";
 const secret="test-secret-fixture-not-real-40-characters", ticket="70c072e6-dd96-41d5-8f32-fc71bcaeb998",
 browser="70c072e6-dd96-41d5-8f32-fc71bcaeb999";
 const env={XMCGAME_SITE_ORIGIN:site,SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:"fake-placeholder",
 XMCGAME_REWARD_URL:"https://example.test/approved-placement",XMCGAME_REWARD_RELAY_SECRET:secret};
 let handler, verified=false;const calls=[],oldFetch=globalThis.fetch;
 try{
  globalThis.Deno={env:{get:k=>env[k]},serve:fn=>{handler=fn;}};
  globalThis.fetch=async (target)=>{
   calls.push(target);
   if(target.endsWith("/xmcgame_ticket_prepare"))return Response.json({ticket,requiresAd:true});
   if(target.endsWith("/xmcgame_ticket_reward")){verified=true;return Response.json(true);}
   if(target.endsWith("/xmcgame_ticket_claim"))return Response.json(verified?{kind:"patch",path:"patches/sample.zip"}:null);
   if(target.endsWith("/xmcgame_ticket_record"))return Response.json(true);
   if(target.includes("/storage/v1/object/sign/"))return Response.json({signedURL:"/object/sign/xmcgame-releases/patches/sample.zip?token=fixture"});
   throw new Error("Unexpected request");
  };
  const source=await readFile(new URL("../supabase/functions/arcade/index.ts",import.meta.url),"utf8");
  await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
  const request=(path,body,headers={origin:site})=>handler(new Request(url+path,{method:"POST",body:JSON.stringify(body),headers}));
  assert.equal((await request("",{action:"prepare",entry:ticket,browser},{origin:"https://example.net"})).status,403);
  const prepared=await (await request("",{action:"prepare",entry:ticket,browser})).json();
  assert.equal(new URL(prepared.adUrl).searchParams.get("ticket"),ticket);
  assert.equal((await request("",{action:"claim",ticket,browser})).status,409);
  const event="valid_fixture_event", timestamp=String(Math.floor(Date.now()/1000));
  const hmac=createHmac("sha256",secret).update("v1."+timestamp+"."+ticket+"."+event).digest("hex");
  assert.equal((await request("/reward",{ticket,event},{"x-xmcgame-timestamp":timestamp,"x-xmcgame-signature":"0".repeat(64)})).status,403);
  assert.deepEqual(await (await request("/reward",{ticket,event},{"x-xmcgame-timestamp":timestamp,"x-xmcgame-signature":hmac})).json(),{granted:true});
  assert.deepEqual(await (await request("",{action:"claim",ticket,browser})).json(),{ready:true});
  assert.equal(calls.filter(x=>x.endsWith("/xmcgame_ticket_record")).length,0);
  const result=await (await request("",{action:"download",ticket,browser})).json();
  assert.equal(new URL(result.url).searchParams.has("download"),true);
  assert.equal(calls.filter(x=>x.endsWith("/xmcgame_ticket_record")).length,1);
 } finally {globalThis.fetch=oldFetch;delete globalThis.Deno;}
});
