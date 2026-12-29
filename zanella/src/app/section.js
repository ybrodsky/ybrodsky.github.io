// Corte transversal con tapas rellenas (técnica de stencil): una tapa rayada por material.
import * as THREE from 'three';
import { MATS } from './model.js';

export const plane = new THREE.Plane(new THREE.Vector3(0, 0, -1), 1e5);

function hatch(color, angle) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const base = new THREE.Color(color);
  const fill = base.clone().lerp(new THREE.Color(0xffffff), 0.12);
  g.fillStyle = '#' + fill.getHexString();
  g.fillRect(0, 0, 64, 64);
  const lum = base.r * 0.3 + base.g * 0.6 + base.b * 0.1;
  g.strokeStyle = lum < 0.08 ? 'rgba(255,255,255,.35)' : 'rgba(15,17,22,.55)';
  g.lineWidth = 5;
  for (let k = -64; k <= 128; k += 32) {
    g.beginPath();
    if (angle > 0) { g.moveTo(k, 0); g.lineTo(k + 64, 64); } else { g.moveTo(k + 64, 0); g.lineTo(k, 64); }
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

export function createSection(renderer, scene, nodes) {
  renderer.localClippingEnabled = true;
  const size = 2400;
  const groups = [...new Set(nodes.map((n) => n.mat))];
  const caps = [];
  const stencils = [];
  const capGroup = new THREE.Group();
  scene.add(capGroup);
  const stencilMat = (side, op) => {
    const m = new THREE.MeshBasicMaterial({ side, clippingPlanes: [plane], depthWrite: false, depthTest: false, colorWrite: false });
    m.stencilWrite = true;
    m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilFail = m.stencilZFail = m.stencilZPass = op;
    return m;
  };
  const back = stencilMat(THREE.BackSide, THREE.IncrementWrapStencilOp);
  const front = stencilMat(THREE.FrontSide, THREE.DecrementWrapStencilOp);
  groups.forEach((mat, i) => {
    const order = 1 + i * 3;
    for (const n of nodes) {
      if (n.mat !== mat) continue;
      for (const m of [back, front]) {
        const s = new THREE.Mesh(n.mesh.geometry, m);
        s.renderOrder = order;
        s.raycast = () => {};
        n.mesh.add(s);
        stencils.push(s);
      }
      n.mesh.renderOrder = 200;
    }
    const tex = hatch(MATS[mat][0], i % 2 ? 1 : -1);
    tex.repeat.set(size / (9 + (i % 3) * 1.5), size / (9 + (i % 3) * 1.5));
    const cm = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
    cm.stencilWrite = true;
    cm.stencilRef = 0;
    cm.stencilFunc = THREE.NotEqualStencilFunc;
    cm.stencilFail = cm.stencilZFail = cm.stencilZPass = THREE.ReplaceStencilOp;
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(size, size), cm);
    cap.renderOrder = order + 1;
    cap.onAfterRender = (r) => r.clearStencil();
    cap.userData.mat = mat;
    capGroup.add(cap);
    caps.push(cap);
  });

  const state = { on: false, axis: 'z', pos: 0, flip: false };
  const normals = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] };
  function update() {
    const n = new THREE.Vector3(...normals[state.axis]).multiplyScalar(state.flip ? 1 : -1);
    // Se conserva el lado donde n·p + c >= 0.
    plane.normal.copy(n);
    plane.constant = state.on ? (state.flip ? -state.pos : state.pos) : 1e5;
    for (const c of caps) {
      c.visible = state.on;
      const p = new THREE.Vector3(...normals[state.axis]).multiplyScalar(state.pos);
      c.position.copy(p);
      c.lookAt(p.clone().sub(n));
    }
    for (const s of stencils) s.visible = state.on;
  }
  nodes.forEach((n) => { n.mesh.material.clippingPlanes = [plane]; n.mesh.material.side = THREE.FrontSide; });
  update();

  // Oculta las tapas de materiales que no tienen ninguna pieza visible.
  function refreshCaps() {
    for (const c of caps) c.visible = state.on && nodes.some((n) => n.mat === c.userData.mat && n.holder.visible);
  }
  return { state, update: () => { update(); refreshCaps(); } };
}
