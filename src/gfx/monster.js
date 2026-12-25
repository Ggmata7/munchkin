// Monstros do combate (Quaternius, CC0): quanto mais forte, maior e mais assustador.
import * as THREE from 'three'; import { loadGLB } from './lib.js'; import { withRim } from './atlas.js'; import { clone } from 'three/addons/utils/SkeletonUtils.js';
const LINE = [[3, 'slime', 1.15], [6, 'shroom', 1.5], [9, 'ninja', 1.7], [12, 'orc', 1.95], [15, 'yeti', 2.15], [18, 'dino', 2.3], [22, 'demon', 2.45], [1e9, 'dragon', 2.6]];
export const monsterFor = p => LINE.find(l => p < l[0])[1]; export const MONSTERS = LINE.map(l => l[1]);
const cache = {};
const load = k => cache[k] ||= loadGLB(`mon-${k}.glb`).then(g => { g.scene.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; withRim(o.material); o.material.roughness = .72; o.material.metalness = 0; } }); return g; }).catch(e => { delete cache[k]; throw e; });
export class Monster {
  static async make(p) { const k = monsterFor(p), g = await load(k); return new Monster(k, g); }
  constructor(k, g) {
    this.kind = k; this.root = new THREE.Group(); this.o = clone(g.scene); this.root.add(this.o); this.mx = new THREE.AnimationMixer(this.o); this.clips = Object.fromEntries(g.animations.map(a => [a.name, a])); this.play('Idle'); this.mx.update(.01); this.o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(this.o, true), h = LINE.find(l => l[1] === k)[2], s = h / (b.max.y - b.min.y), w = Math.max(b.max.x - b.min.x, b.max.z - b.min.z) * s, f = Math.min(1, 2.15 / w); this.o.scale.multiplyScalar(s * f); this.o.position.y = -b.min.y * s * f; this.h = h * f; this.grow = 1; this.root.scale.setScalar(.01); this.mx.addEventListener('finished', () => { if (!this.dead) this.play('Idle'); });
  }
  power(p) { const L = LINE.findIndex(l => l[1] === this.kind), lo = L ? LINE[L - 1][0] : 0, hi = Math.min(LINE[L][0], lo + 12); this.grow = .94 + .14 * Math.min(1, (p - lo) / (hi - lo)); }
  play(n, once) { const c = this.clips[n]; if (!c) return; const a = this.mx.clipAction(c); a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = !!once; if (this.cur && this.cur !== a) this.cur.crossFadeTo(a.play(), .15, false); else a.play(); this.cur = a; }
  hit() { this.play('HitReact', true); } punch() { this.play('Punch', true); } die() { this.dead = true; this.play('Death', true); }
  update(dt) { this.mx.update(dt); const s = this.root.scale.x, k = this.out ? 0 : this.grow; this.root.scale.setScalar(Math.max(.001, s + (k - s) * Math.min(1, dt * 9))); }
  dispose() { this.mx.stopAllAction(); this.root.removeFromParent(); }
}
