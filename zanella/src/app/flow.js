// Visualización de los gases sobre el plano de corte: cámaras coloreadas, partículas y chispa.
import * as THREE from 'three';
import { K, TIMING, pinX } from '../shared/constants.js';
import { cycle, smooth } from './kinematics.js';

const { CH, BORE, PORT } = K;
const HEAD = 123.9, DEPTH = 12.6;
const S = (BORE * BORE + DEPTH * DEPTH) / (2 * DEPTH);
const SD = (19.3 * 19.3 + 9) / 6; // radio de la bóveda del pistón

const C = {
  fresh: new THREE.Color('#38b6ff'), comp: new THREE.Color('#2f62ff'), fire: new THREE.Color('#ffd23f'),
  hot: new THREE.Color('#ff6a1a'), burnt: new THREE.Color('#8f7f70'),
};

function fillMesh(opacity = 0.5) {
  const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({
    transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, toneMapped: false,
  }));
  m.renderOrder = 300;
  return m;
}
// Polígonos en coordenadas (x, v), donde v es Y (vista lateral) o Z (vista superior).
function setPolys(mesh, polys, view) {
  const pos = [];
  for (const poly of polys) {
    const pts = poly.map(([a, b]) => new THREE.Vector2(a, b));
    for (const f of THREE.ShapeUtils.triangulateShape(pts, [])) {
      for (const i of f) {
        const { x, y } = pts[i];
        if (view === 'side') pos.push(x, y, -0.25); else pos.push(x, -0.25, y);
      }
    }
  }
  mesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  mesh.geometry.computeBoundingSphere();
}

function aboveShape(px) {
  const crown = px + CH;
  const pts = [];
  const domeC = crown + 3 - SD;
  for (let i = 0; i <= 16; i++) { const v = -19.3 + (38.6 * i) / 16; pts.push([domeC + Math.sqrt(SD * SD - v * v), v]); }
  const chC = HEAD + DEPTH - S;
  for (let i = 0; i <= 20; i++) { const v = BORE - (2 * BORE * i) / 20; pts.push([Math.max(HEAD, chC + Math.sqrt(S * S - v * v)), v]); }
  return pts;
}
function belowShape(px, view) {
  const u = px + CH - 4.6;
  if (view === 'side') {
    const pts = [];
    const a0 = Math.asin(21.2 / 38.5);
    for (let i = 0; i <= 48; i++) { const a = a0 + ((2 * Math.PI - 2 * a0) * i) / 48; pts.push([38.5 * Math.cos(a), 38.5 * Math.sin(a)]); }
    pts.push([46, -21.2], [46, -BORE], [u, -BORE], [u, BORE], [46, BORE], [46, 21.2]);
    return [pts];
  }
  return [[[-38.5, -19], [38.5, -19], [38.5, -21.2], [46, -21.2], [46, -BORE], [u, -BORE], [u, BORE], [46, BORE], [46, 21.2], [38.5, 21.2], [38.5, 19], [-38.5, 19]]];
}
const transferDucts = [1, -1].map((s) => [
  [16, 19 * s], [44, 19 * s], [46, 20.6 * s], [PORT.bdcCrown, 20.6 * s], [PORT.bdcCrown, BORE * s],
  [PORT.trTop, BORE * s], [PORT.trTop, 24.3 * s], [8, 24.6 * s], [8, 19 * s],
]);

function dotTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 31);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.55, 'rgba(255,255,255,.95)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createFlow(scene) {
  const group = new THREE.Group();
  scene.add(group);
  const tex = dotTexture();
  const above = fillMesh(), below = fillMesh(), intake = fillMesh(0.3), exhaust = fillMesh(0.35), ducts = fillMesh(0.4);
  group.add(above, below, intake, exhaust, ducts);

  const paths = { side: {}, top: {} };
  const curve = (pts, view) => new THREE.CatmullRomCurve3(pts.map(([a, b]) => (view === 'side' ? new THREE.Vector3(a, b, 0.8) : new THREE.Vector3(a, 0.8, b))), false, 'centripetal');
  paths.side.intake = [curve([[-12, 68], [20, 68], [45, 68], [61, 66], [68, 58], [69, 45], [69, 26], [65, 10], [50, -4], [28, -18], [8, -26], [-14, -20]], 'side')];
  paths.side.transfer = [curve([[6, -24], [30, -12], [50, -4], [76, -2], [86, 4], [95, 13], [112, 13], [123, 4], [120, -8], [108, -13]], 'side')];
  paths.side.exhaust = [curve([[122, -6], [104, -10], [89, -15], [85.5, -28], [85.5, -55], [80, -72], [66, -86], [44, -95], [10, -97], [-50, -97], [-90, -97], [-122, -90], [-150, -104], [-176, -97], [-205, -97]], 'side')];
  paths.top.intake = [curve([[60, 2], [52, 6], [30, 10], [8, 12], [-16, 6]], 'top'), curve([[60, -2], [52, -6], [30, -10], [8, -12], [-16, -6]], 'top')];
  paths.top.transfer = [1, -1].map((s) => curve([[4, 12 * s], [20, 21.5 * s], [46, 22.4 * s], [76, 22.4 * s], [84, 19 * s], [87, 9 * s], [100, 6 * s], [118, 8 * s], [126, 3 * s], [116, 0]], 'top'));
  paths.top.exhaust = [curve([[112, 4], [100, 2], [92, 0], [83, 0]], 'top')];

  const colors = { intake: '#7fd4ff', transfer: '#4f9dff', exhaust: '#d9b28c' };
  const counts = { intake: 46, transfer: 46, exhaust: 60 };
  const clouds = {};
  for (const k of ['intake', 'transfer', 'exhaust']) {
    const n = counts[k];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3 * 2), 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color: colors[k], map: tex, size: 9, sizeAttenuation: false, transparent: true, depthWrite: false, depthTest: false, toneMapped: false }));
    pts.renderOrder = 320;
    pts.frustumCulled = false;
    group.add(pts);
    clouds[k] = { pts, n, phase: 0, alpha: 0, jitter: Array.from({ length: n * 2 }, () => [Math.random() - 0.5, Math.random() - 0.5]) };
  }

  const spark = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color: '#fff2a8', blending: THREE.AdditiveBlending, depthTest: false, transparent: true, toneMapped: false }));
  spark.position.set(133.6, 0, 1.5);
  spark.renderOrder = 330;
  group.add(spark);
  const bolts = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#cfe8ff', depthTest: false, toneMapped: false }));
  bolts.renderOrder = 331;
  group.add(bolts);
  const light = new THREE.PointLight('#ffb347', 0, 260, 1.4);
  light.position.set(122, 0, 14);
  group.add(light);

  let lastAngle = 0, view = 'side';

  function update(angle, visible, newView) {
    view = newView;
    group.visible = visible;
    group.position.set(0, 0, view === 'side' ? -0.6 : 0); // acompaña al plano de corte
    let delta = ((angle - lastAngle) % 360 + 540) % 360 - 180;
    lastAngle = angle;
    if (!visible) { light.intensity = 0; return; }
    const c = cycle(angle);
    const d = c.d;
    const ign = 360 - TIMING.ignition;

    // Arriba del pistón
    const col = new THREE.Color();
    let op = 0.5;
    if (d >= ign) { col.copy(C.comp).lerp(C.fire, smooth(ign, ign + 6, d)); op = 0.85; }
    else if (d < TIMING.exOpen) { col.copy(C.fire).lerp(C.hot, smooth(0, 45, d)).lerp(C.burnt, smooth(50, TIMING.exOpen, d)); op = 0.85 - 0.4 * smooth(20, 115, d); }
    else if (d < TIMING.trOpen) { col.copy(C.burnt); op = 0.45; }
    else if (d <= 245) { col.copy(C.burnt).lerp(C.fresh, smooth(TIMING.trOpen, 225, d)); op = 0.45; }
    else { col.copy(C.fresh).lerp(C.comp, smooth(245, ign, d)); op = 0.32 + 0.45 * smooth(245, ign, d); }
    above.material.color.copy(col);
    above.material.opacity = op;
    setPolys(above, [aboveShape(c.px)], view);

    // Debajo del pistón (cárter)
    const press = d <= 55 || d >= 305 ? 0.16 + 0.18 * smooth(305, 415, d < 180 ? d + 360 : d) : d < TIMING.trOpen ? 0.34 + 0.26 * smooth(55, 132, d) : d <= 228 ? 0.6 - 0.4 * smooth(132, 228, d) : 0.1;
    below.material.color.copy(C.fresh).lerp(C.comp, smooth(0.3, 0.6, press));
    below.material.opacity = press;
    setPolys(below, belowShape(c.px, view), view);

    setPolys(ducts, view === 'top' ? transferDucts : [], view);
    ducts.material.color.copy(below.material.color);
    ducts.material.opacity = c.trOpen ? 0.6 : 0.25;

    intake.material.color.copy(C.fresh);
    setPolys(intake, view === 'side' ? [[[-6, 62], [45, 62], [45, 74], [-6, 74]]] : [], view);
    exhaust.material.color.copy(C.burnt);
    exhaust.material.opacity = 0.18 + (c.exOpen ? 0.3 * (1 - smooth(120, 240, d)) : 0);
    setPolys(exhaust, view === 'side' ? [[[76, -19.5], [90.8, -19.5], [94, -45], [77, -45]]] : [[[PORT.bdcCrown, -9.5], [PORT.exTop, -9.5], [PORT.exTop, 9.5], [PORT.bdcCrown, 9.5]]], view);

    // Partículas
    exhaust.visible = view === 'side';
    const flowing = { intake: c.inOpen, transfer: c.trOpen, exhaust: c.exOpen };
    for (const [k, cl] of Object.entries(clouds)) {
      const target = flowing[k] ? 1 : 0;
      cl.alpha += (target - cl.alpha) * Math.min(1, Math.abs(delta) / 10 + 0.02);
      if (flowing[k]) cl.phase = (cl.phase + Math.abs(delta) / (k === 'exhaust' ? 420 : 260)) % 1;
      const list = paths[view][k];
      const attr = cl.pts.geometry.attributes.position;
      const total = cl.n;
      const p = new THREE.Vector3();
      for (let i = 0; i < total; i++) {
        const cu = list[i % list.length];
        const u = (i / total + cl.phase) % 1;
        cu.getPointAt(u, p);
        const [j1, j2] = cl.jitter[i];
        const w = k === 'exhaust' ? 7 : 6;
        attr.setXYZ(i, p.x + j1 * w, view === 'side' ? p.y + j2 * w : 0.8, view === 'side' ? 0.8 : p.z + j2 * 3);
      }
      cl.pts.geometry.setDrawRange(0, total);
      attr.needsUpdate = true;
      cl.pts.material.opacity = cl.alpha * 0.95;
      cl.pts.visible = cl.alpha > 0.03;
    }

    // Chispa y combustión
    const since = d >= ign ? d - ign : d + 360 - ign;
    const sp = since < 14 ? 1 - since / 14 : 0;
    spark.visible = bolts.visible = sp > 0;
    spark.scale.setScalar(6 + 16 * sp);
    spark.material.opacity = sp;
    if (sp > 0) {
      const v = [];
      for (let b = 0; b < 7; b++) {
        let x = 133.6, y = 0, a = Math.PI * (0.5 + Math.random());
        for (let s = 0; s < 3; s++) {
          const nx = x + Math.cos(a) * (2 + Math.random() * 3), ny = y + Math.sin(a) * (2 + Math.random() * 3);
          if (view === 'side') v.push(x, y, 1.6, nx, ny, 1.6); else v.push(x, 1.6, y, nx, 1.6, ny);
          x = nx; y = ny; a += (Math.random() - 0.5) * 1.6;
        }
      }
      bolts.geometry.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
    }
    spark.position.set(133.6, view === 'side' ? 0 : 1.5, view === 'side' ? 1.5 : 0);
    light.intensity = d >= ign || d < 70 ? 900 * (d >= ign ? smooth(ign, 360, d) : 1 - smooth(0, 70, d)) : 0;
  }
  return { update };
}
