// Mini-ensamblador + CPU SM83 (subconjunto) + memoria + PPU simplificada.
// Cada instrucción devuelve la lista de ciclos de máquina (M-cycles) para animarlos.

export const hex = (v, n = 2) => '$' + (v >>> 0).toString(16).toUpperCase().padStart(n, '0');

const R8 = ['B', 'C', 'D', 'E', 'H', 'L', '(HL)', 'A'];
const R16 = ['BC', 'DE', 'HL', 'SP'];
const R16S = ['BC', 'DE', 'HL', 'AF'];
const CC = ['NZ', 'Z', 'NC', 'C'];
const ALU = ['ADD', 'ADC', 'SUB', 'SBC', 'AND', 'XOR', 'OR', 'CP'];

export function regionOf(a) {
  if (a < 0x8000) return { dev: 'rom', name: 'ROM del cartucho' };
  if (a < 0xa000) return { dev: 'vram', name: 'VRAM (video)' };
  if (a < 0xc000) return { dev: 'sram', name: 'RAM del cartucho' };
  if (a < 0xfe00) return { dev: 'wram', name: 'WRAM (trabajo)' };
  if (a < 0xfea0) return { dev: 'oam', name: 'OAM (sprites)' };
  if (a < 0xff00) return { dev: 'none', name: 'zona sin uso' };
  if (a === 0xff00) return { dev: 'joyp', name: 'registro de botones' };
  if (a <= 0xff02) return { dev: 'serial', name: 'puerto serie (link)' };
  if (a >= 0xff10 && a <= 0xff3f) return { dev: 'apu', name: 'registros de sonido (APU)' };
  if (a >= 0xff40 && a <= 0xff4b) return { dev: 'lcdc', name: 'registros de video (PPU)' };
  if (a >= 0xff80 && a <= 0xfffe) return { dev: 'hram', name: 'HRAM (dentro del SoC)' };
  return { dev: 'io', name: 'registro de E/S' };
}

// ---------------------------------------------------------------- ensamblador
function parseNum(s, labels, pass) {
  s = s.trim();
  if (/^\$[0-9a-f]+$/i.test(s)) return parseInt(s.slice(1), 16);
  if (/^%[01]+$/.test(s)) return parseInt(s.slice(1), 2);
  if (/^-?\d+$/.test(s)) return parseInt(s, 10);
  if (/^[a-z_.][\w.]*$/i.test(s)) {
    const k = s.toLowerCase();
    if (k in labels) return labels[k];
    if (pass === 1) return 0;
    throw new Error(`etiqueta desconocida "${s}"`);
  }
  throw new Error(`no entiendo el valor "${s}"`);
}

function encode(mn, ops, pc, labels, pass) {
  const O = ops.map((o) => o.replace(/\s+/g, '').toUpperCase());
  const [a, b] = O;
  const num = (i) => parseNum(ops[i], labels, pass);
  const inner = (i) => parseNum(ops[i].trim().slice(1, -1), labels, pass);
  const isMem = (s) => /^\(.*\)$/.test(s);
  const r8 = (s) => R8.indexOf(s);
  const lo = (v) => v & 0xff, hi = (v) => (v >> 8) & 0xff;
  const byte = (v) => {
    if (pass === 2 && (v < -128 || v > 255)) throw new Error(`${v} no entra en 8 bits`);
    return v & 0xff;
  };
  const need = (n) => {
    if (ops.length !== n) throw new Error(`${mn} espera ${n} operando(s)`);
  };
  const rel = (i) => {
    const d = num(i) - (pc + 2);
    if (pass === 2 && (d < -128 || d > 127)) throw new Error('salto JR demasiado lejos');
    return d & 0xff;
  };
  switch (mn) {
    case 'NOP': need(0); return [0x00];
    case 'HALT': need(0); return [0x76];
    case 'DI': need(0); return [0xf3];
    case 'EI': need(0); return [0xfb];
    case 'RET': need(0); return [0xc9];
    case 'DB': return ops.map((_, i) => byte(num(i)));
    case 'LD': {
      need(2);
      if (a === 'A' && b === '(BC)') return [0x0a];
      if (a === 'A' && b === '(DE)') return [0x1a];
      if (a === '(BC)' && b === 'A') return [0x02];
      if (a === '(DE)' && b === 'A') return [0x12];
      if (a === '(HL+)' && b === 'A') return [0x22];
      if (a === 'A' && b === '(HL+)') return [0x2a];
      if (a === '(HL-)' && b === 'A') return [0x32];
      if (a === 'A' && b === '(HL-)') return [0x3a];
      if (r8(a) >= 0 && r8(b) >= 0 && !(a === '(HL)' && b === '(HL)')) return [0x40 + r8(a) * 8 + r8(b)];
      if (R16.includes(a) && !isMem(b)) { const v = num(1); return [0x01 + R16.indexOf(a) * 16, lo(v), hi(v)]; }
      if (a === 'A' && isMem(b)) { const v = inner(1); return [0xfa, lo(v), hi(v)]; }
      if (isMem(a) && b === 'A' && a !== '(HL)') { const v = inner(0); return [0xea, lo(v), hi(v)]; }
      if (r8(a) >= 0 && !isMem(b)) return [0x06 + r8(a) * 8, byte(num(1))];
      break;
    }
    case 'LDH': {
      need(2);
      const off = (i) => { const v = inner(i); return v >= 0xff00 ? v - 0xff00 : byte(v); };
      if (b === 'A' && isMem(a)) return [0xe0, off(0)];
      if (a === 'A' && isMem(b)) return [0xf0, off(1)];
      break;
    }
    case 'INC': case 'DEC': {
      need(1);
      const dec = mn === 'DEC';
      if (r8(a) >= 0) return [(dec ? 0x05 : 0x04) + r8(a) * 8];
      if (R16.includes(a)) return [(dec ? 0x0b : 0x03) + R16.indexOf(a) * 16];
      break;
    }
    case 'ADD': case 'ADC': case 'SUB': case 'SBC': case 'AND': case 'XOR': case 'OR': case 'CP': {
      let s = a, i = 0;
      if (ops.length === 2) { if (a !== 'A') break; s = b; i = 1; } else need(1);
      const k = ALU.indexOf(mn);
      if (r8(s) >= 0) return [0x80 + k * 8 + r8(s)];
      return [0xc6 + k * 8, byte(num(i))];
    }
    case 'SWAP': need(1); if (r8(a) >= 0) return [0xcb, 0x30 + r8(a)]; break;
    case 'JP': need(1); { const v = num(0); return [0xc3, lo(v), hi(v)]; }
    case 'CALL': need(1); { const v = num(0); return [0xcd, lo(v), hi(v)]; }
    case 'JR':
      if (ops.length === 1) return [0x18, rel(0)];
      need(2);
      if (CC.includes(a)) return [0x20 + CC.indexOf(a) * 8, rel(1)];
      break;
    case 'PUSH': need(1); if (R16S.includes(a)) return [0xc5 + R16S.indexOf(a) * 16]; break;
    case 'POP': need(1); if (R16S.includes(a)) return [0xc1 + R16S.indexOf(a) * 16]; break;
    default: throw new Error(`instrucción no soportada: ${mn}`);
  }
  throw new Error(`operandos no soportados en ${mn} ${ops.join(', ')}`);
}

export function assemble(src, origin = 0x0150) {
  const lines = src.split('\n');
  const labels = {};
  let listing = [], bytes = [];
  for (let pass = 1; pass <= 2; pass++) {
    let pc = origin;
    listing = []; bytes = [];
    lines.forEach((raw, i) => {
      const comment = raw.includes(';') ? raw.slice(raw.indexOf(';') + 1).trim() : '';
      let line = raw.split(';')[0].trim();
      try {
        const m = line.match(/^([a-z_.][\w.]*):\s*(.*)$/i);
        if (m) {
          const k = m[1].toLowerCase();
          if (pass === 1) {
            if (k in labels) throw new Error(`etiqueta repetida "${m[1]}"`);
            labels[k] = pc;
          }
          listing.push({ label: m[1], addr: pc });
          line = m[2].trim();
        }
        if (!line) return;
        const sp = line.search(/\s/);
        const mn = (sp < 0 ? line : line.slice(0, sp)).toUpperCase();
        const ops = sp < 0 ? [] : line.slice(sp).split(',').map((s) => s.trim());
        const code = encode(mn, ops, pc, labels, pass);
        listing.push({ addr: pc, bytes: code, text: line, comment, data: mn === 'DB' });
        bytes.push(...code);
        pc += code.length;
        if (pc > 0x8000) throw new Error('el programa no entra en la ROM');
      } catch (e) {
        throw new Error(`Línea ${i + 1}: ${e.message}`);
      }
    });
  }
  return { bytes, listing, origin };
}

// ---------------------------------------------------------------- máquina
export class Machine {
  constructor() {
    this.rom = new Uint8Array(0x8000);
    this.vram = new Uint8Array(0x2000);
    this.sram = new Uint8Array(0x2000);
    this.wram = new Uint8Array(0x2000);
    this.oam = new Uint8Array(0xa0);
    this.io = new Uint8Array(0x80);
    this.hram = new Uint8Array(0x80);
    this.pressed = new Set(); // 'up','down','left','right','a','b','start','select'
    this.onEvent = () => {};
    this.reset();
  }

  reset() {
    this.vram.fill(0); this.wram.fill(0); this.oam.fill(0); this.io.fill(0); this.hram.fill(0);
    this.r = { a: 0x01, f: 0xb0, b: 0x00, c: 0x13, d: 0x00, e: 0xd8, h: 0x01, l: 0x4d, sp: 0xfffe, pc: 0x0100 };
    this.cycles = 0;
    this.halted = false;
    this.io[0x00] = 0x30;
    this.io[0x40] = 0x91;
    this.io[0x47] = 0xe4;
    this.io[0x48] = 0xe4;
    this.trace = [];
  }

  load(program) {
    this.rom.fill(0);
    // Cabecera mínima: en $0100 hay NOP; JP inicio
    this.rom.set([0x00, 0xc3, program.origin & 0xff, program.origin >> 8], 0x0100);
    this.rom.set(program.bytes, program.origin);
    this.program = program;
    this.reset();
  }

  joyp() {
    const sel = this.io[0] & 0x30;
    let low = 0x0f;
    const groups = [];
    if (!(sel & 0x10)) groups.push(['right', 'left', 'up', 'down']);
    if (!(sel & 0x20)) groups.push(['a', 'b', 'select', 'start']);
    for (const g of groups) g.forEach((k, bit) => { if (this.pressed.has(k)) low &= ~(1 << bit); });
    return 0xc0 | sel | low;
  }

  peek(a) {
    a &= 0xffff;
    if (a < 0x8000) return this.rom[a];
    if (a < 0xa000) return this.vram[a - 0x8000];
    if (a < 0xc000) return this.sram[a - 0xa000];
    if (a < 0xfe00) return this.wram[(a - 0xc000) & 0x1fff];
    if (a < 0xfea0) return this.oam[a - 0xfe00];
    if (a < 0xff00) return 0xff;
    if (a === 0xff00) return this.joyp();
    if (a === 0xff44) return Math.floor(this.cycles / 114) % 154;
    if (a < 0xff80) return this.io[a - 0xff00];
    return this.hram[a - 0xff80];
  }

  poke(a, v) {
    a &= 0xffff; v &= 0xff;
    if (a < 0x8000) return; // la ROM no se escribe
    if (a < 0xa000) this.vram[a - 0x8000] = v;
    else if (a < 0xc000) this.sram[a - 0xa000] = v;
    else if (a < 0xfe00) this.wram[(a - 0xc000) & 0x1fff] = v;
    else if (a < 0xfea0) this.oam[a - 0xfe00] = v;
    else if (a < 0xff00) return;
    else if (a === 0xff00) this.io[0] = v & 0x30;
    else if (a < 0xff80) {
      this.io[a - 0xff00] = v;
      if ((a === 0xff14 || a === 0xff19) && v & 0x80) {
        const base = a === 0xff14 ? 0x13 : 0x18;
        const x = this.io[base] | ((v & 7) << 8);
        this.onEvent({ type: 'sound', freq: 131072 / (2048 - x), volume: (this.io[base - 1] >> 4) / 15 });
      }
      if (a === 0xff02 && v & 0x80) this.onEvent({ type: 'serial', byte: this.io[0x01] });
    } else this.hram[a - 0xff80] = v;
  }

  // ---- ciclos de máquina
  snap() { return { ...this.r }; }
  push_(step) {
    this.cycles++;
    if (this.quiet) return;
    step.regs = this.snap(); step.cycle = this.cycles; this.trace.push(step);
  }
  commit(extra) { if (this.quiet) return; const s = this.trace[this.trace.length - 1]; s.regs = this.snap(); if (extra) Object.assign(s, extra); }
  read(a, role) {
    const data = this.peek(a);
    this.push_({ kind: 'read', addr: a & 0xffff, data, role, ...regionOf(a & 0xffff) });
    return data;
  }
  write(a, v, role) {
    this.poke(a, v);
    this.push_({ kind: 'write', addr: a & 0xffff, data: v & 0xff, role, ...regionOf(a & 0xffff) });
  }
  internal(note) { this.push_({ kind: 'internal', role: note }); }
  fetch(role = 'operando') {
    const pc = this.r.pc;
    const v = this.read(pc, role);
    this.r.pc = (pc + 1) & 0xffff;
    this.commit();
    return v;
  }

  get hl() { return (this.r.h << 8) | this.r.l; }
  set hl(v) { this.r.h = (v >> 8) & 0xff; this.r.l = v & 0xff; }
  get16(n) {
    const r = this.r;
    return n === 'BC' ? (r.b << 8) | r.c : n === 'DE' ? (r.d << 8) | r.e : n === 'HL' ? this.hl : n === 'SP' ? r.sp : (r.a << 8) | r.f;
  }
  set16(n, v) {
    v &= 0xffff;
    const r = this.r;
    if (n === 'BC') { r.b = v >> 8; r.c = v & 0xff; }
    else if (n === 'DE') { r.d = v >> 8; r.e = v & 0xff; }
    else if (n === 'HL') this.hl = v;
    else if (n === 'SP') r.sp = v;
    else { r.a = v >> 8; r.f = v & 0xf0; }
  }
  flags(z, n, h, c) { this.r.f = (z ? 0x80 : 0) | (n ? 0x40 : 0) | (h ? 0x20 : 0) | (c ? 0x10 : 0); }
  cond(i) { const z = !!(this.r.f & 0x80), c = !!(this.r.f & 0x10); return [!z, z, !c, c][i]; }

  alu(k, v) {
    const a = this.r.a, cy = this.r.f & 0x10 ? 1 : 0;
    let res;
    if (k <= 1) {
      const c = k === 1 ? cy : 0; res = a + v + c;
      this.flags(!(res & 0xff), 0, (a & 15) + (v & 15) + c > 15, res > 255);
    } else if (k === 2 || k === 3 || k === 7) {
      const c = k === 3 ? cy : 0; res = a - v - c;
      this.flags(!(res & 0xff), 1, (a & 15) - (v & 15) - c < 0, res < 0);
    } else {
      res = k === 4 ? a & v : k === 5 ? a ^ v : a | v;
      this.flags(!res, 0, k === 4, 0);
    }
    res &= 0xff;
    if (k !== 7) this.r.a = res;
    this.commit({ alu: `${ALU[k]}: ${hex(a)} con ${hex(v)} → ${k === 7 ? 'solo cambia flags' : hex(res)}` });
  }

  /** Corre ~n ciclos de máquina sin registrar el detalle (velocidad real). */
  run(n) {
    const end = this.cycles + n;
    this.quiet = true;
    while (this.cycles < end) this.step();
    this.quiet = false;
  }

  /** Ejecuta una instrucción completa y devuelve sus M-cycles. */
  step() {
    this.trace = [];
    const at = this.r.pc;
    if (this.halted) { this.internal('CPU detenida (HALT)'); return { at, name: 'HALT', steps: this.trace }; }
    const op = this.fetch('opcode');
    const name = this.execute(op);
    return { at, name, steps: this.trace };
  }

  getR(i, role) {
    if (i === 6) return this.read(this.hl, role || 'dato apuntado por HL');
    return this.r[R8[i].toLowerCase()];
  }
  setR(i, v) {
    if (i === 6) this.write(this.hl, v, 'guardar en (HL)');
    else { this.r[R8[i].toLowerCase()] = v & 0xff; this.commit(); }
  }

  execute(op) {
    const r = this.r;
    const imm16 = () => { const lo = this.fetch('dirección/dato (byte bajo)'); const hi = this.fetch('dirección/dato (byte alto)'); return lo | (hi << 8); };
    const sx = (v) => (v << 24) >> 24;

    if (op === 0x00) return 'NOP';
    if (op === 0x76) { this.halted = true; return 'HALT'; }
    if (op === 0xf3) return 'DI';
    if (op === 0xfb) return 'EI';
    if (op >= 0x40 && op < 0x80) {
      const d = (op >> 3) & 7, s = op & 7;
      this.setR(d, this.getR(s));
      return `LD ${R8[d]}, ${R8[s]}`;
    }
    if (op >= 0x80 && op < 0xc0) {
      const k = (op >> 3) & 7, s = op & 7;
      this.alu(k, this.getR(s));
      return `${ALU[k]} A, ${R8[s]}`;
    }
    if ((op & 0xc7) === 0x06) {
      const d = op >> 3, v = this.fetch('valor inmediato');
      this.setR(d, v);
      return `LD ${R8[d]}, ${hex(v)}`;
    }
    if ((op & 0xc7) === 0xc6) {
      const k = (op >> 3) & 7, v = this.fetch('valor inmediato');
      this.alu(k, v);
      return `${ALU[k]} A, ${hex(v)}`;
    }
    if (op < 0x40 && (op & 0xc6) === 0x04) {
      const i = op >> 3, dec = op & 1;
      const v = this.getR(i);
      const n = (v + (dec ? -1 : 1)) & 0xff;
      r.f = (r.f & 0x10) | (n === 0 ? 0x80 : 0) | (dec ? 0x40 : 0) | ((dec ? (v & 15) === 0 : (v & 15) === 15) ? 0x20 : 0);
      if (i !== 6) this.commit({ alu: `${dec ? 'DEC' : 'INC'}: ${hex(v)} → ${hex(n)}` });
      this.setR(i, n);
      return `${dec ? 'DEC' : 'INC'} ${R8[i]}`;
    }
    if (op < 0x40 && (op & 0x0f) === 0x01) {
      const n = R16[op >> 4], v = imm16();
      this.set16(n, v); this.commit();
      return `LD ${n}, ${hex(v, 4)}`;
    }
    if (op < 0x40 && ((op & 0x0f) === 0x03 || (op & 0x0f) === 0x0b)) {
      const n = R16[op >> 4], d = op & 8 ? -1 : 1;
      this.set16(n, this.get16(n) + d);
      this.internal('sumador de 16 bits');
      return `${d > 0 ? 'INC' : 'DEC'} ${n}`;
    }
    const ind = { 0x02: ['BC', 0, 0], 0x12: ['DE', 0, 0], 0x22: ['HL', 0, 1], 0x32: ['HL', 0, -1], 0x0a: ['BC', 1, 0], 0x1a: ['DE', 1, 0], 0x2a: ['HL', 1, 1], 0x3a: ['HL', 1, -1] }[op];
    if (ind) {
      const [pair, load, d] = ind, a = this.get16(pair);
      if (load) r.a = this.peek(a);
      if (d) this.set16(pair, a + d);
      if (load) this.read(a, `cargar A desde (${pair})`);
      else this.write(a, r.a, `guardar A en (${pair})`);
      const p = `(${pair}${d > 0 ? '+' : d < 0 ? '-' : ''})`;
      return load ? `LD A, ${p}` : `LD ${p}, A`;
    }
    if (op === 0xe0) { const n = this.fetch('parte baja de la dirección'); this.write(0xff00 + n, r.a, 'escribir registro'); return `LDH (${hex(0xff00 + n, 4)}), A`; }
    if (op === 0xf0) { const n = this.fetch('parte baja de la dirección'); r.a = this.read(0xff00 + n, 'leer registro'); this.commit(); return `LDH A, (${hex(0xff00 + n, 4)})`; }
    if (op === 0xea) { const a = imm16(); this.write(a, r.a, 'guardar A'); return `LD (${hex(a, 4)}), A`; }
    if (op === 0xfa) { const a = imm16(); r.a = this.read(a, 'cargar A'); this.commit(); return `LD A, (${hex(a, 4)})`; }
    if (op === 0xc3) { const a = imm16(); r.pc = a; this.internal('cargar PC con el destino'); return `JP ${hex(a, 4)}`; }
    if (op === 0x18 || (op & 0xe7) === 0x20) {
      const e = sx(this.fetch('desplazamiento del salto'));
      const taken = op === 0x18 || this.cond((op >> 3) & 3);
      const dest = (r.pc + e) & 0xffff;
      if (taken) { r.pc = dest; this.internal('saltar: PC = PC + desplazamiento'); }
      else this.commit({ alu: 'condición falsa: no salta' });
      return op === 0x18 ? `JR ${hex(dest, 4)}` : `JR ${CC[(op >> 3) & 3]}, ${hex(dest, 4)}`;
    }
    if (op === 0xcd) {
      const a = imm16();
      this.internal('SP se prepara');
      r.sp = (r.sp - 1) & 0xffff; this.write(r.sp, r.pc >> 8, 'apilar PC (alto)');
      r.sp = (r.sp - 1) & 0xffff; this.write(r.sp, r.pc & 0xff, 'apilar PC (bajo)');
      r.pc = a; this.commit();
      return `CALL ${hex(a, 4)}`;
    }
    if (op === 0xc9) {
      const lo = this.read(r.sp, 'desapilar PC (bajo)'); r.sp = (r.sp + 1) & 0xffff; this.commit();
      const hi = this.read(r.sp, 'desapilar PC (alto)'); r.sp = (r.sp + 1) & 0xffff; this.commit();
      r.pc = lo | (hi << 8); this.internal('volver: cargar PC');
      return 'RET';
    }
    if ((op & 0xcf) === 0xc5) {
      const n = R16S[(op >> 4) & 3], v = this.get16(n);
      this.internal('SP se prepara');
      r.sp = (r.sp - 1) & 0xffff; this.write(r.sp, v >> 8, `apilar ${n[0]}`);
      r.sp = (r.sp - 1) & 0xffff; this.write(r.sp, v & 0xff, `apilar ${n[1]}`);
      return `PUSH ${n}`;
    }
    if ((op & 0xcf) === 0xc1) {
      const n = R16S[(op >> 4) & 3];
      const lo = this.read(r.sp, `desapilar ${n[1]}`); r.sp = (r.sp + 1) & 0xffff; this.commit();
      const hi = this.read(r.sp, `desapilar ${n[0]}`); r.sp = (r.sp + 1) & 0xffff;
      this.set16(n, lo | (hi << 8)); this.commit();
      return `POP ${n}`;
    }
    if (op === 0xcb) {
      const sub = this.fetch('segundo byte del opcode (prefijo CB)');
      if ((sub & 0xf8) === 0x30) {
        const i = sub & 7, v = this.getR(i), n = ((v << 4) | (v >> 4)) & 0xff;
        this.flags(!n, 0, 0, 0); this.setR(i, n);
        return `SWAP ${R8[i]}`;
      }
      return this.unknown(sub);
    }
    return this.unknown(op);
  }

  unknown(op) {
    this.halted = true;
    this.commit({ alu: 'opcode no simulado: la CPU se detiene' });
    return `??? (${hex(op)})`;
  }

  // ---- PPU simplificada: devuelve 160x144 tonos 0..3
  render(out = new Uint8Array(160 * 144)) {
    const io = this.io, v = this.vram;
    const lcdc = io[0x40];
    if (!(lcdc & 0x80)) { out.fill(0); return out; }
    const map = lcdc & 0x08 ? 0x1c00 : 0x1800;
    const unsigned = lcdc & 0x10;
    const bgp = io[0x47], scx = io[0x43], scy = io[0x42];
    for (let y = 0; y < 144; y++) {
      for (let x = 0; x < 160; x++) {
        const bx = (x + scx) & 255, by = (y + scy) & 255;
        let t = v[map + (by >> 3) * 32 + (bx >> 3)];
        const addr = unsigned ? t * 16 : 0x1000 + ((t << 24) >> 24) * 16;
        const l = v[addr + (by & 7) * 2], h = v[addr + (by & 7) * 2 + 1], bit = 7 - (bx & 7);
        const c = ((l >> bit) & 1) | (((h >> bit) & 1) << 1);
        out[y * 160 + x] = lcdc & 1 ? (bgp >> (c * 2)) & 3 : 0;
      }
    }
    if (lcdc & 0x02) {
      for (let s = 39; s >= 0; s--) {
        const o = s * 4, sy = this.oam[o] - 16, sx = this.oam[o + 1] - 8, t = this.oam[o + 2], at = this.oam[o + 3];
        if (sy <= -8 || sy >= 144 || sx <= -8 || sx >= 160) continue;
        const pal = io[at & 0x10 ? 0x49 : 0x48];
        for (let j = 0; j < 8; j++) {
          const row = at & 0x40 ? 7 - j : j;
          const l = v[t * 16 + row * 2], h = v[t * 16 + row * 2 + 1];
          for (let i = 0; i < 8; i++) {
            const bit = at & 0x20 ? i : 7 - i;
            const c = ((l >> bit) & 1) | (((h >> bit) & 1) << 1);
            const px = sx + i, py = sy + j;
            if (c && px >= 0 && px < 160 && py >= 0 && py < 144) out[py * 160 + px] = (pal >> (c * 2)) & 3;
          }
        }
      }
    }
    return out;
  }
}
