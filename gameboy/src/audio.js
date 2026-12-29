// Audio con WebAudio, afectado por las fallas simuladas.
export function createAudio() {
  let ac = null;
  const ensure = () => {
    if (!ac) {
      const C = window.AudioContext || window.webkitAudioContext;
      if (C) ac = new C();
    }
    if (ac?.state === 'suspended') ac.resume();
    return ac;
  };

  function tone(freq, { dur = 0.5, vol = 0.5, state = 'ok', phones = false, when = 0 } = {}) {
    // el contexto solo se crea con un gesto del usuario (ensure)
    if (state === 'none' || vol <= 0 || !ac) return;
    const t = ac.currentTime + when;
    const osc = ac.createOscillator();
    osc.type = 'square';
    osc.frequency.value = Math.min(freq, 8000);
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol * 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    const filt = ac.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = state === 'thin' ? 2600 : phones ? 30 : 350; // parlante chico: pocos graves
    osc.connect(filt).connect(gain).connect(ac.destination);
    osc.start(t); osc.stop(t + dur);
    if (state === 'crackle') {
      const n = Math.floor(ac.sampleRate * dur);
      const buf = ac.createBuffer(1, n, ac.sampleRate);
      const data = buf.getChannelData(0);
      let on = 0;
      for (let i = 0; i < n; i++) {
        if (Math.random() < 0.0009) on = 60 + Math.random() * 300;
        data[i] = on-- > 0 ? (Math.random() - 0.5) * 0.8 * vol : 0;
      }
      const src = ac.createBufferSource();
      src.buffer = buf; src.connect(ac.destination); src.start(t);
    }
  }
  return { tone, ensure };
}
