import { parts } from './parts.mjs';
let tri = 0; const bad = [];
for (const p of parts) for (const [i, x] of p.inst.entries()) {
  const s = x.m.status(); const n = x.m.numTri(); tri += n;
  if (x.m.isEmpty() || (s !== 'NoError' && s !== 0)) bad.push([p.id, i, s, n]);
}
console.log('piezas', parts.length, 'triángulos', tri, 'problemas', bad);
