// Monta assets/hero.glb e assets/mon-*.glb a partir dos pacotes CC0 da KayKit e do Quaternius.
// Uso: node tools/build-models.mjs <pasta-kaykit> <pasta-quaternius>
// Todas as peças da KayKit usam o mesmo esqueleto; as UVs são remapeadas para um único atlas de cores
// (8 colunas × 21 linhas; 4 linhas por personagem de origem), que o app pinta por classe, raça e grau.
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { dedup, prune, resample, weld, quantize, reorder, meshopt } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { mkdir } from 'node:fs/promises';

const [,, KK, QT] = process.argv;
await MeshoptDecoder.ready; await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const ADV = `${KK}/kaykit-character-pack-adventures-1.0/addons/kaykit_character_pack_adventures`;
const ROWS = 21; // igual a ROWS em src/gfx/atlas.js
const SRC = { B: ['Barbarian', 0], K: ['Knight', 4], M: ['Mage', 8], R: ['Rogue', 12], H: ['Rogue_Hooded', 12] };
const PROPS = [['axe_1handed','B'],['axe_2handed','B'],['shield_round_barbarian','B'],['sword_1handed','K'],['sword_2handed_color','K'],['shield_badge_color','K'],['shield_square_color','K'],['shield_spikes_color','K'],['shield_round_color','K'],
  ['staff','M'],['wand','M'],['spellbook_closed','M'],['spellbook_open','M'],['dagger','R'],['crossbow_2handed','R'],['crossbow_1handed','R'],['mug_full','B'],['quiver','R'],['smokebomb','R']];
const ANIMS = ['Idle','2H_Melee_Idle','Unarmed_Idle','Cheer','Hit_A','Hit_B','Death_A','Lie_StandUp','1H_Melee_Attack_Chop','1H_Melee_Attack_Slice_Diagonal','2H_Melee_Attack_Chop','2H_Melee_Attack_Spin','Spellcast_Shoot','Spellcast_Raise','Dualwield_Melee_Attack_Slice','Block','Running_A','Jump_Full_Short','Sit_Chair_Idle','Interact','Unarmed_Melee_Attack_Kick'];

const out = new Document(); out.createBuffer();
const mat = out.createMaterial('atlas');
const scene = out.createScene('hero');
let skin = null; const joints = new Map();
const arr = a => out.createAccessor().setBuffer(out.getRoot().listBuffers()[0]).setType(a.getType()).setArray(a.getArray().slice());

function split(prim, keyFn) { // agrupa triângulos por chave → {chave: [índices]}
  const ix = prim.getIndices(), uv = prim.getAttribute('TEXCOORD_0'), g = {};
  for (let i = 0; i < ix.getCount(); i += 3) {
    let u = 0, v = 0; const t = [0,1,2].map(k => ix.getScalar(i + k));
    t.forEach(k => { const e = uv.getElement(k, []); u += e[0] / 3; v += e[1] / 3; });
    const k = keyFn(Math.floor(v * 4) + ':' + Math.floor(u * 8), t); (g[k] ||= []).push(...t);
  }
  return g;
}
function islands(prim, idx) { // ilhas conectadas (por posição) → lista de listas de índices
  const p = prim.getAttribute('POSITION'), id = new Map(), par = [];
  const key = k => { const e = p.getElement(k, []).map(v => v.toFixed(4)).join(); if (!id.has(e)) { id.set(e, par.length); par.push(par.length); } return id.get(e); };
  const find = a => { while (par[a] !== a) a = par[a] = par[par[a]]; return a; };
  for (let i = 0; i < idx.length; i += 3) { const a = find(key(idx[i])), b = find(key(idx[i+1])), c = find(key(idx[i+2])); par[b] = a; par[find(c)] = find(a); }
  const g = {}; for (let i = 0; i < idx.length; i += 3) (g[find(key(idx[i]))] ||= []).push(idx[i], idx[i+1], idx[i+2]);
  return Object.values(g);
}
function addMesh(name, prim, idx, row, skinned, par, nodeSrc) {
  const used = new Map(), order = []; const ni = idx.map(k => { if (!used.has(k)) { used.set(k, order.length); order.push(k); } return used.get(k); });
  const p = out.createPrimitive().setMaterial(mat);
  for (const s of skinned ? ['POSITION','NORMAL','TEXCOORD_0','JOINTS_0','WEIGHTS_0'] : ['POSITION','NORMAL','TEXCOORD_0']) {
    const a = prim.getAttribute(s), n = a.getElementSize(), C = s === 'JOINTS_0' ? Uint8Array : Float32Array, d = new C(order.length * n);
    order.forEach((k, i) => { const e = a.getElement(k, []); if (s === 'TEXCOORD_0') e[1] = (row + e[1] * 4) / ROWS; d.set(e, i * n); });
    p.setAttribute(s, out.createAccessor().setType(a.getType()).setArray(d).setBuffer(out.getRoot().listBuffers()[0]));
  }
  p.setIndices(out.createAccessor().setType('SCALAR').setArray(new Uint16Array(ni)).setBuffer(out.getRoot().listBuffers()[0]));
  const nd = out.createNode(name).setMesh(out.createMesh(name).addPrimitive(p));
  if (skinned) { nd.setSkin(skin); scene.addChild(nd); }
  else { if (nodeSrc) nd.setTranslation(nodeSrc.getTranslation()).setRotation(nodeSrc.getRotation()).setScale(nodeSrc.getScale()); par.addChild(nd); }
}
const props = out.createNode('props'); scene.addChild(props);

for (const [k, [file, row]] of Object.entries(SRC)) {
  const d = await io.read(`${ADV}/Characters/gltf/${file}.glb`), r = d.getRoot();
  if (!skin) {
    const s = r.listSkins()[0], copy = n => { const c = out.createNode(n.getName()).setTranslation(n.getTranslation()).setRotation(n.getRotation()).setScale(n.getScale()); joints.set(n.getName(), c); n.listChildren().filter(x => !x.getMesh()).forEach(x => c.addChild(copy(x))); return c; };
    const rig = r.listNodes().find(n => n.getName() === 'Rig'); scene.addChild(copy(rig));
    skin = out.createSkin('Rig'); s.listJoints().forEach(j => skin.addJoint(joints.get(j.getName()))); skin.setInverseBindMatrices(arr(s.getInverseBindMatrices()));
    for (const a of r.listAnimations()) { if (!ANIMS.includes(a.getName())) continue;
      const na = out.createAnimation(a.getName());
      for (const c of a.listChannels()) { const t = c.getTargetNode().getName(); if (/IK|control/.test(t) || !joints.has(t) || c.getTargetPath() === 'scale') continue;
        const sm = c.getSampler(), ns = out.createAnimationSampler().setInput(arr(sm.getInput())).setOutput(arr(sm.getOutput())).setInterpolation(sm.getInterpolation());
        na.addSampler(ns).addChannel(out.createAnimationChannel().setTargetNode(joints.get(t)).setTargetPath(c.getTargetPath()).setSampler(ns)); } }
  }
  for (const n of r.listNodes()) {
    const m = n.getMesh(); if (!m) continue; const nm = n.getName(), pr = m.listPrimitives()[0];
    const all = Array.from(pr.getIndices().getArray());
    if (/Head/.test(nm)) {
      const g = split(pr, c => ({ '0:0':'skin','0:1':'hair','0:2':'eyes','0:3':'metal','1:1': k === 'H' ? 'hood' : 'metal' })[c] || c);
      for (const [part, idx] of Object.entries(g)) {
        if (part === 'hair') { islands(pr, idx).map(i => ({ i, b: box(pr, i) })).sort((a, b) => b.i.length - a.i.length).forEach((o, q) => { addMesh(`head.${k}.hair${q}`, pr, o.i, row, true); console.log(`  head.${k}.hair${q}`, o.i.length / 3, o.b); }); }
        else addMesh(`head.${k}.${part}`, pr, idx, row, true);
      }
    } else if (n.getSkin()) { if (k !== 'H') addMesh(`${k}.${nm.split('_').pop()}`, pr, all, row, true); }
    else if (/Hat|Helmet|Cape/.test(nm) && k !== 'H') addMesh(`${k}.${nm.split('_').pop()}`, pr, all, row, false, joints.get(/Cape/.test(nm) ? 'chest' : 'head'), n);
  }
}
function box(pr, idx) { const p = pr.getAttribute('POSITION'), a = [9,9,9], b = [-9,-9,-9]; idx.forEach(k => p.getElement(k, []).forEach((v, i) => { a[i] = Math.min(a[i], v); b[i] = Math.max(b[i], v); })); return a.map(v => v.toFixed(2)) + ' → ' + b.map(v => v.toFixed(2)); }
for (const [f, k] of PROPS) { const d = await io.read(`${ADV}/Assets/gltf/${f}.gltf`); let q = 0;
  for (const n of d.getRoot().listNodes()) if (n.getMesh()) for (const pr of n.getMesh().listPrimitives()) addMesh(`p.${f}${q++ || ''}`, pr, Array.from(pr.getIndices().getArray()), SRC[k][1], false, props, n); }
await mkdir('assets', { recursive: true });
await out.transform(prune({ keepLeaves: true, keepAttributes: true, keepSolidTextures: true }), dedup(), resample(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeTexcoord: 14 }));
await io.write('assets/hero.glb', out); console.log('hero.glb');

// monstros da arena (Quaternius, CC0), só com as animações usadas
const MON = { slime:'slime_horned', shroom:'mushroom_king', orc:'orc_brute', yeti:'yeti', demon:'demon', dino:'dino', dragon:'dragon', ninja:'ninja_brute' };
if (QT) for (const [k, f] of Object.entries(MON)) {
  const d = await io.read(`${QT}/${f}.glb`);
  for (const a of d.getRoot().listAnimations()) { const n = a.getName().split('|').pop(); if (!/^(Idle|Flying_Idle|Punch|Bite_Front|HitReact|HitRecieve|Death)$/.test(n)) a.dispose(); else a.setName(n.replace('Flying_', '').replace('Bite_Front', 'Punch').replace('HitRecieve', 'HitReact')); }
  await d.transform(prune(), dedup(), resample(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  await io.write(`assets/mon-${k}.glb`, d); console.log(`mon-${k}.glb`);
}
