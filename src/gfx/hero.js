// O herói: corpo com esqueleto, cabeça da raça, itens por slot e animação.
import * as THREE from 'three'; import { Lib } from './lib.js'; import { Atlas, heroMaterial, COLS, ROWS } from './atlas.js';
import { buildItem, bodyPal, bodySet, tierOf, shieldAt } from './gear.js'; import { buildHead } from './heads.js'; import { roles } from './classes.js';
import { warp } from './geo.js'; import { take, give } from './shelf.js';
const S = Math.sin, C = Math.cos, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), I4 = new THREE.Matrix4();
export { roles };
// corpo feminino: cintura, ombros e braços mais finos, quadril e busto suaves
const femCache = {}; const fem = n => femCache[n] ||= (() => { const g = Lib.geo[n].clone(); g.setAttribute('position', g.attributes.position.clone());
  if (/Body/.test(n)) warp(g, p => { const y = p.y, w = 1 - .17 * Math.exp(-(((y - .74) / .15) ** 2)) - .1 * Math.exp(-(((y - 1.15) / .16) ** 2)) + .07 * Math.exp(-(((y - .47) / .1) ** 2)); p.x *= w; p.z *= 1 - .13 * Math.exp(-(((y - .74) / .15) ** 2)); if (p.z > 0) for (const s of [1, -1]) p.z += .055 * Math.exp(-((p.x - s * .14) ** 2) / .012 - ((y - .97) ** 2) / .012); });
  else if (/Arm/.test(n)) warp(g, p => { const x = Math.abs(p.x), k = x > .7 ? .9 : .84; p.y = 1.11 + (p.y - 1.11) * k; p.z *= k; });
  else warp(g, p => { const s = Math.sign(p.x) * .17; p.x = s + (p.x - s) * .9; p.z = p.y > .16 ? p.z * .9 : p.z * .95; });
  return g; })();
// ajustes no corpo da KayKit: o livro do cinto sai de baixo da saia do manto e a roseta dá lugar à águia do peito
const dressed = {}; const dress = (n, F, t) => { const g0 = F ? fem(n) : Lib.geo[n], k = n === 'MBody' ? 'livro' : n === 'KBody' && t >= 3 ? 'águia' : ''; return k ? dressed[n + F + k] ||= (() => {
  const g = g0.clone(), p = g.attributes.position.clone(), u = g.attributes.uv, cell = i => Math.floor(u.getY(i) * ROWS) * COLS + Math.floor(u.getX(i) * COLS); g.setAttribute('position', p);
  if (k === 'livro') for (let i = 0; i < p.count; i++) { const c = cell(i); if (c === 80 || c === 82 || c === 67 && p.getX(i) > .14) { const d = .045 + .085 * Math.max(0, .82 - p.getY(i)) / .27; p.setX(i, p.getX(i) + d * .66); p.setZ(i, p.getZ(i) + d * .75); } }
  else { const ix = g.index.array, o = []; for (let i = 0; i < ix.length; i += 3) { const c = cell(ix[i]); if (c !== 40 && c !== 41) o.push(ix[i], ix[i + 1], ix[i + 2]); }
    const key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join(), E = new Map(); for (let i = 0; i < o.length; i += 3) for (let j = 0; j < 3; j++) { const a = o[i + j], b = o[i + (j + 1) % 3], r = key(b) + '|' + key(a); if (!E.delete(r)) E.set(key(a) + '|' + key(b), [a, b]); } // sobra a borda do vão: tampa com a própria chapa do peito
    const next = new Map(); for (const [a, b] of E.values()) if (p.getY(a) > .75 && p.getY(a) < 1.13 && p.getZ(a) > .1 && p.getX(a) < 0) next.set(key(b), [b, a]);
    const used = new Set(o); while (next.size) { const [k0, e0] = next.entries().next().value, loop = []; for (let k = k0, e = e0; e; e = next.get(k)) { next.delete(k); loop.push(e[0]); k = key(e[1]); } const n0 = g.attributes.position.count; for (const a of Object.keys(g.attributes)) { const A = g.attributes[a], z = A.itemSize, d = new A.array.constructor(A.array.length + loop.length * z); d.set(A.array); loop.forEach((v, i) => { for (let j = 0; j < z; j++) d[(n0 + i) * z + j] = A.array[v * z + j]; if (a === 'normal') { const m = new THREE.Vector3(), w = new THREE.Vector3(), k = key(v); for (const j of used) if (key(j) === k) m.add(w.fromBufferAttribute(A, j)); d.set(m.normalize().toArray(), (n0 + i) * 3); } }); g.setAttribute(a, new THREE.BufferAttribute(d, z)); }
      for (let i = 1; i < loop.length - 1; i++) o.push(n0, n0 + i, n0 + i + 1); }
    g.setIndex(o); }
  return g; })() : g0; };

export class Item { // um equipamento com a própria paleta (também usado nas miniaturas)
  constructor(slot, cls, t, race, two, mix) { this.kit = take(['peça', slot, cls, t, race, !!two, mix || ''].join(), () => buildItem(slot, cls, t, race, two, mix), d => d.parts.map(p => p.geo)); const d = this.kit.v; this.hide = d.hide; this.parts = d.parts; this.at = new Atlas().paint(d.pal); this.mat = heroMaterial(this.at); this.t = t; }
  dispose() { give(this.kit); this.at.dispose(); this.mat.dispose(); }
}
// onde o Bardo carrega a arma da outra classe: [posição, giro, escala, osso]
const SLING = {
  slingwarrior: [[-.74, 1.5, -.43], [0, 0, Math.PI + .62], 1.1, 'chest'], slingwizard: [[-.42, .74, -.48], [0, 0, .8], .95, 'chest'], slingcleric: [[-.34, .92, -.46], [0, 0, .7], 1.05, 'chest'], slingthief: [[.46, .6, .08], [.15, -.5, Math.PI - .2], .8, 'hips'],
  sling2warrior: [[.44, .86, -.47], [0, 0, -.22], .82, 'chest'], sling2cleric: [[.44, .86, -.47], [0, 0, -.22], .82, 'chest'], sling2thief: [[-.46, .6, .08], [.15, .5, Math.PI + .2], .8, 'hips'],
};
const mesh = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; return o; };

const TWIST = { dragon: [-.32, 0] }; // [montaria, cavaleiro], somados ao ângulo de montar
export class Hero {
  constructor() {
    this.root = new THREE.Group(); this.scaler = new THREE.Group(); this.root.add(this.scaler);
    if (!HOLD.shield) calibrate(); const r = Lib.newRig(); this.rig = r.rig; this.skeleton = r.skeleton; this.bones = {}; r.rig.traverse(o => { if (o.name) this.bones[o.name] = o; }); this.scaler.add(r.rig);
    this.bodyAt = new Atlas(); this.bodyMat = heroMaterial(this.bodyAt); this.headAt = new Atlas(); this.headMat = heroMaterial(this.headAt);
    this.mx = new THREE.AnimationMixer(r.rig); this.mx.addEventListener('finished', () => this.idle()); this.slots = {}; this.body = []; this.sig = {}; this.eyesG = new THREE.Group(); this.t = Math.random() * 9; this.blink = 2; this.mood = { k: 0, y: 0, a: 0 }; this.pops = [];
  }
  mount(bone, o, inv = true) { const b = this.bones[bone]; if (inv) o.applyMatrix4(Lib.rest[bone].clone().invert()); b.add(o); return o; }
  set(cfg) {
    const c = { races: ['human'], classes: ['none'], gender: 'M', twoHanded: false, ...cfg }, R = this.R = roles(c.classes), race = c.races[0], T = {};
    for (const k of ['head', 'armor', 'boots', 'hand1', 'hand2']) { const s = c.slots?.[k]; T[k] = s && s.b > 0 && s.on !== false && !(k === 'hand2' && c.handLocked) ? tierOf(s.b) : 0; }
    this.cfg = c; this.T = T; const changed = [];
    // itens
    for (const k in T) { const kc = R[k], mix = R.mix(k), trait = k === 'armor' && !T[k] && kc !== 'none', on = T[k] || trait, sg = on ? [kc, mix, T[k], race, k === 'hand1' && c.twoHanded].join() : ''; if (this.sig[k] === sg) continue; const had = this.sig[k] !== undefined; this.sig[k] = sg; this.clear(k); if (on) { this.equip(k, new Item(k, kc, T[k], race, k === 'hand1' && c.twoHanded, mix), kc); if (had) changed.push(k); } }
    // corpo
    const bs = [R.key, T.armor, race, c.gender, T.boots > 0].join(); if (this.sig.body !== bs) { this.sig.body = bs; this.setBody(R.body, T.armor, race, c.gender); }
    const hd = { ...this.slots.head?.item.hide, fall: (race === 'elf' || race === 'human' && c.gender === 'F') && this.slots.armor?.item.hide.fall || 0 }, hs = [c.races, c.gender, hd.hair, hd.flat, hd.mask, hd.brim, hd.chin, hd.fall].join(); if (this.sig.headG !== hs) { this.sig.headG = hs; this.setHead(c.races, c.gender, hd); }
    changed.forEach(k => this.pop(k)); return changed;
  }
  // sobe na montaria (ou desce)
  ride(m, walk = false) { // o dragão vira mais de lado: o pescoço alto não cobre o peito do cavaleiro (Anão e Halfling somem atrás dele)
 if (this.steed) { this.steed.root.removeFromParent(); this.steed.dispose(); } this.steed = m || null; this.riding = !!m && !walk; this.walking = !!m && walk; const s = this.scaler; if (m && walk) { this.root.add(m.root); m.root.position.set(...BESIDE[0]); m.root.rotation.y = BESIDE[1]; m.root.scale.multiplyScalar(BESIDE[2]); s.position.set(0, 0, 0); s.rotation.y = 0; this.flank = null; } else if (m) { this.root.add(m.root); const tw = TWIST[m.kind] || [0, 0]; m.root.rotation.y = -.64 + tw[0]; const y = (m.seat[1] + .06) * m.scale - .44 * s.scale.y; s.position.set(0, y, 0); s.rotation.y = -.34 + tw[1]; this.center(); this.flank = this.measureFlank(); } else { s.position.set(0, 0, 0); s.rotation.y = 0; this.flank = null; } this.idle(); }
  // o quadril fica sobre a espinha da montaria (ela e o herói olham para lados um pouco diferentes)
  center() { const m = this.steed, s = this.scaler; this.root.updateMatrixWorld(true); const c = SIT.upperlegl.clone().add(SIT.upperlegr).multiplyScalar(.5).applyMatrix4(this.rig.matrix).applyMatrix4(s.matrixWorld), toM = m.root.matrixWorld.clone().invert(), q = c.clone().applyMatrix4(toM), t = q.clone().setX(0).applyMatrix4(m.root.matrixWorld), inv = this.root.matrixWorld.clone().invert(); s.position.add(t.applyMatrix4(inv).sub(c.applyMatrix4(inv))); }
  // montado: mede uma vez, no campo de distância da montaria, o flanco ao lado de cada quadril na pose sentada (raios de dentro para fora, ao longo do corpo dela)
  measureFlank() {
    const m = this.steed, k = m.k; this.root.updateMatrixWorld(true); const toM = m.root.matrixWorld.clone().invert().multiply(this.scaler.matrixWorld), toH = toM.clone().invert(), R = this.rig.matrix, lift = (m.t >= 5 ? .1 : m.t >= 3 ? .07 : .045) / m.scale;
    const out = {}; for (const [n, g] of [['l', 1], ['r', -1]]) { const hip = SIT['upperleg' + n].clone().applyMatrix4(R), c = hip.clone().applyMatrix4(toM), side = Math.sign(V(g, 0, 0).transformDirection(toM).x) || g, pts = [];
      for (const dy of FLANK) { const y = hip.clone(); y.y += dy; const q = y.applyMatrix4(toM), p = V(...k.ray([[0, q.y, c.z], [side, 0, 0]], lift)); if (side * p.x <= 0 || side * p.x > .9) p.set(0, q.y, c.z); pts.push(p.applyMatrix4(toH)); } // fora do corpo (acima do lombo): fica no quadril
      out[n] = { hip, pts: pts.map(p => (g * p.x < g * hip.x ? p.setX(hip.x) : p)) }; }
    return out;
  }
  clear(k) { const s = this.slots[k]; if (!s) return; s.objs.forEach(o => o.removeFromParent()); s.item.dispose(); delete this.slots[k]; }
  equip(k, item, kc) {
    const objs = item.parts.map(p => { const o = mesh(p.geo, item.mat);
      if (p.bone === 'handslotr' || p.bone === 'handslotl' || p.bone === 'shield') { if (p.bone === 'shield') o.position.set(...shieldAt(item.t)); const g = new THREE.Group(); g.userData.hold = k === 'hand1' && kc === 'wizard' ? 'staff' : p.bone; g.add(o); this.bones[p.bone === 'shield' ? 'handslotl' : p.bone].add(g); return g; }
      if (p.bone === 'chestLute') { const g = new THREE.Group(); g.position.set(-.04, .8, .52); g.rotation.set(-.12, .1, -1.0); g.scale.setScalar(.92); o.position.y = -.12; g.add(o); const w = new THREE.Group(); w.add(g); this.mount('spine', w); return w; }
      if (p.bone === 'hipBell') { const g = new THREE.Group(); g.position.set(-.45, .5, .1); g.rotation.set(0, -1.25, .1); g.add(o); const w = new THREE.Group(); w.add(g); this.mount('hips', w); return w; }
      const sl = SLING[p.bone]; if (sl) { const w = new THREE.Group(), g = new THREE.Group(); for (const f of p.bone.startsWith('sling2') && sl[3] !== 'hips' ? [0, Math.PI] : [0]) { const q = f ? mesh(p.geo, item.mat) : o, d = new THREE.Group(); d.rotation.y = f; d.add(q); g.add(d); } g.position.set(...sl[0]); g.rotation.set(...sl[1]); g.scale.setScalar(sl[2]); w.add(g); return this.mount(sl[3], w); }
      return this.mount(p.bone, o); });
    this.slots[k] = { item, objs };
  }
  setBody(cls, t, race, g) {
    this.body.forEach(o => o.removeFromParent()); this.body = []; const set = bodySet(cls, t), F = g === 'F';
    for (const p of ['Body', 'ArmLeft', 'ArmRight', 'LegLeft', 'LegRight']) { const n = set + p, m = new THREE.SkinnedMesh(dress(n, F, t), this.bodyMat); m.bind(this.skeleton, I4); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; this.scaler.add(m); this.body.push(m); }
    this.bodySetName = set; if (this.headD) this.paintBody();
  }
  setHead(races, g, hide) {
    if (this.headO) { give(this.headKit); this.headO.removeFromParent(); }
    const kit = this.headKit = take(['cabeça', races, g, hide.hair, hide.flat, hide.mask, hide.brim, hide.chin, hide.fall].join(), () => buildHead(races, g, hide), d => [d.face, d.hair, d.eyes, d.browL, d.browR]), d = kit.v, G = new THREE.Group(); this.headD = d; this.headAt.paint(d.pal); G.add(mesh(d.face, this.headMat)); if (d.hair) G.add(mesh(d.hair, this.headMat));
    const piv = (geo, y, x = 0) => { const q = new THREE.Group(); q.position.set(x, y, .42); const m = mesh(geo, this.headMat); m.castShadow = false; m.position.set(-x, -y, -.42); q.add(m); G.add(q); return q; };
    this.eyes = piv(d.eyes, 1.605); this.brL = piv(d.browL, 1.74, .2); this.brR = piv(d.browR, 1.74, -.2); this.headO = this.mount('head', G);
    this.scaler.scale.set(...d.scale); this.headK = d.headScale; this.paintBody();
  }
  paintBody() { const { races } = this.cfg, cls = this.R.body, t = this.T.armor, p = bodyPal(cls, t, races[0], this.R.mix('armor')), sk = { c: this.headD.skin, r: .62, g: .1 }; Object.assign(p, { B00: sk, K00: sk, M00: sk, R00: sk, M27: sk }); if (cls === 'none' && t < 2) p.R25 = sk;
    if (cls === 'wizard' || cls === 'cleric') { p.M27 = sk; p.M17 = p.M17; }
    if (this.headD.bare && !this.T.boots) { const S0 = this.bodySetName; if (S0 === 'R') p.R17 = sk; if (S0 === 'M') p.M17 = sk; if (S0 === 'K') { p.K17 = sk; } if (S0 === 'B') p.B17 = sk; }
    this.bodyAt.paint(p); }
  pop(k) { const s = this.slots[k]; if (s) this.pops.push({ s, t: 0 }); }
  play(n, o = {}) { const cl = Lib.clips[n]; if (!cl) return; const a = this.mx.clipAction(cl); if (this.cur === a && !o.once) return; a.reset(); a.setLoop(o.once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!o.once; a.timeScale = o.speed || 1; if (this.cur && this.cur !== a) { a.play(); this.cur.crossFadeTo(a, o.fade ?? .22, false); } else a.play(); this.cur = a; this.busy = !!o.once; this.hold = !!o.hold; }
  idle() { if (this.hold) return; this.busy = false; const { twoHanded } = this.cfg, w = this.T.hand1; this.play(this.riding ? 'Sit_Chair_Idle' : twoHanded && w && ['warrior', 'none', 'cleric'].includes(this.R.hand1) ? '2H_Melee_Idle' : 'Idle', { fade: .3 }); }
  attack() { const { twoHanded } = this.cfg, w = this.T.hand1, k = this.R.hand1; this.play(!w ? (this.riding ? '1H_Melee_Attack_Slice_Diagonal' : 'Unarmed_Melee_Attack_Kick') : k === 'wizard' ? 'Spellcast_Shoot' : k === 'bard' ? 'Cheer' : k === 'cleric' && !twoHanded ? '1H_Melee_Attack_Chop' : k === 'thief' && (twoHanded || this.T.hand2) ? 'Dualwield_Melee_Attack_Slice' : twoHanded ? '2H_Melee_Attack_Spin' : '1H_Melee_Attack_Slice_Diagonal', { once: true, fade: .1 }); }
  feel(y, a, d = 1.6) { this.moodT = { y, a, d }; }
  update(dt) {
    this.t += dt; this.mx.update(dt); if (this.steed) this.steed.update(dt); const B = this.bones, t = this.t; if (this.headK) B.head.scale.setScalar(this.headK);
    if (this.headD?.bare && !this.T.boots) { B.footl.scale.setScalar(1.22); B.footr.scale.setScalar(1.22); } else { B.footl.scale.setScalar(1); B.footr.scale.setScalar(1); }
    if (this.riding && this.flank) this.straddle();
    // piscar e sobrancelhas
    this.blink -= dt; if (this.blink < -.14) this.blink = 1.6 + Math.random() * 3.4; if (this.eyes) this.eyes.scale.y = this.blink < 0 ? .12 : 1; const m = this.moodT; if (m) { m.d -= dt; if (m.d < 0) this.moodT = null; } const ty = m ? m.y : 0, ta = m ? m.a : 0, k = Math.min(1, dt * 10); this.mood.y += (ty - this.mood.y) * k; this.mood.a += (ta - this.mood.a) * k; if (this.brL) { this.brL.position.y = 1.74 + this.mood.y; this.brR.position.y = 1.74 + this.mood.y; this.brL.rotation.z = this.mood.a; this.brR.rotation.z = -this.mood.a; }
    if (this.slots.hand1 && this.R.hand1 === 'bard' && !this.busy) this.strum(t);
    else if (!this.busy) this.shieldPose();
    this.holdPose(dt);
    for (let i = this.pops.length - 1; i >= 0; i--) { const p = this.pops[i]; p.t += dt * 2.4; const u = Math.min(p.t, 1), s = u >= 1 ? 1 : 1 + Math.sin(u * PI2) * .28 * (1 - u); p.s.objs.forEach(o => { o.userData.bs ||= o.scale.clone(); o.scale.copy(o.userData.bs).multiplyScalar(s); }); if (u >= 1) this.pops.splice(i, 1); }
  }
  // em descanso, a arma sobe e o escudo vira para a frente (pose de vitrine); nos golpes volta para a mão
  shieldPose() {}
  // pernas abertas por cinemática inversa: o pé desce colado ao flanco até onde a perna alcança, sem atravessar a montaria
  straddle() {
    const B = this.bones; B.hips.position.copy(SIT.hips); this.scaler.updateWorldMatrix(true, false); const M = this.scaler.matrixWorld;
    for (const [n, g] of [['l', 1], ['r', -1]]) { const { hip, pts } = this.flank[n]; let f = pts[0].clone(); for (const p of pts) { const q = p.clone(); q.x += g * PAD; if (q.distanceTo(hip) < LEG * .96) f = q; }
      this.ik(n, V(f.x, f.y, f.z + .04).applyMatrix4(M), V(f.x + g * .5, hip.y, hip.z + .6).applyMatrix4(M), 'leg'); }
  }
  holdPose(dt) {
    const w = this.busy ? 0 : 1, H = this.riding ? HOLD.ride : HOLD; this.hp = (this.hp ?? w) + (w - (this.hp ?? w)) * Math.min(1, dt * 9 || 1);
    for (const k of ['hand1', 'hand2']) { const s = this.slots[k]; if (!s) continue; for (const o of s.objs) { const h = o.userData.hold; if (!h) continue; const two = k === 'hand1' && this.cfg.twoHanded && ['warrior', 'none', 'cleric'].includes(this.R.hand1); if (two && !this.riding) { o.quaternion.identity(); continue; } o.quaternion.identity().slerp(H[h] || HOLD.none, this.hp); } }
  }
  // alaúde: braços por cinemática inversa de dois ossos
  strum(t) { this.rig.updateMatrixWorld(true); const L = this.bones.spine; const loc = (x, y, z) => V(x, y, z).applyMatrix4(Lib.rest.spine.clone().invert()).applyMatrix4(L.matrixWorld); const b = Math.sin(t * 7.5) * .035; this.ik('r', loc(-.22 + b * .4, .86 + b, .78), loc(-.9, .55, .1)); this.ik('l', loc(.56 + Math.sin(t * 1.3) * .05, 1.08 + Math.sin(t * 1.3) * .035, .66), loc(1.0, .5, .2)); }
  ik(s, target, pole, limb = 'arm') {
    const U = this.bones['upper' + limb + s], L = this.bones['lower' + limb + s], W = limb === 'leg' ? this.bones['foot' + s] : this.bones['wrist' + s] || this.bones['hand' + s], a = V(), b = V(), c = V(); U.updateWorldMatrix(true, true); a.setFromMatrixPosition(U.matrixWorld); b.setFromMatrixPosition(L.matrixWorld); c.setFromMatrixPosition(W.matrixWorld);
    const l1 = a.distanceTo(b), l2 = b.distanceTo(c), d = Math.min(target.distanceTo(a), (l1 + l2) * .999), dir = target.clone().sub(a).normalize(), pl = pole.clone().sub(a); pl.addScaledVector(dir, -pl.dot(dir)).normalize();
    const cosA = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d))), el = a.clone().addScaledVector(dir, l1 * cosA).addScaledVector(pl, l1 * Math.sqrt(1 - cosA * cosA)); this.aim(U, b.clone().sub(a), el.clone().sub(a)); U.updateWorldMatrix(false, true); b.setFromMatrixPosition(L.matrixWorld); c.setFromMatrixPosition(W.matrixWorld); this.aim(L, c.clone().sub(b), a.clone().addScaledVector(dir, d).sub(b)); L.updateWorldMatrix(false, true);
  }
  aim(bone, from, to) { const q = new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize()), pw = bone.parent.getWorldQuaternion(new THREE.Quaternion()), w = bone.getWorldQuaternion(new THREE.Quaternion()); bone.quaternion.copy(pw.invert().multiply(q.multiply(w))); }
  dispose() { for (const k in this.slots) this.clear(k); if (this.headKit) give(this.headKit); this.skeleton.dispose(); this.steed?.dispose(); this.bodyAt.dispose(); this.headAt.dispose(); this.bodyMat.dispose(); this.headMat.dispose(); this.mx.stopAllAction(); }
}
const PI2 = Math.PI * 2, eq = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z));
export const HOLD = { none: eq(0, 0, 0) };
// pose sentada (quadril e coxas, no espaço do esqueleto), alturas abaixo do quadril onde o flanco é medido e comprimento da perna
// a pé: a montaria fica atrás do herói, do lado oposto ao Seguidor, com a cabeça para fora [posição, giro, escala]
const BESIDE = [[-.5, 0, -.85], -.5, .8];
const SIT = {}, FLANK = [0, -.05, -.1, -.15, -.2, -.25, -.3, -.35, -.4, -.45], PAD = .05; let LEG = .36;
// calcula, uma vez, como girar cada encaixe para a pose de vitrine a partir do descanso
function calibrate() {
  const pose = clip => { const r = Lib.newRig(), mx = new THREE.AnimationMixer(r.rig); mx.clipAction(Lib.clips[clip]).play(); mx.setTime(.2); r.rig.updateMatrixWorld(true);
    return (bone, up, face) => { const y = V(...up).normalize(), z = V(...face); z.addScaledVector(y, -z.dot(y)).normalize(); const x = V().crossVectors(y, z), q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); return r.bone(bone).getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q); }; };
  const on = pose('Idle'), up = pose('Sit_Chair_Idle');
  { const r = Lib.newRig(), mx = new THREE.AnimationMixer(r.rig); mx.clipAction(Lib.clips.Sit_Chair_Idle).play(); mx.setTime(.2); r.rig.updateMatrixWorld(true); const inv = r.rig.matrixWorld.clone().invert(), P = n => r.bone(n).getWorldPosition(V()); SIT.hips = r.bone('hips').position.clone(); for (const n of ['upperlegl', 'upperlegr']) SIT[n] = P(n).applyMatrix4(inv); LEG = (P('upperlegl').distanceTo(P('lowerlegl')) + P('lowerlegl').distanceTo(P('footl'))) / r.rig.matrixWorld.getMaxScaleOnAxis(); }
  HOLD.handslotr = on('handslotr', [-.44, .74, .5], [.1, 0, 1]); HOLD.staff = on('handslotr', [-.6, .84, .3], [.1, 0, 1]); HOLD.handslotl = on('handslotl', [.44, .74, .5], [-.1, 0, 1]); HOLD.shield = on('handslotl', [.06, 1, -.05], [.42, 0, .9]);
  HOLD.ride = { handslotr: up('handslotr', [-.5, .85, .22], [.1, 0, 1]), staff: up('handslotr', [-.55, .85, .2], [.1, 0, 1]), handslotl: up('handslotl', [.5, .85, .22], [-.1, 0, 1]) }; // montado, a arma fica erguida ao lado, longe do pescoço da montaria
}
export const slotsAt = b => Object.fromEntries(['head', 'armor', 'boots', 'hand1', 'hand2'].map(k => [k, { b, on: true }]));
export const previewMat = () => null;
