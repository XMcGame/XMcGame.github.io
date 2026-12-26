"use strict";
(() => {
 const $=id=>document.getElementById(id), cfg=window.XMCGAME_CONFIG||{};
 const db=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url||"")&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey||"")&&window.supabase?.createClient
  ?window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{flowType:"implicit",detectSessionInUrl:true,storageKey:"xmcgame-auth"}}):null;
 const website=location.origin+location.pathname.replace(/index\.html$/,"");
 const builtIn="70c072e6-dd96-41d5-8f32-fc71bcaeb998", status=$("entry-status"), auth=$("auth"), detail=$("details"), editor=$("editor");
 const demo={id:builtIn,kind:"game",slug:"paper-moon",title:"قمر الورق",description:"لعبة جري وقفز قصيرة من XMcGame. اجمع 12 نجمة قبل انتهاء العرض وتفاد الصناديق.",instructions:"اضغط ابدأ الجولة، ثم استخدم المسافة أو السهم لأعلى أو زر القفز.",requires_ad:false};
 const platforms={windows:"ويندوز",linux:"لينكس",macos:"ماك",multi:"عدة منصات"};
 const fields="id,kind,slug,title,game_title,description,instructions,game_version,version,platform,requires_ad,published,updated_at,views,plays,downloads,comments,cover_url,download_url,browser_path";
 const commentFields="id,entry_id,nickname,body,status,created_at";
 let current=null, entries=db?[]:[demo], user=null, admin=false, editId=null, authMode="signin", seq=0, authSeq=0, catalogSeq=0, browser, played=null;
 let recovering=new URLSearchParams(location.hash.slice(1)).get("type")==="recovery";
 const uuid=()=>crypto.randomUUID();
 try{browser=localStorage.getItem("xmcgame-visitor");if(!/^[a-f0-9-]{36}$/i.test(browser||"")){browser=uuid();localStorage.setItem("xmcgame-visitor",browser);}}catch{browser=uuid();}
 const say=(el,s)=>{el.textContent=s;el.hidden=!s;};
 const node=(tag,s,cl)=>{const el=document.createElement(tag);if(s!==undefined&&s!==null)el.textContent=s;if(cl)el.className=cl;return el;};
 const btn=(s,fn,cl)=>{const b=node("button",s,cl);b.type="button";b.addEventListener("click",fn);return b;};
 const anchor=(title,url,cl)=>{const a=node("a",title,cl||"button");a.href=url;a.target="_blank";a.rel="noopener noreferrer";return a;};
 const norm=s=>String(s||"").normalize("NFC").toLowerCase().trim();
 const label=(e)=>e.kind==="patch"?(e.download_url?"تعريب عربي مجاني":"تعريب عربي · Windows"):e.browser_path?"لعبة أصلية · المتصفح":"لعبة المتصفح";
 const bucket="xmcgame-public-downloads";
 const storageBase=cfg.url?cfg.url+"/storage/v1/object/public/"+bucket+"/":"";
 const https=(s)=>{try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password?u:null;}catch{return null;}};
 const sameDetail=(s,e)=>s===seq&&current?.id===e.id&&detail.open;
 const format=n=>n===null||n===undefined?"—":Number(n).toLocaleString("ar");
 function metrics(e){
  const wrap=node("div",null,"metrics");
  for(const [k,t] of [["views","المشاهدات"],e.kind==="game"&&!e.download_url?["plays",e.browser_path?"فتح اللعبة":"اللعب"]:["downloads","التنزيلات"],["comments","التعليقات"]]){
   const v=node("span",null,"metric");v.append(node("b",format(e[k])),node("span",t));wrap.append(v);
  }
  return wrap;
 }
 function cover(e){
  if(e.cover_url){if(https(e.cover_url))return e.cover_url;}
  if(e.slug==="hellraiser-revival-ar")return "./assets/hellraiser.jpg";
  if(e.slug==="pearl-tank")return "./assets/pearl-tank.jpg";
  if(e.id===builtIn)return "./assets/marquee.svg";
  return null;
 }
 function card(e){
  const card=node("article",null,"card"), art=node("div",null,"card-art");art.setAttribute("aria-hidden","true");
  const src=cover(e);if(src){const img=node("img");img.src=src;img.alt="";img.loading="lazy";art.append(img);}else art.textContent=e.kind==="game"?"✦":"✎";
  const body=node("div",null,"card-body");body.append(node("span",label(e),"chip"),node("h3",e.kind==="patch"&&e.game_title?e.game_title:e.title),node("p",e.description));
  if(e.kind==="patch")body.append(node("p","إصدار اللعبة المتوافق مع التعريب: "+e.game_version));
  else if(e.version)body.append(node("p","الإصدار "+e.version+" · المتصفح"));
  body.append(metrics(e),btn(e.kind==="game"?"عرض اللعبة ←":"عرض التعريب ←",()=>openEntry(e),"accent"));card.append(art,body);return card;
 }
 function render(){
  for(const k of ["game","patch"]){
   const q=norm($(k+"-search").value), selection=k==="patch"?$("platform").value:"";
   const items=entries.filter(e=>e.kind===k&&(!selection||e.platform===selection)&&norm([e.title,e.game_title,e.description].join(" ")).includes(q));
   $(k+"-results").replaceChildren(...items.map(card));
   say($(k+"-status"),items.length?"":q||selection?"لا توجد نتائج مطابقة.":db?"لا توجد إصدارات منشورة في هذا القسم بعد.":k==="patch"?"لم تُنشر تعريبات بعد. ستظهر هنا عند تجهيز خدمة التنزيل.":"لا توجد ألعاب منشورة بعد.");
  }
 }
 async function catalog(){
  if(!db){render();return;}
  const request=++catalogSeq;
  try{
   const out=[];
   for(let i=0;i<2000;i+=100){
    const {data,error}=await db.from("xmcgame_entries").select(fields).eq("published",true).order("updated_at",{ascending:false}).order("id").range(i,i+99);
    if(error)throw error;
    if(request!==catalogSeq)return;
    out.push(...data);if(data.length<100)break;
   }
   entries=out;render();
  }catch{if(request===catalogSeq){render();say($("patch-status"),"تعذّر تحميل فهرس التعريبات. حاول مرة أخرى لاحقًا.");}}
 }
 async function refreshMetrics(id){
  if(!db)return;
  try{const {data,error}=await db.from("xmcgame_entries").select("views,plays,downloads,comments").eq("id",id).maybeSingle();
   if(error||!data)return;
   entries=entries.map(row=>row.id===id?{...row,...data}:row);
   render();
   if(current?.id===id&&detail.open){Object.assign(current,data);$("details-content").querySelector(".metrics")?.replaceWith(metrics(current));}
  }catch{}
 }
 async function observe(e,kind){
  if(!db)return;
  try{const {error}=await db.rpc("xmcgame_observe",{p_entry:e.id,p_browser:browser,p_kind:kind});if(!error)refreshMetrics(e.id);}catch{}
 }
 for(const id of ["game-search","patch-search","platform"])$(id).addEventListener(id==="platform"?"change":"input",render);
 for(const b of document.querySelectorAll("[data-close]"))b.addEventListener("click",()=>b.closest("dialog").close());
 detail.addEventListener("close",()=>{++seq;current=null;played=null;$("player").replaceChildren();});
 async function edge(action,params={}){
  if(!db)throw new Error("BACKEND");
  const response=await fetch(cfg.url.replace(/\/$/,"")+"/functions/v1/arcade",{method:"POST",headers:{apikey:cfg.publishableKey,"content-type":"application/json"},body:JSON.stringify({action,browser,...params})});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(payload.error||"TEMPORARY");
  return payload;
 }
 function play(e,url,ticket){
  const u=new URL(url,location.href), nonce=uuid();
  if(u.origin!==location.origin&&(!db||u.origin!==new URL(cfg.url).origin))throw new Error("URL");
  u.hash=new URLSearchParams({nonce}).toString();
  const frame=node("iframe");frame.title="العب "+e.title;frame.setAttribute("sandbox","allow-scripts");frame.setAttribute("allowfullscreen","");frame.referrerPolicy="no-referrer";frame.src=u.href;
  $("player").replaceChildren(frame);
  played={frame,nonce,entry:e,ticket,recorded:false};
  say(status,"");frame.scrollIntoView?.({block:"nearest"});
 }
 window.addEventListener("message",async event=>{
  const p=played;
  if(!p||p.recorded||event.source!==p.frame.contentWindow||event.data?.type!=="xmcgame-play-start"||event.data?.nonce!==p.nonce)return;
  p.recorded=true;
  if(p.entry.id===builtIn)observe(p.entry,"play");
  else try{await edge("played",{ticket:p.ticket});refreshMetrics(p.entry.id);}catch{p.recorded=false;}
 });
 function enter(e){
  if(e.browser_path==="play/pearl-tank/"){window.open("./play/pearl-tank/","_blank","noopener,noreferrer");return;}
  const s=seq, actions=$("entry-actions");
  if(e.id===builtIn&&!e.requires_ad){play(e,"./play/paper-moon/",null);return;}
  if(!db){say(status,"خدمة الإعلانات والتنزيل غير متاحة بعد.");return;}
  const begin=actions.querySelector("button");if(begin)begin.disabled=true;
  say(status,"جارٍ تجهيز الطلب…");
  edge("prepare",{entry:e.id}).then(async prep=>{
   if(!sameDetail(s,e))return;
   const claim=async()=>{
    say(status,"جارٍ التحقق…");
    try{
     const result=await edge("claim",{ticket:prep.ticket});
     if(!sameDetail(s,e))return;
     if(e.kind==="game"){
      const url=https(result.url);
      if(!url||url.origin!==new URL(cfg.url).origin)throw new Error("URL");
      actions.replaceChildren(btn("إعادة فتح اللعبة",()=>play(e,url.href,prep.ticket)));play(e,url.href,prep.ticket);
     }else{
      if(result.ready!==true)throw new Error("REWARD_PENDING");
      actions.replaceChildren(btn("بدء تنزيل التعريب",async ev=>{
       const b=ev.currentTarget;b.disabled=true;
       try{
        const release=await edge("download",{ticket:prep.ticket}),u=https(release.url);
        if(!u||u.origin!==new URL(cfg.url).origin)throw new Error("URL");
        if(!sameDetail(s,e))return;
        const a=node("a");a.href=u.href;a.referrerPolicy="no-referrer";a.click();refreshMetrics(e.id);
        say(status,"بدأ طلب تنزيل الملف.");
       }catch{if(sameDetail(s,e))say(status,"تعذّر بدء التنزيل؛ أعد فتح التفاصيل وحاول مجددًا.");}
       finally{b.disabled=false;}
      },"accent"));
      say(status,"اكتمل التحقق. اضغط بدء تنزيل التعريب.");
     }
    }catch(err){if(sameDetail(s,e))say(status,err.message==="REWARD_PENDING"?"لم يصل تأكيد اكتمال الإعلان بعد. ارجع بعد المشاهدة واضغط تحقق مجددًا.":"تعذّر تجهيز المحتوى الآن. أعد فتح التفاصيل وحاول مرة أخرى.");}
   };
   if(prep.adUrl){
    const ad=https(prep.adUrl);if(!ad)throw new Error("ADS_NOT_READY");
    actions.replaceChildren(anchor("فتح الإعلان في تبويب جديد",ad.href,"button accent"),btn("تحقق بعد المشاهدة",e=>{const b=e.currentTarget;b.disabled=true;claim().finally(()=>{b.disabled=false;});}));
    say(status,"شاهد الإعلان حتى النهاية ثم ارجع واضغط تحقق. إغلاق الإعلان مبكرًا لا يفتح المحتوى.");
   }else if(e.requires_ad){throw new Error("ADS_NOT_READY");}else await claim();
  }).catch(err=>{if(sameDetail(s,e))say(status,err.message==="ADS_NOT_READY"?"الإعلانات غير مفعّلة لهذا الإصدار الآن؛ لا يمكن فتحه دون إعلان مكتمل.":"تعذّر تجهيز الطلب. حاول لاحقًا.");})
   .finally(()=>{if(begin)begin.disabled=false;});
 }
 const bytesHash=async buffer=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buffer)),b=>b.toString(16).padStart(2,"0")).join("");
 const isManifest=url=>storageBase&&url.startsWith(storageBase)&&url.endsWith("/manifest.json");
 async function downloadManifest(e,button){
  const s=seq;button.disabled=true;
  try{
   say(status,"جارٍ تجهيز التنزيل…");
   const response=await fetch(e.download_url,{credentials:"omit"});if(!response.ok)throw Error("manifest");
   const m=await response.json(),prefix=e.download_url.slice(storageBase.length).replace(/manifest\.json$/,"");
   if(!m.filename?.endsWith(".zip")||/[\\/]/.test(m.filename)||!Number.isSafeInteger(m.size)||m.size<1||m.size>512*1024*1024||!Array.isArray(m.parts)||!m.parts.length||m.parts.length>32)throw Error("manifest");
   const data=[];let done=0;
   for(const part of m.parts){
    if(typeof part.path!=="string"||!part.path.startsWith(prefix)||!/^part-\d+\.bin$/.test(part.path.slice(prefix.length))||!Number.isSafeInteger(part.size)||part.size<1||part.size>32*1024*1024||done+part.size>m.size)throw Error("manifest");
    const r=await fetch(storageBase+part.path,{credentials:"omit"});if(!r.ok)throw Error("part");
    const b=await r.arrayBuffer();if(b.byteLength!==part.size||await bytesHash(b)!==part.sha256)throw Error("checksum");
    data.push(b);done+=b.byteLength;if(sameDetail(s,e))say(status,"يتم تنزيل اللعبة… "+Math.round(done/m.size*100)+"%");
   }
   if(done!==m.size)throw Error("size");
   const zip=new Blob(data,{type:"application/zip"});
   const url=URL.createObjectURL(zip),a=node("a");a.href=url;a.download=m.filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
   observe(e,"download");if(sameDetail(s,e))say(status,"تم التحقق من الملف وإرساله إلى تنزيلات المتصفح.");
  }catch{if(sameDetail(s,e))say(status,"تعذّر تنزيل جميع أجزاء الملف. تحقّق من اتصالك بالإنترنت وحاول مجددًا.");}
  finally{button.disabled=false;}
 }
 async function downloadFile(e,button){
  const s=seq;button.disabled=true;
  try{
   say(status,"جارٍ تجهيز الملف…");
   const r=await fetch(e.download_url,{credentials:"omit"});if(!r.ok)throw Error("download");
   const blob=await r.blob();const url=URL.createObjectURL(blob),a=node("a");a.href=url;
   const filename=new URL(e.download_url).pathname.split("/").pop();a.download=decodeURIComponent(filename)||"XMcGame.zip";
   a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);observe(e,"download");if(sameDetail(s,e))say(status,"تم إرسال الملف إلى تنزيلات المتصفح.");
  }catch{if(sameDetail(s,e))say(status,"تعذّر بدء التنزيل. حاول مجددًا.");}
  finally{button.disabled=false;}
 }
 function openEntry(e){
  ++seq;current={...e};played=null;$("player").replaceChildren();say(status,"");
  const s=seq;const title=e.kind==="patch"&&e.game_title?e.game_title:e.title;
  $("details-title").textContent=title;
  const content=$("details-content");content.replaceChildren(node("span",label(e),"chip"),node("p",e.description),metrics(e));
  const image=cover(e);if(image){const img=node("img");img.src=image;img.alt=title;img.className="details-cover";content.prepend(img);}
  if(e.kind==="patch"){content.append(node("p","إصدار اللعبة المتوافق مع التعريب: "+e.game_version));if(e.version)content.append(node("p","إصدار التعريب: "+e.version));}
  if(e.instructions)content.append(node("p",e.instructions));
  const actions=$("entry-actions");actions.replaceChildren();
  if(e.kind==="patch"&&e.download_url&&https(e.download_url)){
   const caption="تحميل التعريب ZIP ↓";
   if(isManifest(e.download_url))actions.append(btn(caption,ev=>downloadManifest(e,ev.currentTarget),"accent"));
   else if(storageBase&&e.download_url.startsWith(storageBase))actions.append(btn(caption,ev=>downloadFile(e,ev.currentTarget),"accent"));
   else{const link=anchor(caption,e.download_url,"button accent");link.addEventListener("click",()=>observe(e,"download"));actions.append(link);}
  }
  if(e.browser_path==="play/pearl-tank/"){const playLink=anchor("العب في المتصفح ↗","./play/pearl-tank/","button accent");playLink.addEventListener("click",()=>observe(e,"play"));actions.append(playLink);}
  else if(e.kind==="game"||!e.download_url)actions.append(btn(e.kind==="game"?(e.requires_ad?"شاهد إعلانًا ثم العب":"ابدأ اللعب"):"شاهد إعلانًا للتنزيل",()=>enter(e),"accent"));
  if(!detail.open)detail.showModal();
  loadComments();
  setTimeout(()=>{if(sameDetail(s,e)&&!document.hidden)observe(e,"view");},1000);
 }
 function openAuth(mode){setMode(mode);if(!auth.open)auth.showModal();}
 function setMode(mode){
  if(!cfg.registrationReady&&["signup","reset"].includes(mode))mode="signin";
  authMode=mode;const names={signin:"تسجيل الدخول",signup:"حساب جديد",reset:"استعادة كلمة المرور",update:"كلمة مرور جديدة",change:"تغيير كلمة المرور",account:"حسابي"};
  $("auth-title").textContent=names[mode];$("auth-submit").textContent=mode==="reset"?"إرسال رابط الاستعادة":["update","change"].includes(mode)?"حفظ كلمة المرور":names[mode];
  $("auth-tabs").hidden=!db||["update","change","account"].includes(mode);$("auth-form").hidden=!db||mode==="account";$("logout").hidden=mode!=="account";$("change-password").hidden=mode!=="account";
  $("email-wrap").hidden=["update","change"].includes(mode);$("email").disabled=["update","change"].includes(mode);$("password-wrap").hidden=mode==="reset";$("password").disabled=mode==="reset";
  $("password").minLength=["signup","update","change"].includes(mode)?12:0;$("password").autocomplete=["signup","update","change"].includes(mode)?"new-password":"current-password";$("password").value="";
  for(const b of $("auth-tabs").querySelectorAll("button")){b.hidden=!cfg.registrationReady&&["signup","reset"].includes(b.dataset.auth);b.setAttribute("aria-pressed",String(b.dataset.auth===mode));}
  say($("auth-message"),!db?"تسجيل الحسابات غير مفعّل بعد. اللعب المجاني لا يتطلب حسابًا.":mode==="account"?user?.email||"أنت مسجّل الدخول.":!cfg.registrationReady&&mode==="signin"?"التسجيل العام واستعادة كلمة المرور بانتظار تفعيل البريد.":"");
 }
 $("account").addEventListener("click",()=>openAuth(recovering&&user?"update":user?"account":"signin"));
 for(const b of document.querySelectorAll("[data-auth]"))b.addEventListener("click",()=>setMode(b.dataset.auth));
 $("change-password").addEventListener("click",()=>setMode("change"));
 $("logout").addEventListener("click",async()=>{try{const {error}=await db.auth.signOut();if(error)throw error;auth.close();}catch{say($("auth-message"),"تعذّر تسجيل الخروج.");}});
 $("auth-form").addEventListener("submit",async e=>{
  e.preventDefault();const b=$("auth-submit"),mode=authMode;if(!db||b.disabled)return;
  b.disabled=true;const email=$("email").value.trim(),password=$("password").value;
  try{
   let r;
   if(mode==="signup")r=await db.auth.signUp({email,password,options:{emailRedirectTo:website}});
   else if(mode==="reset")r=await db.auth.resetPasswordForEmail(email,{redirectTo:website});
   else if((mode==="update"&&recovering&&user)||(mode==="change"&&user))r=await db.auth.updateUser({password});
   else if(mode==="signin")r=await db.auth.signInWithPassword({email,password});
   if(r?.error)throw r.error;
   if(mode==="signin")auth.close();
   else if(mode==="change"){setMode("account");say($("auth-message"),"تم تحديث كلمة المرور.");}
   else if(mode==="update"){recovering=false;await db.auth.signOut();setMode("signin");say($("auth-message"),"تم حفظ كلمة المرور. سجّل الدخول من جديد.");}
   else say($("auth-message"),"تحقّق من بريدك إذا كان الطلب متاحًا لهذا العنوان.");
  }catch{say($("auth-message"),"تعذّر إكمال الطلب. تحقّق من البيانات وتأكيد البريد أو حاول لاحقًا.");}
  finally{b.disabled=false;$("password").value="";}
 });
 function renderComment(c){
  const row=node("article");row.append(node("strong",c.nickname),node("p",c.body));return row;
 }
 async function loadComments(){
  const e=current,s=seq;if(!e)return;
  $("comment-form").hidden=!db||!user||recovering;$("comment-login").hidden=!db||Boolean(user)||recovering;
  $("comments-list").replaceChildren();
  if(!db){say($("comments-status"),"التعليقات غير مفعّلة بعد.");return;}
  try{const {data,error}=await db.from("xmcgame_comments").select(commentFields).eq("entry_id",e.id).eq("status","approved").order("created_at",{ascending:false}).limit(40);
   if(!sameDetail(s,e))return;if(error)throw error;
   $("comments-list").replaceChildren(...data.map(renderComment));say($("comments-status"),data.length?"":"لا توجد تعليقات منشورة.");
  }catch{if(sameDetail(s,e))say($("comments-status"),"تعذّر تحميل التعليقات.");}
 }
 $("comment-login").addEventListener("click",()=>openAuth("signin"));
 $("comment-form").addEventListener("submit",async evt=>{
  evt.preventDefault();const e=current,s=seq,form=evt.currentTarget,b=form.querySelector("button[type=submit]");
  if(!db||!user||recovering||!e||b.disabled)return;
  b.disabled=true;const f=new FormData(form);
  try{const {error}=await db.from("xmcgame_comments").insert({entry_id:e.id,nickname:String(f.get("nickname")||"").trim(),body:String(f.get("body")||"").trim()});if(error)throw error;
   if(sameDetail(s,e)){form.reset();say($("comments-status"),"استلمنا تعليقك. سيظهر بعد المراجعة.");}
  }catch{if(sameDetail(s,e))say($("comments-status"),"تعذّر إرسال التعليق. تحقّق من النص أو انتظر قليلًا ثم حاول مجددًا.");}finally{b.disabled=false;}
 });
 function setAdmin(yes){
  admin=yes;$("admin-link").hidden=!yes;$("admin").hidden=!yes;if(!yes){editor.hidden=true;$("moderation").replaceChildren();$("admin-entries").replaceChildren();}else {loadAdmin();if(location.hash==="#admin")$("admin").scrollIntoView?.({block:"start"});}
 }
 async function sessionChanged(event,session){
  const attempt=++authSeq, prev=user?.id;user=session?.user?.is_anonymous?null:session?.user||null;
  if(event==="PASSWORD_RECOVERY")recovering=true;if(event==="SIGNED_OUT")recovering=false;
  $("account").textContent=user?"حسابي":"دخول / تسجيل";
  if(prev!==user?.id||!user||recovering)setAdmin(false);
  if(detail.open)loadComments();
  if(user&&recovering){openAuth("update");return;}
  if(!user)return;
  try{const {data,error}=await db.from("xmcgame_admins").select("user_id").eq("user_id",user.id).maybeSingle();
   if(attempt===authSeq&&!recovering)setAdmin(!error&&data?.user_id===user.id);
  }catch{if(attempt===authSeq)setAdmin(false);}
 }
 async function loadAdmin(){
  if(!admin)return;const a=authSeq;
  try{
   const [r,c]=await Promise.all([db.from("xmcgame_entries").select(fields).order("updated_at",{ascending:false}).limit(200),db.from("xmcgame_comments").select(commentFields).in("status",["pending","approved"]).order("created_at",{ascending:false}).limit(80)]);
   if(a!==authSeq||!admin)return;if(r.error||c.error)throw r.error||c.error;
   $("admin-entries").replaceChildren(...r.data.map(e=>{const box=node("div",null,"row");box.append(node("strong",e.title+" · "+(e.published?"منشور":"مسودة")),node("div",null,"actions"));box.lastChild.append(btn("تعديل",()=>edit(e)));if(e.id!==builtIn)box.lastChild.append(btn("حذف",()=>removeEntry(e),"danger"));return box;}));
   $("moderation").replaceChildren(...c.data.map(c=>{const box=renderComment(c);box.className="row";box.append(btn(c.status==="pending"?"نشر التعليق":"إخفاء التعليق",()=>moderate(c,c.status==="pending"?"approved":"hidden")));
    if(c.status==="pending")box.append(btn("رفض التعليق",()=>moderate(c,"hidden")));return box;}));
   if(!c.data.length)$("moderation").append(node("p","لا توجد تعليقات للمراجعة."));
   say($("admin-status"),"");
  }catch{if(a===authSeq)say($("admin-status"),"تعذّر تحميل لوحة الإدارة.");}
 }
 async function removeEntry(e){
  if(!admin||!window.confirm("حذف إصدار «"+e.title+"» نهائيًا؟ يمكنك إلغاء نشره بدلاً من ذلك من التعديل."))return;
  const {error}=await db.rpc("xmcgame_admin_delete",{p_id:e.id});
  if(error)say($("admin-status"),"تعذّر حذف الإصدار.");else{catalog();loadAdmin();}
 }
 async function moderate(c,status){
  if(!admin)return;
  const {error}=await db.from("xmcgame_comments").update({status}).eq("id",c.id).select("id").single();
  if(error)say($("admin-status"),"تعذّر تغيير حالة التعليق.");else{loadAdmin();refreshMetrics(c.entry_id);}
 }
 function editorKind(){
  const kind=editor.elements.namedItem("kind").value;
  editor.elements.namedItem("download_url").closest("label").hidden=kind==="game";
  editor.elements.namedItem("object_path").closest("label").hidden=kind!=="game";
  editor.elements.namedItem("release_file").accept=kind==="game"?".html,text/html":".zip,application/zip";
 }
 editor.querySelector("[name=kind]").addEventListener("change",editorKind);
 async function edit(e=null){
  if(!admin)return;const a=authSeq;editId=e?.id??null;editor.reset();editor.hidden=false;say($("editor-status"),"");
  if(e){for(const [k,v] of Object.entries(e)){const f=editor.elements.namedItem(k);if(f){if(f.type==="checkbox")f.checked=Boolean(v);else f.value=v??"";}}
   const {data,error}=await db.rpc("xmcgame_admin_path",{p_entry:e.id});if(a!==authSeq||editId!==e.id)return;
   if(error)say($("editor-status"),"تعذّر تحميل مسار الملف.");else editor.elements.namedItem("object_path").value=data??"";
  }
  editorKind();editor.elements.namedItem("title").focus();
 }
 async function putFile(path,file,type,uploaded){
  const {error}=await db.storage.from(bucket).upload(path,file,{contentType:type,upsert:false});if(error)throw error;uploaded.push({bucket,path});return storageBase+path;
 }
 async function uploadRelease(file,uploaded){
  if(!file.name.toLowerCase().endsWith(".zip")||file.size<1||file.size>512*1024*1024)throw Error("ZIP_SIZE");
  const folder="files/"+uuid()+"/",chunkSize=32*1024*1024;
  if(file.size<=chunkSize)return putFile(folder+"release.zip",file,"application/zip",uploaded);
  const parts=[];
  for(let offset=0;offset<file.size;offset+=chunkSize){
   const part=file.slice(offset,offset+chunkSize),path=folder+"part-"+String(parts.length).padStart(2,"0")+".bin";
   const sha256=await bytesHash(await part.arrayBuffer());
   say($("editor-status"),"رفع الملف… "+Math.round(offset/file.size*100)+"%");
   await putFile(path,part,"application/octet-stream",uploaded);parts.push({path,size:part.size,sha256});
  }
  const manifest=new Blob([JSON.stringify({filename:file.name,size:file.size,parts})],{type:"application/json"});
  return putFile(folder+"manifest.json",manifest,"application/json",uploaded);
 }
 async function uploadGame(file,uploaded){
  if(!/\.html?$/i.test(file.name)||file.size<1||file.size>32*1024*1024)throw Error("GAME_SIZE");
  const path="browser-games/"+uuid()+"/index.html",privateBucket="xmcgame-releases";
  const {error}=await db.storage.from(privateBucket).upload(path,file,{contentType:"text/html",upsert:false});if(error)throw error;
  uploaded.push({bucket:privateBucket,path});return path;
 }
 async function uploadCover(file,uploaded){
  const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type];
  if(!ext||file.size>8*1024*1024)throw Error("IMAGE_SIZE");
  return putFile("covers/"+uuid()+"."+ext,file,file.type,uploaded);
 }
 $("new-entry").addEventListener("click",()=>edit());
 $("cancel-edit").addEventListener("click",()=>{editor.hidden=true;editId=null;});
 editor.addEventListener("submit",async evt=>{
  evt.preventDefault();if(!admin)return;
  const b=editor.querySelector("button[type=submit]");if(b.disabled)return;b.disabled=true;
  const f=new FormData(editor),p={},uploaded=[];
  for(const k of ["title","kind","slug","game_title","game_version","version","platform","description","instructions","cover_url","download_url"])p[k]=String(f.get(k)||"").trim();
  p.published=f.has("published");let privatePath=String(f.get("object_path")||"").trim();
  try{
   const coverFile=editor.elements.namedItem("cover_file").files?.[0],releaseFile=editor.elements.namedItem("release_file").files?.[0];
   if(coverFile){say($("editor-status"),"رفع الغلاف…");p.cover_url=await uploadCover(coverFile,uploaded);}
   if(p.kind==="game"){p.download_url="";if(releaseFile){say($("editor-status"),"رفع اللعبة…");privatePath=await uploadGame(releaseFile,uploaded);}}
   else if(releaseFile){say($("editor-status"),"رفع التعريب…");p.download_url=await uploadRelease(releaseFile,uploaded);}
   p.requires_ad=!p.download_url&&(p.kind==="patch"||f.has("requires_ad"));
   const {error}=await db.rpc("xmcgame_admin_save",{p_id:editId,p_data:p,p_path:privatePath});
   if(error)throw error;editor.hidden=true;editId=null;catalog();loadAdmin();
  }catch(err){for(const file of uploaded)await db.storage.from(file.bucket).remove([file.path]).catch(()=>{});say($("editor-status"),err.message==="ZIP_SIZE"?"اختر ملف ZIP حجمه أقل من 512 م.ب.":err.message==="GAME_SIZE"?"اختر صفحة لعبة HTML مستقلة بحجم 32 م.ب أو أقل.":err.message==="IMAGE_SIZE"?"اختر صورة JPG أو PNG أو WebP بحجم 8 م.ب أو أقل.":"تعذّر الحفظ أو الرفع. تحقق من الاتصال والبيانات وحاول مجددًا.");}
  finally{b.disabled=false;}
 });
 if(db)db.auth.onAuthStateChange((event,session)=>setTimeout(()=>sessionChanged(event,session),0));
 render();catalog();
})();
