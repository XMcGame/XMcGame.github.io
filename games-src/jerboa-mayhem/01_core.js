// ===== أدوات عامة =====
const TAU = Math.PI * 2, INK = '#2a1828';
const IN_WORKER = typeof document === 'undefined', SELF = !IN_WORKER && document.currentScript ? document.currentScript.textContent : ''; // نص اللعبة نفسه يعمل داخل الخيوط الخلفية
const W = 2600, H = 1300; // أبعاد العالم
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// عشوائية المعركة نفسها: مولّد واحد له حالة تُنقل بين الأجهزة. أما المؤثرات البصرية فتستعمل rnd العادية
class SimRng { constructor(s) { this.s = s | 0; } next() { this.s = this.s + 0x6D2B79F5 | 0; const s = this.s; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; } }
let SR = new SimRng(1);
const grnd = (a = 1, b) => b === undefined ? SR.next() * a : a + SR.next() * (b - a), gri = (a, b) => Math.floor(grnd(a, b + 1)), gpick = a => a[Math.floor(SR.next() * a.length)], gshuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = gri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
const _rgb = new Map();
function hex(h) { let v = _rgb.get(h); if (!v) { if (h[0] === '#') { let q = h; if (h.length === 4) q = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; const n = parseInt(q.slice(1), 16); v = [n >> 16, n >> 8 & 255, n & 255]; } else v = h.match(/[\d.]+/g).slice(0, 3).map(Number); if (_rgb.size > 6000) _rgb.clear(); _rgb.set(h, v); } return v; }
function shade(h, k) { const c = hex(h).map(v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)); return `rgb(${c})`; }
function rgba(h, a) { return `rgba(${hex(h)},${a})`; }
const Store = { // التخزين المحلي، مع نسخة احتياطية في سجل التبويب تنجو من إعادة التحميل
  bak() { try { return history.state && history.state.jb || {}; } catch (e) { return {}; } },
  get(k, d) { let v = null; try { v = localStorage.getItem('jerboa.' + k); } catch (e) { /* تخزين غير متاح */ } if (v === null) v = this.bak()[k] || null; try { return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { const s = JSON.stringify(v); try { localStorage.setItem('jerboa.' + k, s); } catch (e) { /* تخزين غير متاح */ } try { history.replaceState({ ...(history.state || {}), jb: { ...this.bak(), [k]: s } }, ''); } catch (e) { /* سجل التبويب غير متاح */ } }
};
const Settings = Object.assign({ sfx: .8, music: .45, shake: true, quality: 'high', blood: true, lang: 'ar', fps: false, mute: false }, Store.get('settings', {}));

let RS = 2; const setRS = () => { RS = { low: 1.4, mid: 1.65 }[Settings.quality] || 2; }; setRS(); // دقة رسم الأرض

// ----- رسم متجهي مختصر: شكل معبأ بحد حبري -----
// مسجّل حدود الشكل: يعطي كل شكل تدرّج ضوء من أعلى اليسار وظلًا بنفسجيًا باردًا أسفله
const Probe = { x0: 0, y0: 0, x1: 0, y1: 0, r() { this.x0 = this.y0 = 1e9; this.x1 = this.y1 = -1e9; }, p(x, y) { if (x < this.x0) this.x0 = x; if (x > this.x1) this.x1 = x; if (y < this.y0) this.y0 = y; if (y > this.y1) this.y1 = y; }, moveTo(x, y) { this.p(x, y); }, lineTo(x, y) { this.p(x, y); }, quadraticCurveTo(a, b, x, y) { this.p((a + x) / 2, (b + y) / 2); this.p(x, y); }, bezierCurveTo(a, b, c, d, x, y) { this.p((a + c) / 2, (b + d) / 2); this.p(x, y); }, rect(x, y, w, h) { this.p(x, y); this.p(x + w, y + h); }, roundRect(x, y, w, h) { this.rect(x, y, w, h); }, arc(x, y, r) { this.p(x - r, y - r); this.p(x + r, y + r); }, ellipse(x, y, a, b) { this.p(x - a, y - b); this.p(x + a, y + b); }, closePath() { } };
const _tone = new Map();
function tones(f) { let t = _tone.get(f); if (!t) { const v = hex(f), m = (k, g, b) => `rgb(${clamp(Math.round(v[0] * k), 0, 255)},${clamp(Math.round(v[1] * g), 0, 255)},${clamp(Math.round(v[2] * b), 0, 255)})`; t = [`rgb(${Math.round(v[0] + (255 - v[0]) * .3)},${Math.round(v[1] + (250 - v[1]) * .26)},${Math.round(v[2] + (225 - v[2]) * .2)})`, m(1, 1, 1), m(.7, .64, .76), v[0] + v[1] + v[2]]; if (_tone.size > 4000) _tone.clear(); _tone.set(f, t); } return t; }
function volume(c, path, fill) {
  if (typeof fill !== 'string' || fill === INK || !(fill[0] === '#' || fill.startsWith('rgb('))) return fill; const t = tones(fill); if (t[3] < 130) return fill; let b = path.bb; if (!b) { Probe.r(); path(Probe); b = [Probe.x0, Probe.y0, Probe.x1 - Probe.x0, Probe.y1 - Probe.y0]; }
  const w = b[2], h = b[3]; if (Math.max(w, h) < 3.5 || !(w < 1e5)) return fill; const g = c.createLinearGradient(b[0] + w * .36, b[1], b[0] + w * .64, b[1] + h); g.addColorStop(0, t[0]); g.addColorStop(.42, t[1]); g.addColorStop(1, t[2]); return g;
}
function sh(c, path, fill, lw = 2, stroke = INK) {
  c.beginPath(); path(c);
  if (fill) { c.fillStyle = volume(c, path, fill); c.fill(); }
  if (lw) { c.strokeStyle = stroke; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
}
const BB = (f, x, y, w, h) => { f.bb = [x, y, w, h]; return f; };
const RR = (x, y, w, h, r = 3) => BB(c => c.roundRect(x, y, w, h, r), x, y, w, h);
const BX = (x, y, w, h) => BB(c => c.rect(x, y, w, h), x, y, w, h);
const EL = (x, y, rx, ry = rx, a = 0, s = 0, e = TAU) => BB(c => c.ellipse(x, y, rx, ry, a, s, e), x - rx, y - ry, rx * 2, ry * 2);
const PL = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); };
const LN = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); };
const QC = (...p) => c => { c.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 4) c.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]); };
function clipDo(c, path, fn) { c.save(); c.beginPath(); path(c); c.clip(); fn(c); c.restore(); }
function vgrad(c, y0, y1, ...cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; }

function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
