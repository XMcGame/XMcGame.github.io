import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {runInNewContext} from "node:vm";

const read = (name) => readFileSync(new URL("../docs/"+name,import.meta.url),"utf8");
const html=read("index.html"), source=read("assets/main.js");
const pause=async()=>new Promise(resolve=>setTimeout(resolve,40));
const demo={id:"demo",game_title:"لعبة اختبار",title:"تعريب تجريبي",platform:"windows",game_version:"1.7",patch_version:"2",
  description:"<b>نص غير موثوق</b>",instructions:"انسخ الملف",download_url:"https://example.com/file.zip",published:true};

function start(enable) {
 const {document,window}=parseHTML(html);
 const $=id=>document.getElementById(id);
 for(const dlg of document.querySelectorAll("dialog")){
   dlg.showModal=()=>{dlg.open=true;};dlg.close=()=>{dlg.open=false;};
 }
 for(const select of document.querySelectorAll("select")) {
   if(select.value===undefined) Object.defineProperty(select,"value",{value:select.querySelector("option").getAttribute("value")??"",writable:true});
 }
 const forms=["auth-form","editor"].map($);
 for(const form of forms) {
   if(!form.elements) form.elements={namedItem:name=>form.querySelector('[name="'+name+'"]')};
   if(!form.reset) form.reset=()=>{for(const field of form.querySelectorAll("input,textarea")){field.value="";field.checked=false;}};
 }
 let role=false, onAuth; const calls=[]; const writes=[]; const authCalls=[];
 const emit=(event,user)=>onAuth(event,user?{user}:null);
 const client={
   auth:{
     onAuthStateChange(callback){onAuth=callback;},
     async signUp(payload){authCalls.push(["signup",payload]);return {};},
     async signInWithPassword(payload){authCalls.push(["signin",payload]);return {};},
     async resetPasswordForEmail(email,opts){authCalls.push(["reset",email,opts]);return {};},
     async updateUser(payload){authCalls.push(["update",payload]);return {};},
     async signOut(){emit("SIGNED_OUT",null);return {};}
   },
   from(table){
     let isPublic=false;
     const q={
       select(){return q;},eq(k,v){if(k==="published") isPublic=true;return q;},
       ilike(k,v){calls.push([k,v]);return q;},order(){return q;},
       range:async()=>{const data=isPublic?[demo,{...demo,id:"unsafe",game_title:"اختبار الرابط",download_url:"javascript:void(0)"}]:[{...demo,published:false}];return {data,count:data.length};},
       maybeSingle:async()=>({data:role?{user_id:"test-user"}:null}),
       insert(payload){writes.push(["insert",payload]);return q;},update(payload){writes.push(["update",payload]);return q;},
       single:async()=>({data:{id:"saved"}}),
     };return q;
   }
 };
 class FormData {
   constructor(form){this.values=new Map([...form.querySelectorAll("[name]")].filter(n=>n.type!=="checkbox"||n.checked).map(n=>[n.name,n.value]));}
   get(k){return this.values.get(k);}
   has(k){return this.values.has(k);}
 }
 const context={window:{},document,FormData,location:new URL("https://xmcgame.github.io/"),URL,URLSearchParams,setTimeout,clearTimeout};
 if(enable){context.window.XMCGAME_CONFIG={url:"https://test123.supabase.co",publishableKey:"sb_publishable_xx-test"};context.window.supabase={createClient:()=>client};}
 runInNewContext(source,context);
 return {$,document,event:(type)=>new window.Event(type,{bubbles:true}),calls,writes,authCalls,emit,grant:()=>{role=true;}};
}
test("Unconfigured site does not display a fake sign-in or fake catalog",()=>{
 const {$}=start(false);
 assert.match($("catalog-message").textContent,/لم تُربط/);
 $("account").click();
 assert.equal($("auth").open,true);
 assert.equal($("auth-form").hidden,true);
 assert.equal($("admin").hidden,true);
});
test("Catalog presents real fields, rejects non-HTTPS links, and gates admin",async()=>{
 const {$,document,emit,grant,calls,event}=start(true);
 await pause();
 assert.equal(document.querySelectorAll("#results .card").length,2);
 assert.equal(document.querySelectorAll("#results a").length,1);
 assert.match($("results").textContent,/إصدار اللعبة المتوافق مع التعريب: 1.7/);
 document.querySelector("#results button").click();
 assert.match($("details-content").textContent,/<b>نص غير موثوق<\/b>/);
 assert.equal($("details-content").querySelector("b"),null);
 $("search").value="تعريب"; $("search").dispatchEvent(event("input"));
 await new Promise(r=>setTimeout(r,220));
 assert.deepEqual([...calls.at(-1)],["search_text","%تعريب%"]);
 emit("SIGNED_IN",{id:"test-user",email:"reader@example.com"}); await pause();
 assert.equal($("admin").hidden,true);
 grant(); emit("TOKEN_REFRESHED",{id:"test-user",email:"owner@example.com"}); await pause();
 assert.equal($("admin").hidden,false);
 $("new-patch").click(); assert.equal($("editor").hidden,false);
 emit("SIGNED_OUT",null); await pause();
 assert.equal($("admin").hidden,true); assert.equal($("editor").hidden,true);
});


test("Auth forms send confirmation/reset redirects and admin editor submits drafts or publishes",async()=>{
 const {$,document,emit,grant,writes,authCalls,event}=start(true);
 $("account").click();
 document.querySelector('[data-auth="signup"]').click();
 $("email").value="member@example.com"; $("password").value="long-test-password";
 $("auth-form").dispatchEvent(event("submit"));await pause();
 assert.equal(authCalls[0][0],"signup");
 assert.equal(authCalls[0][1].options.emailRedirectTo,"https://xmcgame.github.io/");
 document.querySelector('[data-auth="reset"]').click();
 $("auth-form").dispatchEvent(event("submit"));await pause();
 assert.equal(authCalls[1][0],"reset");
 assert.equal(authCalls[1][2].redirectTo,"https://xmcgame.github.io/");
 grant(); emit("SIGNED_IN",{id:"test-user",email:"owner@example.com"}); await pause();
 $("new-patch").click();
 const fill=()=>{
   const data={game_title:"Game",title:"ترجمة",game_version:"1.2",patch_version:"1.0",platform:"windows",description:"الوصف"};
   for(const [k,v] of Object.entries(data)) $("editor").elements.namedItem(k).value=v;
 };
 fill();
 $("editor").elements.namedItem("published").checked=true;
 $("editor").dispatchEvent(event("submit"));await pause();
 assert.equal(writes.length,0);
 assert.match($("editor-message").textContent,/HTTPS/);
 $("editor").elements.namedItem("published").checked=false;
 $("editor").dispatchEvent(event("submit"));await pause();
 assert.equal(writes[0][1].published,false);
 $("new-patch").click();fill();
 $("editor").elements.namedItem("published").checked=true;
 $("editor").elements.namedItem("download_url").value="https://example.com/new.zip";
 $("editor").dispatchEvent(event("submit"));await pause();
 assert.equal(writes[1][1].published,true);
 assert.equal(writes[1][1].download_url,"https://example.com/new.zip");
});
