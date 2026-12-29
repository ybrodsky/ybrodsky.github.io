import assert from 'node:assert';
import { Machine, assemble } from './src/cpu.js';
import { PROGRAMS } from './src/programs.js';

const run = (id, n, setup) => {
  const m = new Machine();
  const events = [];
  m.onEvent = (e) => events.push(e);
  m.load(assemble(PROGRAMS.find((p) => p.id === id).src));
  setup?.(m);
  for (let i = 0; i < n; i++) m.step();
  return { m, events };
};
const cyc = (src) => { const m = new Machine(); m.load(assemble(src)); m.r.pc = 0x150; return m.step().steps.length; };

let { m } = run('suma', 20);
assert.equal(m.peek(0xc000), 8); assert.equal(m.r.a, 8);
({ m } = run('tile', 200));
assert.equal(m.peek(0x8010), 0x3c); assert.equal(m.peek(0x98e9), 1); assert.equal(m.peek(0x994a), 1);
assert(m.render().some((v) => v > 0));
({ m } = run('botones', 300));
assert.equal(m.peek(0x992c), 2); assert.equal(m.peek(0x9928), 2);
({ m } = run('botones', 300, (mm) => mm.pressed.add('a')));
assert.equal(m.peek(0x992c), 1); assert.equal(m.peek(0x9928), 2);
({ m } = run('sprite', 8000, (mm) => mm.pressed.add('right')));
assert(m.peek(0xfe01) > 84); assert.equal(m.peek(0xfe00), 80);
({ m } = run('sprite', 8000, (mm) => mm.pressed.add('up')));
assert(m.peek(0xfe00) < 80);
let r = run('sonido', 30);
assert.equal(r.events.length, 1); assert(Math.abs(r.events[0].freq - 1048.6) < 1);
({ m } = run('stack', 30));
assert.equal(m.r.d, 0x12); assert.equal(m.r.e, 0x34); assert.equal(m.peek(0xc001), 0x84); assert.equal(m.r.sp, 0xfffe);
r = run('link', 10);
assert.deepEqual(r.events, [{ type: 'serial', byte: 0xa7 }]);

// Duración en M-cycles de la documentación
const T = { 'NOP': 1, 'LD A, 1': 2, 'LD B, C': 1, 'LD (HL), A': 2, 'LD (HL), 1': 3, 'INC B': 1, 'INC HL': 2, 'INC (HL)': 3, 'LD HL, $1234': 3,
  'ADD A, B': 1, 'ADD A, (HL)': 2, 'AND 1': 2, 'LDH ($FF00), A': 3, 'LDH A, ($FF00)': 3, 'LD ($C000), A': 4, 'LD A, ($C000)': 4,
  'JP $150': 4, 'JR $150': 3, 'CALL $150': 6, 'RET': 4, 'PUSH BC': 4, 'POP BC': 3, 'SWAP A': 2, 'LD (HL+), A': 2, 'LD A, (DE)': 2 };
for (const [src, n] of Object.entries(T)) assert.equal(cyc(src), n, src);
assert.throws(() => assemble('LD A, nada'), /Línea 1/);
console.log('CPU OK');

// Demo y sprite a velocidad real
for (const [id, key] of [['demo', 'right'], ['sprite', 'right']]) {
  const mm = new Machine();
  mm.load(assemble(PROGRAMS.find((p) => p.id === id).src));
  mm.pressed.add(key);
  mm.run(17556 * 10);
  const x0 = mm.peek(0xfe01);
  mm.run(17556 * 20);
  const moved = (mm.peek(0xfe01) - x0 + 256) % 256;
  assert(moved >= 19 && moved <= 21, `${id}: ${moved}px en 20 cuadros`);
}
console.log('VBlank OK');
