import {readFile} from "node:fs/promises";
import {test} from "node:test";
import assert from "node:assert/strict";
import {PGlite} from "@electric-sql/pglite";

test("Arcade real counters, comment moderation, admin writes, private vault and rewarded claims",async()=>{
 const db=new PGlite(), admin="00000000-0000-4000-8000-000000000001", member="00000000-0000-4000-8000-000000000002",
 guest="00000000-0000-4000-8000-000000000003",visitor="00000000-0000-4000-8000-000000000099", demo="70c072e6-dd96-41d5-8f32-fc71bcaeb998";
 try{
  await db.exec(`create role anon; create role authenticated; create role service_role; create schema auth;
   create table auth.users(id uuid primary key);
   insert into auth.users values ('${admin}'),('${member}'),('${guest}');
   create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb)$$;
   grant usage on schema auth to anon,authenticated,service_role;`);
  for(const name of ["202612050001_catalog.sql","202612050002_arcade.sql"])
   await db.exec(await readFile(new URL("../supabase/migrations/"+name,import.meta.url),"utf8"));
  await db.query("insert into public.xmcgame_admins values ($1)",[admin]);
  const as=async(role,uid="",claims={})=>{await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[uid,JSON.stringify(claims)]);await db.exec("set role "+role);};
  const scalar=async(sql,params=[])=>Object.values((await db.query(sql,params)).rows[0]||{})[0];
  const stats=async id=>(await db.query("select views::int,plays::int,downloads::int,comments::int from public.xmcgame_entries where id=$1",[id])).rows[0];
  const observe=(id,b,kind)=>scalar("select public.xmcgame_observe($1,$2,$3)",[id,b,kind]);
  const save=(id,payload,path)=>scalar("select public.xmcgame_admin_save($1,$2,$3)",[id,JSON.stringify(payload),path]);
  const claim=(id,b)=>scalar("select public.xmcgame_ticket_claim($1,$2)",[id,b]);
  const p={kind:"patch",slug:"sample-patch",title:"Test",game_title:"Example",game_version:"1.0",description:"Test description",requires_ad:false,published:true};
  await as("anon");
  assert.equal(await observe(demo,visitor,"view"),true);assert.equal(await observe(demo,visitor,"view"),false);
  assert.equal(await observe(demo,visitor,"play"),true);assert.equal(await observe(demo,visitor,"play"),false);
  assert.equal(await observe(demo,visitor,"download"),false);
  assert.deepEqual(await stats(demo),{views:1,plays:1,downloads:0,comments:0});
  await assert.rejects(db.query("select * from xmcgame_private.vault"),/permission denied/);
  await assert.rejects(claim(demo,visitor),/permission denied/);
  await as("authenticated",member);
  await assert.rejects(save(null,p,"patch.zip"),/Not authorized/);
  const comment=(who=demo)=>db.query("insert into public.xmcgame_comments(entry_id,nickname,body) values($1,'Reader','This is a valid comment')",[who]);
  await comment();await assert.rejects(comment(),/Please wait/);
  assert.equal((await db.query("select id from public.xmcgame_comments")).rows.length,0);
  await assert.rejects(db.query("select author_id from public.xmcgame_comments"),/permission denied/);
  await as("authenticated",guest,{is_anonymous:true});
  await assert.rejects(comment(),/row-level security/);
  await as("authenticated",admin);
  assert.equal((await db.query("update public.xmcgame_comments set status='approved' returning id")).rows.length,1);
  assert.equal((await stats(demo)).comments,1);
  const id=await save(null,p,"patches/sample.zip");
  assert.equal(await scalar("select requires_ad from public.xmcgame_entries where id=$1",[id]),true);
  await as("anon");assert.equal(await observe(id,visitor,"download"),false);
  assert.equal((await db.query("select id from public.xmcgame_comments")).rows.length,1);
  await as("service_role");
  const prepared=await scalar("select public.xmcgame_ticket_prepare($1,$2)",[id,visitor]);
  assert.equal(prepared.requiresAd,true);
  assert.equal(await claim(prepared.ticket,visitor),null);
  assert.equal(await scalar("select public.xmcgame_ticket_reward($1,'provider-event-1')",[prepared.ticket]),true);
  const second=await scalar("select public.xmcgame_ticket_prepare($1,$2)",[id,visitor]);
  assert.equal(await scalar("select public.xmcgame_ticket_reward($1,'provider-event-1')",[second.ticket]),false);
  assert.equal(await claim(prepared.ticket,guest),null);
  assert.equal((await claim(prepared.ticket,visitor)).path,"patches/sample.zip");
  const record=(type)=>scalar("select public.xmcgame_ticket_record($1,$2,$3)",[prepared.ticket,visitor,type]);
  assert.equal(await record("play"),false);assert.equal(await record("download"),true);assert.equal(await record("download"),false);
  await as("anon");assert.equal((await stats(id)).downloads,1);
  await as("authenticated",admin);
  await db.query("update public.xmcgame_comments set status='hidden'");assert.equal((await stats(demo)).comments,0);
 } finally{await db.close();}
});
