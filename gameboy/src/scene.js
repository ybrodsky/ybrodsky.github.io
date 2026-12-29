// Escena 3D: cámara, animación de piezas, selección, energía/arranque y flujo.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildModel, BENCH_SPOTS, SCREW_TRAY } from './model.js';
import { PARTS, STEPS, effectsOf } from './data.js';
import { Machine, assemble, hex } from './cpu.js';
import { PROGRAMS } from './programs.js';
import { createLCD } from './lcd.js';
import { createAudio } from './audio.js';
import { createFlow, COLORS } from './flow.js';

// Al elegir desde la lista: qué dejar a la vista y desde dónde mirar
const CPU = ['cpuBoard'], FB = ['frontBoard'];
const CONTEXT = {
  cpuBoard: CPU, soc: CPU, vram: CPU, wram: CPU, crystal: CPU, amp: CPU, cartSlot: CPU, powerSwitch: CPU, volume: CPU, linkPort: CPU,
  cpuScrews: ['cpuBoard', 'cpuScrews'], frontBoard: FB, lcd: FB, contrast: FB, led: FB, speaker: FB, frontScrews: ['frontBoard', 'frontScrews'],
  cart: ['cart'], cartRom: ['cart'], cartMbc: ['cart'], cartSram: ['cart'], cartBatt: ['cart'], dcBoard: ['dcBoard'], jackBoard: ['jackBoard'],
  ribbon: ['ribbon', 'frontBoard', 'cpuBoard'], padDpad: ['padDpad'], padAB: ['padAB'], padSS: ['padSS'], btnSS: ['padSS'],
  batteries: ['batteries'], batteryCover: ['batteryCover'], shellBack: ['shellBack'], caseScrews: ['shellBack', 'caseScrews'],
};
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const ease = (t) => t * t * (3 - 2 * t);
const HIDDEN_IN_BENCH = ['shellFront', 'lens', 'shellBack', 'batteryCover', 'batteries', 'caseScrews', 'cpuScrews', 'frontScrews'];
const BENCH_LABELS = ['soc', 'vram', 'wram', 'cartRom', 'lcd', 'amp', 'volume', 'linkPort', 'speaker', 'jackBoard'];
const EXPLODE_LABELS = ['shellFront', 'lens', 'dpad', 'btnAB', 'padAB', 'frontBoard', 'lcd', 'speaker', 'ribbon', 'cpuBoard', 'soc', 'dcBoard', 'jackBoard', 'cart', 'shellBack', 'batteries', 'batteryCover', 'caseScrews', 'powerSwitch'];

export function createScene(viewEl) {
  const listeners = {};
  const on = (name, fn) => ((listeners[name] ||= []).push(fn));
  const emit = (name, data) => (listeners[name] || []).forEach((fn) => fn(data));

  const S = {
    mode: 'explore', switchOn: true, adapter: false, phones: false, xray: false, explode: 0, labels: false,
    selected: null, isolate: false, context: null, removed: new Set(), fault: null, challenge: null,
    contrast: 0.5, volume: 0.7, program: 'demo', simProgram: 'suma', simRun: 'pause', speed: 1, pressStrip: false,
  };

  // ---------------- three
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  viewEl.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
  camera.position.set(14, 5, 38);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.minDistance = 6;
  controls.maxDistance = 160;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x303848, 1.7));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(8, 14, 18); scene.add(sun);
  const fill = new THREE.DirectionalLight(0x9fbcff, 0.9); fill.position.set(-12, -4, -14); scene.add(fill);

  const lcd = createLCD();
  const audio = createAudio();
  const model = buildModel(lcd.canvas);
  const { parts, front, boards, root } = model;
  scene.add(root);
  const flow = createFlow(scene, model);

  // materiales propios por pieza (para resaltar sin contagiar)
  const partMeshes = {};
  for (const [id, p] of Object.entries(parts)) {
    const map = new Map();
    partMeshes[id] = [];
    const visit = (o) => {
      if (o !== p.group && o.userData.partId) return;
      if (o.isMesh) {
        const clone = (m) => { if (!map.has(m)) map.set(m, m.clone()); return map.get(m); };
        o.material = Array.isArray(o.material) ? o.material.map(clone) : clone(o.material);
        partMeshes[id].push(o);
      }
      o.children.forEach(visit);
    };
    visit(p.group);
  }
  const allMats = (id) => partMeshes[id].flatMap((m) => m.material);
  const xrayMats = [...new Set(['shellFront', 'shellBack', 'batteryCover', 'lens'].flatMap(allMats)
    .concat(parts.cart.lids.flatMap((l) => l.children.flatMap((m) => m.material))))];
  const baseOpacity = new Map(xrayMats.map((m) => [m, { o: m.opacity, t: m.transparent, d: m.depthWrite }]));
  const ledMats = allMats('led');
  // el vidrio del visor no debe interceptar clics
  partMeshes.lens.forEach((m) => { if (m.geometry.type === 'PlaneGeometry') m.raycast = () => {}; });

  // centros locales (posición armada)
  root.updateMatrixWorld(true);
  const center = {}, size = {};
  for (const [id, p] of Object.entries(parts)) {
    if (id === 'ribbon') { center[id] = V(0, -3.8, 0.3); continue; }
    const b = new THREE.Box3().setFromObject(p.group);
    center[id] = b.getCenter(V()); size[id] = b.getSize(V());
    p.t = 0;
  }
  const FRONT_OPEN = { pos: V(-10.5, 0, 1.7), ry: Math.PI };
  const BOARDS_OUT = V(BENCH_SPOTS.cpuBoard[0], 0, 0.3);
  const matrixOf = (pos, ry) => new THREE.Matrix4().compose(pos, new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), V(1, 1, 1));
  const parentOpen = (p) => (p.group.parent === front ? matrixOf(FRONT_OPEN.pos, FRONT_OPEN.ry)
    : p.group.parent === boards ? matrixOf(BOARDS_OUT, 0) : new THREE.Matrix4());
  for (const [id, spot] of Object.entries(BENCH_SPOTS)) {
    if (id === 'cpuBoard') continue;
    const p = parts[id];
    p.removedRot = id === 'frontBoard' ? Math.PI : 0;
    const local = V(...spot).add(V(0, 0, 0.6)).applyMatrix4(parentOpen(p).invert());
    p.removed.copy(local.sub(center[id].clone().applyAxisAngle(V(0, 1, 0), p.removedRot)));
  }
  for (const id of ['caseScrews', 'cpuScrews', 'frontScrews']) {
    const [x0, y] = SCREW_TRAY[id], inv = parentOpen(parts[id]).invert();
    parts[id].screws.forEach((s, i) => { s.userData.tray = V(x0 + i * 0.75, y, 0.8).applyMatrix4(inv); });
  }

  // ---------------- máquina y energía
  const machine = new Machine();
  let custom = null;
  const programSource = () => (S.program === 'custom' ? custom : PROGRAMS.find((p) => p.id === S.program).src);
  const loadProgram = () => { machine.load(assemble(programSource())); sim.queue = []; };
  const sim = { queue: [], timer: 0, last: null, instr: null };
  const keys = new Set();

  const faultId = () => (S.challenge ? S.challenge.fault : S.fault);
  const fx = () => effectsOf(faultId());
  const hasPower = () => {
    const e = fx();
    return S.switchOn && (S.adapter ? e.vccDC : e.vccBatt && !S.removed.has('batteries'));
  };
  const connected = () => !S.removed.has('ribbon');
  const boot = { t: 0, dinged: false, wasPowered: false };
  function restartBoot(skip = false) {
    boot.t = skip ? 10 : 0; boot.dinged = skip; boot.wasPowered = hasPower();
    loadProgram();
    emit('sim', null);
  }
  const bootKind = () => (S.removed.has('cart') ? 'blackbox' : fx().boot);
  const frozen = () => {
    const k = bootKind();
    return k === 'dead' || k === 'blackbox' || k === 'badlogo' || !fx().osc || (k === 'crash' && boot.t > 3.4);
  };
  const running = () => hasPower() && boot.t > 2.8 && !frozen();

  function playSound(freq, vol = 1, opts = {}) {
    const e = fx();
    const state = S.phones ? e.phn : connected() ? e.spk : 'none';
    audio.tone(freq, { vol: S.volume * vol, state, phones: S.phones, ...opts });
  }
  function ding() { playSound(1048, 0.8, { dur: 0.09 }); playSound(2097, 0.8, { dur: 0.6, when: 0.09 }); }

  machine.onEvent = (ev) => {
    if (ev.type === 'sound') {
      playSound(ev.freq, ev.volume, { dur: 0.7 });
      if (S.mode === 'sim') flow.send(S.phones ? 'phones' : 'audio', { color: COLORS.audio, label: `♪ ${Math.round(ev.freq)} Hz`, dur: 2.2 / Math.sqrt(S.speed), delay: 0.4 });
    } else if (ev.type === 'serial' && S.mode === 'sim') {
      for (let i = 0; i < 8; i++) flow.send('serial', { color: COLORS.data, label: i === 0 ? `bits de ${hex(ev.byte)}` : '', dur: 1.2, delay: 0.3 + i * 0.16 });
    }
  };

  // ---------------- simulación paso a paso
  const DEV_ROUTE = { rom: 'rom', sram: 'sram', wram: 'wram', vram: 'vram', serial: 'serial' };
  function animateStep(st, dur) {
    if (st.kind === 'internal') { flow.pulse('soc'); return; }
    const addr = hex(st.addr, 4), data = hex(st.data);
    let route = DEV_ROUTE[st.dev];
    if (st.dev === 'joyp') route = (machine.io[0] & 0x20) ? 'joyp' : 'joypAB';
    if (!route) {
      const color = st.kind === 'read' ? COLORS.addr : COLORS.data;
      flow.pulse('soc', color);
      flow.send('self', { color, label: `${addr} ${st.kind === 'read' ? '→' : '←'} ${data}`, dur: dur * 0.75 });
      return;
    }
    if (st.kind === 'read') {
      flow.send(route, { color: COLORS.addr, label: addr, dur: dur * 0.45 });
      flow.send(route, { color: COLORS.data, label: data, dur: dur * 0.45, reverse: true, delay: dur * 0.45 });
    } else {
      flow.send(route, { color: COLORS.addr, label: addr, dur: dur * 0.7, lift: 0.9 });
      flow.send(route, { color: COLORS.data, label: data, dur: dur * 0.7, delay: dur * 0.12 });
      if (st.dev === 'vram') flow.send('lcd', { color: COLORS.video, label: 'píxeles', dur: dur * 0.9, delay: dur * 0.7 });
    }
  }
  const stepDur = () => 1.6 / S.speed;
  function syncPressed() {
    const e = fx();
    machine.pressed = new Set(connected() ? [...keys].filter((k) => !e.dead.includes(k)) : []);
  }
  function ensureRunningForSim() {
    if (!S.switchOn) { S.switchOn = true; emit('power'); restartBoot(true); }
    if (boot.t < 2.8) { boot.t = 10; boot.dinged = true; }
    return running();
  }
  function microStep() {
    if (!ensureRunningForSim()) { emit('sim', { blocked: true }); return false; }
    if (!sim.queue.length) {
      syncPressed();
      sim.instr = machine.step();
      sim.queue = [...sim.instr.steps];
    }
    const st = sim.queue.shift();
    sim.last = st;
    flow.clear();
    animateStep(st, stepDur());
    emit('sim', { step: st, instr: sim.instr, remaining: sim.queue.length });
    return true;
  }
  function instructionStep() {
    if (!ensureRunningForSim()) { emit('sim', { blocked: true }); return; }
    if (!sim.queue.length) { syncPressed(); sim.instr = machine.step(); sim.queue = [...sim.instr.steps]; }
    const rest = sim.queue.splice(0);
    flow.clear();
    const d = stepDur() * 0.6;
    pending = rest.map((st, i) => ({ st, at: i * d, d }));
    pendingT = 0;
    sim.last = rest[rest.length - 1];
    emit('sim', { step: sim.last, instr: sim.instr, remaining: 0, all: rest });
  }
  let pending = [], pendingT = 0;
  function setRun(mode) {
    S.simRun = mode;
    sim.timer = 0;
    pending = [];
    if (mode === 'turbo') { flow.clear(); sim.queue = []; if (!ensureRunningForSim()) emit('sim', { blocked: true }); }
    emit('run', mode);
  }
  function resetSim() { setRun('pause'); flow.clear(); sim.instr = null; sim.last = null; restartBoot(true); }

  // ---------------- cámara
  let camGoal = null;
  controls.addEventListener('start', () => { camGoal = null; });
  function fitBox(box, dir, margin = 1.12) {
    const c = box.getCenter(V()), s = box.getSize(V());
    const d = dir ? dir.clone().normalize() : camera.position.clone().sub(controls.target).normalize();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const right = V().crossVectors(V(0, 1, 0), d).normalize(), up = V().crossVectors(d, right);
    let w = 0, h = 0, depth = 0;
    for (let i = 0; i < 8; i++) {
      const p = V(i & 1 ? s.x : -s.x, i & 2 ? s.y : -s.y, i & 4 ? s.z : -s.z).multiplyScalar(0.5);
      w = Math.max(w, Math.abs(p.dot(right))); h = Math.max(h, Math.abs(p.dot(up))); depth = Math.max(depth, p.dot(d));
    }
    const dist = Math.max(h / tan, w / (tan * camera.aspect)) * margin + depth;
    camGoal = { pos: c.clone().addScaledVector(d, dist), target: c };
  }
  // caja de la disposición final (se aplica, se mide y se deshace)
  function layoutBox() {
    const snapshot = [];
    root.traverse((o) => snapshot.push([o, o.position.clone(), o.rotation.clone()]));
    applyLayout(1e3);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3();
    root.traverseVisible((o) => { if (o.isMesh && o.parent.userData.partId !== 'ribbon') box.expandByObject(o); });
    snapshot.forEach(([o, p, r]) => { o.position.copy(p); o.rotation.copy(r); });
    for (const p of Object.values(parts)) p.t = p.tPrev ?? p.t;
    bench = benchPrev; explodeNow = explodePrev; frontT = frontPrev; boardsT = boardsPrev;
    root.updateMatrixWorld(true);
    return box;
  }
  const DIRS = { front: V(0, 0, 1), back: V(0, 0.05, -1), iso: V(0.45, 0.2, 1), top: V(0, 1, 0.25), left: V(-1, 0.1, 0.35), right: V(1, 0.1, 0.35) };
  function view(name) { fitBox(layoutBox(), DIRS[name], S.mode === 'explore' && S.explode < 0.05 ? 1.2 : 1.06); }
  function frame() {
    if (S.mode === 'sim') view('front');
    else if (S.mode === 'disasm') view('front');
    else if (S.explode > 0.05) fitBox(layoutBox(), V(1, 0.25, 0.45), 1.02);
    else view('iso');
  }
  function focusPart(id) {
    root.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(parts[id].group);
    if (id === 'ribbon') box.setFromObject(parts.frontBoard.group).expandByObject(parts.cpuBoard.group);
    if (box.isEmpty()) return;
    const board = S.context && !S.isolate && S.context[0] !== id && id !== 'ribbon';
    box.expandByScalar(board ? 1.7 : 0.7);
    let dir = V(0.3, 0.18, 1);
    if (['cartSlot', 'shellBack', 'batteries', 'batteryCover', 'caseScrews'].includes(id)) dir = V(0.3, 0.2, -1);
    if (id === 'ribbon') dir = V(0.7, 0.65, 0.3);
    fitBox(box, dir, 1.15);
  }
  // selección desde la lista: deja a la vista la placa que corresponde
  function reveal(id) {
    S.isolate = false;
    S.explode = id === 'ribbon' ? 1 : 0;
    S.context = CONTEXT[id] || null;
    select(id, 'list');
    clearTimeout(revealT);
    revealT = setTimeout(() => S.selected === id && focusPart(id), id === 'ribbon' || explodeNow > 0.05 ? 700 : 30);
  }
  let revealT;

  // ---------------- disposición y animación
  let bench = 0, explodeNow = 0, frontT = 0, boardsT = 0;
  let benchPrev = 0, explodePrev = 0, frontPrev = 0, boardsPrev = 0;
  const approach = (cur, goal, dt, speed) => (Math.abs(goal - cur) <= dt * speed ? goal : cur + Math.sign(goal - cur) * dt * speed);
  function applyLayout(dt) {
    for (const p of Object.values(parts)) p.tPrev = p.t;
    benchPrev = bench; explodePrev = explodeNow; frontPrev = frontT; boardsPrev = boardsT;
    bench = approach(bench, S.mode === 'sim' ? 1 : 0, dt, 1.3);
    explodeNow = approach(explodeNow, S.mode === 'explore' ? S.explode : 0, dt, 1.8);
    frontT = approach(frontT, S.removed.has('frontHalf') ? 1 : 0, dt, 0.9);
    boardsT = approach(boardsT, S.removed.has('cpuBoard') ? 1 : 0, dt, 1.0);
    const b = ease(bench), f = ease(frontT);

    front.position.copy(FRONT_OPEN.pos).multiplyScalar(f);
    front.position.z += Math.sin(Math.PI * f) * 4;
    front.position.lerp(V(-10.5, 0, 0), b);
    front.rotation.y = FRONT_OPEN.ry * f * (1 - b);
    boards.position.copy(BOARDS_OUT).multiplyScalar(ease(boardsT));
    boards.position.z += Math.sin(Math.PI * ease(boardsT)) * 3;

    for (const [id, p] of Object.entries(parts)) {
      if (id === 'ribbon') { p.t = approach(p.t, S.removed.has('ribbon') ? 1 : 0, dt, 1.2); continue; }
      if (id === 'cpuBoard') continue;
      p.t = approach(p.t, S.removed.has(id) ? 1 : 0, dt, p.screws ? 0.8 : 1.1);
      const e = ease(p.t);
      if (p.screws) {
        p.group.position.copy(p.explode).multiplyScalar(explodeNow);
        for (const s of p.screws) {
          const out = Math.min(1, p.t / 0.4), fly = ease(Math.max(0, (p.t - 0.4) / 0.6));
          s.position.copy(s.userData.home);
          s.position.z += s.userData.dir * out * 1.4;
          s.position.lerp(s.userData.tray, fly);
          s.rotation.z = out * Math.PI * 6 * -s.userData.dir;
          s.rotation.y = s.userData.dir < 0 && p.group.parent === root ? Math.PI * fly : 0;
        }
        continue;
      }
      p.group.position.copy(p.explode).multiplyScalar(explodeNow).addScaledVector(p.removed, e);
      p.group.position.z += Math.sin(Math.PI * e) * (p.group.parent === front ? -2.5 : 2.5);
      p.group.rotation.y = p.removedRot * e;
    }
    // disposición de banco para el simulador
    if (b > 0) {
      parts.cart.group.position.lerp(V(10.6, -3.4, 0.8), b);
      parts.cartRom.group.position.addScaledVector(V(0, 0, 0.1), b);
    }
    // cartucho: las dos tapas se separan en vista explotada
    parts.cart.lids.forEach((l) => { l.position.z = l.userData.lidDir * explodeNow * 1.6; l.visible = bench < 0.5; });
  }

  function visibility() {
    const ex = S.mode === 'explore';
    const show = !ex ? null : S.isolate && S.selected ? [S.selected] : S.context;
    for (const [id, p] of Object.entries(parts)) p.group.visible = !(bench > 0.5 && HIDDEN_IN_BENCH.includes(id));
    if (!show) { for (const id in partMeshes) partMeshes[id].forEach((m) => (m.visible = true)); return; }
    const keep = new Set();
    show.forEach((id) => parts[id].group.traverse((o) => keep.add(o)));
    // al mirar un chip del cartucho se quitan las tapas
    if (ex && /^cart(Rom|Mbc|Sram|Batt)$/.test(S.selected)) parts.cart.lids.forEach((l) => l.traverse((o) => keep.delete(o)));
    for (const id in partMeshes) partMeshes[id].forEach((m) => (m.visible = keep.has(m)));
  }

  function applyXray() {
    for (const m of xrayMats) {
      const b = baseOpacity.get(m);
      m.transparent = S.xray || b.t;
      m.opacity = S.xray ? Math.min(b.o, 0.14) : b.o;
      m.depthWrite = S.xray ? false : b.d;
      m.needsUpdate = true;
    }
  }

  let lit = [];
  function highlight(time) {
    const id = S.selected;
    lit.forEach((m) => { m.emissive?.setHex(0); m.emissiveIntensity = 1; });
    lit = [];
    if (!id || (S.isolate && S.mode === 'explore')) return;
    const k = 0.45 + Math.sin(time * 4) * 0.2;
    parts[id].group.traverse((o) => {
      if (!o.isMesh) return;
      [].concat(o.material).forEach((m) => {
        if (!m.emissive || ledMats.includes(m)) return;
        m.emissive.setHex(0x1d6fe0); m.emissiveIntensity = k; lit.push(m);
      });
    });
  }

  // ---------------- selección e interacción
  const ray = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  function pick(ev) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    for (const hit of ray.intersectObject(root, true)) {
      let o = hit.object, visible = true, id = null, key = null;
      while (o) {
        if (!o.visible) visible = false;
        if (!key && o.userData.key) key = o.userData.key;
        if (!id && o.userData.partId) id = o.userData.partId;
        o = o.parent;
      }
      if (!visible || !id) continue;
      if (S.xray && [].concat(hit.object.material).some((m) => xrayMats.includes(m))) continue;
      return { id, key };
    }
    return null;
  }

  function select(id, from = '3d') {
    S.selected = id;
    if (!id) { S.isolate = false; S.context = null; }
    emit('select', { id, from });
  }

  // ----- desarme / armado
  const stepOf = (id) => STEPS.find((s) => s.id === id);
  // Sube por la jerarquía hasta encontrar la pieza que tiene un paso de desarme
  function removableFor(id) {
    let g = parts[id].group;
    while (g) {
      const pid = g.userData.partId;
      if (pid === 'shellFront' && !S.removed.has('frontHalf')) return 'frontHalf';
      if (pid === 'shellBack' && !S.removed.has('frontHalf')) return 'frontHalf';
      if (pid && stepOf(pid)) return pid;
      g = g.parent;
    }
    return null;
  }
  const blockers = (id) => (S.removed.has(id)
    ? STEPS.filter((s) => s.req.includes(id) && S.removed.has(s.id)) // para rearmar
    : stepOf(id).req.filter((r) => !S.removed.has(r)).map(stepOf)); // para retirar
  function toggleStep(id, { quiet = false } = {}) {
    const s = stepOf(id), wasOut = S.removed.has(id), bl = blockers(id);
    if (bl.length) {
      if (!quiet) emit('toast', `${wasOut ? 'Antes de volver a poner' : 'Antes'}: ${bl.map((b) => (wasOut ? `reponé «${b.title}»` : b.title)).join(' · ')}`);
      return false;
    }
    wasOut ? S.removed.delete(id) : S.removed.add(id);
    syncPower();
    emit('disasm', { id, removed: !wasOut, step: s });
    return true;
  }
  const nextStep = (assembling) => (assembling
    ? [...STEPS].reverse().find((s) => S.removed.has(s.id) && !blockers(s.id).length)
    : STEPS.find((s) => !s.optional && !S.removed.has(s.id) && !blockers(s.id).length));
  let autoTimer = 0, autoDir = null;
  function auto(dir) { autoDir = dir; autoTimer = 0; }

  function setMode(mode) {
    if (mode === S.mode) return;
    const from = S.mode;
    if (from === 'sim') {
      setRun('pause'); flow.clear(); sim.queue = [];
      S.simProgram = S.program; S.program = 'demo';
    }
    if (mode !== 'disasm' && S.removed.size) { S.removed.clear(); emit('toast', 'Consola rearmada.'); emit('disasm', {}); }
    autoDir = null;
    if (mode !== 'diag' && S.challenge) { S.challenge = null; restartBoot(); emit('fault'); }
    S.mode = mode;
    S.isolate = false;
    S.context = null;
    S.selected = null;
    syncPower();
    if (mode === 'sim') { S.switchOn = true; S.program = S.simProgram; restartBoot(true); }
    else if (mode === 'disasm') { S.switchOn = false; setTimeout(() => emit('toast', 'Apagué la consola: nunca se desarma encendida.'), 0); }
    else { if (from === 'disasm') S.switchOn = true; if (from === 'sim') restartBoot(true); }
    boot.wasPowered = hasPower();
    if (from === 'disasm' && hasPower()) restartBoot();
    emit('power');
    emit('mode', mode);
    frame();
  }

  function syncPower() {
    const p = hasPower();
    if (p !== boot.wasPowered) {
      boot.wasPowered = p;
      if (p) restartBoot(); else { setRun('pause'); flow.clear(); }
    }
  }
  function togglePower(v = !S.switchOn) { S.switchOn = v; audio.ensure(); syncPower(); emit('power'); }
  function setFault(id) {
    S.fault = id;
    restartBoot();
    boot.wasPowered = hasPower();
    emit('fault');
  }

  function setKey(k, down) {
    down ? keys.add(k) : keys.delete(k);
    syncPressed();
    emit('keys', keys);
  }

  let downAt = null, heldKey = null;
  const el = renderer.domElement;
  el.addEventListener('pointerdown', (ev) => {
    if (ev.button !== 0) return;
    audio.ensure();
    downAt = [ev.clientX, ev.clientY];
    const h = pick(ev);
    if (h?.key && S.mode !== 'disasm') { heldKey = h.key; setKey(h.key, true); }
  });
  window.addEventListener('pointerup', (ev) => {
    if (heldKey) { setKey(heldKey, false); heldKey = null; }
    if (!downAt || Math.hypot(ev.clientX - downAt[0], ev.clientY - downAt[1]) > 6 || ev.target !== el) { downAt = null; return; }
    downAt = null;
    const h = pick(ev);
    if (S.mode === 'disasm') {
      if (!h) return;
      const id = removableFor(h.id);
      if (id) toggleStep(id);
      else emit('toast', `${PARTS[h.id].name}: está soldado a su placa, no se desarma.`);
      select(h.id);
      return;
    }
    if (h?.id === 'powerSwitch') togglePower();
    if (S.mode === 'diag') return;
    select(h?.id ?? null);
  });
  const tip = document.createElement('div');
  tip.className = 'tooltip'; viewEl.append(tip);
  el.addEventListener('pointermove', (ev) => {
    if (ev.buttons) { tip.hidden = true; return; }
    const h = pick(ev);
    tip.hidden = !h || S.mode === 'diag';
    el.style.cursor = h ? 'pointer' : 'grab';
    if (h) {
      const r = viewEl.getBoundingClientRect();
      tip.textContent = PARTS[h.id].name;
      tip.style.left = `${ev.clientX - r.left + 14}px`;
      tip.style.top = `${ev.clientY - r.top + 14}px`;
    }
  });
  el.addEventListener('pointerleave', () => (tip.hidden = true));

  // ----- etiquetas
  const labelLayer = document.createElement('div');
  labelLayer.className = 'labels'; viewEl.append(labelLayer);
  const labelEls = {};
  for (const id of new Set([...BENCH_LABELS, ...EXPLODE_LABELS])) {
    const d = document.createElement('button');
    d.textContent = PARTS[id].name.replace(/ \(.*\)/, '');
    d.onclick = () => select(id);
    labelLayer.append(d); labelEls[id] = d;
  }
  function updateLabels() {
    const list = S.mode === 'sim' ? (viewEl.clientWidth < 600 ? ['soc', 'lcd', 'cartRom'] : BENCH_LABELS) : S.mode === 'explore' && S.labels && !S.context ? EXPLODE_LABELS : [];
    const w = viewEl.clientWidth, h = viewEl.clientHeight, placed = [];
    for (const [id, d] of Object.entries(labelEls)) {
      if (!list.includes(id) || !parts[id].group.visible) { d.hidden = true; continue; }
      const p = id === 'ribbon' ? model.ribbonCurve.getPoint(0.5) : parts[id].group.localToWorld(center[id].clone());
      if (S.mode === 'sim' && size[id]) p.y -= size[id].y / 2 + 0.25;
      p.project(camera);
      const x = (p.x * 0.5 + 0.5) * w;
      let y = (-p.y * 0.5 + 0.5) * h;
      while (placed.some(([px, py]) => Math.abs(px - x) < 90 && Math.abs(py - y) < 19)) y += 19;
      placed.push([x, y]);
      d.hidden = p.z > 1;
      d.style.transform = `translate(-50%,-50%) translate(${x}px,${y}px)`;
    }
  }

  function resize() {
    const w = viewEl.clientWidth, h = viewEl.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(() => { resize(); frame(); }).observe(viewEl);
  resize();

  // ---------------- bucle
  const frameBuf = new Uint8Array(160 * 144);
  let last = performance.now(), time = 0;
  const pressedMeshes = [];
  root.traverse((o) => { if (o.userData.key) pressedMeshes.push([o, o.position.z]); });

  function tick(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now; time += dt;
    const e = fx(), powered = hasPower();

    if (powered) {
      boot.t += dt;
      const k = bootKind();
      if (k === 'flicker' && Math.random() < dt / 7) { restartBoot(); }
      if (!boot.dinged && boot.t > 2.1 && e.osc && k !== 'dead' && k !== 'blackbox' && k !== 'badlogo') { boot.dinged = true; ding(); }
      if (running()) {
        syncPressed();
        if (S.mode !== 'sim' || S.simRun === 'turbo') {
          machine.run(Math.round(1048576 * dt));
          if (S.mode === 'sim') { sim.timer += dt; if (sim.timer > 0.2) { sim.timer = 0; emit('sim', { turbo: true }); } }
        } else if (S.simRun === 'play') {
          sim.timer -= dt;
          if (sim.timer <= 0) { microStep(); sim.timer = stepDur(); }
        }
      }
    }
    if (pending.length) {
      pendingT += dt;
      while (pending.length && pending[0].at <= pendingT) { const q = pending.shift(); animateStep(q.st, q.d); }
    }
    if (autoDir) {
      autoTimer -= dt;
      if (autoTimer <= 0) {
        const s = nextStep(autoDir === 'assemble');
        if (s) { toggleStep(s.id); autoTimer = 1.15; if (autoDir === 'disassemble') view('front'); }
        else { autoDir = null; view('front'); }
      }
    }

    applyLayout(dt);
    visibility();
    highlight(time);

    // LED, interruptor y botones
    const ledOn = powered && e.led && connected();
    ledMats.forEach((m) => { m.emissiveIntensity = ledOn ? 2.2 : 0; m.emissive.setHex(0xff2414); });
    parts.powerSwitch.knob.position.x += ((S.switchOn ? -2.35 : -2.85) - parts.powerSwitch.knob.position.x) * 0.3;
    for (const [o, z] of pressedMeshes) o.position.z = z - (keys.has(o.userData.key) ? 0.14 : 0);

    // pantalla
    const isLit = powered && connected() && e.vee && e.osc && bootKind() !== 'dead';
    let b = null;
    const k = bootKind();
    if (boot.t < 2.8 || k === 'blackbox' || k === 'badlogo') {
      b = { kind: k, y: Math.round(Math.min(1, boot.t / 2) * 80) - 8 };
    }
    if (isLit && !b) machine.render(frameBuf);
    const press = S.pressStrip && e.press;
    lcd.draw({ frame: frameBuf, lit: isLit, fx: e, boot: b, contrast: S.contrast, time, press });
    model.lcdTex.needsUpdate = true;

    root.updateMatrixWorld(true);
    model.updateRibbon();
    const only = S.mode !== 'explore' ? null : S.isolate && S.selected ? [S.selected] : S.context;
    parts.ribbon.group.visible = !only || only.includes('ribbon');
    flow.update(dt, S.mode === 'sim' && bench > 0.99);

    if (camGoal) {
      const a = 1 - Math.pow(0.002, dt);
      camera.position.lerp(camGoal.pos, a);
      controls.target.lerp(camGoal.target, a);
      if (camera.position.distanceTo(camGoal.pos) < 0.05) camGoal = null;
    }
    controls.update();
    updateLabels();
    renderer.render(scene, camera);
    emit('frame');
    requestAnimationFrame(tick);
  }

  loadProgram();
  boot.wasPowered = hasPower();

  return {
    S, on, emit, parts, machine, sim, keys, lcdCanvas: lcd.canvas, model,
    start: () => { frame(); requestAnimationFrame(tick); },
    select, reveal, focusPart, view, frame, setMode, togglePower, setFault, setKey, syncPower, restartBoot,
    applyXray, toggleStep, blockers, nextStep, auto, microStep, instructionStep, setRun, resetSim,
    fx, hasPower, playSound, ding, audio,
    setProgram(id) { S.program = id; resetSim(); },
    setCustom(src) { assemble(src); custom = src; S.program = 'custom'; resetSim(); },
    programSource,
    reassemble() { S.removed.clear(); autoDir = null; syncPower(); emit('disasm', {}); },
  };
}
