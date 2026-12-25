// Carrega assets/hero.glb e entrega as peças num espaço único: malhas em float, um esqueleto só, animações prontas.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { clone as skClone } from 'three/addons/utils/SkeletonUtils.js';
export const loader = new GLTFLoader(); loader.setMeshoptDecoder(MeshoptDecoder);
// na prévia de arquivo único os binários vêm embutidos em window.__BIN
// Na primeira abertura após uma atualização, o Safari troca o service worker e derruba os downloads em curso:
// cada arquivo tenta de novo sozinho, também quando a rede para de mandar dados por 12 s.
export async function grab(url, tries = 5) {
  for (let i = 1; ; i++) {
    const stop = new AbortController(); let t; const arm = () => { clearTimeout(t); t = setTimeout(() => stop.abort(), 12000); };
    try {
      arm(); const r = await fetch(url, { signal: stop.signal }); if (!r.ok) throw new Error('HTTP ' + r.status);
      const rd = r.body.getReader(), parts = []; for (let c; !(c = await rd.read()).done;) { arm(); parts.push(c.value); }
      return new Blob(parts);
    } catch (e) { if (i >= tries) throw new Error(`${url}: ${e.message}`); } finally { clearTimeout(t); }
    await new Promise(r => setTimeout(r, 300 * 2 ** (i - 1)));
  }
}
export async function loadGLB(name) {
  const b = globalThis.__BIN && globalThis.__BIN[name];
  if (b) return loader.parseAsync(Uint8Array.from(atob(b), c => c.charCodeAt(0)).buffer, '');
  return loader.parseAsync(await (await grab('assets/' + name)).arrayBuffer(), '');
}
const toFloat = g => { const o = new THREE.BufferGeometry(); for (const k in g.attributes) { const a = g.attributes[k], n = a.itemSize; if (k === 'skinIndex') { const d = new Uint16Array(a.count * 4); for (let i = 0; i < a.count; i++) for (let j = 0; j < 4; j++) d[i * 4 + j] = a.getComponent(i, j); o.setAttribute(k, new THREE.BufferAttribute(d, 4)); continue; }
  const d = new Float32Array(a.count * n); for (let i = 0; i < a.count; i++) for (let j = 0; j < n; j++) d[i * n + j] = a.getComponent(i, j); o.setAttribute(k, new THREE.BufferAttribute(d, n)); } if (g.index) o.setIndex(new THREE.BufferAttribute(new Uint16Array(g.index.array), 1)); return o; };
export const Lib = { ready: null, geo: {}, rest: {}, clips: {}, rig: null,
  load() { return this.ready ||= loadGLB('hero.glb').then(gl => {
    gl.scene.updateMatrixWorld(true);
    const rig = gl.scene.getObjectByName('Rig'); rig.updateMatrixWorld(true);
    rig.traverse(o => { if (o.name) this.rest[o.name] = o.matrixWorld.clone(); });
    const kill = [];
    gl.scene.traverse(o => { if (!o.isMesh) return; const g = toFloat(o.geometry); const nm = o.name;
      if (o.isSkinnedMesh) { const d = this.rest[o.skeleton.bones[0].name].clone().multiply(o.skeleton.boneInverses[0]); g.applyMatrix4(d); this.jn ||= o.skeleton.bones.map(b => b.name); }
      else g.applyMatrix4(o.matrixWorld);
      g.computeBoundingSphere(); g.normalizeNormals(); this.geo[nm] = g; kill.push(o); });
    kill.forEach(o => o.removeFromParent()); this.rig = rig;
    // guarda só ossos (o GLTFLoader troca nomes com ponto: 'upperarm.l' → 'upperarml')
    gl.animations.forEach(a => { this.clips[a.name] = a; });
    return this; }); },
  newRig() { const r = skClone(this.rig), bones = this.jn.map(n => r.getObjectByName(n)); r.updateMatrixWorld(true); const inv = this.jn.map(n => this.rest[n].clone().invert()); return { rig: r, bone: n => r.getObjectByName(n), skeleton: new THREE.Skeleton(bones, inv) }; },
};
