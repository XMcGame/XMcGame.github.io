window.mountArabic=async function(db){
 const root=document.querySelector('#translations'), admin=document.querySelector('#patch-admin');
 if(!db||(!root&&!admin))return;
 const bucket=db.storage.from('arabic-releases'),table=()=>db.from('arabic_releases');
 const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e};
 const link=(text,url)=>{const a=el('a',text);a.href=url;return a};
 const file=k=>k==='hellraiser.jpg'?'/assets/'+k:k==='HellraiserRevival_v1.3.0_Arabic_XMcGame.zip'?'/translations/hellraiser-revival-ar/'+k:bucket.getPublicUrl(k).data.publicUrl;
 const url=r=>r.slug==='hellraiser-revival-ar'?'/translations/hellraiser-revival-ar/':'/translations/?id='+r.slug;
 const selected=location.pathname.includes('/hellraiser-revival-ar')?'hellraiser-revival-ar':new URLSearchParams(location.search).get('id');
 function render(r,detail){
 const card=el('article',null,detail?'panel patch-detail':'card'),body=el('div',null,'card-body'),a=link('',url(r)),img=el('img');
 img.src=file(r.cover);img.alt=r.title;img.className='patch-cover';a.append(img);
 const title=el(detail?'h1':'h3');title.append(link('تعريب '+r.title,url(r)));
 const count=el('span',r.downloads.toLocaleString('en-US')+' تنزيل'),meta=el('p',r.version+' · ','stamp');meta.append(count);
 const dl=link('تنزيل التعريب · '+(r.bytes/1e6).toFixed(2)+' MB ↓',file(r.archive)+(r.archive.startsWith('HellraiserRevival_')?'':'?download=translation.zip'));dl.className='button accent';dl.download='';
 dl.onclick=async()=>{const {data,error}=await db.rpc('count_arabic_download',{item:r.slug});if(!error&&data!=null)count.textContent=data.toLocaleString('en-US')+' تنزيل'};
 body.append(meta,title,el('p',r.summary),dl);
 if(detail){document.title='تعريب '+r.title+' | XMcGame';const steps=el('p',r.steps,'patch-text');body.append(el('p','تنزيل مباشر بدون تسجيل دخول'),el('h2','طريقة التركيب'),steps,link('كل التعريبات ←','/translations/'))}
 card.append(a,body);return card
 }
 async function refresh(){
 const {data,error}=await table().select('*').order('created_at',{ascending:false});
 if(error){(admin||root).textContent='تعذر تحميل التعريبات. أعد تحميل الصفحة.';return}
 if(root){root.replaceChildren();if(selected){const r=data.find(x=>x.slug===selected);root.append(r?render(r,true):link('التعريب غير متاح · كل التعريبات','/translations/'));return}
 const heading=el('div',null,'section-title'),cards=el('div',null,'cards');heading.append(el('h2','التعريبات'));if(location.pathname==='/')heading.append(link('كل التعريبات ←','/translations/'));
 for(const r of data)cards.append(render(r,false));root.append(heading,cards);if(!data.length)root.append(el('p','لا توجد تعريبات حاليًا.'))}
 if(admin){const rows=admin.querySelector('.patch-rows');rows.replaceChildren();for(const r of data){
 const row=el('div',null,'patch-row'),edit=el('button','تعديل'),del=el('button','حذف');edit.onclick=()=>open(r);del.onclick=async()=>{
 if(!confirm('حذف تعريب '+r.title+' وملفاته المرفوعة؟'))return;
 const {error,data}=await table().delete().eq('slug',r.slug).select().single();if(error)return alert('تعذر الحذف');await clean([data.cover,data.archive]);form.hidden=true;await refresh()};
 row.append(link(r.title+' · '+r.downloads+' تنزيل',url(r)),edit,del);rows.append(row)}}}
 if(!admin)return refresh();
 const form=admin.querySelector('form'),status=admin.querySelector('[role=status]'),fields=form.elements;
 let current;
 function open(r){current=r;form.reset();form.hidden=false;status.textContent='';
 for(const k of ['title','version','summary','steps'])fields.namedItem(k).value=r?.[k]||'';
 for(const k of ['cover','archive'])fields.namedItem(k).required=!r;
 form.scrollIntoView({block:'center'})}
 admin.querySelector('.patch-new').onclick=()=>open(null);
 async function clean(keys){const paths=keys.filter(k=>k&&/^[a-f0-9-]{36}\./.test(k));if(paths.length){const {error}=await bucket.remove(paths);if(error)alert('تعذر تنظيف الملفات القديمة من التخزين')}}
 form.onsubmit=async e=>{
 e.preventDefault();const old=current,values=new FormData(form),added=[],remove=[],entry={slug:old?.slug||crypto.randomUUID()};
 admin.inert=true;status.textContent='جارٍ رفع الملفات وحفظ التعريب…';
 try{
 for(const k of ['title','version','summary','steps'])entry[k]=values.get(k).trim();
 for(const k of ['cover','archive']){
 const f=values.get(k);if(!f.name)continue;
 const zip=k==='archive',ext=zip?'zip':({'image/jpeg':'jpg','image/png':'png','image/webp':'webp'})[f.type];
 if(!ext||!f.size||f.size>(zip?50:8)*1048576||zip&&await f.slice(0,4).text()!=='PK\x03\x04')throw Error('format');
 const key=crypto.randomUUID()+'.'+ext;
 const {error}=await bucket.upload(key,f,{contentType:zip?'application/zip':f.type});if(error)throw error;
 added.push(key);entry[k]=key;if(zip)entry.bytes=f.size;if(old)remove.push(old[k])
 }
 const {error}=await (old?table().update(entry).eq('slug',old.slug):table().insert(entry)).select().single();if(error)throw error;
 added.length=0;form.hidden=true;status.textContent='تم نشر التعريب.';await clean(remove);await refresh()
 }catch(err){await clean(added);status.textContent=err.message==='format'?'تحقق من نوع الملفات وحجمها.':'تعذر الحفظ. تحقق من اتصالك وصلاحياتك وحاول مجددًا.'}
 finally{admin.inert=false}
 };
 await refresh()
}
if(location.pathname.startsWith('/translations/')){
 const cfg=window.XMCGAME_CONFIG;
 window.mountArabic(window.supabase.createClient(cfg.url,cfg.publishableKey,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}}))
}
