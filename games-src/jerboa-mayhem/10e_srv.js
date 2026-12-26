// ===== خادم اللعبة: الحساب والبروفايل، والغرف التي يديرها الخادم =====
const Srv = {
  ws: null, url: '', st: 'off', hi: null, me: null, sid: '', id: 0, wait: new Map(), n: 0, rx: 0, ak: 0, out: [], ms: 0, on: 0, last: 0,
  // عنوان الخادم: ما كتبه اللاعب، ثم الخادم الذي فُتحت منه الصفحة، ثم العنوان المثبت في index.html
  async find() {
    const fix = u => { u = String(u || '').trim(); if (!u) return ''; if (!/^wss?:/.test(u)) u = (/^https:/.test(u) ? 'wss://' : 'ws://') + u.replace(/^https?:\/\//, ''); return /\/(ws|mqtt)$/.test(u) ? u : u.replace(/\/+$/, '') + '/ws'; }, own = fix(Store.get('netUrl', '')); if (/\/mqtt$/.test(own)) return ''; if (own) return own;
    if (/^https?:/.test(location.protocol) && this.here === undefined) { this.here = ''; try { const r = await fetch('jb.json', { cache: 'no-store' }), j = r.ok ? await r.json() : null; if (j && j.acc) this.here = location.href.replace(/^http/, 'ws').replace(/[?#].*$/, '').replace(/[^/]*$/, '') + 'ws'; } catch (e) { /* الصفحة ليست من خادم اللعبة */ } } return this.here || fix(window.JERBOA_SERVER);
  },
  get http() { return this.url.replace(/^ws/, 'http').replace(/\/ws$/, ''); },
  get open() { return !!this.ws && this.ws.readyState === 1 && this.st === 'on'; },
  tok(v) { const T = Store.get('tok', {}); if (v === undefined) return T[this.url]; if (v) T[this.url] = v; else delete T[this.url]; Store.set('tok', T); },
  fail(e, m) { return Object.assign(new Error(e), { m: m || {} }); },
  // ---------- الاتصال ----------
  sock(url) {
    return new Promise((ok, no) => {
      const t1 = performance.now(); let w; try { w = new WebSocket(url); } catch (e) { return no(this.fail('ws')); } setTimeout(() => { if (w.readyState === 3 || NETC.csp >= t1 && !w.readyState) { clearTimeout(t); no(this.fail('ws')); } }, 500); const t = setTimeout(() => { w.onclose = null; w.close(); no(this.fail('ws')); }, 8000); w.onopen = () => { let dev = Store.get('dev', ''); if (!dev) Store.set('dev', dev = uid(20)); w.send(JSON.stringify({ t: 'hello', v: 6, dev, lang: Settings.lang })); };
      w.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (_) { return; } if (m.t === 'hi') { clearTimeout(t); if (m.e) { w.onclose = null; w.close(); return no(this.fail('ver')); } this.hi = m; this.on = m.on; w.onmessage = e => this.msg(e.data, w); w.onclose = () => { if (this.ws === w) this.lost(); }; return ok(w); } if (m.t === 'bye') { clearTimeout(t); w.onclose = null; no(this.fail(m.why, m)); } }; w.onerror = () => { }; w.onclose = () => { clearTimeout(t); no(this.fail('ws')); };
    });
  },
  async connect() {
    if (this.open) return; if (this.con) return this.con; return this.con = (async () => {
      const url = await this.find(); if (!url) throw this.fail('nosrv'); this.url = url; this.st = 'wait'; Net.ui(); try { this.use(await this.sock(url)); } catch (e) { this.st = 'fail'; Net.ui(); throw e; }
      if (this.tok()) try { this.enter(await this.call('auth', { tok: this.tok() })); } catch (e) { if (e.message === 'tok') this.tok(null); else { const w = this.ws; this.ws = null; w && w.close(); this.st = 'fail'; Net.ui(); throw e; } } Net.ui();
    })().finally(() => { this.con = null; });
  },
  use(w) { this.ws = w; this.st = 'on'; this.last = performance.now(); this.n = this.rx = this.ak = 0; this.out = []; clearInterval(this.tm); this.tm = setInterval(() => this.beat(), 1000); },
  enter(r) { this.me = pClean(r.me); this.sid = r.sid; if (r.tok) this.tok(r.tok); this.k = 0; if (this.me.forced) setTimeout(() => App.go('prof'), 300); return r; },
  beat() {
    const t = performance.now(), w = this.ws; if (!w || w.readyState !== 1) return; if (this.bt && t - this.bt > 4000) this.last = t; this.bt = t; if (this.rx !== this.ak) { this.ak = this.rx; w.send(JSON.stringify({ t: 'ak', x: this.rx })); } this.k = (this.k || 0) + 1; if (this.k % 3 === 1) w.send(JSON.stringify({ t: 'p', x: Math.round(t) })); if (t - this.last > 9500) { w.onclose = null; w.close(); this.lost(); }
  },
  close() { clearInterval(this.tm); const w = this.ws; this.ws = null; this.me = null; this.sid = ''; this.st = 'off'; if (w) { w.onclose = null; w.close(); } for (const f of this.wait.values()) f.no(this.fail('ws')); this.wait.clear(); },
  // انقطع الخط: داخل الغرفة نحاول العودة إلى الجلسة نفسها، وخارجها يتصل من جديد عند الحاجة
  async lost() {
    this.ws = null; for (const [i, f] of this.wait) if (!f.n) { f.no(this.fail('ws')); this.wait.delete(i); } const sid = this.sid; if (!(Net === NetS && NetS.L && sid)) { this.st = 'off'; clearInterval(this.tm); this.me = this.me && this.tok() ? this.me : null; Net.ui(); return; } if (this.re) return; this.re = 1; this.st = 'wait'; Net.ui(); const t0 = performance.now();
    while (performance.now() - t0 < 24000 && NetS.L && this.sid === sid) { App.netWait(_t('انقطع الاتصال. نحاول العودة')); try { const w = await this.sock(this.url), r = await new Promise((ok, no) => { const i = ++this.id; this.wait.set(i, { ok, no }); w.send(JSON.stringify({ i, t: 'resume', sid, rx: this.rx })); setTimeout(() => no(this.fail('ws')), 6000); this.ws = w; }); this.st = 'on'; this.last = performance.now(); this.out = this.out.filter(q => q[0] > r.got); for (const q of this.out) w.send(q[1]); this.re = 0; App.netWait(''); Net.ui(); return; } catch (e) { if (e.message !== 'ws') break; await new Promise(r => setTimeout(r, 1500)); } }
    this.re = 0; this.st = 'fail'; clearInterval(this.tm); this.ws = null; NetS.cut();
  },
  // ---------- الرسائل ----------
  raw(m) { if (this.ws && this.ws.readyState === 1) this.ws.send(JSON.stringify(m)); },
  // رسالة مهمة: مرقّمة، وتُعاد إذا انقطع الخط قبل وصولها
  send(m) { const s = JSON.stringify({ n: ++this.n, ...m }); this.out.push([this.n, s]); if (this.out.length > 4000) this.out.shift(); if (this.ws && this.ws.readyState === 1 && !this.re) this.ws.send(s); },
  call(t, o = {}, sure) { const i = ++this.id; return new Promise((ok, no) => { if (!this.ws || this.ws.readyState !== 1) return no(this.fail('ws')); this.wait.set(i, { ok, no, n: sure }); if (sure) this.send({ i, t, ...o }); else this.raw({ i, t, ...o }); setTimeout(() => { if (this.wait.delete(i)) no(this.fail('ws')); }, 12000); }); },
  msg(d, w) {
    if (w !== this.ws) return; let m; try { m = JSON.parse(d); } catch (e) { return; } this.last = performance.now(); if (m.n) { if (m.n <= this.rx) return; this.rx = m.n; } if (m.i) { const f = this.wait.get(m.i); this.wait.delete(m.i); if (f) m.ok ? f.ok(m) : f.no(this.fail(m.e || 'err', m)); return; }
    if (m.t === 'p') { const v = this.last - m.x; this.ms = this.ms ? lerp(this.ms, v, .35) : v; if (this.on !== m.on) { this.on = m.on; const e = $('#onOn'); if (e) e.textContent = _t('{0} متصل الآن', m.on); } } else if (m.t === 'ak') this.out = this.out.filter(q => q[0] > m.x); else if (m.t === 'hi') { this.hi = m; Net.ui(); } else if (m.t === 'me') { this.me = pClean(m.me); App.meNew(); } else if (m.t === 'warn') App.dlg({ t: _t('رسالة من الإدارة'), x: m.x }); else if (m.t === 'sys') App.toast(m.x); else if (m.t === 'bye') this.bye(m); else if (NetS['on_' + m.t]) NetS['on_' + m.t](m);
  },
  // أغلق الخادم الاتصال: طرد أو حظر أو صيانة أو دخول من جهاز آخر
  bye(m) { const w = this.ws; this.ws = null; if (w) { w.onclose = null; w.close(); } clearInterval(this.tm); this.sid = ''; this.st = 'off'; if (['ban', 'deleted'].includes(m.why)) this.tok(null); this.me = null; const was = !!NetS.L; NetS.L = null; NetS.s = null; App.netWait(''); const on = was || ['online', 'room', 'prof', 'top'].includes(App.screen); if (on) { this.quiet = 1; App.go('online'); this.quiet = 0; } App.dlg({ t: _t({ kick: 'أخرجتك الإدارة', ban: 'حسابك محظور', maint: 'الخادم في صيانة', dup: 'فُتح حسابك من مكان آخر', restart: 'أُعيد تشغيل الخادم', deleted: 'حُذف الحساب', idle: 'انتهت الجلسة' }[m.why] || 'أُغلق الاتصال'), x: this.why(m) }); },
  why(m) { const L = []; if (m.x || m.why && !/^[a-z]+$/.test(m.why)) L.push(m.x || m.why); if (m.until) L.push(m.until > 2e14 ? _t('الحظر دائم.') : _t('ينتهي في {0}.', this.date(m.until))); return L.join('\n') || _t('يمكنك الدخول من جديد من شاشة الأونلاين.'); },
  date: t => new Date(+t).toLocaleString(Settings.lang === 'en' ? 'en-GB' : 'ar-EG-u-nu-latn', { dateStyle: 'medium', timeStyle: 'short' })
};
const LV_TITLES = [[1, 'مبتدئ'], [3, 'مشاغب'], [6, 'رامي'], [10, 'قنّاص'], [15, 'خبير متفجرات'], [20, 'قائد فرقة'], [27, 'صائد'], [35, 'مخضرم'], [45, 'جنرال'], [60, 'أسطورة'], [80, 'ملك الشغب'], [100, 'لا يُهزم']], LV_FRAMES = [[1, 'إطار خشبي'], [5, 'إطار برونزي'], [10, 'إطار فضي'], [20, 'إطار ذهبي'], [30, 'إطار الزمرد'], [45, 'إطار الياقوت'], [60, 'إطار الألماس'], [80, 'إطار اللهب'], [100, 'إطار الأسطورة']];
const lvPick = (T, l) => T.reduce((a, q, i) => l >= q[0] ? i : a, 0), lvTitle = l => _t(LV_TITLES[lvPick(LV_TITLES, l)][1]);

// صورة اللاعب: شخصيته على خلفية يختارها أو صورته الخاصة، ومعها إطار مستواه
const BG_COL = ['#a06ad0', '#e0703c', '#2f9fb0', '#6fae44', '#4f7fe0', '#f07aa8', '#f0b030', '#46407e', '#d0452f', '#8fc6dc'];
const Av = {
  html: (p, c = '') => `<span class="av t${lvPick(LV_FRAMES, p.lvl)} g${p.bg | 0} ${c}">${p.pic && p.image ? `<img alt="" src="data:image/jpeg;base64,${esc(p.image)}" data-ch="${p.ch | 0}" data-bg="${p.bg | 0}">` : `<canvas width="160" height="160" data-ch="${p.ch | 0}" data-bg="${p.bg | 0}"></canvas>`}<i>${p.lvl | 0}</i></span>`,
  fill(root = document) { $$('.av canvas[data-ch]', root).forEach(c => { if (!c._s) Snap.put(c, 'face', clamp(+c.dataset.ch, 0, COSTUMES.length - 1), BG_COL[c.dataset.bg] || BG_COL[0]); }); $$('.av img', root).forEach(i => { i.onerror = () => { const c = document.createElement('canvas'); c.width = c.height = 160; Object.assign(c.dataset, { ch: i.dataset.ch, bg: i.dataset.bg }); i.replaceWith(c); this.fill(root); }; }); }
};

// الغرف في وضع الخادم. الواجهة هي نفسها في الوضعين، والفرق في من يدير الغرفة
const NetS = Object.create(NetP, Object.getOwnPropertyDescriptors({
  srv: true, L: null, s: null, chat: [], mute: new Set(), left: new Set(), line: null, size: 4,
  get id() { return Srv.me ? Srv.me.id : ''; }, get role() { return this.L && this.L.host === this.id ? 'host' : 'peer'; }, get direct() { return false; }, get ms() { return Srv.ms; }, get st() { return Srv.st; }, get w() { return null; }, get nick() { return Srv.me ? Srv.me.name : ''; }, peers: new Map(),
  ui() { if (['online', 'room', 'prof', 'top'].includes(App.screen)) App['r_' + App.screen](1); },
  err(e) { const m = e.m || {}, T = { ws: 'تعذر الوصول إلى الخادم. تأكد من الإنترنت ومن أن الخادم يعمل', ver: 'نسخة لعبتك تختلف عن نسخة الخادم. حدّث اللعبة', none: 'لا توجد غرفة مفتوحة بهذا الرمز', full: 'الغرفة ممتلئة', play: 'بدأت المعركة في هذه الغرفة', kicked: 'أُخرجت من هذه الغرفة، فلا يمكنك العودة إليها', rooms: 'الخادم ممتلئ الآن. حاول بعد قليل', host: 'هذا للمضيف فقط', rdy: 'ما زال أحد اللاعبين غير جاهز', few: 'أضف خصمًا أو بوتًا أولًا', slow: 'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة', busy: 'الخادم مشغول. حاول بعد لحظات', auth: 'سجّل الدخول أولًا', tok: 'انتهت جلستك. سجّل الدخول من جديد', code: 'الرمز خمسة أحرف وأرقام' }; if (e.message === 'ws' && NETC.csp) return App.netErr(e); if (e.message === 'maint') return _t('الخادم في صيانة') + (m.x ? ': ' + m.x : ''); if (e.message === 'ban') return _t('حسابك محظور') + '. ' + Srv.why({ x: m.why || m.x, until: m.until }).replace(/\.?\n/g, '. '); return _t(T[e.message] || 'حدث خطأ. حاول مرة أخرى'); },
  mine() { return this.pack(this.myTeam()); },
  // ---------- الدخول والخروج ----------
  prep() { this.chat = []; this.s = null; this.left = new Set(); this.rid = this.myTeam().id; },
  async create(pub) { this.prep(); await Srv.call('make', { pub: pub ? 1 : 0, team: this.mine(), rules: this.rules(), size: this.size }, 1); App.go('room'); },
  async join(code) { code = String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 5) throw new Error('code'); this.prep(); await Srv.call('join', { code, team: this.mine() }, 1); App.go('room'); },
  async quick() { this.prep(); await Srv.call('quick', { team: this.mine(), rules: this.rules(), size: this.size }, 1); App.go('room'); },
  leave(quiet) { if (this.L) Srv.send({ t: 'leave' }); this.reset(); if (!quiet && App.screen !== 'online') App.go('online'); },
  reset() { this.L = null; this.s = null; this.line = null; this.chat = []; App.netWait(''); },
  back() { this.s = null; App.netWait(''); App.go(this.L ? 'room' : 'online'); },
  // ---------- ردهة الغرفة ----------
  lobby() { const L = this.L; if (L) { this.size = L.size; Srv.send({ t: 'r', a: 'set', size: L.size, rules: this.rules() }); } },
  addBot() { const used = this.L.seats.map(s => s.team.name), b = shuffle(BOTS).find(b => !used.includes(b[0])) || BOTS[0]; Srv.send({ t: 'r', a: 'bot', lv: b[1], team: { name: b[0], names: namePool().slice(0, 9), cos: b[2], color: b[3], grave: b[4] } }); },
  kick(id) { Srv.send({ t: 'r', a: 'del', id }); },
  setTeam(id) { if (!Roster.get(id)) return; Store.set('netTeam', id); this.rid = id; if (this.L) Srv.send({ t: 'r', a: 'team', team: this.mine() }); },
  ready(v) { Srv.send({ t: 'r', a: 'rdy', v: v ? 1 : 0 }); },
  talk(t) { t = this.text(t); if (t && this.L) Srv.call('chat',{x:t}).catch(()=>App.toast('تعذّر إرسال الرسالة. تحقق من الاتصال وصلاحيات المحادثة.')); },
  note(k, ...a) { const t = _t(k, ...a.map(v => /^@\d+$/.test(v) ? Srv.date(v.slice(1)) : v)); this.chat.push({ t, c: '#cbb7d6' }); if (App.screen === 'game' && App.game) App.game.say(t, '#ffe08a'); else App.r_chat(); },
  // ---------- المعركة ----------
  // تشكيلة المعركة تُؤخذ من الخادم، ولا يرسل المضيف إلا الخريطة والأرض
  opt(L, q) { return { ...L.rules, map: mapKey(q.map), seed: q.seed, sim: q.sim, sudden: 10, size: L.size, teams: L.seats.map(s => ({ peer: s.kind === 'bot' ? null : s.id, name: seatName(s, L.seats), nick: s.nick, cap: s.kind !== 'bot', ctrl: s.kind === 'bot' ? s.lv : 'human', color: TEAM_COL[s.team.color], cos: s.team.cos.slice(0, L.size).map(c => clamp(c, 0, COSTUMES.length - 1)), names: s.team.names.slice(0, L.size), size: L.size, grave: GRAVES.some(g => g.id === s.team.grave) ? s.team.grave : 'slab' })) }; },
  begin() { this.xp = null; const s = this.s = new Session(this); s.gone = this.left; return s; },
  async start() {
    if (this.busy) return; this.busy = 1; try { await Srv.call('r', { a: 'start' }, 1); } catch (e) { this.busy = 0; return this.note(this.err(e)); } this.busy = 0; const L = this.line; if (!L) return; const q = { map: L.rules.map === 'rand' ? pick(Object.keys(THEMES)) : L.rules.map, seed: ri(1, 1e9), sim: ri(1, 1e9) }, s = this.begin();
    await App.fightNet(this.opt(L, q), null, g => { if (this.s === s) { Srv.send({ t: 'm', d: { k: 'start', o: q, m: rle(g.terr.m) } }); Srv.send({ t: 'r', a: 'ok' }); } }); this.held(s);
  },
  held(s) { if (this.s !== s) { if (App.screen === 'game') App.go(this.L ? 'room' : 'online'); return; } if (s.hold) App.netWait(_t('بانتظار {0}', _t('بقية اللاعبين'))); },
  spread(d) { Srv.send({ t: 'm', d }); }, up(d) { if (this.L) Srv.send({ t: 'm', to: this.L.host, d }); },
  ended(g) { Srv.send({ t: 'end', r: { w: g.winner ? g.winner.i : -1, k: g.teams.map(t => t.kills | 0) } }); },
  // انقطع الاتصال ولم يعد: تكمل المعركة على هذا الجهاز بلا خبرة
  cut() { const g = App.game, play = this.s && !this.s.hold && g && g.net && !g.over && App.screen === 'game'; Srv.me = null; if (play) { this.toLocal(g); this.reset(); g.say(_t('انقطع الاتصال بالخادم') + '. ' + _t('تكمل المعركة ضد البوتات'), '#ffb347'); } else { this.reset(); if (App.screen === 'game' || App.screen === 'room') App.go('online'); } },
  toLocal(g) { const id = g.teams.find(t => t.rid === this.rid); for (const t of g.teams) if (t.ctrl === 'human' && t !== id) t.ctrl = 'mid'; g.net = null; g.acc = 0; App.netWait(''); if (g.phase === 'act' && !g.human) g.bot.begin(g.act); },
  kickPlay() { }, peer(id) { return this.L && this.L.seats.find(s => s.id === String(id)); },
  // ---------- رسائل الخادم ----------
  on_room(m) { const L = m.L; for (const s of L.seats) { if (s.p) s.p = pClean(s.p); s.team.color = clamp(s.team.color | 0, 0, TEAM_COL.length - 1); s.team.cos = s.team.cos.map(c => clamp(c | 0, 0, COSTUMES.length - 1)); } if (L.st === 'load' && (!this.L || this.L.st !== 'load')) { this.line = JSON.parse(JSON.stringify(L)); this.left = new Set(); } this.L = L; this.size = L.size; if (L.st === 'lobby' && L.host !== this.id && App.mode === 'net' && App.screen === 'lobby') return App.go('room'); this.ui(); },
  on_m(m) { const d = m.d, s = this.s; if (!d) return; if (d.k === 'start') { if (!this.line || !d.o) return; const n = this.begin(); App.fightNet(this.opt(this.line, d.o), unrle(d.m)).then(() => { if (this.s === n) Srv.send({ t: 'r', a: 'ok' }); this.held(n); }); } else if (d.k === 'need') { if (s) s.need = true; } else if (s && (d.k === 'c' || d.k === 's')) s.rx(d, m.f); },
  on_go() { if (this.s) this.s.hold = false; App.netWait(''); }, on_gone(m) { this.left.add(m.u); if (this.s) this.s.ev({ G: m.u }); }, on_host(m) { if (this.L) this.L.host = m.u; if (this.s) this.s.ev({ H: m.u }); if (m.u === this.id) Snd.got(); this.ui(); },
  on_stop() { this.s = null; App.netWait(''); if (App.screen === 'game') App.go('room'); },
  on_lag(m) { const s = this.peer(m.u); if (s) { s.lag = m.v; this.ui(); } if (this.s && m.v && s) App.netWait(_t('انقطع اتصال {0}. ننتظر عودته', s.nick)); else if (this.s && !this.s.hold) App.netWait(''); },
  on_chat(m) { if (this.mute.has(m.u)) return; const s = this.peer(m.u); this.say(this.text(m.w, 14), this.text(m.x), s ? TEAM_COL[s.team.color] : '#ffe08a'); }, on_note(m) { this.note(String(m.k), ...(m.a || []).map(String)); },
  on_closed(m) { this.end(_t(m.why === 'idle' ? 'أُغلقت الغرفة لعدم النشاط' : 'أغلقت الإدارة الغرفة'), m.why && !/^[a-z]+$/.test(m.why) ? m.why : ''); }, on_out(m) { this.end(_t({ host: 'أخرجك المضيف من الغرفة', admin: 'أخرجتك الإدارة من الغرفة', slow: 'خرجت من المعركة لأن جهازك توقف عن الاستجابة' }[m.why] || 'خرجت من الغرفة'), m.x); },
  end(t, x) { this.reset(); App.go('online'); App.dlg({ t, x: x || '' }); }, on_xp(m) { Srv.me = m.me = pClean(m.me); this.xp = m; App.xpShow(m); }
}));
