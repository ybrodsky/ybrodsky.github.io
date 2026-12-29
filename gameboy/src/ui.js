// Paneles y controles (DOM).
import { PARTS, GROUPS, STEPS, FAULTS, SYMPTOMS, TESTS, effectsOf } from './data.js';
import { hex } from './cpu.js';
import { PROGRAMS } from './programs.js';

const $ = (s, el = document) => el.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const REG_NAMES = {
  0xff00: 'P1: botones', 0xff01: 'SB: dato serie', 0xff02: 'SC: control serie', 0xff11: 'NR11: forma de onda', 0xff12: 'NR12: envolvente',
  0xff13: 'NR13: frecuencia baja', 0xff14: 'NR14: frecuencia alta + disparo', 0xff24: 'NR50: volumen maestro', 0xff25: 'NR51: paneo',
  0xff26: 'NR52: encendido del sonido', 0xff40: 'LCDC: control del video', 0xff44: 'LY: línea que se está dibujando',
};

const COMPLAINTS = {
  batt_corrosion: 'La guardé años en un cajón y ahora no prende.',
  switch_dirty: 'A veces arranca y a veces no. Es caprichosa.',
  dc_dead: 'Mi nene la enchufó con un cargador cualquiera y murió.',
  dc_vee: 'Prende la lucecita y se escucha, pero no veo nada.',
  lcd_vlines: 'La pantalla se ve rara.', lcd_hlines: 'La pantalla se ve rara.', lcd_rot: 'Quedó al sol en el auto y la pantalla se arruinó.',
  contrast_pot: 'La imagen va y viene.', led_dead: 'Creo que las pilas no andan: no prende la luz.',
  ribbon_break: 'La abrí para limpiarla y desde que la cerré no anda bien.',
  speaker_dead: 'No se escucha nada.', jack_switch: 'No se escucha nada.', caps_dry: 'Suena raro.', volume_dirty: 'Hace ruidos feos.', amp_dead: 'Se quedó muda.',
  crystal_dead: 'Se me cayó y prende la luz pero nada más.', cpu_dead: 'Prende la luz pero nada más.',
  vram_bad: 'Se ven cosas cualquiera en la pantalla.', wram_bad: 'Arranca el juego y se cuelga.',
  cart_dirty: 'Este juego no arranca.', slot_dirty: 'No arranca ningún juego.',
  btn_dirty: 'Mi personaje no salta.', save_batt: 'Se me borraron las partidas.',
};

export function createUI(app) {
  const { S } = app;
  const panel = $('#panel-body');
  const toastEl = $('#toast');
  let toastT;
  const toast = (msg) => {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('show'), 3800);
  };
  app.on('toast', toast);

  // ======================================================= PIEZAS
  function partCard(id) {
    const p = PARTS[id];
    return `<article class="card">
      <h2>${esc(p.name)}</h2><p class="role">${esc(p.role)}</p><p>${esc(p.what)}</p>
      ${p.specs.length ? `<ul class="specs">${p.specs.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
      <div class="row"><button data-act="focus">Enfocar</button><button data-act="isolate" class="${S.isolate ? 'on' : ''}">Aislar</button><button data-act="close">${S.context ? 'Ver todo' : 'Cerrar'}</button></div>
      <h3>Fallas comunes</h3>
      ${p.faults.map((x) => `<details class="fault"><summary>${esc(x.s)}</summary>
        <dl><dt>Causa</dt><dd>${esc(x.c)}</dd><dt>Cómo diagnosticar</dt><dd>${esc(x.t)}</dd><dt>Arreglo</dt><dd>${esc(x.a)}</dd></dl>
        ${x.sim ? `<button class="accent" data-sim="${x.sim}">${S.fault === x.sim ? 'Quitar la falla' : 'Simular esta falla'}</button>` : ''}</details>`).join('')}
    </article>`;
  }
  function renderExplore() {
    panel.innerHTML = `
      ${S.selected ? partCard(S.selected) : `<article class="card intro"><h2>Game Boy DMG-01 por dentro</h2>
        <p>Tocá una pieza en el modelo o en la lista para ver qué hace y cómo se rompe.</p>
        <ul><li><b>Arrastrá</b> para girar, rueda o pellizco para acercar, botón derecho para desplazar.</li>
        <li><b>Separar</b> abre la vista explotada; <b>Rayos X</b> vuelve transparente la carcasa.</li>
        <li>Teclado: flechas, <kbd>X</kbd>=A, <kbd>Z</kbd>=B, <kbd>Enter</kbd>=Start, <kbd>Shift</kbd>=Select.</li></ul></article>`}
      ${GROUPS.map(([g, ids]) => `<h4>${g}</h4><div class="chips">${ids.map((id) => `<button data-part="${id}" class="${S.selected === id ? 'on' : ''}">${esc(PARTS[id].name)}</button>`).join('')}</div>`).join('')}
      <p class="fine">Modelo didáctico: medidas, ubicaciones y placas están simplificadas. Las fallas y reparaciones son las habituales, pero cada revisión de placa puede variar: medí antes de cambiar nada.</p>`;
  }

  function showAll() { app.select(null); app.frame(); }

  // ======================================================= DESARMAR
  let hints = true, lastNote = '';
  function renderDisasm() {
    const total = STEPS.filter((s) => !s.optional).length;
    const done = STEPS.filter((s) => !s.optional && S.removed.has(s.id)).length;
    const next = app.nextStep(false), back = app.nextStep(true);
    panel.innerHTML = `
      <article class="card"><h2>Desarmar y armar</h2>
        <p>Tocá las piezas en el modelo (o los pasos de abajo). Si el orden no se puede, te digo qué falta. Volvé a tocar una pieza retirada para reponerla.</p>
        <div class="progress"><i style="width:${(done / total) * 100}%"></i></div><p class="fine">${done} de ${total} pasos retirados</p>
        <div class="row">
          <button data-act="next" class="accent" ${next ? '' : 'disabled'}>Paso siguiente ▶</button>
          <button data-act="prev" ${back ? '' : 'disabled'}>◀ Reponer último</button>
          <button data-act="all">Desarmar todo</button><button data-act="assemble">Armar todo</button>
        </div>
        <label class="check"><input type="checkbox" data-act="hints" ${hints ? 'checked' : ''}> Mostrar pistas (desactivalo para practicar de memoria)</label>
        ${lastNote ? `<p class="note">${lastNote}</p>` : ''}
      </article>
      <ol class="steps">${STEPS.map((s) => {
        const out = S.removed.has(s.id), free = !app.blockers(s.id).length;
        return `<li class="${out ? 'done' : ''} ${hints && free && !out ? 'free' : ''}"><button data-step="${s.id}">
          <span class="mark">${out ? '✓' : hints ? (free ? '○' : '🔒') : '○'}</span>
          <span><b>${esc(s.title)}</b><small>${esc(s.tool)}${s.note && hints ? ' · ' + esc(s.note) : ''}</small></span></button></li>`;
      }).join('')}</ol>
      ${S.selected ? partCard(S.selected) : ''}
      <p class="fine">Probá encender la consola a medio armar: sin cartucho baja un bloque negro, sin la cinta no hay pantalla ni botones.</p>`;
  }

  // ======================================================= EJECUTAR
  let asmError = '', memView = 'auto', prevRegs = null, editorOpen = false;
  const MEMS = [['auto', 'Seguir el acceso'], ['c000', 'WRAM $C000', 0xc000], ['8010', 'VRAM tile 1 $8010', 0x8010], ['98e0', 'Mapa de fondo $98E0', 0x98e0], ['fe00', 'OAM $FE00', 0xfe00], ['fff0', 'Pila $FFF0', 0xfff0], ['ff10', 'Sonido $FF10', 0xff10]];
  const BLOCKS = [['cpu', 'CPU SM83', 'registros + ALU'], ['ppu', 'PPU', 'video'], ['apu', 'APU', 'sonido'], ['oam', 'OAM', 'sprites'], ['hram', 'HRAM', '127 B'], ['joyp', 'Joypad', '$FF00'], ['serial', 'Serie', 'link']];
  function renderSim() {
    const prog = PROGRAMS.find((p) => p.id === S.program);
    panel.innerHTML = `
      <article class="card">
        <h2>Ejecutar instrucciones</h2>
        <select data-act="program" aria-label="Programa del cartucho">${PROGRAMS.map((p) => `<option value="${p.id}" ${p.id === S.program ? 'selected' : ''}>${esc(p.name)}</option>`).join('')}${S.program === 'custom' ? '<option value="custom" selected>★ Tu programa</option>' : ''}</select>
        <p class="fine">${esc(prog?.goal ?? 'Tu propio programa.')}</p>
        <div class="row transport">
          <button data-act="reset" title="Reiniciar">⏮</button>
          <button data-act="micro" class="accent" title="Un ciclo de máquina (barra espaciadora)">Ciclo ▸</button>
          <button data-act="instr">Instrucción ▸▸</button>
          <button data-act="play">▶ Animar</button>
          <button data-act="turbo">⚡ Turbo</button>
        </div>
        <label class="slider">Velocidad de animación <input type="range" data-act="speed" min="0.4" max="5" step="0.1" value="${S.speed}"></label>
      </article>
      <div class="explain" id="explain">Tocá <b>Ciclo ▸</b> para que la CPU busque la primera instrucción en el cartucho.</div>
      <div class="legend"><span class="c-addr">● dirección</span><span class="c-data">● dato</span><span class="c-video">● video</span><span class="c-audio">● audio</span></div>
      <h4>Dentro y fuera del SoC</h4>
      <div class="soc">
        <div class="inside">${BLOCKS.map(([id, n, s]) => `<div class="blk" data-blk="${id}"><b>${n}</b><small>${s}</small></div>`).join('')}</div>
        <div class="busline">▲ bus de direcciones (16 bits) y datos (8 bits) ▼</div>
        <div class="outside">${[['rom', 'ROM', 'cartucho'], ['vram', 'VRAM', '8 KB'], ['sram', 'SRAM', 'cartucho'], ['wram', 'WRAM', '8 KB']].map(([id, n, s]) => `<div class="blk" data-blk="${id}"><b>${n}</b><small>${s}</small></div>`).join('')}</div>
      </div>
      <h4>Registros</h4><div id="regs" class="regs"></div>
      <h4>Programa en la ROM</h4><div id="listing" class="listing"></div>
      <h4>Memoria <select data-act="mem">${MEMS.map(([v, n]) => `<option value="${v}" ${memView === v ? 'selected' : ''}>${n}</option>`).join('')}</select></h4>
      <div id="mem" class="mem"></div>
      <details class="editor" ${editorOpen ? 'open' : ''}><summary>Escribí tu propio programa</summary>
        <textarea id="src" spellcheck="false" rows="12">${esc(app.programSource().replace(/^\n/, ''))}</textarea>
        <div class="row"><button data-act="assemble-src" class="accent">Ensamblar y cargar</button></div>
        ${asmError ? `<p class="error">${esc(asmError)}</p>` : ''}
        <p class="fine">Soporta: LD, LDH, INC, DEC, ADD, ADC, SUB, SBC, AND, OR, XOR, CP, SWAP, JP, JR, CALL, RET, PUSH, POP, NOP, HALT y <code>db</code>. Los números van en decimal, $hex o %binario.</p>
      </details>`;
    renderListing();
    updateSim(app.sim.last ? { step: app.sim.last, instr: app.sim.instr, remaining: app.sim.queue.length } : null);
    updateRun();
  }
  function renderListing() {
    const el = $('#listing');
    if (!el) return;
    el.innerHTML = app.machine.program.listing.map((l) => (l.label
      ? `<div class="lbl">${esc(l.label)}:</div>`
      : `<div class="ln" data-addr="${l.addr}" data-end="${l.addr + l.bytes.length}"><span>${hex(l.addr, 4).slice(1)}</span><span>${l.data ? '(datos)' : l.bytes.map((b) => b.toString(16).toUpperCase().padStart(2, '0')).join(' ')}</span><code>${esc(l.text)}</code></div>`)).join('');
  }
  function describe(st, instr) {
    if (!st) return '';
    let t;
    const a = hex(st.addr ?? 0, 4), d = hex(st.data ?? 0);
    const reg = REG_NAMES[st.addr] ? ` (${REG_NAMES[st.addr]})` : '';
    if (st.kind === 'internal') t = `<b>Ciclo interno:</b> ${esc(st.role)}. El bus externo queda libre.`;
    else if (st.kind === 'read') {
      t = `La CPU pone <b class="c-addr">${a}</b> en el bus de direcciones y pide leer. Responde <b>${st.name}${reg}</b> con <b class="c-data">${d}</b>.`;
      if (st.role === 'opcode') t += ` Es el <b>opcode</b>: al decodificarlo, la CPU sabe que es <code>${esc(instr.name)}</code>.`;
      else t += ` <i>(${esc(st.role)})</i>`;
      if (st.dev === 'joyp') {
        const act = !(st.data & 0x20);
        const names = act ? ['A', 'B', 'Select', 'Start'] : ['Derecha', 'Izquierda', 'Arriba', 'Abajo'];
        const down = names.filter((_, i) => !(st.data & (1 << i)));
        t += ` En este registro un <b>0 significa apretado</b>: ${down.length ? down.join(', ') : 'ninguno'}.`;
      }
    } else {
      t = `La CPU pone <b class="c-addr">${a}</b> en direcciones, <b class="c-data">${d}</b> en datos y pide escribir. Lo recibe <b>${st.name}${reg}</b>.`;
      if (st.dev === 'vram') t += ' Desde acá la PPU lo lee para armar la imagen.';
      if (st.dev === 'oam') t += ' La PPU usa estos bytes para ubicar los sprites.';
      if (st.dev === 'joyp') t += ' Con esto elige qué mitad de la matriz de botones leer.';
      if (st.dev === 'rom') t += ' La ROM no se puede escribir (en cartuchos grandes, esto le habla al MBC).';
    }
    if (st.alu) t += `<br><span class="alu">${esc(st.alu)}</span>`;
    return t;
  }
  function blocksFor(st) {
    if (!st) return [];
    const b = ['cpu'];
    if (st.kind !== 'internal') {
      const map = { rom: 'rom', sram: 'sram', wram: 'wram', vram: 'vram', oam: 'oam', hram: 'hram', apu: 'apu', joyp: 'joyp', serial: 'serial', lcdc: 'ppu' };
      if (map[st.dev]) b.push(map[st.dev]);
      if (st.dev === 'vram' && st.kind === 'write') b.push('ppu');
    }
    return b;
  }
  function updateSim(ev) {
    const ex = $('#explain');
    if (!ex) return;
    const m = app.machine;
    if (ev?.blocked) {
      ex.innerHTML = app.hasPower() ? 'La CPU no avanza: el arranque falló (mirá la pantalla). Revisá si hay una falla simulada.' : 'No hay alimentación: la CPU no puede ejecutar. Revisá pilas, adaptador o la falla simulada.';
      return;
    }
    const st = ev?.turbo ? null : ev?.step;
    if (ev?.turbo) ex.innerHTML = `<b>Turbo:</b> corriendo a velocidad real, 1.048.576 ciclos de máquina por segundo. Ciclos ejecutados: <b>${m.cycles.toLocaleString('es')}</b>.`;
    else if (ev?.all) ex.innerHTML = `<b><code>${esc(ev.instr.name)}</code></b> en ${ev.all.length} ciclo(s):<ol>${ev.all.map((s) => `<li>${describe(s, ev.instr)}</li>`).join('')}</ol>`;
    else if (st) {
      const n = ev.instr.steps.indexOf(st) + 1;
      ex.innerHTML = `<div class="head"><code>${esc(ev.instr.name)}</code><span>ciclo ${n} de ${ev.instr.steps.length}</span></div>${describe(st, ev.instr)}`;
    }
    const lit = blocksFor(st);
    panel.querySelectorAll('[data-blk]').forEach((b) => b.classList.toggle('on', lit.includes(b.dataset.blk)));

    const r = st?.regs ?? m.r;
    const cell = (n, v, w, k) => `<div class="${prevRegs && prevRegs[k] !== r[k] ? 'chg' : ''}"><small>${n}</small><b>${v.toString(16).toUpperCase().padStart(w, '0')}</b></div>`;
    const cyc = st?.cycle ?? m.cycles;
    $('#regs').innerHTML = ['a', 'b', 'c', 'd', 'e', 'h', 'l', 'f'].map((k) => cell(k.toUpperCase(), r[k], 2, k)).join('')
      + cell('PC', r.pc, 4, 'pc') + cell('SP', r.sp, 4, 'sp')
      + `<div class="flags">${['Z', 'N', 'H', 'C'].map((n, i) => `<span class="${r.f & (0x80 >> i) ? 'on' : ''}">${n}</span>`).join('')}</div>`
      + `<div class="time"><small>ciclos / tiempo</small><b>${cyc} · ${(cyc / 1.048576).toFixed(1)} µs</b></div>`;
    prevRegs = { ...r };

    const at = ev?.turbo || !ev?.instr ? m.r.pc : ev.instr.at;
    const list = $('#listing');
    list.querySelectorAll('.ln').forEach((l) => {
      const is = at >= +l.dataset.addr && at < +l.dataset.end;
      l.classList.toggle('cur', is);
      if (is) list.scrollTop = l.offsetTop - list.clientHeight / 2;
    });

    let base = MEMS.find((x) => x[0] === memView)?.[2];
    const acc = app.sim.last;
    if (base === undefined) base = acc?.addr !== undefined ? acc.addr & 0xfff0 : 0xc000;
    $('#mem').innerHTML = [0, 8].map((o) => `<div><span>${hex(base + o, 4).slice(1)}</span>${Array.from({ length: 8 }, (_, i) => {
      const a = base + o + i;
      return `<b class="${acc && acc.addr === a ? 'on' : ''}">${m.peek(a).toString(16).toUpperCase().padStart(2, '0')}</b>`;
    }).join('')}</div>`).join('');
  }
  function updateRun() {
    panel.querySelector('[data-act="play"]')?.classList.toggle('on', S.simRun === 'play');
    panel.querySelector('[data-act="turbo"]')?.classList.toggle('on', S.simRun === 'turbo');
    const p = panel.querySelector('[data-act="play"]');
    if (p) p.textContent = S.simRun === 'play' ? '⏸ Pausar' : '▶ Animar';
  }

  // ======================================================= DIAGNOSTICAR
  let diagTab = 'symptom', openSym = null, score = { ok: 0, total: 0 };
  function renderDiag() {
    const tabs = `<div class="seg"><button data-diag="symptom" class="${diagTab === 'symptom' ? 'on' : ''}">Por síntoma</button><button data-diag="challenge" class="${diagTab === 'challenge' ? 'on' : ''}">Desafío: reparala</button></div>`;
    if (diagTab === 'symptom') {
      panel.innerHTML = `${tabs}<p>Elegí lo que le pasa a tu consola. Las causas están ordenadas de lo más fácil o probable a lo último que conviene sospechar.</p>
        ${SYMPTOMS.map((s, i) => `<div class="sym ${openSym === i ? 'open' : ''}"><button data-sym="${i}">${esc(s.s)}</button>
          ${openSym === i ? `<ol>${s.causes.map(([id, why]) => `<li><b>${esc(FAULTS[id].name)}</b><span>${esc(why)}</span><small>Arreglo: ${esc(FAULTS[id].fix)}</small>
            <div class="row"><button data-sim="${id}" class="${S.fault === id ? 'on' : ''}">${S.fault === id ? 'Quitar' : 'Simular'}</button><button data-goto="${FAULTS[id].part}">Ver pieza</button></div></li>`).join('')}</ol>` : ''}</div>`).join('')}`;
      return;
    }
    const c = S.challenge;
    if (!c) {
      panel.innerHTML = `${tabs}<article class="card"><h2>Desafío de diagnóstico</h2>
        <p>Entra una consola con una falla escondida. Hacé pruebas como en un taller y decidí qué está roto. Cuantas menos pruebas uses, mejor.</p>
        ${score.total ? `<p>Resueltos: <b>${score.ok} de ${score.total}</b></p>` : ''}
        <button class="accent" data-act="newcase">Recibir una consola</button></article>`;
      return;
    }
    panel.innerHTML = `${tabs}<article class="card"><h2>Caso #${score.total + (c.done ? 0 : 1)}</h2><p class="quote">«${esc(COMPLAINTS[c.fault])}»</p>
        <p class="fine">El modelo, la pantalla y el sonido ya se comportan con la falla: mirá y escuchá.</p></article>
      <h4>Pruebas</h4><div class="chips">${TESTS.map((t) => `<button data-test="${t.id}" class="${c.log.some((l) => l.id === t.id) ? 'on' : ''}" ${c.done ? 'disabled' : ''}>${esc(t.name)}</button>`).join('')}</div>
      <ol class="log">${c.log.map((l) => `<li><b>${esc(l.name)}</b><span>${esc(l.out)}</span></li>`).join('') || '<li class="empty">Todavía no hiciste pruebas.</li>'}</ol>
      ${c.done ? `<div class="result ${c.right ? 'ok' : 'bad'}"><b>${c.right ? '¡Correcto!' : 'No era eso.'}</b><p>La falla era: <b>${esc(FAULTS[c.fault].name)}</b>. ${esc(FAULTS[c.fault].fix)}</p>
          <p>Usaste ${c.log.length} prueba(s).</p><div class="row"><button class="accent" data-act="newcase">Otra consola</button><button data-goto="${FAULTS[c.fault].part}">Ver la pieza</button></div></div>`
        : `<h4>Tu diagnóstico</h4><div class="row"><select id="guess" aria-label="Diagnóstico"><option value="">Elegí la falla…</option>${Object.entries(FAULTS).map(([id, f]) => [id, f.name]).sort((a, b) => a[1].localeCompare(b[1], 'es')).map(([id, n]) => `<option value="${id}">${esc(n)}</option>`).join('')}</select><button class="accent" data-act="guess">Confirmar</button></div>`}`;
  }
  let lastFault = null;
  function newCase() {
    const ids = Object.keys(FAULTS).filter((i) => i !== lastFault);
    lastFault = ids[Math.floor(Math.random() * ids.length)];
    S.fault = null;
    S.challenge = { fault: lastFault, log: [] };
    S.switchOn = true; S.adapter = false; S.phones = false; S.contrast = 0.5; S.program = 'demo';
    app.restartBoot(); app.syncPower(); app.emit('power'); app.emit('fault');
    renderDiag();
  }
  // Dos fallas son equivalentes si ninguna prueba las distingue
  const signature = (id) => TESTS.map((t) => t.run(effectsOf(id))).join('|');

  // ======================================================= eventos del panel
  const RENDER = { explore: renderExplore, disasm: renderDisasm, sim: renderSim, diag: renderDiag };
  const render = () => {
    const top = panel.scrollTop;
    RENDER[S.mode]();
    panel.scrollTop = top;
  };

  panel.addEventListener('click', (ev) => {
    const b = ev.target.closest('button, input[type=checkbox]');
    if (!b) return;
    app.audio.ensure();
    const d = b.dataset;
    if (d.part) {
      $('#explode').value = d.part === 'ribbon' ? 1 : 0;
      app.reveal(d.part);
    } else if (d.sim) { app.setFault(S.fault === d.sim ? null : d.sim); if (!S.switchOn) app.togglePower(true); render(); }
    else if (d.goto) { setTab('explore'); app.reveal(d.goto); }
    else if (d.step) { if (app.toggleStep(d.step)) app.view('front'); }
    else if (d.diag) {
      diagTab = d.diag;
      if (diagTab === 'symptom' && S.challenge) { S.challenge = null; app.restartBoot(); app.emit('fault'); }
      if (diagTab === 'challenge' && S.fault) app.setFault(null);
      render();
    } else if (d.sym) { openSym = openSym === +d.sym ? null : +d.sym; render(); }
    else if (d.test) {
      const t = TESTS.find((x) => x.id === d.test), c = S.challenge;
      if (!c.log.some((l) => l.id === t.id)) c.log.push({ id: t.id, name: t.name, out: t.run(app.fx()) });
      if (t.id === 'power' || t.id === 'adapter') { S.adapter = t.id === 'adapter'; S.switchOn = true; app.restartBoot(); app.syncPower(); app.emit('power'); }
      if (t.id === 'phones') { S.phones = true; app.emit('power'); app.ding(); }
      if (t.id === 'press') { S.pressStrip = true; setTimeout(() => (S.pressStrip = false), 2500); }
      render();
    } else if (d.act) {
      const a = d.act;
      if (a === 'focus') app.focusPart(S.selected);
      else if (a === 'isolate') { S.isolate = !S.isolate; render(); if (S.isolate) app.focusPart(S.selected); else app.frame(); }
      else if (a === 'close') showAll();
      else if (a === 'next') { const s = app.nextStep(false); if (s && app.toggleStep(s.id)) app.view('front'); }
      else if (a === 'prev') { const s = app.nextStep(true); if (s && app.toggleStep(s.id)) app.view('front'); }
      else if (a === 'all') app.auto('disassemble');
      else if (a === 'assemble') app.auto('assemble');
      else if (a === 'hints') { hints = b.checked; render(); }
      else if (a === 'reset') { app.resetSim(); prevRegs = null; render(); }
      else if (a === 'micro') { app.setRun('pause'); app.microStep(); }
      else if (a === 'instr') { app.setRun('pause'); app.instructionStep(); }
      else if (a === 'play') app.setRun(S.simRun === 'play' ? 'pause' : 'play');
      else if (a === 'turbo') app.setRun(S.simRun === 'turbo' ? 'pause' : 'turbo');
      else if (a === 'assemble-src') {
        editorOpen = true;
        const src = $('#src').value;
        try { asmError = ''; app.setCustom(src); toast('Programa cargado en el cartucho.'); } catch (e) { asmError = e.message; }
        if (!asmError) { prevRegs = null; render(); }
        else { let p = panel.querySelector('.error'); if (!p) { p = document.createElement('p'); p.className = 'error'; $('.editor').append(p); } p.textContent = asmError; }
      } else if (a === 'newcase') newCase();
      else if (a === 'guess') {
        const g = $('#guess').value, c = S.challenge;
        if (!g) return toast('Elegí una falla primero.');
        c.done = true; c.right = g === c.fault || signature(g) === signature(c.fault);
        score.total++; if (c.right) score.ok++;
        render();
      }
    }
  });
  panel.addEventListener('change', (ev) => {
    const d = ev.target.dataset;
    if (d.act === 'program') { asmError = ''; prevRegs = null; app.setProgram(ev.target.value); render(); }
    if (d.act === 'mem') { memView = ev.target.value; updateSim(app.sim.last ? { step: app.sim.last, instr: app.sim.instr } : null); }
  });
  panel.addEventListener('input', (ev) => { if (ev.target.dataset.act === 'speed') S.speed = +ev.target.value; });

  // ======================================================= barra, pestañas, pantalla
  function setTab(mode) {
    app.setMode(mode);
    $('#solo').hidden = true;
    document.querySelectorAll('[data-tab]').forEach((t) => t.classList.toggle('on', t.dataset.tab === mode));
    $('#explode-wrap').hidden = mode !== 'explore';
    $('#t-labels').hidden = mode !== 'explore';
    if (mode !== 'explore') setExplode(0);
    if (mode === 'sim' || mode === 'disasm') $('#handheld').classList.add('mini');
    else if (window.innerWidth > 900) $('#handheld').classList.remove('mini');
    panel.scrollTop = 0;
    render();
    panel.scrollTop = 0;
    syncBar();
  }
  document.querySelectorAll('[data-tab]').forEach((t) => (t.onclick = () => { app.audio.ensure(); setTab(t.dataset.tab); }));

  function setExplode(v) {
    S.explode = v;
    $('#explode').value = v;
  }
  $('#explode').addEventListener('input', (ev) => { S.explode = +ev.target.value; });
  $('#explode').addEventListener('change', () => app.frame());

  function syncBar() {
    const t = (id, v) => { $(id).classList.toggle('on', v); $(id).setAttribute('aria-pressed', v); };
    t('#t-power', S.switchOn); t('#t-dc', S.adapter); t('#t-phones', S.phones); t('#t-xray', S.xray); t('#t-labels', S.labels);
    const banner = $('#banner');
    banner.hidden = !S.fault;
    if (S.fault) $('#banner-text').textContent = `Falla simulada: ${FAULTS[S.fault].name}`;
  }
  $('#t-power').onclick = () => app.togglePower();
  $('#t-dc').onclick = () => { S.adapter = !S.adapter; app.audio.ensure(); app.syncPower(); syncBar(); };
  $('#t-phones').onclick = () => { S.phones = !S.phones; app.audio.ensure(); syncBar(); toast(S.phones ? 'Auriculares conectados: el jack silencia el parlante.' : 'Sin auriculares: suena el parlante.'); };
  $('#t-xray').onclick = () => { S.xray = !S.xray; app.applyXray(); syncBar(); };
  $('#t-labels').onclick = () => { S.labels = !S.labels; syncBar(); };
  document.querySelectorAll('[data-view]').forEach((b) => (b.onclick = () => app.view(b.dataset.view)));
  $('#banner-clear').onclick = () => { app.setFault(null); render(); };
  $('#contrast').addEventListener('input', (ev) => (S.contrast = +ev.target.value));
  $('#volume').addEventListener('input', (ev) => (S.volume = +ev.target.value));
  $('#volume').addEventListener('change', () => app.playSound(880, 0.8, { dur: 0.2 }));
  $('#mini-toggle').onclick = () => $('#handheld').classList.toggle('mini');
  const press = $('#press');
  press.addEventListener('pointerdown', () => (S.pressStrip = true));
  ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => press.addEventListener(e, () => (S.pressStrip = false)));

  document.querySelectorAll('[data-key]').forEach((b) => {
    const k = b.dataset.key;
    b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); app.audio.ensure(); app.setKey(k, true); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((e) => b.addEventListener(e, () => { if (app.keys.has(k)) app.setKey(k, false); }));
  });
  const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyX: 'a', KeyZ: 'b', Enter: 'start', ShiftLeft: 'select', ShiftRight: 'select' };
  window.addEventListener('keydown', (ev) => {
    if (/TEXTAREA|SELECT|INPUT/.test(ev.target.tagName)) return;
    const k = KEYMAP[ev.code];
    if (k && !(ev.code === 'Enter' && ev.target.tagName === 'BUTTON')) { ev.preventDefault(); app.audio.ensure(); app.setKey(k, true); }
    if (ev.code === 'Space' && S.mode === 'sim') { ev.preventDefault(); if (!ev.repeat) { app.setRun('pause'); app.microStep(); } }
  });
  window.addEventListener('keyup', (ev) => { const k = KEYMAP[ev.code]; if (k) app.setKey(k, false); });
  window.addEventListener('blur', () => [...app.keys].forEach((k) => app.setKey(k, false)));

  const mirror = $('#mirror'), mctx = mirror.getContext('2d');
  app.on('frame', () => mctx.drawImage(app.lcdCanvas, 0, 0, mirror.width, mirror.height));
  app.on('keys', (keys) => document.querySelectorAll('[data-key]').forEach((b) => b.classList.toggle('on', keys.has(b.dataset.key))));
  app.on('select', () => { $('#solo').hidden = !(S.mode === 'explore' && S.context); if (S.mode === 'explore' || S.mode === 'disasm') { render(); if (S.mode === 'explore') panel.scrollTop = 0; } });
  app.on('disasm', (ev) => {
    if (S.mode !== 'disasm') return;
    if (ev?.step) lastNote = `${ev.removed ? 'Retiraste' : 'Repusiste'}: <b>${esc(ev.step.title)}</b>. ${esc(ev.step.note)}`;
    render();
  });
  app.on('sim', (ev) => { if (S.mode === 'sim') { if (ev === null) renderListing(); updateSim(ev); } });
  app.on('run', updateRun);
  app.on('power', syncBar);
  app.on('fault', syncBar);

  $('#solo').onclick = showAll;
  setTab('explore');
  if (window.innerWidth <= 900) $('#handheld').classList.add('mini');
  syncBar();
  return { setTab, toast };
}
