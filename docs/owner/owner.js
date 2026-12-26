"use strict";
(() => {
 const form=document.getElementById("owner-password"),message=document.getElementById("owner-message"),config=window.XMCGAME_CONFIG;
 const token=location.hash.slice(1);

 if(!/^[A-Za-z0-9_-]{40,128}$/.test(token)||!config){message.textContent="رابط التعيين غير صالح. افتح الرابط الشخصي الذي تلقيته.";return;}
 const db=window.supabase.createClient(config.url,config.publishableKey,{auth:{storageKey:"xmcgame-auth-mumbai",detectSessionInUrl:false,flowType:"implicit",persistSession:true,...(window.XMCGAME_AUTH_STORAGE?{storage:window.XMCGAME_AUTH_STORAGE}:{})}});
 form.hidden=false;message.textContent="";let sessionVerified=false;
 form.addEventListener("submit",async event=>{
  event.preventDefault();const fields=new FormData(form),password=String(fields.get("password")),button=form.querySelector("button");
  if(password!==fields.get("confirm")){message.textContent="كلمتا المرور غير متطابقتين.";return;}
  button.disabled=true;message.textContent="جارٍ حفظ كلمة المرور…";
  try{
   if(!sessionVerified){const result=await db.auth.verifyOtp({token_hash:token,type:"recovery"});if(result.error||!result.data.session)throw Error("INVITE");sessionVerified=true;}
   const result=await db.auth.updateUser({password});if(result.error)throw Error("UPDATE");
   history.replaceState(null,"",location.pathname);form.reset();message.textContent="تم تعيين كلمة المرور. جارٍ فتح لوحة التحكم…";location.replace("/admin/");
  }catch(error){message.textContent=error.message==="INVITE"?"انتهت صلاحية الرابط أو تم استخدامه. اطلب رابطًا جديدًا.":"تعذّر حفظ كلمة المرور. جرّب كلمة مرور أخرى.";}finally{button.disabled=false;}
 });
})();
