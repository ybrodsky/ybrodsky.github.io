// Utilidades de modelado sólido (manifold-3d). Unidades: milímetros.
// Ejes del motor: X = eje del cilindro (hacia adelante), Y = arriba, Z = eje del cigüeñal (+Z lado volante).
import Module from 'manifold-3d';
export const wasm = await Module();
wasm.setup();
export const { Manifold, Mesh } = wasm;
export const SEG = 56;

export const U = (...a) => Manifold.union(a.flat());
export const D = (base, ...tools) => (tools.flat().length ? base.subtract(U(...tools)) : base);
export const I = (a, b) => a.intersect(b);

export const box = (x0, x1, y0, y1, z0, z1) =>
  Manifold.cube([x1 - x0, y1 - y0, z1 - z0]).translate([x0, y0, z0]);
export const cylZ = (r, z0, z1, x = 0, y = 0, seg = SEG) =>
  Manifold.cylinder(z1 - z0, r, r, seg).translate([x, y, z0]);
export const coneZ = (r0, r1, z0, z1, x = 0, y = 0) =>
  Manifold.cylinder(z1 - z0, r0, r1, SEG).translate([x, y, z0]);
export const cylX = (r, x0, x1, y = 0, z = 0, seg = SEG) =>
  Manifold.cylinder(x1 - x0, r, r, seg).rotate([0, 90, 0]).translate([x0, y, z]);
export const cylY = (r, y0, y1, x = 0, z = 0, seg = SEG) =>
  Manifold.cylinder(y1 - y0, r, r, seg).rotate([-90, 0, 0]).translate([x, y0, z]);
export const ringZ = (ro, ri, z0, z1, x = 0, y = 0) =>
  cylZ(ro, z0, z1, x, y).subtract(cylZ(ri, z0 - 1, z1 + 1, x, y));
export const ringX = (ro, ri, x0, x1, y = 0, z = 0) =>
  cylX(ro, x0, x1, y, z).subtract(cylX(ri, x0 - 1, x1 + 1, y, z));
export const sphere = (r, x = 0, y = 0, z = 0, seg = SEG) => Manifold.sphere(r, seg).translate([x, y, z]);

export const circlePts = (cx, cy, r, n = 72) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });

export const extrudeZ = (poly, z0, z1, div = 0, twist = 0) =>
  Manifold.extrude([poly], z1 - z0, div, twist).translate([0, 0, z0]);

// Envolvente convexa 2D de varios círculos / puntos, extruida en Z.
export const hullZ = (circles, z0, z1) =>
  Manifold.hull(circles.map(([x, y, r]) => cylZ(r, z0, z1, x, y)));

// Rectángulo redondeado en el plano YZ extruido en X.
export const rrectX = (hy, hz, rc, x0, x1, cy = 0, cz = 0) =>
  Manifold.hull(
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sy, sz]) =>
      cylX(rc, x0, x1, cy + sy * (hy - rc), cz + sz * (hz - rc), 24)));
// Rectángulo redondeado en XZ extruido en Y.
export const rrectY = (hx, hz, rc, y0, y1, cx = 0, cz = 0) =>
  Manifold.hull(
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([sx, sz]) =>
      cylY(rc, y0, y1, cx + sx * (hx - rc), cz + sz * (hz - rc), 24)));

export const hexZ = (r, z0, z1, x = 0, y = 0) => cylZ(r, z0, z1, x, y, 6);
export const hexX = (r, x0, x1, y = 0, z = 0) => cylX(r, x0, x1, y, z, 6);

// Contorno de engranaje (dientes trapezoidales aproximando la evolvente).
export function gearPts(z, m) {
  const rp = (m * z) / 2, ra = rp + 0.92 * m, rf = rp - 1.12 * m;
  const pts = [];
  const p = (Math.PI * 2) / z;
  for (let i = 0; i < z; i++) {
    const c = i * p;
    for (const [r, f] of [[rf, -0.34], [rp - 0.35 * m, -0.27], [rp + 0.3 * m, -0.215], [ra, -0.14], [ra, 0.14], [rp + 0.3 * m, 0.215], [rp - 0.35 * m, 0.27], [rf, 0.34], [rf, 0.5]]) {
      const a = c + f * p;
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
  }
  return pts;
}

function catmull(pts, stepsPer = 12) {
  const out = [];
  const g = (i) => pts[Math.max(0, Math.min(pts.length - 1, i))];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [g(i - 1), g(i), g(i + 1), g(i + 2)];
    for (let s = 0; s < stepsPer; s++) {
      const t = s / stepsPer, t2 = t * t, t3 = t2 * t;
      out.push([0, 1, 2].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t +
        (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };

// Barrido de un anillo (tubo hueco) o disco (alambre macizo si ri = 0) a lo largo de una curva.
export function sweep(ctrl, ro, ri = 0, { n = 28, steps = 14, smooth = true } = {}) {
  const path = smooth ? catmull(ctrl, steps) : ctrl;
  const L = path.length;
  const T = path.map((_, i) => norm(sub(path[Math.min(L - 1, i + 1)], path[Math.max(0, i - 1)])));
  let N = norm(cross(T[0], Math.abs(T[0][2]) < 0.9 ? [0, 0, 1] : [0, 1, 0]));
  const frames = T.map((t) => {
    N = norm(sub(N, t.map((v) => v * dot(N, t))));
    return [N, cross(t, N)];
  });
  const verts = [], tris = [];
  const ringAt = (r) => {
    const base = verts.length / 3;
    for (let i = 0; i < L; i++) {
      const [a, b] = frames[i];
      for (let j = 0; j < n; j++) {
        const th = (j / n) * Math.PI * 2;
        for (let k = 0; k < 3; k++) verts.push(path[i][k] + r * (Math.cos(th) * a[k] + Math.sin(th) * b[k]));
      }
    }
    return (i, j) => base + i * n + ((j + n) % n);
  };
  const quad = (a, b, c, d) => tris.push(a, b, c, a, c, d);
  const O = ringAt(ro);
  for (let i = 0; i < L - 1; i++) for (let j = 0; j < n; j++) quad(O(i, j), O(i, j + 1), O(i + 1, j + 1), O(i + 1, j));
  if (ri > 0) {
    const In = ringAt(ri);
    for (let i = 0; i < L - 1; i++) for (let j = 0; j < n; j++) quad(In(i, j), In(i + 1, j), In(i + 1, j + 1), In(i, j + 1));
    for (let j = 0; j < n; j++) {
      quad(O(0, j), In(0, j), In(0, j + 1), O(0, j + 1));
      quad(O(L - 1, j), O(L - 1, j + 1), In(L - 1, j + 1), In(L - 1, j));
    }
  } else {
    const c0 = verts.length / 3; verts.push(...path[0]);
    const c1 = c0 + 1; verts.push(...path[L - 1]);
    for (let j = 0; j < n; j++) {
      tris.push(c0, O(0, j + 1), O(0, j));
      tris.push(c1, O(L - 1, j), O(L - 1, j + 1));
    }
  }
  const mesh = new Mesh({ numProp: 3, vertProperties: new Float32Array(verts), triVerts: new Uint32Array(tris) });
  let m = new Manifold(mesh);
  if (m.volume() < 0 || m.isEmpty()) throw new Error('sweep inválido: ' + m.status());
  return m;
}

export function helix(cx, cy, z0, z1, R, turns, wire) {
  const pts = [];
  const N = Math.ceil(turns * 16);
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = t * turns * Math.PI * 2;
    pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a), z0 + (z1 - z0) * t]);
  }
  return sweep(pts, wire, 0, { n: 8, smooth: false });
}
