// ===== الاستوديو: يصوّر المجسمات في لوحات القوائم والأيقونات وقطع الأثاث =====
class Studio {
  constructor() {
    this.cv = document.createElement('canvas'); this.gl = new THREE.WebGLRenderer({ canvas: this.cv, alpha: true, antialias: false, premultipliedAlpha: true }); this.gl.outputColorSpace = THREE.LinearSRGBColorSpace; this.gl.autoClear = false; this.gl.setPixelRatio(1); this.w = this.h = 0; this.t = 0; this.icons = {}; this.live = this.kit(matchMedia('(pointer:coarse)').matches ? {ms:0,ao:10,sh:12} : {ms:4}); this.fine = null;
  }
  // عدّة تصوير: المعاينات الحية بتنعيم الحواف، والقطع الثابتة (الخرائط والأيقونات) بدقة مضاعفة ثم تصغير
  kit(o) {
    const pass = new ActorPass(this.gl, { ao: 26, sh: 30, ...o }), sc = new THREE.Scene(), g = quadGeo(0, 0, 1, 1); g.attributes.position.array.set([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]); const pc = pass.comp, m = new THREE.ShaderMaterial({ ...PREM, defines: pc.defines, uniforms: pc.uniforms, fragmentShader: pc.fragmentShader }); m.vertexShader = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }'; const q = new THREE.Mesh(g, m); q.frustumCulled = false; sc.add(q); return { pass, stage: new Stage(pass, 1), sc, uv: g.attributes.uv, k: pass.ss, w: 0, h: 0, fit(w, h) { if (w > this.w || h > this.h) { this.w = Math.max(w, this.w); this.h = Math.max(h, this.h); pass.size(this.w, this.h); } }, port(w, h, W2, H2) { const R = pass.rt, k = this.k; R.viewport.set(0, 0, w * k, h * k); R.scissor.set(0, 0, W2 * k, H2 * k); R.scissorTest = true; const a = w / this.w, b = h / this.h; this.uv.array.set([0, 0, a, 0, a, b, 0, b]); this.uv.needsUpdate = true; }, free() { pass.rt.dispose(); this.w = this.h = 0; } };
  }
  best() { return Settings.quality === 'low' ? this.live : this.fine || (this.fine = this.kit({ ms: 0, ss: 2 })); }
  jobs() { const Z = this.live, F = this.best(); return [[this.gl, Z.pass.warm(), Z.pass.cam], [this.gl, Z.sc, Z.pass.cam], [this.gl, F.sc, F.pass.cam]]; }
  forget(g) { this.live.stage.forget(g); if (this.fine) this.fine.stage.forget(g); }
  // views: [{ cv, w, h, s, x, y, draw(stage), lw, shw }] حيث (x,y) النقطة العليا اليسرى بوحدات العالم وs بكسل لكل وحدة
  shoot(views, dt = 0, Z = this.live) {
    views = views.filter(v => v.w > 1 && v.h > 1); if (!views.length) return; this.t += dt; const mw = Math.max(...views.map(v => v.w)), MW = Math.max(mw, 1536); let X = 0, Y = 0, rh = 0, W0 = 0; for (const v of views) { if (X + v.w > MW) { X = 0; Y += rh; rh = 0; } v.X = X; v.Y = Y; X += v.w; W0 = Math.max(W0, X); rh = Math.max(rh, v.h); } const H0 = Y + rh, rw = mw, rhh = Math.max(...views.map(v => v.h)), g = this.gl;
    if (W0 > this.w || H0 > this.h) { this.w = Math.max(this.w, W0); this.h = Math.max(this.h, H0); g.setSize(this.w, this.h, false); } Z.fit(rw, rhh); const P = Z.pass, U = P.comp.uniforms;
    g.setRenderTarget(null); g.setViewport(0, 0, this.w, this.h); g.setClearColor(0, 0); g.clear();
    P.light(DEFL); U.aoK.value = .45; U.shK.value = .7; for (const v of views) { const S0 = Z.stage; S0.begin(this.t); v.draw(S0); S0.end(); Object.assign(P.cam, { left: v.x, right: v.x + v.w / v.s, top: v.y, bottom: v.y + v.h / v.s }); P.cam.updateProjectionMatrix(); P.U.uT.value = this.t; Z.port(v.w, v.h, Math.min(Z.w, v.w + 30), Math.min(Z.h, v.h + 30)); P.render(v.w); U.lw.value = (v.lw ?? clamp(v.s * .75, 1, 2.6)) * Z.k; U.shw.value = (v.shw ?? clamp(v.s * 2.2, 0, 9)) * Z.k; g.setRenderTarget(null); g.setViewport(v.X, this.h - v.Y - v.h, v.w, v.h); g.setScissor(v.X, this.h - v.Y - v.h, v.w, v.h); g.setScissorTest(true); g.render(Z.sc, P.cam); g.setScissorTest(false); }
    for (const v of views) if (v.cv) { const c = v.cv.getContext('2d'), CW = v.W || v.w, CH2 = v.H || v.h; if (v.cv.width !== CW) v.cv.width = CW; if (v.cv.height !== CH2) v.cv.height = CH2; c.setTransform(1, 0, 0, 1, 0, 0); if (!v.W || v.first) c.clearRect(0, 0, CW, CH2); c.drawImage(this.cv, v.X, v.Y, v.w, v.h, v.tx || 0, v.ty || 0, v.w, v.h); }
  }
  // يرسم قائمة مجسمات على لوحة كبيرة بلاطةً بلاطة. العنصر: { id|geo, x, y, z, m, c, hole, k }
  layer(...a) { for (const _ of this.layerG(...a)); }
  *layerG(ctx, list, rs, w, h, L, o = {}) { // مولّد: بلاطة في كل خطوة حتى لا تتجمد الصفحة
    const Z = rs >= 1.3 && !o.fast ? this.best() : this.live, T = 1024, M = 44, S = T + M * 2, g = this.gl, P = Z.pass, U = P.comp.uniforms, v = new THREE.Vector3(), I4 = new THREE.Matrix4();
    for (const q of list) { const G = q.geo || (q.id[1] === ':' ? Forge.now(q.id).geo : modelGeo(q.id)), b = G.boundingBox, k = q.k || 1; let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z); if (q.m) v.applyMatrix4(q.m); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); } q.b = [q.x + x0 * k - 4, q.y - y1 * k - 4, q.x + x1 * k + 4, q.y - y0 * k + 4]; } yield;
    for (let ty = 0; ty < h; ty += T) for (let tx = 0; tx < w; tx += T) {
      const X0 = (tx - M) / rs, Y0 = (ty - M) / rs, X1 = X0 + S / rs, Y1 = Y0 + S / rs, vis = list.filter(q => q.b[2] > X0 && q.b[0] < X1 && q.b[3] > Y0 && q.b[1] < Y1); if (!vis.length) continue;
      if (this.w < S || this.h < S) { this.w = Math.max(S, this.w); this.h = Math.max(S, this.h); g.setSize(this.w, this.h, false); } Z.fit(S, S); P.light(L); U.aoK.value = .85; U.shK.value = .9; U.lw.value = (o.lw ?? clamp(rs * .62, .8, 1.5)) * Z.k; U.shw.value = 0;
      const S0 = Z.stage; S0.begin(1.7); vis.forEach((q, i) => { const m = S0.model(q.geo || q.id, q.x, q.y, q.z || 0, null, q.hid ?? 1 + i % 56), u = m.material.uniforms; S0.pose(m, q.geo ? '' : q.id, q.m || I4, null); u.uM.value.w = q.k || 1; if (q.c) { const c = typeof q.c === 'string' ? hex(q.c) : q.c; u.uTeam.value.set(c[0] / 255, c[1] / 255, c[2] / 255); } for (let j = 0; j < 4; j++) { const e = q.hole && q.hole[j]; u.uHole.value[j].set(e ? e[0] : 0, e ? e[1] : 0, e ? e[2] : 0, e ? e[3] : 0); } }); S0.end();
      Object.assign(P.cam, { left: X0, right: X1, top: Y0, bottom: Y1 }); P.cam.updateProjectionMatrix(); Z.port(S, S, S, S); P.render(S); const oy = this.h - S, show = () => { g.setRenderTarget(null); g.setViewport(0, oy, S, S); g.setClearColor(0, 0); g.clear(); g.render(Z.sc, P.cam); }; show(); ctx.drawImage(this.cv, M, M, T, T, tx, ty, T, T); if (o.nc) { U.nrm.value = 1; show(); U.nrm.value = 0; const q = o.nk; o.nc.drawImage(this.cv, M, M, T, T, tx * q, ty * q, T * q, T * q); }
      P.light(DEFL); yield;
    }
    if (Z === this.fine) Z.free();
  }
  // لوحة قطعة واحدة: تعيد { cv, ax, ay } بنقطة ارتكازها
  sprite(id, rs, c, m) { const key = 's' + id + rs + (c || ''); if (this.icons[key]) return this.icons[key]; const b = Forge.now(id).geo.boundingBox, w = Math.ceil((b.max.x - b.min.x + 12) * rs), h = Math.ceil((b.max.y - b.min.y + 12) * rs), cv = mkCanvas(w, h); this.shoot([{ cv, w, h, s: rs, x: b.min.x - 6, y: -b.max.y - 6, lw: clamp(rs * .62, .8, 1.5), shw: 0, draw: S0 => { const q = S0.model(id, 0, 0, 0, m || new THREE.Matrix4(), 1); q.material.uniforms.uM.value.w = 1; if (c) { const k = hex(c); q.material.uniforms.uTeam.value.set(k[0] / 255, k[1] / 255, k[2] / 255); } } }], 0, this.best()); return this.icons[key] = { cv, ax: (6 - b.min.x) * rs, ay: (b.max.y + 6) * rs }; }
  // أيقونة سلاح أو قبر: تُرسم مرة وتُحفظ
  icon(id, px = 160, color) {
    const key = id + (color || ''), k = this.icons[key]; if (k) return k; const g = modelGeo(id), b = g.boundingBox, c = new THREE.Vector3(), cv = mkCanvas(px, px); b.getCenter(c); const ex = b.max.x - b.min.x, ey = b.max.y - b.min.y, long = ex > 1.45 * ey, M = new THREE.Matrix4().makeRotationZ(long ? .62 : 0).multiply(new THREE.Matrix4().makeRotationX(.3)).multiply(new THREE.Matrix4().makeRotationY(-.46)); const v = new THREE.Vector3(); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const P = g.attributes.position; for (let i = 0; i < P.count; i += 3) { v.fromBufferAttribute(P, i).sub(c).applyMatrix4(M); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    const s = px * .84 / Math.max(x1 - x0, y1 - y0) / SCL; M.multiply(new THREE.Matrix4().makeTranslation(-c.x, -c.y, -c.z)); this.shoot([{ cv, w: px, h: px, s, x: -px / 2 / s, y: -px / 2 / s, lw: px / 90, shw: px / 40, draw: S0 => { const m = S0.model(id, -(x0 + x1) / 2 * SCL, (y0 + y1) / 2 * SCL, 0, null, 1); S0.pose(m, id, M, null); if (color) { const q = hex(color); m.material.uniforms.uTeam.value.set(q[0] / 255, q[1] / 255, q[2] / 255); } } }], 0, this.best()); return this.icons[key] = cv;
  }
}
const DEFL = { uKey: [-.5, .6, .62], uLit: [1.24, 1.14, .98], uShd: [.60, .48, .64], uRim: [1.3, 1.1, .8], uSky: [.62, .78, 1], uGnd: [.7, .45, .35] };
let ST = null; const studio = () => ST || (ST = new Studio());
function icon(cv, w, color) { const k = studio().icon(typeof w === 'string' ? w : w.id, Math.max(128, cv.width), color), c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(k, 0, 0, cv.width, cv.height); }
// معاينة بطل: o = { costume, color, weapon, aim, cheer, s, cx, cy, dir, lod }
function heroView(cv, rig, o, dt, px) {
  const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return null; const d = px || clamp(devicePixelRatio || 1, 1.6, 2), W2 = Math.round(w * d), H2 = Math.round(h * d), s = (o.s || h / 62) * d; const q = o.h || (o.h = { x: 0, y: 0, vx: 0, vy: 0, ground: true, hp: 100 }); q.dir = o.dir || 1; q.color = o.color; q.costume = o.costume; q.weapon = o.weapon || null; q.active = !!o.weapon; q.aim = o.aim ?? -.25; q.cheer = o.cheer; q.look = o.look || null; q.dying = false; rig.update(q, dt);
  return { cv, w: W2, h: H2, s, x: -(o.cx ?? .5) * W2 / s, y: 12 - (o.cy ?? .9) * H2 / s, lw: clamp(s * .7, 1, 2.8), draw: S0 => { S0.hero(q, rig, 0, o.lod ?? 1); if (o.more) o.more(S0); } };
}
