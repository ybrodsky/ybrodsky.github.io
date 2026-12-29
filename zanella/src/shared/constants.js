// Constantes compartidas entre el modelado y la animación (mm).
const R = 21;      // radio de manivela (carrera 42 mm)
const L = 80;      // largo de biela entre centros (aprox.)
const CH = 22;     // del centro del perno al borde de la cabeza del pistón
const SK = 15.5;   // del centro del perno al borde de la falda
export const pinX = (th) => R * Math.cos(th) + Math.sqrt(L * L - (R * Math.sin(th)) ** 2);
const at = (deg) => pinX((deg * Math.PI) / 180);

// Distribución representativa (grados desde el PMS)
export const TIMING = { exOpen: 115, trOpen: 132, inOpen: 55, ignition: 18 };

export const K = {
  R, L, CH, SK, BORE: 19.4,
  OUT: { x: -45, y: -24 },
  PORT: {
    bdcCrown: at(180) + CH,
    exTop: at(TIMING.exOpen) + CH,
    trTop: at(TIMING.trOpen) + CH,
  },
};
// En admisión por falda manda el borde de la lumbrera más cercano a la tapa.
K.PORT.inTop = at(TIMING.inOpen) - SK;
K.PORT.inBot = K.PORT.inTop - 11.5;   // borde inferior de la lumbrera de admisión
