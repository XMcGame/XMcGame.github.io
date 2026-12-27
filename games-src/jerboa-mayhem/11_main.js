// ===== التشغيل =====
if (!IN_WORKER) (async () => {
  const SP = new $splash.Splash(), sp = document.getElementById('splash'); sp.style.background = 'none'; if (window.__stop) { SP.over = true; sp.remove(); }
  Forge.init(); try { await Promise.race([Promise.all([document.fonts.load('20px Lalezar', 'أب12'), document.fonts.load('700 12px Cairo', 'أب12')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) { }
  let R; try { R = new Renderer(document.getElementById('gl'), document.getElementById('over')); } catch (e) { console.error(e); SP.fail(_t('تحتاج اللعبة إلى WebGL 2. فعّل تسريع الرسوميات في المتصفح ثم أعد فتح الصفحة.')); return; }
  SP.progress(3); await new Promise(r => setTimeout(r, 30)); try { await warmUp([...R.jobs(), ...studio().jobs()], k => SP.progress(6 + k * 90)); } catch (e) { console.error(e); }
  App.boot(R); window.JERBOA = { App, R, WEAPONS, COSTUMES, THEMES, HUD, WPN, miss: () => MISS || (MISS = new Set()), Settings, _t, icon, Forge, Roster, GRAVES, Snap, studio, Game, genMap, Rig, THREE, actorLight, PROPS, drawFar, makeProp, heroView, Snd, STYLES, Aim, PT, get Net() { return Net; }, Srv };
  const fps = document.getElementById('fps'); fps.hidden = !Settings.fps; let last = performance.now(), avg = .016, cool = R.mobile ? 1 : 5, fN = 0, fT = 0; // دقة ديناميكية: تنخفض تلقائيًا إن بطؤ الجهاز
  // Measure sustained gameplay load only. Restore quality slowly after recovery.
  let slow=0,fast=0;
  function mobileBudget(dt){
    if(document.hidden||App.loading||mapJobs||!App.game){slow=fast=0;avg=.016;cool=1;return}
    avg+=(dt-avg)*.08;
    if((cool-=dt)>0)return;
    slow=avg>.021?slow+dt:0;
    fast=avg<.018?fast+dt:0;
    const prev=R.pressure;
    if(slow>(avg > .03 ? .36 : .85))R.pressure=Math.min(3,prev+1);
    else if(fast>5)R.pressure=Math.max(0,prev-1);
    if(prev!==R.pressure){
      R.dyn=[1,1,.91,.82][R.pressure];
      R.resize();slow=fast=0;cool=1.2;avg=.017;
    }
  }
  const loop = n => { const dt = Math.min(.1, (n - last) / 1000); fT += (n - last) / 1000; last = n; if (++fN && fT > .5) { if (!fps.hidden) fps.textContent = Math.round(fN / fT) + ' FPS'; fN = fT = 0; } if (!window.__stop) { App.frame(dt); if(R.mobile)mobileBudget(dt); else if (document.hidden || App.loading || mapJobs) cool = Math.max(cool, 2.5); else { avg = avg * .97 + Math.min(dt, .1) * .03; if ((cool -= dt) < 0) { cool = R.mobile ? 1.5 : 3; const d = R.dyn || 1; if (avg > .023 && R.pass.ss > 1) { R.pass.setSS(1); R.resize(); avg = .018; } else if (avg > .032 && d > .8) { R.dyn = Math.max(.8, d - .1); R.resize(); avg = .02;
        } else if (avg < .019 && d < 1) {
          R.dyn = Math.min(1, d + .05);
          R.resize();
          avg = .021; } } } } requestAnimationFrame(loop); }; requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden) App.pause(true); const c = Snd.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
  if (!SP.over) { await SP.intro; await SP.end(); }
})();
