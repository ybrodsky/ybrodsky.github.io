import { FAULTS, TESTS, effectsOf, PARTS, STEPS, SYMPTOMS } from './src/data.js';
const seen = new Map();
for (const id of Object.keys(FAULTS)) {
  const sig = TESTS.map((t) => t.run(effectsOf(id))).join('|');
  if (seen.has(sig)) console.log('AMBIGUAS:', seen.get(sig), id); else seen.set(sig, id);
  if (!PARTS[FAULTS[id].part]) console.log('pieza inexistente', id);
}
for (const s of SYMPTOMS) for (const [id] of s.causes) if (!FAULTS[id]) console.log('falla inexistente', id);
for (const [k, p] of Object.entries(PARTS)) for (const f of p.faults) if (f.sim && !FAULTS[f.sim]) console.log('sim inexistente', k, f.sim);
console.log(Object.keys(FAULTS).length, 'fallas,', Object.keys(PARTS).length, 'piezas,', STEPS.length, 'pasos,', TESTS.length, 'pruebas');
