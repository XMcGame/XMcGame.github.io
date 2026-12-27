// ===== محرك النحت: دوال مسافة (SDF) تتحول إلى شبكات ملساء بخوارزمية Surface Nets =====
const smin = (a, b, k) => { const h = k - Math.abs(a - b), m = a < b ? a : b; return h <= 0 ? m : m - h * h * .25 / k; };
const smax = (a, b, k) => -smin(-a, -b, k);
function rotM(r) { // مصفوفة دوران Rz·Ry·Rx (صفوف)
  const cx = Math.cos(r[0]), sx = Math.sin(r[0]), cy = Math.cos(r[1]), sy = Math.sin(r[1]), cz = Math.cos(r[2]), sz = Math.sin(r[2]);
  return [cz * cy, cz * sy * sx - sz * cx, cz * sy * cx + sz * sx, sz * cy, sz * sy * sx + cz * cx, sz * sy * cx - cz * sx, -sy, cy * sx, cy * cx];
}
const S = {
  at(f, c, r) { const m = rotM(r || [0, 0, 0]), a = c[0], b = c[1], d = c[2]; return (x, y, z) => { x -= a; y -= b; z -= d; return f(m[0] * x + m[3] * y + m[6] * z, m[1] * x + m[4] * y + m[7] * z, m[2] * x + m[5] * y + m[8] * z); }; },
  // محاور محلية صريحة u,v,w
  basis(f, c, u, v, w) { return (x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; return f(x * u[0] + y * u[1] + z * u[2], x * v[0] + y * v[1] + z * v[2], x * w[0] + y * w[1] + z * w[2]); }; },
  ell0(a, b, d) { const m = -Math.min(a, b, d); return (x, y, z) => { x /= a; y /= b; z /= d; const k0 = Math.sqrt(x * x + y * y + z * z); x /= a; y /= b; z /= d; const k1 = Math.sqrt(x * x + y * y + z * z); return k1 < 1e-9 ? m : k0 * (k0 - 1) / k1; }; },
  ell(c, r, rot) { const g = S.ell0(r[0], r[1], r[2]); if (rot) return S.at(g, c, rot); const a = c[0], b = c[1], d = c[2]; return (x, y, z) => g(x - a, y - b, z - d); },
  cone(a, b, r1, r2 = r1) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], L = 1 / (bx * bx + by * by + bz * bz || 1), dr = r2 - r1; return (x, y, z) => { x -= a[0]; y -= a[1]; z -= a[2]; let t = (x * bx + y * by + z * bz) * L; t = t < 0 ? 0 : t > 1 ? 1 : t; x -= bx * t; y -= by * t; z -= bz * t; return Math.sqrt(x * x + y * y + z * z) - r1 - dr * t; }; },
  box(c, h, rd = .4, rot) { const a = h[0] - rd, b = h[1] - rd, d = h[2] - rd, g = (x, y, z) => { x = Math.abs(x) - a; y = Math.abs(y) - b; z = Math.abs(z) - d; const X = x > 0 ? x : 0, Y = y > 0 ? y : 0, Z = z > 0 ? z : 0; return Math.sqrt(X * X + Y * Y + Z * Z) + Math.min(Math.max(x, y, z), 0) - rd; }; return S.at(g, c, rot); },
  tor(c, R, r, rot, ez = 1, fy = 1) { return S.at((x, y, z) => { z /= ez; y /= fy; const q = Math.sqrt(x * x + z * z) - R; return (Math.sqrt(q * q + y * y) - r) * Math.min(ez, fy, 1); }, c, rot); },
  cyl(c, R, h, rd = .3, rot, ez = 1) { return S.at((x, y, z) => { z /= ez; const q = Math.sqrt(x * x + z * z) - R + rd, w = Math.abs(y) - h + rd, Q = q > 0 ? q : 0, Wv = w > 0 ? w : 0; return Math.sqrt(Q * Q + Wv * Wv) + Math.min(Math.max(q, w), 0) - rd; }, c, rot); },
  half(n, d) { return (x, y, z) => n[0] * x + n[1] * y + n[2] * z - d; },
  uni(k, ...f) { const n = f.length; if (n === 2) { const a = f[0], b = f[1]; return (x, y, z) => smin(a(x, y, z), b(x, y, z), k); } return (x, y, z) => { let d = f[0](x, y, z); for (let i = 1; i < n; i++) d = smin(d, f[i](x, y, z), k); return d; }; },
  cut(k, a, ...b) { return (x, y, z) => { let d = a(x, y, z); for (let i = 0; i < b.length; i++) d = smax(d, -b[i](x, y, z), k); return d; }; },
  both(k, a, ...b) { return (x, y, z) => { let d = a(x, y, z); for (let i = 0; i < b.length; i++) d = smax(d, b[i](x, y, z), k); return d; }; },
  grow(a, t) { return (x, y, z) => a(x, y, z) - t; },
  mir(a) { return (x, y, z) => a(x < 0 ? -x : x, y, z); },
  add(a, g) { return (x, y, z) => a(x, y, z) + g(x, y, z); }
};
function sculpt(f, lo, hi, s, o = {}) {
  const nx = Math.ceil((hi[0] - lo[0]) / s) + 2, ny = Math.ceil((hi[1] - lo[1]) / s) + 2, nz = Math.ceil((hi[2] - lo[2]) / s) + 2, sy = nx, sz = nx * ny, N = sz * nz, g = new Float32Array(N), done = new Uint8Array(N), B = 4, lim = s * B * .5 * 1.7321 * 1.5 + (o.slack || .5), act = [];
  for (let bz = 0; bz < nz; bz += B) for (let by = 0; by < ny; by += B) for (let bx = 0; bx < nx; bx += B) {
    const d = f(lo[0] + (bx + 2) * s, lo[1] + (by + 2) * s, lo[2] + (bz + 2) * s); if (Math.abs(d) > lim) { const v = d > 0 ? 9 : -9; for (let k = bz; k < Math.min(nz, bz + B); k++) for (let j = by; j < Math.min(ny, by + B); j++) g.fill(v, k * sz + j * sy + bx, k * sz + j * sy + Math.min(nx, bx + B)); } else act.push(bx, by, bz);
  }
  for (let q = 0; q < act.length; q += 3) for (let k = act[q + 2]; k <= Math.min(nz - 1, act[q + 2] + B); k++) for (let j = act[q + 1]; j <= Math.min(ny - 1, act[q + 1] + B); j++) for (let i = act[q]; i <= Math.min(nx - 1, act[q] + B); i++) { const id = k * sz + j * sy + i; if (!done[id]) { done[id] = 1; g[id] = f(lo[0] + i * s, lo[1] + j * s, lo[2] + k * s); } }
  const vid = new Int32Array(N).fill(-1), P = [], cells = [], cr = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], ed = [0, 1, 0, 2, 1, 3, 2, 3, 4, 5, 4, 6, 5, 7, 6, 7, 0, 4, 1, 5, 2, 6, 3, 7];
  for (let q = 0; q < act.length; q += 3) for (let k = act[q + 2]; k < Math.min(nz - 1, act[q + 2] + B); k++) for (let j = act[q + 1]; j < Math.min(ny - 1, act[q + 1] + B); j++) for (let i = act[q]; i < Math.min(nx - 1, act[q] + B); i++) {
    const id = k * sz + j * sy + i; let m = 0; for (let c = 0; c < 8; c++) if (g[id + cr[c]] < 0) m |= 1 << c; if (m === 0 || m === 255) continue; let x = 0, y = 0, z = 0, n = 0;
    for (let e = 0; e < 24; e += 2) { const a = ed[e], b = ed[e + 1]; if ((m >> a & 1) === (m >> b & 1)) continue; const va = g[id + cr[a]], vb = g[id + cr[b]], t = va / (va - vb); x += (a & 1) + ((b & 1) - (a & 1)) * t; y += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; z += (a >> 2) + ((b >> 2) - (a >> 2)) * t; n++; }
    vid[id] = P.length / 3; P.push(lo[0] + (i + x / n) * s, lo[1] + (j + y / n) * s, lo[2] + (k + z / n) * s); cells.push(i, j, k, id);
  }
  const I = [], quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (fl) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); };
  for (let q = 0; q < cells.length; q += 4) { const i = cells[q], j = cells[q + 1], k = cells[q + 2], id = cells[q + 3], v = g[id] < 0; if (j > 0 && k > 0 && v !== g[id + 1] < 0) quad(vid[id - sy - sz], vid[id - sz], vid[id], vid[id - sy], v); if (i > 0 && k > 0 && v !== g[id + sy] < 0) quad(vid[id - 1 - sz], vid[id - sz], vid[id], vid[id - 1], !v); if (i > 0 && j > 0 && v !== g[id + sz] < 0) quad(vid[id - 1 - sy], vid[id - sy], vid[id], vid[id - 1], v); }
  const Nn = new Float32Array(P.length), e = o.ne || .22; // إسقاط على السطح ثم ناظم من تدرّج الدالة
  for (let v = 0; v < P.length; v += 3) for (let it = 0; it < 2; it++) {
    const x = P[v], y = P[v + 1], z = P[v + 2]; let a = f(x + e, y, z) - f(x - e, y, z), b = f(x, y + e, z) - f(x, y - e, z), c = f(x, y, z + e) - f(x, y, z - e); const l = Math.sqrt(a * a + b * b + c * c) || 1; a /= l; b /= l; c /= l; Nn[v] = a; Nn[v + 1] = b; Nn[v + 2] = c;
    if (!it) { const d = clamp(f(x, y, z), -s * .5, s * .5); P[v] -= a * d; P[v + 1] -= b * d; P[v + 2] -= c * d; }
  }
  return { p: P, n: Nn, i: I };
}
// ----- عدة النمذجة للأسلحة والأشياء الصلبة -----
const K = {
  xf(m, t = {}) { const p = t.p || [0, 0, 0], R = rotM(t.r || [0, 0, 0]), s = typeof t.s === 'number' ? [t.s, t.s, t.s] : t.s || [1, 1, 1], P = m.p, N = m.n, fl = s[0] * s[1] * s[2] < 0; for (let i = 0; i < P.length; i += 3) { const x = P[i] * s[0], y = P[i + 1] * s[1], z = P[i + 2] * s[2]; P[i] = R[0] * x + R[1] * y + R[2] * z + p[0]; P[i + 1] = R[3] * x + R[4] * y + R[5] * z + p[1]; P[i + 2] = R[6] * x + R[7] * y + R[8] * z + p[2]; let a = N[i] / s[0], b = N[i + 1] / s[1], c = N[i + 2] / s[2]; const l = Math.hypot(a, b, c) || 1; a /= l; b /= l; c /= l; N[i] = R[0] * a + R[1] * b + R[2] * c; N[i + 1] = R[3] * a + R[4] * b + R[5] * c; N[i + 2] = R[6] * a + R[7] * b + R[8] * c; } if (fl) for (let i = 0; i < m.i.length; i += 3) { const q = m.i[i]; m.i[i] = m.i[i + 1]; m.i[i + 1] = q; } return m; },
  // مجسم دوراني حول Y: النقاط [نصف القطر، الارتفاع] من أسفل لأعلى، والحواف الحادة تبقى حادة
  lathe(pr, seg = 30, fn) {
    const P = [], N = [], I = [], sn = []; for (let i = 0; i < pr.length - 1; i++) { const dr = pr[i + 1][0] - pr[i][0], dy = pr[i + 1][1] - pr[i][1], l = Math.hypot(dr, dy) || 1; sn.push([dy / l, -dr / l]); }
    const rows = []; const row = (q, n) => { const st = P.length / 3; for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, k = fn ? fn(a, q[1]) : 1, c = Math.cos(a), s = Math.sin(a); P.push(q[0] * c * k, q[1], q[0] * s * k); N.push(n[0] * c, n[1], n[0] * s); } return st; };
    for (let i = 0; i < sn.length; i++) { const mixN = k => { if (k < 0 || k >= sn.length) return sn[i]; const d = sn[i][0] * sn[k][0] + sn[i][1] * sn[k][1]; if (d < .78) return sn[i]; const x = sn[i][0] + sn[k][0], y = sn[i][1] + sn[k][1], l = Math.hypot(x, y); return [x / l, y / l]; }; const a = row(pr[i], mixN(i - 1)), b = row(pr[i + 1], mixN(i + 1)); for (let j = 0; j < seg; j++) I.push(a + j, b + j, b + j + 1, a + j, b + j + 1, a + j + 1); }
    return { p: P, n: N, i: I };
  },
  sm(pr, n = 5) { const o = []; for (let i = 0; i < pr.length - 1; i++) { const a = pr[Math.max(0, i - 1)], b = pr[i], c = pr[i + 1], d = pr[Math.min(pr.length - 1, i + 2)]; for (let k = 0; k < n; k++) { const t = k / n, t2 = t * t, t3 = t2 * t, f = j => Math.max(j ? -1e9 : 0, .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t2 + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t3)); o.push([f(0), f(1)]); } } o.push(pr[pr.length - 1]); return o; },
  // نفسه حول X: النقاط [x، نصف القطر]
  turn(pr, seg, fn) { return K.xf(K.lathe(pr.map(q => [q[1], q[0]]), seg, fn), { r: [0, 0, -Math.PI / 2] }); },
  box(w, h, d, r = .5, tp) {
    r = Math.min(r, w / 2, h / 2, d / 2); const H = [w / 2, h / 2, d / 2], ax = H.map(h => [-h, -h + r * .3, -h + r, h - r, h - r * .3, h]), P = [], N = [], I = [];
    for (let f = 0; f < 6; f++) { const a = f >> 1, sg = f & 1 ? 1 : -1, u = (a + 1) % 3, v = (a + 2) % 3, st = P.length / 3; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const q = [0, 0, 0]; q[a] = sg * H[a]; q[u] = ax[u][i]; q[v] = ax[v][j]; const c = q.map((x, k) => clamp(x, -H[k] + r, H[k] - r)), n = q.map((x, k) => x - c[k]), l = Math.hypot(...n) || 1; for (let k = 0; k < 3; k++) { P.push(c[k] + n[k] / l * r); N.push(n[k] / l); } } for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { const A = st + i * 6 + j, Bq = A + 6; if (sg > 0) I.push(A, Bq, Bq + 1, A, Bq + 1, A + 1); else I.push(A, Bq + 1, Bq, A, A + 1, Bq + 1); } }
    if (tp) for (let i = 0; i < P.length; i += 3) { const k = tp(P[i], P[i + 1], P[i + 2]); P[i] = k[0]; P[i + 1] = k[1]; P[i + 2] = k[2]; } return { p: P, n: N, i: I };
  },
  ball(r, seg = 18) { const pr = []; for (let i = 0; i <= seg / 2; i++) { const a = -Math.PI / 2 + i / (seg / 2) * Math.PI; pr.push([Math.max(0, Math.cos(a)) * r, Math.sin(a) * r]); } return K.lathe(pr, seg); },
  ring(R, r, seg = 28, s2 = 10, arc = TAU) { const P = [], N = [], I = []; for (let i = 0; i <= seg; i++) for (let j = 0; j <= s2; j++) { const a = i / seg * arc, b = j / s2 * TAU, c = Math.cos(b), s = Math.sin(b); P.push((R + r * c) * Math.cos(a), r * s, (R + r * c) * Math.sin(a)); N.push(c * Math.cos(a), s, c * Math.sin(a)); if (i < seg && j < s2) { const A = i * (s2 + 1) + j; I.push(A, A + 1, A + s2 + 2, A, A + s2 + 2, A + s2 + 1); } } return { p: P, n: N, i: I }; },
  // أنبوب يتبع منحنى بنصف قطر متغير
  tube(pts, r, seg = 10, m = 20, sq = 1) {
    const cv = new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), P = [], N = [], I = [], R = typeof r === 'function' ? r : () => r; let up = new THREE.Vector3(.13, .2, .97).normalize(); const T = new THREE.Vector3(), B = new THREE.Vector3(), Q = new THREE.Vector3();
    for (let i = 0; i <= m; i++) { const t = i / m; cv.getPointAt(t, Q); cv.getTangentAt(t, T); up.addScaledVector(T, -up.dot(T)).normalize(); B.crossVectors(T, up); const rr = R(t); for (let j = 0; j <= seg; j++) { const a = j / seg * TAU, c = Math.cos(a), s = Math.sin(a) * sq; P.push(Q.x + (up.x * c + B.x * s) * rr, Q.y + (up.y * c + B.y * s) * rr, Q.z + (up.z * c + B.z * s) * rr); const n = new THREE.Vector3(up.x * c * sq + B.x * s / sq, up.y * c * sq + B.y * s / sq, up.z * c * sq + B.z * s / sq).normalize(); N.push(n.x, n.y, n.z); if (i < m && j < seg) { const A = i * (seg + 1) + j; I.push(A, A + 1, A + seg + 2, A, A + seg + 2, A + seg + 1); } } }
    for (const e of [0, 1]) { const st = P.length / 3; cv.getPointAt(e, Q); cv.getTangentAt(e, T); if (!e) T.negate(); P.push(Q.x + T.x * R(e) * .5, Q.y + T.y * R(e) * .5, Q.z + T.z * R(e) * .5); N.push(T.x, T.y, T.z); for (let j = 0; j <= seg; j++) { const A = (e ? m * (seg + 1) : 0) + j; P.push(P[A * 3], P[A * 3 + 1], P[A * 3 + 2]); N.push((N[A * 3] + T.x) * .7, (N[A * 3 + 1] + T.y) * .7, (N[A * 3 + 2] + T.z) * .7); if (j < seg) e ? I.push(st, st + 1 + j, st + 2 + j) : I.push(st, st + 2 + j, st + 1 + j); } } return { p: P, n: N, i: I };
  },
  // لوح مبثوق من مسار ثنائي الأبعاد في مستوى XY
  plate(path, d, bv = .5, seg = 10) { const sp = new THREE.Shape(); path(sp); const g = new THREE.ExtrudeGeometry(sp, { depth: Math.max(.01, d - bv * 2), bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: seg }); const q = g.index ? g.toNonIndexed() : g, P = Array.from(q.attributes.position.array); for (let i = 2; i < P.length; i += 3) P[i] -= d / 2 - bv; return K.crease(P, .72); },
  crease(P, lim) { // نواظم ملساء على المنحنيات وحادة على الحواف
    const n = P.length / 9, F = [], map = new Map(), N = new Array(P.length); for (let t = 0; t < n; t++) { const o = t * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx, l = Math.hypot(x, y, z) || 1; F.push([x / l, y / l, z / l, l]); for (let v = 0; v < 3; v++) { const k = Math.round(P[o + v * 3] * 200) + '_' + Math.round(P[o + v * 3 + 1] * 200) + '_' + Math.round(P[o + v * 3 + 2] * 200); let a = map.get(k); if (!a) map.set(k, a = []); a.push(t); } }
    for (let t = 0; t < n; t++) for (let v = 0; v < 3; v++) { const o = t * 9 + v * 3, k = Math.round(P[o] * 200) + '_' + Math.round(P[o + 1] * 200) + '_' + Math.round(P[o + 2] * 200), f = F[t]; let x = 0, y = 0, z = 0; for (const q of map.get(k)) { const g = F[q]; if (g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > lim) { x += g[0] * g[3]; y += g[1] * g[3]; z += g[2] * g[3]; } } const l = Math.hypot(x, y, z) || 1; N[o] = x / l; N[o + 1] = y / l; N[o + 2] = z / l; } const I = []; for (let i = 0; i < P.length / 3; i++) I.push(i); return { p: P, n: N, i: I };
  }
};
// ----- الخامات: لون أساسي + لون ثانٍ + نقش + خشونة + معدنية -----
const PAT = { none: 0, fur: 1, ear: 2, tail: 3, weave: 4, stripe: 5, embro: 6, check: 7, stars: 8, leather: 9, wood: 10, brush: 11, engrave: 12, quilt: 13, mail: 14, tweed: 15, glaze: 16, rope: 17, carpet: 18, gores: 19, swirl: 20, ice: 21, plank: 22, scale: 23, skin: 24, stone: 25, knit: 26, brocade: 27, straw: 28, hazard: 29, wall: 30, trim: 31, log: 32, dirt: 33, lip: 34, leaf: 35, camo: 36, shemagh: 37, massar: 38, peel: 39 };
const FL = { none: 0, fur: 1, eye: 2, team: 3, glass: 4, team2: 5, tint: 6 };
const mt = (c, pat = 'none', o = {}) => ({ c, d: o.d || c, pat: PAT[pat], ro: o.ro ?? .7, me: o.me || 0, sh: o.sh ?? 0, fl: FL[o.fl || 'none'], em: o.em || 0, id: o.id || 0 });
const MT = {
  gold: mt('#f2b53a', 'brush', { d: '#a86a14', ro: .22, me: 1 }), goldE: mt('#f0b030', 'engrave', { d: '#8a4f10', ro: .28, me: 1 }), steel: mt('#c3cddd', 'brush', { d: '#6d7890', ro: .24, me: 1 }), iron: mt('#77839a', 'brush', { d: '#3d465a', ro: .4, me: 1 }), gun: mt('#4a5268', 'brush', { d: '#262b3a', ro: .3, me: 1 }), copper: mt('#d98050', 'brush', { d: '#7a3a1e', ro: .3, me: 1 }), brass: mt('#d9a548', 'brush', { d: '#80561c', ro: .26, me: 1 }), silver: mt('#e6ebf4', 'engrave', { d: '#8590a8', ro: .2, me: 1 }),
  wood: mt('#a9683a', 'wood', { d: '#6a3a20', ro: .55 }), woodD: mt('#74432a', 'wood', { d: '#43241a', ro: .5 }), woodL: mt('#d39a5e', 'wood', { d: '#96602f', ro: .6 }), leather: mt('#8a4e2c', 'leather', { d: '#4f2818', ro: .5, sh: .2 }), leatherD: mt('#4a2e28', 'leather', { d: '#281614', ro: .42, sh: .2 }), rope: mt('#d9bd86', 'rope', { d: '#8f6d3c', ro: .9 }), stone: mt('#a59a94', 'stone', { d: '#6c6268', ro: .95 }), stoneD: mt('#77707e', 'stone', { d: '#4c4656', ro: .95 }), red: mt('#d8352f', 'none', { ro: .3 }), white: mt('#f4f1ea', 'none', { ro: .5 }), black: mt('#2b2530', 'none', { ro: .35 }), ivory: mt('#f3e7cc', 'none', { ro: .4 }), gemR: mt('#ff2d55', 'none', { ro: .04, sh: .6 }), gemB: mt('#2fb4ff', 'none', { ro: .04, sh: .6 }), gemG: mt('#28d487', 'none', { ro: .04, sh: .6 }), glow: mt('#ffd978', 'none', { ro: .5, em: 1 })
};
class Geo {
  constructor() { this.P = []; this.N = []; this.I = []; this.J = []; this.W = []; this.A = []; this.B = []; this.C = []; this.X = []; }
  // skin: دالة أوزان، أو رقم عظمة ثابتة. ao: دالة مسافة للتظليل المحيطي. mask: دالة قناع لوني
  add(m, mat, o = {}) {
    if (o.p || o.r || o.s) m = K.xf(m, o); const st = this.P.length / 3, n = m.p.length / 3, c = hex(mat.c), d = hex(mat.d), ao = o.ao, hid = o.hide ? new Uint8Array(n) : null;
    for (let v = 0; v < n; v++) {
      const i = v * 3, x = m.p[i], y = m.p[i + 1], z = m.p[i + 2], a = m.n[i], b = m.n[i + 1], e = m.n[i + 2]; this.P.push(x, y, z); this.N.push(a, b, e);
      if (typeof o.skin === 'function') { const w = o.skin(x, y, z); this.J.push(w[0], w[1], w[2], w[3]); this.W.push(w[4], w[5], w[6], w[7]); } else { this.J.push(o.skin || 0, 0, 0, 0); this.W.push(255, 0, 0, 0); }
      let oc = 1, dkh = 1; if (ao) { let q = 0; q += Math.max(0, .8 - ao(x + a * .8, y + b * .8, z + e * .8)) * .55; q += Math.max(0, 1.9 - ao(x + a * 1.9, y + b * 1.9, z + e * 1.9)) * .24; q += Math.max(0, 3.8 - ao(x + a * 3.8, y + b * 3.8, z + e * 3.8)) * .1; oc = clamp(1 - q, .12, 1); if (o.skin && o.skin.robe && b < -.55 && y < o.skin.robe - 1) oc *= lerp(1, .22, clamp((-.55 - b) * 5, 0, 1)), dkh = lerp(1, .3, clamp((-.55 - b) * 5, 0, 1)); }
      this.A.push(c[0] * dkh, c[1] * dkh, c[2] * dkh, mat.pat); this.B.push(d[0] * dkh, d[1] * dkh, d[2] * dkh, mat.ro * 255); this.C.push(mat.me * 255, mat.sh * 255, oc * 255, mat.fl); this.X.push(o.mask ? clamp(o.mask(x, y, z, a, b, e), 0, 1) * 255 : 0, mat.em * 255, o.id ?? mat.id, 0); if (hid && o.hide(x, y, z)) hid[v] = 1;
    }
    for (let t = 0; t < m.i.length; t += 3) { const a = m.i[t], b = m.i[t + 1], c = m.i[t + 2]; if (hid && hid[a] && hid[b] && hid[c]) continue; this.I.push(st + a, st + b, st + c); } return this;
  }
  pack() { const n = this.P.length / 3, P = new Float32Array(this.P), N = new Int16Array(n * 4); let x0 = 1e9, y0 = 1e9, z0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = -1e9; for (let i = 0; i < n; i++) { const a = this.N[i * 3], b = this.N[i * 3 + 1], c = this.N[i * 3 + 2], l = 32760 / (Math.hypot(a, b, c) || 1); N[i * 4] = a * l; N[i * 4 + 1] = b * l; N[i * 4 + 2] = c * l; const x = P[i * 3], y = P[i * 3 + 1], z = P[i * 3 + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } return { P, N, J: new Uint8Array(this.J), W: new Uint8Array(this.W), A: new Uint8Array(this.A), B: new Uint8Array(this.B), C: new Uint8Array(this.C), X: new Uint8Array(this.X), I: n > 65535 ? new Uint32Array(this.I) : new Uint16Array(this.I), box: [x0, y0, z0, x1, y1, z1] }; }
  build() { return unpackGeo(this.pack()); }
}
function unpackGeo(d) { const g = new THREE.BufferGeometry(), F = (n, a, k, nm) => g.setAttribute(n, new THREE.BufferAttribute(a, k, nm)); F('position', d.P, 3); F('normal', d.N, 4, true); F('aJ', d.J, 4, false); F('aW', d.W, 4, true); F('aA', d.A, 4, true); F('aB', d.B, 4, true); F('aC', d.C, 4, true); F('aX', d.X, 4, true); g.setIndex(new THREE.BufferAttribute(d.I, 1)); const b = d.box; g.boundingBox = new THREE.Box3(new THREE.Vector3(b[0], b[1], b[2]), new THREE.Vector3(b[3], b[4], b[5])); g.userData.tris = d.I.length / 3; return g; }
