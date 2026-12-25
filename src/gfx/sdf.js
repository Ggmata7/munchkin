// Pele contínua das montarias: formas simples fundidas numa superfície só, sem emendas. Arreios, mantas e placas são medidos sobre essa pele, por isso encostam nela em vez de flutuar ou atravessar.
import * as THREE from 'three'; import { COLS, ROWS, cellOf } from './atlas.js'; import { tube } from './geo.js';
const V = p => new THREE.Vector3(...p), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => Math.min(b, Math.max(a, x)), len = Math.hypot;
export const smax = (a, b, k) => -smin(-a, -b, k);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
export const curve = pts => { const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'); return t => c.getPoint(clamp(t, 0, 1)).toArray(); };
// linha central do corpo: em cada ponto, para onde fica o dorso (a = 0) e os lados (a = ±90°)
export const spine = pts => { const c = curve(pts), T = t => { const a = c(clamp(t - .01, 0, .98)), b = c(clamp(t + .01, .02, 1)), l = len(b[1] - a[1], b[2] - a[2]); return [0, (b[1] - a[1]) / l, (b[2] - a[2]) / l]; }; return (s, a) => { const t = T(s), up = [0, t[2], -t[1]]; return [c(s), [Math.sin(a), up[1] * Math.cos(a), up[2] * Math.cos(a)]]; }; };

export class Skin {
  constructor(B = .17) { this.p = []; this.B = B; }
  prim(f, lo, hi, j, k) { this.p.push({ f, lo, hi, j, k, limb: this.out }); return this; }
  // o que vier dentro de 'loose' (patas, braços) entra na pele, mas não atrapalha as medidas de arreios e placas do tronco
  loose(fn) { this.out = true; fn(this); this.out = false; return this; }
  // membro: tubo grosso que segue uma curva; rs = raios ao longo dela
  limb(pts, rs, j, k = .1, n = pts.length > 2 ? (pts.length - 1) * 3 : 1) {
    const c = curve(pts), R = t => { const x = t * (rs.length - 1), i = Math.min(x | 0, rs.length - 2); return mix(rs[i], rs[i + 1], x - i); }, P = Array.from({ length: n + 1 }, (_, i) => [...(n === 1 ? pts[i] : c(i / n)), R(i / n)]), S = P.slice(1).map((b, i) => { const a = P[i], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return [...a, ...d, b[3] - a[3], 1 / Math.max(1e-9, d[0] * d[0] + d[1] * d[1] + d[2] * d[2])]; });
    const f = (x, y, z) => { let m = 1e9; for (const [ax, ay, az, ar, dx, dy, dz, dr, il] of S) { const px = x - ax, py = y - ay, pz = z - az; let t = (px * dx + py * dy + pz * dz) * il; t = t < 0 ? 0 : t > 1 ? 1 : t; const u = px - dx * t, v = py - dy * t, w = pz - dz * t, d = Math.sqrt(u * u + v * v + w * w) - ar - dr * t; if (d < m) m = d; } return m; };
    return this.prim(f, [0, 1, 2].map(i => Math.min(...P.map(p => p[i] - p[3]))), [0, 1, 2].map(i => Math.max(...P.map(p => p[i] + p[3]))), j, k);
  }
  ball(c, r, j, k = .1) { const [a, b, e] = Array.isArray(r) ? r : [r, r, r]; return this.prim((x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const p = len(x / a, y / b, z / e), q = len(x / a / a, y / b / b, z / e / e); return q < 1e-6 ? -Math.min(a, b, e) : p * (p - 1) / q; }, [c[0] - a, c[1] - b, c[2] - e], [c[0] + a, c[1] + b, c[2] + e], j, k); }
  // caixa arredondada; h = meias medidas, tilt = giro em X
  box(c, h, r, j, k = .1, tilt = 0) { const C = Math.cos(tilt), S = Math.sin(tilt), R = len(h[1], h[2]); return this.prim((x, y, z) => { x -= c[0]; y -= c[1]; z -= c[2]; const Y = y * C + z * S, Z = -y * S + z * C, a = Math.abs(x) - h[0] + r, b = Math.abs(Y) - h[1] + r, e = Math.abs(Z) - h[2] + r; return len(Math.max(a, 0), Math.max(b, 0), Math.max(e, 0)) + Math.min(Math.max(a, b, e), 0) - r; }, [c[0] - h[0], c[1] - R, c[2] - R], [c[0] + h[0], c[1] + R, c[2] + R], j, k); }
  pair(fn) { fn(1); fn(-1); return this; }
  d(x, y, z) { let m = 1e9; for (const p of this.p) { const a = p.lo, b = p.hi, u = Math.max(a[0] - x, 0, x - b[0]), v = Math.max(a[1] - y, 0, y - b[1]), w = Math.max(a[2] - z, 0, z - b[2]); if (m < 1e8 && Math.sqrt(u * u + v * v + w * w) > m + p.k) continue; const q = p.f(x, y, z); m = m > 1e8 ? q : smin(m, q, p.k); } return m; }
  grad(x, y, z, e = .004) { const a = this.d(x + e, y, z) - this.d(x - e, y, z), b = this.d(x, y + e, z) - this.d(x, y - e, z), c = this.d(x, y, z + e) - this.d(x, y, z - e), l = len(a, b, c) || 1; return [a / l, b / l, c / l]; }
  // de dentro para fora, até ficar 'lift' acima da pele
  ray([c, d], lift = 0) { let t = 0; for (let i = 0; i < 26; i++) { const e = lift - this.d(c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t); t += e; if (Math.abs(e) < 6e-4) break; } return [c[0] + d[0] * t, c[1] + d[1] * t, c[2] + d[2] * t]; }
  // quanto cada osso puxa um ponto
  pull(x, y, z, B = this.B) { const w = {}, q = this.p.map(p => p.f(x, y, z)), m = Math.min(...q); q.forEach((d, i) => { const v = Math.max(0, 1 - (d - m) / B) ** 2, j = this.p[i].j; if (v > (w[j] || 0)) w[j] = v; }); const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((a, e) => a + e[1], 0); return [0, 1, 2, 3].map(i => l[i] ? [+l[i][0], l[i][1] / s] : [0, 0]); }
  // malha: uma rede de quadrados colada na superfície. Feita em fatias (yield), para poder ser adiantada aos poucos entre um quadro e outro
  mesh(role, h) { const g = this.weave(role, h); let r; do r = g.next(); while (!r.done); return r.value; }
  *weave(role, h = .047) {
    const lo = [0, 1, 2].map(i => Math.min(...this.p.map(p => p.lo[i])) - h * 2.5), hi = [0, 1, 2].map(i => Math.max(...this.p.map(p => p.hi[i])) + h * 2.5), N = [0, 1, 2].map(i => Math.ceil((hi[i] - lo[i]) / h) + 1), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz).fill(1e3), at = (i, j, k) => i + nx * (j + ny * k);
    for (const p of this.p) { const m = p.k + h * 2, a = p.lo.map((v, i) => clamp(Math.floor((v - m - lo[i]) / h), 0, N[i] - 1)), b = p.hi.map((v, i) => clamp(Math.ceil((v + m - lo[i]) / h), 0, N[i] - 1)); for (let k = a[2]; k <= b[2]; k++) { for (let j = a[1]; j <= b[1]; j++) for (let i = a[0]; i <= b[0]; i++) { const o = at(i, j, k), q = p.f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h); F[o] = F[o] > 900 ? q : smin(F[o], q, p.k); } yield; } }
    const id = new Int32Array(F.length).fill(-1), pos = [], nor = [], si = [], sw = [], idx = [], E = []; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
    for (let k = 0; k < nz - 1; k++) { yield; for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) { const v = [0, 1, 2, 3, 4, 5, 6, 7].map(c => F[at(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]); let n = 0, x = 0, y = 0, z = 0; for (const [a, b] of E) { if (v[a] < 0 === v[b] < 0) continue; const t = v[a] / (v[a] - v[b]), q = s => (a >> s & 1) + ((b >> s & 1) - (a >> s & 1)) * t; x += q(0); y += q(1); z += q(2); n++; } if (!n) continue;
      let P = [lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h], g = [v[1] + v[3] + v[5] + v[7] - v[0] - v[2] - v[4] - v[6], v[2] + v[3] + v[6] + v[7] - v[0] - v[1] - v[4] - v[5], v[4] + v[5] + v[6] + v[7] - v[0] - v[1] - v[2] - v[3]]; const l = len(...g) || 1; for (let q = 0; q < 2; q++) { const d = this.d(...P) / l; P = P.map((c, e) => c - g[e] * d); } g = this.grad(...P); id[at(i, j, k)] = pos.length / 3; pos.push(...P); nor.push(...g); for (const [b, w] of this.pull(...P)) { si.push(b); sw.push(w); } } }
    const quad = (a, b, c, d, f) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
    for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[at(i, j, k)] < 0; if (s !== F[at(i + 1, j, k)] < 0) quad(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j, k)], id[at(i, j - 1, k)], s); if (s !== F[at(i, j + 1, k)] < 0) quad(id[at(i - 1, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], id[at(i, j, k - 1)], s); if (s !== F[at(i, j, k + 1)] < 0) quad(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i, j, k)], id[at(i - 1, j, k)], s); }
    const [cx, cy] = cellOf(role), n = pos.length / 3, uv = new Float32Array(n * 2), Y0 = lo[1], Y1 = hi[1]; for (let i = 0; i < n; i++) { const v = .08 + .42 * (1 - (pos[i * 3 + 1] - Y0) / (Y1 - Y0)) + .4 * (.5 - .5 * nor[i * 3 + 1]); uv[i * 2] = (cx + .5) / COLS; uv[i * 2 + 1] = (cy + clamp(v, .06, .92)) / ROWS; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(idx); return g;
  }
  // dá ossos a uma malha comum (arreios), pela distância à pele
  dress(g) { const p = g.attributes.position, n = p.count, si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), memo = new Map(); for (let i = 0; i < n; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), key = Math.round(x * 500) + 1e4 * Math.round(y * 500) + 1e8 * Math.round(z * 500); let w = memo.get(key); if (!w) memo.set(key, w = this.pull(x, y, z)); for (let j = 0; j < 4; j++) { si[i * 4 + j] = w[j][0]; sw[i * 4 + j] = w[j][1]; } } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return g; }
  /* ---------- o que se veste sobre a pele ---------- */
  // placa: fn(u, v) diz de onde sai e para onde vai cada raio; lift pode variar
  patch(b, role, fn, { n = 10, m = 16, lift = .02, sink = -.02, wrap = false, crease = 42, rim, rimR = .014 } = {}) {
    const L = typeof lift === 'function' ? lift : () => lift, P = [], Q = []; for (let i = 0; i <= n; i++) { P.push([]); Q.push([]); for (let j = 0; j <= m; j++) { const r = fn(i / n, j / m); P[i].push(this.ray(r, L(i / n, j / m))); Q[i].push(this.ray(r, sink)); } }
    b.add(shell(P, Q, wrap), role, null, null, null, { crease }); if (rim) { const e = [...P[0], ...(wrap ? [] : P.slice(1).map(r => r[m])), ...(wrap ? [] : P[n].slice(0, m).reverse()), ...(wrap ? [] : P.slice(1, n).reverse().map(r => r[0])), P[0][0]]; b.add(tube(e, rimR, Math.ceil(e.length * 1.3), 6), rim); if (wrap) b.add(tube([...P[n], P[n][0]], rimR, m * 2, 6), rim); } return P;
  }
  // cinta: tubo achatado colado na pele
  strap(b, role, rays, r = .018, lift = .006) { const p = rays.map(q => q.length === 2 ? this.ray(q, lift) : q); b.add(tube(p, r, p.length * 4, 8), role); return p; }
  // manta: acompanha o lombo até a parte mais larga e dali cai reta
  drape(b, role, trim, { z0, z1, cy, yb, lift = .035, n = 14, m = 15, flare = .1, r = .02 }) {
    const col = z => { const L = [], Y = yb((z - z0) / (z1 - z0)); let top = -1; for (let k = 0; k <= 60; k++) { const a = k / 60 * 2.2, p = this.ray([[0, cy, z], [Math.sin(a), Math.cos(a), 0]], lift); if (p[0] < top - 1e-3 || p[1] < Y) break; top = p[0]; L.push([p[0], p[1]]); } const e = L.at(-1); if (e[1] > Y) for (let k = 1; k <= 8; k++) L.push([e[0] + (e[1] - Y) * k / 8 * flare, mix(e[1], Y, k / 8)]);
      const s = [0]; for (let k = 1; k < L.length; k++) s.push(s[k - 1] + len(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1])); return Array.from({ length: m + 1 }, (_, i) => { const t = i / m * s.at(-1); let k = 1; while (k < s.length - 1 && s[k] < t) k++; const f = clamp((t - s[k - 1]) / Math.max(1e-6, s[k] - s[k - 1]), 0, 1); return [mix(L[k - 1][0], L[k][0], f), mix(L[k - 1][1], L[k][1], f), z]; }); };
    const P = [], Q = []; for (let i = 0; i <= n; i++) { const c = col(mix(z0, z1, i / n)), full = [...c.slice(1).reverse().map(([x, y, z]) => [-x, y, z]), ...c]; P.push(full); }
    for (const row of P) Q.push(row.map((p, j) => { const a = row[Math.max(0, j - 1)], c = row[Math.min(row.length - 1, j + 1)], l = len(c[0] - a[0], c[1] - a[1]) || 1; return [p[0] + (c[1] - a[1]) / l * .024, p[1] - (c[0] - a[0]) / l * .024, p[2]]; }));
    b.add(shell(P, Q), role, null, null, null, { crease: 60 }); if (trim) { const M = P[0].length - 1, e = [...P[0], ...P.slice(1).map(q => q[M]), ...P[n].slice(0, M).reverse(), ...P.slice(1, n).reverse().map(q => q[0]), P[0][0]]; b.add(tube(e, r, Math.ceil(e.length * 1.4), 7), trim); }
    return (u, v) => { const i = Math.round(clamp(u, 0, 1) * n), j = Math.round(m + v * m); return P[i][j]; };
  }
}
// casca fechada entre duas grades de pontos (fora e dentro)
export function shell(P, Q, wrap) {
  const n = P.length, m = P[0].length, pos = [...P.flat(2), ...Q.flat(2)], idx = [], o = (i, j) => i * m + j, k = n * m, a = P[n >> 1][m >> 1], b = P[(n >> 1) + (n > 2 ? 1 : 0)]?.[m >> 1] || P[n - 1][m >> 1], a2 = P[(n >> 1) - 1][m >> 1], c = P[n >> 1][(m >> 1) + 1], q = Q[n >> 1][m >> 1], A = V(b).sub(V(a2)), B = V(c).sub(V(a)), out = A.cross(B).dot(V(a).sub(V(q))) > 0;
  const f = (x, y, z, w, s) => (out === s ? idx.push(x, y, z, x, z, w) : idx.push(x, z, y, x, w, z)); for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { f(o(i, j), o(i + 1, j), o(i + 1, j + 1), o(i, j + 1), true); f(k + o(i, j), k + o(i + 1, j), k + o(i + 1, j + 1), k + o(i, j + 1), false); }
  for (let j = 0; j < m - 1; j++) { f(o(0, j), o(0, j + 1), k + o(0, j + 1), k + o(0, j), true); f(o(n - 1, j), o(n - 1, j + 1), k + o(n - 1, j + 1), k + o(n - 1, j), false); } if (!wrap) for (let i = 0; i < n - 1; i++) { f(o(i, 0), o(i + 1, 0), k + o(i + 1, 0), k + o(i, 0), false); f(o(i, m - 1), o(i + 1, m - 1), k + o(i + 1, m - 1), k + o(i, m - 1), true); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.w = 1; return g;
}
