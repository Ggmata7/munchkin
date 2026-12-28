// Montarias: cavalo de guerra, dragão (Mago) e pantera (Ladrão), com arreios que evoluem por grau.
import * as THREE from 'three'; import { clone } from 'three/addons/utils/SkeletonUtils.js'; import { palette } from './gear.js';
import { Build, box, sph, dome, cyl, cone, tor, ring, lathe, gem, plate, tube, warp, wrap, sheet, TAU, PI, rad } from './geo.js';
import { plume, wing, crown, gemSet, EMBLEM } from './parts.js'; import { Skin, spine } from './sdf.js'; import { Beast, forge, fan, batWing } from './beast.js';
const S = Math.sin, C = Math.cos;
export const mountKind = cls => cls === 'wizard' ? 'dragon' : cls === 'thief' ? 'panther' : 'horse';
const HIDE = {
  horse: [0, ['#9a6a42', '#5a3822', '#d8b48c'], ['#8a4a2a', '#2e1c16', '#caa078'], ['#6a4030', '#241612', '#b08a6a'], ['#8d939e', '#4a4f5a', '#c8ccd4'], ['#efe6d8', '#c9a15a', '#d8b8a8'], ['#2c2a34', '#8c1f3a', '#5a5666'], ['#fbf6ec', '#f2b632', '#f0cfc0']],
  dragon: [0, ['#7fa85a', '#4f7038', '#e6d79a'], ['#4f9a68', '#2f6a48', '#e8dc9e'], ['#3a8fae', '#235c80', '#e6e0b8'], ['#4a66c8', '#2a3a8a', '#e8dcc0'], ['#7a48c8', '#46228a', '#f0dcb8'], ['#b8283e', '#6e1230', '#f2c890'], ['#3a2a78', '#b5307a', '#ffe2a0']],
  panther: [0, ['#6a5a52', '#463a36', '#8d7a70'], ['#4e464a', '#332d32', '#75686c'], ['#3c3840', '#262329', '#605a66'], ['#302d38', '#1d1b24', '#544e60'], ['#292632', '#181620', '#4c4658'], ['#231f2c', '#14111a', '#463c50'], ['#1d1a26', '#a81830', '#4a3a4a']],
};
const EYE = { horse: '#2a1c16', dragon: '#ffb72e', panther: '#ffcf3a' };
const eyes = (b, x, y, z, r, k, rx = 0) => b.both((_, s) => b.at([x, y, z], [0, rad(k === 'horse' ? 58 : 34), 0], () => { if (k === 'horse') { b.add(sph(r, 14, 10), 'black', null, null, [.9, 1.2, .5]); b.add(sph(r * .3, 8, 6), 'white', [s * r * .22, r * .42, r * .42], null, [1, 1, .5]); } else { b.add(sph(r, 14, 10), 'gemB', null, [0, 0, rad(-8)], [1.05, 1, .5]); b.add(sph(r * .5, 10, 8), 'black', [0, 0, r * .36], null, [.5, 1.5, .5]); b.add(sph(r * .22, 8, 6), 'white', [s * r * .17, r * .34, r * .6], null, [1, 1, .5]); b.add(warp(box(r * 2.5, r * .75, r * .9, r * .3, 3), p => { p.y += p.x * .28; }), 'mane', [0, r * .92, r * .05]); } }));


/* ---------- peles: cada animal é uma superfície contínua, com ossos no corpo, pescoço, cabeça, cauda e patas ---------- */
const BONES = ['body', 'neck', 'head', 'tail', 'leg0', 'leg1', 'leg2', 'leg3'], legs4 = (xs, zs, fn) => { let i = 0; for (const z of zs) for (const s of [1, -1]) fn(s * xs, z, 4 + i++, z > 0, s); };
const SHAPE = {
  horse() {
    const k = new Skin(), m = new Skin(); k.limb([[0, 1.02, -.42], [0, .99, 0], [0, 1.02, .42]], [.4, .41, .39], 0, .1).ball([0, .98, .6], [.3, .33, .26], 0, .16); k.pair(s => k.ball([s * .15, 1.05, -.52], [.28, .34, .33], 0, .14));
    k.limb([[0, 1.12, .46], [0, 1.42, .7], [0, 1.76, .84]], [.31, .215, .185], 1, .16).box([0, 1.94, .92], [.225, .23, .26], .17, 2, .1).limb([[0, 1.9, 1.02], [0, 1.77, 1.34]], [.2, .165], 2, .1).ball([0, 1.755, 1.4], [.19, .155, .145], 2, .07).pair(s => k.ball([s * .1, 1.83, 1.02], [.13, .17, .19], 2, .1));
    k.out = true; legs4(.225, [.44, -.5], (x, z, j, f, s) => { k.limb([[x, .95, z - (f ? 0 : .03)], [x + s * .012, .6, z + (f ? .015 : -.02)], [x + s * .008, .34, z + (f ? 0 : -.03)], [x + s * .008, .12, z]], [f ? .19 : .21, .13, .098, .112], j, .12); });
    // crina, topete e cauda: mechas esculpidas e fundidas entre si
    const S0 = SP.horse; for (let i = 0; i < 8; i++) { const u = i / 7, s = i % 2 ? 1 : -1, [c, d] = S0(.53 + u * .47, 0), h = [.33, .29, .26, .24, .22, .21, .2, .19][i]; const p = q => [c[0] + d[0] * q, c[1] + d[1] * q, c[2] + d[2] * q], a = p(h - .04), e = p(h + .1); m.limb([a, [s * .1, e[1] - .03, e[2]], [s * .235, a[1] - .15, a[2] + .05]], [.1, .1, .035], u > .8 ? 2 : 1, .05).limb([a, e], [.1, .075], u > .8 ? 2 : 1, .06); }
    m.limb([[0, 2.14, .74], [.02, 2.3, .92], [.04, 2.2, 1.12], [.03, 2.06, 1.2]], [.1, .115, .09, .025], 2, .06).limb([[0, 2.2, .84], [-.1, 2.24, 1.02], [-.12, 2.1, 1.15]], [.1, .085, .02], 2, .06);
    m.limb([[0, 1.2, -.72], [0, 1.34, -.93], [0, 1.12, -1.13], [0, .74, -1.13], [.02, .44, -1.22]], [.075, .125, .165, .14, .02], 3, .05).limb([[.05, 1.15, -1.08], [.13, .82, -1.1], [.16, .56, -1.15]], [.11, .1, .015], 3, .05).limb([[-.05, 1.15, -1.08], [-.13, .85, -1.08], [-.15, .62, -1.1]], [.11, .095, .015], 3, .05);
    return [[k, 'hide'], [m, 'mane', .04]];
  },
  panther() {
    const k = new Skin(); k.limb([[0, .9, -.5], [0, .86, -.05], [0, .93, .42]], [.31, .315, .34], 0, .1).pair(s => { k.ball([s * .16, .95, .46], [.24, .33, .28], 0, .12); k.ball([s * .15, .92, -.56], [.25, .33, .31], 0, .12); });
    k.limb([[0, 1.02, .46], [0, 1.2, .72], [0, 1.38, .9]], [.29, .225, .21], 1, .14).box([0, 1.55, 1.0], [.335, .27, .285], .21, 2, .1).limb([[0, 1.46, 1.15], [0, 1.425, 1.32]], [.17, .125], 2, .09).pair(s => k.ball([s * .22, 1.44, 1.06], [.12, .13, .15], 2, .08)).pair(s => k.limb([[s * .2, 1.7, .94], [s * .27, 1.92, .9]], [.12, .035], 2, .06));
    k.limb([[0, .98, -.76], [0, .84, -1.08], [0, .88, -1.38], [.05, 1.18, -1.52], [.1, 1.46, -1.42], [.09, 1.56, -1.3]], [.12, .085, .075, .072, .068, .05], 3, .1);
    k.out = true; legs4(.225, [.47, -.55], (x, z, j, f, s) => k.limb([[x, .86, z - (f ? 0 : .02)], [x + s * .02, .5, z + (f ? .02 : .05)], [x + s * .015, .28, z - (f ? 0 : .05)], [x + s * .015, .13, z]], [f ? .17 : .2, .135, .108, .115], j, .11).ball([x + s * .015, .095, z + .085], [.145, .1, .185], j, .06)); return [[k, 'hide']];
  },
  dragon() {
    const k = new Skin(); k.limb([[0, 1.02, -.4], [0, 1.0, 0], [0, 1.06, .36]], [.42, .46, .42], 0, .1).ball([0, 1.02, .46], [.34, .38, .3], 0, .14).pair(s => k.ball([s * .2, .96, -.36], [.27, .34, .33], 0, .12));
    k.limb([[0, 1.18, .42], [0, 1.46, .68], [0, 1.8, .82]], [.33, .25, .22], 1, .14).box([0, 2.0, .92], [.32, .265, .29], .21, 2, .1).box([0, 1.91, 1.3], [.225, .145, .25], .125, 2, .12).pair(s => { k.ball([s * .11, 1.99, 1.47], [.075, .06, .08], 2, .06); k.ball([s * .2, 2.14, 1.08], [.13, .07, .13], 2, .07); });
    k.limb([[0, 1.0, -.55], [0, .78, -.98], [.03, .6, -1.38], [.09, .7, -1.74], [.1, .92, -1.98]], [.35, .235, .155, .095, .045], 3, .14);
    k.out = true; legs4(.29, [.36, -.38], (x, z, j, f, s) => k.limb([[x, .9, z], [x + s * .05, .52, z + (f ? .02 : .06)], [x + s * .03, .3, z - (f ? 0 : .03)], [x + s * .03, .14, z]], [f ? .18 : .24, .155, .125, .13], j, .12).ball([x + s * .03, .1, z + .08], [.16, .105, .2], j, .06)); return [[k, 'hide']];
  },
};
const SP = {
  horse: spine([[0, 1.05, -.72], [0, 1.02, -.4], [0, 1.0, 0], [0, 1.06, .4], [0, 1.34, .64], [0, 1.58, .77], [0, 1.86, .88]]),
  panther: spine([[0, .94, -.8], [0, .9, -.45], [0, .87, -.02], [0, .95, .4], [0, 1.18, .72], [0, 1.4, .94]]),
  dragon: spine([[0, .62, -1.35], [0, .78, -.98], [0, .98, -.55], [0, 1.0, 0], [0, 1.1, .42], [0, 1.46, .68], [0, 1.8, .84]]),
};
export const FORMS = Object.entries(SHAPE);
const EMB = { cleric: 'sun', bard: 'lyre', none: 'leaf', thief: 'skull', wizard: 'moon', warrior: 'eagle' };

export class Mount extends Beast {
  constructor(cls, t, race, mix) {
    const k = mountKind(cls), h = cls === 'cleric' && t === 6 ? ['#e6e9f2', '#8fa3c4', '#d9c3c0'] : HIDE[k][t], pal = palette(cls, t, race, mix);
    super({ ...pal, hide: { c: h[0], r: .72 }, mane: { c: h[1], r: .78 }, hide2: { c: h[2], r: .74 }, mane2: { c: h[1], r: .8 }, saddle: { c: t >= 5 ? '#7a1f28' : '#8a4a28', r: .55 }, scale: { c: h[1], r: .5 }, ...(k !== 'horse' ? { gemB: { c: ['#fff3b0', EYE[k], EYE[k]], e: k === 'panther' ? '#8a5a00' : '#6a3c00', r: .2 } } : {}) }, BONES); this.t0 = Math.random() * 9; this.cls = cls; this.t = t; this.kind = k;
    const sh = this.sh = forge(k, SHAPE[k]); this.k = sh.k; this.sp = SP[k]; this[k](cls, t); this.wear(sh.k, sh.geos); const s = [0, .92, .95, .98, 1, 1.03, 1.06, 1.1][t]; this.root.scale.setScalar(s); this.scale = s;
  }
  legs(fn, xs, zs, y) { legs4(xs, zs, (x, z, j, f, s) => this.part('leg' + (j - 4), [x, y, z], b => fn(b, x, z, f, s))); }
  // cópia para a miniatura: esqueleto próprio, malha e material divididos com o original
  twin() { const root = clone(this.root), m = Object.create(Mount.prototype); root.position.set(0, 0, 0); root.rotation.set(0, 0, 0); root.scale.setScalar(this.scale); let sk; root.traverse(o => { if (o.isSkinnedMesh) sk = o.skeleton; }); return Object.assign(m, { root, sh: this.sh, J: Object.fromEntries(this.names.map((n, i) => [n, sk.bones[i]])), free() { const s = new Set(); root.traverse(o => o.skeleton && s.add(o.skeleton)); s.forEach(q => q.dispose()); } }); }
  // pontos da cabeça, para enquadrar a miniatura
  headPts() { const g = this.sh.geos[0].attributes, P = []; for (let i = 0; i < g.position.count; i += 3) { let w = 0; for (let j = 0; j < 4; j++) if (g.skinIndex.getComponent(i, j) === 2) w = g.skinWeight.getComponent(i, j); if (w > .6) P.push(new THREE.Vector3().fromBufferAttribute(g.position, i).applyMatrix4(this.root.matrixWorld)); } return P; }
  strapAt(b, role, s, r, lift, a0 = 0, a1 = 360) { const n = 28; return this.k.core.strap(b, role, Array.from({ length: n + 1 }, (_, i) => this.sp(s, rad(a0 + (a1 - a0) * i / n))), r, lift); }
  // sela esculpida: assento, arção na frente e patilha atrás numa peça só
  saddle(b, s0, s1, t) {
    const T = t >= 4 ? 'gold' : 'leatherD', up = v => Math.max(0, 1 - (v * 2 - 1) ** 2), hump = (u, c, w) => Math.exp(-(((u - c) / w) ** 2)), P = this.k.core.patch(b, 'saddle', (u, v) => this.sp(s0 + (s1 - s0) * u, rad((v - .5) * (150 - 40 * Math.abs(u - .45)))), { n: 16, m: 22, sink: -.03, crease: 60, lift: (u, v) => (t >= 3 ? .075 : .035) + .15 * hump(u, .03, .13) * up(v) ** .6 + .1 * hump(u, .97, .12) * up(v) ** 1.6 });
    const e = [...P[0]]; b.add(tube(e, .022, 60, 8), T); const f = P.at(-1); b.add(tube(f, .018, 60, 8), T); b.both(() => b.add(tube(P.map(r => r.at(-1)), .016, 40, 8), T)); const c = f[11]; b.add(sph(.05, 14, 10), T, [0, c[1] + .015, c[2] - .01]);
  }
  cloth(b, o) { const { cls, t } = this, at = this.k.core.drape(b, 'cloth1', 'gold', o); if (t >= 4) { const p = at(o.eu ?? .4, .74), q = at(o.eu ?? .4, .86), a = Math.atan2(q[0] - p[0], p[1] - q[1]); b.both(() => b.at([p[0] + .012, p[1], p[2]], [0, PI / 2, 0], () => b.at(null, [-a, 0, 0], 1.05, () => EMBLEM[EMB[cls]](b, 1)))); } }
  horse(cls, t) {
    this.len = 2.1; const b = this.gear, L = this.k, k = L.core, sp = this.sp, metal = t >= 6 ? 'gold' : 'steel', strap = t >= 4 ? 'gold' : 'leatherD'; this.seat = [0, k.ray(sp(.33, 0), .05)[1] - .05, -.06];
    if (t >= 3) this.cloth(b, { z0: -.7, z1: .3, cy: 1.0, yb: u => [0, 0, 0, .98, .88, .8, .74, .7][t] + .1 * Math.abs(u * 2 - 1) ** 5 }); if (t >= 2) this.saddle(b, .2, .42, t); else k.patch(b, 'cloth1', (u, v) => sp(.19 + .24 * u, rad((v - .5) * 170)), { n: 8, m: 18, lift: .03, rim: 'white', rimR: .014 }); this.strapAt(b, strap, .4, .024, .008);
    if (t >= 4) { for (let i = 0; i < 3; i++) k.patch(b, metal, fan([0, 1.12, .42], -80, 80, v => 26 - i * 24 - 8 * v * v, v => -2 - i * 24 - (i === 2 ? 6 * (1 - v * v) : 8 * v * v)), { n: 5, m: 22, lift: .058 - i * .016, rim: t >= 6 ? 'goldD' : 'gold', rimR: .013 }); const p = k.ray(fan([0, 1.12, .42], 0, 0, 12, 12)(0, 0), .06); gemSet(b, [p[0], p[1], p[2] + .01], .062); }
    if (t >= 5) for (let i = 0; i < 4; i++) k.patch(b, i % 2 ? 'gold' : metal === 'gold' ? 'goldD' : 'steel', (u, v) => sp(.66 + i * .065 + u * .085, rad(35 + v * 290)), { n: 3, m: 26, lift: .034 - i * .004, sink: -.02 });
    if (t >= 2) { const N = strap === 'gold' ? 'gold' : 'leather', c0 = [0, 1.8, 1.235], n = [0, .3, .954], ringAt = q => [c0, [S(q), C(q) * n[2], -C(q) * n[1]]]; k.strap(b, N, Array.from({ length: 25 }, (_, i) => ringAt(i / 24 * TAU)), .018, .006); for (const s of [1, -1]) { k.strap(b, N, [ringAt(s * 1.6), [[0, 1.79, 1.1], [s, 0, 0]], [[0, 1.84, .95], [s, .08, 0]], [[0, 1.95, .86], [s, .4, -.12]], [[0, 1.97, .84], [s * .75, .8, -.15]]], .016, .006); const p = k.ray(ringAt(s * 1.75), .012); b.add(sph(.034, 12, 9), strap, p); const q = k.ray(sp(.42, s * .5), .11); b.add(tube([p, [s * .34, 1.6, .92], [s * .34, 1.5, .55], [q[0] * .7, q[1] + .04, q[2] - .02]], .013, 26, 6), 'leatherD'); } }
    const B = this.part('body', [0, .95, 0], b => { if (t >= 6) { const p = k.ray(sp(.17, rad(58)), -.03); b.both(() => b.at(p, [rad(-8), rad(74), rad(-58)], () => wing(b, { n: 8, l: t === 7 ? 1.1 : .9, w: .24, roles: t === 7 ? ['white', 'white', 'gold'] : cls === 'cleric' ? ['white', 'steel', 'white'] : ['black', 'cloth2', 'black'], a0: -4, a1: 74, layers: 3 }))); } });
    const N = this.part('neck', [0, 1.2, .55]);
    this.part('head', [0, 1.78, .84], b => {
      b.both(() => { b.add(warp(cone(.085, .27, 14), p => { if (p.z > 0) p.z *= .35; p.y -= p.x * p.x * 2; }), 'hide', [.135, 2.24, .8], [rad(-10), rad(12), rad(-14)]); b.add(warp(cone(.05, .19, 12), p => { p.z *= .45; }), 'hide2', [.138, 2.22, .828], [rad(-10), rad(12), rad(-14)]); });
      k.patch(b, 'hide2', (u, v) => { const a = u * rad(84), q = v * TAU, x = S(q) * S(a), y = C(q) * S(a), z = C(a); return [[0, 1.775, 1.3], [x, y * .97 - z * .22, z * .97 + y * .22]]; }, { n: 9, m: 28, lift: u => .012 - .004 * u, wrap: true, crease: 60 });
      b.both(() => { const p = k.ray([[0, 1.79, 1.36], [.36, .22, .9]], .012); b.add(sph(.026, 10, 8), 'mane', p, [0, rad(30), 0], [.9, 1.25, .5]); }); k.strap(b, 'mane', [-60, -40, -20, 0, 20, 40, 60].map(a => [[0, 1.73, 1.34], [S(rad(a)), -.34 + .5 * Math.abs(S(rad(a))) ** 1.5, C(rad(a))]]), .009, .014);
      { const p = k.ray([[0, 1.95, .98], [.95, .08, .42]], -.022); eyes(b, p[0], p[1], p[2], .078, 'horse'); }
      if (t >= 4) { const f = (u, v) => { const x = v * 2 - 1, w = [.62, .56, .4, .3, .24]; const i = Math.min(3, u * 4 | 0), W = w[i] + (w[i + 1] - w[i]) * (u * 4 - i), y = 2.1 - .2 * u, z = .98 + .36 * u; return [[0, y - .2, z - .08], [x * W, .75, .55]]; }; k.patch(b, metal, f, { n: 10, m: 12, lift: .022, rim: t >= 6 ? 'goldD' : 'gold', rimR: .012 }); const p = k.ray(f(.3, .5), .03); gemSet(b, p, .042, 'gemA', [rad(40), 0, 0]); }
      if (t === 5 || t === 6) b.at([0, 2.24, .86], [rad(16), 0, 0], () => { b.add(cyl(.05, .06, .09, 12, .01), 'gold'); b.add(plume(.6, .22, 1.8), 'feather'); b.both(() => b.at([.02, 0, 0], [0, 0, rad(-22)], () => b.add(plume(.5, .18, 1.7), 'feather2'))); });
      if (t === 7) { b.add(warp(cone(.065, .6, 14), p => { const a = p.y * 16; p.x += C(a) * .006; p.z += S(a) * .006; }), 'gold', [0, 2.38, 1.12], [rad(30), 0, 0]); b.at([0, 2.15, .9], [rad(12), 0, 0], [.6, .8, .6], () => crown(b, { R: .37, y: 0, h: .16, n: 8 })); }
    }, N);
    this.part('tail', [0, 1.2, -.74], b => { if (t >= 3) b.add(tor(.125, .028, 22, 8), 'gold', [0, 1.33, -.93], [rad(74), 0, 0]); }, B);
    this.legs((b, x, z, f, s) => { const X = x + s * .008; b.add(lathe([[.1, .19], [.118, .17], [.148, .03], [.148, .0], [0, 0]], 22), 'mane', [X, .0, z + .012]); b.add(tor(.118, .022, 22, 8), t >= 5 ? 'gold' : 'hide2', [X, .185, z + .004]); if (t >= 5) { L.patch(b, metal, (u, v) => { const a = rad((v - .5) * 190), e = (1 - Math.abs(v * 2 - 1)) * .07; return [[x + s * .01, .56 + e - u * (.24 + e * 1.6), z], [S(a), 0, C(a)]]; }, { n: 6, m: 14, lift: .018, rim: t >= 6 ? 'goldD' : 'gold', rimR: .011 }); } }, .225, [.44, -.5], .9);
  }
  panther(cls, t) {
    this.len = 2.3; const b = this.gear, L = this.k, k = L.core, sp = this.sp, strap = t >= 4 ? 'gold' : 'leatherD', metal = 'steel'; this.seat = [0, k.ray(sp(.38, 0), .05)[1] - .05, -.08];
    if (t >= 3) this.cloth(b, { z0: -.52, z1: .3, cy: .88, yb: u => [0, 0, 0, .86, .78, .72, .68, .64][t] + .1 * Math.abs(u * 2 - 1) ** 5 }); this.saddle(b, .24, .5, t); this.strapAt(b, strap, .5, .022, .008);
    if (t >= 5) { for (let i = 0; i < 3; i++) k.patch(b, metal, fan([0, 1.0, .36], -82, 82, v => 2 - i * 20 - 4 * v * v, v => -20 - i * 20 - (i === 2 ? 4 * (1 - v * v) : 4 * v * v)), { n: 5, m: 22, lift: .054 - i * .015, rim: 'gold', rimR: .012 }); const p = k.ray(fan([0, 1.0, .36], 0, 0, -9, -9)(0, 0), .058); gemSet(b, p, .055); }
    this.strapAt(b, t >= 3 ? 'gold' : 'leather', .84, .038, .006); if (t >= 3) for (let i = 0; i < 9; i++) { const r = sp(.84, rad(180 + (i - 4) * 27)), p = k.ray(r, .055), d = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...r[1])), e = new THREE.Euler().setFromQuaternion(d); b.add(cone(.028, .1, 10), 'metal3', p, [e.x, e.y, e.z]); }
    if (t >= 5) for (let i = 0; i < 4; i++) { const p = k.ray(sp(.2 - i * .055, 0), t >= 3 ? .05 : .02); b.add(cone(.045, .17 - i * .015, 10), 'gold', p, [rad(-28), 0, 0]); }
    const B = this.part('body', [0, .82, 0], b => { if (t === 7) { const p = k.ray(sp(.2, rad(58)), -.03); b.both(() => b.at(p, [rad(-8), rad(74), rad(-58)], () => wing(b, { n: 8, l: 1.0, w: .22, roles: ['black', 'cloth2', 'black'], a0: -2, a1: 74, layers: 3 }))); } });
    const N = this.part('neck', [0, 1.05, .62]);
    this.part('head', [0, 1.36, .92], b => {
      b.both(() => { b.add(sph(.105, 16, 12), 'hide2', [.075, 1.41, 1.36], null, [1, .82, .9]); b.add(cone(.02, .085, 10), 'white', [.082, 1.315, 1.405], [PI, 0, 0]); for (let i = 0; i < 3; i++) b.add(cyl(.0035, .0015, .24, 5), 'white', [.235, 1.44 - i * .035, 1.38], [0, rad(-20), rad(80 + i * 12)]); b.add(warp(cone(.062, .15, 14), p => { p.z *= .5; }), 'hide2', [.248, 1.835, .965], [rad(-8), 0, rad(-17)]); });
      b.add(sph(.09, 14, 10), 'hide2', [0, 1.335, 1.31], null, [1.1, .7, 1]); b.add(warp(box(.12, .07, .07, .03, 4), p => { p.x *= 1 + p.y * 5; }), 'black', [0, 1.485, 1.44]); { const p = k.ray([[0, 1.58, 1.0], [.6, .03, 1]], -.012); eyes(b, p[0], p[1], p[2], .078, 'panther'); }
      if (t >= 4) { const f = (u, v) => { const x = v * 2 - 1, e = rad(68 - u * (38 - 16 * Math.abs(x))), a = rad(x * 46); return [[0, 1.55, 1.0], [S(a) * C(e), S(e), C(a) * C(e)]]; }; k.patch(b, t >= 6 ? 'gold' : 'steel', f, { n: 7, m: 14, lift: .02, rim: 'gold', rimR: .011 }); const p = k.ray(f(.5, .5), .028); gemSet(b, p, .038, 'gemA', [rad(46), 0, 0]); } if (t >= 6) b.at([0, 1.77, .95], [rad(2), 0, 0], [.62, .9, .62], () => crown(b, { R: .27, y: 0, h: .16, n: 8 }));
    }, N);
    this.part('tail', [0, .97, -.78], null, B);
    this.legs((b, x, z, f, s) => { const X = x + s * .015; for (const q of [-.075, 0, .075]) b.add(cone(.018, .07, 8), 'white', [X + q, .055, z + .265 - Math.abs(q) * .25], [rad(104), 0, 0]); if (t >= 4) L.strap(b, 'gold', Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [[X, .24, z - (f ? 0 : .04)], [S(a), 0, C(a)]]; }), .024, .006); }, .225, [.47, -.55], .78);
  }
  dragon(cls, t) {
    this.len = 2.6; const b = this.gear, L = this.k, k = L.core, sp = this.sp, strap = t >= 4 ? 'gold' : 'leatherD', metal = 'steel'; this.seat = [0, k.ray(sp(.48, 0), .05)[1] - .05, -.05];
    const spike = (s, h, tilt = .45, lift = 0) => { const [c, d] = sp(s, 0), p = k.ray([c, d], h * .42 + lift), a = Math.atan2(d[2], d[1]); b.add(warp(cone(h * .4, h, 12), q => { q.x *= .42; q.z -= (q.y / h + .5) ** 2 * h * .3; }), 'mane2', p, [a, 0, 0]); };
    // ventre em placas, da garganta até o começo da cauda
    const R = 15; for (let i = 0; i < R; i++) { const s = .97 - i * .058; k.patch(b, 'hide2', (u, v) => sp(s - u * .068, rad(180 + (v - .5) * (i < 5 ? 105 : 100 - Math.max(0, i - 10) * 8))), { n: 2, m: 14, lift: u => .008 + .012 * u, sink: -.015 }); }
    for (const [s, h] of [[.93, .16], [.86, .19], [.79, .2], [.72, .18], [.3, .2], [.22, .19], [.14, .17], [.06, .15]]) spike(s, h, 0, t >= 3 && s > .28 && s < .5 ? .03 : 0); for (const [z, h] of [[-1.55, .13], [-1.72, .11]]) { const p = k.ray([[.05, .66 + (z + 1.55) * -.3, z], [0, 1, .15]], h * .35); b.add(warp(cone(h * .4, h, 12), q => { q.x *= .42; }), 'mane2', p, [-.4, 0, 0]); }
    if (t >= 3) this.cloth(b, { z0: -.42, z1: .24, cy: 1.02, yb: u => [0, 0, 0, 1.0, .9, .84, .78, .74][t] + .1 * Math.abs(u * 2 - 1) ** 5 }); this.saddle(b, .4, .56, t); this.strapAt(b, strap, .575, .026, .02);
    if (t >= 3) this.strapAt(b, 'gold', .8, .036, .02); if (t >= 5) { for (let i = 0; i < 2; i++) k.patch(b, metal, fan([0, 1.16, .36], -70, 70, v => 14 - i * 24 - 6 * v * v, v => -14 - i * 24 - (i ? 8 * (1 - v * v) : 6 * v * v)), { n: 5, m: 20, lift: .066 - i * .016, rim: 'gold', rimR: .013 }); gemSet(b, k.ray(fan([0, 1.16, .36], 0, 0, 0, 0)(0, 0), .07), .065); }
    const B = this.part('body', [0, 1.0, 0]), N = this.part('neck', [0, 1.3, .52]);
    this.part('head', [0, 1.82, .84], b => {
      b.add(box(.4, .12, .46, .055, 4), 'hide2', [0, 1.765, 1.27]); b.both(() => { b.add(sph(.028, 10, 8), 'mane', [.112, 2.02, 1.535], null, [1, .8, .6]); for (const [x, z] of [[.17, 1.42], [.19, 1.26]]) b.add(cone(.024, .085, 10), 'white', [x, 1.79, z], [PI, 0, 0]); b.add(tube([[.18, 2.14, .84], [.28, 2.34, .7], [.35, 2.48, .48]], [.09, .066, .006], 18, 12), t >= 6 ? 'gold' : 'bone'); b.add(warp(plate([[-.06, -.08], ['q', .16, .0, .34, .15], ['q', .2, .16, .16, .25], ['q', .06, .17, -.06, .12]], .04, .012), p => { p.z -= p.x * .45; }), 'mane2', [.28, 1.95, .84]); });
      eyes(b, .2, 2.075, 1.175, .1, 'dragon'); for (const [y, z, h] of [[2.3, .86, .17], [2.24, .68, .17]]) b.add(warp(cone(h * .42, h, 12), q => { q.x *= .42; }), 'mane2', [0, y, z], [-.4 - (.86 - z) * 2, 0, 0]);
      if (t >= 4) { const f = (u, v) => { const x = v * 2 - 1, e = rad(66 - u * (44 - 18 * Math.abs(x))), a = rad(x * 40); return [[0, 1.98, .98], [S(a) * C(e), S(e), C(a) * C(e)]]; }; k.patch(b, t >= 6 ? 'gold' : 'steel', f, { n: 7, m: 14, lift: .02, rim: 'gold', rimR: .012 }); gemSet(b, k.ray(f(.5, .5), .028), .045, 'gemA', [rad(40), 0, 0]); } if (t === 7) b.at([0, 2.22, .92], null, [.8, 1, .8], () => crown(b, { R: .28, y: 0, h: .2, n: 8 }));
    }, N);
    this.part('tail', [0, .95, -.62], b => b.add(plate([[-.03, -.08], [-.17, .1], [0, .34], [.17, .1], [.03, -.08]], .055, .018), 'mane2', [.1, .94, -1.99], [rad(-22), 0, 0]), B);
    this.legs((b, x, z, f, s) => { const X = x + s * .03; for (const q of [-.09, 0, .09]) b.add(cone(.03, .12, 10), 'bone', [X + q, .06, z + .28 - Math.abs(q) * .25], [rad(102), 0, 0]); if (t >= 6) L.strap(b, 'gold', Array.from({ length: 17 }, (_, i) => { const a = i / 16 * TAU; return [[X, .27, z - (f ? 0 : .02)], [S(a), 0, C(a)]]; }), .026, .006); }, .29, [.36, -.38], .8);
    for (const s of [1, -1]) this.part('wing' + (s > 0 ? 'L' : 'R'), [s * .3, 1.36, .02], b => b.at([s * .3, 1.36, .02], [rad(-26), rad(s * 34), 0], [s * (.86 + t * .045), .86 + t * .045, 1], () => { batWing(b, t >= 6 ? 'gold' : 'bone'); if (t >= 5) b.add(tor(.075, .025, 16, 8), 'gold', [.34, .56, -.05], [0, 0, rad(-30)]); }));
  }
  update(dt) { const J = this.J; this.t0 += dt; const t = this.t0, a = this.gallop || 0; J.neck.rotation.x = S(t * 1.5) * .035 + a * S(t * 12) * .08; J.head.rotation.x = S(t * 1.5 + .6) * .05 + (this.nod || 0) * .3; J.head.rotation.y = S(t * .45) * .16; J.head.rotation.z = S(t * .8) * .025; J.tail.rotation.y = S(t * 1.9) * .28; J.tail.rotation.x = S(t * 1.2) * .06; J.body.position.y = J.body.userData.piv[1] + S(t * 1.5) * .008; for (let i = 0; i < 4; i++) J['leg' + i].rotation.x = a * S(t * 12 + (i === 0 || i === 3 ? 0 : PI)) * .5; if (J.wingL) { const f = S(t * 1.6) * .1 + S(t * 9) * .35 * a; J.wingL.rotation.z = f; J.wingR.rotation.z = -f; } if (this.nod) this.nod = Math.max(0, this.nod - dt * 1.6); }
}
