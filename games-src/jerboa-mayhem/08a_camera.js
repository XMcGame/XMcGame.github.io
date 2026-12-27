// ===== الكاميرا: نوابض حرجة التخميد لا تتأثر بعدد الإطارات، ومخرج يصوّر كل طلقة حتى أثرها ثم يعود إلى صاحب الدور =====
// نوع المشهد لكل سلاح: fly متابعة المقذوف، sky من السماء، gun طلقة مباشرة، hit قتال قريب، wide مشهد واسع، run يبقى مع الجندي الهارب
const CINE = { fan:'gun', breach:'gun', ram:'hit', upper:'hit', skyline:'sky', skydrill:'sky', shotgun: 'gun', gatling: 'gun', sniper: 'gun', laser: 'gun', flamer: 'hit', mallet: 'hit', whirl: 'hit', katana: 'hit', glove: 'hit', piano: 'sky', meteor: 'sky', balloons: 'sky', bolt: 'sky', quake: 'wide', works: 'run', mine: 'run', turret: 0, carpet: 0 };
class Camera {
  constructor(g) { Object.assign(this, { g, x: W / 2, y: 760, z: .6, vx: 0, vy: 0, vlz: 0, man: 0, mz: 0, tx: 0, ty: 0, tg: 0, ho: null, ax: 0, ay: 0, la: 0, trk: null, tk: 0, n: 0, hit: null, base: 1, st: 0, cine: null, fresh: 0 }); }
  // نابض: يصل إلى الهدف خلال s ثانية تقريبًا بلا تجاوز ولا اهتزاز
  damp(k, to, s, dt) { const w = 2 / s, x = w * dt, e = 1 / (1 + x + .48 * x * x + .235 * x * x * x), v = 'v' + k, d = this[k] - to, q = (this[v] + w * d) * dt; this[v] = (this[v] - w * q) * e; this[k] = to + (d + q) * e; }
  punch(k) { this.pz = (this.pz || 0) + k; }
  frame(P, pad, zmin, zmax) { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const p of P) { a = Math.min(a, p.x); b = Math.max(b, p.x); c = Math.min(c, p.y); d = Math.max(d, p.y); } const R = this.g.R; return { x: (a + b) / 2, y: (c + d) / 2, z: clamp(Math.min(R.w / (b - a + pad * 2), R.h / (d - c + pad * 1.7)), zmin, zmax) }; }
  // ---------- أوامر المعركة ----------
  // دور جديد: اترك كل لقطة سابقة واذهب مباشرة إلى صاحب الدور
  turn(h) { this.cine = this.trk = this.hit = null; this.man = this.mz = this.tg = 0; this.g.hold = this.g.focus = null; this.ho = h; this.ax = h.x; this.ay = h.y; this.la = 0; this.fresh = 1.1; }
  shot(w, h, o) { if (!w || !h) return; const k = w.id in CINE ? CINE[w.id] : w.kind === 'util' ? 0 : 'fly'; if (!k) return; const c = this.cine; if (c && c.id === w.id && c.h === h && c.k === 'gun') { c.done = 1; return; } this.cine = Object.assign({ id: w.id, k, h, t: 0, q: 0, a: h.aim, done: 1 }, o); this.man = 0; this.trk = null; }
  // نقطة إصابة طلقة مباشرة: يظهر المطلق والهدف معًا
  impact(x, y, hero) { const g = this.g, h = g.act; if (!h || !g.wpn && !g.burst) return; let c = this.cine; if (!c || c.k !== 'gun' || c.h !== h) c = this.cine = { id: g.wpn ? g.wpn.id : 'gatling', k: 'gun', h, t: 0, q: 0, a: h.aim, done: 0 }; c.x = x; c.y = y; c.t = Math.min(c.t, .25); c.q = 0; c.hero = hero || null; this.man = 0; }
  // تخطي المشهد: ارجع إلى صاحب الدور فورًا
  skip() { if (!this.cine && !this.g.hold && !this.g.focus) return false; this.cine = null; this.g.hold = this.g.focus = null; this.trk = null; this.fresh = .7; this.off = this.g.time + 9; return true; }
  // ---------- المخرج ----------
  // أين سيقع المقذوف خلال الثانية القادمة؟
  predict(p) { const g = this.g; if (p.T.nograv || p.bore || p.roll || p.type === 'scarab' || p.g || p.on || p.stuck) return { x: p.x + (p.vx || 0) * .3, y: p.y + (p.vy || 0) * .3, t: 9 }; const q = { T: p.T, x: p.x, y: p.y, vx: p.vx, vy: p.vy }; for (let i = 1; i <= 27; i++) { if (ballStep(q, g.terr, g.wind, STEP * 2)) return { x: q.x, y: q.y, t: i * STEP * 2 }; } return { x: q.x, y: q.y, t: 9 }; }
  track(fly, base, fit, dt) {
    const g = this.g; let p = this.trk; if (!p || !fly.includes(p)) { p = this.trk = fly.find(q => q.steer) || fly[fly.length - 1]; this.tk = 0; this.hit = null; } this.tk += dt; if (!this.hit || ++this.n % 3 === 0) this.hit = this.predict(p); const h = this.hit, sp = Math.hypot(p.vx || 0, p.vy || 0);
    const near = fly.filter(q => q.own === p.own && Math.abs(q.x - p.x) < 620 && Math.abs(q.y - p.y) < 460); let x, y, z;
    if (near.length > 1) { const f = this.frame(near, 190, Math.max(fit, base * .58), base * .98); x = f.x; y = f.y; z = f.z; }
    else { // الكادر يسبق المقذوف نحو نقطة سقوطه، ويتسع مع السرعة والارتفاع ثم يقترب قبيل الاصطدام
      x = lerp(p.x, h.x, .45); y = lerp(p.y, h.y, .4); const m = Math.min(g.R.w, g.R.h) / base * .25; x = clamp(x, p.x - m, p.x + m); y = clamp(y, p.y - m * .8, p.y + m * .8); const al = g.terr.ray(p.x, p.y, Math.PI / 2, 700, 14).d; z = base * clamp(1.24 - sp / 2700 - al / 4400, .74, 1.2); if (p.steer) z = base * .86; else if (h.t < .5) z = lerp(base * 1.36, z, h.t / .5); else if (p.fuse !== null && p.fuse < 1.2 && sp < 140) z = base * 1.34;
      // لحظة بطيئة قبيل إصابة خصم
      const c = this.cine; if (c && !c.sl && !g.net && h.t < .13 && sp > 200 && g.heroes.some(q => q.alive && q.hp > 0 && q.team !== c.h.team && Math.hypot(q.x - h.x, q.y - h.y) < 58)) { c.sl = 1; g.slow = Math.max(g.slow || 0, .42); } }
    return { x, y, z, s: lerp(.3, .13, smooth(this.tk / .4)), zs: .4, vx: p.vx || 0, vy: p.vy || 0 };
  }
  direct(c, fly, hv, base, fit, dt) {
    const g = this.g, h = c.h, R = g.R; c.t += dt; const own = fly.filter(p => p.own === h), hold = g.hold, vic = hv.filter(q => q !== h || !own.length).map(o => ({ x: o.x + clamp(o.vx, -500, 500) * .12, y: o.y + clamp(o.vy, -500, 500) * .08 })), busy = own.length || hold || g.focus || vic.length || g.flying(); c.q = busy && c.k !== 'gun' ? 0 : c.q + dt;
    if (c.k === 'gun') { const late = g.burst ? 9 : c.id === 'sniper' ? 1.05 : .75; if (c.t > late || c.x === undefined && c.q > .5) { if (!vic.length || c.t > 2.6) { this.end(); return null; } } if (c.x === undefined) return { x: h.x, y: h.y - 24, z: base * 1.1, s: .2, zs: .4 }; const P = [{ x: h.x, y: h.y - 14 }, { x: c.x, y: c.y }], f = this.frame(P.concat(vic), 150, Math.max(fit, base * .6), base * 1.08), wide = (Math.abs(h.x - c.x) + 300) * base * .6 > R.w; return wide ? { ...this.frame([{ x: c.x, y: c.y }].concat(vic), 230, base * .7, base * 1.08), s: .17, zs: .34 } : { ...f, s: .2, zs: .4 }; }
    // بعد الإصابة نبقى لحظات مع المصاب ثم نعود، حتى لو كان ما زال يتدحرج
    if (!own.length && (hold || vic.length)) c.ht = (c.ht || 0) + dt; if (c.q > .32 || c.t > 16 || c.ht > (g.fast ? 1 : hold && hold.t > .1 ? 3.2 : 2.3)) { this.end(); return null; }
    if (c.k === 'run' && !hold && !vic.length) return null;
    if (c.k === 'hit') { if (vic.length) return { ...this.frame(vic.concat(c.t < 1 ? [{ x: h.x, y: h.y }] : []), 170, Math.max(fit, base * .66), base * 1.24), s: .16, zs: .35 }; const d = c.id === 'flamer' ? 90 : 36; return { x: h.x + Math.cos(c.a) * d, y: h.y - 18, z: base * (c.id === 'flamer' ? 1.12 : 1.36), s: .2, zs: .3 }; }
    if (c.k === 'wide') return { x: h.x, y: h.y - 60, z: Math.max(fit, base * .64), s: .4, zs: .6 };
    if (c.k === 'sky') { // نصعد إلى السماء أولًا لنرى ما سيسقط، ثم ننزل معه
      const tx = c.x, ty = c.y; if (c.id === 'balloons') { const L = g.ships.filter(s => !s.got); if (L.length && !own.length) { const f = this.frame(L.slice(0, 4).map(s => ({ x: s.x, y: s.y })), 200, Math.max(fit, base * .6), base * .9); return { x: f.x + L[0].d * 60, y: f.y + 40, z: f.z, s: c.t < .6 ? .24 : .18, zs: .45, vx: L[0].d * 330 }; } if (own.length) { const f = this.frame(own.map(p => ({ x: p.x, y: p.y })).concat([{ x: tx, y: ty }]), 150, Math.max(fit, base * .58), base * .95); return { ...f, s: .2, zs: .4 }; } }
      else if (c.id === 'bolt' && g.pendBolt) { const k = smooth((c.t - .5) / .5); return { x: tx, y: lerp(ty - 330, ty - 110, k), z: base * lerp(.86, 1.02, k), s: .24, zs: .4 }; }
      else if (c.id === 'meteor' && (g.rain || own.length)) { const m = own[0]; if (!m || c.t < .7) return { x: tx, y: ty - 460, z: base * .8, s: .26, zs: .45 }; const k = smooth((c.t - .9) / .5); return { x: tx, y: lerp(ty - 460, ty - 70, k), z: base * lerp(.8, .74, k), s: .22, zs: .5 }; }
      else if (own.length) { const p = own[0]; return { x: p.x, y: p.y + (p.t < .8 ? 26 : 70), z: base * (p.t < .8 ? 1.16 : .98), s: p.t < .5 ? .22 : .1, zs: .4, vy: p.vy }; }
      if (!hold && !vic.length) return { x: tx, y: ty - 60, z: base * .95, s: .24, zs: .4 }; }
    if (hold && !(own.length && hold.a > .3)) { hold.a = (hold.a || 0) + dt; const P = vic.filter(o => Math.hypot(o.x - hold.x, o.y - hold.y) < 560); P.push(hold); const f = this.frame(P, 180, Math.max(fit, base * .62), base * (hold.t > 1 ? .92 : 1.3)); return { ...f, s: .2, zs: .36 }; }
    if (g.focus) return { x: g.focus.x, y: g.focus.y, z: base * (g.focus.z || .72), s: .32, zs: .5 };
    if (own.length) { if (c.t < .22) return { x: h.x + Math.cos(c.a) * 46, y: h.y - 16 + Math.sin(c.a) * 36, z: base * 1.3, s: .14, zs: .2 }; return this.track(own, base, fit, dt); }
    if (vic.length) return { ...this.frame(vic, 190, Math.max(fit, base * .62), base * 1.24), s: .16, zs: .4, vx: vic.length > 1 ? 0 : hv[0].vx, vy: vic.length > 1 ? 0 : hv[0].vy };
    return { x: this.x, y: this.y, z: this.z, s: .5, zs: .8 };
  }
  end() { this.cine = null; this.trk = null; this.g.hold = null; this.fresh = .8; }
  // صاحب الدور: تتحرك الكاميرا فقط حين يتحرك، فلا ينزاح المؤشر أثناء التصويب
  follow(h, base, fit, dt, tgt) {
    const g = this.g; if (this.ho !== h) { this.ho = h; this.ax = h.x; this.ay = h.y; this.la = 0; this.fresh = 1; } const air = h.rope || g.jet > 0 || h.fly || h.dig, mov = h.walking || !h.ground || air, dx = mov ? 12 : 64, dy = mov ? 14 : 50, rdy = g.phase === 'ready'; this.ax = clamp(this.ax, h.x - dx, h.x + dx); this.ay = clamp(this.ay, h.y - dy, h.y + dy); if (rdy) { this.ax = h.x; this.ay = h.y; } if (mov) this.la = lerp(this.la, clamp((h.vx || 0) * .5, -80, 80), 1 - Math.exp(-2.2 * dt));
    return { x: this.ax + this.la, y: this.ay - 34, z: Math.max(fit, base * (tgt ? .66 : rdy ? 1.26 : air ? .88 : 1)), s: this.fresh > 0 ? .24 : air ? .15 : mov ? .19 : .3, zs: rdy ? .5 : .6, vx: mov ? h.vx || 0 : 0, vy: mov && !h.ground ? (h.vy || 0) * .7 : 0 };
  }
  step(dt) {
    const g = this.g, R = g.R, h = g.act, fit = Math.max(R.w / (W + 500), R.h / (H + 380)), base = this.base = clamp(Math.min(R.w / 950, R.h / 560), fit, 2.2); if (dt <= 0) return this.view(0); this.fresh -= dt;
    if (g.hold && (g.hold.t -= dt) <= 0) g.hold = null; if (g.focus && (g.focus.t -= dt) <= 0) g.focus = null;
    const fly = g.proj.filter(p => !p.rest && !p.T.quiet && !(p.type === 'mine' && !(p.trig > 0))), hv = g.heroes.filter(q => q.alive && !q.ground && q.tumble && Math.hypot(q.vx, q.vy) > 60), live = g.phase === 'act' || g.phase === 'ready' || g.phase === 'retreat', tgt = g.phase === 'act' && g.local && g.wpn && g.wpn.kind === 'target' && !this.cine, off = (this.off || 0) > g.time && live;
    if (this.cine && g.phase !== 'act' && g.phase !== 'retreat' && g.phase !== 'settle') { const L = g.hold; this.end(); g.hold = L && L.L ? L : null; }
    let q; if (!fly.length) this.trk = null;
    if (g.phase === 'intro') q = { x: W / 2, y: 740, z: fit * 1.12, s: 1.2, zs: 1.2 };
    else if (g.phase === 'over') { const c = g.heroes.find(q => q.cheer && q.alive); this.cine = null; q = c ? { x: c.x, y: c.y - 40, z: base * 1.35, s: .8, zs: 1 } : { x: this.x, y: this.y, z: base * .8, s: 1, zs: 1 }; }
    else if (g.dy) q = { x: g.dy.x, y: g.dy.y - 30, z: base * 1.22, s: .3, zs: .5 };
    else if (this.cine) q = this.direct(this.cine, fly, hv, base, fit, dt);
    else if (g.hold && g.hold.L) { const L = g.hold.L, b = L[0], f = this.frame(L.flatMap(b => [{ x: b.x, y: b.y - 34 }, { x: b.x, y: b.gy + 20 }]), 130, Math.max(fit, base * .56), base * .96), m = Math.max(0, R.h / 2 / f.z - 120 / base); if (L.every(b => !b.chute)) g.hold.t = Math.min(g.hold.t, .3); q = { x: f.x, y: clamp(f.y, b.y - m, b.y + m), z: f.z, s: .3, zs: .55, vy: b.fast ? 0 : b.vy * .5 }; } // الصناديق ومكان هبوطها في كادر واحد
    else if (!off && !(g.phase === 'act' && g.local)) { // آثار متأخرة: برميل انفجر أو جندي ما زال يطير
      if (g.hold) q = { ...this.frame([g.hold].concat(hv.filter(o => Math.hypot(o.x - g.hold.x, o.y - g.hold.y) < 520)), 220, Math.max(fit, base * .62), base), s: .24, zs: .4 }; else if (g.focus) q = { x: g.focus.x, y: g.focus.y, z: base * (g.focus.z || .72), s: .34, zs: .5 }; else if (fly.length && !live) q = this.track(fly, base, fit, dt); else if (hv.length && (!live || hv.includes(h))) { const f = this.frame(hv, 230, Math.max(fit, base * .6), base * .95), m = hv[0]; q = { ...f, s: .2, zs: .45, vx: hv.length > 1 ? 0 : m.vx, vy: hv.length > 1 ? 0 : m.vy }; } }
    if (tgt) { if (!this.tg) { this.tg = 1; this.man = 1; this.tx = h.x; this.ty = h.y - 80; } const m = g.mouse; if (m.inside && !m.touch) { const e = 46, v = 760 * dt; if (m.x < e) this.tx -= v; if (m.x > R.w - e) this.tx += v; if (m.y < e) this.ty -= v; if (m.y > R.h - e) this.ty += v; } } else if (this.tg) { this.tg = 0; this.man = 0; this.fresh = .6; }
    if (!q && h && h.alive) q = this.follow(h, base, fit, dt, tgt);
    if (!q) q = { x: this.x, y: this.y, z: base, s: .5, zs: .6 };
    if (this.man && live && !this.cine) { q = { x: this.tx, y: this.ty, z: q.z, s: .1, zs: .3 }; if (h && g.local && (h.walking || h.rope || !h.ground) && !tgt) { this.man = 0; this.fresh = .6; } } if (this.mz && !this.cine) q.z = clamp(this.mz, fit, 3); this.tzNow = q.z;
    // التقريب بمقياس لوغاريتمي فيكون إحساسه متساويًا قربًا وبعدًا
    this.lz = Math.log(this.z); this.damp('lz', Math.log(q.z), this.mz && !this.cine ? .16 : q.zs, dt); this.pz = (this.pz || 0) * Math.exp(-7 * dt); this.z = Math.exp(this.lz);
    const hw = R.w / 2 / this.z, hh = R.h / 2 / this.z, cl = (v, a, b) => a > b ? (a + b) / 2 : clamp(v, a, b), lx = v => cl(v, -230 + hw, W + 230 - hw), ly = v => cl(v, -420 + hh, H + 40 - hh), qx = lx(q.x), qy = ly(q.y); if (this.man) { this.tx = qx; this.ty = qy; }
    // تعويض سرعة الهدف حتى لا تتأخر الكاميرا عنه
    this.damp('x', qx + (qx === q.x ? (q.vx || 0) * q.s : 0), q.s, dt); this.damp('y', qy + (qy === q.y ? (q.vy || 0) * q.s : 0), q.s, dt); const cx = lx(this.x), cy = ly(this.y); if (cx !== this.x) { this.x = cx; this.vx = 0; } if (cy !== this.y) { this.y = cy; this.vy = 0; }
    this.view(dt);
  }
  view(dt) { // اهتزاز الانفجار موجة ناعمة تخبو، لا قفزات عشوائية
    const g = this.g, v = g.R.view; g.shake *= Math.exp(-5 * dt); this.st += dt; const s = Settings.shake ? Math.min(16, g.shake) : 0, t = this.st; v.x = this.x + s * (Math.sin(t * 43) * .6 + Math.sin(t * 67 + 1.7) * .4); v.y = this.y + s * (Math.sin(t * 49 + .8) * .6 + Math.sin(t * 73 + 3.1) * .4); v.z = this.z * (1 + clamp(this.pz || 0, 0, .07));
  }
  cut(x, y) { this.x = x; this.y = y; this.vx = this.vy = 0; }
}
