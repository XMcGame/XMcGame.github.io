// XMcGame durable online transport. The parent exchanges website login for a game-scoped token only.
const CloudGame={endpoint:'https://rrnxzavdlwyegutpprig.supabase.co/functions/v1/jerboa-online',origin:'https://xmcgame.github.io',nonce:new URLSearchParams(location.hash.slice(1)).get('nonce'),token:null,cursor:0,queue:[],batch:null,busy:false,timer:null,stopped:true,lastOK:0,waitToken:null};
addEventListener('message',event=>{const d=event.data;if(event.source!==parent||event.origin!==CloudGame.origin||d?.nonce!==CloudGame.nonce)return;if(d.type==='xmcgame-jerboa-session'){CloudGame.waitToken?.(d);}else if(d.type==='xmcgame-jerboa-close'){CloudGame.revoke().finally(()=>parent.postMessage({type:'xmcgame-jerboa-closed',nonce:CloudGame.nonce},CloudGame.origin));}});
CloudGame.request=()=>new Promise((resolve,reject)=>{
 if(parent===window||!CloudGame.nonce)return reject(Srv.fail('site_login'));
 let timer;CloudGame.waitToken=d=>{clearTimeout(timer);CloudGame.waitToken=null;d.error?reject(Srv.fail('site_login')):resolve(d);};parent.postMessage({type:'xmcgame-jerboa-auth-request',nonce:CloudGame.nonce},CloudGame.origin);timer=setTimeout(()=>{CloudGame.waitToken=null;reject(Srv.fail('site_login'));},10000);
});
CloudGame.revoke=async()=>{const token=CloudGame.token;Srv.close(false);if(token)try{await fetch(CloudGame.endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"revoke",token}),keepalive:true});}catch{};};
CloudGame.schedule=(delay=0)=>{if(CloudGame.stopped||CloudGame.busy)return;clearTimeout(CloudGame.timer);CloudGame.timer=setTimeout(()=>CloudGame.exchange(),delay);};
CloudGame.exchange=async()=>{
 if(CloudGame.stopped||CloudGame.busy||!CloudGame.token)return;CloudGame.busy=true;const state=CloudGame.token;
 if(!CloudGame.batch)CloudGame.batch={action:'exchange',token:state,batch:(typeof crypto.randomUUID==="function"?crypto.randomUUID():Array.from(crypto.getRandomValues(new Uint8Array(16)),(n,i)=>(i===6?(n&15)|64:i===8?(n&63)|128:n).toString(16).padStart(2,"0")).join("").replace(/^(........)(....)(....)(....)(............)$/,"$1-$2-$3-$4-$5")),after:CloudGame.cursor,messages:CloudGame.queue.splice(0,50)};
 try{
  const res=await fetch(CloudGame.endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(CloudGame.batch)});
  if(res.status===403)throw Srv.fail('auth');if(!res.ok)throw Srv.fail('ws');const data=await res.json();if(CloudGame.stopped||state!==CloudGame.token)return;
  CloudGame.batch=null;CloudGame.cursor=data.cursor;CloudGame.lastOK=performance.now();Srv.st='on';Srv.on=data.on||0;
  for(const reply of data.replies||[])Srv.msg(JSON.stringify(reply),Srv.ws);
  for(const event of data.events||[])Srv.msg(JSON.stringify(event),Srv.ws);
 }catch(e){if(CloudGame.stopped||state!==CloudGame.token)return;if(e.message==='auth'||performance.now()-CloudGame.lastOK>26000){CloudGame.stopped=true;Srv.st='fail';Srv.ws=null;for(const f of Srv.wait.values())f.no(Srv.fail(e.message));Srv.wait.clear();NetS.cut();return;}}
 finally{CloudGame.busy=false;if(!CloudGame.stopped){const active=NetS.L?.st==='play'||NetS.L?.st==='load';CloudGame.schedule(CloudGame.queue.length?30:active?260:NetS.L?900:3000);}}
};
Srv.find=async()=>CloudGame.endpoint;
Srv.tok=function(v){if(v===undefined)return CloudGame.token;if(!v)this.close();};
Srv.connect=async function(){if(this.open)return;if(this.con)return this.con;this.con=(async()=>{this.st='wait';Net.ui();try{const session=await CloudGame.request();CloudGame.token=session.token;CloudGame.cursor=session.cursor||0;CloudGame.queue=[];CloudGame.batch=null;CloudGame.stopped=false;CloudGame.lastOK=performance.now();this.ws={readyState:1};this.url=CloudGame.endpoint;this.st='on';this.rx=0;this.hi={v:6,name:'شغب اليرابيع',motd:'حساب XMcGame موحد · احفظ تقدمك تلقائيًا',reg:0,chat:1,pics:0,picLvl:100,chatLvl:1,days:14,mul:1,xr:[20,60,20,8,0]};this.me=pClean(session.me);this.sid='site';if(session.room){NetS.on_room({L:session.room});setTimeout(()=>{if(NetS.L?.st==='lobby'&&App.screen==='online')App.go('room');},50);}CloudGame.schedule();}catch(e){this.st='fail';this.ws=null;throw e;}finally{Net.ui();}})().finally(()=>{this.con=null;});return this.con;};
Srv.close=function(revoke=true){const previous=CloudGame.token;if(revoke&&previous)fetch(CloudGame.endpoint,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"revoke",token:previous}),keepalive:true}).catch(()=>{});CloudGame.stopped=true;clearTimeout(CloudGame.timer);CloudGame.token=null;CloudGame.queue=[];CloudGame.batch=null;this.ws=null;this.me=null;this.st='off';for(const f of this.wait.values())f.no(this.fail('ws'));this.wait.clear();};
Srv.raw=function(m){if(!this.open)return;CloudGame.queue.push(m);CloudGame.schedule();};
Srv.send=function(m){this.raw(m);};
Srv.call=function(t,o={}){const i=++this.id;return new Promise((ok,no)=>{if(!this.open)return no(this.fail('ws'));this.wait.set(i,{ok,no});this.raw({i,t,...o});setTimeout(()=>{if(this.wait.delete(i))no(this.fail('ws'));},20000);});};
const oldCloudErr=NetS.err;NetS.err=function(e){if(e.message==='site_login'||e.message==='auth')return _t('سجّل الدخول إلى موقع XMcGame ثم اضغط اتصال من جديد.');if(e.message==='off')return _t('تُدار بيانات الحساب من موقع XMcGame.');return oldCloudErr.call(this,e);};
App.accTab=function(e,me){e.innerHTML=`<div class="card"><h3>${_t('حساب XMcGame')}</h3><p class="note">${_t('تقدمك ومستواك محفوظان في حساب الموقع الموحد. لتغيير كلمة المرور أو تسجيل الخروج استخدم إدارة الحساب في الموقع.')}</p><button class="go hot" id="jbAccount">${_t('إدارة الحساب')}</button></div>`;$('#jbAccount',e).onclick=()=>{if(parent!==window&&CloudGame.nonce)parent.postMessage({type:'xmcgame-jerboa-account',nonce:CloudGame.nonce},CloudGame.origin);else location.href='https://xmcgame.github.io/games/jerboa-mayhem/';};};
const oldCloudOff=App.onOff;App.onOff=function(){oldCloudOff.call(this);const url=$('#ofUrl');if(url){url.hidden=true;url.closest('label')?.setAttribute('hidden','');}$('#ofGo').onclick=()=>{Srv.close();this.go('online');};if(this.onErr?.message==='site_login')$('#ofX').textContent=_t('سجّل الدخول إلى موقع XMcGame ثم اضغط اتصال من جديد.');if(parent===window)$('#ofGo').onclick=()=>{location.href='https://xmcgame.github.io/games/jerboa-mayhem/';};};
addEventListener("pagehide",()=>{if(CloudGame.token)CloudGame.revoke();});
if(parent!==window&&CloudGame.nonce)parent.postMessage({type:'xmcgame-jerboa-ready',nonce:CloudGame.nonce},CloudGame.origin);
