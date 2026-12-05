"use strict";
(() => {
  const $ = (id) => document.getElementById(id);
  const text = (node, message) => { node.textContent = message; };
  const node = (tag, message, className) => {
    const n = document.createElement(tag);
    if (message != null) text(n, message);
    if (className) n.className = className;
    return n;
  };
  const labels = {windows:"ويندوز",linux:"لينكس",macos:"ماك",multi:"عدة منصات"};
  const selectFields = "id,game_title,title,game_version,patch_version,platform,description,instructions,download_size,download_url,published,updated_at";
  const PAGE_SIZE = 12;
  const cfg = window.XMCGAME_CONFIG || {};
  const configGood = typeof cfg.url === "string" && /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(cfg.url) &&
    typeof cfg.publishableKey === "string" && /^sb_publishable_[A-Za-z0-9_-]+$/.test(cfg.publishableKey);
  const db = configGood && window.supabase?.createClient ?
    window.supabase.createClient(cfg.url, cfg.publishableKey, {auth:{detectSessionInUrl:true,flowType:"implicit",storageKey:"xmcgame-auth"}}) : null;
  const redirect = location.origin + location.pathname.replace(/index\.html$/, "");
  let mode = "signin", isAdmin = false, identity = null, recovery = new URLSearchParams(location.hash.slice(1)).get("type") === "recovery";
  let authSequence = 0, catalogSequence = 0, adminSequence = 0, editId = null, page = 0, adminPage = 0, timer;
  const auth = $("auth"), form = $("auth-form"), editor = $("editor");
  const notice = (id, msg) => {text($(id),msg); $(id).hidden = !msg;};
  const callable = (label, callback, className) => {
    const b = node("button",label,className); b.type = "button"; b.addEventListener("click",callback); return b;
  };
  for (const button of document.querySelectorAll("[data-close]"))
    button.addEventListener("click",() => button.closest("dialog").close());
  const address = (value) => {
    if (typeof value !== "string") return null;
    try { const u = new URL(value); return (u.protocol === "https:" && !u.username && !u.password) ? u.href : null; }
    catch { return null; }
  };
  const download = (patch) => {
    const url = address(patch.download_url);
    if (!url || !patch.published) return null;
    const link = node("a","تنزيل التعريب","button accent");
    link.href=url; link.target="_blank"; link.rel="noopener noreferrer";
    link.setAttribute("aria-label","تنزيل تعريب "+patch.game_title);
    return link;
  };
  function details(patch) {
    text($("details-title"),patch.game_title);
    const out = $("details-content");
    out.replaceChildren(node("p",patch.title),node("p",patch.description));
    out.append(node("p","إصدار اللعبة المتوافق مع التعريب: "+patch.game_version),
      node("p","إصدار التعريب: "+patch.patch_version+" | "+(labels[patch.platform] || patch.platform)));
    if (patch.download_size) out.append(node("p","حجم التنزيل: "+patch.download_size));
    if (patch.instructions) out.append(node("h3","طريقة التركيب"),node("p",patch.instructions));
    const link = download(patch);
    if (link) out.append(link);
    $("details").showModal();
  }
  function card(patch) {
    const c=node("article",null,"card");
    c.append(node("span",labels[patch.platform] || patch.platform,"tag"));
    const h=node("h3",patch.game_title); h.dir="auto"; c.append(h);
    c.append(node("p",patch.title),node("p","إصدار اللعبة المتوافق مع التعريب: "+patch.game_version));
    const controls=node("div",null,"actions");
    controls.append(callable("التفاصيل",() => details(patch)));
    const link=download(patch); if(link) controls.append(link);
    c.append(controls); return c;
  }
  async function catalog() {
    const seq=++catalogSequence;
    if(!db) {
      notice("catalog-message","المكتبة جديدة ولم تُربط بقاعدة البيانات بعد. ستظهر الإصدارات هنا بعد النشر.");
      return;
    }
    $("pager").hidden=true; $("results").replaceChildren(); text($("count"),"");
    notice("catalog-message","جارٍ تحميل المكتبة…");
    try {
      const term=$("search").value.normalize("NFC").replace(/[^\p{L}\p{N}\p{M}\s-]/gu," ").replace(/\s+/g," ").trim();
      let q=db.from("xmcgame_patches").select(selectFields,{count:"exact"}).eq("published",true);
      if(term) q=q.ilike("search_text","%"+term+"%");
      if($("platform").value) q=q.eq("platform",$("platform").value);
      q=q.order($("order").value==="name"?"game_title":"updated_at",{ascending:$("order").value==="name"}).order("id");
      const {data,error,count}=await q.range(page*PAGE_SIZE,page*PAGE_SIZE+PAGE_SIZE-1);
      if(seq!==catalogSequence) return;
      if(error) throw error;
      if(page && !data.length) {page=0; return catalog();}
      text($("count"),(count ?? data.length).toLocaleString("ar")+" تعريب");
      $("results").replaceChildren(...data.map(card));
      notice("catalog-message",data.length?"":(term||$("platform").value?"لا توجد نتائج مطابقة.":"لا توجد تعريبات منشورة بعد."));
      const more=(page+1)*PAGE_SIZE<(count ?? data.length);
      $("pager").hidden=!page&&!more; $("previous").disabled=!page; $("next").disabled=!more;
      text($("page-number"),"صفحة "+(page+1).toLocaleString("ar"));
    } catch {if(seq===catalogSequence) notice("catalog-message","تعذّر تحميل المكتبة الآن. أعد تحميل الصفحة لاحقًا.");}
  }
  $("search").addEventListener("input",() => {clearTimeout(timer); timer=setTimeout(() => {page=0; catalog();},180);});
  for (const id of ["platform","order"]) $(id).addEventListener("change",() => {page=0; catalog();});
  $("previous").addEventListener("click",() => {if(page){page--; catalog();}});
  $("next").addEventListener("click",() => {page++; catalog();});
  function setMode(next) {
    mode=next; notice("auth-message","");
    const tabs=$("auth-tabs"), email=$("email"), pass=$("password");
    const names={signin:"تسجيل الدخول",signup:"إنشاء حساب",reset:"استعادة كلمة المرور",update:"اختر كلمة مرور جديدة",account:"حسابي"};
    text($("auth-title"),names[mode]); text($("auth-submit"),mode==="reset"?"إرسال رابط الاستعادة":mode==="update"?"حفظ كلمة المرور الجديدة":names[mode]);
    tabs.hidden=!db||mode==="update"||mode==="account";
    form.hidden=!db||mode==="account"; $("logout").hidden=mode!=="account";
    $("email-wrap").hidden=mode==="update"; email.disabled=mode==="update";
    $("password-wrap").hidden=mode==="reset"; pass.disabled=mode==="reset";
    pass.minLength=(mode==="signin"||mode==="reset")?0:12;
    pass.autocomplete=mode==="signin"?"current-password":"new-password";
    pass.value="";
    for(const b of tabs.querySelectorAll("button")) b.setAttribute("aria-pressed",String(b.dataset.auth===mode));
    if(!db) notice("auth-message","التسجيل غير متاح حتى ربط الموقع بخدمة الحسابات.");
    if(mode==="account"&&identity) notice("auth-message",identity.email||"أنت مسجل الدخول.");
  }
  function openAuth(next) {setMode(next); if(!auth.open) auth.showModal();}
  $("account").addEventListener("click",() => openAuth(recovery&&identity?"update":identity?"account":"signin"));
  for(const b of document.querySelectorAll("[data-auth]")) b.addEventListener("click",() => setMode(b.dataset.auth));
  $("logout").addEventListener("click",async () => {
    $("logout").disabled=true;
    try {const {error}=await db.auth.signOut(); if(error) throw error; auth.close();}
    catch {notice("auth-message","تعذّر تسجيل الخروج. حاول مرة أخرى.");}
    finally {$("logout").disabled=false;}
  });
  form.addEventListener("submit",async (e) => {
    e.preventDefault();
    if(!db || $("auth-submit").disabled) return;
    const submitMode=mode, email=$("email").value.trim(), password=$("password").value;
    $("auth-submit").disabled=true; notice("auth-message","جارٍ المعالجة…");
    try {
      if(submitMode==="signup") {
        const {error}=await db.auth.signUp({email,password,options:{emailRedirectTo:redirect}});
        if(error) throw error;
        notice("auth-message","تحقّق من بريدك إذا كان التسجيل متاحًا لهذا العنوان.");
      } else if(submitMode==="reset") {
        const {error}=await db.auth.resetPasswordForEmail(email,{redirectTo:redirect});
        if(error) throw error;
        notice("auth-message","إذا كان البريد مسجلًا، سيصلك رابط الاستعادة.");
      } else if(submitMode==="update" && recovery && identity) {
        const {error}=await db.auth.updateUser({password}); if(error) throw error;
        recovery=false; await db.auth.signOut(); setMode("signin");
        notice("auth-message","تم حفظ كلمة المرور. سجّل الدخول من جديد.");
      } else if(submitMode==="signin") {
        const {error}=await db.auth.signInWithPassword({email,password});
        if(error) throw error;
        auth.close();
      }
    } catch {
      if(submitMode==="signin") notice("auth-message","تعذّر الدخول. تحقق من البيانات وتأكيد البريد الإلكتروني.");
      else if(submitMode==="reset"||submitMode==="signup")
        notice("auth-message","تعذّر إرسال الطلب. حاول لاحقًا أو تواصل مع إدارة الموقع.");
      else notice("auth-message","تعذّر حفظ كلمة المرور الجديدة. اطلب رابطًا جديدًا.");
    } finally {$("password").value=""; $("auth-submit").disabled=false;}
  });
  function closeEditor() {editId=null; editor.reset(); editor.hidden=true; notice("editor-message","");}
  function setAdmin(allowed) {
    isAdmin=allowed; $("admin-link").hidden=!allowed; $("admin").hidden=!allowed;
    if(!allowed) {++adminSequence; closeEditor(); $("admin-rows").replaceChildren();}
    else {adminPage=0; adminRows();}
  }
  function openEditor(patch=null) {
    if(!isAdmin) return;
    editor.reset(); editId=patch?.id ?? null;
    text($("editor-title"),patch?"تعديل التعريب":"إضافة تعريب");
    if(patch) for(const [key,value] of Object.entries(patch)){
      const field=editor.elements.namedItem(key); if(!field) continue;
      if(field.type==="checkbox") field.checked=Boolean(value); else field.value=value??"";
    }
    editor.hidden=false; notice("editor-message",""); editor.elements.namedItem("game_title").focus();
  }
  function adminRow(patch) {
    const row=node("article",null,"row");
    row.append(node("strong",patch.game_title+" · "+patch.patch_version));
    row.append(node("span",patch.published?"منشور":"مسودة","tag"));
    row.append(callable("تعديل",() => openEditor(patch))); return row;
  }
  async function adminRows() {
    if(!isAdmin) return;
    const seq=++adminSequence; $("admin-pager").hidden=true; notice("admin-message","جارٍ تحميل الإصدارات…");
    try {
      const {data,error,count}=await db.from("xmcgame_patches").select(selectFields,{count:"exact"}).order("updated_at",{ascending:false}).order("id")
        .range(adminPage*PAGE_SIZE,adminPage*PAGE_SIZE+PAGE_SIZE-1);
      if(seq!==adminSequence||!isAdmin) return;
      if(error) throw error;
      if(adminPage && !data.length){adminPage=0; return adminRows();}
      notice("admin-message",data.length?"":"لا توجد إصدارات. أضف تعريبًا جديدًا لحفظه كمسودة أو نشره.");
      $("admin-rows").replaceChildren(...data.map(adminRow));
      const more=(adminPage+1)*PAGE_SIZE<(count ?? data.length);
      $("admin-pager").hidden=!adminPage&&!more; $("admin-previous").disabled=!adminPage; $("admin-next").disabled=!more;
      text($("admin-page-number"),"صفحة "+(adminPage+1).toLocaleString("ar"));
    } catch {if(seq===adminSequence) notice("admin-message","تعذّر تحميل الإصدارات.");}
  }
  $("admin-previous").addEventListener("click",() => {if(adminPage){adminPage--;adminRows();}});
  $("admin-next").addEventListener("click",() => {adminPage++;adminRows();});
  $("new-patch").addEventListener("click",() => openEditor());
  $("cancel-edit").addEventListener("click",closeEditor);
  editor.addEventListener("submit",async (e) => {
    e.preventDefault();
    if(!db||!isAdmin) return;
    const submit=editor.querySelector("button[type=submit]"), editing=editId;
    if(submit.disabled) return;
    const fields=new FormData(editor), payload={};
    for(const k of ["game_title","title","game_version","patch_version","platform","description","instructions","download_size"])
      payload[k]=String(fields.get(k)||"").trim();
    payload.published=fields.has("published");
    const raw=String(fields.get("download_url")||"").trim();
    payload.download_url=address(raw);
    if((raw||payload.published)&&!payload.download_url) {
      notice("editor-message","أدخل رابط HTTPS صالحًا قبل النشر."); return;
    }
    submit.disabled=true; notice("editor-message","جارٍ الحفظ…");
    try {
      const q=editing?db.from("xmcgame_patches").update(payload).eq("id",editing):db.from("xmcgame_patches").insert(payload);
      const {error}=await q.select("id").single(); if(error) throw error;
      if(!isAdmin) return;
      closeEditor(); page=0; adminPage=0; catalog(); adminRows();
    } catch {if(isAdmin) notice("editor-message","تعذّر الحفظ. تحقّق من البيانات وصلاحية الحساب.");}
    finally {submit.disabled=false;}
  });
  async function sessionChanged(event,session) {
    const seq=++authSequence;
    const user=session?.user??null;
    if(event==="PASSWORD_RECOVERY") recovery=true;
    if(event==="SIGNED_OUT") recovery=false;
    const changed=identity?.id!==user?.id;
    identity=user;
    text($("account"),identity?"حسابي":"دخول / تسجيل");
    if(changed||recovery||!user) setAdmin(false);
    if(recovery&&user) {openAuth("update");return;}
    if(!user) return;
    try {
      const {data,error}=await db.from("xmcgame_admins").select("user_id").eq("user_id",user.id).maybeSingle();
      if(seq!==authSequence||identity?.id!==user.id||recovery) return;
      const allowed=!error&&data?.user_id===user.id;
      if(allowed!==isAdmin) setAdmin(allowed);
    } catch {if(seq===authSequence) setAdmin(false);}
  }
  if(db) db.auth.onAuthStateChange((event,session) => setTimeout(() => sessionChanged(event,session),0));
  catalog();
})();
