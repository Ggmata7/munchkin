// Base das criaturas (montarias e monstros): ossos simples, pele contínua e peças rígidas presas a cada osso.
import * as THREE from 'three'; import { Atlas, heroMaterial } from './atlas.js'; import { Build, cone, dome, plate, sph, tube, tor, warp, box, PI, TAU, rad } from './geo.js'; import { Skin } from './sdf.js';
const S = Math.sin, C = Math.cos;
export class Beast {
  constructor(pal, bones) { this.at = new Atlas().paint(pal); this.mat = heroMaterial(this.at); this.root = new THREE.Group(); this.J = {}; this.names = bones; this.gear = new Build(); this.nails = new Build(); }
  part(name, piv, fn, par) { const b = new Build(); fn && fn(b); const g = new THREE.Group(); g.position.set(...piv); const geo = b.geo(); if (geo) { geo.translate(-piv[0], -piv[1], -piv[2]); const m = new THREE.Mesh(geo, this.mat); m.castShadow = m.receiveShadow = true; g.add(m); } if (par) { g.position.sub(new THREE.Vector3(...par.userData.piv)); par.add(g); } else this.root.add(g); g.userData.piv = piv; return this.J[name] = g; }
  // pele, arreios (seguem o tronco) e garras (seguem as mãos e os pés) presos ao mesmo esqueleto
  wear(k, geos) { this.root.updateMatrixWorld(true); this.bones = new THREE.Skeleton(this.names.map(n => this.J[n])); const g = this.gear.geo(), n = this.nails.geo(), I = new THREE.Matrix4(); for (const q of [...geos, g && k.core.dress(g), n && k.dress(n)]) { if (!q) continue; const m = new THREE.SkinnedMesh(q, this.mat); m.bind(this.bones, I); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.root.add(m); } this.gear = this.nails = null; }
  dispose() { this.root.removeFromParent(); this.root.traverse(o => o.geometry && o.geometry.dispose()); this.bones.dispose(); this.at.dispose(); this.mat.dispose(); }
}
// cada forma é calculada uma vez; layers = [[pele, papel de cor, malha fina?], …]
const DONE = {}, JOB = {};
function* work(make) { const layers = make(), k = layers[0][0], geos = []; k.core = Object.assign(new Skin(), { p: k.p.filter(p => !p.limb) }); for (const [s, role, h] of layers) geos.push(yield* s.weave(role, h)); return { k, layers, geos }; }
export const forge = (key, make) => { if (DONE[key]) return DONE[key]; const g = JOB[key] || work(make); let r; do r = g.next(); while (!r.done); delete JOB[key]; return DONE[key] = r.value; };
// adianta as formas que ainda não apareceram, usando no máximo 'ms' por quadro; devolve true quando acabou
export const warm = (list, ms) => { const t = performance.now(); for (const [key, make] of list) { if (DONE[key]) continue; const g = JOB[key] ||= work(make); while (performance.now() - t < ms) { const r = g.next(); if (r.done) { DONE[key] = r.value; delete JOB[key]; break; } } if (!DONE[key]) return false; } return true; };
// raios em leque (azimute e elevação em graus) e em cone ao redor de uma direção
export const dirOf = (az, el) => { const a = rad(az), e = rad(el); return [S(a) * C(e), S(e), C(a) * C(e)]; };
export const fan = (c, az0, az1, e0, e1) => { const f = (e, x) => typeof e === 'function' ? e(x) : e; return (u, v) => { const x = v * 2 - 1; return [c, dirOf(az0 + (az1 - az0) * v, f(e0, x) * (1 - u) + f(e1, x) * u)]; }; };
export const round = (c, d, ang) => { const D = new THREE.Vector3(...d).normalize(), A = new THREE.Vector3(0, 1, 0).cross(D); if (A.lengthSq() < 1e-4) A.set(1, 0, 0); A.normalize(); const B = D.clone().cross(A), v = new THREE.Vector3(); return (u, q) => { const a = u * (typeof ang === 'function' ? ang(q * TAU) : ang), t = q * TAU; v.copy(D).multiplyScalar(C(a)).addScaledVector(A, S(a) * C(t)).addScaledVector(B, S(a) * S(t)); return [c, v.toArray()]; }; };
export const dot = (k, b, role, c, d, ang, o = {}) => k.patch(b, role, round(c, d, ang), { n: 5, m: 36, lift: u => .012 - .006 * u * u, wrap: true, crease: 70, ...o });
// asa de morcego: osso, dedos e membrana recortada
export const batWing = (b, top) => { b.add(tube([[-.06, -.1, 0], [.34, .56, -.05], [.62, 1.12, -.1]], [.085, .065, .05], 16, 10), 'hide'); for (const [x, y] of [[1.62, 1.02], [1.5, .42], [1.12, -.02], [.55, -.18]]) b.add(tube([[.62, 1.12, -.1], [(x + .62) / 2 + .1, (y + 1.12) / 2 + .1, -.09], [x, y, -.1]], [.045, .034, .012], 14, 8), 'hide'); b.add(plate([[.0, -.02], [.62, 1.12], ['q', 1.2, 1.24, 1.62, 1.02], ['q', 1.4, .74, 1.5, .42], ['q', 1.22, .28, 1.12, -.02], ['q', .8, .02, .55, -.18], ['q', .3, -.14, 0, -.12]], .025, .008), 'mane2', [0, 0, -.1]); b.add(cone(.045, .18, 8), top, [.62, 1.24, -.1]); };
// olho de desenho: globo, íris, pupila, brilho e pálpebra que dá a expressão
export function toonEye(b, p, [pitch, yaw], r, { lid = 24, tilt = 14, slit = .5, skin = 'hide', brow = 'mane', browH = .32 } = {}) {
  b.at(p, [rad(pitch), rad(yaw), 0], () => { b.add(sph(r, 22, 16), 'white', null, null, [1, 1.04, .72]); b.add(sph(r * .6, 18, 12), 'gemB', [-r * .06, -r * .06, r * .42], null, [1, 1, .55]); b.add(sph(r * .36, 14, 10), 'black', [-r * .06, -r * .06, r * .63], null, [slit, 1.15, .45]); b.add(sph(r * .13, 12, 8), 'white', [r * ((b.st.at(-1).determinant() < 0 ? -.13 : .13) - .06), r * .14, r * .77], null, [1, 1, .6]); // brilho do mesmo lado nos dois olhos, mesmo no lado espelhado
   
    b.at(null, [-rad(lid), 0, rad(tilt)], () => b.add(dome(r * 1.12, PI / 2, 22, 8), skin, null, null, [1, 1.04, .8])); if (brow) b.add(warp(box(r * 2.5, r * browH * 2, r * .8, r * .3, 4), q => { q.y -= q.x * q.x / r * .16; q.z -= q.x * q.x / r * .22; }), brow, [0, r * .98, r * .32], [0, 0, rad(tilt)]); });
}
// boca aberta com contorno, dentes e língua; c = centro da cabeça
export function mouth(k, b, c, { A = 42, e = -14, H = 9, bend = 8, up = [], down = [], tongue, lip = 'hide', lipR = .02 }) {
  const f = (u, v) => { const x = v * 2 - 1; return [c, dirOf(x * A, e + bend * x * x + (1 - 2 * u) * H * Math.sqrt(Math.max(0, 1 - x ** 4)))]; }; k.patch(b, 'lips', f, { n: 6, m: 22, lift: .006, crease: 70, rim: lip, rimR: lipR });
  if (tongue) k.patch(b, 'blush', (u, v) => f(1 - u * .62 * Math.sqrt(Math.max(0, 1 - (v * 2 - 1) ** 2)), .5 + (v - .5) * tongue), { n: 4, m: 12, lift: .016, crease: 70 });
  const tooth = (v, l, s) => { const p = k.ray(f(s > 0 ? .02 : .98, v), .004), a = rad((v * 2 - 1) * A); b.at(p, [rad(s * 6), a, 0], () => b.add(warp(cone(l * .36, l, 10), q => { q.z *= .7; }), 'white', [0, -s * l * .42, 0], [s > 0 ? PI : 0, 0, 0])); }; for (const [v, l] of up) tooth(v, l, 1); for (const [v, l] of down) tooth(v, l, -1); return f;
}
