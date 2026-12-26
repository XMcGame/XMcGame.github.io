const filterChat=(()=>{

// فلتر الأسماء والمحادثة: يوحّد أشكال الكتابة أولًا (حركات، تطويل، أرقام بدل حروف، حروف متشابهة)، ثم يقارن
// القائمة الأساسية لفلتر الأسماء والمحادثة، مرمّزة بـ base64 حتى لا تظهر الألفاظ عند فتح الملف.
// أضف كلماتك أو استثناءاتك من لوحة الأدمن، ولا حاجة لتعديل هذا الملف.
const LIST = {
 "any": "2YPYs9mF2YMg2YPYs9in2YXZgyDZg9iz2KfZhdmHINmD2LPYp9iu2KrZgyDZg9iz2LHYqNmDINmD2LPYudix2LbZgyDYtNix2YXZiNi3INi02LHYp9mF2YrYtyDYtNix2YXYtyDZgtit2KjZhyDZgtit2KfYqCDZgtit2KjYpyDZg9it2KjZhyDZg9it2KfYqCDZhdmG2YrZiNmDINmF2YbZitmI2Kwg2YXZhtin2YrZgyDZhdiq2YbYp9mDINmF2KrZhtin2YPZhyDYp9mG2YrZg9mDINin2YbZitmD2Ycg2YbZitmD2YbZiiDZhtmK2YPZgyDZitmG2YrZg9mDINio2YbZitmD2YMg2YbZitin2YPZhyDZhtmK2KfZgyDYp9mG2YrYrNmDINi52KfZh9ix2Ycg2LnZiNin2YfYsSDYudin2YfYsdin2Kog2K/ZitmI2Ksg2K/Zitin2KvZhyDZhdiu2KfZhtmK2Ksg2K7ZhtmK2Ksg2YXYudix2LUg2K7ZiNmE2KfYqiDYqNi52KjYtSDZhdi12LLYqCDYstio2YrZgdmKINi32YrYp9iyINiz2YPYsyDYs9mD2LPZiiDYp9io2KfYrdmKINin2KjYp9it2YrZhyDZhdmI2YXYsyDZhNit2LPYt9mK2LIg2KfYqNmG2KfZhNiy2YbYpyDYp9io2YbYstmG2Kcg2KjZhtiq2LLZhtinINin2YjZhNin2K/Yp9mE2LLZhtinINin2KjZhtin2YTZg9mE2Kgg2KfYqNmG2YPZhNioINmI2YTYr9in2YTZg9mE2Kgg2KjZhtiq2KfZhNmD2YTYqCDZitin2KfYqNmG2KfZhCDZitmE2LnZhiDZitmG2LnZhCDZg9mE2K7YsdinINmD2YTYrtix2Ycg2YPZiNmE2K7YsdinINiv2KfYudi0INmH2KrZhNixINit2LHYp9mF2LLYp9iv2Ycg2YXYp9iv2LHYrNmG2K/ZhyDZg9iz2YPYtCBmdWNrIGZ1Y2tyIHBodWNrIGY0Y2sgZmNrIGZ1ayBtb3RoZXJmIGJpdGNoIGJpYXRjaCBjdW50IG5pZ2dlciBuaWdnYSBuaWdnciBmYWdnb3Qgd2hvcmUgc2x1dCBwZW5pcyB2YWdpbmEgcHVzc3kgZGlsZG8gYmxvd2pvYiBoYW5kam9iIGppenogcG9ybiBoZW50YWkgcmFwaXN0IHBlZG9waGlsIHBhZWRvIG1vbGVzdCBpbmNlc3QgYmFzdGFyZCB3YW5rZXIgdHdhdCBib2xsb2NrIGFzc2hvbGUgYXJzZWhvbGUgZHVtYmFzcyBqYWNrYXNzIHNoaXRoZWFkIGJ1bGxzaGl0IHNoaXQgaGl0bGVyIGhlaWxoIDE0ODggY3Vtc2hvdCBvcmdhc20gYm9vYnMgYm9vYmllcyB0aXR0aWVzIGRpY2toZWFkIGdhbmdiYW5nIGtpbGx5b3Vyc2VsZiBzaWVnaGVpbCBoaWpvZGVwdXRhIG1pZXJkYSBwZW5kZWpvIGNhYnJvbiBtYXJpY29uIGNoaW5nYSBwdXRhaW4gc2Fsb3BlIGVuY3VsZSBjb25uYXJkIGNvbm5hc3NlIGZvdHplIGh1cmVuc29obiBhcnNjaGxvY2ggc2NoZWlzc2Ugc2NoZWlzZSBzY2hsYW1wZSB3aWNoc2VyIGZpY2tlbiBzY2h3dWNodGVsIGNhenpvIHB1dHRhbmEgc3Ryb256byB2YWZmYW5jdWxvIG1pbmNoaWEgY2FyYWxobyBidWNldGEgZmlsaG9kYXB1dGEgb3Jvc3B1IHNpa3RpciBzaWtlcmltIHNpa2V5aW0geWFycmFrIHBlemV2ZW5rIGdvdHZlcmVuINGF0YPQuSDRhdGD0Y8g0YXRg9C1INC/0LjQt9C0INC/0LXQt9C0INCx0LvRj9C0INCx0LvRj9GCINC10LHQsNGCINC10LHQsNC9INC10LHQu9Cw0L0g0LXQsdC70L4g0L/QuNC00L7RgCDQv9C40LTQsNGAINC80YPQtNCw0Log0LPQsNC90LTQvtC9INC00L7Qu9Cx0L7QtdCxINC30LDQu9GD0L8g0YjQu9GO0YUgYmx5YXQgYmxpYXQgYmx5YWQgcGl6ZGEgcGl6ZGVjIHBpZG9yIHBpZGFyIG5haHVpIG5haHV5IG1hZGFyY2hvZCBtYWRlcmNob2QgbWFkYXJjaG90IGJoZW5jaG9kIGJlaGVuY2hvZCBiYWhlbmNob2QgYmVuY2hvZCBjaHV0aXlhIGNodXRpYSBiaG9zZGkgYmhvc3JpIHB1dGFuZ2luYSBrb250b2wgbmdlbnRvdCBiYW5nc2F0IOCkruCkvuCkpuCksOCkmuCli+CkpiDgpKzgpLngpKjgpJrgpYvgpKYg4KSt4KWH4KSo4KSa4KWL4KSmIOCkmuClguCkpOCkv+CkryDgpK3gpYvgpLjgpKEg4KSX4KS+4KSC4KSh4KWCIOCksOCkguCkoeClgCDslKjrsJwg7Iuc67CcIOuzkeyLoCDqsJzsg4jrgbwg5pON5L2gIOWCu+mAvCDpuKHlt7Qg5aaI6YC8IOOBoeOCk+OBkyDjgb7jgpPjgZMga29zb21rIGtvc29tYWsga29zb20ga3Vzb21hayBrb3N1bWFrIHNoYXJtb290IHNoYXJtb3RhIHNoYXJtdXRhIHNoYXJtb3V0YSBtZXRuYWsgbWFueW9rIG1hbnlvb2sgbWFueW9vb2sga2FoYmEgZ2FoYmEgcWFoYmEgMmE3YmEgOWE3YmEgMjdiYSBpYm5lbGthbGIgeWVsM2Fu",
 "word": "2YPYsyDYstioINiy2KjZiiDYstio2YMg2LLYqNmHINiy2KjYsSDYt9mK2LIg2LfZitiy2Yog2LfZitiy2YMg2LfZitiy2Ycg2YbZitmDINmG2YrYrCDYp9mG2YrZgyDZitmG2YrZgyDYqNmG2YrZgyDYqtmG2YrZgyDZhdmG2YrZgyDZg9iz2Yog2YPYs9mDINmD2LPZhyDZg9iz2YfYpyDYudix2LUg2K7ZiNmEINmE2YjYt9mKINiy2KfZhtmKINiy2KfZhtmK2Ycg2YLZiNin2K8g2YbZh9mI2K8g2YTYrdizINiu2LHYpyDYrtix2KfYoSDYstmCINi32LIg2KjZiNix2YYg2YbYp9iy2Yog2KfYsdmH2KfYqNmKINit2YTZhdin2Kogc2V4IHNleHkgZmFjayBhbmFsIGFudXMgYXNzIGFyc2UgZGljayBjb2NrIGN1bSB0aXQgdGl0cyBtaWxmIGhvcm55IGhvZSByYXBlIHJhcGVyIG5hemkga2trIGt5cyBmYWcgc3VjayBzdWNrcyBoZWxsIGJvbmVyIHRob3QgcGltcCBwcmljayBwdXRhIHB1dGFzIHB1dG8gdmVyZ2Egam9kZXIgbWVyZGUgbmlxdWUgbnRtIHB1dGUgaHVyZSBmaWNrIG51dHRlIHBvcnJhIHZpYWRvIGZvZGEgYW1rIGlibmUg0YHRg9C60LAg0YfQvNC+IHN1a2EgeHV5IGh1eSBnYW5kdSBoYXJhbWkgbWVtZWsgemViIHplYmkgemJ5IHppYmkgdGVleiB0aXogbmlrIG5lZWsgbmlrb21hayBrb3Mga29zcyBhN2EgM2FycyBraGF3YWwga2h3YWwgNWF3YWw=",
 "safe": "c2N1bnRob3JwZSBzaGlpdGFrZSBzaGl0YWtlIG1hdHN1c2hpdGEgc2hpdGFsIHRoZXJhcGlzdCB0aGVyYXBpc3RzIG5pZ2VyaWEgbmlnZXJpYW4gbmlnZXIgYmFkbWludG9uIGNvY2t0YWlsIHBlYWNvY2sgZGlja2VucyBkaWNrc29uIGN1bWluIGRvY3VtZW50IGVzc2V4IHN1c3NleCBtaWRkbGVzZXggYXJzZW5hbCBjbGFzc2ljIGFzc2Fzc2luIGFzc2Fzc2lucyBiYXNzIHBhc3MgZ3Jhc3MgZ2xhc3MgbWFzcyB0aXRhbiB0aXRhbmljIGFuYWx5c3QgYW5hbHlzaXMgZ3JhcGUgaGVsbG8gc2hlbGwgc2hlbGxhYyBzZXh0YW50IGZ1a3Vva2EgZnVrdXNoaW1hIGZ1a3VkYSBmdWt1INiz2KjZiNiq2YbZitmDINiq2YPZhtmK2YMg2YXZitmD2KfZhtmK2YMg2YXZitmD2KfZhtmK2YPZiiDZg9mE2YrZhtmK2YMg2KjZitmD2YbZitmDINmK2YjZhtmK2YMg2YbZitmD2YjZhCDZhtmK2YPZiNmE2Kcg2YbZitmD2YjZhNin2LMg2YbZitmD2YQg2YXZiNmG2YrZg9inINiv2YjZhdmK2YbZitmDINiv2YjZhdmG2YrZgyDZgdmK2YbZitmD2LMg2LnZg9izINmD2LPYsSDZg9iz2KfYsSDZg9iz2YTYp9mGINmD2LPZiNmEINmD2LPZiNmHINmF2YPYs9mK2YMg2YXZg9iz2YrZg9mIINin2YPYs9is2YrZhiDYp9mD2LMg2KjZg9izINiq2KfZg9iz2Yog2LPZg9iz2YjZhtmK2Kcg2LLYqNiv2Ycg2LLYqNmI2YYg2LLYqNmK2Kgg2LLYqNix2KzYryDYstio2KfYryDYr9iu2YjZhCDYrtmI2YTZhyDZhdiv2K7ZiNmEINiu2YjZhNin2YYg2YbYp9iy2YrZhyDYs9in2YPYsw==",
 "own": "YWRtaW4gYWRtaW5pc3RyYXRvciBhZG1pbnN0cmF0b3IgbW9kZXJhdG9yIG1vZCBtb2RzIG93bmVyIHN1cHBvcnQgc3lzdGVtIHNlcnZlciBvZmZpY2lhbCBzdGFmZiBkZXZlbG9wZXIgZ2FtZW1hc3RlciBnbSByb290IGJvdCBudWxsIHVuZGVmaW5lZCB4bWNnYW1lIHhtYyBqZXJib2FtYXloZW0gamVyYm9hINin2K/ZhdmGINin2YTYp9iv2YXZhiDZhdi02LHZgSDYp9mE2YXYtNix2YEg2YXYtNix2YHZitmGINin2YTYp9iv2KfYsdmHINin2K/Yp9ix2Ycg2KfZhNiv2LnZhSDYr9i52YUg2KfZhNmG2LjYp9mFINin2YTYs9mK2LHZgdixINin2YTYrtin2K/ZhSDYp9mE2YXYp9mE2YMg2YXYp9mE2YPYp9mE2YTYudio2Ycg2KfZhNix2LPZhdmKINmF2LfZiNixINin2YTZhdi32YjYsSDYqNmI2Kog2KfZhNio2YjYqiDYtNi62KjYp9mE2YrYsdin2KjZiti5INmE2KfYudioINmF2KzZh9mI2YQg2KfZhNmE2Ycg2KfZhNmE2YfYp9mD2KjYsSDYp9mE2LHYrdmF2YYg2KfZhNix2K3ZitmFINix2Kgg2KfZhNix2Kgg2LHYqNmG2Kcg2LHYqNmKINin2YTYsdiz2YjZhCDYsdiz2YjZhNin2YTZhNmHINin2YTZhtio2Yog2YbYqNmK2KfZhNmE2Ycg2KfZhNmC2LHYp9mGINin2YTZhdi12K3ZgSBhbGxhaCBnb2QgdGhlcHJvcGhldCBxdXJhbg=="
};

const dec = k => new TextDecoder().decode(Uint8Array.from(atob(LIST[k]),c=>c.charCodeAt(0))).split(' ');
const AR = { 'ى': 'ي', 'ة': 'ه', 'ک': 'ك', 'ی': 'ي', 'ۀ': 'ه', 'ہ': 'ه', 'ھ': 'ه', 'ە': 'ه', 'گ': 'ك', 'پ': 'ب', 'چ': 'ج', 'ژ': 'ز', 'ڤ': 'ف', 'ٱ': 'ا', 'ء': '', 'ڪ': 'ك', 'ﻻ': 'لا' };
// حروف سيريلية ويونانية تشبه اللاتينية تمامًا
const LOOK = { 'а': 'a', 'в': 'b', 'е': 'e', 'ѕ': 's', 'і': 'i', 'ї': 'i', 'ј': 'j', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'ԁ': 'd', 'ɡ': 'g', 'α': 'a', 'β': 'b', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x', 'ı': 'i', 'ł': 'l', 'ø': 'o', 'ß': 'ss', 'æ': 'ae' };
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's', '!': 'i', '€': 'e', '£': 'l', '+': 't' };
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]/g;
// تشكيل موحد: بلا حركات ولا علامات مركبة ولا حروف خفية
const fold = s => { let o = ''; for (const c of String(s).normalize('NFKC').replace(HIDDEN, '').replace(/ـ/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()) o += AR[c] ?? (c >= '٠' && c <= '٩' ? c.charCodeAt(0) - 1632 : c >= '۰' && c <= '۹' ? c.charCodeAt(0) - 1776 : c); return o; };
const map = (s, M) => { let o = ''; for (const c of s) o += M[c] ?? c; return o; };
const only = s => s.replace(/[^\p{L}\p{N}]/gu, ''), runs = (s, n) => s.replace(/(.)\1+/gu, (m, c) => c.repeat(Math.min(n, [...m].length)));
// مفتاح التفرد: اسمان يبدوان متشابهين لهما المفتاح نفسه، فلا يُسجَّل الثاني
const nameKey = s => only(map(map(fold(s), LOOK), LEET));

let any = [], word = new Map(), safe = new Set(), own = new Set(), cust = { block: [], allow: [], own: [] };
const clean1 = w => only(fold(w));
function setCustom(c = {}) {
  cust = { block: c.block || [], allow: c.allow || [], own: c.own || [] }; const allow = new Set(cust.allow.map(clean1));
  any = [...new Set([...dec('any'), ...cust.block.filter(w => !/^=/.test(w))].map(clean1))].filter(w => w.length > 1 && !allow.has(w)); word = new Map(); for (const w of [...dec('word'), ...cust.block.filter(w => /^=/.test(w)).map(w => w.slice(1))].map(clean1)) if (w && !allow.has(w)) word.set(w, new RegExp('^x*' + w.replace(/(.)\1/gu, '$1') + 'x*$', 'u'));
  safe = new Set([...dec('safe').map(clean1), ...allow]); own = new Set([...dec('own'), ...cust.own].map(nameKey));
}
// كلمات النص، ومنها ما فُصل بالأرقام أو بتغير حالة الحروف (BigWord)
const tokens = s => String(s).normalize('NFKC').replace(HIDDEN, '').replace(/(\p{Ll})(\p{Lu})/gu, '$1 $2').split(/[^\p{L}\p{N}\p{M}@$!ـ]+/u).filter(Boolean);
const forms = t => { const f = only(fold(t)), a = [f, only(map(fold(t), LEET)), only(map(map(fold(t), LOOK), LEET))], o = new Set(a); for (const q of a) { o.add(runs(q, 1)); o.add(runs(q.replace(/(.)\1{2,}/gu, '$1'), 2)); o.add(runs(q, 2)); } return [...o].filter(Boolean); };
const pre = w => { const o = [w]; for (const p of ['وال', 'ال', 'يا', 'هال']) if (w.startsWith(p) && w.length > p.length + 1) o.push(w.slice(p.length)); return o; };
const isSafe = f => { for (const q of f) if (safe.has(q)) return true; return false; };
// هل الكلمة الواحدة ممنوعة؟
function badToken(t) {
  const F = forms(t); if (isSafe([only(fold(t))])) return null; for (const f of F) for (const q of any) if (f.includes(q)) { if ([...safe].some(s => s.includes(q) && f.includes(s) && !f.replaceAll(s, '').includes(q))) continue; return q; }
  for (const f of F) for (const g of pre(f)) { if (word.has(g)) return g; const h = g.replace(/^\d+|\d+$/g, ''); if (h !== g && word.has(h)) return h; if (h.length > 2 && /^[a-z]+$/.test(h)) { const r = runs(h, 1); for (const [w, re] of word) if (w.length > 2 && re.test(r)) return w; } }
  return null;
}
// أول كلمة ممنوعة في النص أو null. يشمل الحروف المفرّقة بمسافات أو نقاط، والكلمات الملتصقة
function bad(s) {
  const T = tokens(s); for (const t of T) { const b = badToken(t); if (b) return b; } if (T.length < 2) return null;
  const J = forms(T.join('')); for (const f of J) for (const q of any) if (q.length > 3 && f.includes(q) && !T.some(t => only(fold(t)).length > 3 && safe.has(only(fold(t)))) && ![...safe].some(x => x.includes(q) && f.includes(x))) return q;
  let run = ''; for (const t of [...T, '##']) if ([...t].length === 1) run += t; else { if ([...run].length > 1) { const b = badToken(run); if (b) return b; } run = ''; } return null;
}
const LINK = /(https?:|www\.|discord|t\.me|\p{L}\.(com|net|org|gg|io|me|ru|xyz|info|link|co|tv|app|site|online|shop)\b)/iu;
const NAME = { min: 3, max: 14 };
// يعيد null إذا كان الاسم مقبولًا، أو سبب الرفض
// مسافات مكررة أو في الطرفين خطأ كتابة لا مخالفة، فنصلحها قبل الفحص
const neat = s => String(s ?? '').slice(0, 80).replace(/[ \t\u00a0]+/g, ' ').trim();
function checkName(s) {
  s = String(s ?? ''); const n = [...s].length; if (s !== s.trim() || /\s{2,}/.test(s) || HIDDEN.test(s)) { HIDDEN.lastIndex = 0; return 'chars'; } HIDDEN.lastIndex = 0; if (n < NAME.min) return 'short'; if (n > NAME.max) return 'long';
  if (!/^[\p{L}\p{M}\p{N} _.\-]+$/u.test(s) || (s.match(/\p{M}/gu) || []).length > n / 2) return 'chars'; if ((s.match(/\p{L}/gu) || []).length < 2) return 'letters'; const lat = /\p{Script=Latin}/u.test(s), oth = /\p{Script=Cyrillic}|\p{Script=Greek}/u.test(s); if (lat && oth) return 'mix';
  if (LINK.test(s)) return 'link'; const k = nameKey(s); if (k.length < 2) return 'letters'; if (own.has(k) || /^(the)?admin|^moderator|^xmcgame|^ادمن|^الادمن|^مشرفال/.test(k) || own.has(k.replace(/\d+$/, ''))) return 'own'; if (bad(s)) return 'bad'; return null;
}
// للنصوص القصيرة التي يراها الآخرون: اسم الفريق وأسماء الجنود
const okText = s => !bad(s) && !LINK.test(String(s));
// المحادثة: تُخفى الكلمة الممنوعة والروابط بنجوم ويبقى باقي الكلام
function cleanText(s, max = 120) {
  s = String(s ?? '').replace(HIDDEN, '').replace(/\s+/g, ' ').trim(); s = [...s].slice(0, max).join(''); let hit = 0; const star = t => { hit = 1; return '*'.repeat(Math.min(8, [...t].length)); };
  s = s.replace(/(?:https?:\/\/|www\.)\S+|\S*(?:discord\.gg|t\.me)\S*|[\p{L}\p{N}-]+\.(?:com|net|org|gg|io|ru|xyz|info|link|site|online|shop)\b\S*/giu, star); s = s.replace(/(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$!][\s.\-_*]+){1,}[\p{L}\p{N}@$!](?![\p{L}\p{N}])/gu, m => badToken(m.replace(/[\s.\-_*]+/g, '')) ? star(m) : m); s = s.split(' ').map(t => bad(t) ? star(t) : t).join(' ');
  if (!hit && bad(s)) { s = s.split(' ').map(star).join(' '); } return { text: s, hit };
}
setCustom();


return cleanText;})();
/* Fast path for room chat and current-turn inputs. Server copies recover missed packets. */
(() => {
  const peers = new Map(), seen = new Set();
  let room = '', match = '', serial = 0;
  const uid = () => Date.now().toString(36) + '-' + (++serial);
  function fresh(sender, mid) {
    if (!mid) return true;
    const key = sender + ':' + mid;
    if (seen.has(key)) return false;
    seen.add(key);
    if (seen.size > 2048) seen.delete(seen.values().next().value);
    return true;
  }
  function drop(id) {
    const link = peers.get(id);
    clearInterval(link?.timer);
    peers.delete(id);
    link?.pc.close();
  }
  function clear() {
    for (const id of peers.keys()) drop(id);
    room = match = '';
    seen.clear();
  }
  function send(packet) {
    const data = JSON.stringify(packet);
    for (const {channel} of peers.values()) {
      if (channel?.readyState === 'open' && channel.bufferedAmount < 32768) {
        try { channel.send(data); } catch {}
      }
    }
  }
  const chat = NetS.on_chat, motion = NetS.on_m;
  NetS.on_chat = function(m) {
    if (fresh(m.u, m.mid)) chat.call(this,m);
  };
  NetS.on_m = function(m) {
    if (fresh(m.f, m.d?.mid)) motion.call(this,m);
  };
  function attach(link, channel) {
    link.channel = channel;
    const probe = () => {
      if (channel.readyState !== 'open' || channel.bufferedAmount > 32768) return;
      link.sent = performance.now();
      try { channel.send(JSON.stringify({t:'ping',at:link.sent})); } catch {}
    };
    channel.onopen = probe;
    link.timer = setInterval(probe, 2000);
    channel.onclose = () => clearInterval(link.timer);
    channel.onmessage = event => {
      const id = link.id, seat = NetS.peer(id);
      if (!seat || peers.get(id)!==link || typeof event.data!=='string' || event.data.length>8192) return;
      let msg;
      try { msg=JSON.parse(event.data); } catch { return; }
      if (msg?.t==='ping' && Number.isFinite(msg.at)) {
        if (channel.readyState==='open') channel.send(JSON.stringify({t:'pong',at:msg.at}));
        return;
      }
      if (msg?.t==='pong' && msg.at===link.sent && Number.isFinite(msg.at)) {
        link.last = performance.now();
        link.rtt = Math.max(1,Math.round(link.last-msg.at));
        return;
      }
      if (!msg || typeof msg.mid!=='string' || msg.mid.length>48) return;
      if (msg.t==='chat' && typeof msg.x==='string' && msg.x.length<=120) {
        NetS.on_chat({u:id,w:seat.nick,x:filterChat(msg.x).text,mid:msg.mid});
      } else if (msg.t==='c' && match && msg.match===match && NetS.s?.lead===id &&
          Array.isArray(msg.l) && msg.l.length<=24 && msg.l.every(q=>Array.isArray(q)
            ? q.length===2 && Number.isInteger(q[0]) && Number.isInteger(q[1]) && q[1]>0 && q[1]<=24
            : q && typeof q==='object' && Object.values(q).every(v=>typeof v==='number'||typeof v==='boolean'))) {
        NetS.on_m({f:id,d:{k:'c',l:msg.l,mid:msg.mid}});
      }
    };
  }
  async function negotiate(id, remote) {
    if (typeof RTCPeerConnection==='undefined') return;
    let link=peers.get(id);
    try {
      if (remote?.type==='answer') {
        if (link?.pc.signalingState==='have-local-offer') await link.pc.setRemoteDescription(remote);
        return;
      }
      if (link) drop(id);
      const pc=new RTCPeerConnection({iceServers:NETC.ice});
      link={pc,id};
      peers.set(id,link);
      pc.onconnectionstatechange = () => {
        if (pc.connectionState!=='failed' || peers.get(id)!==link) return;
        drop(id);
        if (Number(NetS.id)<Number(id)) setTimeout(()=>{
          if (NetS.peer(id) && !peers.has(id) && Srv.open) negotiate(id);
        },4000);
      };
      if (remote) {
        pc.ondatachannel=e=>attach(link,e.channel);
        await pc.setRemoteDescription(remote);
      } else attach(link,pc.createDataChannel('game',{ordered:true}));
      await pc.setLocalDescription(remote ? await pc.createAnswer() : await pc.createOffer());
      if (pc.iceGatheringState!=='complete') await new Promise(resolve=>{
        const timeout=setTimeout(resolve,3500);
        pc.onicegatheringstatechange=()=>{
          if (pc.iceGatheringState==='complete') { clearTimeout(timeout); resolve(); }
        };
      });
      if (peers.get(id)===link) Srv.send({t:'rtc',room,to:id,type:pc.localDescription.type,sdp:pc.localDescription.sdp});
    } catch { if (link && peers.get(id)===link) drop(id); }
  }
  NetS.on_rtc = function(m) {
    if (m.room!==room || !this.peer(m.from) || !['offer','answer'].includes(m.type) ||
        (m.type==='offer')!==(Number(m.from)<Number(this.id))) return;
    negotiate(m.from,{type:m.type,sdp:m.sdp});
  };
  let pairing = false;
  const quick = NetS.quick;
  function startPair() {
    const lobby = NetS.L;
    if (!pairing || !lobby?.quick || lobby.st !== 'lobby' || NetS.role !== 'host' ||
        lobby.seats.length !== 2 || !lobby.seats.every(seat=>seat.rdy && seat.kind!=='bot')) return;
    pairing = false;
    NetS.start().catch(error=>NetS.note(NetS.err(error)));
  }
  NetS.quick = async function() {
    pairing = true;
    try {
      await quick.call(this);
      if (this.role !== 'host') pairing = false;
      startPair();
    } catch (error) {
      pairing = false;
      throw error;
    }
  };
  const onRoom=NetS.on_room, reset=NetS.reset, go=NetS.on_go, close=Srv.close;
  NetS.on_room=function(m) {
    if (room!==m.L.code) clear();
    room=m.L.code;
    onRoom.call(this,m);
    if (typeof App!=='undefined' && App.screen==='room') startPair();
    for (const id of peers.keys()) if (!this.peer(id)) drop(id);
    for (const seat of this.L.seats) {
      if (seat.kind!=='bot' && Number(seat.id)>Number(this.id) && !peers.has(seat.id)) negotiate(seat.id);
    }
  };
  NetS.reset=function(){pairing=false;clear();reset.call(this);};
  Srv.close=function(...args){clear();return close.apply(this,args);};
  NetS.on_go=function(m){match=String(m.b);go.call(this,m);};
  NetS.on_departure = function(m) {
    drop(m.u);
    const name = this.text(m.name,32);
    this.note(m.reason==='offline' ? 'انقطع اتصال {0}' : 'انسحب {0} من الغرفة',name);
  };
  let routeAt = -Infinity, route;
  Object.defineProperty(NetS,'route',{get(){
    const now = performance.now();
    if (now-routeAt < 500) return route;
    routeAt = now;
    const others = (this.L?.seats || []).filter(s=>s.kind!=='bot' && s.id!==this.id && !this.left.has(s.id));
    const samples = others.map(s=>peers.get(s.id)).filter(l=>l?.channel?.readyState==='open' && now-l.last<6000);
    const direct = samples.length>0 && samples.length===others.length;
    const peerTime = samples.length ? Math.max(...samples.map(l=>l.rtt)) : 0;
    const serverTime = Srv.ms ? Math.round(Srv.ms)+' ms' : '…';
    const label = direct ? 'مباشر · '+peerTime+' ms' : peerTime ? 'مباشر '+peerTime+' ms / خادم '+serverTime : 'خادم · '+serverTime;
    route = {direct,label};
    return route;
  }});
  const raw=Srv.raw;
  Srv.raw=function(m) {
    if (this.open && NetS.L) {
      if (m.t==='chat') {
        m.mid=uid();
        send({t:'chat',x:m.x,mid:m.mid});
        NetS.on_chat({u:NetS.id,w:NetS.nick,x:filterChat(m.x).text,mid:m.mid});
      } else if (m.t==='m' && m.d?.k==='c' && match) {
        m.d.mid=uid();
        send({t:'c',match,l:m.d.l,mid:m.d.mid});
      }
    }
    raw.call(this,m);
  };
})();
