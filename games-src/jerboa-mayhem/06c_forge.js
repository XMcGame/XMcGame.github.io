// ===== مصنع المجسمات: ينحت الأزياء والأسلحة والأثاث في خيوط خلفية فلا تتجمد اللعبة =====
function* forge(key) { const [k, a, b] = key.split(':'); if (k === 'o') { const O = new Outfit(); COSTUMES[+a].make(O); return yield* O.run(LODK[+b]); } yield; return { geo: k === 'p' ? makeProp(a) : makeModel(a) }; }
const Forge = {
  done: new Map(), wait: new Map(), q: [], ws: [], ok: false, cur: null,
  init() {
    if (this.on) return; this.on = true; if (!SELF || typeof Worker === 'undefined') return; const n = clamp((navigator.hardwareConcurrency || 4) - 1, 1, matchMedia('(pointer:coarse)').matches ? 2 : 4); let u; try { u = URL.createObjectURL(new Blob([SELF], { type: 'text/javascript' })); } catch (e) { return; }
    for (let i = 0; i < n; i++) try { const w = new Worker(u), s = { w, job: null, up: false }; w.onmessage = e => { const m = e.data; if (m.hi) { s.up = true; if (!this.ok) { this.ok = true; if (this.cur) { this.q.push(this.cur.w); this.cur = null; } } } else { s.job = null; s.sent=0; if (m.err) { console.warn(m.err); this.now(m.key); } else this.finish(m.key, m.data); } this.kick(); }; w.onerror = e => { e.preventDefault && e.preventDefault(); this.ws = this.ws.filter(q => q !== s); if (s.job) this.q.push(s.job); if (!this.ws.length) this.ok = false; }; this.ws.push(s); } catch (e) { break; }
  },
  want(key, pr = 1) { if (this.done.has(key)) return Promise.resolve(this.done.get(key)); let w = this.wait.get(key); if (!w) { w = { key, pr }; w.prom = new Promise(r => w.res = r); this.wait.set(key, w); this.q.push(w); } else w.pr = Math.max(w.pr, pr); this.kick(); return w.prom; },
  next() { if (!this.q.length) return null; let b = 0; for (let i = 1; i < this.q.length; i++) if (this.q[i].pr > this.q[b].pr) b = i; return this.q.splice(b, 1)[0]; },
  kick() { if (this.ok) for (const s of this.ws) if (s.up && !s.job && this.q.length) { s.job = this.next(); s.sent=performance.now(); s.w.postMessage(s.job.key); } },
  // بديل على الخيط الرئيسي بشرائح زمنية قصيرة إن لم تتوفر الخيوط
  recover(){
    const now=performance.now();
    for(const slot of this.ws.slice()){
      if(!slot.job || now-slot.sent<18000)continue;
      slot.w.terminate();
      this.ws=this.ws.filter(w=>w!==slot);
      if(!this.done.has(slot.job.key))this.q.push(slot.job);
    }
    this.ok=this.ws.some(slot=>slot.up);
    this.kick();
  },
  pump(ms = 7) { if (this.ok || !this.on) return; const t = performance.now(); while (performance.now() - t < ms) { if (!this.cur) { const w = this.next(); if (!w) return; this.cur = { w, g: forge(w.key) }; } const r = this.cur.g.next(); if (r.done) { const k = this.cur.w.key; this.cur = null; this.finish(k, r.value); } } },
  finish(key, d) { if (this.done.has(key)) return; const v = { geo: unpackGeo(d.geo), glass: d.glass ? unpackGeo(d.glass) : null, strips: d.strips }; this.done.set(key, v); const w = this.wait.get(key); this.wait.delete(key); if (w) w.res(v); },
  now(key) { let v = this.done.get(key); if (v) return v; const g = forge(key); let r; do r = g.next(); while (!r.done); this.q = this.q.filter(w => w.key !== key); this.finish(key, r.value); return this.done.get(key); },
  get(key, pr = 2) { const v = this.done.get(key); if (v) return v; this.want(key, pr); return null; }
};
const outfit = (i, lod = 1) => Forge.get('o:' + i + ':' + lod) || Forge.done.get('o:' + i + ':1') || Forge.done.get('o:' + i + ':2') || Forge.done.get('o:' + i + ':0') || null;
const modelGeo = id => Forge.now('m:' + (MALIAS[id] || id)).geo;
if (IN_WORKER) { self.onmessage = e => { const key = e.data; try { const g = forge(key); let r; do r = g.next(); while (!r.done); const tr = []; for (const k of ['geo', 'glass']) if (r.value[k]) for (const q in r.value[k]) if (r.value[k][q].buffer) tr.push(r.value[k][q].buffer); self.postMessage({ key, data: r.value }, tr); } catch (x) { self.postMessage({ key, err: String(x && x.stack || x) }); } }; self.postMessage({ hi: 1 }); }
