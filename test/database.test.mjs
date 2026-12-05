import {readFile} from "node:fs/promises";
import {test} from "node:test";
import assert from "node:assert/strict";
import {PGlite} from "@electric-sql/pglite";

test("Database policies isolate drafts and restrict writing and role assignment",async () => {
 const db=new PGlite();
 try {
  const admin="00000000-0000-4000-8000-000000000001", reader="00000000-0000-4000-8000-000000000002";
  await db.exec(`create role anon; create role authenticated; create schema auth;
   create table auth.users (id uuid primary key);
   insert into auth.users values ('${admin}'),('${reader}');
   create function auth.uid() returns uuid language sql stable as
   $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
   grant usage on schema auth to anon, authenticated;
  `);
  await db.exec(await readFile(new URL("../supabase/migrations/202612050001_catalog.sql",import.meta.url),"utf8"));
  await db.query("insert into public.xmcgame_admins values ($1)",[admin]);
  const insert="insert into public.xmcgame_patches(game_title,title,game_version,patch_version,platform,description,download_url,published) values ('Game','Translation','1.0','1.0','windows','Description',$1,$2) returning id";
  const visible=async ()=>(await db.query("select published from public.xmcgame_patches order by published")).rows.map(r=>r.published);
  const as=async (role,id="")=>{await db.exec("reset role");await db.query("select set_config('request.jwt.claim.sub',$1,false)",[id]);await db.exec("set role "+role);};
  await as("authenticated",admin);
  await db.query(insert,["https://example.com/patch.zip",true]);
  const draft=(await db.query(insert,[null,false])).rows[0].id;
  await assert.rejects(db.query(insert,[null,true]),/published_requires_download/);
  await assert.rejects(db.query(insert,["javascript:invalid",true]),/download_url_check/);
  assert.deepEqual(await visible(),[false,true]);
  await as("anon");
  assert.deepEqual(await visible(),[true]);
  await assert.rejects(db.query(insert,[null,false]),/permission denied/);
  await as("authenticated",reader);
  assert.deepEqual(await visible(),[true]);
  assert.equal((await db.query("select * from public.xmcgame_admins")).rows.length,0);
  await assert.rejects(db.query("insert into public.xmcgame_admins values ($1)",[reader]),/permission denied/);
  await assert.rejects(db.query(insert,[null,false]),/row-level security/);
  assert.equal((await db.query("update public.xmcgame_patches set title='Forbidden' returning id")).rows.length,0);
  await as("authenticated",admin);
  assert.equal((await db.query("update public.xmcgame_patches set download_url='https://example.com/new.zip', published=true where id=$1 returning id",[draft])).rows.length,1);
  await as("anon"); assert.deepEqual(await visible(),[true,true]);
  await as("authenticated",admin);
  await db.query("update public.xmcgame_patches set published=false where id=$1",[draft]);
  await assert.rejects(db.query("delete from public.xmcgame_patches where id=$1",[draft]),/permission denied/);
  await as("anon"); assert.deepEqual(await visible(),[true]);
  await db.exec("reset role"); await db.query("delete from public.xmcgame_admins where user_id=$1",[admin]);
  await as("authenticated",admin);
  assert.deepEqual(await visible(),[true]);
  await assert.rejects(db.query(insert,[null,false]),/row-level security/);
 } finally {await db.close();}
});
