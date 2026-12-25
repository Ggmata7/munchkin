// Identidade das classes: o traço que cada uma mostra mesmo sem item, e como duas classes viram um herói só (Super Munchkin).
import { box, sph, cyl, tor, ring, lathe, gem, oct, plate, sheet, tube, warp, surf, star, TAU, PI, rad } from './geo.js';
import { feather, wing, gemSet, pauldron, cape, capeAt, tabard, EMBLEM, halo, robe, robeR } from './parts.js'; import { Lib } from './lib.js';
const S = Math.sin, C = Math.cos;

// Quem dá a forma de cada peça na dupla. Vale nas duas ordens de escolha: a outra classe entra como enfeite.
const PAIR = {
  'warrior+wizard': { body: 'warrior', head: 'wizard', hand1: 'warrior', hand2: 'warrior', mount: 'wizard' },
  'cleric+warrior': { body: 'warrior', head: 'warrior', hand1: 'warrior', hand2: 'cleric', mount: 'warrior' },
  'thief+warrior': { body: 'warrior', head: 'thief', hand1: 'warrior', hand2: 'thief', mount: 'thief' },
  'bard+warrior': { body: 'warrior', head: 'warrior', hand1: 'bard', hand2: 'warrior', mount: 'warrior' },
  'cleric+wizard': { body: 'cleric', head: 'wizard', hand1: 'wizard', hand2: 'cleric', mount: 'wizard' },
  'thief+wizard': { body: 'wizard', head: 'wizard', hand1: 'thief', hand2: 'wizard', mount: 'thief' },
  'bard+wizard': { body: 'wizard', head: 'wizard', hand1: 'bard', hand2: 'bard', mount: 'wizard' },
  'cleric+thief': { body: 'thief', head: 'thief', hand1: 'cleric', hand2: 'thief', mount: 'thief' },
  'bard+cleric': { body: 'cleric', head: 'cleric', hand1: 'bard', hand2: 'cleric', mount: 'cleric' },
  'bard+thief': { body: 'bard', head: 'bard', hand1: 'bard', hand2: 'thief', mount: 'thief' },
};
export const pairKey = (a, b) => [a, b].sort().join('+');
export function roles(classes) {
  const a = classes[0] || 'none', b = classes[1], p = b && b !== a && PAIR[pairKey(a, b)];
  if (!p) return { key: a, body: a, head: a, armor: a, boots: a, hand1: a, hand2: a, mount: a, hireling: a, extras: a, mix: () => undefined };
  return { key: pairKey(a, b), duo: true, armor: p.body, boots: p.body, hireling: p.body, extras: p.body, ...p, mix: k => (r => r[k] === a ? b : a)({ armor: p.body, boots: p.body, hireling: p.body, extras: p.body, ...p }) };
}

/* ---------- peças de identidade ---------- */
const both = (b, fn) => b.both(fn), clampT = (t, a, z) => Math.max(a, Math.min(z, t));
export const ruff = (c, over) => { for (let i = 0; i < 22; i++) { const a = i / 22 * TAU, k = over ? (over === 'warrior' && C(a) > .1 ? .3 : -.9) : Math.min(1, Math.max(0, .75 - C(a))); /* atrás ela é mais curta, para caber sob o cabelo */ c.add(warp(sph(1, 10, 8), p => { p.x *= .05; p.y *= .06; p.z *= .13 - .025 * k; }), 'white', [S(a) * (.315 - .02 * k), (over ? 1.255 : 1.23) + (i % 2) * .022, C(a) * (.31 - .02 * k)], [.12, a, 0]); } };
export const sash = (c, role) => c.add(tube([[-.33, 1.18, .14], [-.1, 1.0, .385], [.17, .78, .4], [.36, .6, .16]], .055, 28, 8, .4), role);
export const knives = (c, n) => { c.add(tube([[-.3, 1.2, .2], [-.05, .98, .39], [.2, .76, .39], [.36, .62, .2]], .036, 24, 8, .5), 'leather'); for (let i = 0; i < n; i++) c.at([-.17 + i * .13, 1.07 - i * .115, .415 - Math.abs(i - 1.2) * .02], [rad(-6), 0, rad(40)], () => { c.add(plate([[-.02, .02], [.02, .02], [.016, -.09], [0, -.12], [-.016, -.09]], .025, .006), 'metal3'); c.add(cyl(.013, .013, .07, 8), 'leatherD', [0, .055, 0]); c.add(sph(.018, 8, 6), 'gold', [0, .095, 0]); }); };
// estola: duas faixas que descem coladas ao corpo, por cima da gola e do cinto, e seguem pela saia do manto
export const stole = (c, h, role, t, z = 0, rb) => {
  const L = .36 + t * .012, g = Lib.geo.MBody, W = .13, X = .125, at = y => rb ? robeR(rb, y) * .93 * 1.03 + .022 : .4 + z + (.62 - y) * .1;
  both(h, () => { h.add(warp(sheet(1, L + .06, .03, 4, 12), p => { const y = .7 + p.y - (L + .06) / 2, k = Math.max(0, .64 - y) / L; p.x = X + .012 + k * .02 + p.x * (W + k * .012); p.y = y; p.z += at(Math.min(y, .64)) - p.x * p.x * .5; }), role); h.add(box(W + .03, .05, .04, .01), 'gold', [X + .032, .64 - L + .02, at(.64 - L + .02) - .008], [rad(-10), rad(9), 0]); });
  const Y0 = 1.25, Y1 = .6, n = 22, prof = Array.from({ length: n + 1 }, (_, i) => { const y = Y0 + (Y1 - Y0) * i / n; let m = -9; for (const x of [X - .05, X, X + .05]) m = Math.max(m, surf(g, x, y) + (y > .78 ? .03 * Math.exp(-(((y - .97) / .14) ** 2)) : 0)); return Math.max(m, y < .72 ? at(.64) - .01 : .2); });
  const Z = y => { const f = (Y0 - y) / (Y0 - Y1) * n, i = Math.min(n - 1, Math.max(0, Math.floor(f))), q = f - i; let a = 0, w = 0; for (let k = -3; k <= 4; k++) { const e = Math.exp(-((k - q) ** 2) / 4), v = prof[Math.min(n, Math.max(0, i + k))]; a += v * e; w += e; } return a / w; };
  both(c, () => c.add(warp(sheet(W, Y0 - Y1, .03, 4, 26), p => { const y = (Y0 + Y1) / 2 + p.y; p.x += X + (1 - (y - Y1) / (Y0 - Y1)) * .012; p.z += Z(y) + .03 + z - .06 * Math.max(0, (y - 1.17) / .08) ** 2; p.y = y; }), role));
};
export const mantle = (c, t, role) => c.add(warp(lathe([[.24, .1], [.34, .02], [.4 + t * .012, -.08], [.41 + t * .012, -.12], [.33, -.03], [.22, .07], [.24, .1]], 48), p => { const a = Math.atan2(p.x, p.z); if (p.y < 0) p.y -= .03 * Math.abs(C(a * 4)) + .05 * Math.max(0, C(a)); p.x *= 1.06; }), role, [0, 1.24, 0]);
const scarf = c => { c.add(warp(tor(.3, .075, 30, 10), p => { p.z += p.y * .4; }), 'cloth3', [0, 1.21, .02], [rad(10), 0, 0], [1.02, .95, 1]); c.at([-.1, 1.17, .34], [rad(-10), 0, rad(16)], () => { c.add(feather(.34, .13, .035, .1), 'cloth3', null, [PI, 0, .2]); c.add(feather(.26, .12, .035, .1), 'cloth3', [.03, 0, .01], [PI, 0, -.25]); }); };
const pendant = (c, fn) => { c.add(tube([[-.22, 1.2, .24], [-.13, 1.08, .385], [0, 1.0, .425], [.13, 1.08, .385], [.22, 1.2, .24]], .014, 26, 6), 'gold'); c.at([0, .98, .43], [rad(-10), 0, 0], fn); };
const starsOn = (c, o) => { for (const [x, t, s] of [[-.42, .4, .075], [.36, .52, .06], [0, .7, .08], [-.55, .78, .055], [.52, .8, .065]]) { const { a, p } = capeAt(o, x, t, .03); c.at(p, [rad(7), PI - a, .3 * x, 'YXZ'], () => c.add(plate(star(5, s, s * .45), .02, .005), 'gold')); } };

// roupa de base (sem armadura ou no grau I): já dá para reconhecer a classe
export const TRAIT = {
  warrior(c, h, t) { both(c, () => pauldron(c, { s: .17, layers: 1, role: t ? 'steel' : 'leather', trim: t ? 'steelD' : 'leatherD' })); tabard(h, { len: .24, w: .34, y: .6, z: .375, back: true, trim: 'cloth3' }); h.at([0, .47, .4], [rad(-3), 0, 0], () => EMBLEM.eagle(h, .62)); c.add(ring(.27, .045, .1, 32), t ? 'steel' : 'leather', [0, 1.21, .02], [rad(8), 0, 0]); },
  wizard(c, h, t) { robe(h, c.robe = { y0: .66, y1: .17, r0: .38, r1: .5, pw: .42, folds: 7, trimH: .05, trim: 'cloth3' }); pendant(c, () => { c.add(gem(.06, 1.5, 6), 'gemA', [0, -.03, .02]); c.add(tor(.04, .014, 14, 6), 'gold', [0, .04, .01], [PI / 2, 0, 0]); }); if (t) mantle(c, 0, 'cloth2'); },
  cleric(c, h, t) { const o = { y0: .66, y1: .15, r0: .38, r1: .51, pw: .42, folds: 8, trimH: .045, trim: 'cloth2' }; robe(h, c.robe = o); stole(c, h, 'cloth2', t, 0, o); pendant(c, () => EMBLEM.sun(c, .5)); },
  thief(c, h, t) { knives(c, 3); scarf(c); cape(c, { len: .5, w0: .33, w1: .4, folds: 4, role: 'cloth1', lining: 'cloth3', trim: null, notch: .1 }); },
  bard(c, h) { ruff(c); sash(c, 'cloth2'); h.at([-.4, .55, .1], [0, rad(-72), rad(22)], () => { h.add(cyl(.024, .024, .44, 10), 'wood', [0, -.06, 0]); for (let i = 0; i < 4; i++) h.add(cyl(.009, .009, .012, 8), 'black', [0, .06 - i * .07, .022], [PI / 2, 0, 0]); h.add(cyl(.03, .03, .03, 10), 'gold', [0, .15, 0]); h.add(cyl(.03, .03, .03, 10), 'gold', [0, -.27, 0]); }); },
  none() { },
};
// o que a segunda classe acrescenta sobre a roupa da primeira; a cor dela é 'cloth2'
export const ACCENT = {
  wizard(c, h, t) { mantle(c, Math.max(t, 2), 'cloth2'); const o = { len: .9 + t * .03, w1: .46 + t * .025, folds: 6, role: 'cloth2', lining: 'cloth1', trim: t >= 3 ? 'gold' : 'cloth3' }; cape(c, o); starsOn(c, o); c.at([0, 1.105, .45 + Math.max(t, 2) * .012], [rad(-30), 0, 0], () => EMBLEM.moon(c, .45 + t * .045)); },
  cleric(c, h, t) { stole(c, h, 'cloth2', t, .035); c.at([0, .98, .455], [rad(-8), 0, 0], () => EMBLEM.sun(c, .55 + t * .07)); },
  thief(c, h, t, body) { knives(c, clampT(t, 2, 4)); if (t < 5 || body !== 'warrior') scarf(c); if (body !== 'wizard') cape(c, { len: [.5, .5, .55, .66, .8, .92, 1.02, 1.1][t], w0: .34, w1: .4 + t * .03, folds: 5, role: body === 'warrior' ? 'cloth2' : 'cloth1', lining: 'cloth3', trim: t >= 5 ? 'gold' : 'cloth3', notch: .14 }); h.at([0, .585, .44], null, () => EMBLEM.skull(h, .62 + t * .02, t >= 3 ? 'gold' : 'steel')); },
  bard(c, h, t, cls) { ruff(c, cls); sash(c, 'cloth2'); if (t >= 2) both(c, () => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.add(sph(.09, 10, 8), i % 2 ? 'cloth2' : 'cloth3', [.5, 1.07 + S(a) * (.09 + t * .005), C(a) * (.09 + t * .005)], null, [1.35, 1, 1]); } }); c.at([-.2, 1.08, .4], [rad(-10), rad(-18), 0], () => EMBLEM.lyre(c, .5 + t * .04)); },
  warrior() { },
};

// marca da segunda classe numa arma ou escudo: p = { y, z, s }; back = também no verso
export const INFUSE = {
  wizard(b, t, { y, z, s = 1, back = true }) {
    for (const d of back ? [1, -1] : [1]) b.at([0, y, d * z], [0, d < 0 ? PI : 0, 0], () => { b.add(tor(.062 * s, .016 * s, 22, 8), 'gold', null, [PI / 2, 0, 0]); b.add(gem(.06 * s, 1.35, 8), 'gemA', [0, 0, .01]); if (t >= 3) for (let i = 0; i < 4; i++) b.at(null, [0, 0, i * PI / 2 + PI / 4], () => b.add(plate([[-.018 * s, .05 * s], [0, .12 * s], [.018 * s, .05 * s]], .03, .008), 'gold')); });
    if (t >= 3) b.both(() => b.add(oct(.034 * s, 1.9), 'gemB', [.15 * s, y + .1 * s, 0], [0, 0, rad(-24)])); if (t >= 5) { b.at([0, y + .05 * s, 0], [rad(16), 0, rad(14)], () => b.add(tor(.24 * s, .013, 44, 8), 'gold')); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + .5; b.add(oct(.034 * s, 1.5), 'gemA', [S(a) * .24 * s, y + .05 * s + C(a) * .06 * s, C(a) * .22 * s]); } }
  },
  cleric(b, t, { y, z, s = 1, back = true }) { for (const d of back ? [1, -1] : [1]) b.at([0, y, d * z], [0, d < 0 ? PI : 0, 0], () => EMBLEM.sun(b, (.55 + t * .035) * s)); if (t >= 5) b.at([0, y, -z * .2], null, () => halo(b, { R: .19 * s, y: 0, z: 0, rays: t >= 6 ? 12 : 8, inner: false })); },
  thief(b, t, { y, z, s = 1, back = true }) { for (const d of back ? [1, -1] : [1]) b.at([0, y, d * z], [0, d < 0 ? PI : 0, 0], () => EMBLEM.skull(b, (.55 + t * .03) * s, t >= 3 ? 'gold' : 'steel')); if (t >= 2) b.both(() => { for (let i = 0; i < Math.min(3, t - 1); i++) b.add(plate([[0, .05], [.09 - i * .015, .075], [0, -.02]], .03, .008), 'metal3', [.075 * s, y + (.12 + i * .1) * s, 0]); }); if (t >= 5) b.both(() => b.at([.06 * s, y, 0], [0, 0, rad(-30)], () => wing(b, { n: 3, l: .22 * s, w: .08, roles: ['black', 'cloth3'], a0: 20, a1: 88, layers: 1 }))); },
  warrior(b, t, { y, z, s = 1, back = true }) { for (const d of back ? [1, -1] : [1]) b.at([0, y, d * z], [0, d < 0 ? PI : 0, 0], () => EMBLEM.eagle(b, (.62 + t * .04) * s)); if (t >= 4) b.both(() => b.at([.05 * s, y, 0], [0, 0, rad(-10)], () => wing(b, { n: 3 + (t > 5), l: (.16 + t * .02) * s, w: .075, roles: ['gold', 'white'], a0: 26, a1: 88, layers: 1 }))); },
  bard(b, t, { y, z, s = 1, back = true }) { for (const d of back ? [1, -1] : [1]) b.at([0, y, d * z], [0, d < 0 ? PI : 0, 0], () => EMBLEM.lyre(b, (.6 + t * .04) * s)); },
};
