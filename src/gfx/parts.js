// Peças de ornamento reutilizáveis: asas, penas, coroas, penachos, ombreiras, capas, emblemas, gemas.
import { box, sph, dome, cyl, cone, tor, ring, lathe, gem, oct, flat, plate, sheet, tube, warp, wrap, star, mirror, loop, band as hug, TAU, PI, rad } from './geo.js';
const S = Math.sin, C = Math.cos;

// pena: gota achatada com quilha; aponta para +Y
export const feather = (l = .4, w = .13, d = .035, bend = .12) => warp(sheet(1, 1, d, 6, 12, t => w * Math.pow(S(PI * Math.min(1, .12 + t * .88)), .7) * (t < .55 ? 1 : 1)), p => { p.y = (p.y + .5) * l; p.z += bend * (p.y / l) ** 2 * l - Math.abs(p.x) * .25; });
// pluma longa que sobe e cai para trás numa curva; base na origem, cresce em +Y e deita em -Z
export const plume = (l = .8, w = .24, curl = 1.9) => { const g = sheet(1, 1, .05, 8, 22, t => { const u = 1 - t; return w * Math.pow(Math.max(0, S(PI * (.07 + u * .925))), .6); }); return warp(g, p => { const u = p.y + .5, x = p.x, z = p.z, a = u * curl, R = l / curl, notch = 1 + .045 * S(u * 30) * (1 - u); p.x = x * notch; p.y = S(a) * R + C(a) * 0 + S(a) * z; p.z = -(1 - C(a)) * R + C(a) * z - Math.abs(x) * .3; }); };
// asa em leque: camadas de penas; cresce para fora (+X) e para cima
export function wing(b, { n = 5, l = .5, w = .13, roles = ['white', 'gold'], a0 = 10, a1 = 80, layers = 2 } = {}) {
  for (let k = 0; k < layers; k++) for (let i = 0; i < n - k; i++) { const t = n - k > 1 ? i / (n - k - 1) : 0, a = -rad(a0 + (a1 - a0) * t), L = l * (1 - .42 * t) * (1 - k * .34); b.add(feather(L, w * (1 - k * .12), .035, .1), roles[k % roles.length], [t * .03, -t * .05, .012 + k * .03 - i * .006], [0, 0, a]); }
  b.add(sph(.075, 14, 10), 'gold', [.02, 0, .05], null, [1, 1, .6]); b.add(gem(.035), 'gemA', [.02, 0, .09], [PI / 2, 0, 0]);
}
// penacho romano: crista recortada em arco sobre a cabeça (plano YZ)
export function crest(b, { r0 = .6, h = .24, a0 = 62, a1 = -62, n = 9, w = .13, cy = 1.72, cz = 0, role = 'cloth1', sweep = .0 } = {}) {
  const pts = [], out = [], A0 = rad(a0), A1 = rad(a1), N = n * 6;
  for (let i = 0; i <= N; i++) { const t = i / N, a = A0 + (A1 - A0) * t, sc = Math.abs(S(t * n * PI)), hh = h * Math.pow(S(PI * (.1 + t * .82)), .6) * (.84 + .2 * sc) * (1 + sweep * t); out.push([S(a) * (r0 + hh), C(a) * (r0 + hh)]); pts.push([S(a) * r0, C(a) * r0]); }
  const g = plate([...out, ...pts.reverse()], w, w * .34, 3); g.rotateY(-PI / 2); b.add(g, role, [0, cy, cz], null, [1, 1, 1], { crease: 50 });
  const base = tube(Array.from({ length: 12 }, (_, i) => { const a = A0 + (A1 - A0) * (i / 11); return [0, C(a) * r0, S(a) * r0]; }), .035, 24, 8); b.add(base, 'gold', [0, cy, cz]);
}
// coroa: aro + pontas com esferas/gemas
export function crown(b, { R = .5, y = 2, h = .17, n = 8, w = .035, role = 'gold', gems = true, band = .08, tilt = 0, tip = 'ball', on = null, yf = null } = {}) {
  const Q = on || (() => R), Y = yf || (() => 0);
  b.at([0, y, 0], [tilt, 0, 0], () => {
    if (on) { hug(b, Q, Y, band, w, role); loop(b, a => Q(a) + w * .6, a => Y(a) - band / 2, w * .5, 'goldD'); } else { b.add(ring(R, w, band, 40), role); b.add(tor(R + w * .6, w * .5, 40, 8), 'goldD', [0, -band / 2, 0]); }
    for (let i = 0; i < n; i++) { const a = i / n * TAU, big = i % 2 === 0, H = big ? h : h * .62; b.at([S(a) * (Q(a) + w * .45), Y(a) + band * .4, C(a) * (Q(a) + w * .45)], [0, a, 0], () => { b.add(plate([[-.075, 0], ['q', -.03, H * .35, 0, H], ['q', .03, H * .35, .075, 0]], .035, .01), role, null, [rad(8), 0, 0]); if (tip === 'ball') b.add(sph(big ? .026 : .018, 10, 8), role, [0, H + .01, H * .14]); if (gems && big) b.add(gem(.032), i % 4 === 0 ? 'gemA' : 'gemB', [0, .0, w * .7], [PI / 2, 0, 0]); }); }
  });
}
export const gemSet = (b, p, r = .05, role = 'gemA', rot = [PI / 2, 0, 0]) => b.at(p, rot, () => { b.add(tor(r * 1.05, r * .28, 18, 8), 'gold'); b.add(gem(r * .95, .8, 8), role); });
// placa de ombreira: concha em camadas com filete; lado +X (use both)
export function pauldron(b, { x = .43, y = 1.19, s = .22, layers = 2, role = 'steel', trim = 'gold', spike = 0, gemR = 0, tilt = -28, flare = 0 } = {}) {
  b.at([x, y, 0], [0, 0, rad(tilt)], () => {
    for (let k = layers - 1; k >= 0; k--) { const r = s * (1 - k * .05), yy = -k * s * .42; b.add(dome(r, rad(84), 22, 9), role, [k * s * .22, yy, 0], null, [1.08 + flare * .1, .78, 1.12]); b.add(tor(r * 1.0, s * .075, 26, 8), trim, [k * s * .22, yy + s * .08, 0], null, [1.08 + flare * .1, 1, 1.12]); }
    if (spike) for (let i = 0; i < spike; i++) { const a = (i - (spike - 1) / 2) * .55; b.add(cone(.045, s * .85, 10), trim, [S(a + .35) * s * .8, C(a + .35) * s * .75 + s * .2, 0], [0, 0, -(a + .35)]); }
    if (gemR) gemSet(b, [0, s * .42, s * .98], gemR, 'gemA', [rad(62), 0, 0]);
  });
}
// capa com dobras: presa nos ombros, abraça as costas e cai rente ao corpo. capeAt dá um ponto dela (x de -1 a 1, t de 0 no ombro a 1 na barra)
export function capeAt({ len = 1, w0 = .34, w1 = .56, folds = 4, y = 1.24, notch = 0, robe: r }, x, t, out = 0) {
  const a = x * 1.24, u = Math.min(1, t * len / .3), bk = .33 + .1 * u * (2 - u) + .13 * len * Math.pow(t, 1.2), sd = (w0 + (w1 - w0) * Math.pow(t, .8)) * 1.05, f = C(x * folds * PI) * .026 * t + out;
  const p = [S(a) * (sd + f), y - t * len - .05 * x * x * (1 - t) - (notch ? notch * Math.abs(C(x * PI * 2.5)) * Math.max(0, t - .85) * 6 : 0), -C(a) * (bk + f)];
  if (r && p[1] < r.y0 + .3) { const h = Math.hypot(p[0], p[2] / .93), k = robeR(r, p[1]) + .03 + .035 * t + f - Math.max(0, p[1] - r.y0) * .5; if (h < k) { p[0] *= k / h; p[2] *= k / h; } } // por cima da saia do manto, nunca dentro dela
  return { a, p };
}
export function cape(b, o = {}) {
  const { len = 1, role = 'cloth1', trim = 'gold', lining = 'cloth2', y = 1.24, fur = false } = o; o.robe ||= b.robe; b.fall ||= 1;
  const f = (off, th, k) => warp(sheet(2 * k, 1, 1, 48, 14), p => p.set(...capeAt(o, p.x, .5 - p.y, off - p.z * th).p));
  b.add(f(0, .03, 1), role, null, null, null, { crease: 60 }); if (lining) b.add(f(-.034, .012, .97), lining, null, null, null, { crease: 60 });
  if (trim) b.add(warp(sheet(2.01, 1, 1, 48, 1), p => { const v = p.y, q = capeAt({ ...o, notch: 0 }, p.x, 1, -p.z * .046).p; p.set(q[0], q[1] + v * .06, q[2]); }), trim, null, null, null, { crease: 60 });
  if (fur) for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * PI * 1.25; b.add(sph(.115, 10, 8), i % 2 ? 'fur' : 'furD', [S(a) * .36, y - .02 + (i % 2) * .02, -C(a) * .3 + .02], [0, a, 0], [1.05, .85, 1]); }
}
// pano frontal/traseiro preso ao cinto
export function tabard(b, { len = .42, w = .36, y = .6, z = .37, role = 'cloth1', trim = 'gold', point = .08, back = false, th = .03 } = {}) {
  const mk = (gr, d, z) => warp(sheet(1, 1, 1, 12, 10), p => { const t = .5 - p.y, x = p.x * (w * (1 + .12 * t) + gr * 2), v = p.z; p.set(x, .02 - t * (len + .02 + gr) - point * t * t * (1 - Math.abs(p.x * 2)), z + v * d - x * x * 1.1); });
  for (const s of back ? [1, -1] : [1]) b.at([0, y, s * (z - .012)], [s * rad(-3), s < 0 ? PI : 0, 0], () => { b.add(mk(.022, th, 0), trim, null, null, null, { crease: 60 }); b.add(mk(0, th, .014), role, null, null, null, { crease: 60 }); });
}
export const EMBLEM = {
  eagle(b, k = 1, r = 'gold') { b.at(null, null, k, () => {
    b.add(plate(mirror([[0, .13], [.035, .1], [.03, .05], [.06, -.02], [.04, -.1], [.075, -.16], [0, -.13]]), .03, .008), r);
    b.both(() => { for (let i = 0; i < 4; i++) b.add(feather(.17 - i * .022, .05, .02, 0), r, [.04, .03 - i * .022, 0], [0, 0, -rad(38 + i * 24)]); });
    b.add(plate([[0, .16], [.05, .13], [.02, .105]], .03, .006), r); for (const x of [-.03, 0, .03]) b.add(cone(.013, .04, 6), r, [x, .165, 0]); b.add(box(.09, .03, .03, .006), r, [0, .14, 0]); }); },
  sun(b, k = 1, r = 'gold') { b.at(null, null, k, () => { b.add(plate(star(12, .17, .1), .025, .007), r); b.add(cyl(.085, .085, .05, 24, .012), 'white', [0, 0, .005], [PI / 2, 0, 0]); b.add(gem(.05, .7, 8), 'gemA', [0, 0, .03], [PI / 2, 0, 0]); }); },
  moon(b, k = 1, r = 'gold') { b.at(null, null, k, () => { const o = [], n = 22; for (let i = 0; i <= n; i++) { const a = rad(40 + 280 * i / n); o.push([C(a) * .14, S(a) * .14]); } for (let i = n; i >= 0; i--) { const a = rad(52 + 256 * i / n); o.push([C(a) * .105 + .045, S(a) * .105]); } b.add(plate(o, .03, .007), r); b.add(plate(star(5, .055, .023), .03, .006), r, [.07, 0, 0]); }); },
  skull(b, k = 1, r = 'steel') { b.at(null, null, k, () => { b.add(sph(.1, 16, 12), r, [0, .03, 0], null, [1, .95, .5]); b.add(box(.11, .07, .06, .02), r, [0, -.06, .005]); b.both(() => b.add(sph(.03, 10, 8), 'gemA', [.04, .02, .04], null, [1, 1.15, .6])); for (const x of [-.03, 0, .03]) b.add(box(.008, .045, .02, .002, 1), 'black', [x, -.07, .032]); }); },
  lyre(b, k = 1, r = 'gold') { b.at(null, null, k, () => { b.both(() => b.add(tube([[.0, -.12, 0], [.09, -.08, 0], [.1, .02, 0], [.06, .1, 0], [.11, .15, 0]], [.022, .02, .017, .015, .012], 18, 8), r)); b.add(cyl(.012, .012, .2, 8), r, [0, .09, 0], [0, 0, PI / 2]); for (const x of [-.03, 0, .03]) b.add(cyl(.004, .004, .2, 6), 'white', [x, -.01, 0]); }); },
  leaf(b, k = 1, r = 'gold') { b.at(null, null, k, () => { b.add(plate([[0, -.13], ['b', .13, -.06, .12, .06, 0, .16], ['b', -.12, .06, -.13, -.06, 0, -.13]], .03, .01), r); b.add(box(.012, .2, .045, .004, 1), 'goldD', [0, 0, 0]); }); },
};
// auréola / disco solar nas costas
export function halo(b, { R = .5, y = 1.75, z = -.34, rays = 16, role = 'gold', inner = true, hub = false, half = false } = {}) {
  b.at([0, y, z], null, () => { b.add(tor(R, .03, 56, 8), role, null, [PI / 2, 0, 0]); if (inner) b.add(tor(R * .82, .014, 48, 6), role, null, [PI / 2, 0, 0]);
    if (hub) { b.add(cyl(.13, .15, .07, 24, .015), role, [0, 0, .04], [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) b.add(box(.026, R - .1, .022, .008), role, [S(i * PI / 4) * (R + .1) / 2, C(i * PI / 4) * (R + .1) / 2, 0], [0, 0, -i * PI / 4]); } // raios que prendem o disco na nuca
    for (let i = 0; i < rays; i++) { const a = i / rays * TAU, L = i % 2 ? .13 : .24; if (half && C(a) < -.5) continue; b.add(plate([[-.032, 0], [0, L], [.032, 0]], .03, .008), role, [S(a) * (R + .02), C(a) * (R + .02), 0], [0, 0, -a]); if (i % 2 === 0) b.add(sph(.026, 8, 6), 'gemA', [S(a) * R * .91, C(a) * R * .91, .0]); } });
}
export function antler(b, { s = 1, role = 'bone' } = {}) { // lado +X
  b.at([.34, 2.18, .02], [0, 0, 0], s, () => { b.add(tube([[0, 0, 0], [.16, .1, 0], [.32, .3, .02], [.34, .58, .06]], [.055, .048, .038, .008], 20, 8), role); b.add(tube([[.17, .11, 0], [.2, .24, .05], [.16, .38, .1]], [.036, .028, .006], 12, 8), role); b.add(tube([[.29, .25, .02], [.44, .32, .02], [.52, .46, .04]], [.034, .026, .006], 12, 8), role); b.add(tube([[.335, .44, .04], [.44, .52, .03], [.47, .64, .05]], [.026, .02, .005], 10, 8), role); });
}
export const robeR = ({ y0 = .66, y1 = .1, r0 = .36, r1 = .52, pw = .85 }, y) => r0 + (r1 - r0) * Math.pow(Math.min(1, Math.max(0, (y0 - y) / (y0 - y1))), pw); // pw baixo: sai justa da cintura e já abre no quadril
export function robe(b, { y0 = .66, y1 = .1, r0 = .36, r1 = .52, folds = 9, role = 'cloth1', trim = 'gold', open = 0, trimH = .055, depth = .02, sz = .93, pw = .85 } = {}) {
  const a0 = open / 2, a = TAU - open, pr = [], n = 12; for (let i = 0; i <= n; i++) { const t = i / n; pr.push([robeR({ y0, y1, r0, r1, pw }, y0 + (y1 - y0) * t), y0 + (y1 - y0) * t]); }
  const fold = g => warp(g, p => { const t = Math.max(0, (y0 - p.y) / (y0 - y1)), an = Math.atan2(p.x, p.z), k = 1 + C(an * folds) * depth * 2.2 * Math.max(0, t); p.x *= k; p.z *= k * sz; });
  b.add(fold(lathe([[.27, y0 + .05], [r0 - .03, y0 + .025], ...pr, ...pr.slice().reverse().map(q => [q[0] - .03, q[1]]), [.27, y0 + .03], [.27, y0 + .05]], 64, a0, a)), role, null, null, null, { crease: 55 });
  if (trim) b.add(fold(lathe([[r1 - .02, y1 + trimH], [r1 + .004, y1 + trimH + .008], [r1 + .022, y1 + trimH * .5], [r1 + .016, y1 - .012], [r1 - .03, y1 - .012], [r1 - .02, y1 + trimH]], 64, a0, a)), trim, null, null, null, { crease: 55 });
}
