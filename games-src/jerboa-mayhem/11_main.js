// ===== التشغيل =====
if (!IN_WORKER) (async () => {
  const SP = new $splash.Splash(), sp = document.getElementById('splash'); sp.style.background = 'none'; if (window.__stop) { SP.over = true; sp.remove(); }
  Forge.init(); try { await Promise.race([Promise.all([document.fonts.load('20px Lalezar', 'أب12'), document.fonts.load('700 12px Cairo', 'أب12')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  let R; try { R = new Renderer(document.getElementById('gl'), document.getElementById('over')); } catch (e) { console.error(e); SP.fail(_t('تحتاج اللعبة إلى WebGL 2. فعّل تسريع الرسوميات في المتصفح ثم أعد فتح الصفحة.')); return; }
  // Load shared geometry concurrently with compilation. The map-specific assets stay in the match loader.
  const keys=new Set();
  for(const i of [14,12,13])keys.add('o:'+i+':0');
  COSTUMES.forEach((_,i)=>{keys.add('o:'+i+':1');keys.add('o:'+i+':2')});
  const model=id=>keys.add('m:'+(MALIAS[id]||id));
  for(const w of WEAPONS)model(w.id);
  for(const [id] of [...Object.values(PM),...AMMO_SKINS.filter(Boolean)])model(id);
  for(const g of GRAVES)model('grave_'+g.id);
  let built=0,compiled=0;
  const report=()=>SP.progress(3+compiled*24+built/keys.size*47);
  const tasks=[...keys].map(key=>Forge.want(key,5).then(()=>{built++;report()}));
  const nextPaint=()=>new Promise(r=>requestAnimationFrame(r));
  let pumping=true;
  async function pump(){while(pumping){await nextPaint();Forge.recover();if(!Forge.ok)Forge.pump(6)}}
  pump();
  const key=pick(Object.keys(THEMES));
  App.menuMap={key,ready:genMapA(key,ri(1,1e9),Math.min(RS,1.3),7).catch(()=>null)};
  try{
    await Promise.all([warmUp([...R.jobs(), ...studio().jobs()],k=>{compiled=k;report()}),...tasks]);
    compiled=1;report();
    let lastPaint=performance.now();
    for(let i=0;i<WEAPONS.length;i++){
      studio().icon(WEAPONS[i].id,128);
      SP.progress(74+16*(i+1)/WEAPONS.length);
      if(performance.now()-lastPaint>8){await nextPaint();lastPaint=performance.now()}
    }
    App.prepared=true;
  }catch(err){console.error(err)}
  App.boot(R);
  try{
    await App.initialWorld;
    SP.progress(95);
    for(let i=0;i<3;i++){await nextPaint();App.frame(1/60);SP.progress(96+i)}
  }catch(err){console.error(err)}
  finally{pumping=false}
  window.JERBOA = { App, R, WEAPONS, COSTUMES, THEMES, HUD, WPN, miss: () => MISS || (MISS = new Set()), Settings, _t, icon, Forge, Roster, GRAVES, Snap, studio, Game, genMap, Rig, THREE, actorLight, PROPS, drawFar, makeProp, heroView, Snd, STYLES, Aim, PT, get Net() { return Net; }, Srv };
  const fps = document.getElementById('fps'); fps.hidden = !Settings.fps; let last = performance.now(), avg = .016, cool = R.mobile ? 1 : 5, fN = 0, fT = 0; // دقة ديناميكية: تنخفض تلقائيًا إن بطؤ الجهاز
  // Measure sustained gameplay load only. Restore quality slowly after recovery.
  let slow=0,fast=0,retry=8;
  function frameBudget(dt){
    if(document.hidden||App.loading||mapJobs||!App.game){slow=fast=0;avg=.016;cool=1;return}
    avg+=(dt-avg)*.08;
    if((cool-=dt)>0)return;
    slow=avg>.0188?slow+dt:0;
    fast=avg<.018?fast+dt:0;
    const prev=R.pressure;
    if(slow>(avg > .03 ? .36 : .85))R.pressure=Math.min(3,prev+1);
    else if(fast>retry)R.pressure=Math.max(0,prev-1);
    if(prev!==R.pressure){
      if(R.pressure>prev&&R.lastGain!=null&&R.t-R.lastGain<5)retry=Math.min(90,retry*2);
      if(R.pressure<prev)R.lastGain=R.t;
      R.dyn=(R.mobile?[1,.93,.84,.75]:[1,1,.93,.85])[R.pressure];
      R.resize();slow=fast=0;cool=1.2;avg=.017;
    }
  }
  const loop = n => { const dt = Math.min(.1, (n - last) / 1000); fT += (n - last) / 1000; last = n; if (++fN && fT > .5) { if (!fps.hidden) fps.textContent = Math.round(fN / fT) + ' FPS'; fN = fT = 0; } if (!window.__stop) { App.frame(dt); frameBudget(dt); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden) App.pause(true); const c = Snd.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
  if (!SP.over) { await SP.intro; await SP.end(); }
})();
