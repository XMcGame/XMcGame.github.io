// ===== الأونلاين: الغرف، وتزامن المعركة =====
// من يملك الدور يلعبه على جهازه لحظيًا ويرسل أوامره خطوة بخطوة، والبقية يعيدون الأوامر نفسها على المحاكاة نفسها.
// وعند كل انتقال للدور تُرسل لقطة كاملة، فلا يتراكم أي اختلاف بين الأجهزة.
const rle = m => { const o = []; let v = 0, n = 0; const put = x => { while (x > 127) { o.push(x & 127 | 128); x >>>= 7; } o.push(x); }; for (let i = 0; i < m.length; i++) if (m[i] === v) n++; else { put(n); v = m[i]; n = 1; } put(n); return b64(Uint8Array.from(o)); };
const unrle = s => { const u = unb64(s), m = new Uint8Array(W * H); let i = 0, p = 0, v = 0; while (i < u.length && p < m.length) { let n = 0, k = 0, b; do { b = u[i++]; n |= (b & 127) << k; k += 7; } while (b & 128 && i < u.length); if (v) m.fill(1, p, p + n); p += n; v ^= 1; } return m; };
const NOSNAP = new Set(['acc', 'al', 'fr', 'fc', 'shake', 'slow', 'ff', 'paused', 'dead', 'over', 'demo', 'fast', 'dm', 'skip', 'keyAim', 'spH', 'lod', 'dim', 'time', 'px', 'py', 'pr', 'sx', 'sy', 'sr', 'pitch', 'show', 'max', 'costume', 'i']);
const flat = o => { const r = {}; for (const k in o) { const v = o[k]; if (!NOSNAP.has(k) && (typeof v === 'number' ? Number.isFinite(v) : typeof v === 'boolean')) r[k] = v; } return r; };
const unflat = (o, r) => { for (const k in o) if (!NOSNAP.has(k) && (typeof o[k] === 'number' || typeof o[k] === 'boolean') && !(k in r)) o[k] = typeof o[k] === 'number' ? 0 : false; for (const k in r) if (!NOSNAP.has(k)) o[k] = r[k]; };

// فريق بالاسم الافتراضي أو باسم مكرر يظهر باسم صاحبه، حتى يعرف الجميع من فاز
const seatName = (s, S) => s.kind !== 'bot' && s.nick && (/^(فريقي|my team)$/i.test(s.team.name.trim()) || S.filter(q => q.team.name === s.team.name).length > 1) ? s.nick : s.team.name;
class Session {
  constructor(net) { this.n = net; this.g = null; this.buf = []; this.out = []; this.hold = true; this.lead = net.L.host; this.gone = new Set(); this.hostId = net.L.host; this.hosts = new Set([net.L.host]); this.need = false; this.idle = 0; this.tx = 0; }
  mine(t) { return t.peer === this.n.id; }
  owner(t) { return t && t.ctrl === 'human' && t.peer && !this.gone.has(t.peer) ? t.peer : this.hostId; }
  get leading() { return this.lead === this.n.id; }
  get host() { return this.hostId === this.n.id; }
  // خروج لاعب أو انتقال الاستضافة: يُطبَّق في موضعه بين الأوامر، فيراه الجميع في اللحظة نفسها
  ev(q) { if (this.leading || !this.buf.length) this.now(q); else this.buf.push(q); }
  now(q) { if (q.G) this.gone.add(q.G); if (q.H) { this.hostId = q.H; this.hosts.add(q.H); } }
  // الأوامر تُقبل من صاحب الدور وحده، أو من المضيف إذا خرج صاحب الدور
  may(f) { return f === this.lead || this.gone.has(this.lead) && this.hosts.has(f); }
  step(g, d) {
    if (g.over) { g.acc += d; let n = 0; while (g.acc >= STEP && n++ < 12) { g.acc -= STEP; g.src = { b: 0 }; g.one(); } if (n > 11) g.acc = 0; return; } if (this.hold) return;
    // صاحب الدور خرج من الغرفة: يكمل المضيف مكانه ويصير فريقه بوتًا
    if (this.host && !this.leading && this.gone.has(this.lead) && !this.buf.length) { this.lead = this.n.id; g.acc = 0; }
    if (this.leading) {
      if (this.host && g.act && g.act.team.ctrl === 'human' && this.gone.has(g.act.team.peer)) g.qk = g.act.team.i;
      g.acc += d; let n = 0; while (g.acc >= STEP && n++ < 22) { g.acc -= STEP; const t = g.turnN; g.one(); this.push(g.C); if (g.turnN !== t) { this.turned(g); if (!this.leading) { g.acc = 0; break; } } if (g.over) break; } if (g.acc >= STEP) g.acc = 0; if (g.over) { this.flush(); this.fin = true; this.n.spread({ k: 's', s: { ...this.snap(g), fin: g.winner ? g.winner.i : -1 } }); this.n.ended(g); } else if (this.tx >= (this.n.srv ? 2 : this.n.direct ? 3 : 6)) this.flush(); this.idle = 0; return;
    }
    // التابع يحافظ على مخزون صغير من الأوامر، ويسرع قليلًا إذا تأخر
    const L = this.buf.length; if (!L) { this.idle += d; g.acc = Math.min(g.acc, STEP * .99); if (this.pre !== 1) this.pre = 1; return; } if (this.pre === 1) { if (L < 2 && !this.buf.some(q => q.S) && this.idle < .055) { this.idle += d; return; } this.pre = 0; } this.idle = 0;
    g.acc = Math.min(g.acc + d * (L > 120 ? 5 : L > 45 ? 2.4 : L > 10 ? 1.35 : L < 4 ? .8 : 1), STEP * 14); while (g.acc >= STEP && this.buf.length) { const q = this.buf.shift(); if (q.G || q.H) { this.now(q); continue; } if (q.f && !this.may(q.f)) continue; if (q.S) { this.apply(g, q.S); if (this.fin) return; if (this.leading) { g.acc = 0; g.keys = {}; return; } continue; } g.acc -= STEP; g.src = q; g.one(); if (g.over) return; }
  }
  // تجميع الأوامر: الخطوات المتطابقة تُضغط في عنصر واحد
  push(C) { this.tx++; const b = C.b | 0, only = Object.keys(C).every(k => k === 'b' || C[k] === undefined), l = this.out[this.out.length - 1]; if (only) { if (Array.isArray(l) && l[0] === b) l[1]++; else this.out.push([b, 1]); } else this.out.push(C); }
  flush() { if (!this.out.length) return; const l = this.out; this.out = []; this.tx = 0; this.n.spread({ k: 'c', l }); }
  turned(g) { this.flush(); const s = this.snap(g); this.lead = this.owner(g.act.team); this.n.spread({ k: 's', s, nx: this.lead }); }
  // وصول دفعة: المضيف يمررها للبقية بالترتيب نفسه
  rx(m, f) { if (m.k === 'c' && Array.isArray(m.l)) for (const q of m.l) { if (Array.isArray(q)) for (let i = 0, n = clamp(q[1] | 0, 0, 600); i < n; i++) this.buf.push({ b: q[0] | 0, f }); else if (q && typeof q === 'object') this.buf.push({ ...q, S: undefined, G: undefined, H: undefined, f }); } else if (m.k === 's' && m.s) this.buf.push({ S: m.s, f }); if (this.buf.length > 9000) this.buf.splice(0, this.buf.findIndex((q, i) => i > 3000 && q.S)); }
  snap(g) {
    const ix = h => g.heroes.indexOf(h), s = { g: flat(g), r: g.rng.s, act: ix(g.act), ph: g.phase, w: g.wpn && g.wpn.id, pool: g.pool || [], h: g.heroes.map(flat), t: g.teams.map(t => ({ ...flat(t), ammo: t.ammo, open: t.open, last: t.last, ctrl: t.ctrl })), th: g.things.map(b => ({ ...flat(b), kind: b.kind })), p: g.proj.map(p => ({ ...flat(p), type: p.type, o: ix(p.own) })), gas: g.gas.map(q => ({ ...flat(q), o: ix(q.own) })), sum: [g.terr.sum, g.terr.ops] };
    if (this.need && this.host) { this.need = false; s.m = rle(g.terr.m); } return s;
  }
  apply(g, s) {
    try {
      this.dev = Math.max(this.dev || 0, ...g.heroes.map((h, i) => { const q = s.h[i]; return !!h.alive !== !!q.alive ? 999 : q.alive ? Math.hypot(h.x - q.x, h.y - q.y) + Math.abs(h.hp - q.hp) : 0; }), Math.abs(g.tk - s.g.tk)); // أكبر اختلاف قبل المواءمة، للقياس
      const A = g.heroes[s.act]; unflat(g, s.g); g.rng.s = s.r; g.heroes.forEach((h, i) => { const al = h.alive; unflat(h, s.h[i]); if (!al && h.alive) h.dying = false; h.rope = h.dig = h.dash = null; if (h !== A) { h.weapon = null; h.firing = 0; } }); g.teams.forEach((t, i) => { const q = s.t[i]; t.ammo = q.ammo; t.open = q.open; t.last = q.last; t.ctrl = q.ctrl; for (const k of ['next', 'bonus', 'dmg', 'kills']) if (q[k] !== undefined) t[k] = q[k]; }); g.pool = s.pool; g.poolR = s.g.poolR;
      const same = (a, b, k) => a.length === b.length && a.every((x, i) => x[k] === b[i][k] && Math.abs(x.x - b[i].x) < .5 && Math.abs(x.y - b[i].y) < .5); if (!same(g.things, s.th, 'kind')) g.things = s.th.map(b => ({ ...b })); else g.things.forEach((b, i) => unflat(b, s.th[i])); if (!same(g.proj, s.p, 'type')) g.proj = s.p.map(q => { const p = mkProj(q.type, q.x, q.y, 0, 0, { own: g.heroes[q.o] }); unflat(p, q); return p; }); else g.proj.forEach((p, i) => unflat(p, s.p[i])); if (g.gas.length !== s.gas.length) g.gas = s.gas.map(q => ({ ...q, own: g.heroes[q.o] }));
      if (s.fin !== undefined) { this.fin = true; this.syncs = (this.syncs || 0) + 1; g.finish(g.teams[s.fin] || null); return this.n.ended(g); }
      if (g.act !== A || g.phase !== s.ph) { g.act = A; g.phase = s.ph; g.burst = g.stream = g.slash = g.punch = g.pend = g.pendBolt = g.rain = g.quake = null; g.ships = []; g.flames = []; g.charging = false; g.fired = false; g.cam.turn(A); if (g.ui) g.ui.turn(A, false); } g.wpn = s.w ? WPN[s.w] : null; A.weapon = g.wpn; if (g.ui) g.ui.weapon(g.wpn);
      if (s.m) { const m = unrle(s.m); g.R.fixMask(g.terr.m, m); g.terr.m = m; [g.terr.sum, g.terr.ops] = s.sum; } else if (s.sum[0] !== g.terr.sum || s.sum[1] !== g.terr.ops) { this.miss = (this.miss || 0) + 1; this.n.up({ k: 'need' }); }
      this.syncs = (this.syncs || 0) + 1;
    } catch (e) { console.warn('snap', e); } this.lead = this.owner(g.act.team);
  }
}

// الوضع بلا خادم: غرفة بين الأصدقاء برمز، بلا حسابات ولا مستويات
const NetP = {
  w: null, role: null, L: null, id: '', code: '', peers: new Map(), up: () => { }, s: null, st: 'off', chat: [], open: null,
  // ---------- الاتصال ----------
  async connect() { const url = (Store.get('netUrl', '') || '').trim(); if (this.w && this.w.ok && this.url === url) return this.w; if (this.w) this.w.close(); this.url = url; this.st = 'wait'; this.ui(); const w = this.w = new Wire(); this.id = w.id; try { await w.start(url); this.st = 'on'; } catch (e) { this.st = 'fail'; w.close(); if (this.w === w) this.w = null; this.ui(); throw e; } this.ui(); return w; },
  ui() { if (App.screen === 'online' || App.screen === 'room') App['r_' + App.screen](1); },
  get nick() { return (Store.get('nick', '') || '').trim().slice(0, 14) || _t('لاعب'); },
  // بيانات فريقي كما تُرسل للبقية
  pack(t) { return { name: Roster.title(t), names: Array.from({ length: 9 }, (_, i) => Roster.soldier(t, i)), cos: t.cos.slice(0, 9), color: t.color, grave: t.grave }; },
  // لا نثق بما يصل من الشبكة: كل حقل يُقص إلى المسموح
  clean(q) { q = q && typeof q === 'object' ? q : {}; const s = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, '').trim().slice(0, n), A = v => Array.isArray(v) ? v : []; return { name: s(q.name, 16) || _t('فريق بلا اسم'), names: Array.from({ length: 9 }, (_, i) => s(A(q.names)[i], 12) || NAMES[(i * 7 + 3) % NAMES.length][0]), cos: Array.from({ length: 9 }, (_, i) => clamp(A(q.cos)[i] | 0, 0, COSTUMES.length - 1)), color: clamp(q.color | 0, 0, TEAM_COL.length - 1), grave: GRAVES.some(g => g.id === q.grave) ? q.grave : 'slab' }; },
  text: (v, n = 120) => String(v ?? '').replace(/[\u0000-\u001f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, n),
  myTeam() { return Roster.get(Store.get('netTeam', '')) || Roster.list.find(t => !Roster.bot(t)) || Roster.list[0]; },
  // ---------- المضيف ----------
  async create() {
    const w = await this.connect(); this.reset(); this.role = 'host'; this.code = roomCode(); this.tag = await w.secret(this.code); const t = this.myTeam(); this.rid = t.id; this.L = { code: this.code, pub: false, host: w.id, st: 'lobby', seats: [{ id: w.id, kind: 'host', nick: this.nick, team: this.pack(t), rdy: 1 }], size: 4, rules: this.rules() }; w.sub(this.tag + '/h', (o, from, bus) => this.hostRx(o, from, bus));
    App.go('room');
  },
  rules() { const S = App.setup, F = S.mode === 'fast'; return { map: S.map, mode: S.mode, dmg: F ? S.fdmg : S.dmg, hp: F ? S.fhp : S.hp, turnTime: F ? 20 : S.time, crates: F ? 0 : S.crates, med: F ? 0 : S.med, tbox: F ? S.ftbox : S.tbox, kit: S.kit || 1, path: S.path ?? 1 }; },
  hostRx(o, from, bus) {
    let p = this.peers.get(from); if (!p) { if (!o || !o.hi || !this.L) return; const no = r => this.w.pub(this.tag + '/c/' + from, { no: r }, false, bus); if (o.hi.v !== NETC.v) return no('ver'); if (this.L.st !== 'lobby') return no('play'); if (this.L.seats.length >= 6) return no('full'); const link = new Link(this.w, from, this.tag + '/c/' + from, bus); p = { id: from, link }; this.peers.set(from, p); this.L.seats.push({ id: from, kind: 'peer', nick: this.text(o.hi.nick, 14) || _t('لاعب'), team: this.clean(o.hi.team), rdy: 0 }); this.tint(); link.on = m => this.hostMsg(p, m); link.onend = why => this.gone(p, why); link.onmode = () => this.ui(); this.note('{0} دخل الغرفة', this.seat(from).nick); this.lobby(); Snd.got(); return; }
    if (!o.hi) p.link.rx(o, bus); else if (p.link.r === 0) p.link.beat();
  },
  hostMsg(p, m) {
    const s = this.seat(p.id), S = this.s; if (!m || !s) return; if (m.k === 'team') { if (this.L.st === 'lobby') { s.team = this.clean(m.team); s.nick = this.text(m.nick, 14) || s.nick; s.rdy = 0; this.tint(); this.lobby(); } } else if (m.k === 'rdy') { s.rdy = m.v ? 1 : 0; this.lobby(); } else if (m.k === 'chat') this.say(s.nick, this.text(m.t), TEAM_COL[s.team.color], 1); else if (m.k === 'ok') { p.ok = 1; this.maybeGo(); } else if (m.k === 'need') { if (S) S.need = true; }
    else if ((m.k === 'c' || m.k === 's') && S && !S.gone.has(p.id)) { S.rx(m); S.lastFrom = p.id; S.heard = performance.now(); for (const q of this.peers.values()) if (q !== p) q.link.send(m); }
  },
  seat(id) { return this.L && this.L.seats.find(s => s.id === id); },
  tint() { const used = []; for (const s of this.L.seats) { let c = s.team.color; if (used.includes(c)) c = TEAM_COL.map((_, i) => i).find(i => !used.includes(i)); s.team.color = c; used.push(c); } },
  lobby() { if (this.role !== 'host') return; for (const s of this.L.seats) { const p = this.peers.get(s.id); s.ms = p ? Math.round(p.link.rtt) : 0; s.p2p = p ? p.link.mode === 'p2p' ? 1 : 0 : 1; } for (const p of this.peers.values()) p.link.send({ k: 'lobby', L: this.L }); this.ui(); },
  addBot() { const used = this.L.seats.map(s => s.team.name), b = shuffle(BOTS).find(b => !used.includes(b[0])) || BOTS[0]; if (this.L.seats.length > 5) return; const nm = namePool(); this.L.seats.push({ id: 'b' + uid(5), kind: 'bot', lv: b[1], nick: '', team: this.clean({ name: b[0], names: nm.slice(0, 9), cos: b[2], color: b[3], grave: b[4] }), rdy: 1 }); this.tint(); this.lobby(); },
  kick(id) { const s = this.seat(id); if (!s || s.kind === 'host') return; const p = this.peers.get(id); if (p) { p.link.send({ k: 'out' }); p.link.flush(); setTimeout(() => p.link.close(), 250); this.peers.delete(id); p.link.onend = null; } this.L.seats = this.L.seats.filter(q => q !== s); this.lobby(); },
  gone(p, why) { const s = this.seat(p.id), n = s ? s.nick : ''; this.peers.delete(p.id); if (this.L.st === 'lobby') { this.L.seats = this.L.seats.filter(q => q.id !== p.id); this.lobby(); } else if (this.s) { this.s.gone.add(p.id); this.L.seats = this.L.seats.filter(q => q.id !== p.id); this.maybeGo(); } this.note(this.L.st === 'lobby' ? '{0} غادر الغرفة' : 'خرج {0}، ويكمل البوت مكانه', n); },
  // يبدأ المضيف: يبني الأرض ويرسل قناعها، ثم ينتظر جاهزية الجميع
  async start() {
    const L = this.L; if (!L || L.st !== 'lobby' || L.seats.length < 2 || L.seats.some(s => !s.rdy)) return; L.st = 'load'; this.lobby(); L.rules = this.rules(); const R = L.rules, o = { ...R, map: R.map === 'rand' ? pick(Object.keys(THEMES)) : mapKey(R.map), seed: ri(1, 1e9), sim: ri(1, 1e9), sudden: 10, size: L.size, teams: L.seats.map(s => ({ peer: s.kind === 'bot' ? null : s.id, name: seatName(s, L.seats), nick: s.nick, ctrl: s.kind === 'bot' ? s.lv : 'human', color: TEAM_COL[s.team.color], cos: s.team.cos.slice(0, L.size), names: s.team.names.slice(0, L.size), size: L.size, grave: s.team.grave })) };
    this.opt = o; for (const p of this.peers.values()) p.ok = 0; this.s = new Session(this); await App.fightNet(o, null, g => { const m = rle(g.terr.m); for (const p of this.peers.values()) p.link.send({ k: 'start', o, m }); this.selfOk = 1; }); this.t0 = performance.now(); this.wt = setInterval(() => this.maybeGo(), 700); this.maybeGo();
  },
  maybeGo() { const S = this.s; if (this.role !== 'host' || !S || !S.hold || !S.g || !this.selfOk) return; const late = performance.now() - this.t0 > 45000, wait = [...this.peers.values()].filter(p => !p.ok); if (wait.length && !late) { App.netWait(_t('بانتظار {0}', wait.map(p => (this.seat(p.id) || {}).nick).join('، '))); return; } clearInterval(this.wt); for (const p of wait) this.kickPlay(p); this.L.st = 'play'; for (const p of this.peers.values()) p.link.send({ k: 'go' }); S.hold = false; App.netWait(''); },
  kickPlay(p) { this.s.gone.add(p.id); p.link.send({ k: 'out' }); p.link.flush(); const l = p.link; l.onend = null; setTimeout(() => l.close(), 300); this.peers.delete(p.id); this.L.seats = this.L.seats.filter(q => q.id !== p.id); },
  // ---------- المنضم ----------
  async join(code) {
    code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) throw new Error('code'); const w = await this.connect(); this.reset(); this.role = 'peer'; this.code = code; this.tag = await w.secret(code); const t = this.myTeam(); this.rid = t.id; const hi = { hi: { v: NETC.v, nick: this.nick, team: this.pack(t) } }; let link = null;
    await new Promise((ok, no) => { let n = 0; const tm = setInterval(() => { if (++n > 10) { stop(); no(new Error('none')); } else if (!link) w.pub(this.tag + '/h', hi); }, 1000), stop = () => clearInterval(tm); this.cancel = () => { stop(); no(new Error('cancel')); };
      w.sub(this.tag + '/c/' + w.id, (o, from, bus) => { if (!link) { if (o.no) { stop(); return no(new Error(o.no)); } link = this.link = new Link(w, from, this.tag + '/h', bus); link.on = m => { this.peerMsg(m); if (m.k === 'lobby') { stop(); ok(); } }; link.onend = why => this.hostLost(why); link.onmode = () => this.ui(); this.up = m => link.send(m); link.p2p(true); } link.rx(o, bus); }); w.pub(this.tag + '/h', hi); }).catch(e => { this.leave(1); throw e; }); App.go('room');
  },
  peerMsg(m) {
    if (!m) return; if (m.k === 'lobby') { const L = m.L; if (!L || !Array.isArray(L.seats)) return; L.seats = L.seats.slice(0, 6).map(s => ({ ...s, id: String(s.id), nick: this.text(s.nick, 14), team: this.clean(s.team) })); const back = this.L && this.L.st !== 'lobby' && L.st === 'lobby'; this.L = L; if (back && App.screen === 'results') { /* يبقى حتى يعود بنفسه */ } this.ui(); }
    else if (m.k === 'chat') this.say(this.text(m.n, 14), this.text(m.t), m.c); else if (m.k === 'note') this.note(this.text(m.t), ...(Array.isArray(m.a) ? m.a.slice(0, 2).map(v => this.text(v, 14)) : [])); else if (m.k === 'start') { this.L.st = 'play'; this.s = new Session(this); const o = m.o; o.teams = o.teams.map(t => ({ ...t, ...this.clean({ ...t, color: TEAM_COL.indexOf(t.color) }), color: TEAM_COL.includes(t.color) ? t.color : TEAM_COL[0], nick: this.text(t.nick, 14) })); for (const t of o.teams) { t.cos = t.cos.slice(0, t.size); t.names = t.names.slice(0, t.size); } this.opt = o; App.fightNet(o, unrle(m.m)).then(() => { this.up({ k: 'ok' }); App.netWait(_t('بانتظار {0}', _t('بقية اللاعبين'))); }); }
    else if (m.k === 'go') { if (this.s) this.s.hold = false; App.netWait(''); } else if (m.k === 'c' || m.k === 's') { if (this.s) { this.s.rx(m); this.s.heard = performance.now(); } } else if (m.k === 'out') this.hostLost('out');
  },
  hostLost(why) { const g = App.game, play = this.s && g && g.net && !g.over && App.screen === 'game'; const msg = why === 'out' ? 'أخرجك المضيف من الغرفة' : why === 'bye' ? 'أغلق المضيف الغرفة' : 'انقطع الاتصال بالمضيف'; if (play) { this.toLocal(g); g.say(_t(msg) + '. ' + _t('تكمل المعركة ضد البوتات'), '#ffb347'); this.leave(1); } else { this.leave(1); App.go('online'); App.flash(_t(msg)); } },
  // يكمل المعركة على هذا الجهاز وحده: فرق الآخرين تصير بوتات
  toLocal(g) { const id = this.id; for (const t of g.teams) if (t.ctrl === 'human' && t.peer !== id) t.ctrl = 'mid'; g.net = null; g.acc = 0; App.netWait(''); if (g.phase === 'act' && !g.human) g.bot.begin(g.act); },
  // ---------- مشترك ----------
  ended() { },
  spread(m) { if (this.role === 'host') { for (const p of this.peers.values()) p.link.send(m); } else this.up(m); },
  get direct() { return this.role === 'host' ? [...this.peers.values()].every(p => p.link.mode === 'p2p') : this.link && this.link.mode === 'p2p'; },
  get ms() { return this.role === 'host' ? Math.max(0, ...[...this.peers.values()].map(p => p.link.rtt)) : this.link ? this.link.rtt : 0; },
  say(n, t, c, relay) { if (!t) return; c = TEAM_COL.includes(c) ? c : '#ffe08a'; this.chat.push({ n, t, c }); if (this.chat.length > 60) this.chat.shift(); if (relay && this.role === 'host') for (const p of this.peers.values()) p.link.send({ k: 'chat', n, t, c }); if (App.screen === 'game' && App.game && App.game.ui) App.game.ui.say(t, c, n); else App.r_chat(); Snd.tick(); },
  talk(t) { t = this.text(t); if (!t || !this.L) return; const s = this.seat(this.id); if (this.role === 'host') this.say(s.nick, t, TEAM_COL[s.team.color], 1); else this.up({ k: 'chat', t }); },
  // التنبيه يُرسل بمفتاحه، فيظهر عند كل لاعب بلغته
  note(k, ...a) { const t = _t(k, ...a); this.chat.push({ t, c: '#cbb7d6' }); if (this.role === 'host') for (const p of this.peers.values()) p.link.send({ k: 'note', t: k, a }); if (App.screen === 'game' && App.game) App.game.say(t, '#ffe08a'); else App.r_chat(); },
  setTeam(id) { const t = Roster.get(id); if (!t) return; Store.set('netTeam', id); this.rid = id; if (!this.L) return; if (this.role === 'host') { const s = this.seat(this.id); s.team = this.pack(t); this.tint(); this.lobby(); } else this.up({ k: 'team', team: this.pack(t), nick: this.nick }); },
  ready(v) { if (this.role === 'peer') this.up({ k: 'rdy', v: v ? 1 : 0 }); },
  // العودة إلى الغرفة بعد المعركة
  back() { if (!this.L) return App.go('online'); this.s = null; App.netWait(''); if (this.role === 'host') { this.L.st = 'lobby'; for (const s of this.L.seats) if (s.kind === 'peer') s.rdy = 0; this.lobby(); } App.go('room'); },
  reset() { for (const p of this.peers.values()) { p.link.onend = null; p.link.close(); } this.peers.clear(); if (this.link) { this.link.onend = null; this.link.close(); this.link = null; } if (this.w && this.tag) { this.w.unsub(this.tag + '/h'); this.w.unsub(this.tag + '/c/' + this.w.id); } clearInterval(this.wt); this.up = () => { }; this.L = null; this.s = null; this.role = null; this.chat = []; this.selfOk = 0; },
  leave(quiet) { this.reset(); App.netWait(''); if (!quiet && App.screen !== 'online') App.go('online'); },
  // الغرف العامة المفتوحة الآن
};
let Net = NetP;
addEventListener('pagehide', () => { if (Net === NetP && Net.L) for (const l of Net.role === 'host' ? [...Net.peers.values()].map(p => p.link) : Net.link ? [Net.link] : []) l.bye(); });
