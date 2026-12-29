// Buses y "paquetes" que viajan sobre el modelo.
import * as THREE from 'three';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

// [pieza, punto local]
const ANCHORS = {
  soc: ['soc', V(0.35, 0.8, 0.6)],
  wram: ['wram', V(-2.25, 0.2, 0.55)],
  vram: ['vram', V(-2.25, 2.7, 0.55)],
  slot: ['cartSlot', V(0, 2.3, 0.5)],
  edge: ['cart', V(0, 1.4, -0.4)],
  rom: ['cartRom', V(-0.9, 3.7, -0.3)],
  sram: ['cartSram', V(-0.8, 5.75, -0.3)],
  p3: ['cpuBoard', V(-0.3, -4.0, 0.5)],
  fb: ['frontBoard', V(0.2, -3.55, 1.0)],
  lcd: ['lcd', V(0, 3.05, 1.3)],
  dpad: ['dpad', V(-2.45, -2.2, 2.2)],
  ab: ['btnAB', V(2.3, -2.1, 2.2)],
  vol: ['volume', V(3.98, 1.1, 0.7)],
  amp: ['amp', V(2.25, -2.75, 0.55)],
  jack: ['jackBoard', V(-1.4, -5.7, 0.8)],
  spk: ['speaker', V(2.75, -5.15, 1.5)],
  link: ['linkPort', V(4.3, -0.8, 0.8)],
};

export const ROUTES = {
  rom: ['soc', 'slot', 'edge', 'rom'],
  sram: ['soc', 'slot', 'edge', 'sram'],
  wram: ['soc', 'wram'],
  vram: ['soc', 'vram'],
  joyp: ['soc', 'p3', 'ribbon', 'fb', 'dpad'],
  joypAB: ['soc', 'p3', 'ribbon', 'fb', 'ab'],
  lcd: ['soc', 'p3', 'ribbon', 'fb', 'lcd'],
  audio: ['soc', 'vol', 'amp', 'jack', 'p3', 'ribbon', 'fb', 'spk'],
  phones: ['soc', 'vol', 'amp', 'jack'],
  serial: ['soc', 'link'],
  self: ['soc', 'soc'],
};

export const COLORS = { addr: '#ffd23f', data: '#3fe0ff', video: '#b6f23a', audio: '#ff6ad5', ctrl: '#ffffff' };

export function createFlow(scene, model) {
  const group = new THREE.Group();
  scene.add(group);

  const anchor = (key) => {
    if (key === 'ribbon') return model.ribbonCurve.getPoint(0.5).add(V(0, 0, 0.3));
    const [id, p] = ANCHORS[key];
    return model.parts[id].group.localToWorld(p.clone());
  };
  const polyline = (route) => {
    const pts = ROUTES[route].map(anchor);
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const mid = a.clone().add(b).multiplyScalar(0.5);
      mid.z += Math.min(1.6, a.distanceTo(b) * 0.14) + 0.2;
      const c = new THREE.QuadraticBezierCurve3(a, mid, b);
      const seg = c.getPoints(16);
      if (i) seg.shift();
      out.push(...seg);
    }
    return out;
  };

  // líneas de bus estáticas
  const busKeys = ['rom', 'wram', 'vram', 'lcd', 'joyp', 'audio', 'serial'];
  const buses = busKeys.map((k) => {
    const line = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: k === 'audio' ? COLORS.audio : k === 'lcd' ? COLORS.video : '#7db7ff', transparent: true, opacity: 0.45, depthTest: false }));
    line.frustumCulled = false;
    line.renderOrder = 5;
    group.add(line);
    return line;
  });

  const cache = new Map();
  function labelTexture(text, color) {
    const key = text + color;
    if (!cache.has(key)) {
      const c = document.createElement('canvas');
      c.width = 384; c.height = 80;
      const g = c.getContext('2d');
      g.font = '700 40px ui-monospace, monospace';
      const w = Math.min(380, g.measureText(text).width + 30);
      g.fillStyle = 'rgba(10,14,20,0.9)';
      g.beginPath(); g.roundRect((384 - w) / 2, 10, w, 60, 14); g.fill();
      g.strokeStyle = color; g.lineWidth = 3; g.stroke();
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 192, 41, 360);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      cache.set(key, t);
    }
    return cache.get(key);
  }

  const packets = [], pulses = [];
  const ball = new THREE.SphereGeometry(0.24, 16, 12);
  function send(route, { color = COLORS.data, label = '', dur = 0.8, reverse = false, delay = 0, lift = 0 } = {}) {
    const m = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true }));
    m.renderOrder = 10;
    if (label) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelTexture(label, color), depthTest: false, sizeAttenuation: true }));
      s.scale.set(4.8, 1.0, 1);
      s.position.set(0, 0.75 + lift, 0);
      s.renderOrder = 11;
      m.add(s);
    }
    m.visible = false;
    group.add(m);
    const pts = polyline(route);
    if (reverse) pts.reverse();
    packets.push({ m, pts, t: -delay / dur, dur });
  }
  function pulse(key, color = COLORS.ctrl) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.07, 8, 40), new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false }));
    m.position.copy(anchor(key));
    m.renderOrder = 9;
    group.add(m);
    pulses.push({ m, t: 0 });
  }

  function clear() {
    for (const p of [...packets, ...pulses]) group.remove(p.m);
    packets.length = 0; pulses.length = 0;
  }

  function update(dt, showBuses) {
    buses.forEach((line, i) => {
      line.visible = showBuses;
      if (showBuses) line.geometry.setFromPoints(polyline(busKeys[i]));
    });
    for (let i = packets.length - 1; i >= 0; i--) {
      const p = packets[i];
      p.t += dt / p.dur;
      if (p.t < 0) continue;
      if (p.t >= 1.25) { group.remove(p.m); packets.splice(i, 1); continue; }
      p.m.visible = true;
      const f = Math.min(1, p.t) * (p.pts.length - 1);
      const k = Math.min(p.pts.length - 2, Math.floor(f));
      p.m.position.lerpVectors(p.pts[k], p.pts[k + 1], f - k);
    }
    for (let i = pulses.length - 1; i >= 0; i--) {
      const p = pulses[i];
      p.t += dt / 0.6;
      if (p.t >= 1) { group.remove(p.m); pulses.splice(i, 1); continue; }
      p.m.scale.setScalar(0.4 + p.t * 1.3);
      p.m.material.opacity = 1 - p.t;
    }
  }

  return { send, pulse, clear, update };
}
