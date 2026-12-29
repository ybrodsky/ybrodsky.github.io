import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildModel } from './model.js';
import { createSection, plane } from './section.js';
import { createFlow } from './flow.js';
import { applyPose, cycle, engagement, mod360, smooth } from './kinematics.js';
import { GROUPS, ITEMS, STEPS, SPECS, SOURCES } from './data.js';
import { TIMING } from '../shared/constants.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };

/* ───────── escena ───────── */
const view = $('#view');
const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
view.prepend(renderer.domElement);
const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.75;
const camera = new THREE.PerspectiveCamera(28, 1, 5, 12000);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.09;
controls.minDistance = 90;
controls.maxDistance = 6000;
const sun = new THREE.DirectionalLight(0xfff1de, 1.5); sun.position.set(300, 500, 400);
const rim = new THREE.DirectionalLight(0x9db8ff, 0.9); rim.position.set(-400, 100, -300);
scene.add(sun, rim);

const { nodes } = buildModel(scene);
const section = createSection(renderer, scene, nodes);
const flow = createFlow(scene);
const itemById = new Map(ITEMS.map((i) => [i.id, i]));
ITEMS.forEach((i) => { i.f = 0; i.target = 0; i.hidden = false; });

/* ───────── estado ───────── */
const st = {
  mode: 'explorar', angle: 0, running: false, speed: 90, rpm: 1400, drum: 0,
  explodeP: 0, explodeGoal: null, step: 0, labels: true, ghost: false,
  selected: null, isolated: false, flowView: 'side',
};

/* ───────── cámara ───────── */
const VIEWS = {
  iso: [0.55, 0.42, 0.72], volante: [0, 0, 1], embrague: [0, 0, -1], arriba: [0, 1, 0.001], frente: [1, 0.05, 0],
  despiece: [0.66, 0.56, 0.5],
};
let tween = null;
function boundsFor() {
  const list = [];
  scene.updateMatrixWorld();
  for (const n of nodes) {
    if (!n.holder.visible) continue;
    const b = new THREE.Box3().copy(n.mesh.geometry.boundingBox).applyMatrix4(n.mesh.matrixWorld);
    b.translate(n.e.clone().multiplyScalar(n.item.target).sub(n.holder.position));
    list.push(b);
  }
  return list;
}
function frame(dirName, { box, margin = 1.08, instant = false } = {}) {
  const boxes = box ? [box] : boundsFor();
  if (!boxes.length) return;
  const dir = dirName ? new THREE.Vector3(...VIEWS[dirName]).normalize() : camera.position.clone().sub(controls.target).normalize();
  const up = new THREE.Vector3(0, 1, 0);
  const right = new THREE.Vector3().crossVectors(up, dir).normalize();
  const camUp = new THREE.Vector3().crossVectors(dir, right);
  const tanV = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), tanH = tanV * camera.aspect;
  const corners = boxes.flatMap((b) => Array.from({ length: 8 }, (_, i) => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)));
  // Centro en pantalla: punto medio de la proyección, no de la caja 3D.
  const mid = (axis) => { let lo = Infinity, hi = -Infinity; for (const c of corners) { const v = c.dot(axis); lo = Math.min(lo, v); hi = Math.max(hi, v); } return (lo + hi) / 2; };
  const center = right.clone().multiplyScalar(mid(right)).addScaledVector(camUp, mid(camUp)).addScaledVector(dir, mid(dir));
  let dist = 100;
  for (const c of corners) {
    const p = c.clone().sub(center);
    dist = Math.max(dist, p.dot(dir) + Math.abs(p.dot(right)) * margin / tanH, p.dot(dir) + Math.abs(p.dot(camUp)) * margin / tanV);
  }
  const goal = { pos: center.clone().addScaledVector(dir, dist), target: center };
  if (instant) { camera.position.copy(goal.pos); controls.target.copy(goal.target); tween = null; return; }
  const off0 = camera.position.clone().sub(controls.target);
  const off1 = goal.pos.clone().sub(goal.target);
  tween = { t: 0, t0: controls.target.clone(), t1: goal.target, r0: off0.length(), r1: off1.length(), q: new THREE.Quaternion().setFromUnitVectors(off0.clone().normalize(), off1.clone().normalize()), d0: off0.normalize() };
}
controls.addEventListener('start', () => { tween = null; });
function stepTween(dt) {
  if (!tween) return;
  tween.t = Math.min(1, tween.t + dt / 0.8);
  const k = smooth(0, 1, tween.t);
  controls.target.lerpVectors(tween.t0, tween.t1, k);
  const dir = tween.d0.clone().applyQuaternion(new THREE.Quaternion().slerp(tween.q, k));
  camera.position.copy(controls.target).addScaledVector(dir, THREE.MathUtils.lerp(tween.r0, tween.r1, k));
  if (tween.t >= 1) tween = null;
}
// Encuadre del plano de corte para "Funcionamiento"
function frameFlow() {
  const box = st.flowView === 'side'
    ? new THREE.Box3(new THREE.Vector3(-105, -112, -1), new THREE.Vector3(192, 90, -0.6))
    : new THREE.Box3(new THREE.Vector3(-50, -20, -48), new THREE.Vector3(172, 0, 48));
  frame(st.flowView === 'side' ? 'volante' : 'arriba', { box, margin: 1.02 });
}

/* ───────── despiece ───────── */
const N = STEPS.length, W = 3;
const fraction = (p, k) => smooth(0, 1, (p * (N - 1 + W) - k) / W);
function setExplode(p, snap) {
  st.explodeP = p;
  for (const it of ITEMS) { it.target = fraction(p, it.step); if (snap) it.f = it.target; }
  const s = ITEMS.reduce((m, it) => (it.target > 0.5 ? Math.max(m, it.step + 1) : m), 0);
  st.step = s;
  $('#explode').value = Math.round(p * 1000);
  updateStepText();
}
function setStep(s) {
  st.step = Math.max(0, Math.min(N, s));
  st.explodeGoal = null;
  for (const it of ITEMS) it.target = it.step < st.step ? 1 : 0;
  st.explodeP = st.step ? Math.min(1, (st.step - 1 + W) / (N - 1 + W)) : 0;
  $('#explode').value = Math.round(st.explodeP * 1000);
  updateStepText();
}
function updateStepText() {
  const s = STEPS[st.step - 1];
  $('#stepnum').textContent = st.step ? `Paso ${st.step} de ${N}` : 'Motor armado';
  $('#steptitle').textContent = s ? s[0] : 'Todo en su lugar';
  $('#steptext').textContent = s ? s[1] : 'Tocá “Paso siguiente” para desarmarlo como en el taller, o “Desarmar todo”.';
}
function animateExplode(goal) {
  st.explodeGoal = goal;
  const keep = ITEMS.map((i) => i.target);
  ITEMS.forEach((i) => { i.target = goal; });
  frame(goal ? 'despiece' : 'iso');
  ITEMS.forEach((i, k) => { i.target = keep[k]; });
}

/* ───────── visibilidad, transparencia, selección ───────── */
const SHELL = new Set(['carter_volante', 'carter_embrague', 'tapa_embrague', 'tapa_turbina', 'cilindro', 'tapa_cilindro', 'junta_carter', 'junta_tapa_embrague', 'junta_base', 'junta_tapa', 'silenciador', 'cano_escape', 'carburador', 'cuba', 'filtro_aire', 'multiple_admision']);
function refresh() {
  for (const it of ITEMS) {
    const vis = !it.hidden && (!st.isolated || !st.selected || st.selected === it);
    const ghost = st.ghost && st.mode === 'explorar' && SHELL.has(it.id) && st.selected !== it;
    for (const n of it.nodes) {
      n.holder.visible = vis;
      const m = n.mesh.material;
      if (m.transparent !== ghost) { m.transparent = ghost; m.depthWrite = !ghost; m.needsUpdate = true; }
      m.opacity = ghost ? 0.14 : 1;
      m.emissive.set(st.selected === it ? 0xff3b1f : 0x000000);
      m.emissiveIntensity = 0.42;
    }
  }
  section.update();
  $$('#list [data-id]').forEach((b) => {
    const it = itemById.get(b.dataset.id);
    b.classList.toggle('sel', st.selected === it);
    b.classList.toggle('off', it.hidden);
  });
}
function select(it, { scroll = true } = {}) {
  st.selected = it;
  if (!it) st.isolated = false;
  if (it) it.hidden = false;
  refresh();
  renderInfo();
  if (it) {
    document.body.classList.add('show-info');
    document.body.classList.remove('show-list');
    if (scroll) $(`#list [data-id="${it.id}"]`)?.scrollIntoView({ block: 'nearest' });
  }
}
function renderInfo() {
  const box = $('#info');
  box.replaceChildren();
  const close = el('button', { className: 'close', textContent: '✕', ariaLabel: 'Cerrar ficha', onclick: () => { document.body.classList.remove('show-info'); } });
  const it = st.selected;
  if (!it) {
    box.append(close, el('h2', { textContent: 'El motor' }), el('p', { textContent: 'Tocá una pieza en el modelo o en la lista para ver qué es y qué hace.' }));
    const dl = el('dl');
    SPECS.forEach(([k, v]) => dl.append(el('dt', { textContent: k }), el('dd', { textContent: v })));
    box.append(dl);
    box.append(el('p', { className: 'note', textContent: 'Reconstrucción didáctica. Diámetro, carrera, perno, altura de compresión y dientes de la primaria salen de fichas y catálogos; las demás medidas, formas y posiciones son aproximadas. No sirve para fabricar repuestos. Las versiones posteriores (40,3 × 38,8 mm con láminas) son distintas.' }));
    box.append(el('h3', { textContent: 'Fuentes' }), el('ul', {}, ...SOURCES.map(([t, u]) => el('li', {}, el('a', { href: u, textContent: t, target: '_blank', rel: 'noopener' })))));
    return;
  }
  const [gname, gcolor] = GROUPS[it.group];
  box.append(close, el('div', { className: 'tag', textContent: gname, style: `--c:${gcolor}` }), el('h2', { textContent: it.name }), el('p', { textContent: it.desc }));
  const dl = el('dl');
  [['Material', it.mat], ['Datos', it.spec], ['Fallas y cuidado', it.fail], ['Sale en', `Paso ${it.step + 1}: ${STEPS[it.step][0]}`]]
    .forEach(([k, v]) => { if (v) dl.append(el('dt', { textContent: k }), el('dd', { textContent: v })); });
  box.append(dl);
  box.append(el('div', { className: 'row' },
    el('button', { textContent: st.isolated ? 'Ver todo' : 'Ver sola', onclick: () => { st.isolated = !st.isolated; refresh(); renderInfo(); frame(); } }),
    el('button', { textContent: 'Acercar', onclick: () => {
      const b = new THREE.Box3();
      scene.updateMatrixWorld();
      it.nodes.forEach((n) => b.expandByObject(n.mesh));
      frame(null, { box: b, margin: 2.2 });
    } }),
    el('button', { textContent: 'Ocultar', onclick: () => { it.hidden = true; select(null); } }),
    el('button', { textContent: 'Soltar', onclick: () => select(null) })));
}

/* ───────── lista de piezas ───────── */
function buildList() {
  const list = $('#list');
  for (const [gid, [name, color]] of Object.entries(GROUPS)) {
    const items = ITEMS.filter((i) => i.group === gid);
    const eye = el('button', { className: 'eye', textContent: 'Ocultar', ariaLabel: `Mostrar u ocultar ${name}` });
    eye.onclick = () => {
      const hide = items.some((i) => !i.hidden);
      items.forEach((i) => { i.hidden = hide; });
      eye.textContent = hide ? 'Mostrar' : 'Ocultar';
      st.isolated = false;
      refresh();
    };
    const sec = el('section', {}, el('header', { style: `--c:${color}` }, el('span', { textContent: name }), eye));
    items.forEach((i) => sec.append(el('button', { className: 'part', textContent: i.name, onclick: () => select(i, { scroll: false }) })));
    sec.querySelectorAll('.part').forEach((b, k) => { b.dataset.id = items[k].id; });
    list.append(sec);
  }
  $('#search').oninput = (e) => {
    const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    const q = norm(e.target.value);
    $$('#list section').forEach((s) => {
      let any = false;
      s.querySelectorAll('.part').forEach((b) => { const ok = norm(b.textContent).includes(q); b.hidden = !ok; any ||= ok; });
      s.hidden = !any;
    });
  };
}

/* ───────── modos ───────── */
function setSection(on, axis, pos, flip = false) {
  Object.assign(section.state, { on, axis, pos, flip });
  section.update();
  $$('[data-axis]').forEach((b) => b.classList.toggle('on', b.dataset.axis === axis));
  const range = { x: [-180, 190], y: [-120, 100], z: [-78, 80] }[axis];
  Object.assign($('#secpos'), { min: range[0], max: range[1], value: pos });
}
function setRunning(v) {
  st.running = v;
  $$('.play').forEach((b) => { b.textContent = v ? 'Pausa' : 'Hacer andar'; b.classList.toggle('on', v); });
}
function setMode(mode) {
  const prev = st.mode;
  st.mode = mode;
  document.body.dataset.mode = mode;
  $$('nav button').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
  st.isolated = false;
  ITEMS.forEach((i) => { i.hidden = false; });
  $$('.eye').forEach((b) => { b.textContent = 'Ocultar'; });
  if (mode !== 'despiece') { st.explodeGoal = null; setExplode(0, prev !== 'despiece' || mode !== 'explorar'); }
  setRunning(mode === 'func');
  if (mode === 'func') {
    select(null);
    document.body.classList.remove('show-info', 'show-list');
    setFlowView(st.flowView);
  } else if (mode === 'corte') {
    setSection(true, 'z', -0.6);
    refresh();
    frame('iso');
  } else {
    setSection(false, 'z', -0.6);
    if (mode === 'despiece') { st.angle = 0; setExplode(0, true); }
    refresh();
    requestAnimationFrame(() => frame(mode === 'despiece' ? 'despiece' : 'iso'));
  }
}
function setFlowView(v) {
  st.flowView = v;
  $$('[data-flow]').forEach((b) => b.classList.toggle('on', b.dataset.flow === v));
  setSection(true, v === 'side' ? 'z' : 'y', v === 'side' ? -0.6 : 0);
  // En la vista superior se ocultan piezas que tapan el interior.
  ITEMS.forEach((i) => { i.hidden = v === 'top' && ['cable_bujia', 'bobina_alta'].includes(i.id); });
  refresh();
  requestAnimationFrame(frameFlow);
}

/* ───────── reloj de distribución ───────── */
function buildDial() {
  const svg = $('#dial');
  const NS = 'http://www.w3.org/2000/svg';
  const add = (tag, attrs) => { const e = document.createElementNS(NS, tag); Object.entries(attrs).forEach(([k, v]) => e.setAttribute(k, v)); svg.append(e); return e; };
  const pt = (deg, r) => [60 + r * Math.sin((deg * Math.PI) / 180), 60 - r * Math.cos((deg * Math.PI) / 180)];
  const arc = (a, b, r, color) => {
    const [x0, y0] = pt(a, r), [x1, y1] = pt(b, r);
    add('path', { d: `M${x0} ${y0}A${r} ${r} 0 ${mod360(b - a) > 180 ? 1 : 0} 1 ${x1} ${y1}`, fill: 'none', stroke: color, 'stroke-width': 6 });
  };
  [46, 38, 30].forEach((r) => add('circle', { cx: 60, cy: 60, r, fill: 'none', stroke: 'rgba(255,255,255,.1)', 'stroke-width': 6 }));
  arc(TIMING.exOpen, 360 - TIMING.exOpen, 46, '#d9b28c');
  arc(TIMING.trOpen, 360 - TIMING.trOpen, 38, '#4f9dff');
  arc(360 - TIMING.inOpen, TIMING.inOpen, 30, '#7fe0c0');
  const [ix, iy] = pt(-TIMING.ignition, 52), [jx, jy] = pt(-TIMING.ignition, 24);
  add('line', { x1: ix, y1: iy, x2: jx, y2: jy, stroke: '#ffd23f', 'stroke-width': 2 });
  add('text', { x: 60, y: 7, 'text-anchor': 'middle' }).textContent = 'PMS';
  add('text', { x: 60, y: 119, 'text-anchor': 'middle' }).textContent = 'PMI';
  const needle = add('line', { x1: 60, y1: 60, x2: 60, y2: 12, stroke: '#fff', 'stroke-width': 2.2, 'stroke-linecap': 'round' });
  add('circle', { cx: 60, cy: 60, r: 3.5, fill: '#fff' });
  return (d) => needle.setAttribute('transform', `rotate(${d} 60 60)`);
}
const moveNeedle = buildDial();
function explain(d) {
  if (d >= 360 - TIMING.ignition || d < 8) return 'La bujía enciende la mezcla comprimida un poco antes del punto muerto superior (PMS), para que la presión máxima llegue justo cuando el pistón empieza a bajar.';
  if (d < TIMING.inOpen) return 'Los gases empujan el pistón: es la única carrera que entrega trabajo. Abajo, la falda todavía deja abierta la admisión.';
  if (d < TIMING.exOpen) return 'El pistón sigue bajando. La falda tapó la admisión y ahora el pistón precomprime la mezcla que quedó en el cárter.';
  if (d < TIMING.trOpen) return 'La cabeza del pistón destapa el escape. Los gases quemados salen solos porque todavía tienen presión.';
  if (d <= 360 - TIMING.trOpen) return 'Se abren las transferencias: la mezcla del cárter sube por los costados, da una vuelta por la culata y ayuda a barrer los gases quemados.';
  if (d < 360 - TIMING.exOpen) return 'El pistón subiendo tapa las transferencias. El escape sigue abierto un instante y algo de mezcla puede perderse.';
  if (d < 360 - TIMING.inOpen) return 'Todo cerrado arriba: se comprime la mezcla. Abajo el pistón que sube genera depresión en el cárter.';
  return 'Sigue la compresión arriba. La falda destapó la admisión y la depresión chupa mezcla nueva desde el carburador.';
}
let lastPhase = '';
function updateHud() {
  const c = cycle(st.angle);
  moveNeedle(c.d);
  $('#deg').textContent = `${Math.round(c.d) % 360}°`;
  if (document.activeElement !== $('#angle')) $('#angle').value = Math.round(c.d);
  const txt = explain(c.d);
  const key = c.top + c.bottom + txt;
  if (key !== lastPhase) {
    lastPhase = key;
    $('#ph-top').textContent = c.top;
    $('#ph-bot').textContent = c.bottom;
    $('#ph-txt').textContent = txt;
  }
  const e = engagement(st.rpm);
  $('#clutch').textContent = e < 0.02 ? 'Embrague suelto: la rueda no tira' : e < 0.98 ? 'Embrague patinando' : 'Embrague acoplado';
}

/* ───────── etiquetas sobre las piezas ───────── */
const labelLayer = $('#labels');
const labelEls = new Map();
const tmpBox = new THREE.Box3(), v3 = new THREE.Vector3();
ITEMS.forEach((it) => {
  const d = el('button', { textContent: it.name.replace(/ \(.*\)/, ''), hidden: true, onclick: () => select(it) });
  labelLayer.append(d);
  labelEls.set(it, d);
});
function updateLabels() {
  const active = st.mode === 'despiece' && st.labels;
  const w = view.clientWidth, h = view.clientHeight;
  const cand = [];
  for (const it of ITEMS) {
    const d = labelEls.get(it);
    if (!active || it.f < 0.9 || it.hidden || !it.nodes[0].holder.visible) { d.hidden = true; continue; }
    const n = it.nodes[0];
    tmpBox.copy(n.mesh.geometry.boundingBox).applyMatrix4(n.mesh.matrixWorld);
    tmpBox.getCenter(v3);
    const size = tmpBox.getSize(new THREE.Vector3()).length();
    v3.project(camera);
    cand.push({ d, x: ((v3.x + 1) / 2) * w, y: ((1 - v3.y) / 2) * h, size: size + (st.selected === it ? 1e4 : 0), z: v3.z });
  }
  cand.sort((a, b) => b.size - a.size);
  const placed = [];
  for (const c of cand) {
    c.d.hidden = false;
    const bw = c.d.offsetWidth, bh = c.d.offsetHeight;
    const r = [c.x - bw / 2, c.y - bh / 2, c.x + bw / 2, c.y + bh / 2];
    if (c.z > 1 || r[0] < 0 || r[2] > w || r[1] < 0 || r[3] > h || placed.some((p) => r[0] < p[2] && r[2] > p[0] && r[1] < p[3] && r[3] > p[1])) { c.d.hidden = true; continue; }
    placed.push(r);
    c.d.style.transform = `translate(${r[0]}px, ${r[1]}px)`;
  }
}

/* ───────── interacción con el modelo ───────── */
const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
function pick(ev) {
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ptr, camera);
  const meshes = nodes.filter((n) => n.holder.visible && !(n.mesh.material.transparent)).map((n) => n.mesh);
  const hits = ray.intersectObjects(meshes, false).filter((h) => !section.state.on || plane.distanceToPoint(h.point) >= 0);
  return hits[0]?.object.userData.node.item ?? null;
}
let down = null;
const tip = $('#tip');
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; tip.hidden = true; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) select(pick(e));
  down = null;
});
let hoverQueued = null;
renderer.domElement.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !down) hoverQueued = e; });
renderer.domElement.addEventListener('pointerleave', () => { hoverQueued = null; tip.hidden = true; });
function hover() {
  if (!hoverQueued) return;
  const e = hoverQueued; hoverQueued = null;
  const it = pick(e);
  tip.hidden = !it;
  renderer.domElement.style.cursor = it ? 'pointer' : 'grab';
  if (it) {
    const r = view.getBoundingClientRect();
    tip.textContent = it.name;
    tip.style.transform = `translate(${Math.min(e.clientX - r.left + 14, r.width - tip.offsetWidth - 6)}px, ${e.clientY - r.top + 14}px)`;
  }
}

/* ───────── controles ───────── */
$$('nav button').forEach((b) => { b.onclick = () => setMode(b.dataset.mode); });
$$('[data-view]').forEach((b) => { b.onclick = () => frame(b.dataset.view); });
$('#toggle-list').onclick = () => { document.body.classList.toggle('show-list'); document.body.classList.remove('show-info'); };
$('#toggle-info').onclick = () => { document.body.classList.toggle('show-info'); document.body.classList.remove('show-list'); };
$('#ghost').onchange = (e) => { st.ghost = e.target.checked; refresh(); };
$$('.play').forEach((b) => { b.onclick = () => setRunning(!st.running); });
$('#explode').oninput = (e) => { st.explodeGoal = null; setExplode(e.target.value / 1000, true); };
$('#explode').onchange = () => frame();
$('#disassemble').onclick = () => animateExplode(1);
$('#assemble').onclick = () => animateExplode(0);
$('#prev').onclick = () => { setStep(st.step - 1); frame(); };
$('#next').onclick = () => { setStep(st.step + 1); frame(); };
$('#labelsChk').onchange = (e) => { st.labels = e.target.checked; };
$$('[data-axis]').forEach((b) => { b.onclick = () => setSection(true, b.dataset.axis, b.dataset.axis === 'z' ? -0.6 : b.dataset.axis === 'x' ? 82 : 0, section.state.flip); });
$('#secpos').oninput = (e) => { section.state.pos = Number(e.target.value); section.update(); };
$('#flip').onclick = () => { section.state.flip = !section.state.flip; section.update(); };
$('#speed').oninput = (e) => { st.speed = Number(e.target.value); $('#speedv').textContent = `${st.speed}°/s`; };
$('#rpm').oninput = (e) => { st.rpm = Number(e.target.value); $('#rpmv').textContent = `${st.rpm} rpm`; };
$('#angle').oninput = (e) => { setRunning(false); st.angle = Number(e.target.value); };
$$('[data-jump]').forEach((b) => { b.onclick = () => { setRunning(false); st.angle = Number(b.dataset.jump); }; });
$$('[data-flow]').forEach((b) => { b.onclick = () => setFlowView(b.dataset.flow); });
addEventListener('keydown', (e) => {
  if (e.target.matches('input')) return;
  if (e.code === 'Space') { e.preventDefault(); setRunning(!st.running); }
  if (e.key === 'Escape') select(null);
  if (st.mode === 'despiece' && e.key === 'ArrowRight') { setStep(st.step + 1); frame(); }
  if (st.mode === 'despiece' && e.key === 'ArrowLeft') { setStep(st.step - 1); frame(); }
});

/* ───────── bucle ───────── */
function resize() {
  const w = view.clientWidth, h = view.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
let resizeTimer;
new ResizeObserver(() => {
  resize();
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => (st.mode === 'func' ? frameFlow() : frame()), 120);
}).observe(view);

let last = performance.now();
function tick(now) {
  const real = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.05, real);
  last = now;
  if (st.explodeGoal !== null) {
    const dir = Math.sign(st.explodeGoal - st.explodeP);
    const p = st.explodeP + dir * Math.min(0.2, real) / 7;
    const done = dir === 0 || (dir > 0 ? p >= st.explodeGoal : p <= st.explodeGoal);
    setExplode(done ? st.explodeGoal : p, true);
    if (done) st.explodeGoal = null;
  }
  for (const it of ITEMS) {
    if (it.f !== it.target) it.f += Math.sign(it.target - it.f) * Math.min(Math.abs(it.target - it.f), Math.min(0.2, real) * 1.6);
    const k = smooth(0, 1, it.f);
    for (const n of it.nodes) n.holder.position.copy(n.e).multiplyScalar(k);
  }
  if (st.running) {
    const delta = st.speed * dt;
    st.angle = mod360(st.angle + delta);
    st.drum += (delta * Math.PI / 180) * engagement(st.rpm);
  }
  applyPose(nodes, st);
  flow.update(st.angle, st.mode === 'func', st.flowView);
  updateHud();
  stepTween(Math.min(0.25, real)); // la cámara no se arrastra en equipos lentos
  controls.update();
  renderer.render(scene, camera);
  updateLabels();
  hover();
  requestAnimationFrame(tick);
}

buildList();
renderInfo();
resize();
setExplode(0, true);
applyPose(nodes, st);
document.body.dataset.mode = 'explorar';
frame('iso', { instant: true });
requestAnimationFrame(tick);
$('#loading').remove();
window.__motor = { st, setMode, setExplode, setStep, frame, select, ITEMS, setFlowView, setSection, setRunning, camera, controls };
