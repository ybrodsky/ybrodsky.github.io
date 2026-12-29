// Modelo 3D procedural de la consola. 1 unidad = 10 mm. +z = frente.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.05, ...o });
const metal = (color = 0xb9bcc2) => mat(color, { roughness: 0.35, metalness: 0.75 });
const gold = () => mat(0xd9ac45, { roughness: 0.35, metalness: 0.8 });

function mesh(geo, material, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  parent?.add(m);
  return m;
}
const box = (p, w, h, d, material, x, y, z, r = 0) =>
  mesh(r ? new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.01, h / 2.01, d / 2.01)) : new THREE.BoxGeometry(w, h, d), material, x, y, z, p);
// Cilindro con eje en z (por defecto)
function cyl(p, r, len, material, x, y, z, axis = 'z', seg = 32) {
  const m = mesh(new THREE.CylinderGeometry(r, r, len, seg), material, x, y, z, p);
  if (axis === 'z') m.rotation.x = Math.PI / 2;
  if (axis === 'x') m.rotation.z = Math.PI / 2;
  return m;
}

// Rectángulo con radios por esquina [arribaIzq, arribaDer, abajoDer, abajoIzq]
function rrect(x0, y0, x1, y1, radii, path = new THREE.Shape()) {
  const [tl, tr, br, bl] = radii;
  path.moveTo(x0 + bl, y0);
  path.lineTo(x1 - br, y0);
  path.quadraticCurveTo(x1, y0, x1, y0 + br);
  path.lineTo(x1, y1 - tr);
  path.quadraticCurveTo(x1, y1, x1 - tr, y1);
  path.lineTo(x0 + tl, y1);
  path.quadraticCurveTo(x0, y1, x0, y1 - tl);
  path.lineTo(x0, y0 + bl);
  path.quadraticCurveTo(x0, y0, x0 + bl, y0);
  return path;
}
const extrude = (shape, z0, z1, material, parent) =>
  mesh(new THREE.ExtrudeGeometry(shape, { depth: z1 - z0, bevelEnabled: false, curveSegments: 20 }), material, 0, 0, z0, parent);
const circleHole = (x, y, r) => new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true);
const rectHole = (x0, y0, x1, y1, r = 0.05) => rrect(x0, y0, x1, y1, [r, r, r, r], new THREE.Path());
function slotHole(cx, cy, len, wid, ang) {
  const p = new THREE.Path(), c = Math.cos(ang), s = Math.sin(ang), h = len / 2 - wid / 2;
  p.absarc(cx + c * h, cy + s * h, wid / 2, ang - Math.PI / 2, ang + Math.PI / 2, false);
  p.absarc(cx - c * h, cy - s * h, wid / 2, ang + Math.PI / 2, ang + Math.PI * 1.5, false);
  p.closePath();
  return p;
}

function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function textPlane(p, text, w, h, x, y, z, { color = '#fff', bg = null, weight = 600 } = {}) {
  const tex = canvasTex(256, Math.max(32, Math.round((256 * h) / w)), (g, W, H) => {
    if (bg) { g.fillStyle = bg; g.fillRect(0, 0, W, H); }
    const lines = text.split('\n');
    let size = (H / lines.length) * 0.72;
    g.font = `${weight} ${size}px system-ui, sans-serif`;
    const widest = Math.max(...lines.map((l) => g.measureText(l).width));
    if (widest > W * 0.94) size *= (W * 0.94) / widest;
    g.font = `${weight} ${size}px system-ui, sans-serif`;
    g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, W / 2, (H / lines.length) * (i + 0.5)));
  });
  return mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.7, depthWrite: !!bg }), x, y, z, p);
}

let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Placa de circuito impreso: forma extruida con textura de pistas
function pcb(parent, [x0, y0, x1, y1], radii, z0, z1, { color = '#1f6b3c', trace = '#2f8c52', decor } = {}) {
  const W = x1 - x0, H = y1 - y0, S = 80;
  const tex = canvasTex(Math.round(W * S), Math.round(H * S), (g, w, h) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    g.strokeStyle = trace; g.lineWidth = 3; g.lineCap = 'round';
    const n = Math.round(W * H * 2.2);
    for (let i = 0; i < n; i++) {
      let x = rnd() * w, y = rnd() * h;
      g.beginPath(); g.moveTo(x, y);
      for (let k = 0; k < 3; k++) {
        const d = (rnd() - 0.5) * 150, dir = Math.floor(rnd() * 3);
        x += dir === 1 ? 0 : d; y += dir === 0 ? 0 : d;
        g.lineTo(x, y);
      }
      g.stroke();
      g.fillStyle = '#b9a15a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill();
    }
    const px = (wx) => (wx - x0) * S, py = (wy) => (y1 - wy) * S;
    decor?.(g, px, py, S);
  });
  tex.repeat.set(1 / W, 1 / H);
  tex.offset.set(-x0 / W, -y0 / H);
  const face = mat(0xffffff, { map: tex, roughness: 0.55 });
  const edge = mat(0x8a7a45, { roughness: 0.8 });
  const m = extrude(rrect(x0, y0, x1, y1, radii), z0, z1, [face, edge], parent);
  return m;
}

// Chip con patas
function chip(p, w, h, d, label, x, y, z, { sides = 'all', face = 1 } = {}) {
  const body = mat(0x1a1b1f, { roughness: 0.45 });
  box(p, w, h, d, body, x, y, z + (d / 2) * face, 0.04);
  const pin = metal(0xc9ccd2);
  const legs = (vertical) => {
    const len = vertical ? h : w, n = Math.max(4, Math.floor(len / 0.13));
    for (let i = 0; i < n; i++) {
      const t = -len / 2 + ((i + 0.5) * len) / n;
      for (const s of [-1, 1]) {
        if (vertical) box(p, 0.18, 0.055, 0.04, pin, x + s * (w / 2 + 0.07), y + t, z + 0.03 * face);
        else box(p, 0.055, 0.18, 0.04, pin, x + t, y + s * (h / 2 + 0.07), z + 0.03 * face);
      }
    }
  };
  if (sides === 'all' || sides === 'lr') legs(true);
  if (sides === 'all' || sides === 'tb') legs(false);
  const t = textPlane(p, label, w * 0.92, h * 0.6, x, y, z + (d + 0.004) * face, { color: '#c9cbd1' });
  if (face < 0) t.rotation.y = Math.PI;
}

function capacitor(p, r, len, x, y, z) {
  cyl(p, r, len, metal(0xaeb4bd), x, y, z + len / 2);
  cyl(p, r * 1.02, len * 0.55, mat(0x1d2b52), x, y, z + len * 0.3);
}

function screw(p, x, y, z, dir, triwing) {
  const s = new THREE.Group();
  s.position.set(x, y, z);
  s.userData.home = s.position.clone();
  s.userData.dir = dir;
  const inner = new THREE.Group();
  s.add(inner);
  const m = metal(0x9da2ab);
  cyl(inner, 0.21, 0.12, m, 0, 0, 0);
  cyl(inner, 0.09, 0.7, m, 0, 0, -0.38, 'z', 10);
  const slot = mat(0x222428);
  if (triwing) for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + Math.PI / 2;
    const b = box(inner, 0.14, 0.045, 0.02, slot, Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0.065);
    b.rotation.z = a;
  } else { box(inner, 0.22, 0.05, 0.02, slot, 0, 0, 0.065); box(inner, 0.05, 0.22, 0.02, slot, 0, 0, 0.065); }
  if (dir < 0) inner.rotation.y = Math.PI;
  p.add(s);
  return s;
}

// ================================================================== modelo
export function buildModel(lcdCanvas) {
  const root = new THREE.Group();
  const parts = {};

  // contenedores (no seleccionables)
  const front = new THREE.Group(), boards = new THREE.Group();
  root.add(front, boards);

  const part = (id, parent, explode = [0, 0, 0]) => {
    const group = new THREE.Group();
    group.userData.partId = id;
    parent.add(group);
    parts[id] = { id, group, explode: V(...explode), removed: V(), removedRot: 0, t: 0, screws: null };
    return group;
  };

  const lcdTex = new THREE.CanvasTexture(lcdCanvas);
  lcdTex.magFilter = THREE.NearestFilter;
  lcdTex.colorSpace = THREE.SRGBColorSpace;

  const shellMats = [];
  const shellMat = (c = 0xc8c7be) => { const m = mat(c, { roughness: 0.55 }); shellMats.push(m); return m; };
  const OUT = [-4.5, -7.4, 4.5, 7.4], RAD = [0.45, 0.45, 2.3, 0.45];
  const ring = () => {
    const s = rrect(...OUT, RAD);
    s.holes.push(rrect(OUT[0] + 0.18, OUT[1] + 0.18, OUT[2] - 0.18, OUT[3] - 0.18, [0.3, 0.3, 2.15, 0.3], new THREE.Path()));
    return s;
  };

  // ---------------- carcasa frontal
  {
    const g = part('shellFront', front, [0, 0, 5.2]);
    const m = shellMat();
    const face = rrect(...OUT, RAD);
    face.holes.push(rectHole(-2.45, 0.8, 2.45, 5.3));
    face.holes.push(circleHole(-3.02, 3.6, 0.14));
    // cruceta
    const cr = new THREE.Path(), cx = -2.45, cy = -2.2, a = 0.42, b = 1.13;
    [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]]
      .forEach(([dx, dy], i) => (i ? cr.lineTo(cx + dx, cy + dy) : cr.moveTo(cx + dx, cy + dy)));
    cr.closePath();
    face.holes.push(cr, circleHole(3.05, -1.75, 0.54), circleHole(1.6, -2.45, 0.54));
    face.holes.push(slotHole(-1.15, -4.45, 1.15, 0.42, 0.45), slotHole(0.55, -4.45, 1.15, 0.42, 0.45));
    for (let i = 0; i < 5; i++) face.holes.push(slotHole(1.55 + i * 0.5, -5.75 + i * 0.12, 1.6, 0.17, 2.05));
    extrude(face, 1.42, 1.6, m, g);
    const well = mat(0x2b2d35, { roughness: 0.9 });
    for (const x of [-2.5, 2.5]) box(g, 0.1, 4.6, 0.44, well, x, 3.05, 1.2);
    for (const y of [0.75, 5.35]) box(g, 5.1, 0.1, 0.44, well, 0, y, 1.2);
    extrude(ring(), 0.1, 1.42, m, g);
    const lab = { color: '#2e2f6e', weight: 700 };
    textPlane(g, 'A', 0.5, 0.36, 3.25, -2.55, 1.606, lab);
    textPlane(g, 'B', 0.5, 0.36, 1.8, -3.25, 1.606, lab);
    textPlane(g, 'SELECT', 1.1, 0.3, -1.05, -5.15, 1.606, lab).rotation.z = 0.45;
    textPlane(g, 'START', 1.1, 0.3, 0.65, -5.15, 1.606, lab).rotation.z = 0.45;
  }
  // ---------------- visor
  {
    const g = part('lens', front, [0, 0, 8.2]);
    const s = rrect(-3.7, 0.2, 3.7, 6.1, [0.25, 0.25, 1.25, 0.25]);
    s.holes.push(rectHole(-2.38, 0.88, 2.38, 5.22), circleHole(-3.02, 3.6, 0.13));
    extrude(s, 1.6, 1.68, mat(0x565a66, { roughness: 0.25, metalness: 0.15 }), g);
    mesh(new THREE.PlaneGeometry(4.76, 4.34), mat(0xcfe0ff, { transparent: true, opacity: 0.07, roughness: 0.05, depthWrite: false }), 0, 3.05, 1.665, g);
    box(g, 6.4, 0.035, 0.01, mat(0x9b2f63), 0, 5.75, 1.685);
    box(g, 6.4, 0.035, 0.01, mat(0x2f3a8c), 0, 5.62, 1.685);
    textPlane(g, 'MATRIZ DE PUNTOS · 160 × 144', 4.4, 0.26, 0, 5.45, 1.686, { color: '#d9dbe4' });
    textPlane(g, 'BATERÍA', 0.8, 0.22, -3.02, 3.2, 1.686, { color: '#d9dbe4' });
  }
  // ---------------- cruceta y botones
  {
    const g = part('dpad', front, [0, 0, 6.8]);
    const m = mat(0x202126, { roughness: 0.45 });
    box(g, 2.14, 0.72, 0.55, m, -2.45, -2.2, 1.66, 0.12);
    box(g, 0.72, 2.14, 0.55, m, -2.45, -2.2, 1.66, 0.12);
    cyl(g, 0.22, 0.04, mat(0x111216), -2.45, -2.2, 1.94);
    box(g, 1.3, 1.3, 0.14, m, -2.45, -2.2, 1.12, 0.05);
  }
  {
    const g = part('btnAB', front, [0, 0, 6.8]);
    const m = mat(0x8e1d55, { roughness: 0.35 });
    for (const [x, y, k] of [[3.05, -1.75, 'a'], [1.6, -2.45, 'b']]) {
      const b = new THREE.Group(); b.userData.key = k; g.add(b);
      cyl(b, 0.48, 0.6, m, x, y, 1.62);
      const dome = mesh(new THREE.SphereGeometry(0.48, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), m, x, y, 1.91, b);
      dome.rotation.x = Math.PI / 2; dome.scale.y = 0.25;
      cyl(b, 0.6, 0.16, m, x, y, 1.26);
    }
  }
  // ---------------- membranas
  const silicone = () => mat(0xd9d6c8, { transparent: true, opacity: 0.85, roughness: 0.8 });
  const carbon = mat(0x222222, { roughness: 0.9 });
  {
    const g = part('padDpad', front, [0, 0, 4.1]);
    const s = silicone();
    cyl(g, 1.3, 0.09, s, -2.45, -2.2, 0.9);
    for (const [dx, dy, k] of [[0, 0.72, 'up'], [0, -0.72, 'down'], [-0.72, 0, 'left'], [0.72, 0, 'right']]) {
      cyl(g, 0.3, 0.14, s, -2.45 + dx, -2.2 + dy, 1.0).userData.key = k;
      cyl(g, 0.22, 0.07, carbon, -2.45 + dx, -2.2 + dy, 0.82).userData.key = k;
    }
  }
  {
    const g = part('padAB', front, [0, 0, 4.1]);
    const s = silicone();
    const bridge = box(g, 2.2, 0.55, 0.08, s, 2.32, -2.1, 0.9); bridge.rotation.z = 0.45;
    for (const [x, y, k] of [[3.05, -1.75, 'a'], [1.6, -2.45, 'b']]) {
      cyl(g, 0.68, 0.09, s, x, y, 0.9);
      cyl(g, 0.42, 0.22, s, x, y, 1.05).userData.key = k;
      cyl(g, 0.3, 0.07, carbon, x, y, 0.82).userData.key = k;
    }
  }
  {
    const g = part('padSS', front, [0, 0, 4.1]);
    const s = silicone();
    box(g, 2.9, 0.75, 0.08, s, -0.3, -4.45, 0.9, 0.04);
    const sub = part('btnSS', g, [0, 0, 2.7]);
    for (const [x, k] of [[-1.15, 'select'], [0.55, 'start']]) {
      const b = box(sub, 1.05, 0.33, 0.85, mat(0x6e6f78, { roughness: 0.75 }), x, -4.45, 1.32, 0.16);
      b.rotation.z = 0.45; b.userData.key = k;
      cyl(g, 0.24, 0.07, carbon, x, -4.45, 0.82).userData.key = k;
    }
  }
  // ---------------- placa frontal
  {
    const g = part('frontBoard', front, [0, 0, 2.2]);
    pcb(g, [-4.05, -6.75, 4.05, 6.35], [0.3, 0.3, 2.0, 0.3], 0.56, 0.72, {
      color: '#3c6b2c', trace: '#54893c',
      decor: (ctx, px, py, S) => {
        const comb = (x, y, r) => {
          ctx.save(); ctx.beginPath(); ctx.arc(px(x), py(y), r * S, 0, 7); ctx.clip();
          ctx.fillStyle = '#23401a'; ctx.fillRect(px(x - r), py(y + r), 2 * r * S, 2 * r * S);
          ctx.fillStyle = '#e2b84e';
          for (let i = -5; i <= 5; i++) ctx.fillRect(px(x + i * r / 5.5) - 3, py(y + (i % 2 ? r : r * 0.7)), 5, r * S * 1.7);
          ctx.fillRect(px(x - r), py(y + r * 0.95), 2 * r * S, 6); ctx.fillRect(px(x - r), py(y - r * 0.8), 2 * r * S, 6);
          ctx.restore();
        };
        [[-2.45, -1.48], [-2.45, -2.92], [-3.17, -2.2], [-1.73, -2.2], [3.05, -1.75], [1.6, -2.45]].forEach(([x, y]) => comb(x, y, 0.3));
        comb(-1.15, -4.45, 0.26); comb(0.55, -4.45, 0.26);
        ctx.fillStyle = '#e8eadf'; ctx.font = '600 26px monospace';
        ctx.fillText('DMG-LCD', px(-3.7), py(-6.3));
        ctx.fillText('SP', px(1.3), py(-4.2));
      },
    });
    for (const [x, y] of [[-3.0, -3.7], [3.2, -0.4], [-3.4, 0]]) capacitor(g, 0.2, 0.3, x, y, 0.72);
    box(g, 2.9, 0.42, 0.2, mat(0x3a3b40), 0.2, -3.55, 0.48);

    const lcd = part('lcd', g, [0, 0, 1.0]);
    box(lcd, 5.5, 5.05, 0.24, mat(0x1c1d22, { roughness: 0.4 }), 0, 3.05, 0.84, 0.05);
    box(lcd, 5.1, 4.7, 0.04, mat(0x8b9a58, { roughness: 0.2 }), 0, 3.05, 0.97);
    mesh(new THREE.PlaneGeometry(4.7, 4.3), new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false }), 0, 3.05, 0.995, lcd);
    const flex = mat(0xc4772f, { transparent: true, opacity: 0.93, roughness: 0.45 });
    box(lcd, 4.3, 0.55, 0.04, flex, 0, 0.3, 0.76);
    box(lcd, 0.55, 3.8, 0.04, flex, -3.0, 2.1, 0.75);
    box(lcd, 4.3, 0.14, 0.07, mat(0x22242a), 0, 0.42, 0.8);

    const wheel = part('contrast', g, [-1.6, 0, 0.3]);
    const wm = mat(0x1d1e22, { roughness: 0.5 });
    cyl(wheel, 0.68, 0.2, wm, -4.02, 2.2, 0.9, 'z', 28);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      box(wheel, 0.09, 0.06, 0.2, wm, -4.02 + Math.cos(a) * 0.69, 2.2 + Math.sin(a) * 0.69, 0.9).rotation.z = a;
    }
    cyl(wheel, 0.25, 0.3, metal(), -4.02, 2.2, 0.85);

    const led = part('led', g, [0, 0, 1.3]);
    const ledMat = mat(0x6b1010, { emissive: 0xff2414, emissiveIntensity: 0, roughness: 0.25 });
    cyl(led, 0.11, 0.9, ledMat, -3.02, 3.6, 1.17);
    mesh(new THREE.SphereGeometry(0.11, 16, 8), ledMat, -3.02, 3.6, 1.62, led);
    parts.led.material = ledMat;

    const sp = part('speaker', g, [1.2, -1.2, 1.0]);
    const rim = metal(0x8d9199);
    mesh(new THREE.TorusGeometry(1.05, 0.11, 10, 40), rim, 2.75, -5.15, 1.16, sp);
    const cone = mesh(new THREE.CylinderGeometry(1.0, 0.45, 0.4, 36, 1, true), mat(0x35363c, { side: THREE.DoubleSide, roughness: 0.9 }), 2.75, -5.15, 0.96, sp);
    cone.rotation.x = Math.PI / 2;
    const cap = mesh(new THREE.SphereGeometry(0.45, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x24252a), 2.75, -5.15, 0.76, sp);
    cap.rotation.x = Math.PI / 2; cap.scale.y = 0.45;
    cyl(sp, 0.65, 0.4, metal(0x666a72), 2.75, -5.15, 0.5);
  }
  {
    const g = part('frontScrews', front, [0, 0, 3.2]);
    parts.frontScrews.screws = [[-3.55, 5.9], [3.55, 5.9], [-3.55, -0.35], [3.55, -0.35], [-3.6, -5.9], [0.9, -5.9], [-1.4, -3.0], [0.8, -3.0], [-3.55, 2.9], [3.55, 2.9]]
      .map(([x, y]) => screw(g, x, y, 0.5, -1, false));
  }

  // ---------------- placa principal
  {
    const g = part('cpuBoard', boards, [0, 0, 0]);
    pcb(g, [-4.1, -6.5, 4.1, 6.55], [0.3, 0.3, 1.9, 0.3], -0.1, 0.06, {
      decor: (ctx, px, py, S) => {
        ctx.fillStyle = '#e8eadf'; ctx.font = '600 26px monospace';
        const t = (s, x, y) => ctx.fillText(s, px(x), py(y));
        t('DMG-CPU-06', 0.9, -5.2); t('U1', -0.9, -0.55); t('U2 VRAM', -2.9, 3.8); t('U3 WRAM', -2.9, -1.15);
        t('X1', 2.15, 3.05); t('U4 AMP', 1.7, -3.7); t('P1', -0.3, 3.35); t('P3', -1.9, -4.2); t('SW1', -1.6, 6.1);
        ctx.strokeStyle = '#e8eadf'; ctx.lineWidth = 3;
        ctx.strokeRect(px(-0.9), py(2.05), 2.5 * S, 2.5 * S);
      },
    });
    [[3.3, 0.6], [3.3, -1.9], [0.9, -2.4], [0.3, -2.4], [-0.9, -2.1], [3.0, -4.2], [-1.0, 5.1], [1.4, 5.1], [2.2, 4.4]]
      .forEach(([x, y], i) => capacitor(g, i % 3 ? 0.18 : 0.26, i % 3 ? 0.28 : 0.42, x, y, 0.06));
    for (let i = 0; i < 26; i++) {
      const x = -1.6 + rnd() * 4.6, y = -5.4 + rnd() * 2.6;
      box(g, 0.28, 0.14, 0.08, mat(rnd() > 0.5 ? 0x2a2622 : 0xb9a37a), x, y + (y > -4.6 && y < -3.4 ? 1.6 : 0), 0.1);
    }
    box(g, 3.0, 0.42, 0.22, mat(0xe9e5d8), -0.3, -4.0, 0.17); // zócalo P3
    for (let i = 0; i < 21; i++) box(g, 0.06, 0.16, 0.04, gold(), -1.7 + i * 0.14, -3.72, 0.09);

    const soc = part('soc', g, [0, 0, 1.0]);
    chip(soc, 2.05, 2.05, 0.24, 'SHARP\nLR35902\nDMG-CPU', 0.35, 0.8, 0.06);
    const vram = part('vram', g, [-0.8, 0, 0.8]);
    chip(vram, 1.0, 1.85, 0.22, 'VRAM\n8K × 8', -2.25, 2.7, 0.06, { sides: 'lr' });
    const wram = part('wram', g, [-0.8, 0, 0.8]);
    chip(wram, 1.0, 1.85, 0.22, 'WRAM\n8K × 8', -2.25, 0.2, 0.06, { sides: 'lr' });
    const xt = part('crystal', g, [0.8, 0, 0.9]);
    box(xt, 1.15, 0.45, 0.34, metal(0xd4d7dc), 2.7, 2.5, 0.25, 0.17);
    textPlane(xt, '4.194304', 1.0, 0.26, 2.7, 2.5, 0.425, { color: '#333' });
    const amp = part('amp', g, [0.5, -0.5, 0.9]);
    chip(amp, 0.85, 1.25, 0.2, 'IR3R40\nAMP', 2.25, -2.75, 0.06, { sides: 'lr' });

    const slot = part('cartSlot', g, [0, 0, -1.0]);
    box(slot, 5.6, 0.8, 0.5, mat(0x2b2c31), 0, 1.45, -0.36, 0.06);
    for (let i = 0; i < 32; i++) {
      box(slot, 0.08, 0.6, 0.06, gold(), -2.4 + i * 0.155, 1.6, -0.62);
      box(slot, 0.07, 0.2, 0.06, gold(), -2.4 + i * 0.155, 2.15 + (i % 2) * 0.22, 0.08);
    }

    const sw = part('powerSwitch', g, [0, 1.6, 0.6]);
    box(sw, 1.5, 0.55, 0.42, metal(0xb3b7be), -2.6, 6.45, 0.27);
    const knob = box(sw, 0.62, 0.68, 0.3, mat(0x45464d), -2.85, 6.98, 0.27, 0.07);
    parts.powerSwitch.knob = knob;

    const vol = part('volume', g, [1.7, 0, 0.4]);
    const wm = mat(0x1d1e22, { roughness: 0.5 });
    cyl(vol, 0.72, 0.22, wm, 3.98, 2.0 - 0.9, 0.3, 'z', 28);
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      box(vol, 0.09, 0.06, 0.22, wm, 3.98 + Math.cos(a) * 0.73, 1.1 + Math.sin(a) * 0.73, 0.3).rotation.z = a;
    }
    cyl(vol, 0.3, 0.3, metal(), 3.98, 1.1, 0.18);

    const link = part('linkPort', g, [1.8, 0, 0.5]);
    box(link, 0.95, 1.45, 0.52, metal(0x9ea2aa), 3.95, -0.8, 0.32, 0.06);
    box(link, 0.05, 1.05, 0.3, mat(0x101114), 4.44, -0.8, 0.32);
  }
  // ---------------- conversora DC-DC
  {
    const g = part('dcBoard', boards, [-2.0, 0, 1.4]);
    pcb(g, [-3.95, -4.1, -2.3, -0.7], [0.1, 0.1, 0.1, 0.1], 0.13, 0.24, { color: '#7a5a24', trace: '#9a7733' });
    box(g, 0.85, 0.95, 0.34, mat(0x2c2d33), -2.95, -2.55, 0.41, 0.08);
    textPlane(g, 'T1', 0.6, 0.3, -2.95, -2.55, 0.585, { color: '#ccc' });
    capacitor(g, 0.28, 0.3, -2.75, -1.2, 0.24); capacitor(g, 0.24, 0.3, -2.75, -3.5, 0.24); capacitor(g, 0.2, 0.28, -3.45, -3.6, 0.24);
    box(g, 0.95, 1.0, 0.3, mat(0x17181c), -3.85, -1.7, 0.4, 0.05);
    cyl(g, 0.17, 0.12, metal(0x777b83), -4.36, -1.7, 0.4, 'x');
    textPlane(g, 'DC CONV', 1.2, 0.3, -3.3, -3.15, 0.245, { color: '#fff' });
  }
  // ---------------- placa del jack
  {
    const g = part('jackBoard', boards, [0, -2.0, 1.2]);
    pcb(g, [-3.3, -6.42, 0.3, -5.25], [0.1, 0.1, 0.1, 0.1], 0.13, 0.24, { color: '#1f6b3c' });
    box(g, 1.15, 1.2, 0.42, mat(0x17181c), -2.3, -6.3, 0.44, 0.08);
    cyl(g, 0.24, 0.5, metal(0x8a8e96), -2.3, -7.1, 0.44, 'y');
    cyl(g, 0.15, 0.52, mat(0x050505), -2.3, -7.11, 0.44, 'y');
    for (let i = 0; i < 3; i++) cyl(g, 0.11, 0.36, mat(0x3b6b4a), -1.35 + i * 0.32, -5.6, 0.36, 'y');
    capacitor(g, 0.24, 0.3, -0.45, -6.0, 0.24); capacitor(g, 0.24, 0.3, 0.02, -5.55, 0.24);
  }
  {
    const g = part('cpuScrews', root, [0, 0, 1.4]);
    parts.cpuScrews.screws = [[-3.6, 5.3], [3.6, 5.3], [-1.6, -4.85], [3.55, -3.55]].map(([x, y]) => screw(g, x, y, 0.13, 1, false));
  }

  // ---------------- cartucho
  {
    const g = part('cart', root, [0, 4.2, -3.2]);
    const lidMat = () => mat(0x8f9096, { roughness: 0.6, transparent: true });
    const back = new THREE.Group(), lid = new THREE.Group();
    back.userData.lidDir = -1; lid.userData.lidDir = 1;
    g.add(back, lid);
    box(back, 5.7, 6.5, 0.1, lidMat(), 0, 4.3, -1.18, 0.04);
    for (const x of [-2.79, 2.79]) box(back, 0.12, 6.5, 0.4, lidMat(), x, 4.3, -0.95);
    box(back, 5.7, 0.12, 0.4, lidMat(), 0, 7.49, -0.95);
    textPlane(back, 'CARTUCHO\nDEMO DIDÁCTICA', 4.4, 3.2, 0, 4.5, -1.235, { bg: '#e8e4d4', color: '#2e2f6e', weight: 700 }).rotation.y = Math.PI;
    box(lid, 5.7, 5.9, 0.1, lidMat(), 0, 4.6, -0.42, 0.04);
    parts.cart.lids = [lid, back];
    pcb(g, [-2.6, 1.05, 2.6, 6.9], [0.1, 0.1, 0.1, 0.1], -0.86, -0.74, {
      color: '#1d5d46', trace: '#2c7c5e',
      decor: (ctx, px, py, S) => { ctx.fillStyle = '#e2b84e'; for (let i = 0; i < 32; i++) ctx.fillRect(px(-2.45 + i * 0.158), py(2.0), 0.09 * S, 0.95 * S); },
    });
    const rom = part('cartRom', g, [0, 0, 0.9]);
    chip(rom, 2.1, 1.5, 0.22, 'ROM\n32 KB', -0.9, 3.7, -0.74, { sides: 'tb' });
    const mbc = part('cartMbc', g, [0.6, 0, 1.0]);
    chip(mbc, 1.1, 1.1, 0.2, 'MBC', 1.6, 3.7, -0.74);
    const sram = part('cartSram', g, [0, 0.6, 1.1]);
    chip(sram, 2.3, 0.9, 0.2, 'SRAM', -0.8, 5.75, -0.74, { sides: 'tb' });
    const bat = part('cartBatt', g, [0.8, 0.8, 1.2]);
    cyl(bat, 0.68, 0.16, metal(0xcfd2d8), 1.55, 5.6, -0.66);
    textPlane(bat, 'CR2025\n3 V', 0.9, 0.7, 1.55, 5.6, -0.575, { color: '#333' });
  }

  // ---------------- carcasa trasera, pilas y tapa
  {
    const g = part('shellBack', root, [0, 0, -3.8]);
    const m = shellMat(0xbdbcb3);
    const face = rrect(...OUT, RAD);
    face.holes.push(rectHole(-3.1, -6.15, 3.1, -0.45, 0.15));
    extrude(face, -1.6, -1.44, m, g);
    extrude(ring(), -1.44, 0.1, m, g);
    const inner = shellMat(0xa9a89f);
    for (const x of [-3.04, 3.04]) box(g, 0.12, 5.7, 1.25, inner, x, -3.3, -0.83);
    for (const y of [-6.09, -0.51]) box(g, 6.2, 0.12, 1.25, inner, 0, y, -0.83);
    box(g, 6.2, 5.7, 0.08, inner, 0, -3.3, -0.19);
    for (let i = 0; i < 4; i++) {
      const x = -2.19 + i * 1.46;
      for (const [y, spring] of [[-5.92, i % 2], [-0.68, (i + 1) % 2]]) {
        if (spring) mesh(new THREE.TorusGeometry(0.24, 0.045, 8, 20), metal(), x, y, -0.9, g).rotation.x = Math.PI / 2;
        else box(g, 0.55, 0.06, 0.7, metal(), x, y, -0.9);
      }
    }
    for (const x of [-2.95, 2.95]) box(g, 0.14, 6.2, 0.7, inner, x, 4.3, -0.95);
  }
  {
    const g = part('batteries', root, [0, 0, -6.0]);
    for (let i = 0; i < 4; i++) {
      const x = -2.19 + i * 1.46, up = i % 2 ? -1 : 1;
      cyl(g, 0.7, 4.9, mat(0x24262c, { roughness: 0.35, metalness: 0.3 }), x, -3.3, -0.9, 'y');
      cyl(g, 0.71, 1.5, mat(0x5b8c3a, { roughness: 0.35, metalness: 0.3 }), x, -3.3 + up * 1.4, -0.9, 'y');
      cyl(g, 0.24, 0.2, metal(), x, -3.3 + up * 2.52, -0.9, 'y');
      const t = textPlane(g, 'AA 1.5V', 1.9, 0.45, x, -3.3 - up * 0.5, -1.61, { color: '#eee' });
      t.rotation.set(0, Math.PI, Math.PI / 2);
    }
  }
  {
    const g = part('batteryCover', root, [0, 0, -8.4]);
    const m = shellMat(0xc2c1b8);
    extrude(rrect(-3.12, -6.17, 3.12, -0.43, [0.15, 0.15, 0.15, 0.15]), -1.74, -1.61, m, g);
    box(g, 1.6, 0.25, 0.12, m, 0, -0.75, -1.79, 0.05);
  }
  {
    const g = part('caseScrews', root, [0, 0, -6.8]);
    parts.caseScrews.screws = [[-3.75, 6.35], [3.75, 6.35], [-3.75, -6.55], [3.15, -6.45]]
      .map(([x, y]) => screw(g, x, y, -1.62, -1, true))
      .concat([[-1.46, -0.72], [1.46, -0.72]].map(([x, y]) => screw(g, x, y, -0.27, -1, true)));
  }

  // ---------------- cinta entre placas (geometría dinámica)
  const RN = 28, RW = 2.9;
  const ribbonGroup = new THREE.Group();
  ribbonGroup.userData.partId = 'ribbon';
  root.add(ribbonGroup);
  const rGeo = new THREE.BufferGeometry();
  const rPos = new Float32Array((RN + 1) * 2 * 3), rUv = new Float32Array((RN + 1) * 2 * 2), idx = [];
  for (let i = 0; i <= RN; i++) {
    rUv.set([0, i / RN, 1, i / RN], i * 4);
    if (i < RN) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
  }
  rGeo.setAttribute('position', new THREE.BufferAttribute(rPos, 3));
  rGeo.setAttribute('uv', new THREE.BufferAttribute(rUv, 2));
  rGeo.setIndex(idx);
  const rTex = canvasTex(256, 16, (g, w, h) => {
    g.fillStyle = '#e8e4d6'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#9a9588';
    for (let i = 0; i < 21; i++) g.fillRect(8 + i * 11.6, 0, 4, h);
  });
  const ribbonMesh = new THREE.Mesh(rGeo, mat(0xffffff, { map: rTex, side: THREE.DoubleSide, roughness: 0.4 }));
  ribbonMesh.frustumCulled = false;
  ribbonGroup.add(ribbonMesh);
  parts.ribbon = { id: 'ribbon', group: ribbonGroup, explode: V(), removed: V(), removedRot: 0, t: 0 };

  const ribbonA = V(0.2, -3.55, 0.4), ribbonB = V(-0.3, -4.0, 0.27), hang = V(0.2, -5.3, -0.6);
  const curve = new THREE.CubicBezierCurve3(V(), V(), V(), V());
  function updateRibbon() {
    root.updateMatrixWorld(true);
    const fb = parts.frontBoard.group;
    const A = fb.localToWorld(ribbonA.clone());
    const plugged = parts.cpuBoard.group.localToWorld(ribbonB.clone());
    const free = fb.localToWorld(hang.clone());
    const B = plugged.lerp(free, parts.ribbon.t);
    const qa = fb.getWorldQuaternion(new THREE.Quaternion()), qb = boards.getWorldQuaternion(new THREE.Quaternion());
    const k = Math.min(4, Math.max(0.15, A.distanceTo(B) * 0.4));
    curve.v0.copy(A);
    curve.v1.copy(A).addScaledVector(V(0, 0, -1).applyQuaternion(qa), k);
    curve.v2.copy(B).addScaledVector(V(0, 0, 1).applyQuaternion(qb), k);
    curve.v3.copy(B);
    for (let i = 0; i <= RN; i++) {
      const p = curve.getPoint(i / RN);
      rPos.set([p.x - RW / 2, p.y, p.z, p.x + RW / 2, p.y, p.z], i * 6);
    }
    rGeo.attributes.position.needsUpdate = true;
    rGeo.computeVertexNormals();
    rGeo.computeBoundingSphere();
    rGeo.computeBoundingBox();
  }

  return { root, front, boards, parts, shellMats, lcdTex, updateRibbon, ribbonCurve: curve };
}

// Posiciones "sobre la mesa" de trabajo (mundo) al desarmar.
export const BENCH_SPOTS = {
  cart: [19.5, 5, 0], batteries: [19.5, -3, 0], batteryCover: [19.5, -10.5, 0],
  cpuBoard: [10.3, 0, 0], dcBoard: [7.5, -11, 0], jackBoard: [12.5, -11, 0],
  frontBoard: [-20, 0, 0], lens: [-10.5, 11.5, 0],
  dpad: [-18.5, -11, 0], padDpad: [-15.5, -11, 0], padAB: [-11.8, -11, 0], btnAB: [-8.4, -11, 0], padSS: [-4.6, -11, 0],
};
export const SCREW_TRAY = { caseScrews: [2, -10], cpuScrews: [2, -11.6], frontScrews: [2, -13.2] };
