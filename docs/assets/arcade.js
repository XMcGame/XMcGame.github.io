"use strict";
(() => {
 const $=id=>document.getElementById(id), cfg=window.XMCGAME_CONFIG||{};
 const db=/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url||"")&&/^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey||"")&&window.supabase?.createClient
  ?window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{flowType:"implicit",detectSessionInUrl:true,storageKey:"xmcgame-auth-mumbai",persistSession:true,autoRefreshToken:true,...(window.XMCGAME_AUTH_STORAGE?{storage:window.XMCGAME_AUTH_STORAGE}:{})}}):null;
 const website=location.origin+"/";
 const builtIn="70c072e6-dd96-41d5-8f32-fc71bcaeb998", status=$("entry-status"), auth=$("auth"), detail=$("details"), editor=$("editor"), stage=$("game-stage"), stageStatus=$("stage-status");
 
 const platforms={windows:"ويندوز",linux:"لينكس",macos:"ماك",multi:"عدة منصات"};
 const fields="id,kind,slug,title,game_title,description,instructions,game_version,version,platform,requires_ad,published,updated_at,views,plays,downloads,comments,cover_url,download_url,browser_path";
 const commentFields="id,entry_id,nickname,body,status,created_at";
 let current=null, entries=[], user=null, admin=false, editId=null, authMode="signin", seq=0, authSeq=0, catalogSeq=0, browser, played=null;
 let recovering=new URLSearchParams(location.hash.slice(1)).get("type")==="recovery";
 const uuid=()=>{if(typeof crypto.randomUUID==="function")return crypto.randomUUID();const a=crypto.getRandomValues(new Uint8Array(16));a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;const h=Array.from(a,n=>n.toString(16).padStart(2,"0")).join("");return `${h.slice(0,8)}-${h.slice(8,12)}-${h.slice(12,16)}-${h.slice(16,20)}-${h.slice(20)}`;};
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
 const approvedFile=url=>Boolean(https(url)&&storageBase&&url.startsWith(storageBase));
 const adminPage=document.body.dataset.page==="admin";
 const releaseSlug=document.body.dataset.releaseSlug||new URLSearchParams(location.search).get("slug")||"";
 const inlineRelease=Boolean(detail&&detail.tagName!=="DIALOG"&&releaseSlug);
 document.body.classList.toggle("entry-page",inlineRelease);
 const dialogOpen=d=>Boolean(d&&(d.open||d.hasAttribute("open")));
 const showDialog=d=>{if(dialogOpen(d))return;if(typeof d.showModal==="function"){try{d.showModal();return;}catch{}}d.setAttribute("open","");d.classList.add("fallback-dialog");};
 const closeDialog=d=>{if(!d)return;if(typeof d.close==="function"&&!d.classList.contains("fallback-dialog")){d.close();return;}d.removeAttribute("open");d.classList.remove("fallback-dialog");d.dispatchEvent(new Event("close"));};
 const detailOpen=()=>Boolean(detail&&(inlineRelease?!detail.hidden:dialogOpen(detail)));
 document.addEventListener("keydown",event=>{if(event.key==="Escape"){if(dialogOpen(auth)&&auth.classList.contains("fallback-dialog"))closeDialog(auth);else if(detail?.classList.contains("fallback-dialog"))closeDialog(detail);}});
 const releaseLink=e=>e.slug==="jerboa-mayhem"?"/games/jerboa-mayhem/":e.slug==="pearl-tank"?"/games/pearl-tank/":e.slug==="hellraiser-revival-ar"?"/translations/hellraiser-revival-ar/":"/release/?slug="+encodeURIComponent(e.slug);
 async function fetchRelease(url){if(!user||!approvedFile(url))throw Error("LOGIN");const {data,error}=await db.storage.from(bucket).download(url.slice(storageBase.length));if(error||!data)throw Error("DOWNLOAD");return data;}
 const sameDetail=(s,e)=>s===seq&&current?.id===e.id&&detailOpen();
 const format=n=>n===null||n===undefined?"—":Number(n).toLocaleString("ar");
 function metrics(e){
  const wrap=node("div",null,"metrics");
  for(const [k,t] of [["views","المشاهدات"],e.kind==="game"&&!e.download_url?["plays",e.browser_path?"بدء اللعب":"اللعب"]:["downloads","التنزيلات"],["comments","التعليقات"]]){
   const v=node("span",null,"metric");v.append(node("b",format(e[k])),node("span",t));wrap.append(v);
  }
  return wrap;
 }
 function cover(e){
  if(e.cover_url){if(https(e.cover_url))return e.cover_url;}
  if(e.slug==="jerboa-mayhem")return "/assets/jerboa-mayhem.jpg?v=3";
  if(e.slug==="hellraiser-revival-ar")return "/assets/hellraiser.jpg";
  if(e.browser_path==="play/pearl-tank/"||e.slug==="pearl-tank")return "/assets/pearl-tank.jpg";
  
  return null;
 }
 function card(e){
  const card=node("article",null,"card"), art=node("div",null,"card-art");
  const src=cover(e);if(src){const img=node("img");img.src=src;img.alt="";img.loading="lazy";const artLink=node("a");artLink.href=releaseLink(e);artLink.setAttribute("aria-label",e.title);artLink.append(img);art.append(artLink);}else{const a=node("a",e.kind==="game"?"✦":"✎","card-placeholder");a.href=releaseLink(e);a.setAttribute("aria-label",e.title);art.append(a);}
  const body=node("div",null,"card-body"),badge=node("span",e.kind==="game"?(e.slug==="jerboa-mayhem"?"لعبة أونلاين":"لعبة المتصفح"):"تعريب عربي","card-badge");art.append(badge);
  const heading=node("h3",e.kind==="patch"&&e.game_title?e.game_title:e.title);const titleLink=node("a",heading.textContent);titleLink.href=releaseLink(e);heading.replaceChildren(titleLink);body.append(heading,node("p",e.description));
  const specs=node("div",null,"release-specs");
  const spec=(title,value)=>{const item=node("div",null,"release-spec");item.append(node("small",title),node("strong",value));return item;};
  specs.append(spec("الإصدار",e.kind==="patch"?e.game_version:e.version||"—"),spec("المنصة",e.kind==="game"?"المتصفح":platforms[e.platform]||"كمبيوتر"),spec("اللغة","العربية"));
  body.append(specs,metrics(e));
  card.append(art,body);return card;
 }
 // Keep standalone games searchable without creating database records or counters.
 const localGames=Array.from(document.querySelectorAll("#game-results [data-static-game]"),el=>({
  el,slug:el.dataset.staticGame,text:norm([el.dataset.staticGame,el.textContent].join(" "))
 }));
 function render(){
  if(adminPage||inlineRelease)return;
  for(const k of ["game"]){
   const q=norm($(k+"-search").value), selection=k==="patch"?$("platform").value:"";
   const items=entries.filter(e=>(!releaseSlug||e.slug===releaseSlug)&&e.kind===k&&(!selection||e.platform===selection)&&norm([e.title,e.game_title,e.description].join(" ")).includes(q));
   const local=localGames.filter(g=>(!releaseSlug||releaseSlug===g.slug)&&g.text.includes(q));
   const cards=items.filter(e=>!localGames.some(g=>g.slug===e.slug)).map(card);
   $(k+"-results").replaceChildren(...cards,...local.map(g=>g.el));
   say($(k+"-status"),cards.length||local.length?"":q||selection?"لا توجد نتائج مطابقة.":db?"لا توجد إصدارات منشورة في هذا القسم بعد.":k==="patch"?"لم تُنشر تعريبات بعد. ستظهر هنا عند تجهيز خدمة التنزيل.":"لا توجد ألعاب منشورة بعد.");
  }
 }
 async function catalog(){
  if(adminPage)return;
  if(!db){render();return;}
  const request=++catalogSeq;
  try{
   const out=[];
   for(let i=0;i<2000;i+=100){
    const {data,error}=await db.from("xmcgame_entries").select(fields).eq("published",true).order("updated_at",{ascending:false}).order("id").range(i,i+99);
    if(error)throw error;
    if(request!==catalogSeq)return;
    out.push(...data.filter(e=>e.kind==="game"));if(data.length<100)break;
   }
   entries=out;render();
   if(inlineRelease){const e=entries.find(row=>row.slug===releaseSlug);if(!e){detail.hidden=false;say(status,"هذا الإصدار غير متاح.");$("comments-list").replaceChildren();return;}
    $("games").hidden=e.kind!=="game";
    if(!current||current.id!==e.id){openEntry(e);if(played?.entry.slug===e.slug){played.entry=e;$("entry-actions").hidden=true;}else if(e.kind==="game"&&!e.requires_ad)launchGame(e);}
   }
  }catch{if(request===catalogSeq){render();if(inlineRelease){detail.hidden=false;say(status,"تعذّر تحميل الإصدار. حاول مرة أخرى لاحقًا.");}else say($("game-status"),localGames.length?"تعذّر تحميل بقية الألعاب. حاول مرة أخرى لاحقًا.":"تعذّر تحميل الألعاب. حاول مرة أخرى لاحقًا.");}}
 }
 async function refreshMetrics(id){
  if(!db)return;
  try{const {data,error}=await db.from("xmcgame_entries").select("views,plays,downloads,comments").eq("id",id).maybeSingle();
   if(error||!data)return;
   entries=entries.map(row=>row.id===id?{...row,...data}:row);
   render();
   if(current?.id===id&&detailOpen()){Object.assign(current,data);$("details-content").querySelector(".metrics")?.replaceWith(metrics(current));}
  }catch{}
 }
 async function observe(e,kind){
  if(!db)return;
  try{const {error}=await db.rpc("xmcgame_observe",{p_entry:e.id,p_browser:browser,p_kind:kind});if(!error)refreshMetrics(e.id);}catch{}
 }
 for(const id of ["game-search","patch-search","platform"])$(id)?.addEventListener(id==="platform"?"change":"input",render);
 for(const b of document.querySelectorAll("[data-close]"))b.addEventListener("click",()=>closeDialog(b.closest("dialog")));
 detail?.addEventListener("close",()=>{++seq;current=null;});
 async function edge(action,params={}){
  if(!db)throw new Error("BACKEND");
  const response=await fetch(cfg.url.replace(/\/$/,"")+"/functions/v1/arcade",{method:"POST",headers:{apikey:cfg.publishableKey,"content-type":"application/json"},body:JSON.stringify({action,browser,...params})});
  const payload=await response.json().catch(()=>({}));
  if(!response.ok)throw new Error(payload.error||"TEMPORARY");
  return payload;
 }
 const saveKey="xmcgame-game-save:pearl-tank", pearl=e=>e?.browser_path==="play/pearl-tank/",jerboa=e=>e?.browser_path==="play/jerboa-mayhem/";
 function mountGame(e,url,ticket){
  const u=new URL(url,location.href),nonce=uuid();
  if(u.origin!==location.origin&&(!db||u.origin!==new URL(cfg.url).origin||!u.pathname.startsWith("/storage/v1/object/sign/xmcgame-releases/")))throw new Error("URL");
  if(u.origin===location.origin&&!u.pathname.startsWith("/play/"))throw new Error("URL");
  if(jerboa(e))u.searchParams.set("v","arena15");u.hash=new URLSearchParams({nonce}).toString();
  const frame=node("iframe");frame.title="العب "+e.title;frame.setAttribute("sandbox","allow-scripts");frame.setAttribute("allowfullscreen","");frame.setAttribute("allow","fullscreen");frame.referrerPolicy="no-referrer";frame.setAttribute("fetchpriority","high");frame.src=u.href;
  $("stage-title").textContent=e.title;say(stageStatus,"جارٍ تشغيل اللعبة…");stage.hidden=false;

  const start = btn("بدء اللعب بملء الشاشة",()=>{start.remove();requestStage();frame.focus?.();},"arena-start");
  stage.querySelector(".arena-start")?.remove();

  frame.addEventListener("load",()=>{if(played?.frame===frame)say(stageStatus,pearl(e)?"يتم تجهيز الحوض…":"تم فتح اللعبة");});
  const leave = btn("⤢",exitGameView,"game-exit");
  leave.setAttribute("aria-label","الخروج من ملء الشاشة");
  $("player").replaceChildren(frame,...(pearl(e)||jerboa(e)?[]:[start]),leave);played={frame,nonce,entry:e,ticket,recorded:false,finishSave:null};
  if(!inlineRelease&&detailOpen())closeDialog(detail);if(inlineRelease)$("entry-actions").hidden=true;else stage.scrollIntoView?.({behavior:"smooth",block:"start"});
 }
 function play(e,url,ticket){if(played)return closeGame(false).then(()=>mountGame(e,url,ticket));mountGame(e,url,ticket);}
 function launchGame(e){
  if(pearl(e)||jerboa(e)){play(e,"/"+e.browser_path,null);return;}
  if(!inlineRelease||current?.id!==e.id)openEntry(e);enter(e);
 }
 async function closeGame(scroll=true){
  const p=played;if(!p)return;
  if((pearl(p.entry)||jerboa(p.entry))&&p.frame.contentWindow){await new Promise(resolve=>{let timer;const done=()=>{clearTimeout(timer);resolve();};p.finishSave=done;timer=setTimeout(done,jerboa(p.entry)?1200:350);p.frame.contentWindow.postMessage({type:jerboa(p.entry)?"xmcgame-jerboa-close":"xmcgame-save-request",nonce:p.nonce},"*");});}
  if(played!==p)return;if(p.liveChannel)db.removeChannel(p.liveChannel);exitGameView();played=null;$("player").replaceChildren();stage.hidden=true;
  if(inlineRelease)$("entry-actions").hidden=false;else if(scroll)$("game-results").scrollIntoView?.({behavior:"smooth",block:"nearest"});
 }
 $("stage-close")?.addEventListener("click",()=>closeGame());
 function exitGameView(){
  const screen=$("player");
  screen?.classList.remove("game-only");
  if(document.fullscreenElement===screen)document.exitFullscreen?.().catch(()=>{});
  else if(document.webkitFullscreenElement===screen)document.webkitExitFullscreen?.();
 }
 async function requestStage(){
  const screen=$("player"),game=played;
  if(!game||!screen||stage.hidden)return;
  try{
   if(screen.requestFullscreen)await screen.requestFullscreen();
   else if(screen.webkitRequestFullscreen)screen.webkitRequestFullscreen();
   else screen.classList.add("game-only");
  }catch{if(played===game)screen.classList.add("game-only");}
  if(played===game){game.frame.contentWindow?.postMessage({type:"game-entered",nonce:game.nonce},"*");game.frame.focus?.();}
 }
 document.addEventListener("keydown",event=>{if(event.key==="Escape"&&$("player")?.classList.contains("game-only"))exitGameView();});
 $("stage-fullscreen")?.addEventListener("click",()=>{stage.querySelector(".arena-start")?.remove();requestStage();});
 window.addEventListener("message",async event=>{
  const p=played,d=event.data;
  if(!p||event.source!==p.frame.contentWindow||event.origin!=="null"||!d||d.nonce!==p.nonce)return;
  if((jerboa(p.entry)||pearl(p.entry))&&d.type==="game-expand"){$("player").classList.add("game-only");return;}
  if(jerboa(p.entry)&&d.type==="xmcgame-jerboa-account"){openAuth(user?"account":"signin");return;}
  if(jerboa(p.entry)&&d.type==="xmcgame-jerboa-auth-request"){
   if(recovering||!db){p.frame.contentWindow.postMessage({type:"xmcgame-jerboa-session",nonce:p.nonce,error:"auth"},"*");openAuth("signin");return;}
   try{const session=await db.auth.getSession();const access=session.data?.session?.access_token;if(!access){p.frame.contentWindow.postMessage({type:"xmcgame-jerboa-session",nonce:p.nonce,error:"auth"},"*");openAuth("signin");return;}const res=await fetch(cfg.url+"/functions/v1/jerboa-online",{method:"POST",headers:{authorization:"Bearer "+access,apikey:cfg.publishableKey,"content-type":"application/json"},body:JSON.stringify({action:"session",device:browser})});if(!res.ok)throw Error("session");const data=await res.json();if(played===p){p.frame.contentWindow.postMessage({type:"xmcgame-jerboa-session",nonce:p.nonce,token:data.token,cfg:data.cfg,me:data.me,cursor:data.cursor,room:data.room},"*");if(p.liveChannel)db.removeChannel(p.liveChannel);const uid=session.data.session.user.id;p.liveChannel=db.channel("jerboa-"+p.nonce).on("postgres_changes",{event:"INSERT",schema:"public",table:"xmcgame_live_events",filter:"user_id=eq."+uid},change=>{if(played===p)p.frame.contentWindow.postMessage({type:"xmcgame-jerboa-event",nonce:p.nonce,row:change.new},"*");}).subscribe(state=>{if(played===p)p.frame.contentWindow.postMessage({type:"xmcgame-jerboa-live",nonce:p.nonce,ready:state==="SUBSCRIBED"},"*");});}}catch{if(played===p)p.frame.contentWindow.postMessage({type:"xmcgame-jerboa-session",nonce:p.nonce,error:"session"},"*");}return;
  }
  if(jerboa(p.entry)&&d.type==="xmcgame-jerboa-ready"){say(stageStatus,"جاهز للعب · سجّل الدخول للمباريات");return;}
  if(jerboa(p.entry)&&d.type==="xmcgame-jerboa-closed"){p.finishSave?.();return;}
  if(pearl(p.entry)&&d.type==="xmcgame-storage-ready"){
   let data=null;try{data=localStorage.getItem(saveKey)||localStorage.getItem("pearl-tank-1");}catch{}
   if(data&&data.length>180000)data=null;p.frame.contentWindow.postMessage({type:"xmcgame-storage-state",nonce:p.nonce,data},"*");return;
  }
  if(pearl(p.entry)&&d.type==="xmcgame-save"&&typeof d.data==="string"&&d.data.length<=180000){
   try{const parsed=JSON.parse(d.data);if(parsed&&typeof parsed==="object"&&!Array.isArray(parsed))localStorage.setItem(saveKey,d.data);}catch{}p.finishSave?.();return;
  }
  if(pearl(p.entry)&&d.type==="xmcgame-game-ready"){say(stageStatus,"جاهز للعب");return;}
  if(p.recorded||d.type!=="xmcgame-play-start")return;p.recorded=true;say(stageStatus,"اللعبة تعمل الآن");
  if(p.entry.id===builtIn||pearl(p.entry))observe(p.entry,"play");
  else try{await edge("played",{ticket:p.ticket});refreshMetrics(p.entry.id);}catch{p.recorded=false;}
 });
 function enter(e){
  if(pearl(e)||jerboa(e)){play(e,"/"+e.browser_path,null);return;}
  const s=seq, actions=$("entry-actions");
  if(e.id===builtIn&&!e.requires_ad){say(status,"هذا الإصدار غير متاح.");return;}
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
 async function downloadManifest(e,button,feedback=status){
  const s=seq,visible=()=>feedback!==status||sameDetail(s,e);button.disabled=true;
  try{
   say(feedback,"جارٍ تجهيز التنزيل…");
   const response=await fetchRelease(e.download_url);
   const m=JSON.parse(await response.text()),prefix=e.download_url.slice(storageBase.length).replace(/manifest\.json$/,"");
   if(!m.filename?.endsWith(".zip")||/[\\/]/.test(m.filename)||!Number.isSafeInteger(m.size)||m.size<1||m.size>512*1024*1024||!Array.isArray(m.parts)||!m.parts.length||m.parts.length>32)throw Error("manifest");
   const data=[];let done=0;
   for(const part of m.parts){
    if(typeof part.path!=="string"||!part.path.startsWith(prefix)||!/^part-\d+\.bin$/.test(part.path.slice(prefix.length))||!Number.isSafeInteger(part.size)||part.size<1||part.size>32*1024*1024||done+part.size>m.size)throw Error("manifest");
    const r=await fetchRelease(storageBase+part.path);
    const b=await r.arrayBuffer();if(b.byteLength!==part.size||await bytesHash(b)!==part.sha256)throw Error("checksum");
    data.push(b);done+=b.byteLength;if(visible())say(feedback,"يتم تنزيل التعريب… "+Math.round(done/m.size*100)+"%");
   }
   if(done!==m.size)throw Error("size");
   const zip=new Blob(data,{type:"application/zip"});
   const url=URL.createObjectURL(zip),a=node("a");a.href=url;a.download=m.filename;a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   observe(e,"download");if(visible())say(feedback,"تم التحقق من الملف وإرساله إلى تنزيلات المتصفح.");
  }catch{if(visible())say(feedback,"تعذّر تنزيل جميع أجزاء الملف. تحقّق من اتصالك بالإنترنت وحاول مجددًا.");}
  finally{button.disabled=false;}
 }
 async function downloadFile(e,button,feedback=status){
  const s=seq,visible=()=>feedback!==status||sameDetail(s,e);button.disabled=true;
  try{
   say(feedback,"جارٍ تجهيز الملف…");
   const blob=await fetchRelease(e.download_url);const signature=new Uint8Array(await blob.slice(0,4).arrayBuffer());if(signature[0]!==80||signature[1]!==75)throw Error("ZIP");const url=URL.createObjectURL(blob),a=node("a");a.href=url;
   const filename=new URL(e.download_url).pathname.split("/").pop();a.download=decodeURIComponent(filename)||"XMcGame.zip";
   a.hidden=true;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);observe(e,"download");if(visible())say(feedback,"تم إرسال الملف إلى تنزيلات المتصفح.");
  }catch{if(visible())say(feedback,"تعذّر بدء التنزيل. حاول مجددًا.");}
  finally{button.disabled=false;}
 }
 async function downloadRelease(e,button,feedback=status){if(!user&&!recovering&&db){try{const {data}=await db.auth.getSession();if(data?.session)await sessionChanged(data.session);}catch{}}if(!user||recovering){say(feedback,"سجّل الدخول لتحميل التعريب.");openAuth("signin");return;}return isManifest(e.download_url)?downloadManifest(e,button,feedback):downloadFile(e,button,feedback);}
 function openEntry(e){
  ++seq;current={...e};say(status,"");
  const s=seq;const title=e.kind==="patch"&&e.game_title?e.game_title:e.title;
  $("details-title").textContent=inlineRelease?(e.kind==="game"?"معلومات اللعبة":"معلومات التعريب"):title;
  if(inlineRelease){const h=$("intro-title");if(h)h.textContent=title;const hero=document.querySelector(".hero-art img");const src=cover(e);if(hero&&src){hero.src=src;hero.alt=title;}}
  const content=$("details-content");content.replaceChildren(node("span",label(e),"chip"),node("p",e.description),metrics(e));
  const image=cover(e);if(image&&!inlineRelease){const img=node("img");img.src=image;img.alt=title;img.className="details-cover";content.prepend(img);}
  if(e.kind==="patch"){content.append(node("p","إصدار اللعبة المتوافق مع التعريب: "+e.game_version));if(e.version)content.append(node("p","إصدار التعريب: "+e.version));}
  if(e.instructions)content.append(node("p",e.instructions));
  const actions=$("entry-actions");actions.hidden=false;actions.replaceChildren();
  if(e.kind==="patch"&&e.download_url&&approvedFile(e.download_url)){
   actions.append(btn("↓  تحميل التعريب",ev=>downloadRelease(e,ev.currentTarget),"accent"));
  }
  if(pearl(e)||jerboa(e))actions.append(btn("▶  العب الآن",()=>launchGame(e),"accent"));
  else if(e.kind==="game"||!e.download_url)actions.append(btn(e.kind==="game"?(e.requires_ad?"شاهد إعلانًا ثم العب":"ابدأ اللعب"):"شاهد إعلانًا للتنزيل",()=>enter(e),"accent"));
  if(inlineRelease)detail.hidden=false;else showDialog(detail);
  loadComments();
  setTimeout(()=>{if(sameDetail(s,e)&&!document.hidden)observe(e,"view");},1000);
 }
 const memberEmail=name=>name+"@members.xmcgame.github.io";
 const usernamePattern=/^[a-z0-9][a-z0-9_]{2,23}$/;
 const normalizeIdentity=value=>String(value||"").normalize("NFKC").replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,"").trim().toLowerCase();
 const identityEmail=value=>{const n=normalizeIdentity(value);return n.includes("@")?n:memberEmail(n);};
 const displayAccount=()=>user?.email?.endsWith("@members.xmcgame.github.io")?user.email.split("@")[0]:user?.email||"أنت مسجّل الدخول.";
 function openAuth(mode){setMode(mode);showDialog(auth);}
 function setMode(mode){
  if((adminPage||!cfg.registrationReady)&&["signup","reset"].includes(mode))mode="signin";
  authMode=mode;const names={signin:"تسجيل الدخول",signup:"حساب جديد",reset:"استعادة كلمة المرور",update:"كلمة مرور جديدة",change:"تغيير كلمة المرور",account:"حسابي"};
  $("auth-title").textContent=names[mode];$("auth-submit").textContent=["reset","update","change"].includes(mode)?"حفظ كلمة المرور":names[mode];
  $("auth-tabs").hidden=!db||["update","change","account"].includes(mode);$("auth-form").hidden=!db||mode==="account";$("logout").hidden=mode!=="account";$("change-password").hidden=mode!=="account";
  const editing=["update","change"].includes(mode),member=["signup","reset"].includes(mode);
  $("email-wrap").hidden=editing;$("email").disabled=editing;$("identity-label").textContent=member?"اسم المستخدم":"اسم المستخدم أو البريد الإلكتروني";
  $("email").placeholder=member?"مثال: player_2026":"اسم المستخدم أو البريد الإلكتروني";
  $("email").maxLength=member?24:254;$("email").value="";
  $("recovery-wrap").hidden=mode!=="reset";$("recovery-code").disabled=mode!=="reset";$("recovery-code").required=mode==="reset";$("recovery-code").value="";
  $("password-wrap").hidden=false;$("password").disabled=false;$("password-label").textContent=mode==="signin"?"كلمة المرور":"كلمة المرور الجديدة";
  $("password").minLength=mode==="signin"?0:12;$("password").autocomplete=mode==="signin"?"current-password":"new-password";$("password").value="";$("password").type="password";$("toggle-password").textContent="إظهار";
  $("recovery-result").hidden=true;$("recovery-value").value="";
  for(const b of $("auth-tabs").querySelectorAll("button")){b.hidden=(adminPage||!cfg.registrationReady)&&["signup","reset"].includes(b.dataset.auth);b.setAttribute("aria-pressed",String(b.dataset.auth===mode));}
  say($("auth-message"),!db?"تسجيل الحسابات غير متاح حاليًا.":mode==="account"?displayAccount():mode==="signup"?"اختر اسمًا بالإنجليزية من 3 إلى 24 حرفًا أو رقمًا، ويمكنك استخدام الشرطة السفلية. لا يلزم بريد إلكتروني.":mode==="reset"?"أدخل اسم المستخدم ورمز الاستعادة المحفوظ عند التسجيل. لحساب البريد الإداري، اطلب رابط تعيين كلمة مرور جديدًا.":"");
 }
 function showRecovery(code){$("recovery-result").hidden=false;$("recovery-value").value=code;}
 $("toggle-password").addEventListener("click",()=>{const field=$("password"),visible=field.type!=="password";field.type=visible?"password":"text";$("toggle-password").textContent=visible?"إظهار":"إخفاء";$("toggle-password").setAttribute("aria-pressed",String(!visible));});
 $("copy-recovery").addEventListener("click",async()=>{try{await navigator.clipboard.writeText($("recovery-value").value);$("copy-recovery").textContent="تم النسخ";}catch{$("recovery-value").select();say($("auth-message"),"انسخ رمز الاستعادة المحدد يدويًا.");}});
 $("admin-login")?.addEventListener("click",()=>openAuth("signin"));
 $("account").addEventListener("click",()=>openAuth(recovering&&user?"update":user?"account":"signin"));
 for(const b of document.querySelectorAll("[data-auth]"))b.addEventListener("click",()=>setMode(b.dataset.auth));
 $("change-password").addEventListener("click",()=>setMode("change"));
 $("logout").addEventListener("click",async()=>{try{const {error}=await db.auth.signOut();if(error)throw error;closeDialog(auth);}catch{say($("auth-message"),"تعذّر تسجيل الخروج.");}});
 async function memberRequest(action,username,password,recoveryCode){
  if(!usernamePattern.test(username))throw Error("USERNAME");
  const response=await fetch(cfg.url+"/functions/v1/member-auth",{method:"POST",headers:{"content-type":"application/json",apikey:cfg.publishableKey},body:JSON.stringify({action,username,password,recoveryCode})});
  const result=await response.json().catch(()=>({}));if(!response.ok)throw Error(result.error||"TEMPORARY");return result;
 }
 $("auth-form").addEventListener("submit",async e=>{
  e.preventDefault();const b=$("auth-submit"),mode=authMode;if(!db||b.disabled)return;
  b.disabled=true;const identity=normalizeIdentity($("email").value),password=$("password").value;
  try{
   if(mode==="signup"||mode==="reset"){
    const username=identity.toLowerCase();const result=await memberRequest(mode==="signup"?"register":"recover",username,password,$("recovery-code").value.trim().toLowerCase());
    const login=await db.auth.signInWithPassword({email:memberEmail(username),password});if(login.error){showRecovery(result.recoveryCode);say($("auth-message"),"تم حفظ الحساب. احتفظ برمز الاستعادة ثم سجّل الدخول باسم المستخدم وكلمة المرور.");return;}
    if(login.data?.session)await sessionChanged("SIGNED_IN",login.data.session);setMode("account");say($("auth-message"),mode==="signup"?"تم إنشاء حسابك وتسجيل الدخول بنجاح.":"تم تغيير كلمة المرور وتسجيل الدخول بنجاح.");showRecovery(result.recoveryCode);return;
   }
   let r;
   if((mode==="update"&&recovering&&user)||(mode==="change"&&user))r=await db.auth.updateUser({password});
   else if(mode==="signin"){if(identity.toLowerCase()==="xmcgame"){const session=await memberRequest("owner_login","xmcgame",password);r=await db.auth.setSession({access_token:session.access_token,refresh_token:session.refresh_token});}else r=await db.auth.signInWithPassword({email:identityEmail(identity),password});}
   if(r?.error)throw r.error;
   if(mode==="signin"){if(r?.data?.session)await sessionChanged("SIGNED_IN",r.data.session);closeDialog(auth);}
   else if(mode==="change"){setMode("account");say($("auth-message"),"تم تحديث كلمة المرور.");}
   else if(mode==="update"){recovering=false;await db.auth.signOut();setMode("signin");say($("auth-message"),"تم حفظ كلمة المرور. سجّل الدخول من جديد.");}
  }catch(err){const messages={USERNAME:"اختر اسم مستخدم صحيحًا من 3 إلى 24 حرفًا.",USERNAME_TAKEN:"اسم المستخدم مستخدم بالفعل. اختر اسمًا آخر.",REGISTER_FAILED:"تعذّر إنشاء الحساب. جرّب اسمًا مختلفًا.",RATE_LIMIT:"تم تجاوز حد المحاولات. حاول مرة أخرى لاحقًا.",RECOVERY:"اسم المستخدم أو رمز الاستعادة غير صحيح.",FIELDS:"تحقّق من اسم المستخدم وكلمة المرور التي يجب ألا تقل عن 12 حرفًا.",INVALID_LOGIN:"اسم المستخدم أو كلمة المرور غير صحيح.",invalid_credentials:"اسم المستخدم أو كلمة المرور غير صحيح.",email_not_confirmed:"البريد الإلكتروني غير مؤكد."};say($("auth-message"),messages[err.code||err.message]||(mode==="signin"?"تعذّر تسجيل الدخول. تحقّق من اسم المستخدم أو البريد وكلمة المرور.":"تعذّر إكمال الطلب. حاول مرة أخرى لاحقًا."));}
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
 $("comment-login")?.addEventListener("click",()=>openAuth("signin"));
 $("comment-form")?.addEventListener("submit",async evt=>{
  evt.preventDefault();const e=current,s=seq,form=evt.currentTarget,b=form.querySelector("button[type=submit]");
  if(!db||!user||recovering||!e||b.disabled)return;
  b.disabled=true;const f=new FormData(form);
  try{const {error}=await db.from("xmcgame_comments").insert({entry_id:e.id,nickname:String(f.get("nickname")||"").trim(),body:String(f.get("body")||"").trim()});if(error)throw error;
   if(sameDetail(s,e)){form.reset();say($("comments-status"),"استلمنا تعليقك. سيظهر بعد المراجعة.");}
  }catch{if(sameDetail(s,e))say($("comments-status"),"تعذّر إرسال التعليق. تحقّق من النص أو انتظر قليلًا ثم حاول مجددًا.");}finally{b.disabled=false;}
 });
 window.mountArabic?.(db);
 function setAdmin(yes){
  admin=yes;
  if($('account-admin')){
   if(!$('account-patches')){const a=node('a','إدارة التعريبات','button');a.id='account-patches';a.href='/admin/#patch-admin';$('account-admin').after(a)}
   $('account-patches').hidden=!yes;
  }
  if(adminPage&&yes&&location.hash==='#patch-admin')setTimeout(()=>$('patch-admin')?.scrollIntoView(),0);
$("admin-link").hidden=!yes;
  for(const id of ["account-admin","stage-admin"])if($(id))$(id).hidden=!yes;
  if(yes&&adminPage&&location.hash==="#jerboa")setTimeout(()=>$("jerboa")?.scrollIntoView?.(),0);
  if(!adminPage)return;
  $("admin").hidden=!yes;$("admin-gate").hidden=yes;
  if(!yes){editor.hidden=true;$("moderation").replaceChildren();$("admin-entries").replaceChildren();$("admin-gate-message").textContent=user?"هذا الحساب لا يملك صلاحيات الإدارة.":"سجّل الدخول بحساب المدير للوصول إلى لوحة التحكم.";$("admin-login").hidden=Boolean(user);}
  else {loadAdmin();loadOnlineAdmin();}
 }
 async function sessionChanged(event,session){
  const attempt=++authSeq, prev=user?.id;user=session?.user?.is_anonymous?null:session?.user||null;
  if(event==="PASSWORD_RECOVERY")recovering=true;if(event==="SIGNED_OUT"){recovering=false;if(jerboa(played?.entry))closeGame(false);}
  $("account").textContent=user?"حسابي":"دخول / تسجيل";
  if(prev!==user?.id||!user||recovering)setAdmin(false);
  if(detailOpen())loadComments();
  if(user&&recovering){openAuth("update");return;}
  if(!user)return;
  try{const {data,error}=await db.from("xmcgame_admins").select("user_id").eq("user_id",user.id).maybeSingle();
   if(attempt===authSeq&&!recovering)setAdmin(!error&&data?.user_id===user.id);
  }catch{if(attempt===authSeq)setAdmin(false);}
 }
 function filterPlayers(){
  const query=norm($("player-search")?.value||""),state=$("player-filter")?.value;
  for(const row of document.querySelectorAll("#online-admin-players .row")){
   row.hidden=!norm(row.querySelector("strong").textContent).includes(query)||Boolean(state&&row.querySelector("p").textContent!==state);
  }
 }
 $("player-search")?.addEventListener("input",filterPlayers);
 $("player-filter")?.addEventListener("change",filterPlayers);
 async function loadOnlineAdmin(){
  if(!admin||!adminPage||!$("online-admin-rooms"))return;
  try{const [overview,management]=await Promise.all([db.rpc("xmcgame_jerboa_admin_overview"),db.rpc("xmcgame_jerboa_admin_players")]);if(!admin)return;const {data,error}=overview;if(error||management.error)throw error||management.error;const stats=$("online-admin-stats");stats.replaceChildren();for(const [label,value] of [["اللاعبون",data.players],["المتصلون الآن",data.online],["المباريات المكتملة",data.matches]]){const item=node("div",null,"release-spec");item.append(node("small",label),node("strong",format(value)));stats.append(item);}
   const rooms=$("online-admin-rooms");rooms.replaceChildren();for(const r of data.rooms||[]){const row=node("div",null,"row");row.append(node("strong",r.code+" · "+r.players+" لاعبين · "+({lobby:"الردهة",load:"التحميل",play:"معركة"}[r.state]||r.state)));row.append(btn("إغلاق الغرفة",async()=>{if(!window.confirm("إغلاق الغرفة "+r.code+"؟"))return;const {error}=await db.rpc("xmcgame_jerboa_admin_close",{p_code:r.code});if(error)say($("online-admin-status"),"تعذّر إغلاق الغرفة.");else loadOnlineAdmin();},"danger"));rooms.append(row);}if(!data.rooms?.length)rooms.append(node("p","لا توجد غرف مفتوحة الآن."));
   const players=$("online-admin-players"),reports=$("online-admin-reports");if(players){players.replaceChildren();for(const p of management.data?.players||[]){const row=node("div",null,"row");row.append(node("strong",p.name+" · المستوى "+format(p.level)+" · "+format(p.xp)+" XP"));row.append(node("p",p.banned?"محظور":p.online?"متصل":"غير متصل"));row.append(btn(p.banned?"إلغاء الحظر":"حظر اللاعب",async()=>{if(!p.banned&&!window.confirm("حظر اللاعب «"+p.name+"» من الأونلاين؟"))return;const {error}=await db.rpc("xmcgame_jerboa_admin_ban",{p_player:p.id,p_banned:!p.banned});if(error)say($("online-admin-status"),"تعذّر تعديل الحالة.");else loadOnlineAdmin();},p.banned?"":"danger"));players.append(row);}if(!management.data?.players?.length)players.append(node("p","لا يوجد لاعبون بعد."));}
   filterPlayers();if(reports){reports.replaceChildren();for(const r of management.data?.reports||[]){const row=node("div",null,"row");row.append(node("strong",r.reporter+" أبلغ عن "+r.subject+" · "+r.reason),node("p",r.detail||""));row.append(btn("تمت المراجعة",async()=>{const {error}=await db.rpc("xmcgame_jerboa_admin_review",{p_report:r.id});if(error)say($("online-admin-status"),"تعذّر مراجعة البلاغ.");else loadOnlineAdmin();}));reports.append(row);}if(!management.data?.reports?.length)reports.append(node("p","لا توجد بلاغات جديدة."));}say($("online-admin-status"),"");
  }catch{say($("online-admin-status"),"تعذّر تحميل حالة الأونلاين.");}
 }
 $("online-admin-refresh")?.addEventListener("click",loadOnlineAdmin);
 async function loadAdmin(){
  if(!admin)return;const a=authSeq;
  try{
   const [r,c]=await Promise.all([db.from("xmcgame_entries").select(fields).order("updated_at",{ascending:false}).limit(200),db.from("xmcgame_comments").select(commentFields).in("status",["pending","approved"]).order("created_at",{ascending:false}).limit(80)]);
   if(a!==authSeq||!admin)return;if(r.error||c.error)throw r.error||c.error;
   $("admin-entries").replaceChildren(...r.data.filter(e=>e.kind==="game").map(e=>{const box=node("div",null,"row");box.append(node("strong",e.title+" · "+(e.published?"منشور":"مسودة")),node("div",null,"actions"));box.lastChild.append(btn("تعديل",()=>edit(e)));if(e.id!==builtIn)box.lastChild.append(btn("حذف",()=>removeEntry(e),"danger"));return box;}));
   $("moderation").replaceChildren(...c.data.filter(comment=>r.data.some(e=>e.kind==="game"&&e.id===comment.entry_id)).map(c=>{const box=renderComment(c);box.className="row";box.append(btn(c.status==="pending"?"نشر التعليق":"إخفاء التعليق",()=>moderate(c,c.status==="pending"?"approved":"hidden")));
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
 editor?.querySelector("[name=kind]")?.addEventListener("change",editorKind);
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
  if(!file.name.toLowerCase().endsWith(".zip")||file.size<4||file.size>512*1024*1024)throw Error("ZIP_SIZE");
  const signature=new Uint8Array(await file.slice(0,4).arrayBuffer());if(signature[0]!==80||signature[1]!==75)throw Error("ZIP_SIZE");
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
  const source=await file.text();if(!/<head\b[^>]*>/i.test(source))throw Error("GAME_SIZE");
  const csp=`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; font-src data: blob:; media-src data: blob:; worker-src blob:; connect-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'">`;
  const isolated=new Blob([source.replace(/<head\b[^>]*>/i,head=>head+csp)],{type:"text/html"});
  const path="browser-games/"+uuid()+"/index.html",privateBucket="xmcgame-releases";
  const {error}=await db.storage.from(privateBucket).upload(path,isolated,{contentType:"text/html",upsert:false});if(error)throw error;
  uploaded.push({bucket:privateBucket,path});return path;
 }
 async function uploadCover(file,uploaded){
  const ext={"image/jpeg":"jpg","image/png":"png","image/webp":"webp"}[file.type];
  if(!ext||file.size>8*1024*1024)throw Error("IMAGE_SIZE");
  const path="covers/"+uuid()+"."+ext,coverBucket="xmcgame-covers";const {error}=await db.storage.from(coverBucket).upload(path,file,{contentType:file.type,upsert:false});if(error)throw error;uploaded.push({bucket:coverBucket,path});return cfg.url+"/storage/v1/object/public/"+coverBucket+"/"+path;
 }
 $("new-entry")?.addEventListener("click",()=>edit());
 $("cancel-edit")?.addEventListener("click",()=>{editor.hidden=true;editId=null;});
 editor?.addEventListener("submit",async evt=>{
  evt.preventDefault();if(!admin)return;
  const b=editor.querySelector("button[type=submit]");if(b.disabled)return;b.disabled=true;
  const f=new FormData(editor),p={},uploaded=[];
  for(const k of ["title","kind","slug","game_title","game_version","version","platform","description","instructions","cover_url","download_url"])p[k]=String(f.get(k)||"").trim();
  p.published=f.has("published");let privatePath=String(f.get("object_path")||"").trim();
  try{
   const coverFile=editor.elements.namedItem("cover_file").files?.[0],releaseFile=editor.elements.namedItem("release_file").files?.[0];
   if(p.download_url&&!approvedFile(p.download_url))throw Error("DOWNLOAD_ORIGIN");
   if(coverFile){say($("editor-status"),"رفع الغلاف…");p.cover_url=await uploadCover(coverFile,uploaded);}
   if(p.kind==="game"){p.download_url="";if(releaseFile){say($("editor-status"),"رفع اللعبة…");privatePath=await uploadGame(releaseFile,uploaded);}}
   else if(releaseFile){say($("editor-status"),"رفع التعريب…");p.download_url=await uploadRelease(releaseFile,uploaded);}
   p.requires_ad=!p.download_url&&(p.kind==="patch"||f.has("requires_ad"));
   const {error}=await db.rpc("xmcgame_admin_save",{p_id:editId,p_data:p,p_path:privatePath});
   if(error)throw error;editor.hidden=true;editId=null;catalog();loadAdmin();
  }catch(err){for(const file of uploaded)await db.storage.from(file.bucket).remove([file.path]).catch(()=>{});say($("editor-status"),err.message==="ZIP_SIZE"?"اختر ملف ZIP حجمه أقل من 512 م.ب.":err.message==="DOWNLOAD_ORIGIN"?"استخدم رابطًا من مخزن الموقع أو ارفع الملف مباشرة.":err.message==="GAME_SIZE"?"اختر صفحة لعبة HTML مستقلة بحجم 32 م.ب أو أقل.":err.message==="IMAGE_SIZE"?"اختر صورة JPG أو PNG أو WebP بحجم 8 م.ب أو أقل.":"تعذّر الحفظ أو الرفع. تحقق من الاتصال والبيانات وحاول مجددًا.");}
  finally{b.disabled=false;}
 });
 if(db){db.auth.onAuthStateChange((event,session)=>setTimeout(()=>sessionChanged(event,session),0));}
 if(window.visualViewport){const resize=()=>document.documentElement.style.setProperty("--visible-height",Math.round(window.visualViewport.height)+"px");window.visualViewport.addEventListener("resize",resize);resize();}
 if(!adminPage&&location.hash==="#admin")location.replace("/admin/");
 render();catalog();
})();
