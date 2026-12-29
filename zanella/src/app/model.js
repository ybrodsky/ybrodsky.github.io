// Carga la geometría embebida y arma la jerarquía: pieza → contenedor (despiece) → móvil (cinemática) → malla.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MANIFEST, BLOB } from './geometry.gen.js';
import { ITEMS, STEPS } from './data.js';

export const MATS = {
  fundicion: [0x55585e, 0.7, 0.6], aluminio: [0xc6cacf, 0.8, 0.42], aluminio_carter: [0xa2a9b1, 0.75, 0.48],
  aluminio_piston: [0xdbd7cc, 0.8, 0.32], acero: [0x9ba2ab, 0.95, 0.3], acero_claro: [0xd6dbe0, 1, 0.22],
  acero_oscuro: [0x565c66, 0.9, 0.36], acero_forjado: [0x7f848d, 0.9, 0.42], bronce: [0xc99345, 0.9, 0.35],
  cobre: [0xd1743c, 0.9, 0.35], cobre_oscuro: [0x9c4c2c, 0.85, 0.4], junta: [0x9a8657, 0.05, 0.9],
  goma: [0x232428, 0, 0.7], ceramica: [0xf3efe4, 0, 0.3], iman: [0x8a3342, 0.5, 0.4], plastico_rojo: [0xcf3a2c, 0.1, 0.45],
  chapa_roja: [0xab2a22, 0.45, 0.38], cromo: [0xe6eaee, 1, 0.14], zamak: [0xb6b9aa, 0.8, 0.45],
  plastico_negro: [0x25272c, 0.1, 0.55], plastico_amarillo: [0xe3c146, 0, 0.5], ferodo: [0x74503a, 0.1, 0.9],
};

const bytes = Uint8Array.from(atob(BLOB), (c) => c.charCodeAt(0));

function decode(g) {
  const q = new Int16Array(bytes.buffer, g.p, g.nv * 3);
  const pos = new Float32Array(g.nv * 3);
  for (let i = 0; i < pos.length; i++) pos[i] = q[i] / 90;
  const idx = g.wide ? new Uint32Array(bytes.buffer, g.i, g.ni) : new Uint16Array(bytes.buffer, g.i, g.ni);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(new THREE.BufferAttribute(idx.slice(), 1));
  const out = toCreasedNormals(geo, THREE.MathUtils.degToRad(34));
  out.computeBoundingBox();
  return out;
}

export function buildModel(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const meshToItem = new Map();
  ITEMS.forEach((it) => it.meshes.forEach((m) => meshToItem.set(m, it)));
  ITEMS.forEach((it) => {
    it.nodes = [];
    it.step = STEPS.findIndex((s) => s[2].includes(it.id));
  });
  const nodes = [];
  for (const p of MANIFEST) {
    const item = meshToItem.get(p.id);
    if (!item) throw new Error('sin ficha: ' + p.id);
    for (const inst of p.inst) {
      const [color, metalness, roughness] = MATS[p.mat];
      const mesh = new THREE.Mesh(decode(inst), new THREE.MeshStandardMaterial({ color, metalness, roughness, envMapIntensity: 0.95 }));
      const mover = new THREE.Group();
      const holder = new THREE.Group();
      mover.position.fromArray(inst.pos);
      mover.add(mesh);
      holder.add(mover);
      root.add(holder);
      const node = { id: p.id, mat: p.mat, kin: p.kin, base: new THREE.Vector3().fromArray(inst.pos), e: new THREE.Vector3().fromArray(inst.e), mesh, mover, holder, item };
      mesh.userData.node = node;
      item.nodes.push(node);
      nodes.push(node);
    }
  }
  return { root, nodes };
}
