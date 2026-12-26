// Peças soltas: seguidor com mochila, amuleto, dado, moeda, bandeja e moedas que voam.
import * as THREE from 'three'; import { Hero } from './hero.js'; import { Atlas, heroMaterial } from './atlas.js'; import { palette, tierOf } from './gear.js'; import { Lib } from './lib.js';
import { Build, box, sph, cyl, cone, tor, ring, lathe, gem, plate, tube, warp, sheet, star, mirror, TAU, PI, rad } from './geo.js'; import { crown, gemSet, EMBLEM, feather } from './parts.js'; import { roles } from './classes.js';
const S = Math.sin, C = Math.cos;
const G = (p = {}) => ({ ...palette('warrior', 5, 'human'), ...p });
const solid = (pal, fn) => { const b = new Build(); fn(b); const at = new Atlas().paint(pal), mat = heroMaterial(at), m = new THREE.Mesh(b.geo(), mat); m.castShadow = m.receiveShadow = true; m.userData.free = () => { m.geometry.dispose(); at.dispose(); mat.dispose(); }; return m; };

/* ---------- seguidor: escudeiro com mochila que cresce com o grau ---------- */
export class Squire extends Hero {
  constructor(b, master) {
    super(); const t = this.tier = tierOf(b), R = roles(master.classes), cls = R.body;
    this.set({ races: ['halfling'], classes: ['bard'], gender: master.gender === 'F' ? 'M' : 'F', slots: { armor: { b: [0, 1, 1, 5, 10, 10, 15, 15][t], on: true }, boots: { b: t > 1 ? b : 0, on: true } } });
    this.pack = solid({ ...palette(cls, Math.max(t, 2), master.races[0], R.mix('hireling')), saddle: '#7a4a2c' }, b => {
      const k = 1 + t * .05; b.at([0, .83, -.45], null, k, () => {
        b.add(warp(box(.62, .6, .34, .1, 5), p => { p.x *= 1 - p.y * .18; }), 'saddle'); b.add(warp(box(.64, .2, .38, .08, 4), p => { p.z -= p.y * .1; }), 'leatherD', [0, .26, -.02]); for (const x of [-.16, .16]) { b.add(box(.06, .3, .05, .015), 'leatherD', [x, .06, -.18]); b.add(box(.085, .07, .03, .012), 'gold', [x, .0, -.2]); }
        b.add(cyl(.115, .115, .72, 24, .03), 'cloth1', [0, -.4, -.03], [0, 0, PI / 2]); for (const x of [-.2, .2]) { b.add(tor(.12, .018, 24, 8), 'leatherD', [x, -.4, -.03], [0, 0, PI / 2]); b.add(box(.05, .16, .05, .015), 'leatherD', [x, -.3, -.12]); } if (t >= 5) { b.add(warp(box(.66, .035, .4, .014, 3), p => { p.x *= 1 - p.y; }), 'gold', [0, .165, -.03]); gemSet(b, [0, .2, -.235], .05, 'gemA', [0, PI, 0]); b.both(() => { for (const z of [.13, -.145]) b.add(warp(box(.05, .5, .05, .018, 3), p => { p.x -= p.y * .09; }), 'gold', [.288, -.08, z]); }); } b.add(sph(.1, 14, 10), 'cloth2', [-.38, -.12, -.02], null, [.8, 1.15, .9]); b.add(cyl(.1, .1, .15, 16, .02), 'steel', [.38, -.12, -.02]);
      });
      if (t >= 3) b.at([.3, .86, -.62], [rad(-5), 0, rad(-9)], () => { b.add(cyl(.025, .03, 1.5 + t * .08, 10), 'wood', [0, .55, 0]); const top = 1.3 + t * .04; b.add(cyl(.02, .02, .52, 8), 'gold', [-.22, top, 0], [0, 0, PI / 2]); b.at([-.22, top - .02, .02], null, () => { b.add(warp(plate([[-.24, 0], [.24, 0], [.24, -.62 - t * .02], [0, -.48 - t * .02], [-.24, -.62 - t * .02]], .03, .008, 1, 8), p => { p.z += S(p.y * 7) * .03; }), 'cloth1'); for (const s of [1, -1]) b.at([0, -.26, s * .03], [0, s < 0 ? PI : 0, 0], .95, () => EMBLEM[{ warrior: 'eagle', wizard: 'moon', cleric: 'sun', thief: 'skull', bard: 'lyre', none: 'leaf' }[cls]](b, 1, cls === 'thief' ? 'gold' : undefined)); if (t >= 5) b.add(box(.5, .04, .04, .01), 'gold', [0, -.03, .02]); }); b.add(t >= 6 ? gem(.07, 1.6) : sph(.045, 12, 8), t >= 6 ? 'gemA' : 'gold', [0, top + .16, 0]); });
      if (t >= 2) b.at([-.36, 1.02, -.52], [0, 0, rad(24)], () => { b.add(tor(.12, .02, 24, 8), 'wood', [0, .08, 0], [PI / 2, 0, 0]); b.add(cyl(.02, .022, .4, 10), 'wood', [0, -.22, 0]); });
    }); this.mount('chest', this.pack); this.idle();
  }
  dispose() { this.pack.userData.free(); super.dispose(); }
}

/* ---------- acessório (extras): amuleto ---------- */
export const trinket = t => solid(G({ gemA: { c: ['#ffffff', '#49d3ff', '#1673d8'], r: .1, e: '#0d3a66' } }), b => { b.add(tube(Array.from({ length: 13 }, (_, i) => { const a = -2.55 + i / 12 * 5.1; return [S(a) * .36, C(a) * .4 + .42, 0]; }), .03, 48, 8), 'gold'); b.at([0, -.1, 0], null, .5 + t * .02, () => { b.add(cyl(.34, .34, .1, 32, .03), 'gold', null, [PI / 2, 0, 0]); b.add(tor(.3, .03, 32, 8), 'goldD', [0, 0, .06], [PI / 2, 0, 0]); b.add(gem(.21, .8, 8), 'gemA', [0, 0, .06], [PI / 2, 0, 0]); for (let i = 0; i < 4 + t; i++) { const a = i / (4 + t) * TAU; b.add(sph(.045, 10, 8), 'gold', [S(a) * .38, C(a) * .38, 0]); } }); });

/* ---------- vitória: trono atrás do herói e coroa que desce do céu ---------- */
const ROYAL = () => G({ gold: { c: ['#ffe9a8', '#d9a23c', '#7a4810'], m: .8, r: .38 }, goldD: { c: ['#e0b860', '#a8701e', '#5a3208'], m: .8, r: .42 }, cloth1: { c: ['#e0384e', '#a8142e', '#5e0a1e'], r: .82 }, cloth2: { c: ['#ffe3a0', '#f3c25a', '#b8781c'], r: .7 }, gemA: { c: ['#ffffff', '#ff5a6e', '#b0102e'], r: .1, e: '#5a0a18' }, gemB: { c: ['#ffffff', '#59c8ff', '#1a62d0'], r: .1, e: '#0c2a5a' } });
export const throne = () => solid(ROYAL(), b => {
  b.add(box(2.5, .18, 1.5, .05), 'stone', [0, .09, 0]); b.add(box(2.2, .16, 1.3, .05), 'stone', [0, .26, -.04]); b.add(box(1.5, .04, 1.36, .02), 'cloth1', [0, .36, .02]); // degraus e tapete
  b.add(box(1.5, .5, 1.0, .06), 'woodD', [0, .6, -.1]); b.add(box(1.32, .18, .9, .08), 'cloth1', [0, .92, -.06]); b.add(box(1.56, .07, 1.06, .03), 'gold', [0, .86, -.1]); // assento
  b.at([0, 0, -.62], () => { b.add(box(1.6, 2.6, .24, .06), 'woodD', [0, 1.95, 0]); b.add(cyl(.8, .8, .24, 36), 'woodD', [0, 3.25, 0], [PI / 2, 0, 0]); // encosto com arco
    b.add(box(1.1, 2.1, .06, .03), 'cloth1', [0, 1.95, .13]); b.add(cyl(.55, .55, .075, 32), 'cloth1', [0, 3.0, .1375], [PI / 2, 0, 0]); b.add(tor(.82, .045, 40, 8), 'gold', [0, 3.25, 0], [PI / 2, 0, 0]);
    for (const x of [-.74, .74]) { b.add(box(.1, 2.6, .3, .03), 'gold', [x, 1.95, 0]); } b.add(box(1.6, .1, .3, .03), 'gold', [0, .7, 0]);
    crown(b, { R: .26, y: 3.98, h: .26, n: 8, band: .1 }); b.add(gem(.13, .9, 8), 'gemA', [0, 3.25, .16], [PI / 2, 0, 0]); b.add(tor(.15, .03, 20, 8), 'gold', [0, 3.25, .15], [PI / 2, 0, 0]); });
  b.both((b, s) => { b.add(cyl(.1, .12, 3.1, 14), 'gold', [.92, 1.55, -.62]); b.add(sph(.17, 16, 12), 'gold', [.92, 3.18, -.62]); b.add(gem(.08, 1.2, 6), 'gemB', [.92, 3.38, -.62]); // colunas
    b.add(box(.2, .42, .92, .06), 'woodD', [.8, 1.12, -.12]); b.add(box(.24, .06, 1.0, .03), 'gold', [.8, 1.35, -.1]); b.add(sph(.13, 14, 10), 'gold', [.8, 1.4, .38]); });
});
export const winCrown = () => solid(ROYAL(), b => { crown(b, { R: .3, y: 0, h: .3, n: 10, band: .11, w: .04 }); b.add(sph(.05, 10, 8), 'gold', [0, .26, 0]); });

/* ---------- dado, moeda e bandeja ---------- */
const PIPS = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [1, 1], [-1, 0], [1, 0], [-1, -1], [1, -1]] };
const E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
const FACE = { 1: E(-PI / 2, 0, 0), 6: E(PI / 2, 0, 0), 2: E(0, 0, 0), 5: E(PI, 0, 0), 3: E(0, 0, PI / 2), 4: E(0, 0, -PI / 2) }; // leva o valor para cima
export const dieMesh = () => solid(G({ cloth1: { c: ['#f0394c', '#c4142e', '#8a0a22'], r: .22 }, gold: { c: ['#fff0b8', '#ffd257', '#d8901c'], m: .55, r: .28 } }), b => {
  b.add(box(1, 1, 1, .17, 7), 'cloth1'); for (const v in PIPS) b.at(null, null, () => { const q = new THREE.Euler().setFromQuaternion(FACE[v].clone().invert()); b.at(null, [q.x, q.y, q.z], () => PIPS[v].forEach(([x, z]) => { const r = v === '1' ? .16 : .1; b.add(sph(r, 18, 10), 'gold', [x * .25, .492, z * .25], null, [1, .3, 1]); })); }); });
const flatCoin = () => solid(G(), b => { b.add(lathe([[0, .07], [.8, .07], [.84, .11], [.96, .11], [1, .07], [1, -.07], [.96, -.11], [.84, -.11], [.8, -.07], [0, -.07]], 56), 'gold'); for (let i = 0; i < 28; i++) for (const s of [1, -1]) { const a = i / 28 * TAU; b.add(sph(.03, 8, 6), 'gold', [S(a) * .76, s * .08, C(a) * .76]); }
  b.at([0, .1, .02], [-PI / 2, 0, 0], () => { b.add(plate([[-.44, -.28], [.44, -.28], [.5, .3], [.25, .04], [0, .42], [-.25, .04], [-.5, .3]], .09, .03), 'goldD'); b.add(box(.94, .1, .12, .03), 'gold', [0, -.3, 0]); for (const [x, y, r] of [[-.5, .33, .07], [0, .46, .085], [.5, .33, .07]]) b.add(sph(r, 12, 8), 'gold', [x, y, .02]); b.add(gem(.09, .8), 'gemA', [0, -.08, .06], [PI / 2, 0, 0]); });
  b.at([0, -.1, .02], [PI / 2, 0, PI], () => { b.add(plate([[-.4, .4], ['q', 0, .5, .4, .4], ['q', .42, -.24, 0, -.54], ['q', -.42, -.24, -.4, .4]], .09, .03), 'steel'); b.add(plate([[-.05, .42], [.05, .42], [.05, -.42], [0, -.5], [-.05, -.42]], .12, .02), 'gold'); b.add(box(.72, .1, .12, .02), 'gold', [0, .1, 0]); gemSet(b, [0, .1, .07], .09, 'gemB', [PI / 2, 0, 0]); }); });
export class Tray { // cena própria, vista de cima, usada no dado e na moeda
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.environment = env; s.environmentIntensity = .55; this.cam = new THREE.PerspectiveCamera(27, 1, .1, 40); this.cam.position.set(0, 8.6, 6.1); this.cam.lookAt(0, .1, .1);
    const d = new THREE.DirectionalLight('#fff0d8', 3); d.position.set(-3, 7, 2.5); d.castShadow = true; d.shadow.mapSize.set(1024, 1024); Object.assign(d.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3 }); d.shadow.radius = 5; d.shadow.normalBias = .03; s.add(d); const r = new THREE.DirectionalLight('#9ab6ff', 1.2); r.position.set(3, 3, -4); s.add(r);
    this.tray = solid(G({ cloth1: { c: ['#186653', '#145848', '#0e4437'], r: .95 }, cloth2: { c: ['#125040', '#0d4033', '#093128'], r: .95 }, wood: { c: ['#a86a3a', '#8a4f28', '#54290f'], r: .55 } }), b => { b.add(cyl(2.02, 2.02, .1, 72), 'cloth1', [0, -.05, 0], null, null, { v0: .4, v1: .6 }); b.add(lathe([[1.98, -.1], [1.98, .26], [2.06, .34], [2.22, .34], [2.32, .24], [2.36, -.12], [1.98, -.12]], 72), 'wood'); for (const [R, y] of [[2.0, .3], [2.3, .28]]) b.add(tor(R, .035, 72, 8), 'gold', [0, y, 0]); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(sph(.075, 14, 10), 'gold', [S(a) * 2.14, .35, C(a) * 2.14], null, [1, .6, 1]); } for (const [R, w] of [[1.78, .016], [1.66, .008]]) b.add(tor(R, w, 80, 6), 'gold', [0, .004, 0]);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.at([S(a) * 1.5, .002, C(a) * 1.5], [-PI / 2, 0, a], () => b.add(plate([[0, -.1], [.045, 0], [0, .1], [-.045, 0]], .012, .003), 'gold')); }
      const st = (R, r, n, o = 0) => Array.from({ length: n * 2 }, (_, i) => { const a = o + i / n * PI, q = i % 2 ? r : R; return [S(a) * q, C(a) * q]; });
      b.at([0, .002, 0], [-PI / 2, 0, 0], () => { b.add(plate(st(1.3, .5, 8), .008, .002), 'gold'); b.add(plate(st(1.26, .47, 8), .012, .002), 'cloth2'); b.add(plate(st(1.02, .4, 4), .018, .002), 'gold'); b.add(plate(st(.97, .37, 4), .022, .002), 'cloth1'); }); }); s.add(this.tray);
    this.die = dieMesh(); this.coin = flatCoin(); this.die.scale.setScalar(.95); s.add(this.die, this.coin); this.on = false; this.show('die', 5);
  }
  show(k, v = 1) { this.kind = k; this.die.visible = k === 'die'; this.coin.visible = k === 'coin'; this.anim = null; if (k === 'die') { this.end = this.rest(v, .35); this.die.quaternion.copy(this.end); this.die.position.set(0, .475, .05); } else { this.coin.position.set(0, .14, 0); this.coin.quaternion.copy(E(0, 0, 0)); } }
  rest(v, yaw) { return E(0, yaw, 0).multiply(FACE[v]); }
  roll(v) { this.show('die', v); const from = [2.6 * (Math.random() < .5 ? 1 : -1), -2.2], ax = new THREE.Vector3(-from[1], 0, from[0]).normalize(); return this.go({ T: 1.55, from, ax, end: this.rest(v, (Math.random() - .5) * .9), x: (Math.random() - .5) * .7, z: (Math.random() - .5) * .5 }); }
  flip(front) { this.show('coin'); return this.go({ T: 1.7, front }); }
  go(a) { this.anim = { t: 0, ...a }; return new Promise(r => { this.anim.done = r; }); }
  update(dt) {
    const a = this.anim; if (!a) return; a.t += dt; const u = Math.min(a.t / a.T, 1);
    if (this.kind === 'die') { // quica três vezes, perde giro e para na face sorteada
      const e = 1 - Math.pow(1 - u, 2.6), left = 1 - e, q = this.die.quaternion.setFromAxisAngle(a.ax, -left * 15).multiply(a.end), m = new THREE.Matrix4().makeRotationFromQuaternion(q).elements, sup = .475 * (Math.abs(m[1]) + Math.abs(m[5]) + Math.abs(m[9]));
      const hop = [[0, .34, 1.9], [.34, .62, .85], [.62, .8, .3], [.8, .9, .08]].reduce((h, [s, f, H]) => u >= s && u < f ? H * (s ? 4 * ((u - s) / (f - s)) * (1 - (u - s) / (f - s)) : 1 - ((u - s) / (f - s)) ** 2) : h, 0);
      this.die.position.set(a.from[0] * (1 - e) ** 1.2 + a.x * e, sup + hop, a.from[1] * (1 - e) ** 1.2 + a.z * e); for (const k of [.34, .62, .8]) if (u >= k && (a.hit || 0) < k) { a.hit = k; this.onHit && this.onHit(1 - k); }
    } else { const e = Math.min(u / .82, 1), y = 4 * e * (1 - e) * 2.6, w = u > .82 ? S((u - .82) / .18 * PI * 3) * (1 - u) * .8 : 0; this.coin.position.set(0, .14 + y, 0); this.coin.quaternion.copy(E((a.front ? 0 : PI) + (1 - e) * PI * 2 * 5 + w, 0, 0)); if (e >= 1 && !a.hit) { a.hit = 1; this.onHit && this.onHit(.6); } }
    if (u >= 1) { this.anim = null; a.done(); }
  }
}

/* ---------- moedas que voam ---------- */
export class Coins {
  constructor(scene, n = 72) { const g = new THREE.CylinderGeometry(.1, .1, .035, 14); this.m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#ffc233', metalness: .85, roughness: .28 }), n); this.m.frustumCulled = false; this.m.count = 0; this.l = []; this.n = n; this.o = new THREE.Object3D(); scene.add(this.m); }
  burst([x, y, z], n = 26, sp = 1) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = (.6 + Math.random() * 1.3) * sp; this.add([x, y, z], [S(a) * v, 2.6 + Math.random() * 2.6 * sp, C(a) * v]); } }
  rain(n = 44) { for (let i = 0; i < n; i++) this.add([(Math.random() - .5) * 3.4, 3.6 + Math.random() * 4.5, (Math.random() - .5) * 2.4 + .4], [0, -.4, 0]); }
  add(p, v) { if (this.l.length >= this.n) this.l.shift(); this.l.push({ p: new THREE.Vector3(...p), v: new THREE.Vector3(...v), r: new THREE.Vector3(Math.random() * 6, Math.random() * 6, 0), w: new THREE.Vector3((Math.random() - .5) * 16, (Math.random() - .5) * 8, 0), t: 0 }); }
  update(dt) { for (let i = this.l.length - 1; i >= 0; i--) { const c = this.l[i]; c.t += dt; c.v.y -= 9.8 * dt; c.p.addScaledVector(c.v, dt); c.r.addScaledVector(c.w, dt); const f = Math.hypot(c.p.x, c.p.z) < 1.5 ? .03 : -.24; if (c.p.y < f && c.v.y < 0) { c.p.y = f; c.v.y *= -.38; c.v.x *= .6; c.v.z *= .6; c.w.multiplyScalar(.45); if (Math.abs(c.v.y) < .5) { c.v.set(0, 0, 0); c.w.set(0, 0, 0); c.r.x = Math.round(c.r.x / PI) * PI; } } if (c.t > 3.2) this.l.splice(i, 1); }
    this.l.forEach((c, i) => { this.o.position.copy(c.p); this.o.rotation.set(c.r.x, c.r.y, 0); this.o.scale.setScalar(Math.min(1, (3.2 - c.t) * 3)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); }); this.m.count = this.l.length; this.m.instanceMatrix.needsUpdate = true; }
}
