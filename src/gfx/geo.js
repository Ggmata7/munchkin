// Ferramentas de modelagem: peças chanfradas e suaves, com UV apontando para a rampa de cor do papel (aço, ouro, tecido…).
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { COLS, ROWS, cellOf } from './atlas.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
export const TAU = Math.PI * 2, PI = Math.PI, rad = d => d * PI / 180;

export const box = (w, h, d, r = .02, s = 2) => new RoundedBoxGeometry(w, h, d, s, Math.min(r, w * .49, h * .49, d * .49));
export const sph = (r = 1, a = 20, b = 14) => new THREE.SphereGeometry(r, a, b);
export const dome = (r = 1, th = PI / 2, a = 24, b = 10) => new THREE.SphereGeometry(r, a, b, 0, TAU, 0, th);
export const cyl = (rt, rb, h, s = 20, bev = 0) => bev ? lathe([[0, h / 2], [rt - bev, h / 2], [rt, h / 2 - bev], [rb, -h / 2 + bev], [rb - bev, -h / 2], [0, -h / 2]], s) : new THREE.CylinderGeometry(rt, rb, h, s);
export const cone = (r, h, s = 16) => new THREE.ConeGeometry(r, h, s);
export const tor = (R, r, a = 28, b = 8, arc = TAU) => { const g = new THREE.TorusGeometry(R, r, b, a, arc); g.rotateX(PI / 2); return g; }; // deitado (eixo Y)
export const ring = (R, w, h, s = 32, bev = .012) => lathe([[R, h / 2 - bev], [R + bev, h / 2], [R + w - bev, h / 2], [R + w, h / 2 - bev], [R + w, -h / 2 + bev], [R + w - bev, -h / 2], [R + bev, -h / 2], [R, -h / 2 + bev], [R, h / 2 - bev]], s);
export const lathe = (pts, s = 24, a0 = 0, a = TAU) => new THREE.LatheGeometry(pts.slice().reverse().map(p => new THREE.Vector2(Math.max(p[0], 0), p[1])), s, a0, a);
export const gem = (r = .06, h = 1.1, s = 6) => flat(lathe([[0, r * h], [r * .62, r * h * .72], [r, 0], [0, -r * h * 1.1]], s));
export const oct = (r, sy = 1) => { const g = new THREE.OctahedronGeometry(r, 0); g.scale(1, sy, 1); return flat(g); };
export const flat = g => { g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); g.userData.flat = true; return g; };
// recorte 2D com espessura e chanfro; pts pode trazer curvas: ['q', cx, cy, x, y] ou ['b', x1,y1,x2,y2,x,y]
export function plate(pts, d = .04, bev = .012, seg = 2, curve = 8) {
  const s = new THREE.Shape(); pts.forEach((p, i) => i === 0 ? s.moveTo(p[0], p[1]) : p[0] === 'q' ? s.quadraticCurveTo(p[1], p[2], p[3], p[4]) : p[0] === 'b' ? s.bezierCurveTo(...p.slice(1)) : s.lineTo(p[0], p[1])); s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(d - bev * 2, .001), bevelEnabled: bev > 0, bevelThickness: bev, bevelSize: bev, bevelOffset: -bev, bevelSegments: seg, curveSegments: curve, steps: 1 }); g.translate(0, 0, -Math.max(d - bev * 2, .001) / 2); return g;
}
// placa subdividida (para entortar): nx × ny quadrados, contorno por função de largura
export function sheet(w, h, d, nx = 10, ny = 10, edge = null) {
  const g = new THREE.BoxGeometry(1, 1, 1, nx, ny, 1); warp(g, p => { const t = .5 - p.y, k = edge ? edge(t) : 1; p.x *= w * k; p.y *= h; p.z *= d; }); return g;
}
// tubo com raio variável; pts = [[x,y,z],...], rs = raio (número, lista ou função 0..1); ry achata a seção
export function tube(pts, rs, seg = 18, rad8 = 10, ry = 1, twist = 0) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(...p)), false, 'centripetal'), R = t => typeof rs === 'function' ? rs(t) : Array.isArray(rs) ? (() => { const x = t * (rs.length - 1), i = Math.min(Math.floor(x), rs.length - 2); return rs[i] + (rs[i + 1] - rs[i]) * (x - i); })() : rs;
  const f = c.computeFrenetFrames(seg, false), pos = [], idx = [];
  for (let i = 0; i <= seg; i++) { const t = i / seg, p = c.getPointAt(t), r = Math.max(R(t), .0005); for (let j = 0; j < rad8; j++) { const a = j / rad8 * TAU + twist * t, u = Math.cos(a) * r, v = Math.sin(a) * r * ry; pos.push(p.x + f.normals[i].x * u + f.binormals[i].x * v, p.y + f.normals[i].y * u + f.binormals[i].y * v, p.z + f.normals[i].z * u + f.binormals[i].z * v); } }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rad8; j++) { const a = i * rad8 + j, b = i * rad8 + (j + 1) % rad8, cc = a + rad8, d = b + rad8; idx.push(a, b, cc, b, d, cc); }
  for (const [i, s] of [[0, 1], [seg, -1]]) { const p = c.getPointAt(i / seg), k = pos.length / 3; pos.push(p.x, p.y, p.z); for (let j = 0; j < rad8; j++) { const a = i * rad8 + j, b = i * rad8 + (j + 1) % rad8; s > 0 ? idx.push(k, b, a) : idx.push(k, a, b); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function warp(g, fn) { const a = g.attributes.position, p = V(0, 0, 0); for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); fn(p); a.setXYZ(i, p.x, p.y, p.z); } a.needsUpdate = true; g.userData.w = 1; return g; }
// enrola uma peça plana (x,y) em volta de um cilindro/cone de raio R (eixo Y): serve para peças que abraçam cabeça e tronco
export const wrap = (g, R, Rz = R, taper = 0) => warp(g, p => { const k = 1 + taper * p.y, a = p.x / R, r = 1 + p.z / R; p.x = Math.sin(a) * R * r * k; p.z = Math.cos(a) * Rz * r * k; });
export const star = (n, R, r) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU + PI / 2, q = i % 2 ? r : R; return [Math.cos(a) * q, Math.sin(a) * q]; });
export const mirror = pts => { const o = pts.slice(), f = pts.filter(p => typeof p[0] === 'number'); for (let i = f.length - 1; i >= 0; i--) if (Math.abs(f[i][0]) > 1e-6) o.push([-f[i][0], f[i][1]]); return o; };

export class Build {
  constructor() { this.l = []; this.st = [new THREE.Matrix4()]; }
  // grupo com transformação: b.at([x,y,z],[rx,ry,rz],escala, ()=>{...})
  at(p, r, s, fn) { if (typeof r === 'function') { fn = r; r = null; s = null; } else if (typeof s === 'function') { fn = s; s = null; }
    const m = new THREE.Matrix4().compose(V(...(p || [0, 0, 0])), _q.setFromEuler(_e.set(...(r || [0, 0, 0]))), s == null ? V(1, 1, 1) : typeof s === 'number' ? V(s, s, s) : V(...s)); this.st.push(this.st.at(-1).clone().multiply(m)); fn(this); this.st.pop(); return this; }
  // g: geometria; role: papel no atlas; crease: ângulo que ainda conta como superfície lisa
  add(g, role, p, r, s, o = {}) {
    let q = g.clone(); if (!q.userData.flat && !g.userData.flat) { if (g.userData.w || g.type === 'LatheGeometry' || g.type === 'ExtrudeGeometry') { q.deleteAttribute('uv'); q.deleteAttribute('normal'); q = mergeVertices(q, 1e-4); q = toCreasedNormals(q, rad(o.crease ?? 38)); } else if (q.index) q = q.toNonIndexed(); }
    for (const k of Object.keys(q.attributes)) if (k !== 'position' && k !== 'normal') q.deleteAttribute(k);
    _m.compose(V(...(p || [0, 0, 0])), _q.setFromEuler(_e.set(...(r || [0, 0, 0]))), s == null ? V(1, 1, 1) : typeof s === 'number' ? V(s, s, s) : V(...s));
    const full = this.st.at(-1).clone().multiply(_m); q.applyMatrix4(full); if (full.determinant() < 0) flip(q);
    q.computeBoundingBox(); const b = q.boundingBox, h = Math.max(b.max.y - b.min.y, 1e-4), [cx, cy] = cellOf(role), n = q.attributes.position.count, uv = new Float32Array(n * 2), y = q.attributes.position, g0 = o.v0 ?? .06, g1 = o.v1 ?? .9;
    for (let i = 0; i < n; i++) { uv[i * 2] = (cx + .5) / COLS; uv[i * 2 + 1] = (cy + g0 + (g1 - g0) * (1 - (y.getY(i) - b.min.y) / h)) / ROWS; }
    q.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); q.userData = {}; this.l.push(q); return this;
  }
  // malha pronta do GLB (já com UV do atlas)
  raw(g, p, r, s) { const q = (g.index ? g.toNonIndexed() : g.clone()); for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    for (const k of ['position', 'normal', 'uv']) { const a = q.attributes[k], f = new Float32Array(a.count * a.itemSize); for (let i = 0; i < a.count; i++) for (let j = 0; j < a.itemSize; j++) f[i * a.itemSize + j] = a.getComponent(i, j); q.setAttribute(k, new THREE.BufferAttribute(f, a.itemSize)); }
    _m.compose(V(...(p || [0, 0, 0])), _q.setFromEuler(_e.set(...(r || [0, 0, 0]))), s == null ? V(1, 1, 1) : typeof s === 'number' ? V(s, s, s) : V(...s)); const full = this.st.at(-1).clone().multiply(_m); q.applyMatrix4(full); if (full.determinant() < 0) flip(q); q.userData = {}; this.l.push(q); return this; }
  // repete espelhado no eixo X
  both(fn) { fn(this, 1); this.at([0, 0, 0], [0, 0, 0], [-1, 1, 1], () => fn(this, -1)); return this; }
  geo() { if (!this.l.length) return null; const g = mergeGeometries(this.l, false); g.computeBoundingBox(); g.computeBoundingSphere(); return g; }
}
function flip(g) { for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize; for (let i = 0; i < a.count; i += 3) for (let j = 0; j < n; j++) { const t = a.getComponent(i + 1, j); a.setComponent(i + 1, j, a.getComponent(i + 2, j)); a.setComponent(i + 2, j, t); } } }
