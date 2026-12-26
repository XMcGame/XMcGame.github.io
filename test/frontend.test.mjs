import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {parseHTML} from "linkedom";
import {runInNewContext} from "node:vm";
import {webcrypto} from "node:crypto";
const read=name=>readFileSync(new URL("../docs/"+name,import.meta.url),"utf8");
const demo={id:"4c817dfc-3813-47dc-baa3-bdea6230f289",kind:"game",slug:"pearl-tank",title:"حوض اللؤلؤ",description:"لعبة أصلية",browser_path:"play/pearl-tank/",published:true,requires_ad:false,views:8,plays:2,downloads:0,comments:1};
const patch={id:"94afa74a-5282-4c64-8e9e-185b111d768a",kind:"patch",slug:"patch-demo",title:"ترجمة جديدة",game_title:"Example",game_version:"2.0",description:"<b>نص عادي</b>",platform:"windows",published:true,requires_ad:true,views:0,downloads:0,comments:0};
const wait=()=>new Promise(r=>setTimeout(r,30));
function start(enable){
 const {window,document}=parseHTML(read("index.html")), $=id=>document.getElementById(id);
 const recording=[], edges=[], authCalls=[], returnEdge=[];
 for(const d of document.querySelectorAll("dialog")){d.showModal=()=>{d.open=true;};d.close=()=>{d.open=false;};}
 for(const s of document.querySelectorAll("select"))if(s.value===undefined)Object.defineProperty(s,"value",{value:"",writable:true});
 let session,role=false;
 const client={auth:{onAuthStateChange(fn){session=fn;},async signUp(p){authCalls.push(p);return {};}},
  rpc:async(name,args)=>{recording.push([name,args]);return {data:true};},
  from(table){const q={select:()=>q,eq:()=>q,order:()=>q,in:()=>q,limit:async()=>({data:[]}),range:async()=>({data:[demo,patch]}),
   maybeSingle:async()=>({data:table==="xmcgame_admins"?(role?{user_id:"member"}:null):{views:9,plays:2,downloads:0,comments:1}})};return q;}
 };
 const context={window:{addEventListener:window.addEventListener.bind(window)},document,location:new URL("https://xmcgame.github.io/"),URL,URLSearchParams,setTimeout,crypto:webcrypto,localStorage:{getItem:()=>null,setItem(){}},
  fetch:async(_,o)=>{edges.push(JSON.parse(o.body));const [ok,reply]=returnEdge.shift()??[false,{error:"TEMPORARY"}];return {ok,json:async()=>reply};}
 };
 if(enable){context.window.XMCGAME_CONFIG={url:"https://test123.supabase.co",publishableKey:"sb_publishable_test-xx"};context.window.supabase={createClient:()=>client};}
 runInNewContext(read("assets/arcade.js"),context);
 return {$,document,recording,edges,returnEdge,authCalls,event:t=>new window.Event(t,{bubbles:true}),emit:(event,u)=>session(event,u?{user:u}:null),grant:()=>{role=true;}};
}
test("Browser game opens directly in the isolated in-page player",async()=>{
 const {$,document,event}=start(true);await wait();
 assert.match($("game-results").textContent,/حوض اللؤلؤ/);
 document.querySelector("#game-results button").click();
 assert.equal($("game-stage").hidden,false);assert.equal(Boolean($("details").open),false);
 const frame=$("player").querySelector("iframe");
 assert.match(frame.src,/^https:\/\/xmcgame\.github\.io\/play\/pearl-tank\/#nonce=/);
 assert.equal(frame.getAttribute("sandbox"),"allow-scripts");
 $("stage-close").click();await wait();assert.equal($("game-stage").hidden,true);
 $("game-search").value="not present";$("game-search").dispatchEvent(event("input"));
 assert.equal($("game-results").children.length,0);
});
test("Setup-backed menus gate ads, sanitize text, and require member/admin rights",async()=>{
 const {$,document,emit,grant,returnEdge,edges}=start(true);
 await wait();
 assert.match($("patch-results").textContent,/الإصدار2.0/);
 document.querySelector("#patch-results button").click();
 assert.equal($("comment-login").hidden,false);assert.equal($("comment-form").hidden,true);
 assert.match($("details-content").textContent,/<b>نص عادي<\/b>/);assert.equal($("details-content").querySelector("p b"),null);
 returnEdge.push([true,{ticket:"test"}]);$("entry-actions").querySelector("button").click();await wait();
 assert.match($("entry-status").textContent,/الإعلانات غير مفعّلة/);
 assert.equal(edges.length,1);
 returnEdge.push([true,{ticket:"test",adUrl:"https://ads.example.com/reward"}]);$("entry-actions").querySelector("button").click();await wait();
 assert.equal($("entry-actions").querySelector("a").href,"https://ads.example.com/reward");
 returnEdge.push([false,{error:"REWARD_PENDING"}]);$("entry-actions").querySelector("button").click();await wait();
 assert.match($("entry-status").textContent,/لم يصل تأكيد/);
 returnEdge.push([true,{ready:true}]);$("entry-actions").querySelector("button").click();await wait();
 assert.equal($("entry-actions").querySelector("button").textContent,"بدء تنزيل التعريب");
 assert.equal(edges.filter(x=>x.action==="download").length,0);
 emit("SIGNED_IN",{id:"member",email:"member@example.com"});await wait();
 assert.equal($("comment-form").hidden,false);assert.equal($("admin").hidden,true);
 grant();emit("TOKEN_REFRESHED",{id:"member",email:"member@example.com"});await wait();assert.equal($("admin").hidden,false);
 emit("SIGNED_OUT",null);await wait();assert.equal($("admin").hidden,true);assert.equal($("comment-form").hidden,true);
});
