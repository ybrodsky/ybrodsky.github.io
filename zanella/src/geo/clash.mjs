// Busca interpenetraciones entre piezas armadas (en el PMS y en otros ángulos).
import { parts } from './parts.mjs';
import { pinX, K } from '../shared/constants.js';
const M = 1.5, rp = M * 15 / 2, rg = M * 53 / 2, phi = Math.atan2(K.OUT.y, K.OUT.x), RAD = Math.PI / 180;
const gear0 = (phi + Math.PI - (rp * (5.5 * RAD - phi) - Math.PI * M / 2) / rg + 5.5 * RAD * 15 / 53) / RAD;
for (const deg of [0, 100, 180, 260]) {
  const th = deg * RAD, px = pinX(th), bx = K.R * Math.cos(th), by = K.R * Math.sin(th), ra = Math.atan2(-by, px - bx) / RAD;
  const placed = parts.flatMap((p) => p.inst.map((x, i) => {
    let m = x.m;
    if (p.kin === 'piston') m = m.translate([px, 0, 0]);
    else if (p.kin === 'biela' || p.kin === 'bigend') m = m.rotate([0, 0, ra]).translate([bx, by, 0]);
    else if (p.kin === 'crank') m = m.rotate([0, 0, deg]);
    else if (p.kin === 'output') m = m.rotate([0, 0, gear0]).translate(x.pos);
    else if (p.kin === 'shoeA' || p.kin === 'shoeB') { const c = Math.cos(th), s = Math.sin(th); m = m.rotate([0, 0, deg]).translate([x.pos[0] * c - x.pos[1] * s, x.pos[0] * s + x.pos[1] * c, 0]); }
    else m = m.translate(x.pos);
    return { id: p.id, i, m, bb: m.boundingBox() };
  }));
  const hits = [];
  for (let a = 0; a < placed.length; a++) for (let b = a + 1; b < placed.length; b++) {
    const A = placed[a], B = placed[b];
    if (A.id === B.id || [0, 1, 2].some((k) => A.bb.max[k] < B.bb.min[k] || B.bb.max[k] < A.bb.min[k])) continue;
    const v = A.m.intersect(B.m).volume();
    if (v > 60) hits.push(`${A.id} × ${B.id}: ${v.toFixed(0)}`);
  }
  console.log('ángulo', deg, hits.join(' | ') || 'sin choques');
}
