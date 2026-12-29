# Zanella 50 V — motor 2T en 3D
- `npm install` y `node build.mjs` generan `dist/motor-zanella-50.html` (un solo archivo, sin internet).
- `src/geo/parts.mjs`: forma y posición de cada pieza (manifold-3d).
- `src/app/data.js`: fichas y secuencia de desarme.
- `src/app/kinematics.js`, `flow.js`, `section.js`, `main.js`: animación, gases, cortes e interfaz.
- `src/shared/constants.js`: cotas y distribución.
- `node src/geo/clash.mjs`: revisa piezas que se atraviesan.
