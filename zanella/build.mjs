// node build.mjs  →  dist/motor-zanella-50.html (un solo archivo, funciona sin internet)
import fs from 'node:fs';
import * as esbuild from 'esbuild';
import { parts } from './src/geo/parts.mjs';

const chunks = [];
let off = 0;
const push = (arr) => {
  const b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength);
  const at = off;
  chunks.push(b); off += b.length;
  if (off % 4) { const pad = Buffer.alloc(4 - (off % 4)); chunks.push(pad); off += pad.length; }
  return at;
};
const manifest = parts.map((p) => ({
  id: p.id, mat: p.mat, kin: p.kin,
  inst: p.inst.map((x) => {
    const m = x.m.getMesh();
    const nv = m.vertProperties.length / m.numProp;
    const q = new Int16Array(nv * 3);
    for (let i = 0; i < nv; i++) for (let k = 0; k < 3; k++) {
      const v = Math.round(m.vertProperties[i * m.numProp + k] * 90);
      if (Math.abs(v) > 32767) throw new Error('fuera de rango: ' + p.id);
      q[i * 3 + k] = v;
    }
    const wide = nv > 65535;
    const idx = wide ? Uint32Array.from(m.triVerts) : Uint16Array.from(m.triVerts);
    return { pos: x.pos, e: [x.e[0] * 0.82, x.e[1] * 0.9, x.e[2] * 0.72], nv, ni: idx.length, wide, p: push(q), i: push(idx) };
  }),
}));
fs.writeFileSync('src/app/geometry.gen.js',
  `export const MANIFEST=${JSON.stringify(manifest)};\nexport const BLOB="${Buffer.concat(chunks).toString('base64')}";\n`);

const out = await esbuild.build({ entryPoints: ['src/app/main.js'], bundle: true, minify: true, format: 'iife', write: false, legalComments: 'none' });
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const css = fs.readFileSync('src/app/style.css', 'utf8');
const html = fs.readFileSync('src/app/template.html', 'utf8')
  .replace('/*CSS*/', () => css)
  .replace('/*JS*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/motor-zanella-50.html', html);
console.log('OK', (html.length / 1e6).toFixed(2), 'MB');
