// Pantalla: dibuja el cuadro de la PPU sobre un canvas y le aplica las fallas.
const SHADES = [[160, 176, 76], [124, 146, 60], [68, 100, 48], [30, 58, 30]];
const OFF = [138, 150, 88];
const S = 4, W = 160, H = 144;

export function createLCD() {
  const canvas = document.createElement('canvas');
  canvas.width = W * S; canvas.height = H * S;
  const ctx = canvas.getContext('2d');
  const small = document.createElement('canvas');
  small.width = W; small.height = H;
  const sctx = small.getContext('2d');
  const img = sctx.createImageData(W, H);

  const grid = document.createElement('canvas');
  grid.width = canvas.width; grid.height = canvas.height;
  const g = grid.getContext('2d');
  g.fillStyle = 'rgba(160,176,76,0.28)';
  for (let x = 0; x < W; x++) g.fillRect(x * S + S - 1, 0, 1, grid.height);
  for (let y = 0; y < H; y++) g.fillRect(0, y * S + S - 1, grid.width, 1);

  const VLINES = [21, 22, 23, 24, 55, 57, 58, 90, 91, 92, 93, 94, 118, 119, 140, 141, 142];
  const HLINES = [30, 31, 32, 33, 70, 71, 104, 105, 106];

  // Logo genérico (no es el de la consola real)
  const logo = (x, y) => {
    sctx.fillStyle = `rgb(${SHADES[3]})`;
    sctx.font = '900 17px system-ui, sans-serif';
    sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
    sctx.fillText('◆ LOGO ◆', x, y);
  };

  function draw({ frame, lit, fx, boot, contrast, time, press }) {
    const d = img.data;
    const shift = (contrast - 0.5) * 1.8;
    const erratic = fx.video === 'contrast' ? Math.sin(time * 7) * 1.6 + Math.sin(time * 23) * 0.7 : 0;
    for (let i = 0; i < W * H; i++) {
      let c = OFF;
      if (lit) {
        const shade = boot ? 0 : frame[i];
        let v = shade / 3;
        v = v * (1 + shift + erratic) + Math.max(0, shift + erratic) * 0.45;
        v = Math.max(0, Math.min(1, v)) * 3;
        const a = Math.floor(v), b = Math.min(3, a + 1), t = v - a;
        c = [0, 1, 2].map((k) => SHADES[a][k] * (1 - t) + SHADES[b][k] * t);
      }
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    sctx.putImageData(img, 0, 0);

    if (lit && boot) {
      if (boot.kind === 'blackbox') {
        sctx.fillStyle = `rgb(${SHADES[3]})`;
        sctx.fillRect(40, boot.y - 8, 80, 16);
      } else {
        logo(80, boot.y);
        if (boot.kind === 'badlogo') {
          sctx.fillStyle = `rgb(${SHADES[0]})`;
          for (const [x, y, w, h] of [[44, -7, 9, 7], [66, 0, 13, 8], [92, -8, 6, 16], [104, 1, 11, 6]]) sctx.fillRect(x, boot.y + y, w, h);
          sctx.fillStyle = `rgb(${SHADES[2]})`;
          for (const [x, y] of [[58, -4], [84, 3], [88, -6]]) sctx.fillRect(x, boot.y + y, 6, 4);
        }
      }
    }
    if (lit && !boot && (fx.video === 'garbled' || fx.boot === 'crash')) {
      let s = fx.boot === 'crash' ? 977 : 131 + Math.floor(time * 1.5) % 2;
      const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
      for (let n = 0; n < 150; n++) {
        const x = Math.floor(r() * 20) * 8, y = Math.floor(r() * 18) * 8;
        for (let j = 0; j < 8; j += 2) {
          sctx.fillStyle = `rgb(${SHADES[Math.floor(r() * 4)]})`;
          sctx.fillRect(x + (r() > 0.5 ? 0 : 4), y + j, 4, 2);
        }
      }
    }
    if (lit && fx.video === 'vlines' && !press) {
      sctx.fillStyle = `rgb(${OFF})`;
      VLINES.forEach((x) => sctx.fillRect(x, 0, 1, H));
    }
    if (lit && fx.video === 'hlines') {
      sctx.fillStyle = `rgb(${OFF})`;
      HLINES.forEach((y) => sctx.fillRect(0, y, W, 1));
    }
    if (fx.video === 'rot') {
      for (const [x, y, rad] of [[12, 130, 26], [30, 140, 16], [150, 12, 22], [139, 30, 9], [6, 100, 7]]) {
        const gr = sctx.createRadialGradient(x, y, 2, x, y, rad);
        gr.addColorStop(0, 'rgba(10,14,8,0.95)'); gr.addColorStop(1, 'rgba(10,14,8,0)');
        sctx.fillStyle = gr; sctx.beginPath(); sctx.arc(x, y, rad, 0, 7); sctx.fill();
      }
    }
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(small, 0, 0, canvas.width, canvas.height);
    ctx.drawImage(grid, 0, 0);
  }

  return { canvas, draw };
}
