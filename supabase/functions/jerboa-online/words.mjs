import { Buffer } from 'node:buffer';
// فلتر الأسماء والمحادثة: يوحّد أشكال الكتابة أولًا (حركات، تطويل، أرقام بدل حروف، حروف متشابهة)، ثم يقارن
import LIST from './words-list.mjs';
const dec = k => Buffer.from(LIST[k], 'base64').toString('utf8').split(' ');
const AR = { 'ى': 'ي', 'ة': 'ه', 'ک': 'ك', 'ی': 'ي', 'ۀ': 'ه', 'ہ': 'ه', 'ھ': 'ه', 'ە': 'ه', 'گ': 'ك', 'پ': 'ب', 'چ': 'ج', 'ژ': 'ز', 'ڤ': 'ف', 'ٱ': 'ا', 'ء': '', 'ڪ': 'ك', 'ﻻ': 'لا' };
// حروف سيريلية ويونانية تشبه اللاتينية تمامًا
const LOOK = { 'а': 'a', 'в': 'b', 'е': 'e', 'ѕ': 's', 'і': 'i', 'ї': 'i', 'ј': 'j', 'к': 'k', 'м': 'm', 'н': 'h', 'о': 'o', 'р': 'p', 'с': 'c', 'т': 't', 'у': 'y', 'х': 'x', 'ԁ': 'd', 'ɡ': 'g', 'α': 'a', 'β': 'b', 'ε': 'e', 'ι': 'i', 'κ': 'k', 'ν': 'v', 'ο': 'o', 'ρ': 'p', 'τ': 't', 'υ': 'u', 'χ': 'x', 'ı': 'i', 'ł': 'l', 'ø': 'o', 'ß': 'ss', 'æ': 'ae' };
const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', '$': 's', '!': 'i', '€': 'e', '£': 'l', '+': 't' };
const HIDDEN = /[\u0000-\u001f\u007f-\u009f\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u3164\ufe00-\ufe0f\ufeff\uffa0\ufff0-\uffff]/g;
// تشكيل موحد: بلا حركات ولا علامات مركبة ولا حروف خفية
export const fold = s => { let o = ''; for (const c of String(s).normalize('NFKC').replace(HIDDEN, '').replace(/ـ/g, '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase()) o += AR[c] ?? (c >= '٠' && c <= '٩' ? c.charCodeAt(0) - 1632 : c >= '۰' && c <= '۹' ? c.charCodeAt(0) - 1776 : c); return o; };
const map = (s, M) => { let o = ''; for (const c of s) o += M[c] ?? c; return o; };
const only = s => s.replace(/[^\p{L}\p{N}]/gu, ''), runs = (s, n) => s.replace(/(.)\1+/gu, (m, c) => c.repeat(Math.min(n, [...m].length)));
// مفتاح التفرد: اسمان يبدوان متشابهين لهما المفتاح نفسه، فلا يُسجَّل الثاني
export const nameKey = s => only(map(map(fold(s), LOOK), LEET));

let any = [], word = new Map(), safe = new Set(), own = new Set(), cust = { block: [], allow: [], own: [] };
const clean1 = w => only(fold(w));
export function setCustom(c = {}) {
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
export function bad(s) {
  const T = tokens(s); for (const t of T) { const b = badToken(t); if (b) return b; } if (T.length < 2) return null;
  const J = forms(T.join('')); for (const f of J) for (const q of any) if (q.length > 3 && f.includes(q) && !T.some(t => only(fold(t)).length > 3 && safe.has(only(fold(t)))) && ![...safe].some(x => x.includes(q) && f.includes(x))) return q;
  let run = ''; for (const t of [...T, '##']) if ([...t].length === 1) run += t; else { if ([...run].length > 1) { const b = badToken(run); if (b) return b; } run = ''; } return null;
}
const LINK = /(https?:|www\.|discord|t\.me|\p{L}\.(com|net|org|gg|io|me|ru|xyz|info|link|co|tv|app|site|online|shop)\b)/iu;
export const NAME = { min: 3, max: 14 };
// يعيد null إذا كان الاسم مقبولًا، أو سبب الرفض
// مسافات مكررة أو في الطرفين خطأ كتابة لا مخالفة، فنصلحها قبل الفحص
export const neat = s => String(s ?? '').slice(0, 80).replace(/[ \t\u00a0]+/g, ' ').trim();
export function checkName(s) {
  s = String(s ?? ''); const n = [...s].length; if (s !== s.trim() || /\s{2,}/.test(s) || HIDDEN.test(s)) { HIDDEN.lastIndex = 0; return 'chars'; } HIDDEN.lastIndex = 0; if (n < NAME.min) return 'short'; if (n > NAME.max) return 'long';
  if (!/^[\p{L}\p{M}\p{N} _.\-]+$/u.test(s) || (s.match(/\p{M}/gu) || []).length > n / 2) return 'chars'; if ((s.match(/\p{L}/gu) || []).length < 2) return 'letters'; const lat = /\p{Script=Latin}/u.test(s), oth = /\p{Script=Cyrillic}|\p{Script=Greek}/u.test(s); if (lat && oth) return 'mix';
  if (LINK.test(s)) return 'link'; const k = nameKey(s); if (k.length < 2) return 'letters'; if (own.has(k) || /^(the)?admin|^moderator|^xmcgame|^ادمن|^الادمن|^مشرفال/.test(k) || own.has(k.replace(/\d+$/, ''))) return 'own'; if (bad(s)) return 'bad'; return null;
}
// للنصوص القصيرة التي يراها الآخرون: اسم الفريق وأسماء الجنود
export const okText = s => !bad(s) && !LINK.test(String(s));
// المحادثة: تُخفى الكلمة الممنوعة والروابط بنجوم ويبقى باقي الكلام
export function cleanText(s, max = 120) {
  s = String(s ?? '').replace(HIDDEN, '').replace(/\s+/g, ' ').trim(); s = [...s].slice(0, max).join(''); let hit = 0; const star = t => { hit = 1; return '*'.repeat(Math.min(8, [...t].length)); };
  s = s.replace(/(?:https?:\/\/|www\.)\S+|\S*(?:discord\.gg|t\.me)\S*|[\p{L}\p{N}-]+\.(?:com|net|org|gg|io|ru|xyz|info|link|site|online|shop)\b\S*/giu, star); s = s.replace(/(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$!][\s.\-_*]+){1,}[\p{L}\p{N}@$!](?![\p{L}\p{N}])/gu, m => badToken(m.replace(/[\s.\-_*]+/g, '')) ? star(m) : m); s = s.split(' ').map(t => bad(t) ? star(t) : t).join(' ');
  if (!hit && bad(s)) { s = s.split(' ').map(star).join(' '); } return { text: s, hit };
}
setCustom();

