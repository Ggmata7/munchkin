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
    bones: {}, hand: { pal: { hide: { c: ['#e6e8c0', '#b8c48a', '#6f7a48'], r: .6 }, glow: { c: '#ffe07a', r: .3, e: '#ffb020' } } },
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

export const MORE = { undead };
export const MORE_NAMES = { undead: 'Morto-Vivo' };
