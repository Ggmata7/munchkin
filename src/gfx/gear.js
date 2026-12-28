// Equipamentos por classe e grau (I a VII). Só aparência: não muda nenhuma conta do jogo.
import { Lib } from './lib.js';
import { Build, box, sph, dome, cyl, cone, tor, ring, lathe, gem, oct, flat, plate, sheet, tube, warp, wrap, star, mirror, rim, surf, TAU, PI, rad } from './geo.js';
import { feather, plume, wing, crest, crown, gemSet, pauldron, cape, tabard, EMBLEM, halo, antler, robe } from './parts.js';
import { TRAIT, ACCENT, INFUSE, pairKey, ruff, sash, knives, stole, mantle } from './classes.js';
const S = Math.sin, C = Math.cos;
// Grau pela escala das cartas: +1 a +5 é um grau por ponto; +6 a +9 (item turbinado) é VI; +10 ou mais é VII
export const tierOf = b => b <= 0 ? 0 : b <= 5 ? b : b < 10 ? 6 : 7;

/* ---------- cores ---------- */
const RACE_METAL = { human: '#c3ced9', elf: '#b4dcd0', dwarf: '#d9a35a', halfling: '#d0946a', orc: '#8b8a86', gnome: '#a9bfe6' };
const TOP = { none: ['#4f7d54', '#f0e2c0'], cleric: ['#dfe7f2', '#ffd66e'], thief: ['#34323f', '#2a1c28'], bard: ['#6a3fa0', '#f3e6c6'], wizard: ['#3c4a6e', '#8a6bff'] };
export function metal(t, race, cls) { if (t >= 6 && TOP[cls]) return { c: TOP[cls][t - 6], m: .82, r: .27 }; if (cls === 'thief' && t >= 4) return { c: t === 4 ? '#6d7382' : '#4c4f5e', m: .82, r: .32 }; return [null, { c: '#8e8177', m: .55, r: .58 }, { c: '#93a0ab', m: .75, r: .42 }, { c: '#b9c8d6', m: .85, r: .3 }, { c: RACE_METAL[race], m: .88, r: .27 }, { c: RACE_METAL[race], m: .92, r: .22 }, { c: '#3c4a6e', m: .8, r: .28 }, { c: '#f3e6c6', m: .85, r: .24 }][t || 2]; }
const GOLD = { c: ['#ffe08a', '#eda928', '#9a5410'], m: .9, r: .26 }, BRONZE = { c: '#b47a45', m: .8, r: .4 }, GOLDD = { c: ['#e0a03a', '#a86a1c', '#5a300c'], m: .85, r: .36 };
const GEMS = { warrior: ['#ff3b46', '#ffd34a'], wizard: ['#38c8ff', '#b06bff'], cleric: ['#ffd95a', '#58c7ff'], thief: ['#ff2f45', '#b0122a'], bard: ['#ff5fa8', '#39e0b4'], none: ['#7fe05a', '#ffb13a'] };
const CLOTH = { // [principal, forro/secundária, detalhe] por grau
  warrior: [0, ['#a4433a', '#6b2a28', '#d2bd94'], ['#9c3230', '#6b1f22', '#d8c7a0'], ['#b02a2c', '#741a20', '#e6d6ae'], ['#c0252c', '#7a1420', '#f0dfb4'], ['#c81f2b', '#6e0f1c', '#f5e6bd'], ['#a3142c', '#43091a', '#f5e6bd'], ['#d11a2e', '#7a0c1e', '#fff4d6']],
  wizard: [0, ['#7d5f92', '#4c3a5e', '#c9b48a'], ['#4a67b8', '#2a3a78', '#d9c48c'], ['#3557c2', '#1f2f74', '#e6d6a0'], ['#5a3bb8', '#2f1c6e', '#ecd9a0'], ['#4a2aa8', '#22104f', '#f0e0ac'], ['#1d2f78', '#5a1c86', '#f0e0ac'], ['#5b2bd0', '#1b1450', '#fff0c4']],
  cleric: [0, ['#d9cba8', '#a08a60', '#8a6a44'], ['#ebe2cc', '#b9a578', '#a8763c'], ['#f3ecda', '#c79a4a', '#c0392f'], ['#f7f1e2', '#c2272d', '#e8b64a'], ['#faf5e8', '#c2272d', '#2f6bc2'], ['#fdfaf0', '#2456a8', '#d02c36'], ['#fffdf5', '#e0a72e', '#d02c36']],
  thief: [0, ['#4a4340', '#2f2a29', '#7a2a2a'], ['#3b3a42', '#25242b', '#8c1f2a'], ['#33323c', '#1f1e26', '#a01c2a'], ['#2c2b36', '#8a1424', '#b81f30'], ['#25242e', '#7a0f20', '#c92236'], ['#211c2c', '#8c0f26', '#d9263c'], ['#1c1a24', '#a01028', '#f03048']],
  bard: [0, ['#4d8f7e', '#2f5e54', '#d8b46a'], ['#1f9a86', '#8a3f78', '#e6c070'], ['#128f8a', '#b23a7c', '#f0cc74'], ['#0f8a92', '#c0387e', '#f4d27c'], ['#0c7f9a', '#c92f7a', '#f8d880'], ['#6a2f9e', '#0f9a9a', '#f8d880'], ['#8a2fb0', '#12a8a0', '#ffe594']],
  none: [0, ['#a8764a', '#6b4a30', '#c9b08a'], ['#8a5a34', '#5c3c24', '#d8c294'], ['#7a4a2c', '#4c2f1e', '#c8b088'], ['#8a3a2a', '#5a241c', '#d8c294'], ['#6e4a34', '#3f2a1f', '#e0cfa4'], ['#7a3a22', '#40201a', '#e8d8ac'], ['#e6ddcf', '#8a5a34', '#ffe9b8']],
};
const LEATHER = { c: '#8a5230' }, LEATHERD = { c: '#5a3522' }, WOOD = { c: '#a06a3a' }, WOODD = { c: '#6b4124' };
// dupla de classes: 'cloth1' é a cor da classe que dá a forma, 'cloth2' a da outra; o Ladrão escurece tudo, menos o vermelho do Guerreiro
function duoPalette(cls, mix, t, race) {
  const has = c => cls === c || mix === c, lead = has('thief') && !has('warrior') ? 'thief' : cls, sec = lead === cls ? mix : cls, p = palette(lead, t, race), q = palette(sec, t, race), by = c => palette(c, t, race), first = ['wizard', 'warrior', 'thief', 'cleric', 'bard'].find(has), other = first === cls ? mix : first === mix ? cls : mix;
  const r = { ...p, cloth2: q.cloth1, cloth3: sec === 'thief' ? q.cloth3 : p.cloth3, gemA: by(first).gemA, glow: by(first).glow, gemB: by(other).gemA, steel: metal(t, race, has('thief') ? 'thief' : has('warrior') ? 'warrior' : cls) };
  if (has('thief')) { if (t < 4) r.steel = { c: ['#6f6a68', '#6f6a68', '#6b7080', '#5f6474'][t], m: .75, r: .42 }; r.steelD = { c: '#3a3844', m: .8, r: .4 }; } if (has('bard')) { const f = by('bard'); r.feather = f.feather; r.feather2 = f.feather2; }
  return r;
}
export function palette(cls, t, race, mix) {
  if (mix && mix !== cls) return duoPalette(cls, mix, t, race);
  const [a, b, c] = CLOTH[cls][Math.max(t, 1)], [g1, g2] = GEMS[cls], glow = t >= 6 ? .5 : t >= 4 ? .28 : .12, dim = h => { const n = parseInt(h.slice(1), 16), f = v => Math.round(v * glow); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  const M = metal(t, race, cls);
  return { steel: M, steelD: { c: cls === 'thief' && t >= 5 ? '#35333f' : t === 7 ? '#c9a45a' : t === 6 ? '#28324e' : '#66717c', m: .8, r: .4 }, gold: t >= 4 ? GOLD : t === 3 ? { c: '#d9a648', m: .8, r: .36 } : t === 2 ? BRONZE : { c: '#7d6a58', m: .5, r: .55 }, goldD: GOLDD,
    leather: LEATHER, leatherD: LEATHERD, wood: WOOD, woodD: WOODD, cloth1: { c: a, r: .86 }, cloth2: { c: b, r: .88 }, cloth3: { c, r: .82 }, white: { c: '#f6f1e4', r: .8 }, fur: { c: cls === 'none' && t === 7 ? '#efe9df' : '#8d7a68', r: .95 }, furD: { c: cls === 'none' && t === 7 ? '#cfc5b6' : '#5f4e42', r: .95 }, bone: { c: t === 7 ? '#ffd873' : '#e9dcc0', r: t === 7 ? .3 : .6, m: t === 7 ? .8 : 0 }, stone: '#8d929a',
    gemA: { c: ['#ffffff', g1, g1], r: .12, m: .1, e: dim(g1) }, gemB: { c: ['#ffffff', g2, g2], r: .12, m: .1, e: dim(g2) }, glow: { c: g1, r: .4, e: g1 }, black: { c: '#17161a', r: .6 }, paper: '#f3e6c4', feather: { c: cls === 'bard' ? '#ff4f6e' : a, r: .8 }, feather2: { c: cls === 'bard' ? '#ffd24a' : c, r: .8 }, metal3: { c: '#e9eef5', m: .9, r: .18 }, leaf: '#5da04a', skinD: '#c98a62', lips: '#c0504a', mane: '#6b4a2c', hide: '#a87a4e' };
}

/* ---------- ELMOS E CHAPÉUS (osso head, espaço do modelo) ---------- */
const hat = {
  warrior(b, t, o = {}) {
    if (t === 1) { b.add(dome(.545, rad(84), 28, 12), 'steel', [0, 1.77, 0], null, [1, 1.06, 1.02]); b.add(ring(.53, .035, .085, 40), 'steelD', [0, 1.8, 0], null, [1, 1, 1.02]); b.add(plate([[-.05, .1], [.05, .1], [.035, -.2], [0, -.24], [-.035, -.2]], .05, .012), 'steelD', [0, 1.76, .57]); b.add(tube([[0, 1.84, .55], [0, 2.2, .34], [0, 2.35, 0], [0, 2.2, -.34], [0, 1.84, -.55]], .032, 24, 8), 'steelD'); for (let i = 0; i < 10; i++) { const a = (i + .5) / 10 * TAU; b.add(sph(.02, 8, 6), 'gold', [S(a) * .575, 1.8, C(a) * .585]); } return; }
    b.raw(Lib.geo.KHelmet);
    if (t >= 3 && !o.bare) crest(b, { h: [0, 0, 0, .15, .24, .28, .32, .38][t], r0: .62, a0: t > 4 ? 48 : 36, a1: [0, 0, 0, -58, -86, -100, -112, -128][t], n: [0, 0, 0, 5, 8, 9, 11, 13][t], w: .1 + t * .012, cy: 1.75, role: o.crest || 'cloth1', sweep: .35 });
    const Kh = Lib.geo.KHelmet; if (t >= 4 && !o.brow) gemSet(b, [0, 1.905, surf(Kh, 0, 1.905) + .012], .058, 'gemA', [PI / 2, 0, 0]);
    if (t >= 5 && !o.hat) { const yf = a => 2.06 + .055 * C(a); crown(b, { y: 0, on: rim([Kh], yf, .004, 4), yf, h: .1 + t * .02, n: t === 7 ? 14 : 10, band: .08 }); }
    if (t >= 5) b.both(() => b.at([.57, 1.8, -.04], [0, rad(68), rad(-6)], [1, 1, 1], () => wing(b, { n: t, l: .26 + t * .055, w: .12 + t * .006, roles: t === 7 ? ['white', 'gold', 'white'] : ['steel', 'gold'], a0: 14, a1: 96, layers: t === 7 ? 3 : 2 })));
  },
  wizard(b, t, o = {}) { // aba larga e mole, cone que dobra para trás; cresce com o grau
    const K = [0, .94, .96, .98, 1, 1.02, 1.04, 1.06][t], H = (t >= 5 ? .98 + (t - 4) * .08 : .9 + t * .018), R = .87, c = u => [.2 * Math.max(0, u - .5) ** 1.4, H * (u - .2 * u ** 3) * 1.15, -.46 * u ** 2.2], rr = u => .505 * (1 - u) ** 1.24 + .012 + .05 * S(u * 21) * u * (1 - u) * (u > .28 ? 1 : 0), on = (a, u, out = 0) => { const [x, y, z] = c(u), q = rr(u) + out; return [x + S(a) * q, y, z + C(a) * q]; };
    b.at([0, 1.85, -.01], [rad(-5), 0, 0], K, () => {
      const brim = p => { const a = Math.atan2(p.x, p.z), v = Math.max(0, Math.hypot(p.x, p.z) - .46); p.y += -.42 * v * v + .1 * v * S(a * 2 + .6) + .05 * v * S(a * 3); };
      b.add(warp(lathe([.4, .55, .7, R - .03].map(r => [r, .035]).concat([[R, .012]], [R - .03, .7, .55, .4].map(r => [r, -.012]), [[.4, .035]]), 72), brim), 'cloth1', null, null, null, { crease: 60, v0: .1, v1: .7 }); if (t >= 4) b.add(warp(tor(R - .004, .02, 72, 8), brim), 'gold', [0, .012, 0]);
      b.add(tube(Array.from({ length: 15 }, (_, i) => c(i / 14)), rr, 44, 36), 'cloth1', null, null, null, { v0: .05, v1: .8 });
      b.add(lathe([[.48, .0], [.528, .006], [.532, .024], [.452, .138], [.43, .142], [.48, .0]], 48), t >= 4 ? 'cloth2' : 'leather'); if (t >= 4) for (const [q, y] of [[.53, .022], [.456, .136]]) b.add(tor(q, .011, 48, 8), 'gold', [0, y, 0]);
      b.at([0, .075, .5], [rad(-34), 0, 0], () => { if (o.front) return b.at(t >= 6 ? [0, .13, .05] : [0, 0, .03], null, () => o.front()); if (t >= 6) return; for (const s of [1, -1]) { b.add(box(.23, .036, .045, .012), 'gold', [0, s * .08, 0]); b.add(box(.036, .19, .045, .012), 'gold', [s * .1, 0, 0]); } t >= 4 ? gemSet(b, [0, 0, .012], .05) : b.add(box(.12, .024, .05, .008), 'gold', [.035, 0, .006]); });
      if (t >= 4) b.both(() => gemSet(b, on(.72, .1, .05), .036, 'gemB', [PI / 2 - .5, 0, -.72]));
      if (t >= 3) for (const [a, u, z] of [[.62, .3, .07], [-.5, .42, .06], [2.4, .34, .07], [-2.1, .27, .06], [-1.35, .24, .055]]) b.at(on(a, u, .022), [-.46, a, .2, 'YXZ'], () => b.add(plate(star(5, z, z * .45), .03, .008), 'gold'));
      if (t >= 6) crown(b, { R: .535, y: .035, h: .15, n: 10, band: .06 });
      if (t === 7) { const q = c(.62); b.at(q, [rad(16), 0, rad(-12)], () => { b.add(tor(.46, .018, 56, 8), 'gold'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(gem(.05), i % 2 ? 'gemB' : 'gemA', [S(a) * .46, 0, C(a) * .46]); } }); b.at(q, [rad(-20), 0, rad(18)], () => b.add(tor(.37, .013, 48, 8), 'goldD')); }
      if (t >= 5 && !o.noPlume) b.at([.46, .06, -.04], [rad(10), rad(60), rad(-14)], () => { b.add(plume(.8, .13, 1.25), 'feather2'); b.add(gem(.04), 'gemB', [0, .02, .04], [PI / 2, 0, 0]); });
    });
  },
  cleric(b, t) {
    if (t <= 2) { // solidéu / coifa de linho
      b.add(t === 1 ? dome(.505, rad(92), 32, 14) : warp(dome(.54, rad(86), 32, 14), p => { if (p.z > .2 && p.y < .12) p.y += (p.z - .2) * .3; }), 'cloth1', [0, t === 1 ? 1.79 : 1.76, -.02], t === 1 ? [rad(-6), 0, 0] : null, [1, t === 1 ? .9 : 1.02, 1.03]);
      b.add(t === 1 ? ring(.488, .04, .085, 44) : ring(.505, .05, .075, 44), 'cloth3', [0, t === 1 ? 1.8 : 1.88, -.015], [rad(t === 1 ? -6 : -5), 0, 0], [1, 1, 1.03]);
      if (t === 2) { b.at([0, 1.9, .575], [rad(-5), 0, 0], () => EMBLEM.sun(b, .62)); // véu: desce por trás das orelhas, com pregas
        const veil = (u, a, k) => { const q = a * (1.38 - u * u * .42), r = .522 + k + .035 * Math.min(1, u * 9) + u * .055 + u * C(q * 8) * .02; return [S(q) * r, 1.9 - u * (.66 - .09 * a * a * 2), -C(q) * r * 1.02 - .01]; };
        b.add(warp(sheet(2, 1, 1, 44, 12), p => p.set(...veil(.5 - p.y, p.x, -p.z * .03))), 'cloth1', null, null, null, { crease: 60 });
        b.add(tube(Array.from({ length: 41 }, (_, i) => { const x = i / 20 - 1, e = Math.max(0, Math.abs(x) - .8) / .2; return veil(1 - e * e * .001, x, 0); }), .017, 80, 6), 'cloth3'); } return; }
    b.at([0, -.065, 0], null, () => {
    const h = [0, 0, 0, .56, .66, .74, .8, .92][t], face = r => plate([[-.6, 0], [-.62, h * .4], ['q', -.3, h * .72, 0, h], ['q', .3, h * .72, .62, h * .4], [.6, 0]], .05, .014, 2, 12);
    for (const s of [1, -1]) b.at([0, 1.9, 0], [0, s < 0 ? PI : 0, 0], () => {
      const q = sheet(1.22, h, .05, 30, 18, u => { const f = 1 - u; return f < .4 ? 1 : Math.max(.02, ((1 - f) / .6) ** .6); }); q.translate(0, h / 2, 0); b.add(wrap(q, .5, .5, -.12), 'cloth1', null, null, null, { v0: .02, v1: .5, crease: 60 });
      b.add(wrap(plate([[-.055, .02], [-.055, h * .9], [0, h * .96], [.055, h * .9], [.055, .02]], .03, .008), .53, .53, -.12), 'gold');
      b.add(wrap(tube([[-.6, .02, 0], [-.61, h * .4, 0], [-.3, h * .7, 0], [0, h - .01, 0], [.3, h * .7, 0], [.61, h * .4, 0], [.6, .02, 0]], .022, 44, 8), .53, .53, -.12), 'gold');
      if (t >= 5) for (const x of [-.27, .27]) b.at([S(x / .53) * .555, h * .34, C(x / .53) * .545], [PI / 2, 0, -x / .53], () => { b.add(gem(.045), 'gemB'); b.add(tor(.046, .012, 16, 6), 'gold'); });
    });
    b.add(dome(.5, rad(88), 32, 8), 'cloth2', [0, 1.9, 0], null, [1, .5, 1]); b.add(ring(.5, .045, .1, 48), 'cloth3', [0, 1.92, 0]); b.add(tor(.545, .016, 48, 8), 'gold', [0, 1.975, 0]); b.add(tor(.545, .016, 48, 8), 'gold', [0, 1.868, 0]);
    b.at([0, 1.93 + h * .42, .565 - h * .04], [rad(-6), 0, 0], () => EMBLEM.sun(b, .66 + t * .08));
    if (t >= 4 && t < 7) b.both(() => b.at([.2, 1.84, -.5], [rad(-6), 0, rad(4)], () => { b.add(plate([[-.06, 0], [.06, 0], [.075, -.62], [-.075, -.62]], .025, .007), 'cloth2'); b.add(box(.16, .06, .035, .01), 'gold', [0, -.6, 0]); }));
    if (t >= 6) crown(b, { R: .505, y: 1.93, h: .15, n: 12, band: .09 });
    if (t >= 7) { crown(b, { R: .47, y: 2.14, h: .1, n: 10, band: .06 }); halo(b, { R: .78, y: 1.86, z: -.5, rays: 20, hub: true }); for (const z of [1, -1]) b.at([0, 1.92 + h + .1, z * .4], [0, z < 0 ? PI : 0, 0], () => { b.add(cyl(.03, .045, .16, 10), 'gold', [0, -.12, 0]); EMBLEM.sun(b, .6); }); }
    else if (t === 6) halo(b, { R: .66, y: 1.84, z: -.5, rays: 0, hub: true });
    });
  },
  thief(b, t, o = {}) {
    if (t === 1 && !o.hood) { b.add(warp(dome(.55, rad(92), 32, 14), p => { p.y += p.z * -.105; }), 'cloth3', [0, 1.8, 0], null, [1, .98, 1.02]); b.add(ring(.535, .036, .1, 44), 'cloth3', [0, 1.82, 0], [rad(6), 0, 0], [1, 1, 1.02]); b.at([0, 1.8, -.57], null, () => { b.add(sph(.075, 12, 10), 'cloth3'); b.add(feather(.42, .13, .03, .2), 'cloth3', [.03, 0, 0], [PI + .35, 0, .35]); b.add(feather(.36, .12, .03, .2), 'cloth3', [-.03, 0, 0], [PI + .3, 0, -.4]); }); return; }
    hood(b, t); if (t >= 3 || o.mask) mask(b, t, o.mask, true);
    const top = hoodAt(0, .05, .02), front = o.front || (t >= 4 && (() => EMBLEM.skull(b, .6 + t * .05, t >= 6 ? 'gold' : 'steel'))); if (front) b.at(top, [rad(-24), 0, 0], front);
    if (t >= 5) b.both(() => b.at(hoodAt(PI / 2 - .12, .34, -.005), [0, rad(66), rad(-14)], () => wing(b, { n: t - 1, l: .2 + t * .05, w: .11, roles: ['black', 'cloth2', 'black'], a0: 18, a1: 92, layers: t === 7 ? 3 : 2 })));
    if (t >= 6 && !o.crested) for (let i = 0; i < 5; i++) { const f = (i - 2) * .42, h = .25 - Math.abs(i - 2) * .045; b.at(hoodAt(f, .2, -.01), [rad(-16), 0, -f], () => { b.add(plate([[-.038, 0], [0, h], [.038, 0]], .034, .01), 'metal3'); b.add(box(.12, .034, .055, .012), 'gold', [0, .012, 0]); }); }
  },
  bard(b, t) {
    if (t <= 2) { b.at([0, 1.86, -.01], [rad(-5), 0, rad(3)], () => { b.add(warp(sph(.59, 36, 18), p => { p.y *= p.y > 0 ? .4 : .22; p.y += p.x * .16; p.x += .06; }), 'cloth1', [0, .125, -.02], null, null, { v0: .1, v1: .7 }); b.add(ring(.47, .045, .095, 44), 'cloth3'); b.add(sph(.045, 12, 8), 'gold', [.085, .37, -.02]); if (t === 2) b.at([-.44, .04, .2], [rad(12), rad(-20), rad(20)], () => { b.add(plume(.72, .2, 1.7), 'feather'); b.add(gem(.045), 'gemA', [0, .02, .06], [PI / 2, 0, 0]); }); }); return; }
    const R = .8 + (t - 3) * .015; const brim = p => { const a = Math.atan2(p.x, p.z), r = Math.hypot(p.x, p.z), u = Math.max(0, r - .45); p.y += u * u * (1.5 * Math.max(0, -S(a)) ** 1.4 + .35 * Math.max(0, S(a)) - .22 * Math.abs(C(a))); };
    b.at([0, 1.845, -.01], [rad(-5), 0, rad(-3)], () => {
      b.add(warp(lathe([.4, .5, .58, .66, .73, R - .03].map(r => [r, .035]).concat([[R, .015]], [R - .03, .73, .66, .58, .5, .4].map(r => [r, -.01]), [[.4, .035]]), 64), brim), 'cloth1', null, null, null, { crease: 60 }); if (t >= 4) b.add(warp(tor(R - .005, .026, 72, 8), brim), 'gold', [0, .012, 0]);
      b.add(warp(lathe([[0, .39], [.22, .4], [.39, .355], [.465, .25], [.505, .0]], 44), p => { p.y += -.06 * Math.exp(-(p.x * p.x) * 60) * (p.y > .2 ? 1 : 0); }), 'cloth1'); b.add(ring(.48, .045, .1, 48), t >= 5 ? 'gold' : 'cloth3', [0, .07, 0]);
      const F = [['feather', .8, 0], ['feather2', .66, .22], ['cloth2', .56, .42]].slice(0, t - 2 > 3 ? 3 : Math.max(1, t - 3));
      F.forEach(([r, l, d], i) => b.at([-.45 + i * .05, .1, .3 - d * .35], [rad(16 - i * 13), rad(-14 + i * 10), rad(20 - i * 13)], () => b.add(plume(l * 1.25 + t * .035, .32, 2.0), r)));
      if (t === 7) for (let i = 0; i < 7; i++) b.at([-.3, .16, -.3], [rad(-62), rad(10), rad(-48 + i * 17)], () => { b.add(feather(.86, .13, .03, .15), i % 2 ? 'cloth2' : 'feather2'); b.add(sph(.05, 12, 8), 'gemB', [0, .74, .1], null, [1, 1.2, .4]); });
      if (t >= 4) gemSet(b, [-.44, .105, .31], .07, 'gemA', [PI / 2, 0, .95]); if (t >= 6) crown(b, { R: .49, y: .06, h: .13, n: 10, band: .085 });
    });
  },
  none(b, t) {
    if (t === 1) { b.at([0, 1.86, 0], [rad(-5), 0, 0], () => { b.add(warp(sph(.57, 34, 18), p => { p.y *= p.y > 0 ? .44 : .2; p.z += .03; }), 'cloth1', [0, .115, 0], null, null, { v0: .1, v1: .7 }); b.add(ring(.475, .04, .095, 44), 'cloth2'); b.add(warp(sheet(1, 1, 1, 24, 8), p => { const x = p.x * 2, v = .5 - p.y, a = x * .82, q = .45 + (.27 - .04 * x * x) * Math.sqrt(Math.max(0, 1 - x * x * .95)) * v; p.set(S(a) * q, p.z * .034 * (1 - v * .4) - .05 * v - .05 * v * v - .05 * x * x * v, C(a) * q); }), 'cloth2', [0, -.012, 0], null, null, { crease: 70 }); b.add(sph(.04, 12, 8), 'cloth2', [0, .37, .03]); }); return; }
    if (t === 2) { const R = .78, brim = (x, z) => { const a = Math.atan2(x, z), v = Math.max(0, Math.hypot(x, z) - .5); return S(a * 4 + .7) * .05 * v + C(a * 2) * .1 * v - v * v * .3; }; b.at([0, 1.85, -.01], [rad(-5), 0, 0], () => { // palha trançada: aba curta e mole, copa funda que cobre o alto da cabeça
      b.add(warp(lathe([[.42, .034], [R - .02, .03], [R, .008], [R - .02, -.014], [.42, -.01], [.42, .034]], 64), p => { p.y += brim(p.x, p.z); }), 'paper', null, null, null, { v0: .1, v1: .5, crease: 60 }); b.add(warp(lathe([[0, .36], [.2, .375], [.37, .34], [.455, .24], [.505, 0]], 48), p => { if (p.y > .2) p.y -= .05 * Math.exp(-(p.x * p.x) * 40); }), 'paper', null, null, null, { v0: .06, v1: .55 });
      b.add(lathe([[.49, 0], [.53, .005], [.518, .1], [.485, .105], [.49, 0]], 48), 'cloth2'); for (const q of [.6, .69]) b.add(warp(tor(q, .008, 64, 6), p => { p.y += brim(p.x, p.z); }), 'woodD', [0, .031, 0]); b.at([.47, .06, .14], [rad(8), rad(60), rad(-34)], () => b.add(feather(.34, .1, .03, .2), 'leaf')); }); return; }
    if (t === 3) { b.add(dome(.545, rad(88), 32, 12), 'leather', [0, 1.77, -.01], null, [1, 1, 1.02]); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; b.add(sph(.12, 12, 9), i % 2 ? 'fur' : 'furD', [S(a) * .515, 1.835, C(a) * .525], [0, a, 0], [1.05, .95, .75]); } // abas de orelha: descem da faixa e acompanham o lado do rosto
      b.both(() => { const flap = (k, z) => warp(sheet(1, 1, 1, 10, 12), p => { const u = .5 - p.y, a = PI / 2 + .04 + p.x * .62 * k * (1 - .3 * u * u) * Math.sqrt(Math.max(.02, 1 - Math.max(0, u - .7) ** 2 / .1)), q = .53 + z + p.z * .05; p.set(S(a) * q, 1.83 - u * .42 * k, C(a) * q - .02); }); b.add(flap(1, .012), 'leather', null, null, null, { crease: 60 }); b.add(flap(.82, .036), 'fur', null, null, null, { crease: 60 }); }); return; }
    if (t === 4) { b.at([0, 1.865, -.01], [rad(-6), 0, 0], () => { b.add(lathe([[.44, .035], [.75, -.065], [.77, -.09], [.74, -.095], [.44, -.005], [.44, .035]], 56), 'steel'); b.add(lathe([[0, .4], [.23, .385], [.42, .28], [.52, 0]], 48), 'steel'); b.add(tor(.757, .02, 64, 8), 'gold', [0, -.08, 0]); b.add(ring(.5, .03, .07, 48), 'gold', [0, .04, 0]); b.add(tube([[0, .05, .515], [0, .3, .39], [0, .405, 0], [0, .3, -.39], [0, .05, -.515]], .028, 24, 8), 'gold'); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(sph(.02, 10, 7), 'steelD', [S(a) * .645, -.028, C(a) * .645]); } }); return; }
    b.raw(Lib.geo.BHat); if (t >= 6) b.both(() => antler(b, { s: t === 7 ? 1.25 : .95 })); if (t === 7) crown(b, { R: .57, y: 2.06, h: .2, n: 10, band: .09, tilt: rad(-10) }); if (t >= 6) b.both(() => { b.add(tor(.075, .02, 16, 8), 'gold', [.36, 2.2, .02], [0, 0, rad(-40)]); });
  },
};

// capuz: concha lisa em volta da cabeça, com a abertura do rosto regular e a ponta caída para trás. f = ângulo a partir do alto, v = 0 na borda do rosto e 1 na nuca
function hoodAt(f, v, out = 0) {
  f = Math.atan2(S(f), C(f)); const w = Math.max(0, C(f)), q0 = .84 - .42 * w ** 1.3 + .09 * Math.exp(-((f / .26) ** 2)), q = q0 + (PI - q0) * v, x = S(q) * S(f), y = S(q) * C(f), z = C(q), r = 1 / ((Math.hypot(x, z) / .56) ** 2.7 + (Math.abs(y) / (y > 0 ? .5 : .5)) ** 2.7) ** (1 / 2.7) + out, e = Math.exp(-((x * x + (y - .74) ** 2 + (z + .68) ** 2) / .13)), k = Math.exp(-((f / .42) ** 2)) * .11 * (1 - v * .4), h = Math.max(0, y);
  return [x * r * (1 - .5 * e) * (1 - .2 * h * h), 1.63 + y * (r + k) - .02 * e, z * r + .07 * w * (1 - v) ** 4 - .34 * e];
}
function hood(b, t) {
  b.add(warp(sheet(1, 1, 1, 48, 26), p => p.set(...hoodAt(-p.x * TAU, .5 - p.y, p.z * .03))), 'cloth1', null, null, null, { v0: .1, v1: .8, crease: 75 });
  b.add(tube(Array.from({ length: 65 }, (_, i) => hoodAt(PI + i / 64 * TAU, .006, .004)), t >= 4 ? .024 : .022, 130, 8), t >= 4 ? 'gold' : 'cloth1', null, null, null, { v0: .1, v1: .6 });
}
// lenço ou máscara do Ladrão
const maskAt = (x, u, out = 0, hooded = false) => { const a = x * (hooded ? 1.22 - .3 * u : 1.46), top = 1.575 - .05 * x * x, y = top - u * (top - 1.15 - .13 * x * x), k = 1 - .15 * u * u, n = .05 * Math.exp(-((a / .24) ** 2) - ((y - 1.49) / .1) ** 2) + out; return [S(a) * (.5 * k + n), y, C(a) * (.553 * k + n)]; }; // cobre nariz e queixo, colada ao rosto
const mask = (b, t, role, hooded) => { b.add(warp(sheet(2, 1, 1, 40, 14), p => p.set(...maskAt(p.x, .5 - p.y, p.z * .03, hooded))), role || (t >= 6 ? 'steel' : 'cloth3'), null, null, null, { crease: 60 }); if (t >= 5) b.add(tube(Array.from({ length: 25 }, (_, i) => maskAt(i / 12 - 1, .02, .012, hooded)), .015, 60, 6), 'gold'); };
const plumes = (b, t, p, k = 1) => [['feather', .95, 0], ['feather2', .78, .2], ['cloth2', .66, .36]].slice(0, t >= 5 ? 3 : t >= 3 ? 2 : 1).forEach(([r, l, d], i) => b.at([p[0], p[1], p[2] - d * .3], [rad(12 - i * 14), rad(-10 + i * 10), rad(16 - i * 14)], () => b.add(plume((l + t * .04) * k, .32 * k, 2.0), r)));
// chapéu das duplas: os sinais das duas classes na mesma cabeça
const duoHat = {
  'warrior+wizard'(b, t) { hat.warrior(b, t, { bare: true, hat: true, brow: true }); b.at([0, t === 1 ? .8 : .83, -.03], [rad(-7), 0, rad(5)], t === 1 ? .78 : .8, () => hat.wizard(b, Math.min(t, 6), { noPlume: true })); },
  'cleric+warrior'(b, t) { hat.warrior(b, t, { crest: 'cloth2', brow: true }); b.at([0, t === 1 ? 1.98 : 1.95, t === 1 ? .55 : .67], [rad(-10), 0, 0], () => EMBLEM.sun(b, .6 + t * .06)); if (t >= 3) halo(b, { R: .66 + t * .02, y: 1.84, z: -.54, rays: t >= 5 ? 16 : 0, hub: true }); },
  'thief+warrior'(b, t) { hat.thief(b, t, { hood: true, crested: true, mask: t >= 2 ? 'steel' : 'cloth3', front: () => t >= 3 ? EMBLEM.eagle(b, .7 + t * .05) : EMBLEM.skull(b, .55, 'steel') }); crest(b, { h: .15 + t * .028, r0: .665, a0: 26, a1: -78 - t * 5, n: 6 + t, w: .1 + t * .01, cy: 1.75, cz: -.03, role: 'cloth2', sweep: .35 }); },
  'bard+warrior'(b, t) { hat.warrior(b, t, { bare: true }); if (t >= 2) { b.at([-.38, 2.12, -.04], [0, 0, rad(20)], () => b.add(tor(.075, .028, 18, 8), 'gold')); plumes(b, t, [-.38, 2.12, -.02]); } else plumes(b, 1, [-.44, 1.86, .1], .8); },
  'thief+wizard'(b, t) { hat.wizard(b, t, { noPlume: true, front: () => EMBLEM.skull(b, .6 + t * .05, t >= 4 ? 'gold' : 'steel') }); mask(b, t, 'cloth3'); },
  'cleric+wizard'(b, t) { hat.wizard(b, t, { noPlume: true, front: () => EMBLEM.sun(b, .62 + t * .06) }); if (t < 7) b.both(() => b.at([.2, 1.8, -.53], [0, 0, rad(4)], () => { b.add(plate([[-.06, 0], [.06, 0], [.075, -.72], [-.075, -.72]], .025, .007), 'cloth2'); b.add(box(.16, .06, .035, .01), 'gold', [0, -.7, 0]); })); if (t >= 4) halo(b, { R: .4, y: 2.4, z: -.4, rays: t >= 6 ? 16 : 0, half: true }); },
  'bard+wizard'(b, t) { hat.wizard(b, t, { noPlume: true }); plumes(b, t, [-.46, 1.95, .26], .95); gemSet(b, [-.46, 1.95, .3], .06, 'gemB', [PI / 2, 0, .95]); },
  'cleric+thief'(b, t) { hat.thief(b, t, { hood: true, crested: true, mask: 'cloth3', front: () => EMBLEM.sun(b, .6 + t * .06) }); if (t >= 3) halo(b, { R: .66 + t * .02, y: 1.8, z: -.52, rays: t >= 5 ? 16 : 0, hub: true }); },
  'bard+cleric'(b, t) { hat.cleric(b, t); plumes(b, t, [-.45, 1.95, .24], .95); gemSet(b, [-.46, 1.95, .3], .06, 'gemA', [PI / 2, 0, .95]); },
  'bard+thief'(b, t) { hat.bard(b, t); mask(b, t, 'cloth3'); },
};

/* ---------- ARMADURAS (peças sobre o corpo) ---------- */
// devolve { chest, hips } e ajusta as cores do corpo base
const armor = {
  warrior(c, h, t, mix) {
    if (t >= 2) pauldronPair(c, { s: [0, 0, .2, .22, .235, .25, .265, .28][t], layers: Math.min(4, t), role: 'steel', trim: t >= 4 ? 'gold' : 'steelD', gemR: t >= 5 ? .05 : 0, spike: t === 6 ? 2 : t === 7 ? 3 : 0 });
    if (t >= 2) tabard(h, { len: [0, 0, .24, .28, .32, .34, .36, .38][t], w: .36, y: .6, z: .375, back: t >= 3, trim: t >= 3 ? 'gold' : 'cloth3' });
    if (t >= 2 && mix && mix !== 'wizard') h.at([0, .45, .415], [rad(-3), 0, 0], () => EMBLEM.eagle(h, .6 + t * .02)); else if (t >= 3) { c.at([0, .97, .4], [rad(-7), 0, 0], () => { if (t >= 5) { c.add(warp(plate([[-.2, .17], ['q', 0, .22, .2, .17], [.21, -.04], ['q', .16, -.16, 0, -.22], ['q', -.16, -.16, -.21, -.04]], .035, .012), p => { p.z -= p.x * p.x * .9; }), 'cloth1', [0, 0, -.015]); } EMBLEM.eagle(c, .72 + t * .06); }); }
    if (t >= 4 && !mix) cape(c, { len: [0, 0, 0, 0, .92, 1.0, 1.06, 1.12][t], w1: .42 + t * .035, fur: t >= 6, folds: 5 });
    if (t >= 5) { h.both(() => h.at([.39, .575, .04], [rad(-13), rad(78), 0], () => { h.add(warp(plate([[-.13, .03], [.13, .03], [.15, -.2], [0, -.27], [-.15, -.2]], .045, .014), p => { p.z -= p.x * p.x * .7; }), 'steel'); h.add(warp(plate([[-.15, -.16], [.15, -.16], [.155, -.2], [0, -.285], [-.155, -.2]], .055, .012), p => { p.z -= p.x * p.x * .7; }), 'gold'); })); }
    if (t >= 6) c.add(ring(.27, .05, .1, 36), 'gold', [0, 1.22, .02], [rad(8), 0, 0]);
    if (t === 7) { c.both(() => c.at([.2, 1.12, -.42], [rad(-8), rad(-18), rad(-26)], () => wing(c, { n: 7, l: 1.0, w: .2, roles: ['white', 'gold', 'white'], a0: 4, a1: 86, layers: 3 }))); }
  },
  wizard(c, h, t, mix) {
    if (t === 2) TRAIT.wizard(c, h, 0); if (t >= 3) robe(h, c.robe = { y0: .66, y1: .12, r0: .385, r1: .52 + t * .013, pw: .5, folds: 8 + (t > 4 ? 2 : 0), trimH: .05 + t * .006, open: t >= 5 ? .85 : 0 });
    if (t >= 5) robe(h, { y0: .64, y1: .1, r0: .36, r1: .46, folds: 6, role: 'cloth2', trim: 'cloth3' });
    if (t >= 2) mantle(c, t, t >= 4 || mix ? 'cloth2' : 'cloth3');
    if (t >= 3 && !mix) c.at([0, 1.105, .45 + t * .012], [rad(-30), 0, 0], () => EMBLEM.moon(c, .5 + t * .05));
    if (t >= 4) { pauldronPair(c, { s: .17 + t * .015, layers: 2, role: 'cloth1', trim: 'gold', gemR: t >= 5 ? .045 : 0, x: .42 }); if (mix !== 'bard') cape(c, { len: .98 + t * .02, w1: .5 + t * .02, folds: 6, role: 'cloth1', lining: 'cloth2' }); }
    if (t >= 6) c.fall = 2; if (t >= 6) c.at([0, 1.2, -.02], null, () => { for (let i = 0; i < 5; i++) { const a = (i - 2) * .5 + PI, H = .43 - Math.abs(i - 2) * .03, P = [[-.095, 0], [-.115, .28], [0, H], [.115, .28], [.095, 0]]; c.at([S(a) * .37, 0, C(a) * .35], [rad(33), a, 0, 'YXZ'], () => { c.add(plate(P, .03, .01), 'cloth2'); c.add(tube(P.map(([x, y]) => [x, y, 0]), .014, 24, 6), 'gold'); }); } });
    if (t === 7) c.at([0, 1.25, -.5], null, () => { c.add(tube(Array.from({ length: 25 }, (_, i) => { const a = rad(-84 + i * 7); return [S(a) * 1.2, -.1 + C(a) * 1.15, 0]; }), .018, 60, 8), 'gold'); for (let i = 0; i < 6; i++) { const a = rad(-75 + i * 30); c.at([S(a) * 1.2, -.1 + C(a) * 1.15, 0], [0, 0, -a], () => { c.add(gem(.085, 1.9, 6), i % 2 ? 'gemB' : 'gemA'); c.add(tor(.07, .016, 18, 6), 'gold'); }); }  });
  },
  cleric(c, h, t, mix) {
    const o = t === 2 ? { y0: .66, y1: .15, r0: .38, r1: .51, pw: .42, folds: 8, trimH: .045 } : { y0: .66, y1: .1, r0: .385, r1: .52 + t * .012, pw: .5, folds: 9, trimH: .05 + t * .006 }; robe(h, c.robe = o); stole(c, h, 'cloth2', t, 0, o);
    if (t >= 3) c.at([0, 1.0, .392], [rad(-12), 0, 0], () => EMBLEM.sun(c, .55 + t * .07));
    if (t >= 4) { pauldronPair(c, { s: .17 + t * .018, layers: Math.min(3, t - 2), role: t >= 5 ? 'steel' : 'cloth2', trim: 'gold', gemR: t >= 6 ? .05 : 0 }); if (!mix) cape(c, { len: .96 + t * .025, w1: .48 + t * .03, role: t >= 6 ? 'cloth1' : 'cloth2', lining: t >= 6 ? 'cloth2' : 'cloth1', folds: 6 }); }
    if (t >= 5) c.add(ring(.26, .06, .11, 40), 'gold', [0, 1.22, .02], [rad(8), 0, 0]);
    if (t === 7) c.both(() => c.at([.16, 1.1, -.44], [rad(-6), rad(-14), rad(-18)], () => wing(c, { n: 8, l: 1.05, w: .19, roles: ['white', 'white', 'gold'], a0: 14, a1: 98, layers: 3 })));
  },
  thief(c, h, t, mix) {
    if (!mix) knives(c, Math.min(4, t));
    if (t >= 3) pauldronPair(c, { s: .17 + t * .014, layers: Math.min(4, t - 1), role: t >= 5 ? 'steelD' : 'leatherD', trim: t >= 4 ? 'gold' : 'leather', spike: t >= 6 ? 3 : 0 });
    if (t >= 2) cape(c, { len: [0, 0, .54, .62, .78, .92, 1.02, 1.1][t], w0: .34, w1: .4 + t * .03, folds: 5, role: 'cloth1', lining: 'cloth2', trim: t >= 5 ? 'gold' : 'cloth3', notch: t >= 4 ? .16 : .08 });
    if (t >= 4 && !mix) h.at([0, .575, .385], null, () => EMBLEM.skull(h, .75, 'gold'));
    if (t >= 5) h.both(() => h.at([.39, .53, .04], [rad(-12), rad(78), 0], () => { h.add(plate([[-.1, .03], [.1, .03], [.08, -.18], [0, -.27], [-.08, -.18]], .04, .012), 'steelD'); h.add(gem(.035), 'gemA', [0, -.07, .03], [PI / 2, 0, 0]); }));
    if (t === 7) c.both(() => c.at([.17, 1.12, -.42], [rad(-10), rad(-20), rad(-34)], () => wing(c, { n: 7, l: .95, w: .17, roles: ['black', 'cloth2', 'black'], a0: 6, a1: 88, layers: 3 })));
  },
  bard(c, h, t, mix) {
    ruff(c); if (t === 2 && !mix) sash(c, 'cloth2');
    if (t >= 3) c.both(() => { for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; c.add(sph(.1, 10, 8), i % 2 ? 'cloth2' : 'cloth3', [.42 + C(a) * .0, 1.11 + S(a) * (.09 + t * .006), C(a) * (.09 + t * .006)], null, [1.35, 1, 1]); } c.add(tor(.085, .024, 20, 8), 'gold', [.555, 1.11, 0], [0, 0, PI / 2], [1.25, 1, 1.25]); });
    if (t >= 3 && !mix) sash(c, 'cloth2');
    if (t >= 3) robeSplit(h, t); if (t >= 4 && !mix) cape(c, { len: .7 + t * .055, w1: .42 + t * .03, folds: 6, role: 'cloth2', lining: 'cloth3' });
    if (t >= 4 && !mix) c.at([-.08, .985, .425], [rad(-8), 0, 0], () => EMBLEM.lyre(c, .55 + t * .06));
    if (t >= 5) c.add(tube([[-.27, 1.18, .24], [-.19, 1.11, .36], [-.08, 1.075, .41], [.09, 1.11, .39], [.27, 1.18, .24]], .014, 30, 8), 'gold');
    if (t >= 6) c.fall = 2; if (t >= 6) c.at([0, 1.1, -.42], [rad(-16), 0, 0], () => { const n = t === 7 ? 13 : 9; for (let k = 0; k < (t === 7 ? 2 : 1); k++) for (let i = 0; i < n; i++) { const a = rad(-78 + 156 * i / (n - 1)), L = t === 7 ? 1.05 : .78, l = (1 - k * .3) / Math.hypot(C(a) / Math.min(.74, L), S(a) / L); c.at([0, 0, k * .04], [0, 0, -a], () => { c.add(feather(l, .16, .03, -.1), i % 2 ? 'cloth1' : 'cloth2'); c.add(sph(.05, 12, 8), 'gold', [0, l * .84, -.05], null, [1, 1.25, .5]); c.add(sph(.03, 10, 8), 'gemB', [0, l * .85, -.02], null, [1, 1.2, .5]); }); } });
  },
  none(c, h, t) {
    if (t === 1 || t === 2) { h.add(warp(plate([[-.2, .02], [.2, .02], [.22, -.28], ['q', 0, -.36, -.22, -.28]], .03, .01), p => { p.z -= p.x * p.x * .6; }), 'leather', [0, .6, .385], [rad(-6), 0, 0]); c.add(warp(sheet(.4, .34, .03, 8, 6, k => .72 + .28 * k), p => { p.z += .4 - p.x * p.x * .9 - p.y * p.y * .4; }), 'leather', [0, .86, .0]); c.both(() => c.add(tube([[.13, 1.0, .385], [.2, 1.18, .24], [.2, 1.26, 0], [.16, 1.1, -.3]], .026, 20, 8, .5), 'leatherD')); }
    if (t === 2) c.add(tube([[-.32, 1.2, .1], [-.06, .98, .42], [.2, .76, .42], [.38, .56, .14]], .032, 24, 8, .5), 'leatherD'); if (t === 2) satchel(h);
    if (t >= 3) { c.fall ||= 1; for (let i = 0; i < 13; i++) { const a = i / 13 * TAU; c.add(sph(.115, 10, 8), i % 2 ? 'fur' : 'furD', [S(a) * .35, 1.2, C(a) * .31], [0, a, 0], [1.1, .85, .9]); } satchel(h); }
    if (t >= 4) pauldronPair(c, { s: .17 + t * .016, layers: Math.min(3, t - 2), role: t >= 5 ? 'steel' : 'leather', trim: t >= 5 ? 'gold' : 'leatherD', spike: t >= 6 ? 2 : 0 }); if (t >= 4) cape(c, { len: .62 + t * .06, w1: .4 + t * .03, role: 'fur', lining: 'cloth2', trim: null, folds: 3, notch: .14 });
    if (t >= 5) c.at([0, .98, .42], [rad(-8), 0, 0], () => EMBLEM.leaf(c, .7 + t * .06)); if (t >= 6) h.at(null, null, [-1, 1, 1], () => h.at([.4, .55, .04], [rad(-12), rad(78), 0], () => { for (let i = 0; i < 3; i++) h.add(box(.2, .12, .04, .015), i % 2 ? 'gold' : 'steel', [0, -i * .09, i * .012]); }));
    if (t === 7) c.at([0, 1.1, -.4], null, () => { for (let i = 0; i < 9; i++) { const a = rad(-72 + 18 * i); c.at([0, 0, 0], [rad(-10), 0, -a], () => { c.add(plate([[-.05, .2], [-.065, .55], [0, .95 - Math.abs(i - 4) * .05], [.065, .55], [.05, .2]], .045, .014), i % 2 ? 'leaf' : 'gold'); }); } });
  },
};
const pauldronPair = (b, o) => b.both(() => pauldron(b, o));
const satchel = h => h.at([.42, .5, .12], [0, rad(72), rad(4)], () => { h.add(box(.27, .22, .12, .035, 3), 'leatherD'); h.add(box(.285, .12, .14, .03, 3), 'leather', [0, .065, .004]); h.add(box(.05, .06, .15, .012), 'gold', [0, .01, .01]); });
const robeSplit = (h, t) => h.both(() => h.at([.27, .6, -.02], [0, rad(78), 0], () => { for (let i = 0; i < 4; i++) h.add(warp(sheet(.13, .3 + t * .012, .03, 3, 8), p => { p.z += S((.15 - p.y) * 5) * .03; }), i % 2 ? 'cloth3' : 'cloth2', [(i - 1.5) * .115, -.16, -Math.abs(i - 1.5) * .02], [rad(-10), 0, rad((1.5 - i) * -5)]); }));

/* ---------- BOTAS (lado +X: canela e pé) ---------- */
function boots(sh, ft, cls, t) { // a perna tem .115 de raio e o joelho fica em y = .29: cano e caneleira abraçam a canela, a biqueira cobre o pé inteiro
  const x = .17, metal = ['warrior', 'none', 'cleric'].includes(cls), main = metal ? 'steel' : cls === 'thief' ? t >= 5 ? 'steelD' : 'leatherD' : 'cloth1';
  sh.add(lathe([[.12, .2], [.142, .2], [.15 + t * .002, .29], [.16 + t * .002, .3], [.158 + t * .002, .325], [.12, .33]], 28), t >= 2 ? 'cloth1' : 'leather', [x, 0, 0]);
  if (t >= 2) sh.add(tor(.156 + t * .002, .014, 32, 8), t >= 3 ? 'gold' : 'steelD', [x, .315, 0]);
  if (t >= 3) { const R = .186 + t * .002, w = .15, hi = x => .125 + .075 * Math.exp(-((x / .06) ** 2)), lo = x => .005 + .03 * (x / w) ** 2, X = Array.from({ length: 13 }, (_, i) => (i / 6 - 1) * w);
    sh.add(wrap(warp(sheet(2 * w, 1, .028, 16, 5), p => { p.y = lo(p.x) + (hi(p.x) - lo(p.x)) * (p.y + .5); }), R, R), main, [x, .19, 0]);
    const e = [...X.map(a => [a, hi(a), .01]), ...X.slice().reverse().map(a => [a, lo(a), .01])]; sh.add(wrap(tube([...e, e[0]], .011, 72, 6), R, R), cls === 'thief' && t < 5 ? 'steelD' : 'gold', [x, .19, 0]); }
  if (t >= 4) { ft.add(warp(sph(1, 24, 14), p => { p.x *= .137; p.y = p.y > 0 ? p.y * .155 : p.y * .02; p.z *= .215; }), main, [x, .045, .105]); ft.add(tor(1, .1, 36, 8), 'gold', [x, .045, .105], null, [.138, .14, .216]); }
  if (t >= 5) gemSet(sh, [x, .275, .2 + t * .002], .034, 'gemA');
  if (t >= 5) sh.at([x + .15, .24, -.03], [0, rad(76), rad(-8)], () => wing(sh, { n: t - 2, l: .14 + (t - 4) * .06, w: .08, roles: cls === 'thief' ? ['black', 'cloth2'] : ['white', 'gold'], a0: 16, a1: 88, layers: 2 }));
}

/* ---------- ARMAS (encaixe da mão: cabo na origem, lâmina em +Y, fio em ±X) ---------- */
function blade(b, { l = 1, w = .1, y = .16, taper = .35, role = 'steel', edge = 'metal3', d = .05, wave = 0, tipL = .2 } = {}) {
  const N = wave ? 26 : 8, pr = k => { const R = [], L = []; for (let i = 0; i <= N; i++) { const t = i / N, W = w * k * (1 - taper * t) + (wave ? S(t * wave * TAU) * w * .22 : 0); R.push([W, y + t * (l - tipL)]); L.push([-w * k * (1 - taper * t) + (wave ? S(t * wave * TAU) * w * .22 : 0), y + t * (l - tipL)]); } return [...R, [0, y + l - (1 - k) * .1], ...L.reverse()]; };
  b.add(plate(pr(1), d * .55, d * .24, 1, 4), edge, null, null, null, { crease: 20 }); b.add(plate(pr(.5), d, d * .2, 1, 4), role, null, null, null, { crease: 20 });
}
function grip(b, l = .3, r = .036, role = 'leather', pom = 'gold', gemmed = false) { b.add(cyl(r, r, l, 14), role, [0, -l / 2 + .12, 0]); for (let i = 0; i < 5; i++) b.add(tor(r * 1.05, .009, 14, 6), 'leatherD', [0, .09 - i * l * .2, 0], [.25, 0, 0]); b.add(sph(r * 1.7, 14, 10), pom, [0, -l + .11, 0]); if (gemmed) b.add(gem(r * 1.25, .9), 'gemA', [0, -l + .1, r * 1.1], [PI / 2, 0, 0]); }
function sword(b, t, two, mix) {
  const k = two ? 1.35 : 1, L = [0, .72, .95, 1.05, 1.15, 1.22, 1.3, 1.42][t] * k, W = [0, .075, .085, .095, .105, .115, .12, .135][t] * (two ? 1.3 : 1);
  grip(b, two ? .5 : .3, two ? .042 : .036, t >= 4 ? 'cloth1' : 'leather', t >= 2 ? 'gold' : 'steelD', t >= 4);
  blade(b, { l: L, w: W, role: t < 3 ? 'steel' : mix === 'wizard' ? 'gemA' : mix === 'cleric' ? 'gold' : mix === 'thief' ? 'steelD' : 'steel', taper: t >= 6 ? .12 : .32, d: .055 + (two ? .015 : 0), wave: t === 6 ? 2.5 : 0, tipL: .16 + W });
  const g = .13 + t * .024 + (two ? .08 : 0); b.add(tube([[-g, t >= 3 ? .2 : .13, 0], [-g * .55, .14, 0], [0, .125, 0], [g * .55, .14, 0], [g, t >= 3 ? .2 : .13, 0]], [.02, .032, .04, .032, .02], 24, 10), t >= 3 ? 'gold' : 'steelD'); if (t >= 2) b.both(() => b.add(sph(.036, 12, 8), 'gold', [g, t >= 3 ? .2 : .13, 0]));
  if (mix) { const k2 = two ? 1.25 : 1; INFUSE[mix](b, t, { y: .15, z: .05 + (two ? .012 : 0), s: k2 }); if (mix === 'wizard') for (const s of [1, -1]) for (let i = 0; i < Math.min(5, t); i++) b.add(plate([[0, -.045], [.022, 0], [0, .045], [-.022, 0]], .02, .006), t >= 3 ? 'gold' : 'glow', [0, .34 + i * L * .13, s * (two ? .036 : .03)]); }
  else if (t >= 4) for (const s of [1, -1]) { b.at([0, .15, s * .045], [0, s < 0 ? PI : 0, 0], () => { gemSet(b, [0, 0, .005], .042); }); }
  if (t >= 5 && mix !== 'thief') b.both(() => b.at([.05, .15, 0], [0, 0, rad(-6)], () => wing(b, { n: 4, l: .2 + t * .028, w: .075, roles: ['gold', 'white'], a0: 28, a1: 86, layers: 2 }))); if (t >= 5 && mix !== 'wizard') for (const s of [1, -1]) b.add(box(.018, L * .56, .012, .004, 1), t === 7 ? 'glow' : 'gold', [0, .2 + L * .34, s * (two ? .036 : .029)]);
}
function axe(b, t, two) {
  const old = t <= 1, H = (two ? 1.35 : .85) - (old ? .12 : 0), w = (two ? .42 : .34) + t * .018 - (old ? .05 : 0), dbl = !old && (two || t >= 5); b.add(tube([[0, -.32 - (two ? .1 : 0), 0], [0, .1, 0], [.012, H * .6, 0], [0, H, 0]], .038, 16, 10), 'wood'); for (let i = 0; i < 4; i++) b.add(tor(.043, .014, 14, 6), 'leather', [0, -.08 + i * .06, 0], [.2, 0, 0]); b.add(cyl(.05, .045, .08, 14, .012), t >= 3 ? 'gold' : 'steelD', [0, -.32 - (two ? .1 : 0), 0]);
  const y = H - .16, head = () => { b.add(plate([[.02, .1], ['q', w * .5, .13, w * .82, .3], ['q', w * 1.16, .02, w * .86, -.32], ['q', w * .5, -.12, .02, -.1]], .075, .022, 2, 10), old ? 'steelD' : 'steel', [0, y, 0], null, null, { crease: 24 }); b.add(plate([[w * .74, .27], ['q', w * 1.0, .02, w * .78, -.29], [w * .86, -.32], ['q', w * 1.17, .02, w * .82, .3]], .05, .018, 1, 10), 'metal3', [.012, y, 0], null, null, { crease: 20 }); if (t >= 4) b.add(tube([[.05, .09, 0], [w * .45, .12, 0], [w * .7, .22, 0]], .018, 14, 6), 'gold', [0, y, .035]); };
  if (dbl) b.both(head); else { b.at(null, [0, PI, 0], head); b.add(plate([[.0, .07], [.13, .05], [.17, 0], [.13, -.05], [0, -.07]], .07, .02), 'steelD', [.02, y, 0]); } b.add(cyl(.062, .062, .25, 16, .02), t >= 3 ? 'gold' : old ? 'leatherD' : 'steelD', [0, y, 0]); if (t >= 4) for (const s of [1, -1]) b.at([0, y, s * .06], [0, s < 0 ? PI : 0, 0], () => gemSet(b, [0, 0, 0], .05)); if (t >= 3) b.add(cone(.045, .22, 10), t >= 5 ? 'gold' : 'steel', [0, H + .08, 0]);
  if (t >= 6) b.both(() => b.at([.03, y - .2, 0], [0, 0, rad(-40)], () => wing(b, { n: 4, l: .3, w: .09, roles: ['leaf', 'gold'], a0: 30, a1: 100, layers: 2 })));
}
function wand(b, t) { b.add(tube([[0, -.24, 0], [.012, 0, 0], [-.014, .3, 0], [.0, .56 + t * .03, 0]], [.034, .03, .026, .02], 20, 10), t >= 6 ? 'cloth2' : 'wood'); b.add(cyl(.045, .04, .07, 12, .01), t >= 3 ? 'gold' : 'leather', [0, -.22, 0]); b.add(cyl(.04, .04, .05, 12, .008), t >= 3 ? 'gold' : 'leather', [0, .12, 0]); const y = .62 + t * .03; staffHead(b, y, .55 + t * .035, t, true); }
function staff(b, t) { b.add(tube([[0, -.71, 0], [.016, -.36, 0], [-.012, .1, 0], [.012, .6, 0], [0, 1.02, 0]], [.036, .04, .042, .04, .036], 28, 10), t >= 6 ? 'cloth2' : t >= 4 ? 'woodD' : 'wood'); b.add(cone(.05, .14, 10), t >= 3 ? 'gold' : 'steelD', [0, -.76, 0], [PI, 0, 0]); for (const y of [-.1, .22]) b.add(cyl(.054, .054, .06, 14, .012), t >= 2 ? 'gold' : 'leather', [0, y, 0]); for (let i = 0; i < 5; i++) b.add(tor(.046, .014, 14, 6), 'leather', [0, -.04 + i * .05, 0], [.25, 0, 0]); if (t >= 4) b.add(tube(Array.from({ length: 20 }, (_, i) => [C(i * .8) * .05, .3 + i * .034, S(i * .8) * .05]), .013, 60, 6), 'gold'); staffHead(b, 1.1, .85 + t * .06, t, false); }
function staffHead(b, y, k, t, small) {
  b.at([0, y, 0], null, k, () => {
    if (t === 1) { b.add(tube([[0, -.1, 0], [.09, .02, 0], [.1, .16, 0], [.0, .24, 0], [-.07, .16, 0], [-.02, .08, 0]], [.04, .038, .034, .028, .022, .012], 24, 8), 'wood'); return; }
    const R = .1 + t * .008; b.add(t >= 5 ? gem(R * 1.15, 1.5, 8) : sph(R, 20, 14), 'gemA', [0, .16, 0]);
    const n = t >= 5 ? 4 : 3; for (let i = 0; i < n; i++) b.at(null, [0, i / n * TAU, 0], () => b.add(tube([[0, -.06, 0], [.1 + t * .008, .02, 0], [.14 + t * .012, .16, 0], [.09, .33 + t * .012, 0]], [.036, .034, .028, .006], 18, 8), t >= 3 ? 'gold' : 'woodD')); b.add(cyl(.055, .05, .08, 14, .012), t >= 3 ? 'gold' : 'leather', [0, -.05, 0]);
    if (t >= 4) b.both(() => b.at([.06, -.0, 0], [0, 0, rad(-10)], () => wing(b, { n: 3 + (t > 5 ? 2 : 0), l: .26 + t * .02, w: .09, roles: ['gold', 'cloth3'], a0: 26, a1: 92, layers: t >= 6 ? 2 : 1 })));
    if (t >= 6) { b.at([0, .17, 0], [rad(20), 0, rad(16)], () => { b.add(tor(.29, .016, 40, 8), 'gold'); if (t === 7) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(gem(.038, 1.4), 'gemB', [S(a) * .29, 0, C(a) * .29]); } }); b.at([0, .17, 0], [rad(-30), 0, rad(-20)], () => b.add(tor(.25, .012, 40, 8), 'goldD')); } if (t === 7) { b.add(plate(star(5, .06, .027), .03, .008), 'gold', [0, .52, 0]); b.add(cyl(.012, .02, .24, 8), 'gold', [0, .4, 0]); }
  });
}
function mace(b, t) { const y = .58 + t * .03; b.add(cyl(.036, .036, y + .28, 14), t >= 5 ? 'gold' : 'wood', [0, y / 2 - .14, 0]); for (let i = 0; i < 5; i++) b.add(tor(.041, .013, 14, 6), 'leather', [0, -.1 + i * .055, 0], [.2, 0, 0]); b.add(sph(.055, 14, 10), 'gold', [0, -.28, 0]); const R = .12 + t * .012; b.add(sph(R, 22, 16), t === 3 ? 'steelD' : 'steel', [0, y + .06, 0]); const n = t <= 2 ? 6 : 8; for (let i = 0; i < n; i++) b.at([0, y + .06, 0], [0, (i + .5) / n * TAU, 0], () => t <= 2 ? b.add(cone(.035, .1, 8), 'steelD', [R + .03, 0, 0], [0, 0, -PI / 2]) : b.add(plate([[R * .5, -R * 1.12], ['q', R * 1.42, -R * .85, R * 1.46, R * .12], ['q', R * 1.1, R * .62, R * .38, R * 1.2], [R * .3, R * .8], [R * .3, -R * .9]], .034, .01), t >= 4 ? 'gold' : 'steel')); if (t >= 3) b.add(cone(.05, .14, 10), 'gold', [0, y + .06 + R + .05, 0]); b.add(cyl(.06, .05, .07, 14, .012), 'gold', [0, y - R - .02, 0]); if (t >= 4) gemSet(b, [0, y + .06, R * .98], .05); if (t >= 6) b.at([0, y + .1, -.02], null, () => halo(b, { R: .27, y: 0, z: 0, rays: t === 7 ? 12 : 8, inner: false })); }
function hammer(b, t) { const H = 1.15; b.add(cyl(.042, .042, H + .5, 14), t >= 5 ? 'gold' : 'wood', [0, H / 2 - .28, 0]); for (let i = 0; i < 7; i++) b.add(tor(.048, .015, 14, 6), 'leather', [0, -.16 + i * .06, 0], [.2, 0, 0]); b.add(sph(.065, 14, 10), 'gold', [0, -.54, 0]); const w = .5 + t * .035, h = .27 + t * .016; b.add(box(w * .62, h * .86, h * .86, .03, 3), 'steelD', [0, H, 0]); b.both(() => { b.add(box(w * .26, h * 1.12, h * 1.12, .045, 3), t >= 6 ? 'gold' : 'steel', [w * .42, H, 0]); if (t >= 3) b.add(box(.035, h * 1.2, h * 1.2, .015), 'gold', [w * .28, H, 0]); if (t >= 5) b.add(cyl(h * .4, h * .42, .05, 20, .012), 'gold', [w * .56, H, 0], [0, 0, PI / 2]); }); for (const s of [1, -1]) b.at([0, H, s * h * .46], [0, s < 0 ? PI : 0, 0], () => t >= 3 ? EMBLEM.sun(b, .6 + t * .05) : b.add(cyl(.05, .05, .02, 12), 'gold', null, [PI / 2, 0, 0])); if (t >= 4) b.add(cone(.06, .2, 10), 'gold', [0, H + h * .6, 0]); if (t >= 6) b.both(() => b.at([.08, H + h * .5, 0], [0, 0, rad(-10)], () => wing(b, { n: t - 1, l: .2 + t * .035, w: .1, roles: ['white', 'gold'], a0: 14, a1: 82, layers: 2 }))); }
function dagger(b, t) { grip(b, .24, .032, t >= 4 ? 'cloth2' : 'leather', t >= 3 ? 'gold' : 'steelD', t >= 5); const L = .46 + t * .055, w = .062 + t * .004; b.add(plate([[-w, .13], [w * .9, .13], ['q', w * 1.7, .13 + L * .55, w * .2 + .06, .13 + L], ['q', w * .1, .13 + L * .6, -w, .13 + L * .28]], .035, .013, 1, 12), 'metal3', null, null, null, { crease: 20 }); b.add(plate([[-w * .55, .13], [w * .4, .13], ['q', w * .9, .13 + L * .5, w * .4 + .04, .13 + L * .8], ['q', -w * .1, .13 + L * .5, -w * .55, .13 + L * .25]], .05, .013, 1, 12), t >= 6 ? 'cloth2' : 'steel', null, null, null, { crease: 20 }); b.add(tube([[-.12 - t * .008, .09, 0], [0, .12, 0], [.12 + t * .008, .17, 0]], [.014, .034, .014], 16, 8), t >= 3 ? 'gold' : 'steelD'); if (t >= 4) for (const s of [1, -1]) b.at([0, .125, s * .036], [0, s < 0 ? PI : 0, 0], () => t >= 6 ? EMBLEM.skull(b, .5, 'gold') : gemSet(b, [0, 0, 0], .032)); if (t >= 5) b.at([-.05, .13, 0], [0, 0, rad(24)], () => b.at(null, null, [-1, 1, 1], () => wing(b, { n: 3 + (t > 6), l: .16 + t * .012, w: .06, roles: ['black', 'gold'], a0: 24, a1: 88, layers: 1 }))); }
// alaúde: corpo na origem, braço em +Y
function lute(b, t, two) {
  const k = two ? 1.18 : 1, wd = t >= 6 ? 'cloth2' : t >= 4 ? 'woodD' : 'wood'; b.at(null, null, k, () => {
    const o = []; for (let i = 0; i <= 28; i++) { const u = i / 28 * TAU, r = .27 * (1 - .22 * C(u) - .06 * C(2 * u)); o.push([S(u) * r * 1.0, -C(u) * r * 1.18]); } b.add(warp(plate(o, .2, .07, 4), p => { if (p.z < 0) p.z *= 1.25; }), wd, null, null, null, { crease: 50 }); b.add(plate(o.map(p => [p[0] * .93, p[1] * .93]), .03, .008), 'paper', [0, 0, .095]); b.add(tube([...o.map(p => [p[0] * .95, p[1] * .95, .102])], .013, 60, 6), t >= 3 ? 'gold' : 'woodD');
    b.add(cyl(.075, .075, .012, 24), 'black', [0, .04, .114], [PI / 2, 0, 0]); b.add(tor(.08, .013, 28, 8), 'gold', [0, .04, .114], [PI / 2, 0, 0]); if (t >= 4) b.add(plate(star(8, .065, .035), .02, .005), 'gold', [0, .04, .118]);
    b.add(box(.085, .62, .06, .018, 2), 'woodD', [0, .56, .075]); for (let i = 0; i < 6; i++) b.add(box(.088, .012, .012, .003, 1), 'gold', [0, .36 + i * .08, .108]); b.add(box(.17, .035, .045, .01), 'woodD', [0, -.17, .115]); for (let i = 0; i < 4; i++) b.add(cyl(.0045, .0045, 1.02, 5), 'metal3', [-.027 + i * .018, .34, .125]);
    b.at([0, .87, .07], [rad(-24), 0, 0], () => { b.add(plate([[-.05, 0], [-.075, .2], ['q', 0, .3, .075, .2], [.05, 0]], .05, .014), t >= 3 ? 'gold' : 'woodD', [0, 0, 0]); b.both(() => { for (let i = 0; i < 2; i++) { b.add(cyl(.011, .011, .07, 8), 'steelD', [.085, .07 + i * .08, 0], [0, 0, PI / 2]); b.add(sph(.022, 10, 8), 'white', [.125, .07 + i * .08, 0]); } }); if (t >= 4) b.at([0, .3, 0], null, () => t >= 6 ? wing2(b, t) : gemSet(b, [0, -.12, .03], .035)); });
    if (t >= 3) b.both(() => b.at([.21, -.12, .12], [0, 0, rad(-120)], () => EMBLEM.leaf(b, .6))); if (t >= 6) b.both(() => b.at([.23, .06, .03], [0, 0, rad(-20)], () => wing(b, { n: t - 2, l: .1 + t * .03, w: .085, roles: ['gold', 'feather'], a0: 12, a1: 100, layers: 2 }))); if (t >= 5) gemSet(b, [0, -.24, .115], .036, 'gemB');
  });
}
const wing2 = (b, t) => { b.both(() => wing(b, { n: 4, l: .18 + (t - 5) * .05, w: .07, roles: ['gold', 'white'], a0: 14, a1: 90, layers: 2 })); };

/* ---------- MÃO SECUNDÁRIA (encaixe esquerdo; escudos olham para +Z) ---------- */
// contorno do escudo: u de -1 a 1 na largura, q de 0 (ponta) a 1 (topo); malha fina, para a curva e as metades de cor não rasgarem
function shieldAtUV(t, u, q, k = 1) {
  const big = t > 3, yb = big ? -.655 : -.56, w = big ? .45 : .4, a = Math.abs(u), top = big ? .5 + .09 * (1 - a) ** 2 - .035 * S(PI * a) : .4 + .05 * (1 - a * a), cy = -.06;
  const x = u * w * Math.pow(1 - Math.pow(1 - q, 2.3), .74) * k, y = cy + (yb + q * (top - yb) - cy) * k; return [x, y, -x * x * .5];
}
function shield(b, t, cls, mix) {
  const sc = .82 + t * .03, face = (k, role, z, d, u0 = -1, u1 = 1) => b.add(warp(sheet(1, 1, 1, 18, 26), p => { const v = p.z, q = shieldAtUV(t, u0 + (u1 - u0) * (p.x + .5), Math.max(.004, p.y + .5), k); p.set(q[0], q[1], q[2] + z + v * d); }), role, null, null, null, { crease: 50 });
  if (t === 1 && cls !== 'none') { // broquel de madeira pintado com as cores da classe
    const R = .39; b.add(cyl(R, R, .06, 40, .014), 'wood', null, [PI / 2, 0, 0]); b.add(cyl(R * .9, R * .9, .02, 40, .006), 'cloth1', [0, 0, .03], [PI / 2, 0, 0]); const half = [[0, R * .88], ...Array.from({ length: 13 }, (_, i) => { const a = i / 12 * PI; return [S(a) * R * .88, C(a) * R * .88]; })]; b.add(plate(half, .02, .004), mix ? 'cloth2' : cls === 'warrior' ? 'cloth3' : 'cloth2', [0, 0, .036]); b.add(tor(R, .034, 48, 8), 'steelD', null, [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(sph(.022, 8, 6), 'steel', [S(a) * R, C(a) * R, .034]); } b.at([0, 0, .06], null, () => (cls === 'cleric' ? EMBLEM.sun : EMBLEM.eagle)(b, 1.05)); return; }
  if (cls === 'none') { // broquel de tábuas
    const R = .36 + t * .02; b.at([0, 0, .03], null, () => { b.add(cyl(R, R, .06, 36, .014), 'wood', null, [PI / 2, 0, 0]); for (let i = -2; i <= 2; i++) b.add(box(.012, R * 1.9 * Math.sqrt(1 - (i * .3) ** 2 * .8), .01, .002, 1), 'woodD', [i * R * .36, 0, .032]); b.add(tor(R, .035, 48, 8), t >= 3 ? 'steel' : 'leatherD', null, [PI / 2, 0, 0]); b.add(dome(.12, rad(88), 20, 8), t >= 5 ? 'gold' : 'steel', [0, 0, .03], [PI / 2, 0, 0], [1, .8, 1]); if (t >= 2) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(sph(.025, 8, 6), t >= 4 ? 'gold' : 'steelD', [S(a) * R, C(a) * R, .035]); } if (t >= 4) for (let i = 0; i < 4; i++) b.add(box(.07, R * .62, .025, .008), 'steel', [S(i * PI / 2) * R * .6, C(i * PI / 2) * R * .6, .035], [0, 0, -i * PI / 2]); if (t >= 5) b.at([0, 0, .12], null, () => EMBLEM.leaf(b, .6)); if (t >= 6) b.both(() => b.at([.18, R * .86, 0], [0, 0, rad(-30)], [.55, .55, .55], () => { b.at([-.34, -2.18, 0], null, () => antler(b)); })); if (t === 7) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(plate([[-.05, 0], [0, .13], [.05, 0]], .03, .009), 'gold', [S(a) * (R + .02), C(a) * (R + .02), 0], [0, 0, -a]); } }); return; }
  b.at([0, .04, .04], null, sc, () => { const rim = t >= 4 ? 'gold' : 'steelD', two = mix || cls === 'warrior' && t >= 3 && t !== 7, main = cls === 'cleric' ? 'white' : 'cloth1'; face(.98, rim, 0, .05); two ? (face(.92, main, .03, .03, -1, 0), face(.92, mix ? 'cloth2' : 'cloth3', .03, .03, 0, 1)) : face(.92, main, .03, .03);
    const edge = [...Array.from({ length: 20 }, (_, i) => shieldAtUV(t, 1, .03 + .97 * i / 19)), ...Array.from({ length: 13 }, (_, i) => shieldAtUV(t, 1 - (i + 1) / 7, 1)), ...Array.from({ length: 20 }, (_, i) => shieldAtUV(t, -1, 1 - .97 * i / 19)), shieldAtUV(t, 0, .004), shieldAtUV(t, 1, .03)]; b.add(tube(edge, .03 + t * .001, 130, 8), rim); if (t < 4) b.add(sph(.05, 12, 10), rim, shieldAtUV(t, 0, .01), null, [1, 1.1, .8]);
    b.at([0, mix ? -.05 : .02, .085], null, () => cls === 'cleric' ? EMBLEM.sun(b, 1 + t * .1) : EMBLEM.eagle(b, 1.05 + t * .1)); if (mix) INFUSE[mix](b, Math.min(t, 4), { y: .33 + (t > 3 ? .06 : 0), z: .07, s: 1.15, back: false }); if (t >= 4) for (const [x, y] of [[-.35, .4], [.35, .4], [0, -.485]]) gemSet(b, [x, y * (t > 3 ? 1.08 : 1), .055 - x * x * .5], .04, x ? 'gemB' : 'gemA'); if (t >= 5) b.both(() => b.at([.36, .36, -.03], [0, rad(14), rad(-34)], () => wing(b, { n: t - 1, l: .2 + t * .032, w: .1, roles: ['white', 'gold'], a0: 6, a1: 74, layers: 2 }))); if (t >= 6) gemSet(b, [0, .56, .05], .055); });
}
function orb(b, t) { // mago: grimório nos primeiros graus, orbe encantado nos altos
  if (t <= 2) { b.at([0, .05, .06], [0, 0, 0], .95, () => b.raw(Lib.geo.pspellbook_closed)); return; }
  b.at([0, .13 + t * .012, .1], null, () => { const R = .15 + t * .012; b.add(sph(R, 26, 18), 'gemA', [0, .1, 0]); b.add(lathe([[0, -.1], [.09, -.1], [.1, -.07], [.05, -.03], [.12, .02], [.1, .02], [0, -.02]], 24), 'gold'); for (let i = 0; i < 4; i++) b.at([0, .1, 0], [0, i * PI / 2, 0], () => b.add(tube([[.05, -.17, 0], [R + .03, -.06, 0], [R + .02, .07, 0]], [.02, .02, .005], 14, 8), 'gold')); if (t >= 4) b.at([0, .1, 0], [rad(18), 0, rad(20)], () => b.add(tor(R * 1.45, .014, 44, 8), 'gold')); if (t >= 5) b.at([0, .1, 0], [rad(-40), 0, rad(-24)], () => b.add(tor(R * 1.7, .012, 48, 8), 'goldD')); if (t >= 6) for (let i = 0; i < t - 2; i++) { const a = i / (t - 2) * TAU; b.at([0, .1, 0], [rad(-40), 0, rad(-24)], () => b.add(gem(.035, 1.4), 'gemB', [S(a) * R * 1.7, 0, C(a) * R * 1.7])); } });
}
function tambourine(b, t) { const R = .17 + t * .009; b.add(ring(R, .03, .09, 36), t >= 4 ? 'cloth2' : 'wood', null, [PI / 2, 0, 0]); b.add(cyl(R, R, .012, 36), 'paper', [0, 0, .035], [PI / 2, 0, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; b.add(cyl(.03, .03, .05, 14, .008), 'gold', [S(a) * (R + .02), C(a) * (R + .02), 0], [PI / 2, 0, 0]); } if (t >= 3) b.add(tor(R + .032, .012, 36, 8), 'gold', [0, 0, .045], [PI / 2, 0, 0]); if (t >= 4) b.at([0, 0, .045], null, () => EMBLEM.lyre(b, .55 + t * .05)); if (t >= 5) for (let i = 0; i < 3; i++) b.add(feather(.14 + t * .008, .07, .02, .2), ['feather', 'feather2', 'cloth2'][i], [.03 * (i - 1), -R - .02, 0], [0, 0, PI + (i - 1) * .3]); }

/* ---------- MONTAGEM ---------- */
// afastamento do escudo em relação à mão: cresce com o grau para não entrar na ombreira nem no manto
export const shieldAt = t => [.08 + t * .019, .04, .11 + t * .024];
// cls dá a forma da peça; mix é a segunda classe (Super Munchkin), que entra na cor, no emblema e nas peças extras
const HAND = {
  hand1: {
    warrior: (b, t, two, mix) => sword(b, t, two, mix), none: (b, t, two) => axe(b, t, two),
    wizard(b, t, two, mix) { const long = two || t >= 4, k = two && t >= 4 ? 1.12 : 1; b.at(null, null, k, () => long ? staff(b, t) : wand(b, t)); if (mix) b.at([0, (long ? 1.1 : .62 + t * .03) * k, 0], null, k * (long ? 1 : .72), () => { if (mix === 'cleric' && t >= 3) b.at([0, .14, -.06], null, () => halo(b, { R: .27, y: 0, z: 0, rays: t >= 5 ? 14 : 8, inner: false })); b.at([0, -.16, 0], null, () => INFUSE[mix](b, Math.min(t, 4), { y: 0, z: .06, s: .8 })); }); },
    cleric(b, t, two, mix) { two ? hammer(b, t) : mace(b, t); if (mix) two ? INFUSE[mix](b, t, { y: .86, z: .06, s: 1 }) : INFUSE[mix](b, t, { y: .22, z: .05, s: .85 }); },
    thief(b, t, two, mix) { dagger(b, t); if (mix) INFUSE[mix](b, t, { y: .13, z: .045, s: .8 }); },
    bard(b, t, two, mix) { lute(b, t, two); if (mix) b.at([0, -.12 * (two ? 1.18 : 1), .12 * (two ? 1.18 : 1)], null, two ? 1.18 : 1, () => INFUSE[mix](b, 2, { y: 0, z: .025, s: 1.15, back: false })); },
  },
  hand2: {
    warrior: (b, t, mix) => shield(b, t, 'warrior', mix), none: (b, t) => shield(b, t, 'none'), cleric: (b, t, mix) => shield(b, t, 'cleric', mix),
    wizard(b, t, mix) { orb(b, t); if (mix && t >= 3) b.at([0, .13 + t * .012, .1], null, () => INFUSE[mix](b, Math.min(t, 4), { y: -.06, z: .17 + t * .012, s: .8, back: false })); },
    thief(b, t, mix) { b.at(null, null, [-1, 1, 1], () => { dagger(b, t); if (mix) INFUSE[mix](b, t, { y: .13, z: .045, s: .8 }); }); }, bard: (b, t) => tambourine(b, t),
  },
};
const CLOSED = { 'warrior+wizard': 2, 'cleric+warrior': 2, 'thief+warrior': 1, 'bard+warrior': 2, 'cleric+thief': 1 }; // grau a partir do qual o elmo ou capuz cobre todo o cabelo
export function buildItem(slot, cls, t, race, two = false, mix) {
  if (!t && !(slot === 'armor' && (cls !== 'none' || mix))) return null; const pal = palette(cls, t, race, mix), P = [], add = (bone, b) => { const g = b.geo(); if (g) P.push({ bone, geo: g }); }, B = () => new Build(); let b, hide = {};
  if (slot === 'head') { b = B(); const key = mix && pairKey(cls, mix); mix ? duoHat[key](b, t) : hat[cls](b, t); add('head', b); const closed = mix ? CLOSED[key] <= t : cls === 'warrior' || cls === 'thief' ? t >= 2 : cls === 'none' && t >= 5;
    const wide = !closed && [cls, mix].some(k => k === 'wizard' || k === 'bard' && t >= 3 && [cls, mix].every(q => q !== 'cleric') || k === 'none' && (t === 2 || t === 4)); hide = { hair: closed, flat: !closed, brim: wide, mask: mix ? key.includes('thief') : cls === 'thief' && t >= 3, chin: closed && (cls === 'warrior' || mix === 'warrior') }; Object.assign(pal, hatPal(cls, t, race, pal)); if (mix) Object.assign(pal, hatPal(mix, t, race, pal)); }
  else if (slot === 'armor') { const c = B(), h = B(); t <= 1 ? TRAIT[cls](c, h, t) : armor[cls](c, h, t, mix); if (t === 1 && cls === 'none') armor.none(c, h, t); if (mix) ACCENT[mix](c, h, t, cls); add('chest', c); add('hips', h); hide.fall = c.fall; } // cabelo comprido: 1 cai por cima da capa, 2 para antes da gola ou do leque
  else if (slot === 'boots') { for (const [s, l] of [[1, 'l'], [-1, 'r']]) { const sh = B(), ft = B(); const go = () => { sh.at(null, null, [s, 1, 1], () => ft.at(null, null, [s, 1, 1], () => boots(sh, ft, cls, t))); }; go(); add('lowerleg' + l, sh); add('foot' + l, ft); } }
  else if (slot === 'hand1') { b = B(); HAND.hand1[cls](b, t, two, mix); add(cls === 'bard' ? 'chestLute' : 'handslotr', b); if (cls === 'thief' && two) { const q = B(); q.at(null, null, [-1, 1, 1], () => HAND.hand1.thief(q, t, two, mix)); add('handslotl', q); }
    if (cls === 'bard' && mix) { const q = B(); HAND.hand1[mix](q, mix === 'wizard' ? Math.max(t, 4) : t, false); add('sling' + mix, q); if (mix !== 'thief') { const st = B(); st.add(tube([[.27, 1.25, .06], [.29, 1.22, -.22], [.12, 1.05, -.385], [-.16, .8, -.395], [-.28, .69, -.31], [-.31, .62, -.2], [-.24, .56, -.1]], .042, 30, 8, .45), 'leatherD'); st.add(box(.13, .09, .05, .015), t >= 3 ? 'gold' : 'steelD', [-.21, .755, -.4], [0, rad(-12), rad(42)]); add('chest', st); } } } // o Bardo toca com as duas mãos; a arma da outra classe vai nas costas ou no cinto
  else if (slot === 'hand2') { b = B(); HAND.hand2[cls](b, t, mix); const sh = ['warrior', 'none', 'cleric'].includes(cls), bone = cls === 'bard' ? 'hipBell' : mix === 'bard' ? 'sling2' + cls : sh ? 'shield' : 'handslotl';
    if (bone === 'shield') { const [x, y, z] = shieldAt(t); b.add(cyl(.028, .028, .26, 12), 'leather', [-x, -y, -z]); for (const s of [1, -1]) b.add(tube([[-x, -y + s * .12, -z], [-x * .7, -y + s * .15, -z * .4], [-x * .55, -y + s * .15, .02]], .022, 12, 8), 'leatherD'); } // punho: liga a mão ao escudo
    add(bone, b); }
  return { pal, parts: P, hide, cls, t };
}
function hatPal(cls, t, race, p) {
  const M = metal(t, race, cls), g = p.gold;
  if (cls === 'warrior') return { K03: M, K07: t >= 4 ? g : p.steelD };
  if (cls === 'wizard') return { M11: p.cloth1, M05: t >= 4 ? p.cloth2 : p.leather, M03: g };
  if (cls === 'thief') return { R11: p.cloth1 };
  if (cls === 'none') return { B07: p.furD, B02: { c: '#1c1a1c', r: .5 }, B12: p.bone };
  return {};
}
// cores do corpo base por classe e grau da armadura (0 = roupa simples)
export function bodyPal(cls, t, race, mix) {
  if (mix && !t) t = 1; const p = palette(cls, t || 1, race, mix), M = mix ? p.steel : metal(t || 1, race, cls), g = p.gold, D = { c: '#3d3836', r: .8 };
  if (cls === 'warrior') return t === 0 ? { K03: '#b59a72', K04: '#8a6f50', K06: LEATHER, K07: '#5a4636', K10: '#9c3230', K11: '#efe6d0', K12: { c: '#8d8f92', m: .7 }, K17: '#6e5640' } : { K03: M, K04: t >= 6 ? p.cloth2 : { c: '#59636d', m: .75, r: .45 }, K06: t >= 5 ? g : LEATHER, K07: t >= 5 ? p.cloth2 : { c: '#4a4f58', m: .6, r: .5 }, K10: p.cloth1, K11: p.white, K12: t >= 3 ? g : { c: '#b9c3cc', m: .85 }, K17: { c: '#454c55', m: .6, r: .5 } };
  if (cls === 'wizard') return { M10: t ? p.cloth1 : '#8b7a94', M03: t >= 3 ? g : t ? { c: '#b9c3cc', m: .8 } : '#c9b893', M04: t >= 4 ? p.cloth2 : '#4c4350', M05: t >= 4 ? p.leatherD : '#b0683a', M17: t >= 5 ? p.cloth2 : '#6b4a35', M23: t >= 4 ? p.cloth2 : LEATHER, M22: t ? p.cloth3 : '#7b8a5a', M20: '#efe6d0' };
  if (cls === 'cleric') return { M10: t ? p.cloth1 : '#e3d8bd', M03: t >= 2 ? g : '#a89a78', M04: t >= 4 ? p.cloth2 : '#8a7a5a', M05: t >= 3 ? p.cloth3 : LEATHER, M17: t >= 4 ? p.cloth2 : '#7a5a3c', M23: t >= 3 ? '#e6d6b0' : LEATHER, M22: t >= 2 ? p.cloth2 : '#7a5a3c', M20: '#fff7e2' };
  if (cls === 'thief') return { R10: t ? p.cloth1 : '#4f4844', R11: t ? p.cloth3 : '#7a3a34', R05: t >= 3 ? p.leatherD : '#7a4c34', R06: t >= 4 ? D : LEATHERD, R03: t >= 3 ? g : { c: '#9aa3ab', m: .8 }, R25: t >= 3 ? D : '#6b4632', R23: t >= 3 ? p.black : '#5a3c2c', R17: t >= 2 ? p.cloth2 : '#4a4240' };
  if (cls === 'bard') return { R10: t ? p.cloth1 : '#5c8f84', R11: t ? p.cloth2 : '#c79a5a', R05: t >= 3 ? p.cloth3 : '#b07a44', R06: t >= 4 ? p.cloth2 : LEATHER, R03: t >= 2 ? g : { c: '#c9a05a', m: .7 }, R25: t >= 2 ? p.white : '#e6d6b4', R23: t >= 3 ? p.cloth2 : '#8a5a38', R17: t >= 3 ? p.cloth3 : '#d8c49a' };
  return t < 5 ? { R10: t >= 3 ? p.cloth1 : '#e0cfa6', R11: t >= 3 ? p.cloth3 : '#a8442e', R05: LEATHER, R06: LEATHERD, R03: { c: '#a9a196', m: .6, r: .5 }, R25: t >= 2 ? LEATHER : '#e6b18a', R23: LEATHERD, R17: '#6d5a48' }
    : { B10: p.cloth1, B11: p.cloth1, B12: p.white, B06: p.leather, B07: t === 7 ? { c: '#ded5c6', r: .95 } : p.furD, B03: t >= 6 ? g : M, B17: p.furD, B27: t >= 6 ? { c: '#5a3522' } : '#4a4038', B23: p.leatherD };
}
export const bodySet = (cls, t) => cls === 'warrior' ? 'K' : cls === 'wizard' || cls === 'cleric' ? 'M' : cls === 'none' && t >= 5 ? 'B' : 'R';
