// Famílias de monstro inspiradas nas cartas (Base, Exp. 2, 3 e 4): o mesmo esqueleto e a mesma pele contínua dos outros monstros.
// Cada carta escolhe uma família e uma variante (cor, roupa, adereços); a forma da pele só muda quando a variante pede (shape).
import * as THREE from 'three'; import { Skin } from './sdf.js'; import { dot, dirOf, round, toonEye, mouth, batWing } from './beast.js';
import { box, sph, cyl, cone, tor, lathe, plate, tube, warp, dome, TAU, PI, rad } from './geo.js'; import { crown, EMBLEM } from './parts.js';
import { hand, foot, claws, horn, HEAD, TAIL, JAW, arm, leg } from './monster.js';
const S = Math.sin, C = Math.cos;
// órbita escura com brasa dentro: o brilho fica do mesmo lado nos dois olhos, mesmo no lado espelhado
const socket = (b, k, c, az, el, r, glow = 'glow') => { const p = k.ray([c, dirOf(az, el)], -.006), n = dirOf(az, el); dot(k, b, 'black', c, n, Math.atan(r / .36), { lift: .004, n: 4, m: 24 }); b.at(p, [rad(-el), rad(az), 0], () => { b.add(sph(r * .5, 14, 10), glow, [0, 0, 0], null, [1, 1, .55]); b.add(sph(r * .14, 10, 8), 'white', [(b.st.at(-1).determinant() < 0 ? -1 : 1) * r * .14, r * .16, r * .22], null, [1, 1, .5]); }); };

const undead = {
  k: 1, h: 2.05, x: .95, raise: 1.7, gape: .12,
  pal: { hide: { c: ['#fbf1d6', '#e8d6aa', '#a8946a'], r: .55 }, hide2: { c: '#fff7e2', r: .5 }, mane: { c: '#3a2c2a', r: .8 }, cloth1: { c: '#6a1e2a', r: .9 }, cloth2: { c: '#3a2a3e', r: .9 }, cloth3: { c: '#d8c9a0', r: .95 }, glow: { c: '#9dffb0', r: .3, e: '#3cff6a' }, paper: { c: ['#efe2c0', '#d7c49a', '#a89068'], r: .95 } },
  piv: { head: [0, 1.48, .02], armL: [.3, 1.3, -.02], armR: [-.3, 1.3, -.02], legL: [.13, .76, 0], legR: [-.13, .76, 0], jaw: [0, 1.46, .1] },
  vars: {
    bones: { k: 1 }, hand: { pal: { hide: { c: ['#e6e8c0', '#b8c48a', '#6f7a48'], r: .6 }, glow: { c: '#ffe07a', r: .3, e: '#ffb020' } } },
    mummy: { dress: 'mummy', pal: { glow: { c: '#ffd36a', r: .3, e: '#ff9a10' }, cloth1: { c: '#1f4a9a', r: .5 } } },
    wight: { dress: 'cloak', k: 1.08, pal: { hide: { c: ['#eef6ff', '#bcd2ea', '#7a90b0'], r: .45 }, cloth2: { c: '#2a3448', r: .9 }, glow: { c: '#bfe8ff', r: .3, e: '#4ab8ff' } } },
    ghoul: { dress: 'rags', pal: { hide: { c: ['#c8d8a0', '#8fa868', '#4f6438'], r: .7 }, cloth3: { c: '#6a6450', r: .95 }, glow: { c: '#ffef6a', r: .3, e: '#ffd000' } } },
    vampire: { dress: 'cape', pal: { hide: { c: ['#f2eaf6', '#cfc0dc', '#8a7aa0'], r: .45 }, cloth2: { c: '#16101e', r: .6 }, cloth1: { c: '#a8142c', r: .5 }, glow: { c: '#ff6a7a', r: .3, e: '#ff1030' } } },
    lich: { dress: 'lich', k: 1.1, pal: { hide: { c: ['#efe6ff', '#c4b4e4', '#7a6aa0'], r: .5 }, cloth2: { c: '#3a1a5e', r: .7 }, cloth1: { c: '#8a2ad0', r: .6 }, glow: { c: '#e4a8ff', r: .3, e: '#b040ff' } } },
    stick: { k: .9, pal: { hide: { c: ['#4a4a52', '#2a2a30', '#141418'], r: .6 }, hide2: { c: '#5a5a62', r: .6 }, glow: { c: '#ffffff', r: .3, e: '#9a9aa0' } } },
    plush: { k: .8, dress: 'plush', pal: { hide: { c: ['#ffe6f0', '#f6bcd4', '#c88aa8'], r: .95 }, hide2: { c: '#fff2f8', r: .95 }, glow: { c: '#8af0ff', r: .3, e: '#20c8ff' } } },
  },
  skin() {
    const k = new Skin(.1);
    k.ball([0, 1.68, .02], [.38, .35, .36], HEAD, .08).ball([0, 1.5, .12], [.27, .12, .23], HEAD, .08).limb([[-.2, 1.74, .3], [0, 1.77, .34], [.2, 1.74, .3]], [.06, .065, .06], HEAD, .05) // crânio, maçãs e testa
      .limb([[0, .8, -.06], [0, 1.04, -.1], [0, 1.32, -.06], [0, 1.44, -.02]], [.055, .05, .055, .05], 0, .05) // coluna
      .ball([0, 1.15, .01], [.27, .24, .2], 0, .07).ball([0, .8, 0], [.22, .1, .14], 0, .07); // costelas e bacia
    k.loose(() => k.pair(s => {
      k.ball([s * .29, 1.32, -.02], [.085, .08, .08], arm(s), .04).limb([[s * .3, 1.28, -.02], [s * .38, 1.02, .02]], [.034, .03], arm(s), .02).ball([s * .385, 1.0, .03], .05, arm(s), .02).limb([[s * .39, .98, .04], [s * .42, .76, .16]], [.03, .028], arm(s), .02);
      hand(k, [s * .42, .73, .2], .055, arm(s), [0, -.4, .9], s, 3, 1.8);
      k.limb([[s * .13, .76, 0], [s * .15, .46, .03]], [.045, .038], leg(s), .02).ball([s * .15, .44, .04], .058, leg(s), .02).limb([[s * .15, .42, .03], [s * .15, .12, -.01]], [.036, .032], leg(s), .02);
      k.ball([s * .16, .08, .02], .05, leg(s), .02).ball([s * .16, .06, .09], [.07, .045, .12], leg(s), .03);
    }));
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const c = [0, 1.66, .03], core = k.core, d = W.dress;
    // costelas: sulcos escuros na frente e nas costas, e o esterno por cima
    for (const [y, w] of [[1.29, 30], [1.2, 40], [1.11, 44], [1.02, 40]]) for (const z of [1, -1]) core.patch(b, 'black', (u, v) => { const a = rad((v * 2 - 1) * w * (z < 0 ? .45 : 1)) + (z < 0 ? PI : 0), bend = .03 * (v * 2 - 1) ** 2; return [[0, y + bend * (z > 0 ? 1 : -1) + (u - .5) * .05, 0], [S(a), 0, C(a)]]; }, { n: 1, m: 16, lift: .004, crease: 70 });
    core.patch(b, 'hide2', (u, v) => [[0, 1.0 + v * .3, 0], [(u - .5) * .16, 0, 1]], { n: 2, m: 8, lift: .014, crease: 60 });
    const B = m.part('body', [0, .8, 0], b => {
      if (d !== 'plush') { b.add(warp(lathe([[.2, .9], [.26, .84], [.29, .7], [.31, .52], [.27, .52], [.25, .7], [.22, .84], [.17, .9]], 44), q => { const a = Math.atan2(q.x, q.z), lo = q.y < .6; q.y += lo ? .07 * Math.abs(((a / TAU * 9 + 9) % 1) * 2 - 1) - .035 : 0; q.z *= .82; if (lo) { q.x *= 1 + .05 * S(a * 7); } }), d === 'mummy' ? 'paper' : d === 'rags' ? 'cloth3' : 'cloth1'); b.add(warp(tor(.215, .03, 40, 8), q => { q.z *= .8; }), 'leatherD', [0, .87, 0]); }
      if (d === 'mummy' || d === 'lich' || d === 'cape') b.add(warp(tor(.27, .07, 30, 10), q => { q.z *= .8; }), d === 'mummy' ? 'gold' : 'cloth2', [0, 1.4, .02]);
      if (d === 'mummy') for (let i = 0; i < 9; i++) { const a = rad(-60 + i * 15); b.add(box(.06, .16, .03, .012), i % 2 ? 'cloth1' : 'gold', [S(a) * .3, 1.33, C(a) * .25 + .02], [rad(-20), a, 0]); }
    });
    // tanga rasgada (ou faixas de múmia, ou trapos)
    if (d === 'mummy' || d === 'rags') for (const [y, t] of [[1.27, 10], [1.15, -9], [1.04, 8]]) core.patch(b, d === 'mummy' ? 'paper' : 'cloth3', (u, v) => { const a = v * TAU; return [[0, y + S(a) * rad(t) * .3 + (u - .5) * .07, 0], [S(a), 0, C(a)]]; }, { n: 2, m: 40, wrap: true, lift: .012, crease: 50 });
    m.part('head', m.piv.head, b => {
      b.both(() => socket(b, k, c, 23, 5, .12));
      k.patch(b, 'black', (u, v) => { const x = (v * 2 - 1) * (1 - u) * 5; return [c, dirOf(x, -4 - u * 9)]; }, { n: 4, m: 8, lift: .004, crease: 70 }); // nariz em triângulo
      for (let i = 0; i < 7; i++) { const a = (i - 3) * 9, p = k.ray([[0, 1.46, .1], dirOf(a, -6)], -.01); b.at(p, [0, rad(a), 0], () => b.add(box(.045, .06, .03, .01), 'hide2')); } // dentes de cima
      if (d === 'mummy') { // faixas no rosto, nemes listrado caindo nos ombros e a cobra na testa
        for (const [e, t] of [[44, 8], [30, -7], [-18, 6]]) k.core.patch(b, 'paper', (u, v) => { const a = (v * 2 - 1) * 180; return [c, dirOf(a, e + t * S(rad(a)) + (u - .5) * 9)]; }, { n: 2, m: 48, wrap: true, lift: .012, crease: 50 });
        k.core.patch(b, 'gold', (u, v) => { const a = (v * 2 - 1) * 180; return [c, dirOf(a, 50 + (u - .5) * 12)]; }, { n: 2, m: 48, wrap: true, lift: .03, crease: 60, rim: 'cloth1', rimR: .016 });
        for (const s of [1, -1]) b.at([s * .34, 1.42, .06], [rad(-6), 0, rad(s * 8)], () => { for (let i = 0; i < 5; i++) b.add(box(.15, .09, .07, .02), i % 2 ? 'cloth1' : 'gold', [0, .14 - i * .085, 0]); });
        const p = k.ray([c, dirOf(0, 50)], .045); b.add(tube([[p[0], p[1] - .02, p[2]], [p[0], p[1] + .07, p[2] + .05], [p[0], p[1] + .11, p[2] + .02]], [.03, .028, .02], 12, 8), 'gold');
      }
      if (d === 'cloak') { k.core.patch(b, 'cloth2', round([0, 1.62, 0], [0, .25, -1], q => rad(78 + 22 * C(q) ** 2)), { n: 9, m: 40, wrap: true, lift: u => .05 + .02 * u, crease: 40 }); }
      if (d === 'lich') crown(b, { R: .27, y: 1.9, h: .17, n: 7, tilt: rad(-8) });
      if (d === 'plush') for (const s of [1, -1]) b.add(tube([[s * .28, 1.88, 0], [s * .33, 1.72, .18], [s * .3, 1.56, .3]], .011, 16, 6), 'black'); // costuras
    }, B);
    m.part('jaw', m.piv.jaw, b => { const q = [0, 1.38, .14]; b.add(warp(sph(.2, 22, 12), p => { p.y *= .45; p.z *= 1.05; }), 'hide', q); for (let i = 0; i < 6; i++) { const a = (i - 2.5) * 10; b.add(box(.04, .05, .03, .01), 'hide2', [S(rad(a)) * .2, q[1] + .055, q[2] + C(rad(a)) * .19], [0, rad(a), 0]); } }, m.J.head);
    // capa ou manto
    if (d === 'cape' || d === 'cloak' || d === 'lich') core.drape(b, 'cloth2', d === 'cape' ? 'cloth1' : d === 'lich' ? 'gold' : null, { z0: -.22, z1: .05, cy: 1.2, yb: () => d === 'cape' ? .2 : .1, lift: .05, flare: .3 });
    m.part('armR', m.piv.armR, b => b.at([-.42, .72, .23], [rad(24), 0, rad(8)], () => { // espada enferrujada, cajado do lich ou nada
      if (d === 'lich') { b.add(cyl(.03, .03, 1.7, 12), 'woodD', [0, .25, 0]); b.add(sph(.09, 16, 12), 'gemA', [0, 1.15, 0]); for (let i = 0; i < 4; i++) b.add(cone(.025, .2, 8), 'gold', [S(i * PI / 2) * .08, 1.08, C(i * PI / 2) * .08], [C(i * PI / 2) * .4, 0, -S(i * PI / 2) * .4]); return; }
      if (d === 'plush' || d === 'mummy') return; b.add(cyl(.03, .03, .2, 10), 'leatherD', [0, -.02, 0]); b.add(box(.2, .04, .05, .015), 'steelD', [0, .1, 0]);
      b.add(warp(plate([[-.05, .12], [.05, .12], [.06, .7], [0, .82], [-.06, .7]], .03, .012), q => { q.x += q.y > .4 ? S(q.y * 30) * .006 : 0; }), 'steelD'); for (const y of [.3, .55]) b.add(plate([[0, 0], [.03, -.02], [.035, .03]], .03, .01), 'leather', [.05, y, 0]);
    }), B);
    claws(m, k, 'hide2', .6);
  },
};


// bichos de quatro patas: rato, cão, porco, urso, coelho, bode, burro, esquilo, gambá, pantera, ornitorrinco, sapo, macaco…
// shape: snout = [comprimento, raio], ear, tail, k = tamanho do corpo; as patas da frente usam os ossos dos braços (o golpe é uma patada)
const SHAPES = {
  rat: { snout: [.34, .12], ear: 'round', tail: 'thin', nose: .055, wide: .82, big: .88 }, dog: { snout: [.24, .16], ear: 'flop', tail: 'stub', nose: .07, wide: 1.12 },
  pig: { snout: [.14, .16], ear: 'tri', tail: 'curl', nose: 'disc', wide: 1.2 }, bear: { snout: [.16, .15], ear: 'round', tail: 'stub', nose: .07, wide: 1.25, big: 1.15 },
  bunny: { snout: [.08, .13], ear: 'long', tail: 'puff', nose: .04, wide: .9, big: .9 }, goat: { snout: [.26, .12], ear: 'flop', tail: 'stub', nose: .05, horn: 1, beard: 1 },
  donkey: { snout: [.36, .15], ear: 'long', tail: 'tuft', nose: .05, mane: 1 }, squirrel: { snout: [.12, .12], ear: 'pointy', tail: 'bushy', nose: .045 },
  cat: { snout: [.1, .14], ear: 'pointy', tail: 'long', nose: .04, wide: .9 }, platy: { snout: [.02, .12], ear: 'none', tail: 'flat', nose: 'bill' },
  frog: { snout: [.02, .2], ear: 'none', tail: 'none', nose: 0, frog: 1 }, monkey: { snout: [.08, .15], ear: 'round', tail: 'long', nose: .04 },
};
const ear = (b, t, s, role, inner) => { // orelhas, presas à cabeça (osso da cabeça)
  if (t === 'none') return; const at = (p, r, f) => b.at(p, r, f);
  if (t === 'round') at([s * .27, 1.5, .48], [rad(-10), 0, rad(s * -25)], () => { b.add(warp(sph(.15, 20, 14), q => { q.z *= .35; }), role); b.add(warp(sph(.1, 16, 10), q => { q.z *= .3; }), inner, [0, -.01, .04]); });
  if (t === 'pointy' || t === 'tri') at([s * .22, 1.52, .5], [rad(t === 'tri' ? 30 : -8), 0, rad(s * -18)], () => { b.add(warp(cone(.13, .3, 14), q => { q.z *= .45; }), role, [0, .1, 0]); b.add(warp(cone(.08, .2, 12), q => { q.z *= .3; }), inner, [0, .08, .035]); });
  if (t === 'long') at([s * .14, 1.55, .46], [rad(-14), 0, rad(s * -12)], () => { b.add(warp(sph(.11, 18, 14), q => { q.y = q.y * 3.3 + .3; q.z *= .45; }), role); b.add(warp(sph(.065, 14, 10), q => { q.y = q.y * 3.6 + .3; q.z *= .3; }), inner, [0, .02, .035]); });
  if (t === 'flop') at([s * .3, 1.42, .5], [rad(10), 0, rad(s * 55)], () => b.add(warp(sph(.13, 18, 12), q => { q.y = q.y * 1.9 + .12; q.z *= .35; q.x -= s * q.y * q.y * .4; }), role, [0, .05, 0]));
};
const critter = {
  k: 1, h: 1.75, x: 1.05, raise: .95, gape: .1,
  pal: { hide: { c: ['#b8b0a8', '#8a8078', '#4e4640'], r: .8 }, hide2: { c: '#efe2d4', r: .8 }, mane: { c: '#3a2e2a', r: .85 }, mane2: { c: '#ffb0b8', r: .7 }, nose: { c: '#2a1c1e', r: .35 }, fur: { c: '#5a4a44', r: .95 } },
  piv: { head: [0, 1.18, .5], tail: [0, .9, -.62], armL: [.26, .92, .36], armR: [-.26, .92, .36], legL: [.27, .82, -.36], legR: [-.27, .82, -.36], jaw: [0, 1.1, .7] },
  vars: {
    rat: { shape: 'rat', pal: { hide: { c: ['#c86a5a', '#8a3a34', '#4a1a1e'], r: .75 }, hide2: { c: '#f0c0a8', r: .75 } }, dress: 'horns' },
    pack: { shape: 'rat', pal: { hide: { c: ['#b89a7a', '#7a604a', '#3e2e22'], r: .8 } }, dress: 'pack' },
    plague: { shape: 'rat', k: .9, pal: { hide: { c: ['#a8b878', '#6a7a44', '#3a4424'], r: .8 }, hide2: { c: '#d8dcb0', r: .8 }, mane2: { c: '#c8d870', r: .6 } }, dress: 'spots' },
    dog: { shape: 'dog', pal: { hide: { c: ['#e8c8a0', '#b88a5a', '#6a4a2a'], r: .7 }, hide2: { c: '#fff0dc', r: .7 } }, dress: 'collar' },
    pig: { shape: 'pig', pal: { hide: { c: ['#ffc8c8', '#f0909a', '#a8505e'], r: .55 }, hide2: { c: '#ffe0e0', r: .55 }, nose: { c: '#e87888', r: .4 } }, dress: 'tie' },
    bear: { shape: 'bear', k: 1.2, pal: { hide: { c: ['#a87a4e', '#6a4428', '#3a2414'], r: .9 }, hide2: { c: '#d8b88a', r: .85 } }, dress: 'claws' },
    teddy: { shape: 'bear', k: .95, pal: { hide: { c: ['#f0cc8a', '#c8944e', '#7a5424'], r: .95 }, hide2: { c: '#fff0d0', r: .9 }, cloth1: { c: '#d8304a', r: .6 } }, dress: 'teddy' },
    bunny: { shape: 'bunny', k: .85, pal: { hide: { c: ['#ffffff', '#e4e0e8', '#a8a0b0'], r: .9 }, hide2: { c: '#ffffff', r: .9 }, nose: { c: '#ff8ca0', r: .4 } }, dress: 'fangs' },
    goat: { shape: 'goat', pal: { hide: { c: ['#c8c0a8', '#8a8068', '#4a4434'], r: .95 }, hide2: { c: '#e8e0c8', r: .9 } }, dress: 'mud' },
    donkey: { shape: 'donkey', pal: { hide: { c: ['#a8a4b0', '#74707c', '#3e3a44'], r: .85 }, hide2: { c: '#e8e4ec', r: .85 } } },
    pinata: { shape: 'donkey', k: .9, pal: { hide: { c: ['#ffd84a', '#f0a020', '#a85a10'], r: .8 }, hide2: { c: '#ff5aa8', r: .8 }, mane: { c: '#3ab0ff', r: .8 }, cloth1: { c: '#5ad848', r: .8 } }, dress: 'pinata' },
    zhorse: { shape: 'donkey', k: 1.15, pal: { hide: { c: ['#d8dcc0', '#9aa08a', '#545a4a'], r: .7 }, hide2: { c: '#f0ecd8', r: .6 }, mane: { c: '#4a5a4a', r: .9 }, glow: { c: '#9dffb0', r: .3, e: '#3cff6a' } }, dress: 'ribs' },
    squirrel: { shape: 'squirrel', k: .85, pal: { hide: { c: ['#e08a4a', '#a8541e', '#5a2a0e'], r: .85 }, hide2: { c: '#ffe0c0', r: .85 } }, dress: 'crazy' },
    skunk: { shape: 'squirrel', pal: { hide: { c: ['#4a4458', '#2a2632', '#121016'], r: .85 }, hide2: { c: '#ffffff', r: .85 } }, dress: 'stripe' },
    panther: { shape: 'cat', k: 1.15, pal: { hide: { c: ['#6a5a9a', '#3e2e6a', '#1a1238'], r: .6 }, hide2: { c: '#8a7ab8', r: .6 }, gemB: { c: ['#d0ffd8', '#5affa0', '#10a850'], r: .2, e: '#0a5a2a' } }, dress: 'tentacles' },
    platy: { shape: 'platy', pal: { hide: { c: ['#a88a6a', '#6a5038', '#3a2a1a'], r: .8 }, hide2: { c: '#c8a888', r: .8 }, nose: { c: '#3a3a40', r: .5 } }, dress: 'spines' },
    puka: { shape: 'cat', k: .85, pal: { hide: { c: ['#fff07a', '#f0c828', '#a07a10'], r: .7 }, hide2: { c: '#fff8c0', r: .7 }, mane2: { c: '#7ac850', r: .6 } }, dress: 'puka' },
    frog: { shape: 'frog', k: .9, pal: { hide: { c: ['#a8f07a', '#58b844', '#2a6a28'], r: .45 }, hide2: { c: '#f0ffd0', r: .45 }, mane2: { c: '#f0e8ff', r: .3 } }, dress: 'wings' },
    monkey: { shape: 'monkey', pal: { hide: { c: ['#a8784e', '#6a4428', '#3a2414'], r: .9 }, hide2: { c: '#f0caa0', r: .7 } }, dress: 'barrel' },
    gnoll: { shape: 'dog', k: 1.1, pal: { hide: { c: ['#d8b870', '#a8843e', '#5a4420'], r: .9 }, hide2: { c: '#f0e0b0', r: .9 }, leaf: { c: ['#a8e86a', '#5ab83a', '#2a6a1e'], r: .8 } }, dress: 'grass' },
  },
  skin(W) {
    const P = SHAPES[W.shape || 'dog'], k = new Skin(.12), w = P.wide || 1, g = P.big || 1, [sl, sr] = P.snout;
    k.ball([0, .82, -.12], [.4 * w, .4 * g, .56], 0, .12).ball([0, .9, .26], [.37 * w, .41 * g, .35], 0, .12) // ancas e peito
      .ball([0, 1.3, .52], [.33, .3, .3], HEAD, .1).ball([0, 1.2, .62], [.27, .2, .25], HEAD, .1); // cabeça e bochechas
    if (sl > .03) k.limb([[0, 1.2, .7], [0, 1.16, .78 + sl]], [sr, sr * .9], HEAD, .08); else if (P.frog) k.ball([0, 1.2, .62], [.4, .22, .32], HEAD, .12);
    k.loose(() => k.pair(s => {
      k.limb([[s * .26 * w, .88, .34], [s * .27 * w, .5, .42], [s * .27 * w, .14, .44]], [.13 * g, .1 * g, .09 * g], arm(s), .08); foot(k, [s * .27 * w, .08, .5], [.11 * g, .075, .13 * g], arm(s));
      k.limb([[s * .27 * w, .78, -.36], [s * .31 * w, .48, -.4], [s * .28 * w, .14, -.36]], [.18 * g, .12 * g, .095 * g], leg(s), .08); foot(k, [s * .28 * w, .08, -.3], [.12 * g, .075, .14 * g], leg(s));
    }));
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const P = SHAPES[W.shape || 'dog'], d = W.dress, core = k.core, c = [0, 1.27, .55], [sl, sr] = P.snout, tip = [0, 1.16, .78 + sl];
    core.patch(b, 'hide2', (u, v) => [[0, .78, .05], [(v * 2 - 1) * .5, -1, .25 + u * .5]], { n: 6, m: 10, lift: .008, crease: 60 }); // barriga clara
    const B = m.part('body', [0, .8, 0], b => {
      if (d === 'collar') { b.add(warp(tor(.3, .045, 32, 10), q => { q.z *= 1.05; }), 'leatherD', [0, 1.1, .42], [rad(-58), 0, 0]); for (let i = 0; i < 8; i++) { const a = rad(-80 + i * 23); b.add(cone(.03, .09, 8), 'steel', [S(a) * .33, 1.1 + C(a) * .1, .42 + C(a) * .17], [rad(-58) + PI / 2 * C(a), 0, -S(a) * PI / 2]); } }
      if (d === 'tie') { b.add(warp(tor(.29, .03, 28, 8), q => { q.z *= 1.05; }), 'white', [0, 1.1, .44], [rad(-58), 0, 0]); b.add(plate([[-.05, 0], [.05, 0], [.08, -.32], [0, -.38], [-.08, -.32]], .03, .012), 'cloth1', [0, 1.02, .64], [rad(30), 0, 0]); }
      if (d === 'teddy') { b.at([0, 1.08, .55], [rad(-40), 0, 0], () => { for (const s of [1, -1]) b.add(warp(sph(.11, 16, 12), q => { q.x *= 1.6; q.z *= .5; }), 'cloth1', [s * .13, 0, 0], [0, 0, rad(s * 14)]); b.add(sph(.06, 12, 8), 'cloth1'); }); }
      if (d === 'pack') b.at([0, 1.28, -.1], [rad(8), 0, 0], () => { b.add(box(.46, .34, .36, .08), 'leather'); b.add(box(.36, .14, .05, .03), 'leatherD', [0, -.04, .2]); b.add(sph(.08, 12, 10), 'gold', [.12, .26, .05]); b.add(cyl(.06, .06, .5, 12), 'cloth3', [0, .24, -.06], [0, 0, PI / 2]); });
      if (d === 'barrel') b.at([0, 1.26, -.18], [PI / 2, 0, 0], () => { b.add(lathe([[0, -.22], [.18, -.22], [.22, 0], [.18, .22], [0, .22]], 22), 'wood'); for (const y of [-.15, .15]) b.add(tor(.205, .018, 26, 6), 'steelD', [0, y, 0]); });
      if (d === 'pinata') for (let i = 0; i < 5; i++) b.add(warp(tor(.36 - Math.abs(i - 2) * .03, .05, 28, 6), q => { q.x *= 1.1; q.y += S(Math.atan2(q.z, q.x) * 18) * .015; }), ['hide2', 'mane', 'cloth1', 'hide2', 'mane'][i], [0, .85, -.4 + i * .2], [PI / 2, 0, 0]);
      if (d === 'tentacles') for (const s of [1, -1]) b.add(tube([[s * .2, 1.18, .1], [s * .5, 1.6, -.1], [s * .7, 1.7, -.4], [s * .8, 1.5, -.6]], [.06, .05, .04, .02], 24, 10), 'hide2');
      if (d === 'spines') for (let i = 0; i < 9; i++) { const a = rad(-60 + i * 15); b.add(cone(.03, .2, 8), 'bone', [S(a) * .36, 1.18 + C(a) * .02, -.1 - i * .04], [rad(-30), 0, -a]); }
      if (d === 'grass') for (let i = 0; i < 14; i++) { const a = i * 2.4, z = -.5 + i * .07; b.add(warp(cone(.04, .22, 6), q => { q.x += q.y * q.y * .8; }), 'leaf', [S(a) * .2, 1.22 - Math.abs(z) * .25, z], [rad(-20), a, 0]); }
      if (d === 'ribs') for (let i = 0; i < 4; i++) for (const s of [1, -1]) b.add(warp(tor(.4, .018, 20, 6, PI * .55), q => { q.z *= .5; }), 'black', [s * .02, .86, .1 - i * .13], [0, PI / 2 + (s > 0 ? 0 : PI), rad(-100)]);
      if (d === 'wings') for (const s of [1, -1]) b.at([s * .3, 1.18, 0], [0, rad(s * -20), rad(s * 60)], () => b.add(warp(sph(.25, 18, 12), q => { q.y = q.y * 1.6 + .25; q.z *= .12; }), 'mane2'));
    });
    if (d === 'stripe') core.patch(b, 'hide2', (u, v) => [[0, .9, 0], [(v * 2 - 1) * .2, 1, (u * 2 - 1) * 1.1]], { n: 12, m: 4, lift: .01, crease: 60 });
    if (d === 'spots' || W.shape === 'cat' && d === 'puka') for (const [x, y, z] of [[.3, .2, -.3], [-.25, .3, .1], [.1, .5, -.4], [-.32, .1, -.25]]) dot(core, b, d === 'puka' ? 'mane2' : 'mane2', [0, .85, 0], [x, y, z], rad(9));
    m.part('head', m.piv.head, b => {
      b.both(() => { const p = k.ray([c, dirOf(P.frog ? 30 : 28, P.frog ? 34 : 14)], -.04); toonEye(b, p, [-6, 20], P.frog ? .14 : .1, { lid: d === 'crazy' ? 6 : 20, tilt: d === 'crazy' ? -10 : 16, brow: d === 'crazy' || d === 'tie' ? null : 'mane', slit: W.shape === 'cat' ? .35 : .55 }); ear(b, P.ear, 1, 'hide', 'mane2'); });
      if (P.nose === 'disc') b.at([0, tip[1], tip[2] + sr * .85], [0, 0, 0], () => { b.add(cyl(.13, .14, .07, 24, .02), 'nose', [0, 0, .02], [PI / 2, 0, 0]); for (const s of [1, -1]) b.add(sph(.03, 10, 8), 'black', [s * .045, 0, .06], null, [1, 1.4, .5]); });
      else if (P.nose === 'bill') b.add(warp(box(.36, .07, .4, .03), q => { q.x *= 1 + q.z * .6; q.y -= q.z * q.z * .3; }), 'nose', [0, 1.12, .95], [rad(8), 0, 0]);
      else if (P.nose) b.add(warp(sph(P.nose, 14, 10), q => { q.x *= 1.25; }), 'nose', [0, tip[1] + sr * .45, tip[2] + sr * .6]);
      mouth(k, b, P.frog ? [0, 1.2, .55] : [0, 1.14, .62 + sl * .6], { A: P.frog ? 50 : 30, e: P.frog ? -4 : -18, H: P.frog ? 4 : 6, bend: 10, up: d === 'fangs' ? [[.42, .12], [.58, .12]] : P.frog ? [] : [[.35, .06], [.65, .06]], lip: 'mane', lipR: .012 });
      if (P.horn || d === 'horns') b.both(() => horn(b, P.horn ? [[.14, 1.52, .45], [.28, 1.68, .32], [.38, 1.6, .12], [.34, 1.42, .06]] : [[.13, 1.54, .5], [.2, 1.68, .48], [.22, 1.78, .4]], P.horn ? [.06, .05, .035, .01] : [.04, .03, .006], 'bone'));
      if (P.beard) b.add(warp(cone(.08, .22, 10), q => { q.z *= .6; }), 'hide2', [0, .96, .9], [PI, 0, 0]);
      if (P.mane) for (let i = 0; i < 6; i++) b.add(warp(cone(.06, .2, 8), q => { q.z *= .5; }), 'mane', [0, 1.56 - i * .06, .4 - i * .12], [rad(-40 - i * 8), 0, 0]);
      if (d === 'puka') b.both(() => b.add(sph(.07, 14, 10), 'cloth1' in {} ? 'cloth1' : 'blush', [.27, 1.16, .72], null, [1, 1, .5]));
      if (W.shape === 'monkey' || d === 'teddy') dot(k, b, 'hide2', c, dirOf(0, -6), rad(38), { lift: .006 });
      if (d === 'teddy') b.add(tube([[0, 1.5, .76], [0, 1.3, .84], [0, 1.18, .92]], .01, 16, 6), 'black');
    }, B);
    m.part('tail', m.piv.tail, b => { const t = P.tail, z = -.62; // rabo
      if (t === 'thin' || t === 'long') b.add(tube([[0, .92, z], [0, .8, z - .4], [.15, .9, z - .8], [.1, 1.1, z - 1.0]], [.05, .04, .03, .012], 30, 8), t === 'thin' ? 'mane2' : 'hide');
      if (t === 'stub') b.add(warp(cone(.07, .2, 10), q => { q.x *= .8; }), 'hide', [0, 1.0, z - .06], [rad(-60), 0, 0]);
      if (t === 'curl') b.add(tube(Array.from({ length: 12 }, (_, i) => { const a = i / 11 * TAU * 1.2; return [S(a) * .07, .95 + C(a) * .07, z - .04 - i * .012]; }), .025, 40, 8), 'hide');
      if (t === 'puff') b.add(sph(.13, 16, 12), 'hide2', [0, .95, z]);
      if (t === 'tuft') { b.add(tube([[0, .96, z], [0, .7, z - .14], [0, .5, z - .1]], [.035, .03, .025], 16, 8), 'hide'); b.add(warp(cone(.08, .2, 10), q => { q.x *= .8; }), 'mane', [0, .42, z - .1], [PI, 0, 0]); }
      if (t === 'bushy') { b.add(warp(sph(.2, 20, 14), q => { q.y = q.y * 3 + .5; q.z += q.y * q.y * .25 - .3; }), 'hide', [0, .9, z + .16], [rad(-12), 0, 0]); if (d === 'stripe') b.add(warp(sph(.09, 14, 10), q => { q.y = q.y * 6 + .5; q.z += q.y * q.y * .12 - .25; }), 'hide2', [0, .92, z + .14], [rad(-12), 0, 0]); }
      if (t === 'flat') b.add(warp(box(.3, .06, .5, .03), q => { q.x *= 1 - q.z * .4; }), 'nose', [0, .78, z - .2], [rad(14), 0, 0]);
    }, B);
    if (d === 'ribs') m.part('jaw', m.piv.jaw, null, m.J.head);
    claws(m, k, 'bone', d === 'claws' ? 1.3 : .6);
  },
};

// aves: galinha brava, harpia, hipogrifo, pterodáctilo, sabiá e a galinha do demônio. As asas usam os ossos dos braços: o golpe é uma asada.
const wing = (b, s, role, tip, n = 6) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), l = .36 + u * .34; b.add(warp(sph(.09, 14, 10), q => { q.y = q.y * (l / .09) * .5 - l * .5; q.z *= .3; q.x *= 1.3; }), i > n - 3 ? tip : role, [s * (.42 + u * .1), 1.25 - u * .05, -.04 - u * .2], [rad(-12 - u * 10), 0, rad(s * (8 + u * 30))]); } };
const bird = {
  k: 1, h: 2.0, x: 1, raise: 1.4, gape: .02,
  pal: { hide: { c: ['#ffffff', '#ece6e0', '#b0a8a4'], r: .85 }, hide2: { c: '#fff8f0', r: .85 }, feather: { c: ['#ffffff', '#e8e0dc', '#a89e98'], r: .85 }, feather2: { c: ['#f0e8e0', '#b8aca4', '#6a605a'], r: .85 }, nose: { c: ['#ffd84a', '#f0a020', '#a85a10'], r: .45 }, cloth1: { c: '#e8303a', r: .6 }, mane: { c: '#3a2a2a', r: .8 } },
  piv: { head: [0, 1.42, .1], tail: [0, 1.0, -.42], armL: [.4, 1.2, 0], armR: [-.4, 1.2, 0], legL: [.17, .6, 0], legR: [-.17, .6, 0], jaw: [0, 1.6, .38] },
  vars: {
    chicken: { dress: 'comb' }, mocking: { k: .85, dress: 'hat', pal: { hide: { c: ['#c8c4cc', '#8a8690', '#4a4650'], r: .85 }, feather: { c: ['#a8a4ac', '#6a6670', '#3a3640'], r: .85 }, feather2: { c: ['#ffffff', '#d8d4dc', '#8a8690'], r: .85 }, cloth1: { c: '#e0b048', r: .8 } } },
    harpy: { dress: 'crest', pal: { hide: { c: ['#c89ae8', '#8a5ab8', '#4a2a6a'], r: .7 }, hide2: { c: '#f0d8ff', r: .7 }, feather: { c: ['#b080e0', '#7040a8', '#3a1a5a'], r: .7 }, feather2: { c: ['#ffc8f0', '#e070c0', '#8a2a6a'], r: .7 }, nose: { c: ['#e8e0f0', '#a89ab8', '#5a4a6a'], r: .4 } } },
    hippo: { k: 1.2, dress: 'eagle', pal: { hide: { c: ['#c8945a', '#8a5a2e', '#4a2e14'], r: .8 }, hide2: { c: '#ffffff', r: .8 }, feather: { c: ['#b8844e', '#7a4e24', '#3a2410'], r: .8 }, feather2: { c: ['#ffffff', '#e8e0d8', '#a8a098'], r: .8 } } },
    ptero: { k: 1.15, dress: 'leather', pal: { hide: { c: ['#f0a060', '#c86a30', '#6a3010'], r: .6 }, hide2: { c: '#ffd8b0', r: .6 }, mane2: { c: '#d85a3a', r: .6 }, nose: { c: ['#ffe8c8', '#d8b088', '#8a6040'], r: .4 } } },
    fiend: { k: 1.15, dress: 'fiend', pal: { hide: { c: ['#e84a3a', '#a81e1e', '#4a0a10'], r: .6 }, hide2: { c: '#ff9a6a', r: .6 }, feather: { c: ['#d83a2a', '#901414', '#3a0608'], r: .6 }, feather2: { c: ['#2a1a1e', '#14090c', '#000000'], r: .6 }, mane2: { c: '#3a1418', r: .6 }, cloth1: { c: '#ffd04a', r: .5 } } },
  },
  skin(W) {
    const k = new Skin(.12);
    k.ball([0, .98, 0], [.46, .5, .44], 0, .14).ball([0, .92, .14], [.38, .4, .36], 0, .12).limb([[0, 1.25, .06], [0, 1.45, .12]], [.22, .2], HEAD, .14).ball([0, 1.66, .16], [.29, .29, .28], HEAD, .1);
    k.loose(() => k.pair(s => { k.limb([[s * .17, .6, 0], [s * .19, .36, .03], [s * .19, .12, .02]], [.07, .05, .045], leg(s), .04); foot(k, [s * .2, .06, .1], [.09, .04, .16], leg(s), 3); }));
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const d = W.dress, core = k.core, c = [0, 1.66, .16], bat = d === 'leather' || d === 'fiend';
    core.patch(b, 'hide2', round([0, .92, .14], [0, -.2, 1], rad(48)), { n: 7, m: 30, wrap: true, lift: .01, crease: 60 }); // peito
    for (let i = 0; i < 18 && !bat; i++) { const a = i * 2.4, e = -10 + (i % 6) * 9; dot(core, b, 'feather', [0, .98, 0], dirOf(140 + (i % 5) * 20 - 40 + S(a) * 10, e), rad(9), { lift: u => .03 - .02 * u }); } // penas no dorso
    const B = m.part('body', [0, .8, 0]);
    m.part('head', m.piv.head, b => {
      b.both(() => { const p = k.ray([c, dirOf(32, 10)], -.04); toonEye(b, p, [-4, 24], .1, { lid: 20, tilt: 22, brow: 'mane', browH: .36 }); });
      const L = d === 'eagle' ? .3 : d === 'leather' ? .55 : .22; b.at([0, 1.62, .4], [rad(8), 0, 0], () => { b.add(warp(cone(.12, L, 18), q => { q.z *= .8; if (d === 'eagle' && q.y > L * .2) q.z -= (q.y - L * .2) * .9; }), 'nose', [0, 0, L / 2 - .02], [PI / 2, 0, 0]); b.add(box(.2, .015, .06, .005), 'black', [0, -.01, .05]); });
      if (d === 'comb') { for (const [z, y, r] of [[.02, 1.96, .07], [.13, 1.95, .065], [-.09, 1.94, .06]]) b.add(warp(sph(r, 14, 10), q => { q.x *= .5; }), 'cloth1', [0, y, z + .1]); b.add(warp(sph(.06, 12, 10), q => { q.x *= .55; q.y *= 1.5; }), 'cloth1', [0, 1.46, .44]); }
      if (d === 'crest' || d === 'fiend') for (let i = 0; i < 5; i++) b.add(warp(cone(.05, .3, 8), q => { q.z -= q.y * q.y * .9; }), 'feather2', [0, 1.92, .1 - i * .07], [rad(-40 - i * 10), 0, 0]);
      if (d === 'fiend') b.both(() => horn(b, [[.17, 1.86, .1], [.3, 2.02, .06], [.34, 2.2, .14]], [.06, .045, .006], 'bone'));
      if (d === 'leather') b.add(warp(plate([[0, 0], [.3, .2], [.08, -.1]], .04, .01), q => { q.z *= 1; }), 'mane2', [0, 1.84, -.08], [0, -PI / 2, rad(20)]);
      if (d === 'eagle') core.patch(b, 'feather2', round(c, [0, .4, .8], rad(60)), { n: 6, m: 30, wrap: true, lift: .015, crease: 60 });
      if (d === 'hat') b.at([0, 1.92, .1], [rad(-8), 0, rad(6)], () => { b.add(cyl(.42, .44, .03, 32, .01), 'cloth1'); b.add(lathe([[.17, 0], [.15, .2], [.1, .26], [0, .27]], 24), 'cloth1'); b.add(tor(.165, .02, 24, 6), 'black', [0, .03, 0]); });
    }, B);
    for (const s of [1, -1]) m.part(s > 0 ? 'armL' : 'armR', m.piv[s > 0 ? 'armL' : 'armR'], b => { if (bat) b.at([s * .38, 1.12, -.08], [rad(-30), rad(s * 30), 0], [s * .75, .72, .8], () => batWing(b, 'bone')); else wing(b, s, 'feather', 'feather2'); }, B);
    m.part('tail', m.piv.tail, b => { if (d === 'leather') { b.add(tube([[0, 1.0, -.4], [0, .9, -.8], [0, .82, -1.1]], [.08, .05, .015], 18, 8), 'hide'); return; } for (let i = 0; i < 7; i++) { const a = rad((i - 3) * 22); b.add(warp(sph(.08, 14, 10), q => { q.y = q.y * 4 + .3; q.z *= .3; q.x *= 1.3; }), i % 2 ? 'feather2' : 'feather', [0, 1.02, -.4], [rad(-58), 0, a]); } }, B);
    claws(m, k, 'nose', .7);
  },
};

// bichos de casca e de muitas patas: caranguejo, caracol, tartaruga, barata, gorgulho, aranha e abelha. As patas da frente (ou as pinças) usam os ossos dos braços.
const BUGS = { crab: { body: [[0, .55, 0], [.6, .32, .44]], head: null, legs: 3, claw: 1 }, snail: { body: null, slug: 1 }, turtle: { body: [[0, .62, -.05], [.5, .36, .55]], head: [[0, .78, .62], .24], legs: 2, shell: 1 },
  roach: { body: [[0, .5, -.12], [.38, .22, .62]], head: [[0, .55, .55], .2], legs: 3, ant: 1 }, weevil: { body: [[0, .62, -.1], [.4, .36, .5]], head: [[0, .66, .48], .2], legs: 3, ant: 1, snout: 1 },
  spider: { body: [[0, .7, -.25], [.48, .44, .5]], head: [[0, .55, .3], .26], legs: 4 }, bee: { body: [[0, .85, -.3], [.36, .36, .5]], head: [[0, .95, .4], .26], legs: 3, ant: 1, wings: 1, thorax: 1 } };
const leg6 = (b, s, i, n, y0, r, h = .5, fly = 0) => { const z = (i - (n - 1) / 2) * .32, a = [s * .3, y0, z * .7], kn = [s * (.5 + r), y0 + h * .4, z * 1.15], f = fly ? [s * (.4 + r), y0 - .4, z * 1.2 + .1] : [s * (.66 + r), .03, z * 1.3]; b.add(tube([a, kn, f], [.055, .045, .025], 18, 8), 'mane'); b.add(sph(.05, 10, 8), 'mane', kn); };
const bug = {
  k: 1, h: 1.3, x: 1.05, raise: 1.2, gape: .05,
  pal: { hide: { c: ['#ff8a5a', '#e04a2a', '#8a1a10'], r: .35 }, hide2: { c: '#ffd0b0', r: .5 }, mane: { c: ['#ff9a6a', '#c84a2a', '#6a1a10'], r: .4 }, mane2: { c: '#f0e8ff', r: .2 }, cloth1: { c: '#ffd04a', r: .5 } },
  piv: { head: [0, .7, .35], tail: [0, .6, -.5], armL: [.4, .62, .3], armR: [-.4, .62, .3], legL: [.3, .5, -.2], legR: [-.3, .5, -.2], jaw: [0, .6, .5], wingL: [.15, 1.1, -.1], wingR: [-.15, 1.1, -.1] },
  vars: {
    crab: { shape: 'crab' }, snail: { shape: 'snail', pal: { hide: { c: ['#d8e8a0', '#a8b868', '#5a6a34'], r: .3 }, hide2: { c: '#f0f8d0', r: .3 }, mane: { c: ['#f0a050', '#c86a28', '#6a3410'], r: .4 }, mane2: { c: '#ffffff', r: .3 }, cloth1: { c: '#e8303a', r: .4 } } },
    turtle: { shape: 'turtle', pal: { hide: { c: ['#a8c870', '#6a8a40', '#3a4a20'], r: .6 }, hide2: { c: '#e8e0a0', r: .6 }, mane: { c: ['#7a5a3a', '#4a3420', '#2a1a10'], r: .7 }, fur: { c: '#5a4434', r: .95 } } },
    roach: { shape: 'roach', k: 1.15, pal: { hide: { c: ['#a8683a', '#6a3a1a', '#2a140a'], r: .25 }, hide2: { c: '#c8905a', r: .4 }, mane: { c: ['#7a4a2a', '#4a2a14', '#1e0e06'], r: .4 } } },
    weevil: { shape: 'weevil', pal: { hide: { c: ['#a8c890', '#6a8a5a', '#2e4228'], r: .35 }, hide2: { c: '#d8e8b8', r: .4 }, mane: { c: ['#5a6a4a', '#34402a', '#1a2014'], r: .5 } }, dress: 'zombie' },
    spider: { shape: 'spider', k: .9, pal: { hide: { c: ['#6a5a8a', '#3a2e5a', '#16102a'], r: .5 }, hide2: { c: '#e84a6a', r: .4 }, mane: { c: ['#4a3e6a', '#2a2040', '#100a1a'], r: .5 } } },
    bee: { shape: 'bee', pal: { hide: { c: ['#f0e06a', '#c8a828', '#6a5010'], r: .5 }, hide2: { c: '#2a2a24', r: .6 }, mane: { c: ['#4a4a40', '#2a2a24', '#10100c'], r: .5 }, mane2: { c: '#e0f4ff', r: .2 } }, dress: 'zombie' },
  },
  skin(W) {
    const P = BUGS[W.shape || 'crab'], k = new Skin(.12);
    if (P.slug) k.limb([[0, .14, -.7], [0, .2, -.2], [0, .35, .3], [0, .7, .55]], [.12, .26, .24, .2], 0, .14).ball([0, .9, .62], .22, HEAD, .1);
    else { k.ball(...P.body, 0, .1); if (P.thorax) k.ball([0, .95, .08], [.28, .26, .26], 0, .1); if (P.head) k.ball(P.head[0], P.head[1], HEAD, .08); if (P.snout) k.limb([[0, .64, .6], [0, .48, .9]], [.08, .05], HEAD, .05); }
    if (P.shell) k.loose(() => k.pair(s => { for (const z of [.35, -.4]) { k.limb([[s * .4, .5, z], [s * .5, .12, z * 1.1]], [.13, .1], z > 0 ? arm(s) : leg(s), .06); foot(k, [s * .52, .08, z * 1.1 + .06], [.1, .06, .12], z > 0 ? arm(s) : leg(s)); } }));
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const P = BUGS[W.shape || 'crab'], d = W.dress, core = k.core, sh = W.shape || 'crab';
    const B = m.part('body', [0, .5, 0], b => {
      if (P.legs && !P.shell) for (const s of [1, -1]) for (let i = P.claw ? 0 : 0; i < P.legs - (P.claw ? 0 : 1); i++) leg6(b, s, i - (P.claw ? .5 : 0), P.legs, P.body[0][1], P.body[1][0] - .3, sh === 'spider' ? .9 : .5, sh === 'bee');
      if (sh === 'snail') { b.at([0, .62, -.28], [0, PI / 2, 0], () => { for (let i = 0; i < 3; i++) b.add(tor(.36 - i * .1, .14 - i * .03, 30, 12), 'mane', [i * .1 - .1, i * .1, 0], [0, 0, PI / 2]); b.add(sph(.1, 14, 10), 'mane', [.2, .3, 0]); }); b.add(tube([[-.3, .66, -.28], [-.38, .7, -.28], [-.38, .64, .0]], .02, 10, 6), 'cloth1'); for (const s of [1, -1]) b.add(box(.04, .3, .03, .01), 'cloth1', [s * .37, .66, -.28]); }
      if (sh === 'turtle') { b.add(warp(sph(.62, 30, 18, 0), q => { q.y = Math.max(q.y, -.05) * .7; q.z *= 1.05; }), 'mane', [0, .62, -.05]); b.add(warp(tor(.6, .05, 40, 8), q => { q.z *= 1.05; }), 'hide2', [0, .58, -.05]); for (const [x, z] of [[0, 0], [.28, .2], [-.28, .2], [.28, -.28], [-.28, -.28], [0, .38], [0, -.42]]) b.add(warp(cyl(.13, .14, .04, 6), q => q), 'fur', [x, .62 + .4 * Math.sqrt(Math.max(0, 1 - (x * x + z * z) / .4)) * .7 + .02, z - .05], [Math.atan2(z, .5) * .8, 0, -Math.atan2(x, .5) * .8]); }
      if (sh === 'bee') b.add(cone(.05, .22, 10), 'black', [0, .82, -.86], [-PI / 2, 0, 0]);
      if (sh === 'spider') { b.add(warp(sph(.16, 16, 12), q => { q.y *= .3; q.x *= 1.2; }), 'hide2', [0, 1.12, -.25]); b.add(warp(sph(.09, 14, 10), q => { q.y *= .3; }), 'hide2', [0, 1.08, -.05]); }
      if (sh === 'roach' || sh === 'weevil') b.add(warp(sph(.4, 24, 14), q => { q.y *= .32; q.z *= 1.55; }), 'mane', [0, .7, -.12]);
    });
    if (sh === 'bee') for (const z of [-.14, -.34, -.54]) core.patch(b, 'hide2', (u, v) => { const a = v * TAU; return [[0, .85, z + (u - .5) * .09], [S(a), C(a), 0]]; }, { n: 2, m: 36, wrap: true, lift: .006, crease: 60 });
    if (sh === 'crab') core.patch(b, 'hide2', round(P.body[0], [0, -1, .2], rad(50)), { n: 6, m: 30, wrap: true, lift: .008, crease: 60 });
    m.part('head', m.piv.head, b => {
      if (sh === 'crab') b.both(() => { b.add(tube([[.14, .78, .3], [.16, .98, .36]], .03, 8, 6), 'hide'); const p = [.16, 1.04, .37]; b.add(sph(.09, 16, 12), 'hide', p); toonEye(b, [.16, 1.05, .42], [-8, 12], .08, { lid: 22, tilt: 18, skin: 'hide', brow: null }); });
      else if (sh === 'snail') b.both(() => { b.add(tube([[.1, 1.05, .65], [.16, 1.32, .7]], .028, 8, 6), 'hide'); toonEye(b, [.17, 1.36, .72], [-6, 12], .075, { lid: 18, tilt: 16, skin: 'hide', brow: null }); b.add(warp(box(.1, .05, .05, .02), q => q), 'black', [.08, 1.0, .82], [0, 0, rad(-14)]); });
      else { const c = P.head[0], r = P.head[1]; b.both(() => { const p = k.ray([c, dirOf(30, 14)], -.03); toonEye(b, p, [-6, 22], r * .38, { lid: d === 'zombie' ? 34 : 18, tilt: 16, brow: 'mane', browH: .3 }); if (sh === 'spider') for (const [a, e] of [[14, 36], [42, 30]]) { const q = k.ray([c, dirOf(a, e)], -.01); b.add(sph(.035, 10, 8), 'black', q); } if (P.ant) b.add(tube([[.06, c[1] + r * .8, c[2] + .04], [.2, c[1] + r * 2, c[2] + .2], [.34, c[1] + r * 2.3, c[2] + .05]], [.018, .014, .01], 16, 6), 'mane'); }); if (sh !== 'turtle') mouth(k, b, c, { A: 32, e: -24, H: 6, bend: 10, up: [[.3, .06], [.7, .06]], lip: 'mane', lipR: .01 });
        if (sh === 'turtle') { for (let i = 0; i < 9; i++) { const a = rad(-80 + i * 20); b.add(warp(cone(.07, .2, 8), q => { q.x *= .7; }), 'fur', [S(a) * .2, c[1] + .1 + C(a) * .1, c[2] - .12], [rad(-60), 0, -a]); } mouth(k, b, c, { A: 40, e: -18, H: 7, bend: 12, up: [[.25, .1], [.75, .1]], lip: 'mane', lipR: .012 }); } }
    }, B);
    for (const s of [1, -1]) if (P.claw) m.part(s > 0 ? 'armL' : 'armR', m.piv[s > 0 ? 'armL' : 'armR'], b => b.at([s * .66, .62, .42], [rad(-20), rad(s * -30), 0], () => { b.add(tube([[-s * .26, 0, -.12], [0, .02, 0]], .06, 8, 8), 'hide'); b.add(warp(sph(.2, 20, 14), q => { q.z *= 1.3; q.x *= .75; }), 'hide', [0, 0, .12]); b.add(warp(cone(.1, .32, 12), q => { q.y += q.x * 0; }), 'hide', [0, .08, .38], [rad(80), 0, 0]); b.add(warp(cone(.08, .26, 12), q => q), 'hide', [0, -.08, .34], [rad(110), 0, 0]); }), B);
      else if (P.legs && !P.shell) m.part(s > 0 ? 'armL' : 'armR', m.piv[s > 0 ? 'armL' : 'armR'], b => leg6(b, s, P.legs - 1, P.legs, P.body[0][1], P.body[1][0] - .3, sh === 'spider' ? .9 : .5, sh === 'bee'), B);
    if (P.wings) for (const s of [1, -1]) m.part(s > 0 ? 'wingL' : 'wingR', m.piv[s > 0 ? 'wingL' : 'wingR'], b => b.add(warp(sph(.3, 18, 12), q => { q.y = q.y * 1.4 + .3; q.z *= .1; }), 'mane2', [s * .2, 1.12, -.2], [rad(-30), rad(s * 20), rad(s * -40)]), B);
    if (k.tips) claws(m, k, 'black', .5);
  },
};

// plantas: vaso de planta, planta carnívora, árvore caipira e dríade. Os galhos (ou folhas) usam os ossos dos braços.
const leafy = (b, at, r, n, role = 'leaf', seed = 1) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + seed, e = (i / n - .3) * 1.6, d = [S(a) * C(e), S(e), C(a) * C(e)]; b.add(warp(sph(r, 14, 10), q => { q.y *= .7; }), role, [at[0] + d[0] * r * 1.3, at[1] + d[1] * r * 1.1, at[2] + d[2] * r * 1.3], [a, e, 0]); } };
const leaf = (b, p, rot, l, role = 'leaf') => b.at(p, rot, () => { b.add(warp(sph(.1, 16, 10), q => { q.y = q.y * (l / .1) * .5 + l * .5; q.z *= .22; q.z += q.y * q.y * .25; }), role); b.add(tube([[0, 0, .012], [0, l * .9, .03 + l * l * .2]], .008, 8, 4), 'leaf'); });
const plant = {
  k: 1, h: 2.0, x: 1, raise: 1.3, gape: .14,
  pal: { hide: { c: ['#a8e070', '#5ab040', '#2a6a24'], r: .6 }, hide2: { c: '#e0ffb0', r: .6 }, leaf: { c: ['#8ad860', '#3a9a34', '#1a5a20'], r: .6 }, mane: { c: '#2a5a1e', r: .7 }, cloth1: { c: ['#ff9a7a', '#e05a3a', '#8a2a1a'], r: .8 }, cloth2: { c: '#ffd84a', r: .5 }, cloth3: { c: '#ff7ac0', r: .5 }, wood: { c: ['#b07a4a', '#7a4e2a', '#3e2412'], r: .9 } },
  piv: { head: [0, 1.35, .05], armL: [.12, .95, 0], armR: [-.12, .95, 0], jaw: [0, 1.45, .2] },
  vars: {
    pot: { shape: 'pot', k: .85, dress: 'petals' }, flytrap: { shape: 'pot', k: 1.15, dress: 'trap', pal: { hide: { c: ['#c8e860', '#7ab030', '#3a6a1a'], r: .5 }, hide2: { c: '#ff6a7a', r: .5 }, cloth1: { c: ['#8a7a6a', '#5a4a3a', '#2a2018'], r: .9 } } },
    tree: { shape: 'tree', k: 1.1, h: 3.1, dress: 'redneck', pal: { hide: { c: ['#c08a5a', '#8a5a34', '#4a2e18'], r: .9 }, hide2: { c: '#e0b888', r: .9 }, cloth1: { c: '#3a6ac0', r: .8 }, cloth2: { c: '#e8303a', r: .7 } } },
    dryad: { shape: 'tree', h: 3.1, dress: 'dryad', pal: { hide: { c: ['#d8c098', '#a8865a', '#5a4428'], r: .8 }, hide2: { c: '#f0dcc0', r: .8 }, leaf: { c: ['#b8f080', '#5ac048', '#2a7a2a'], r: .5 }, cloth3: { c: '#ffb0e0', r: .5 } } },
  },
  skin(W) {
    const k = new Skin(.12);
    if (W.shape === 'tree') { k.limb([[0, .1, 0], [0, .8, -.02], [0, 1.5, 0], [0, 1.85, .02]], [.44, .36, .36, .3], 0, .14); k.loose(() => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + .3; k.limb([[S(a) * .25, .25, C(a) * .25], [S(a) * .62, .04, C(a) * .62]], [.16, .08], 0, .1); } }); }
    else k.limb([[0, .55, 0], [.05, .95, .02], [0, 1.3, .05]], [.11, .09, .1], 0, .08).ball([0, 1.62, .1], W.dress === 'trap' ? [.42, .36, .44] : [.34, .32, .3], HEAD, .1);
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const d = W.dress, tree = W.shape === 'tree', core = k.core, c = tree ? [0, 1.5, 0] : [0, 1.62, .1];
    const B = m.part('body', [0, .5, 0], b => {
      if (!tree) { b.add(lathe([[.26, 0], [.36, .5], [.42, .52], [.42, .62], [.36, .62], [.34, .56], [0, .56]], 32), 'cloth1'); b.add(cyl(.33, .33, .03, 28), 'woodD', [0, .56, 0]); if (d === 'trap') for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(tube([[S(a) * .15, .58, C(a) * .15], [S(a) * .45, .7, C(a) * .45], [S(a) * .55, .62, C(a) * .62]], [.035, .03, .01], 14, 6), 'leaf'); } }
      for (let i = 0; i < (tree ? 0 : 3); i++) leaf(b, [0, .62 + i * .22, 0], [rad(55), i * 2.2, 0], .28);
      if (tree) { core.strap(b, 'hide2', Array.from({ length: 6 }, (_, i) => [[0, .4 + i * .25, 0], dirOf(160 + S(i) * 20, 0)]), .02); leafy(b, [0, 2.55, -.1], .34, 11, 'leaf'); for (const [x, y, z] of [[.55, 2.3, -.05], [-.5, 2.35, -.05], [0, 2.85, -.05], [.3, 2.7, -.35], [-.3, 2.65, -.35]]) b.add(sph(.32, 18, 12), 'leaf', [x, y, z]); }
      if (d === 'redneck') { core.patch(b, 'cloth1', (u, v) => [[0, .3 + u * .6, 0], dirOf(v * 360 - 180, 0)], { n: 6, m: 40, wrap: true, lift: .02, crease: 50 }); for (const s of [1, -1]) core.strap(b, 'cloth1', [[[0, .9, 0], dirOf(s * 25, 0)], [[0, 1.3, 0], dirOf(s * 22, 0)], [[0, 1.7, 0], dirOf(s * 40, 40)], [[0, 1.6, 0], dirOf(s * 150, 10)], [[0, .9, 0], dirOf(s * 155, 0)]], .035); }
      if (d === 'dryad') for (let i = 0; i < 6; i++) { const a = i * 1.1; b.add(sph(.06, 12, 8), 'cloth3', [S(a) * .55, 2.6 + C(a * 2) * .2, C(a) * .4 + .15]); }
    });
    m.part('head', m.piv.head, b => {
      b.both(() => { const p = k.ray([c, dirOf(tree ? 20 : 26, tree ? 6 : 12)], -.04); toonEye(b, p, [-4, 18], tree ? .12 : .1, { lid: d === 'dryad' ? 10 : 22, tilt: d === 'dryad' ? 4 : 18, brow: tree ? 'mane' : 'mane', skin: 'hide' }); });
      if (d === 'trap') { mouth(k, b, c, { A: 70, e: -6, H: 10, bend: 4, up: [[.1, .1], [.25, .12], [.4, .12], [.6, .12], [.75, .12], [.9, .1]], down: [[.18, .1], [.38, .12], [.62, .12], [.82, .1]], tongue: .5, lip: 'hide2', lipR: .025 }); for (let i = 0; i < 14; i++) { const a = rad(-80 + i * 12.3), p = k.ray([c, [S(a), .05, C(a)]], .01); b.add(cone(.025, .14, 6), 'hide2', p, [0, a, PI / 2 - .1]); } }
      else mouth(k, b, c, { A: tree ? 34 : 34, e: tree ? -12 : -20, H: 6, bend: 12, up: [[.3, .06], [.7, .06]], lip: 'mane', lipR: .012 });
      if (d === 'petals') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.at([S(a) * .33, 1.62 + C(a) * .3, .04], [0, 0, -a], () => b.add(warp(sph(.13, 14, 10), q => { q.y = q.y * 1.6 + .1; q.z *= .3; }), i % 2 ? 'cloth2' : 'cloth3')); }
      if (d === 'redneck') b.at([0, 1.86, .06], [rad(-10), 0, 0], () => { b.add(warp(dome(.33, PI / 2, 26, 10), q => { q.z *= 1.05; }), 'cloth2'); b.add(warp(cyl(.32, .32, .03, 26), q => { if (q.z < 0) q.z *= .2; else q.z *= 1.5; }), 'cloth2', [0, 0, .12]); b.add(box(.3, .16, .02, .01), 'white', [0, .18, .3], [rad(-25), 0, 0]); });
      if (d === 'dryad') for (let i = 0; i < 12; i++) leaf(b, [S(i * .55 - 3) * .3, 1.95 + (i % 3) * .06, -.1 - (i % 4) * .05], [rad(-20 - i * 6), i * .55 - 3, 0], .3, 'leaf');
    }, B);
    for (const s of [1, -1]) m.part(s > 0 ? 'armL' : 'armR', m.piv[s > 0 ? 'armL' : 'armR'], b => {
      if (tree) { const p = [[s * .3, 1.2, 0], [s * .65, 1.38, .12], [s * .85, 1.25, .3]]; b.add(tube(p, [.12, .08, .05], 18, 10), 'hide'); for (const [x, y, z] of [[s * .9, 1.32, .36], [s * .62, 1.5, .18]]) b.add(sph(.14, 14, 10), 'leaf', [x, y, z]); return; }
      leaf(b, [s * .08, .98, .04], [rad(20), 0, rad(s * -70)], .42);
    }, B);
  },
};

// coisas que flutuam (ou quicam): Nariz Flutuante e a Sombra dele, o Olho do Mal, o peixinho dourado, o Cabeção de mola e o Ovo
const floater = {
  k: 1, h: 2.1, x: 1, raise: .4, gape: .05,
  pal: { hide: { c: ['#ffc8a8', '#f0907a', '#a8504a'], r: .5 }, hide2: { c: '#ffe0d0', r: .5 }, mane: { c: '#5a2a2a', r: .7 }, mane2: { c: '#c8a0a8', r: .6 }, nose: { c: '#3a1418', r: .5 }, cloth1: { c: '#e8303a', r: .5 } },
  piv: { head: [0, 1.4, 0], wingL: [.3, 1.5, -.1], wingR: [-.3, 1.5, -.1], jaw: [0, 1.3, .3] },
  vars: {
    nose: { shape: 'nose', fly: 1 }, shadow: { shape: 'nose', fly: 1, pal: { hide: { c: ['#6a5a8a', '#3a2e5a', '#14102a'], r: .4 }, hide2: { c: '#8a7ab0', r: .4 }, mane2: { c: '#2a2040', r: .5 }, nose: { c: '#000000', r: .5 }, gemB: { c: ['#f0d8ff', '#b070ff', '#6a20c0'], r: .2, e: '#5a10a0' } } },
    eye: { shape: 'eye', fly: 1, k: 1.15, pal: { hide: { c: ['#ffffff', '#f0e8ec', '#c8b0b8'], r: .3 }, hide2: { c: '#e8304a', r: .5 }, mane: { c: ['#8a3a6a', '#5a1a40', '#2a0818'], r: .5 }, mane2: { c: '#6a2a50', r: .5 }, gemB: { c: ['#ff8a5a', '#e02a1a', '#6a0a08'], r: .2, e: '#5a0804' } } },
    fish: { shape: 'fish', fly: 1, k: .8, pal: { hide: { c: ['#ffc86a', '#f08a1a', '#a84a0a'], r: .3 }, hide2: { c: '#fff0c0', r: .3 }, mane2: { c: ['#ffe0a0', '#ffa040', '#c86010'], r: .3 } } },
    bobble: { shape: 'bobble', k: .9, pal: { hide: { c: ['#ffd8b8', '#f0b090', '#a8705a'], r: .5 }, mane: { c: '#6a3a1e', r: .8 }, cloth1: { c: '#3a6ad8', r: .6 } } },
    egg: { shape: 'egg', k: .8, pal: { hide: { c: ['#fffaf0', '#f0e6d4', '#b8a890'], r: .4 }, hide2: { c: '#ffe08a', r: .5 } } },
  },
  skin(W) {
    const k = new Skin(.12), sh = W.shape || 'nose';
    if (sh === 'nose') k.ball([0, 1.78, -.12], [.4, .36, .32], HEAD, .1).limb([[0, 1.74, .12], [0, 1.46, .4]], [.14, .19], HEAD, .1).ball([0, 1.4, .5], [.25, .23, .23], HEAD, .1).pair(s => k.ball([s * .22, 1.32, .34], [.17, .14, .17], HEAD, .08));
    if (sh === 'eye') k.ball([0, 1.5, 0], [.62, .6, .6], HEAD, .1);
    if (sh === 'fish') k.ball([0, 1.4, 0], [.36, .44, .6], HEAD, .14).ball([0, 1.42, .38], [.32, .36, .3], HEAD, .1);
    if (sh === 'bobble') k.ball([0, 1.72, .04], [.62, .56, .58], HEAD, .1).ball([0, 1.3, .3], [.3, .2, .25], HEAD, .1).box([0, .16, 0], [.32, .16, .22], .08, 0, .05);
    if (sh === 'egg') k.prim((x, y, z) => { const Y = y - .95, r = Y > 0 ? .62 : .72; return Math.hypot(x / .56, Y / (Y > 0 ? .92 : .72), z / .56) - 1; }, [-.6, .2, -.6], [.6, 1.9, .6], HEAD, .1);
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const sh = W.shape || 'nose', d = W.dress;
    const B = m.part('body', [0, .5, 0], b => { if (sh === 'bobble') { for (let i = 0; i < 12; i++) b.add(tor(.12, .025, 18, 6), 'steel', [0, .36 + i * .07, .03 + i * .01]); } });
    m.part('head', m.piv.head, b => {
      if (sh === 'nose') { b.both(() => { b.add(warp(sph(.075, 14, 10), q => { q.y *= .55; }), 'nose', [.1, 1.23, .5], [rad(-20), rad(10), 0]); const p = k.ray([[0, 1.8, -.12], dirOf(24, 14)], -.03); toonEye(b, p, [-10, 20], .11, { lid: 22, tilt: 22, brow: 'mane', skin: 'hide' }); b.add(warp(sph(.16, 16, 12), q => { q.x *= 1.9; q.z *= .5; q.y *= .6; q.y += q.x * q.x * .9; }), 'mane', [.2, 1.12, .42], [0, rad(-24), rad(-10)]); }); for (let i = 0; i < 4; i++) b.add(warp(cone(.025, .25, 6), q => { q.x += q.y * q.y * .5; }), 'mane', [0, 2.1, -.12 - i * .06], [rad(-30 - i * 15), 0, 0]); }
      if (sh === 'eye') { b.at([0, 1.5, .44], [0, 0, 0], () => { b.add(warp(sph(.34, 26, 18), q => { q.z *= .5; }), 'gemB'); b.add(warp(sph(.17, 20, 14), q => { q.z *= .5; q.x *= .5; }), 'black', [0, 0, .12]); b.add(sph(.06, 12, 8), 'white', [.1, .1, .2], null, [1, 1, .5]); }); b.add(dome(.645, PI / 2, 30, 12), 'mane', [0, 1.5, 0], [rad(-24), 0, 0]); b.add(dome(.645, PI / 2, 30, 12), 'mane', [0, 1.5, 0], [PI - rad(-40), 0, 0]); for (let i = 0; i < 10; i++) { const a = i * 2.3, p = k.ray([[0, 1.5, 0], dirOf(i * 36 - 180, (i % 3 - 1) * 30)], .002); b.add(tube([p, [p[0] * 1.02, p[1] + S(a) * .12, p[2] * 1.02 + .05], [p[0], p[1] + S(a) * .18, p[2] + .1]], .012, 8, 4), 'hide2'); } }
      if (sh === 'fish') { b.both(() => { const p = k.ray([[0, 1.45, .38], dirOf(38, 14)], -.04); toonEye(b, p, [-4, 34], .14, { lid: 14, tilt: 14, brow: null }); b.add(warp(sph(.18, 16, 12), q => { q.y = q.y * 1.4; q.z *= .2; q.x *= 1.2; }), 'mane2', [.36, 1.22, .1], [0, rad(-30), rad(30)]); }); mouth(k, b, [0, 1.38, .38], { A: 26, e: -12, H: 7, bend: 0, lip: 'hide2', lipR: .025 }); b.add(warp(sph(.3, 20, 14), q => { q.z *= .18; q.y *= 1.3; }), 'mane2', [0, 1.45, -.74], [0, PI / 2, 0]); b.add(warp(sph(.25, 18, 12), q => { q.x *= .2; q.y *= .6; }), 'mane2', [0, 1.85, -.1]); }
      if (sh === 'bobble') { b.both(() => { const p = k.ray([[0, 1.72, .04], dirOf(24, 6)], -.04); toonEye(b, p, [-4, 18], .15, { lid: 16, tilt: 14, brow: 'mane', skin: 'hide' }); b.add(warp(sph(.12, 14, 10), q => { q.z *= .4; }), 'hide', [.6, 1.68, 0]); }); mouth(k, b, [0, 1.6, .1], { A: 42, e: -22, H: 7, bend: 20, up: [[.2, .07], [.35, .07], [.5, .07], [.65, .07], [.8, .07]], lip: 'mane', lipR: .015 }); k.core.patch(b, 'mane', round([0, 1.72, .04], [0, .5, -.6], rad(72)), { n: 9, m: 40, wrap: true, lift: u => .05 + .02 * u, crease: 40 }); b.add(warp(sph(.14, 14, 10), q => { q.x *= .7; }), 'hide', [0, 1.62, .66]); }
      if (sh === 'egg') { b.both(() => { const p = k.ray([[0, 1.0, 0], dirOf(22, 10)], -.04); toonEye(b, p, [-6, 18], .12, { lid: 24, tilt: 20, brow: null }); }); mouth(k, b, [0, .95, 0], { A: 26, e: -8, H: 5, bend: 12, up: [[.4, .06], [.6, .06]], lip: 'black', lipR: .01 }); const z = Array.from({ length: 13 }, (_, i) => { const a = rad(-180 + i * 30), y = 1.35 + (i % 2 ? .08 : -.04); return k.ray([[0, y, 0], [S(a), 0, C(a)]], .004); }); b.add(tube(z, .014, 60, 6), 'black'); }
    }, B);
    if (W.fly && sh !== 'fish') for (const s of [1, -1]) m.part(s > 0 ? 'wingL' : 'wingR', m.piv[s > 0 ? 'wingL' : 'wingR'], b => b.at([s * (sh === 'eye' ? .5 : .3), sh === 'eye' ? 1.6 : 1.75, -.15], [rad(-14), rad(s * 30), 0], [s * .55, .55, .6], () => batWing(b, 'mane2')), B);
  },
  idle(m, t, live) { if (!m.W.fly) return; m.o.position.y += (.35 + S(t * 1.7) * .08) * live; },
};

// tentáculos: Lula-Zilla, Chupa-Cara, o Horror Indescritível, a Coisa de Nome Comprido e o Demônio de Tentáculos. Dois tentáculos da frente usam os ossos dos braços.
const tent = (b, a, r0, y0, L, role, sucker, curl = 1, w = .11) => { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8, R = r0 + u * L * .55, y = y0 - u * y0 * .92 + (u > .7 ? (u - .7) * .6 * curl : 0); p.push([S(a + u * .5 * curl) * R, Math.max(.05, y), C(a + u * .5 * curl) * R]); } b.add(tube(p, [w, w * .85, w * .6, w * .35, .02], 40, 10), role); if (sucker) for (let i = 2; i < 8; i += 1.5) { const q = p[Math.floor(i)]; b.add(sph(w * .3, 8, 6), sucker, [q[0] * .97, q[1] - w * .4, q[2] * .97], null, [1, .5, 1]); } };
const squid = {
  k: 1, h: 2.2, x: 1.05, raise: 1.6, gape: .1,
  pal: { hide: { c: ['#ff9aa8', '#e0506a', '#7a1a34'], r: .3 }, hide2: { c: '#ffd8e0', r: .35 }, mane: { c: '#6a1a34', r: .5 }, mane2: { c: '#ffc0d0', r: .4 }, bone: { c: '#fff0d8', r: .4 } },
  piv: { head: [0, 1.4, 0], armL: [.3, .85, .25], armR: [-.3, .85, .25], jaw: [0, 1.2, .4] },
  vars: {
    zilla: { k: 1.3, dress: 'zilla', pal: { hide: { c: ['#7ae0d0', '#2a9a8a', '#0e4a44'], r: .3 }, hide2: { c: '#d0fff4', r: .35 }, mane: { c: '#0e3a34', r: .5 }, mane2: { c: '#a8fff0', r: .4 } } },
    face: { k: .8, dress: 'face', pal: { hide: { c: ['#f0dcc8', '#c8a888', '#7a5a44'], r: .4 }, hide2: { c: '#ffeedd', r: .4 }, mane2: { c: '#e8a0a0', r: .4 } } },
    horror: { k: 1.1, dress: 'eyes', pal: { hide: { c: ['#8ab86a', '#4a7a3a', '#1a3a1a'], r: .35 }, hide2: { c: '#c8e8a8', r: .4 }, mane: { c: '#1a2a14', r: .5 }, mane2: { c: '#e8ffa0', r: .4 } } },
    thing: { dress: 'sign', pal: { hide: { c: ['#b89ae8', '#7a5ab8', '#3a2468'], r: .35 }, hide2: { c: '#e8d8ff', r: .4 }, mane: { c: '#2a1a48', r: .5 }, mane2: { c: '#ffd0f0', r: .4 }, paper: { c: '#fff8e8', r: .9 } } },
    demon: { k: 1.15, dress: 'horns', pal: { hide: { c: ['#ff7a5a', '#d02a2a', '#5a0a14'], r: .35 }, hide2: { c: '#ffc0a0', r: .4 }, mane: { c: '#3a0a10', r: .5 }, mane2: { c: '#ffb070', r: .4 }, gemB: { c: ['#fffbd0', '#ffe14a', '#ffb01e'], r: .2, e: '#8a5a00' } } },
  },
  skin() { const k = new Skin(.14); k.ball([0, 1.55, -.05], [.5, .66, .48], HEAD, .12).ball([0, 1.0, .02], [.46, .32, .44], 0, .16); return [[k, 'hide']]; },
  make(m, k, b, W) {
    const d = W.dress, c = [0, 1.3, .1], core = k.core;
    const B = m.part('body', [0, .8, 0], b => { for (let i = 0; i < 6; i++) { const a = rad(120 + i * 24); tent(b, a, .28, .9, 1.1, 'hide', 'mane2', i % 2 ? 1 : -1, .15); } });
    m.part('head', m.piv.head, b => {
      const big = d === 'eyes' ? .09 : .14; b.both(() => { const p = k.ray([c, dirOf(26, 14)], -.04); toonEye(b, p, [-4, 20], big, { lid: 24, tilt: 22, brow: 'mane', slit: .35 }); });
      if (d === 'eyes') for (const [a, e, r] of [[0, 42, .1], [-40, 36, .07], [40, 34, .07], [12, 58, .06], [-14, 60, .06], [0, 2, .06]]) { const p = k.ray([c, dirOf(a, e)], -.03); toonEye(b, p, [-e * .6, a], r, { lid: 14, tilt: 0, brow: null, slit: .4 }); }
      if (d === 'face') k.patch(b, 'mane2', round([0, 1.0, .02], [0, -1, .3], rad(30)), { n: 4, m: 24, wrap: true, lift: .01 }); else mouth(k, b, [0, 1.12, .1], { A: 40, e: -10, H: 8, bend: 14, up: [[.2, .1], [.35, .08], [.5, .08], [.65, .08], [.8, .1]], down: [[.3, .08], [.7, .08]], tongue: .4, lip: 'mane', lipR: .016 });
      for (const [a, e, r] of [[60, 40, 8], [-70, 50, 7], [150, 30, 9], [200, 60, 6], [110, 70, 6]]) dot(k, b, 'hide2', [0, 1.55, -.05], dirOf(a, e), rad(r));
      if (d === 'zilla') for (let i = 0; i < 7; i++) { const e = 80 - i * 18; const p = k.ray([[0, 1.55, -.05], dirOf(180, e)], -.02); b.add(warp(cone(.12 - i * .008, .3, 6), q => { q.x *= .35; }), 'mane2', p, [rad(90 - e) * -1 + rad(-10), 0, 0]); }
      if (d === 'horns') b.both(() => horn(b, [[.22, 2.05, .02], [.42, 2.28, 0], [.5, 2.5, .1], [.42, 2.68, .2]], [.11, .09, .06, .008], 'bone', 2));
      if (d === 'sign') b.at([0, 2.35, 0], [0, 0, rad(4)], () => { b.add(cyl(.03, .03, .4, 10), 'wood', [0, -.15, 0]); b.add(box(.9, .34, .05, .03), 'paper', [0, .14, 0]); for (let i = 0; i < 3; i++) b.add(box(.66 - i * .12, .03, .01, .005), 'black', [-.06 * i, .24 - i * .09, .03]); });
    }, B);
    for (const s of [1, -1]) m.part(s > 0 ? 'armL' : 'armR', m.piv[s > 0 ? 'armL' : 'armR'], b => tent(b, rad(s * 40), .3, .9, 1.0, 'hide', 'mane2', s, .16), B);
  },
};

// coisas feitas, não nascidas: Golem de Pedra, Golem de Goma, Armadura Vazia, Hidrante e o Gazebo
const golem = {
  k: 1, h: 2.3, x: 1.05, raise: 1.8, gape: .06,
  pal: { hide: { c: ['#b8b0a8', '#80786e', '#3e3832'], r: .95 }, hide2: { c: '#d0c8be', r: .95 }, mane: { c: '#2a2420', r: .9 }, leaf: { c: ['#9ad86a', '#4a9a34', '#1e5a1a'], r: .8 }, glow: { c: '#9ae8ff', r: .3, e: '#20a8ff' } },
  piv: { head: [0, 1.7, .05], armL: [.55, 1.55, 0], armR: [-.55, 1.55, 0], legL: [.25, .6, 0], legR: [-.25, .6, 0], jaw: [0, 1.7, .3] },
  vars: {
    stone: { shape: 'rock', dress: 'moss' }, gummi: { shape: 'rock', k: .8, dress: 'gummi', pal: { hide: { c: ['#ff9aa0', '#f03a50', '#8a0a24'], r: .12 }, hide2: { c: '#ffd0d8', r: .15 }, mane: { c: '#6a0a1a', r: .3 } } },
    suit: { shape: 'armor', pal: { hide: { c: ['#e0e8f4', '#9aa8bc', '#4a5468'], r: .3, m: .85 }, hide2: { c: '#c8d4e4', r: .3, m: .85 }, mane: { c: '#0e0c14', r: .5 }, cloth1: { c: '#a83a34', r: .8 } } },
    hydrant: { shape: 'hydrant', k: .95, pal: { hide: { c: ['#ff6a5a', '#d82a24', '#6a0a0a'], r: .35, m: .3 }, hide2: { c: '#ffd84a', r: .35, m: .3 }, mane: { c: '#3a0a0a', r: .5 } } },
    gazebo: { shape: 'gazebo', k: 1.1, h: 2.8, pal: { hide: { c: ['#ffffff', '#e8e0d4', '#a89e90'], r: .7 }, hide2: { c: '#d84a3a', r: .7 }, wood: { c: ['#c8945a', '#8a5a2e', '#4a2e14'], r: .9 }, mane: { c: '#3a2418', r: .8 } } },
  },
  skin(W) {
    const sh = W.shape || 'rock', k = new Skin(sh === 'rock' ? .08 : .12);
    if (sh === 'rock') { k.box([0, 1.15, 0], [.52, .5, .4], .16, 0, .12).box([0, 1.72, .08], [.3, .26, .28], .12, HEAD, .08).box([0, .66, 0], [.4, .16, .3], .1, 0, .1);
      k.loose(() => k.pair(s => { k.box([s * .68, 1.45, 0], [.2, .17, .19], .08, arm(s), .06).box([s * .74, 1.08, .06], [.17, .24, .17], .07, arm(s), .05).box([s * .76, .72, .12], [.21, .15, .2], .08, arm(s), .05); k.box([s * .26, .38, 0], [.17, .26, .18], .08, leg(s), .06); k.box([s * .27, .09, .06], [.19, .09, .24], .06, leg(s), .05); (k.tips ||= []).push({ p: [s * .76, .58, .3], d: [0, -.6, .8], r: .05, j: arm(s) }); })); }
    if (sh === 'armor') { k.ball([0, 1.2, .02], [.42, .42, .32], 0, .1).ball([0, .8, 0], [.32, .14, .24], 0, .1).limb([[0, 1.62, .04], [0, 1.9, .04]], [.25, .25], HEAD, .06);
      k.loose(() => k.pair(s => { k.ball([s * .48, 1.48, 0], [.2, .17, .18], arm(s), .06).limb([[s * .5, 1.42, 0], [s * .6, 1.08, .06], [s * .6, .8, .2]], [.11, .1, .09], arm(s), .05); hand(k, [s * .6, .74, .26], .1, arm(s), [0, -.4, .9], s); k.limb([[s * .17, .72, 0], [s * .2, .42, .04], [s * .2, .12, 0]], [.14, .11, .1], leg(s), .06); foot(k, [s * .21, .08, .1], [.13, .07, .2], leg(s), 2); })); }
    if (sh === 'hydrant') { k.limb([[0, .1, 0], [0, 1.5, 0]], [.4, .36], 0, .04).ball([0, 1.6, 0], [.42, .28, .42], HEAD, .06); k.loose(() => k.pair(s => { k.limb([[s * .3, 1.0, 0], [s * .58, 1.0, .06]], [.15, .15], arm(s), .04); (k.tips ||= []).push({ p: [s * .58, 1.0, .06], d: [s, 0, 0], r: .001, j: arm(s) }); })); }
    if (sh === 'gazebo') { k.box([0, .12, 0], [.9, .12, .9], .06, 0, .02); k.prim((x, y, z) => { const r = Math.max(Math.abs(x), Math.abs(z), (Math.abs(x) + Math.abs(z)) * .72); return Math.max(r - (1.1 - (y - 1.9) * 1.3), 1.9 - y, y - 2.75); }, [-1.2, 1.85, -1.2], [1.2, 2.8, 1.2], HEAD, .03); }
    return [[k, 'hide']];
  },
  make(m, k, b, W) {
    const sh = W.shape || 'rock', d = W.dress, core = k.core;
    const B = m.part('body', [0, .8, 0], b => {
      if (d === 'moss') for (const [x, y, z, r] of [[.3, 1.62, .1, .1], [-.38, 1.5, -.2, .12], [.1, 1.62, -.25, .09], [-.2, .82, .3, .08]]) b.add(warp(sph(r, 12, 8), q => { q.y *= .45; }), 'leaf', [x, y, z]);
      if (d === 'moss') for (const [y, a] of [[1.3, 30], [1.0, -40], [.75, 160]]) { const p = core.ray([[0, y, 0], dirOf(a, 0)], -.004); b.add(warp(box(.18, .015, .02, .005), q => q), 'mane', p, [0, rad(a), rad(30)]); }
      if (sh === 'armor') { core.patch(b, 'hide2', (u, v) => [[0, 1.0 + u * .4, 0], dirOf(v * 70 - 35, 0)], { n: 4, m: 8, lift: .03, crease: 40, rim: 'cloth1', rimR: .02 }); b.add(warp(tor(.33, .05, 30, 8), q => { q.z *= .78; }), 'cloth1', [0, .86, 0]); b.add(box(.1, .1, .05, .02), 'gold', [0, .86, .27]); }
      if (sh === 'hydrant') { for (const y of [.18, 1.42]) b.add(cyl(.46, .46, .1, 30, .02), 'hide2', [0, y, 0]); for (const s of [1, -1]) b.add(cyl(.12, .12, .06, 6, .01), 'hide2', [s * .6, 1.0, .06], [0, 0, PI / 2]); b.add(cyl(.16, .17, .05, 24, .01), 'hide2', [0, .95, .38], [PI / 2, 0, 0]); }
      if (sh === 'gazebo') { for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + PI / 8; b.add(cyl(.05, .06, 1.7, 10), 'wood', [S(a) * .85, 1.08, C(a) * .85]); if (i > 1 && i < 7) for (const y of [.5, .7]) b.add(box(.58, .035, .035, .01), 'hide', [S(a + PI / 8) * .79, y, C(a + PI / 8) * .79], [0, a + PI / 8, 0]); } b.add(cyl(.98, .98, .06, 8), 'wood', [0, 1.9, 0], [0, PI / 8, 0]); }
    });
    m.part('head', m.piv.head, b => {
      if (sh === 'rock') { const c = [0, 1.72, .08]; b.both(() => { const p = k.ray([c, dirOf(24, 6)], -.04); toonEye(b, p, [-4, 16], .085, { lid: d === 'moss' ? 46 : 18, tilt: d === 'moss' ? 6 : 18, brow: d === 'gummi' ? null : 'mane', skin: 'hide' }); }); mouth(k, b, c, { A: 30, e: -18, H: 5, bend: d === 'gummi' ? 18 : 6, lip: 'mane', lipR: .012 }); }
      if (sh === 'armor') { const c = [0, 1.76, .04]; k.patch(b, 'mane', (u, v) => [c, dirOf((v * 2 - 1) * 40, -6 + u * 14)], { n: 3, m: 16, lift: .004, crease: 70 }); b.both(() => { const p = k.ray([c, dirOf(16, 2)], -.004); b.add(sph(.04, 12, 8), 'glow', p, null, [1.4, .7, .6]); }); b.add(warp(cone(.06, .5, 10), q => { q.x *= .3; q.z -= q.y * q.y * .9; }), 'cloth1', [0, 2.18, -.05], [rad(-30), 0, 0]); b.add(box(.04, .3, .5, .02), 'hide2', [0, 1.98, 0]); }
      if (sh === 'hydrant') { const c = [0, 1.25, 0]; b.both(() => { const p = k.ray([c, dirOf(22, 12)], -.04); toonEye(b, p, [-6, 18], .1, { lid: 22, tilt: 22, brow: 'mane', skin: 'hide' }); }); mouth(k, b, c, { A: 30, e: -6, H: 5, bend: 10, up: [[.3, .06], [.7, .06]], lip: 'mane', lipR: .012 }); b.add(cyl(.08, .1, .12, 12), 'hide2', [0, 1.92, 0]); }
      if (sh === 'gazebo') { const c = [0, 2.1, 0]; b.both(() => { const p = k.ray([c, dirOf(20, 4)], -.04); toonEye(b, p, [-2, 14], .14, { lid: 26, tilt: 26, brow: 'mane', skin: 'hide' }); }); mouth(k, b, [0, 2.12, 0], { A: 30, e: -6, H: 4, bend: -10, up: [[.3, .07], [.5, .07], [.7, .07]], lip: 'mane', lipR: .014 }); b.add(sph(.08, 12, 10), 'hide2', [0, 2.82, 0]); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.strap(b, 'hide2', [[[0, 2.05, 0], [S(a), -.7, C(a)]], [[0, 2.5, 0], [S(a), .15, C(a)]], [[0, 2.85, 0], [S(a) * .1, 1, C(a) * .1]]], .025); } }
    }, B);
    if (sh === 'armor') m.part('armR', m.piv.armR, b => b.at([-.6, .7, .32], [rad(24), 0, rad(8)], () => { b.add(cyl(.03, .03, .22, 10), 'leatherD'); b.add(box(.24, .04, .06, .015), 'steelD', [0, .12, 0]); b.add(plate([[-.06, .14], [.06, .14], [.05, .95], [0, 1.06], [-.05, .95]], .03, .012), 'steel'); }), B);
    if (k.tips) claws(m, k, sh === 'rock' ? 'hide2' : 'hide2', sh === 'hydrant' ? .01 : .4);
  },
};

// gente das cartas: o mesmo boneco (cabeça grande, roupa por cima) com chapéu, cabelo e o que leva na mão
const P = (c, r = .85, o = {}) => ({ c, r, ...o });
const folk = {
  k: 1, h: 2.1, x: .95, raise: 1.7, gape: .1,
  pal: { hide: P(['#ffd9b8', '#f0b48a', '#a8704a'], .6), hide2: P('#ffe8d4', .6), mane: P('#4a2a1a', .8), cloth1: P('#3a5a9a'), cloth2: P('#3a3a4a'), cloth3: P('#f4efe4'), nose: P('#ff3a3a', .3), glow: P('#ffe07a', .3, { e: '#ffb020' }) },
  piv: { head: [0, 1.42, .02], armL: [.26, 1.28, 0], armR: [-.26, 1.28, 0], legL: [.12, .8, 0], legR: [-.12, .8, 0], jaw: [0, 1.5, .1] },
  vars: {
    leper: { k: .8, hat: 'top', beard: 'red', spots: 1, hold: 'pot', pal: { hide: P(['#e4e6b8', '#bfc488', '#7a8050'], .7), hide2: P('#a8ae6a', .8), cloth1: P('#2e8a3a'), cloth2: P('#1e5a26'), mane: P('#e0661e', .8), cloth3: P('#1e5a26') } },
    geek: { glasses: 1, hair: 'part', shriek: 1, tie: 'pocket', pal: { cloth1: P('#f2f0e6'), cloth2: P('#7a6a4a'), mane: P('#2a1c14', .8), cloth3: P('#3a6ad8') } },
    lawyer: { hair: 'slick', tie: 'tie', hold: 'case', grin: 1, pal: { cloth1: P('#2e3038', .7), cloth2: P('#2e3038', .7), cloth3: P('#c8202a', .5), mane: P('#1a1a1e', .4) } },
    amazon: { fem: 1, k: 1.08, hair: 'tail', skirt: 'strips', hold: 'spear', pal: { hide: P(['#e8b088', '#c07a50', '#7a4628'], .6), cloth1: P('#b87a3a', .45, { m: .6 }), cloth2: P('#8a5228', .8), mane: P('#2a140a', .7) } },
    salesman: { fat: 1, hair: 'comb', tie: 'tie', hold: 'case', grin: 1, pal: { cloth1: P('#c89a3a'), cloth2: P('#6a4a2a'), cloth3: P('#3a7a4a', .5), mane: P('#6a5a4a', .8) } },
    moon: { fem: 1, hair: 'long', tiara: 1, skirt: 'long', hold: 'bow', pal: { hide: P(['#f0eaff', '#c8bce8', '#8a7aac'], .5), cloth1: P('#e8ecf8', .4, { m: .5 }), cloth2: P('#9aa4d8', .6), mane: P('#f4f6ff', .5), glow: P('#cfe0ff', .3, { e: '#6a9aff' }) } },
    cat: { fem: 1, hair: 'bob', ears: 'cat', tail: 1, skirt: 'short', pal: { cloth1: P('#e85a8a'), cloth2: P('#3a2a3a'), mane: P('#e8862e', .8) } },
    santa: { boot: 'black', fat: 1, hat: 'santa', beard: 'white', belt: 1, pal: { cloth1: P('#c81e26'), cloth2: P('#c81e26'), cloth3: P('#ffffff', .95), mane: P('#f4f2ee', .9) } },
    clown: { hair: 'tufts', nose: 'red', ruff: 1, face: 'clown', grin: 1, big: 1, pal: { hide: P(['#ffffff', '#ecebf2', '#a8a6b8'], .5), cloth1: P('#f0c81e'), cloth2: P('#7a2ac8'), cloth3: P('#2ab84a'), mane: P('#ff3a2a', .8) } },
    judge: { boot: 'black', helmet: 1, badge: 1, belt: 1, hold: 'gun', frown: 1, k: 1.08, pal: { cloth1: P('#1e2a5a', .5), cloth2: P('#1e2a5a', .5), cloth3: P('#2a8a3a', .6) } },
    twit: { k: .85, hat: 'plume', stache: 'curl', hold: 'rapier', pal: { cloth1: P('#7a2a9a'), cloth2: P('#f0e8d8'), cloth3: P('#ffd84a', .6), mane: P('#c88a3a', .7) } },
    goth: { boot: 'black', hair: 'knot', ears: 'point', hold: 'sword', frown: 1, k: 1.05, pal: { hide: P(['#e8e4a0', '#b8b46a', '#6a6838'], .6), cloth1: P('#1a1a22', .6), cloth2: P('#2a1a2e', .7), cloth3: P('#8a2ac8', .6), mane: P('#14101a', .5) } },
    yahoo: { hat: 'crown', hair: 'curls', ruff: 1, chin: 1, pal: { cloth1: P('#2a3aa8', .7), cloth2: P('#f4f0e8'), cloth3: P('#f4f0e8'), mane: P('#f0d48a', .8) } },
    gangster: { hat: 'fedora', tie: 'tie', hold: 'gun', stache: 'thin', pal: { cloth1: P('#3a3a44', .7), cloth2: P('#3a3a44', .7), cloth3: P('#e8e0d0', .6), mane: P('#1a1410', .5) } },
    paladin: { fem: 1, fat: 1, hair: 'bun', glasses: 1, skirt: 'long', hold: 'mace', badge: 'cross', pal: { cloth1: P('#c8ced8', .35, { m: .8 }), cloth2: P('#7a4a9a'), mane: P('#c8c8cc', .8), cloth3: P('#f0b02e', .3, { m: .9 }) } },
    medusa: { fem: 1, hair: 'snakes', skirt: 'long', slit: .22, pal: { hide: P(['#b8e8a0', '#6ab45a', '#2e6a30'], .5), cloth1: P('#e8c04a', .4, { m: .6 }), cloth2: P('#2e7a5a', .7), mane: P('#4a9a3a', .5), cloth3: P('#e8c04a', .4, { m: .6 }), glow: P('#ffe84a', .3, { e: '#ffc000' }) } },
  },
  skin(W) {
    const f = W.fat ? 1 : 0, fe = W.fem ? 1 : 0, k = new Skin(.08), m = new Skin(.08), n = new Skin(.07), o = new Skin(.05);
    k.ball([0, 1.64, .02], [.3, .29, .28], HEAD, .08).ball([0, 1.52, .07], [.23, .15, .21], HEAD, .08).limb([[0, 1.28, 0], [0, 1.45, .01]], [.075, .075], 0, .04).ball([0, 1.1, 0], [.22 + .1 * f, .22, .16 + .1 * f], 0, .08);
    k.ball([0, 1.6, .29], W.nose === 'red' ? .001 : W.chin ? .07 : .055, HEAD, .04); if (W.chin) k.ball([0, 1.42, .16], [.13, .1, .12], HEAD, .06);
    k.pair(s => k.ball([s * .29, 1.6, 0], [.045, .075, .05], HEAD, .03));
    k.loose(() => k.pair(s => hand(k, [s * .41, .8, .15], .058, arm(s), [0, -.4, .9], s)));
    m.ball([0, 1.1, 0], [.26 + .13 * f, .27, .2 + .13 * f], 0, .1); if (f) m.ball([0, .98, .06], [.33, .25, .29], 0, .12); if (fe) m.pair(s => m.ball([s * .11, 1.2, .14], .1, 0, .06));
    m.pair(s => m.limb([[s * .24, 1.28, 0], [s * .38, 1.03, .02], [s * .41, .86, .12]], [.085, .07, .062], arm(s), .05));
    n.ball([0, .82, 0], [.22 + .07 * f, .14, .17 + .06 * f], 0, .08); n.pair(s => n.limb([[s * .12, .8, 0], [s * .14, .46, .02], [s * .14, .15, 0]], [.1, .085, .072], leg(s), .05));
    const sz = W.big ? 1.6 : 1; o.pair(s => { o.ball([s * .145, .14, .0], .075, leg(s), .03).ball([s * .15, .07, .07 * sz], [.085 * Math.min(sz, 1.3), .065, .14 * sz], leg(s), .04); });
    return [[k, 'hide'], [m, 'cloth1', .04], [n, fe && W.skirt !== 'strips' && W.skirt !== 'short' ? 'cloth2' : fe ? 'hide' : 'cloth2', .04], [o, W.big ? 'nose' : W.boot || 'leatherD', .03]];
  },
  make(m, k, b, W) {
    const c = [0, 1.64, .02], top = 1.93, fe = W.fem, f = W.fat ? 1 : 0;
    const B = m.part('body', [0, .8, 0], b => {
      const zf = .2 + .13 * f + (f ? .1 : 0);
      if (W.tie === 'tie') { b.add(warp(box(.18, .06, .04, .01), q => { q.x *= 1 - Math.abs(q.y) * 2; }), 'cloth3', [0, 1.34, .16 + .05 * f], [rad(-30), 0, 0]); b.add(plate([[-.035, 0], [.035, 0], [.06, -.26], [0, -.32], [-.06, -.26]], .02, .008), 'cloth3', [0, 1.33, .2 + .1 * f], [rad(-14 + f * 10), 0, 0]); b.add(plate([[0, 0], [.13, -.02], [.05, -.22]], .015, .006), 'cloth3', [.03, 1.37, .19 + .05 * f], [0, 0, rad(-10)]); b.add(plate([[0, 0], [-.13, -.02], [-.05, -.22]], .015, .006), 'cloth3', [-.03, 1.37, .19 + .05 * f], [0, 0, rad(10)]); }
      if (W.tie === 'pocket') { b.add(box(.1, .12, .02, .01), 'cloth3', [.1, 1.2, .25], [rad(-10), rad(14), 0]); for (const x of [.07, .1, .13]) b.add(cyl(.008, .008, .08, 6), x === .1 ? 'cloth3' : 'black', [x, 1.28, .25]); }
      if (W.belt) { b.add(warp(tor(.29 + .12 * f, .04, 36, 8), q => { q.z *= .74 + .14 * f; q.z += q.z > 0 ? .05 * f : 0; }), 'black', [0, .9 + .04 * f, .0]); b.add(box(.12, .09, .03, .015), 'gold', [0, .9 + .04 * f, .23 + .2 * f]); }
      if (W.badge) { if (W.badge === 'cross') { b.add(box(.06, .2, .02, .008), 'cloth3', [0, 1.14, .26 + .15 * f]); b.add(box(.16, .06, .02, .008), 'cloth3', [0, 1.18, .26 + .15 * f]); } else { b.add(warp(plate(Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, r = i % 2 ? .035 : .07; return [S(a) * r, C(a) * r]; }), .02, .006), q => q), 'gold', [.11, 1.2, .175], [rad(-8), rad(24), 0]); for (const s of [1, -1]) b.add(warp(sph(.13, 16, 10), q => { q.y *= .6; }), s > 0 ? 'gold' : 'cloth3', [s * .3, 1.33, 0]); } }
      if (W.ruff) b.add(warp(tor(.17, .07, 40, 10), q => { const a = Math.atan2(q.x, q.z); q.y *= 1 + .5 * S(a * 9); }), 'cloth3', [0, 1.33, .02]);
      if (fe && W.skirt === 'long') b.add(lathe([[.22 + .07 * f, .95], [.29 + .08 * f, .7], [.36 + .06 * f, .35], [.42, .08], [.38, .06], [.3, .34], [.24, .68], [.18, .92]], 40), 'cloth2');
      if (fe && W.skirt === 'short') b.add(lathe([[.23, .92], [.3, .72], [.33, .6], [.29, .6], [.24, .78], [.19, .9]], 36), 'cloth2');
      if (fe && W.skirt === 'strips') for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(box(.1, .26, .025, .01), i % 2 ? 'cloth2' : 'cloth1', [S(a) * .23, .74, C(a) * .19], [rad(8) * C(a), a, rad(-8) * S(a)]); }
      if (fe && W.skirt) b.add(warp(tor(.22, .035, 32, 8), q => { q.z *= .8; }), 'cloth1', [0, .92, 0]);
      if (W.tail) b.add(tube([[0, .86, -.16], [0, .7, -.4], [.12, .9, -.6], [.1, 1.2, -.62]], [.04, .035, .03, .022], 30, 8), 'mane');
    });
    // rosto: olhos, boca, cabelo, chapéu
    m.part('head', m.piv.head, b => {
      b.both(() => { const p = k.ray([c, dirOf(19, 6)], -.03); toonEye(b, p, [-4, 14], .072, { lid: W.frown ? 34 : 14, tilt: W.frown ? 22 : 6, slit: W.slit || .5, brow: W.helmet ? null : 'mane', skin: 'hide', browH: .26 }); });
      if (W.face === 'clown') { b.both(() => dot(k, b, 'cloth2', c, dirOf(19, 18), rad(7), { lift: .006 })); k.patch(b, 'nose', (u, v) => { const x = v * 2 - 1; return [c, dirOf(x * 40, -16 + 6 * x * x + (1 - 2 * u) * 10)]; }, { n: 3, m: 20, lift: .003, crease: 70 }); }
      if (!W.beard) mouth(k, b, c, W.shriek ? { A: 26, e: -20, H: 12, bend: 4, up: [[.42, .06], [.58, .06]], tongue: .5, lip: 'mane', lipR: .01 } : W.grin ? { A: 34, e: -16, H: 6, bend: 16, up: [[.3, .045], [.42, .045], [.58, .045], [.7, .045]], lip: 'mane', lipR: .01 } : { A: 22, e: -18, H: 3, bend: W.frown ? -10 : 10, lip: 'mane', lipR: .01 });
      if (W.nose === 'red') b.add(sph(.085, 18, 14), 'nose', [0, 1.6, .33]);
      if (W.spots) for (const [a, e, r] of [[-30, 30, 5], [36, 40, 4], [10, 50, 3], [-48, -2, 4], [52, 8, 3]]) dot(k, b, 'hide2', c, dirOf(a, e), rad(r), { lift: .006 });
      if (W.glasses) { b.both(() => { const p = k.ray([c, dirOf(19, 6)], .03); b.at(p, [0, rad(12), 0], () => b.add(tor(.085, .012, 24, 6), 'black', null, [PI / 2, 0, 0])); }); b.add(cyl(.01, .01, .1, 6), 'black', [0, 1.66, .31], [0, 0, PI / 2]); if (W.shriek) b.add(box(.04, .05, .03, .01), 'white', [0, 1.66, .31]); }
      if (W.ears === 'cat') b.both(() => b.add(warp(cone(.09, .2, 12), q => { q.z *= .5; }), 'mane', [.17, 1.92, -.02], [rad(-8), 0, rad(-22)]));
      if (W.ears === 'point') b.both(() => b.add(warp(cone(.045, .2, 10), q => { q.z *= .5; }), 'hide', [.32, 1.66, -.02], [0, 0, rad(-70)]));
      if (W.stache) b.both(() => b.add(tube(W.stache === 'curl' ? [[0, 1.55, .3], [.08, 1.54, .29], [.15, 1.57, .25], [.16, 1.61, .23]] : [[0, 1.555, .3], [.07, 1.55, .29], [.11, 1.54, .27]], W.stache === 'curl' ? [.02, .022, .016, .008] : [.012, .012, .006], 16, 6), 'mane'));
      if (W.stache === 'curl') b.add(cone(.04, .12, 10), 'mane', [0, 1.38, .22], [PI + rad(-20), 0, 0]);
      if (W.beard) { b.add(warp(sph(.27, 24, 16), q => { q.y *= q.y < 0 ? 1.4 : .5; q.z *= .62; }), 'mane', [0, 1.46, .17]); b.both(() => b.add(warp(sph(.09, 16, 10), q => { q.x *= 1.4; q.y *= .6; }), 'mane', [.08, 1.55, .3], [0, 0, rad(-14)])); }
      // cabelo: casca sobre o crânio com a franja na frente
      const cap = (role, front = 38, back = -10, lift = .02, side = 4) => k.patch(b, role, (u, v) => { const a = (v * 2 - 1) * 180, ca = C(rad(a)), e0 = ca > 0 ? side + (front - side) * ca ** 3 : side + (back - side) * ca * ca; return [c, dirOf(a, e0 + u * (90 - e0))]; }, { n: 8, m: 40, wrap: true, lift, crease: 40 });
      const h = W.hair; if (h && h !== 'snakes' && h !== 'tufts') cap('mane', h === 'part' ? 30 : h === 'comb' ? 60 : h === 'slick' ? 46 : 36, h === 'long' || h === 'tail' || h === 'bob' ? -40 : -6, h === 'curls' ? .04 : .02, h === 'comb' ? 30 : 8);
      if (h === 'comb') for (let i = 0; i < 4; i++) b.add(tube([[.22, 1.84 - i * .02, .1 - i * .06], [0, 1.95, .08 - i * .06], [-.2, 1.86 - i * .02, .06 - i * .06]], .008, 12, 5), 'mane');
      if (h === 'long') { b.add(warp(lathe([[.26, 1.86], [.31, 1.5], [.33, 1.05], [.28, 1.0], [.27, 1.5], [.22, 1.85]], 40, -PI * .62, PI * 1.24), q => { q.z = q.z * .9 - .06; }), 'mane', [0, 0, 0], [0, PI, 0]); }
      if (h === 'bob') b.add(warp(lathe([[.3, 1.82], [.335, 1.6], [.32, 1.42], [.28, 1.44], [.3, 1.6], [.27, 1.8]], 40, -PI * .6, PI * 1.2), q => { q.z -= .02; }), 'mane', [0, 0, 0], [0, PI, 0]);
      if (h === 'tail') { b.add(sph(.08, 14, 10), 'mane', [0, 1.82, -.27]); b.add(tube([[0, 1.82, -.3], [0, 1.6, -.42], [0, 1.25, -.36], [0, 1.05, -.3]], [.07, .075, .055, .02], 24, 10), 'mane'); }
      if (h === 'bun') { b.add(sph(.13, 18, 14), 'mane', [0, 1.88, -.2]); b.add(tor(.11, .015, 18, 6), 'cloth2', [0, 1.84, -.17], [rad(50), 0, 0]); }
      if (h === 'knot') { b.add(sph(.09, 14, 10), 'mane', [0, 1.98, -.06]); b.add(tube([[0, 2.0, -.08], [0, 1.95, -.3], [0, 1.6, -.4], [0, 1.3, -.36]], [.05, .05, .04, .015], 24, 8), 'mane'); }
      if (h === 'curls') b.both(() => { for (const [y, z] of [[1.6, -.06], [1.44, -.04], [1.3, -.02]]) b.add(sph(.08, 12, 10), 'mane', [.3, y, z]); });
      if (h === 'tufts') b.both(() => { for (const [y, z] of [[1.78, -.02], [1.68, -.12], [1.86, -.14]]) b.add(sph(.11, 14, 10), 'mane', [.3, y, z]); });
      if (h === 'snakes') for (let i = 0; i < 11; i++) { const a = rad(-150 + i * 30), e = i % 2 ? 50 : 26, d = dirOf(a / rad(1), e), p = [c[0] + d[0] * .27, c[1] + d[1] * .27, c[2] + d[2] * .27], q = [p[0] + d[0] * .22, p[1] + d[1] * .22 + .14, p[2] + d[2] * .22], r = [q[0] + d[0] * .1, q[1] + .02, q[2] + d[2] * .1 + .06]; b.add(tube([p, q, r], [.045, .036, .028], 18, 8), 'mane'); b.add(warp(sph(.045, 12, 8), w => { w.z *= 1.5; }), 'mane', r, [0, Math.atan2(d[0], d[2]) * .3, 0]); b.add(sph(.011, 6, 4), 'black', [r[0] + .025, r[1] + .02, r[2] + .03]); b.add(sph(.011, 6, 4), 'black', [r[0] - .025, r[1] + .02, r[2] + .03]); }
      // chapéus
      const hat = W.hat; if (hat === 'top') { b.at([0, top - .04, 0], [rad(-6), 0, rad(8)], () => { b.add(cyl(.34, .34, .03, 32, .01), 'cloth1'); b.add(cyl(.2, .22, .34, 30, .02), 'cloth1', [0, .18, 0]); b.add(cyl(.225, .225, .07, 30, .01), 'black', [0, .06, 0]); b.add(box(.1, .09, .03, .01), 'gold', [0, .06, .22]); b.add(box(.05, .045, .04, .006), 'cloth1', [0, .06, .225]); }); }
      if (hat === 'santa') { b.add(warp(tor(.27, .06, 32, 10), q => { q.z *= .95; }), 'cloth3', [0, top - .08, .0], [rad(-8), 0, 0]); b.add(tube([[0, top - .06, 0], [0, top + .14, -.04], [-.06, top + .26, -.16], [-.18, top + .18, -.3]], [.26, .18, .1, .03], 24, 20), 'cloth1'); b.add(sph(.08, 14, 10), 'cloth3', [-.2, top + .15, -.32]); }
      if (hat === 'plume') { b.at([0, top - .06, 0], [rad(-8), 0, rad(-10)], () => { b.add(warp(cyl(.46, .46, .02, 36, .01), q => { if (q.x > .1) q.y += (q.x - .1) * .5; }), 'cloth1'); b.add(cyl(.2, .23, .14, 28, .03), 'cloth1', [0, .08, 0]); b.add(cyl(.235, .235, .04, 28, .01), 'cloth3', [0, .03, 0]); b.add(warp(plate([[0, 0], ['q', .2, .1, .12, .55], ['q', .02, .3, 0, 0]], .02, .008), q => { q.z += q.y * q.y * .2; }), 'cloth3', [.16, .08, -.06], [0, rad(-20), rad(-30)]); }); }
      if (hat === 'crown') crown(b, { R: .2, y: top - .04, h: .14, n: 5, tilt: rad(-6) });
      if (hat === 'fedora') b.at([0, top - .05, 0], [rad(-6), 0, rad(6)], () => { b.add(warp(cyl(.42, .42, .02, 36, .01), q => { q.y += Math.abs(q.x) > .25 ? (Math.abs(q.x) - .25) * .3 : 0; q.y -= q.z > .2 ? (q.z - .2) * .3 : 0; }), 'cloth1'); b.add(warp(cyl(.21, .24, .2, 28, .04), q => { if (q.y > .05) q.x *= 1 - Math.max(0, -q.z) * 0; q.y -= Math.abs(q.x) < .06 && q.y > .08 ? .04 : 0; }), 'cloth1', [0, .1, 0]); b.add(cyl(.245, .245, .05, 28, .01), 'black', [0, .04, 0]); });
      if (W.tiara) { b.add(warp(tor(.26, .014, 32, 6), q => { q.z *= .95; }), 'cloth1', [0, 1.84, .02], [rad(-18), 0, 0]); b.add(warp(tor(.08, .02, 20, 6, PI * 1.3), q => q), 'glow', [0, 1.94, .26], [0, 0, PI * .85]); }
      if (W.helmet) { b.add(warp(sph(.33, 28, 18), q => { q.y = q.y < 0 ? q.y * .1 : q.y * 1.05; }), 'cloth1', [0, 1.66, .0]); b.add(warp(box(.5, .1, .1, .04), q => { q.z += -q.x * q.x * 1.4; }), 'black', [0, 1.68, .27]); b.add(box(.1, .2, .1, .03), 'gold', [0, 1.95, .1]); b.both(() => b.add(cyl(.09, .09, .06, 18), 'gold', [.31, 1.66, 0], [0, 0, PI / 2])); }
    }, B);
    m.part('jaw', m.piv.jaw, null, m.J.head);
    // o que leva na mão direita
    const hold = W.hold; m.part('armR', m.piv.armR, b => b.at([-.42, .78, .2], [rad(20), 0, rad(8)], () => {
      if (hold === 'case') { b.add(box(.36, .26, .09, .02), 'leatherD', [0, -.18, 0]); b.add(tor(.05, .013, 14, 6, PI), 'black', [0, -.04, 0], [PI / 2, 0, 0]); b.add(box(.04, .03, .1, .006), 'gold', [.12, -.07, 0]); b.add(box(.04, .03, .1, .006), 'gold', [-.12, -.07, 0]); }
      if (hold === 'spear') { b.add(cyl(.022, .022, 2.0, 10), 'wood', [0, .3, 0]); b.add(warp(cone(.055, .26, 10), q => { q.z *= .35; }), 'gold', [0, 1.42, 0]); b.add(tor(.03, .012, 12, 6), 'gold', [0, 1.28, 0], [PI / 2, 0, 0]); }
      if (hold === 'rapier') { b.add(cyl(.025, .025, .12, 10), 'leatherD'); b.add(warp(tor(.07, .01, 18, 6, PI), q => q), 'gold', [0, .04, .0], [0, PI / 2, 0]); b.add(cyl(.006, .012, .9, 8), 'steel', [0, .52, 0]); }
      if (hold === 'sword') { b.add(cyl(.03, .03, .2, 10), 'leatherD'); b.add(box(.26, .04, .05, .015), 'steelD', [0, .1, 0]); b.add(warp(plate([[-.05, .12], [.05, .12], ['q', .14, .5, .02, .9], ['q', -.02, .55, -.05, .12]], .02, .01), q => q), 'cloth3'); }
      if (hold === 'mace') { b.add(cyl(.028, .028, .6, 10), 'woodD', [0, .2, 0]); b.add(sph(.1, 16, 12), 'steel', [0, .55, 0]); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.add(cone(.03, .1, 8), 'steel', [S(a) * .1, .55, C(a) * .1], [C(a) * PI / 2, 0, -S(a) * PI / 2]); } }
      if (hold === 'gun') { b.add(box(.06, .14, .05, .015), 'woodD', [0, -.02, -.02], [rad(-20), 0, 0]); b.add(box(.07, .08, .4, .02), 'steelD', [0, .06, .14]); b.add(cyl(.018, .018, .3, 10), 'black', [0, .07, .46], [PI / 2, 0, 0]); if (W.hat === 'fedora') b.add(cyl(.09, .09, .05, 20), 'black', [0, -.02, .16], [0, 0, PI / 2]); }
      if (hold === 'pot') { b.add(lathe([[.0, -.24], [.13, -.22], [.17, -.12], [.15, 0], [.12, .01], [.12, .0]], 24), 'black', [0, -.02, 0]); b.add(warp(sph(.12, 16, 10), q => { q.y *= .4; }), 'gold', [0, .0, 0]); b.add(tor(.13, .01, 18, 6, PI), 'black', [0, .02, 0], [PI / 2, 0, 0]); }
      if (hold === 'bow') { b.add(warp(tor(.5, .02, 30, 6, PI * .9), q => q), 'cloth1', [.0, .2, -.02], [0, PI / 2, PI / 2 + PI * .05]); b.add(cyl(.004, .004, .98, 4), 'white', [0, .2, -.02]); }
    }), B);
  },
};

// variantes de cor e tamanho para as famílias antigas (a forma é a mesma; só pele, pelo e porte mudam)
const H = (c, r = .6, o = {}) => ({ c, r, ...o });
export const OLD_VARS = {
  goblin: { lame: { k: .85 }, orc: { k: 1.12, pal: { hide: H('#7a9a5a'), hide2: H('#b8c88a'), mane: H('#2a1e14', .8) } }, kobold: { k: .8, pal: { hide: H('#d06a3a'), hide2: H('#f0b07a'), mane: H('#5a2010', .8) } } },
  slime: { cube: { pal: { hide: H(['#e6fcff', '#9ae4f0', '#3aa8c0'], .15), hide2: H('#d8f8ff', .15), mane: H('#2a7a9a', .3) } }, germ: { k: .8, pal: { hide: H(['#ffb8f0', '#d86ad0', '#7a2a8a'], .25), hide2: H('#ffd8f8', .2), mane: H('#5a1a6a', .3) } }, snot: { k: 1.2, pal: { hide: H(['#f0f8a0', '#c8d84a', '#7a8a1e'], .15), hide2: H('#f4fcc8', .15), mane: H('#5a6a14', .3) } }, grape: { pal: { hide: H(['#d8a8ff', '#8a3ad0', '#3a0a6a'], .12), hide2: H('#e8ccff', .15), mane: H('#2a0a4a', .3) } } },
  ogre: { troll: { pal: { hide: H('#7aa07a'), hide2: H('#c0d8b0'), mane: H('#2a3a2a', .8) } }, gm: { pal: { hide: H('#c8a07a'), hide2: H('#f0d8b8'), mane: H('#4a2a1a', .8) } }, sea: { pal: { hide: H('#5a9aa0'), hide2: H('#a8d8d0'), mane: H('#1a4a4a', .8) } } },
  yeti: { bigfoot: { pal: { hide: H(['#c8946a', '#8a5a34', '#4a2a14'], .9), hide2: H('#d8b08a', .7), mane: H('#3a1e0e', .8) } }, frost: { k: 1.1, pal: { hide: H(['#f0f8ff', '#b8d8f4', '#6a94c8'], .7), hide2: H('#9ad0f0', .4), mane: H('#2a5a9a', .6) } } },
  demon: { tongue: { pal: { hide: H('#c83a7a'), hide2: H('#f08ab0'), mane: H('#3a0a2a', .7) } }, bull: { k: 1.1, pal: { hide: H('#8a2a1e'), hide2: H('#d86a3a'), mane: H('#1a0a0a', .7) } }, lust: { pal: { hide: H('#e85aa8'), hide2: H('#ffb0d8'), mane: H('#5a0a3a', .7) } }, kali: { k: 1.1, pal: { hide: H('#3a5ac8'), hide2: H('#8aa8f0'), mane: H('#0a0a2a', .6) } }, storm: { k: 1.1, pal: { hide: H('#6a7a9a'), hide2: H('#b8c8e0'), mane: H('#1a2a4a', .6) } } },
  dragon: { plutonium: { k: 1.08, pal: { hide: H('#7ad83a', .45), hide2: H('#e8ff8a', .5), mane: H('#1e5a14', .6), glow: H('#d8ff6a', .3, { e: '#8aff20' }) } }, jabber: { pal: { hide: H('#8a5aa8', .5), hide2: H('#e0c0f0', .55), mane: H('#3a1a4a', .6) } } },
  shroom: { fungus: { k: 1.15, pal: { mane: H('#6a8a3a', .8) } } },
};

// a pele só muda com o corpo (gordo, mulher, saia, sapato de palhaço, queixo): o resto é roupa por cima
for (const W of Object.values(folk.vars)) W.shape = [W.fat && 'gordo', W.fem && 'mulher', W.fem && W.skirt, W.big && 'palhaço', W.chin && 'queixo', W.boot].filter(Boolean).join('-') || undefined;
export const MORE = { undead, critter, bird, bug, plant, floater, squid, golem, folk };
export const MORE_NAMES = { undead: 'Morto-Vivo', critter: 'Fera', bird: 'Ave', bug: 'Bicho', plant: 'Planta', floater: 'Assombração', squid: 'Tentáculos', golem: 'Golem', folk: 'Gente' };
