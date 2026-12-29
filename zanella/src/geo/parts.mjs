// Geometría de cada pieza del motor Zanella 50 V (base Minarelli V1).
// Cotas reales: diámetro 38,8 · carrera 42 · perno Ø12 · altura de compresión 22 · primario 15/53.
// El resto son medidas aproximadas con fines didácticos.
import {
  Manifold, SEG, U, D, I, box, cylX, cylY, cylZ, coneZ, ringX, ringZ, sphere, circlePts, extrudeZ,
  hullZ, rrectX, rrectY, hexX, hexZ, gearPts, sweep, helix,
} from './lib.mjs';
import { K } from '../shared/constants.js';

export const parts = [];
// inst: { m: sólido, e: vector de despiece, pos: posición base }
function part(id, mat, kin, insts) {
  parts.push({ id, mat, kin, inst: insts.map((i) => ({ pos: [0, 0, 0], e: [0, 0, 0], ...i })) });
}
const one = (id, mat, kin, m, e, pos) => part(id, mat, kin, [{ m, e, ...(pos ? { pos } : {}) }]);

const { R, L, BORE, PORT, OUT } = K;
const [ox, oy] = [OUT.x, OUT.y];
const studs = [[21.5, 21.5], [21.5, -21.5], [-21.5, 21.5], [-21.5, -21.5]]; // [y,z]

/* ───────────── CILINDRO, TAPA, BUJÍA ───────────── */
{
  const HG = 123; // plano superior del cilindro
  const studHoles = (x0, x1, r = 3.2) => studs.map(([y, z]) => cylX(r, x0, x1, y, z, 20));
  const fins = [66.5, 75.5, 84.5, 93.5, 102.5, 111.5].map((x, i) => rrectX(38 - (i < 1 ? 2 : 0), 38, 13, x, x + 2.6));
  const inBoss = rrectY(9, 15, 4, 12, 39, 69, 0);
  const exBoss = rrectY(9.5, 14, 4, -40, -12, 85.5, 0);
  const transferBulge = [1, -1].map((s) => box(55, 89, -9, 9, s > 0 ? 18 : -26.5, s > 0 ? 26.5 : -18));
  let cyl = U(cylX(25, 46.5, HG), rrectX(31, 31, 7, 55, 60.5), rrectX(31, 31, 7, HG - 4.5, HG), ...fins, inBoss, exBoss, ...transferBulge);
  const exPort = rrectY((PORT.exTop - PORT.bdcCrown) / 2, 9.5, 3, -45, 0, (PORT.exTop + PORT.bdcCrown) / 2, 0);
  const inPort = rrectY((PORT.inTop - PORT.inBot) / 2, 8, 3.5, 0, 45, (PORT.inTop + PORT.inBot) / 2, 0);
  const transfers = [1, -1].flatMap((s) => {
    const zz = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    return [
      box(44, PORT.trTop, -6.5, 6.5, ...zz(20.6, 24.3)),
      box(PORT.bdcCrown, PORT.trTop, -6.5, 6.5, ...zz(14, 24.3)),
    ];
  });
  cyl = D(cyl, cylX(BORE, 40, 130), exPort, inPort, ...transfers, ...studHoles(40, 130),
    // chaflán inferior para guiar el pistón
    Manifold.cylinder(3, BORE + 1.4, BORE, SEG).rotate([0, 90, 0]).translate([46.4, 0, 0]),
    // roscas de fijación de admisión y escape
    ...[-11, 11].map((z) => cylY(2.2, 30, 41, 69, z, 12)), ...[-10.5, 10.5].map((z) => cylY(2.2, -42, -30, 85.5, z, 12)));
  one('cilindro', 'fundicion', null, cyl, [155, 0, 0]);

  one('junta_base', 'junta', null,
    D(rrectX(31, 31, 7, 54.2, 55), cylX(25.2, 50, 60), ...studHoles(50, 60), ...[1, -1].map((s) => box(50, 60, -7, 7, s > 0 ? 20 : -25.2, s > 0 ? 25.2 : -20))),
    [118, 0, 0]);
  one('junta_tapa', 'cobre', null,
    D(rrectX(31, 31, 7, HG, HG + 0.9), cylX(BORE + 0.6, HG - 2, HG + 3), ...studHoles(HG - 2, HG + 3)), [188, 0, 0]);

  const h0 = HG + 0.9;
  const depth = 12.6, a = BORE, S = (a * a + depth * depth) / (2 * depth);
  const chamber = I(sphere(S, h0 + depth - S, 0, 0, 72), box(h0 - 1, h0 + depth + 1, -30, 30, -30, 30));
  const headFins = [-28, -21, -14, -7, 0, 7, 14, 21, 28].map((z) => {
    const h = 36 - Math.abs(z) * 0.22, t = 2.4;
    return Manifold.hull([cylZ(7, z - t / 2, z + t / 2, h0 + 9, h - 6), cylZ(7, z - t / 2, z + t / 2, h0 + 9, -h + 6),
      cylZ(5, z - t / 2, z + t / 2, h0 + 22 - Math.abs(z) * 0.2, h - 11), cylZ(5, z - t / 2, z + t / 2, h0 + 22 - Math.abs(z) * 0.2, -h + 11)]);
  });
  let head = U(rrectX(31, 31, 7, h0, h0 + 9), cylX(23, h0 + 5, h0 + 19), cylX(13.5, h0 + 15, h0 + 24.3), ...headFins);
  head = D(head, chamber, ...studHoles(h0 - 2, h0 + 40), ...studs.map(([y, z]) => cylX(6.4, h0 + 8.5, h0 + 40, y, z, 24)),
    cylX(7.05, h0 + depth - 2, h0 + 60), cylX(10.8, h0 + 24.3, h0 + 60));
  one('tapa_cilindro', 'aluminio', null, head, [222, 0, 0]);

  part('prisioneros', 'acero_oscuro', null, studs.map(([y, z]) => ({
    m: U(cylX(2.9, 34, h0 + 19, y, z, 20), ...Array.from({ length: 7 }, (_, i) => cylX(3.15, h0 + 9 + i * 1.4, h0 + 9.7 + i * 1.4, y, z, 20))),
    e: [0, 0, z > 0 ? 105 : -105],
  })));
  part('tuercas_tapa', 'acero', null, studs.map(([y, z]) => ({
    m: D(U(hexX(6, h0 + 10, h0 + 15.5, y, z), cylX(6.2, h0 + 9, h0 + 10, y, z, 24)), cylX(3.2, h0, h0 + 30, y, z, 16)),
    e: [272, y * 0.5, z * 0.5],
  })));

  // Bujía: rosca M14, asiento, hexágono, aislador y electrodos.
  const s0 = h0 + depth - 1.2; // fondo de la rosca
  const seat = h0 + 24.3;
  const metal = D(
    U(cylX(6.95, s0, seat), ...Array.from({ length: 8 }, (_, i) => cylX(7.05, s0 + i * 1.35, s0 + i * 1.35 + 0.6)),
      cylX(10.2, seat, seat + 1.6), hexX(10.4, seat + 1.6, seat + 9), cylX(7.5, seat + 9, seat + 11)),
    cylX(4.4, s0 - 2, seat + 20));
  const ground = U(box(s0 - 3.4, s0 + 0.2, -0.9, 0.9, 4.6, 6.4), box(s0 - 3.4, s0 - 2.2, -0.9, 0.9, -0.6, 6.4));
  const electrode = cylX(1.1, s0 - 1.6, seat + 30);
  one('bujia', 'acero_claro', null, U(metal, ground), [305, 0, 0]);
  one('bujia_aislador', 'ceramica', null,
    D(U(cylX(4.4, s0 + 0.5, seat + 14), ...[0, 1, 2, 3, 4].map((i) => cylX(5.6, seat + 12 + i * 3.1, seat + 14.2 + i * 3.1)), cylX(4.6, seat + 11, seat + 27.5)), cylX(1.15, s0 - 3, seat + 40)), [305, 0, 0]);
  one('bujia_electrodo', 'cobre', null, U(electrode, cylX(2.6, seat + 27.5, seat + 33)), [305, 0, 0]);
}

/* ───────────── PISTÓN ───────────── */
{
  const rp = BORE - 0.1;
  const domeH = 3, S = (rp * rp + domeH * domeH) / (2 * domeH);
  let p = U(cylX(rp, -K.SK, K.CH), I(sphere(S, K.CH + domeH - S, 0, 0, 96), box(K.CH - 0.01, K.CH + 5, -25, 25, -25, 25)));
  p = D(p, D(cylX(16.6, -K.SK - 2, K.CH - 4.5), ...[1, -1].map((s) => cylZ(9, s > 0 ? 6.5 : -19, s > 0 ? 19 : -6.5))),
    cylZ(6, -25, 25), box(-K.SK - 2, 7, -10, 10, -6.5, 6.5),
    ...[[K.CH - 4, K.CH - 2.4], [K.CH - 8, K.CH - 6.4]].map(([a, b]) => ringX(22, 17.6, a, b)),
    ...[1, -1].map((s) => cylZ(6.7, s > 0 ? 16.4 : -17.6, s > 0 ? 17.6 : -16.4)));
  // falda rebajada a los costados del perno
  one('piston', 'aluminio_piston', 'piston', p, [72, 0, 0]);

  const ring = (x, gapAng) => D(ringX(BORE, 17.8, x, x + 1.45), box(x - 1, x + 3, 14, 24, -0.6, 0.6).rotate([gapAng, 0, 0]));
  one('aro_superior', 'acero_oscuro', 'piston', ring(K.CH - 3.95, 40), [82, 62, 0]);
  one('aro_inferior', 'acero_oscuro', 'piston', ring(K.CH - 7.95, -40), [82, 44, 0]);
  one('perno_piston', 'acero_claro', 'piston', ringZ(5.95, 3.6, -16.2, 16.2), [72, 0, 68]);
  part('seguros_perno', 'acero_oscuro', 'piston', [1, -1].map((s) => ({
    m: D(ringZ(6.65, 5.3, s > 0 ? 16.5 : -17.5, s > 0 ? 17.5 : -16.5), box(3, 9, -1.6, 1.6, -20, 20)),
    e: [72, 0, s * 98],
  })));
  const needles = (r, n, rn, z0, z1) => Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return cylZ(rn, z0, z1, r * Math.cos(a), r * Math.sin(a), 12);
  });
  const cage = (ri, ro, n, hz) => {
    const rm = (ri + ro) / 2, rn = (ro - ri) / 2;
    return U(D(ringZ(rm + 0.45, rm - 0.45, -hz, hz), ...needles(rm, n, rn * 1.02, -hz + 1, hz - 1)), ...needles(rm, n, rn * 0.98, -hz + 1.1, hz - 1.1));
  };
  one('jaula_pie', 'bronce', 'piston', cage(6, 8, 14, 5.4), [72, 0, -62]);

  /* ───── Biela y cigüeñal ───── */
  let rod = U(ringZ(13.4, 10.05, -5, 5), ringZ(11, 8.05, -5.4, 5.4, L, 0),
    extrudeZ([[11, -6.6], [L - 9, -5], [L - 9, 5], [11, 6.6]], -3.8, 3.8));
  rod = D(rod, cylZ(10.05, -8, 8), cylZ(8.05, -8, 8, L, 0),
    ...[1, -1].map((s) => Manifold.hull([cylZ(3.2, s > 0 ? 1.8 : -6, s > 0 ? 6 : -1.8, 18, 0), cylZ(2.2, s > 0 ? 1.8 : -6, s > 0 ? 6 : -1.8, L - 15, 0)])),
    box(L + 6, L + 14, -1, 1, -8, 8), box(-15, -8, -1.1, 1.1, -8, 8));
  one('biela', 'acero_forjado', 'biela', rod, [34, 0, 0]);
  one('jaula_cabeza', 'bronce', 'bigend', cage(8, 10, 16, 4.8), [36, 40, 0]);
  one('perno_biela', 'acero_claro', 'crank', D(cylZ(7.95, -17.8, 17.8, R, 0), cylZ(3.5, -20, 20, R, 0)), [0, -62, 0]);

  const web = (s) => {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    let w = U(cylZ(36, ...z(6, 17.8)), cylZ(12.5, ...z(5.1, 6)));
    w = D(w, cylZ(8, ...z(0, 20), R, 0), ...[46, -46].map((a) => cylZ(7.2, ...z(0, 20), 25 * Math.cos((a * Math.PI) / 180), 25 * Math.sin((a * Math.PI) / 180))),
      D(cylZ(40, ...z(14.5, 20)), cylZ(31, ...z(0, 25)), box(-40, 0, -40, 40, -25, 25)));
    return w;
  };
  const semiVol = D(U(web(1), cylZ(10.5, 17.8, 19), cylZ(8.45, 19, 38), coneZ(8.45, 6.4, 38, 41), coneZ(6.4, 4.6, 41, 62), cylZ(3.9, 62, 73)),
    box(5.4, 8, -1.2, 1.2, 46, 56));
  one('semiarbol_volante', 'acero_forjado', 'crank', semiVol, [0, 0, 56]);
  const semiEmb = U(web(-1), cylZ(10.5, -19, -17.8), cylZ(8.45, -38, -19), cylZ(6.9, -62.5, -38), cylZ(4.8, -74, -62.5));
  one('semiarbol_embrague', 'acero_forjado', 'crank', semiEmb, [0, 0, -56]);

  const bearing = (ri, ro, z0, z1, nb, x = 0, y = 0) => {
    const rm = (ri + ro) / 2, rb = (ro - ri) * 0.27, zm = (z0 + z1) / 2;
    const groove = Manifold.revolve([circlePts(rm, 0, rb + 0.1, 20)], 64).translate([x, y, zm]);
    const balls = Array.from({ length: nb }, (_, i) => {
      const a = (i / nb) * Math.PI * 2;
      return sphere(rb + 0.12, x + rm * Math.cos(a), y + rm * Math.sin(a), zm, 20);
    });
    return U(D(ringZ(ro, rm + rb * 0.45, z0, z1, x, y), groove), D(ringZ(rm - rb * 0.45, ri, z0, z1, x, y), groove), ...balls);
  };
  one('rulemán_volante'.replace('á', 'a'), 'acero_claro', null, bearing(8.5, 19.95, 19, 31, 8), [0, 0, 90]);
  one('ruleman_embrague', 'acero_claro', null, bearing(8.5, 19.95, -31, -19, 8), [0, 0, -90]);
  const seal = (ri, ro, z0, z1, x = 0, y = 0) => D(ringZ(ro, ri, z0, z1, x, y), ringZ((ri + ro) / 2 + 1.6, (ri + ro) / 2 - 1.6, z0 + 1.6, z1 + 1, x, y));
  one('reten_volante', 'goma', null, seal(8.55, 17.45, 32, 37.5), [0, 0, 152]);
  one('reten_embrague', 'goma', null, seal(8.55, 17.45, -37.5, -32).mirror([0, 0, 1]).translate([0, 0, -69.5]), [0, 0, -132]);
  one('ruleman_salida_vol', 'acero_claro', null, bearing(7.5, 17.45, 20, 30, 7, ox, oy), [-20, -62, 90]);
  one('ruleman_salida_emb', 'acero_claro', null, bearing(7.5, 17.45, -30, -20, 7, ox, oy), [-20, -62, -90]);
  one('reten_salida', 'goma', null, seal(7.55, 15, 30.2, 33.8, ox, oy), [-20, -62, 152]);

  /* ───── CÁRTER ───── */
  const outline = [[0, 0, 46], [ox, oy, 53], [-72, 16, 24], [47.2, 26, 7], [47.2, -26, 7]];
  const screwXY = [[-2, 42.5], [31, 37.5], [30, -38], [-27, -69.5], [-87, -49], [-86, 30]];
  const half = (s) => {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    let c = U(hullZ(outline, ...z(0.4, 31)), cylZ(23, ...z(30, 38)), cylZ(19.5, ...z(30, s > 0 ? 34 : 32), ox, oy));
    const cavity = U(
      cylZ(38.5, ...z(-1, 19)),
      cylX(21.2, 0, 47, 0, 0), cylX(25.15, 46, 60, 0, 0),
      ...(s > 0 ? [box(8, 46.5, -6.8, 6.8, 16, 24.6)] : [box(8, 46.5, -6.8, 6.8, -24.6, -16)]),
      D(cylZ(25, ...z(-1, 18), ox, oy), cylZ(43, ...z(-5, 25))),
      cylZ(20, ...z(19, 31)), cylZ(17.5, ...z(30.9, 39)), cylZ(11, ...z(17, 32)),
      cylZ(17.5, ...z(20, 30), ox, oy), cylZ(15, ...z(29.9, 40), ox, oy), cylZ(9, ...z(15, 21), ox, oy),
      ...studs.map(([y, zz]) => cylX(2.95, 33, 60, y, zz, 16)),
      ...screwXY.map(([x, y]) => cylZ(2.7, ...z(-2, 40), x, y, 16)),
      ...(s > 0 ? screwXY.map(([x, y]) => cylZ(5, 27, 40, x, y, 24)) : []),
      ...(s < 0 ? [cylZ(6.05, -32, -20, -72, 16, 24), cylZ(2.65, -32, -22, -44.5, 19.9, 20)] : []),
    );
    return D(c, cavity, box(54.2, 80, -60, 60, -60, 60));
  };
  one('carter_volante', 'aluminio_carter', null, half(1), [0, 0, 116]);
  one('carter_embrague', 'aluminio_carter', null, half(-1), [0, 0, -116]);
  const gasket2D = D(hullZ(outline, -0.4, 0.4), cylZ(39, -2, 2), cylX(25.2, 0, 60), cylZ(25, -2, 2, ox, oy),
    ...studs.map(([y, zz]) => cylX(3, 30, 60, y, zz, 12)), ...screwXY.map(([x, y]) => cylZ(2.8, -2, 2, x, y, 16)), box(54.2, 80, -60, 60, -5, 5));
  one('junta_carter', 'junta', null, gasket2D, [0, 0, 0]);
  part('tornillos_carter', 'acero', null, screwXY.map(([x, y]) => ({
    m: U(D(cylZ(4.6, 27, 32.5, x, y, 24), hexZ(2.5, 29.5, 34, x, y)), cylZ(2.5, -20, 27.1, x, y, 16)),
    e: [(x + 20) * 0.25, y * 0.35, 195],
  })));

  /* ───── TAPA DE EMBRAGUE ───── */
  const inner = [[0, 0, 43], [ox, oy, 50], [-72, 16, 21], [44, 24, 6], [44, -24, 6]];
  let cov = U(hullZ(outline, -73, -31.8), cylZ(44, -80, -72), cylZ(12, -83, -70, -72, 16));
  cov = D(cov, hullZ(inner, -70, -20), cylZ(40.5, -76, -40), cylZ(34, -76.5, -40, -44, 22), box(54.2, 80, -60, 60, -100, 10),
    cylZ(6.05, -100, -40, -72, 16, 24),
    D(cylZ(31, -82, -79.2), cylZ(27, -83, -70)), cylZ(12, -82, -79.2));
  const covScrews = screwXY.filter((_, i) => i !== 0);
  cov = U(cov, ...covScrews.map(([x, y]) => D(cylZ(5.6, -46, -31.8, x, y, 24), cylZ(2.7, -50, -30, x, y, 16))));
  cov = D(cov, ...covScrews.map(([x, y]) => U(cylZ(5, -100, -42, x, y, 24), cylZ(2.7, -50, -30, x, y, 16))));
  one('tapa_embrague', 'aluminio_carter', null, cov, [0, 0, -345]);
  one('junta_tapa_embrague', 'junta', null,
    D(hullZ(outline, -31.8, -31.05), hullZ(inner, -40, -20), box(54.2, 80, -60, 60, -100, 10), ...covScrews.map(([x, y]) => cylZ(2.8, -40, -20, x, y, 16))),
    [0, 0, -262]);
  part('tornillos_tapa', 'acero', null, covScrews.map(([x, y]) => ({
    m: U(D(cylZ(4.6, -47.5, -42, x, y, 24), hexZ(2.5, -49, -44.5, x, y)), cylZ(2.5, -42.1, -18, x, y, 16)),
    e: [(x + 20) * 0.25, y * 0.35, -405],
  })));

  /* ───── VOLANTE MAGNÉTICO, ENCENDIDO ───── */
  const pol = (r, a) => [r * Math.cos((a * Math.PI) / 180), r * Math.sin((a * Math.PI) / 180)];
  let plate = D(cylZ(35.5, 41.8, 44.6), cylZ(13, 40, 50),
    ...[20, 140, 260].map((a) => Manifold.hull([cylZ(4.5, 40, 50, ...pol(24, a - 14)), cylZ(4.5, 40, 50, ...pol(24, a + 14))])));
  one('plato_inducido', 'aluminio', null, plate, [0, 0, 190]);
  const coil = (ang, wound) => {
    const core = U(box(16, 34, -3.5, 3.5, 44.6, 55), box(31.5, 35.5, -10, 10, 45.5, 54));
    const w = D(rrectX(wound, wound * 0.85, 3, 18.5, 30.5, 0, 0).translate([0, 0, 50]), box(10, 40, -3.6, 3.6, 44.5, 55.2));
    return { core: core.rotate([0, 0, ang]), w: D(w, box(-50, 50, -50, 50, 30, 44.6)).rotate([0, 0, ang]) };
  };
  const c1 = coil(80, 9), c2 = coil(200, 8.2);
  one('bobina_baja', 'cobre', null, c1.w, [0, 0, 220]);
  one('bobina_luces', 'cobre_oscuro', null, c2.w, [0, 0, 220]);
  part('nucleos', 'acero_oscuro', null, [{ m: c1.core, e: [0, 0, 220] }, { m: c2.core, e: [0, 0, 220] }]);
  // Platino: base fija con yunque + martillo pivotante (se anima)
  const platinoBase = U(box(13, 25, -26, -18, 44.6, 47.5), box(12.2, 14, -20, -14, 46, 53), cylZ(2.2, 44.6, 55, 22, -22, 16));
  one('platino', 'bronce', null, platinoBase.rotate([0, 0, -8]), [0, -34, 226]);
  const hammer = U(Manifold.hull([cylZ(3.4, 49, 53, 0, 0, 20), cylZ(1.6, 49, 53, -10, 8.5, 20)]), cylZ(2, 49, 53, -10, 8.5, 16));
  one('platino_martillo', 'acero', 'platino', D(hammer, cylZ(2.3, 40, 60)), [0, -34, 242], [22 * Math.cos(-8 * Math.PI / 180) + 22 * Math.sin(-8 * Math.PI / 180), -22 * Math.sin(8 * Math.PI / 180) - 22 * Math.cos(8 * Math.PI / 180), 0]);
  one('condensador', 'acero_claro', null, U(cylZ(5.2, 44.6, 57, ...pol(25, -42)), cylZ(1.4, 57, 60, ...pol(25, -42))), [22, -30, 224]);

  // Volante: campana con imanes y leva
  const fly = D(U(ringZ(44, 39.8, 43, 62), cylZ(44, 59, 64), cylZ(9.2, 46, 59.5),
    I(cylZ(10.8, 48, 55), box(-12, 12, -12, 0.5, 40, 70)), cylZ(10, 48, 55)),
    coneZ(6.4 + 0.05, 4.6 + 0.05, 41, 62), cylZ(8.6, 60, 70),
    ...[0, 90, 180, 270].map((a) => cylZ(5, 58, 66, ...pol(27, a + 45))));
  one('volante', 'acero_oscuro', 'crank', fly, [0, 0, 262]);
  part('imanes', 'iman', 'crank', [0, 90, 180, 270].map((a) => ({
    m: D(I(ringZ(39.8, 36.6, 45, 58), extrudeZ([[0, 0], pol(60, -32), pol(60, 0), pol(60, 32)], 40, 60)).rotate([0, 0, a]), cylZ(1, 0, 1)),
    e: [0, 0, 262],
  })));
  one('tuerca_volante', 'acero', 'crank', D(U(hexZ(8, 65, 70), cylZ(8.2, 64, 65)), cylZ(3.95, 60, 80)), [0, 0, 345]);

  // Turbina
  const blades = Array.from({ length: 13 }, (_, i) => {
    const pts = [];
    for (let k = 0; k <= 6; k++) { const t = k / 6; pts.push(pol(27 + 25 * t, t * t * 24 - t * 4)); }
    const thick = pts.map(([x, y]) => { const a = Math.atan2(y, x) + 0.045 * (30 / Math.hypot(x, y)) * 1.2, r = Math.hypot(x, y); return [r * Math.cos(a), r * Math.sin(a)]; });
    return extrudeZ([...pts, ...thick.reverse()], 65.5, 77).rotate([0, 0, (i * 360) / 13]);
  });
  const fan = D(U(ringZ(31, 8.6, 64, 66.5), ...blades, ringZ(52.5, 50, 64, 66.5), ringZ(31, 29, 64, 69)),
    ...[0, 90, 180, 270].map((a) => cylZ(2.2, 60, 70, ...pol(22, a))), cylZ(8.6, 60, 80));
  one('turbina', 'plastico_rojo', 'crank', fan, [0, 0, 372]);
  // Tapa de turbina con conducto hacia el cilindro
  const shOut = [[0, 0, 57], [112, 30, 12], [112, -30, 12], [40, 44, 6], [40, -44, 6]];
  const shIn = [[0, 0, 54.5], [112, 28, 11], [112, -28, 11], [40, 42, 5], [40, -42, 5]];
  const taper = (dz, zmin) => Manifold.hull([box(-70, 52, -70, 70, zmin, 84 - dz), box(52, 140, -70, 70, zmin, 52 - dz)]);
  let shroud = D(I(hullZ(shOut, 39.5, 84), taper(0, 39.5)), I(hullZ(shIn, 20, 84), taper(2.5, 20)));
  const slots = [18, 27, 36].flatMap((r) => [0, 60, 120, 180, 240, 300].map((a) => sweep(
    [-20, -10, 0, 10, 20].map((d) => [...pol(r, a + d + r), 82.7]), 2.6, 0, { n: 10, steps: 5 }).scale([1, 1, 1])));
  shroud = D(shroud, ...slots, ...slots.map((s) => s.translate([0, 0, -2])), cylZ(30, 40, 60, ox, oy));
  one('tapa_turbina', 'chapa_roja', null, shroud, [0, 0, 455]);

  /* ───── EMBRAGUE Y TRANSMISIÓN ───── */
  const m = 1.5;
  const pinion = extrudeZ(gearPts(15, m), -47.2, -39, 8, 11);
  let drum = U(pinion, cylZ(12.5, -48, -47), cylZ(38.2, -51, -48), ringZ(38.2, 35, -64.5, -50));
  drum = D(drum, cylZ(8.4, -70, -30), ...[0, 60, 120, 180, 240, 300].map((a) => cylZ(4.6, -55, -45, ...pol(24, a))));
  one('tambor_embrague', 'acero_oscuro', 'drum', drum, [0, 0, -162]);
  one('buje_tambor', 'bronce', 'drum', ringZ(8.4, 6.95, -50.6, -39), [0, 0, -122]);
  one('arandela_roce', 'bronce', 'crank', ringZ(12, 7, -38.9, -37.7), [0, 0, -106]);
  let hub = U(cylZ(11, -63, -51.2), Manifold.hull([cylZ(7, -54, -51.2, 0, 26), cylZ(7, -54, -51.2, 0, -26), cylZ(10, -54, -51.2)]),
    cylZ(3, -62, -52, 2, 27), cylZ(3, -62, -52, -2, -27));
  hub = D(hub, cylZ(7, -63.5, -40));
  one('soporte_zapatas', 'acero', 'crank', hub, [0, 0, -196]);
  // Zapatas: cada una gira sobre su perno (origen local en el pivote)
  const shoeShape = (a0, a1) => {
    const pts = [];
    for (let i = 0; i <= 30; i++) pts.push(pol(34.3, a0 + ((a1 - a0) * i) / 30));
    for (let i = 30; i >= 0; i--) pts.push(pol(27.2 - 3.5 * Math.sin((i / 30) * Math.PI) * 0.4, a0 + ((a1 - a0) * i) / 30));
    return extrudeZ(pts, -62, -54.2);
  };
  const shoe1 = D(U(shoeShape(-72, 93), cylZ(5.4, -62, -54.2, 2, 27)), cylZ(3.1, -70, -40, 2, 27), cylZ(1.3, -64, -52, ...pol(28.5, -62))).translate([-2, -27, 0]);
  const shoe2 = shoe1.rotate([0, 0, 180]);
  one('zapata_a', 'ferodo', 'shoeA', shoe1, [0, 30, -222], [2, 27, 0]);
  one('zapata_b', 'ferodo', 'shoeB', shoe2, [0, -30, -222], [-2, -27, 0]);
  const spring = (a, b) => {
    const pts = [];
    const n = 120, d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d), u = [d[0] / len, d[1] / len];
    for (let i = 0; i <= n; i++) {
      const t = i / n, w = t * 11 * Math.PI * 2, rr = t < 0.08 || t > 0.92 ? 0 : 2.1;
      pts.push([a[0] + d[0] * t - u[1] * Math.cos(w) * rr, a[1] + d[1] * t + u[0] * Math.cos(w) * rr, -64 + Math.sin(w) * rr]);
    }
    return sweep(pts, 0.55, 0, { n: 6, smooth: false });
  };
  part('resortes_zapatas', 'acero_claro', 'crank', [
    { m: spring(pol(28.5, -62), pol(29.5, -100)), e: [28, -20, -244] },
    { m: spring(pol(28.5, 118), pol(29.5, 80)), e: [-28, 20, -244] },
  ]);
  one('tuerca_embrague', 'acero', 'crank', D(U(hexZ(8.6, -67.8, -63.8), cylZ(9, -63.8, -63.1)), cylZ(4.85, -80, -50)), [0, 0, -266]);
  one('engranaje_acople', 'acero', 'crank', D(extrudeZ(gearPts(39, 1.5), -73.2, -68), cylZ(4.85, -90, -50)), [0, 0, -290]);

  // Engranaje primario 53 dientes
  const c = Math.hypot(ox, oy);
  let big = extrudeZ(gearPts(53, m), -47.2, -39, 8, (-11 * 15) / 53);
  big = D(big, D(cylZ(34, -55, -45), cylZ(14, -60, -30)), D(cylZ(34, -41, -30), cylZ(14, -60, -30)),
    ...[0, 60, 120, 180, 240, 300].map((a) => cylZ(7, -60, -30, ...pol(24, a))), cylZ(7.5, -60, -30));
  one('engranaje_primario', 'acero', 'output', big, [-20, -62, -150], [ox, oy, 0]);
  const shaft = U(cylZ(7.45, -47.2, 31), cylZ(10, -38.8, -31.5), cylZ(5.9, -53, -47.2), cylZ(6.4, 31, 38), cylZ(5, 38, 42.5));
  one('arbol_primario', 'acero_forjado', 'output', shaft, [-20, -62, 0], [ox, oy, 0]);
  one('tuerca_primario', 'acero', 'output', D(hexZ(8.6, -52, -47.3), cylZ(5.95, -60, -40)), [-20, -62, -205], [ox, oy, 0]);
  const spr = [];
  const Z = 11, pr = 12.7 / (2 * Math.sin(Math.PI / Z));
  for (let i = 0; i < Z; i++) {
    const b = (i * 360) / Z, st = 360 / Z;
    for (const [r, f] of [[pr - 3.4, 0], [pr - 1.8, 0.16], [pr + 2.4, 0.36], [pr + 2.4, 0.64], [pr - 1.8, 0.84]]) spr.push(pol(r, b + f * st));
  }
  one('pinon_salida', 'acero', 'output', D(U(extrudeZ(spr, 34.2, 37.6), cylZ(11, 34, 38)), cylZ(6.45, 20, 50),
    ...[0, 1, 2, 3].map((i) => cylZ(2.6, 20, 50, ...pol(12, i * 90)))), [-20, -62, 178], [ox, oy, 0]);
  one('tuerca_pinon', 'acero', 'output', D(hexZ(8.4, 38, 42), cylZ(5.05, 30, 50)), [-20, -62, 215], [ox, oy, 0]);

  /* ───── PUESTA EN MARCHA ───── */
  const sector = I(extrudeZ(gearPts(25, 1.5), -58, -52), extrudeZ([[0, 0], [40, -40], [45, 0], [40, 40], [0, 45]], -60, -50));
  const kick = U(cylZ(5.9, -92, -26), sector.rotate([0, 0, -12]), cylZ(9, -58, -52), cylZ(8, -52, -49));
  one('eje_arranque', 'acero_forjado', null, kick.translate([0, 0, 0]), [-70, 34, -250], [-72, 16, 0]);
  one('resorte_arranque', 'acero_claro', null, helix(0, 0, -50, -34, 8.5, 6, 1.1), [-70, 34, -205], [-72, 16, 0]);
  const idler = D(U(extrudeZ(gearPts(12, 1.5), -58, -52).rotate([0, 0, 4.89]), extrudeZ(gearPts(26, 1.5), -73.2, -68).rotate([0, 0, 9.00]), cylZ(6, -68.1, -57.9)), cylZ(2.7, -90, -40));
  one('engranaje_intermedio', 'acero', null, U(idler), [-26, 44, -290], [-44.5, 19.9, 0]);
  one('eje_intermedio', 'acero_claro', null, cylZ(2.6, -73.5, -24), [-26, 44, -215], [-44.5, 19.9, 0]);
  const lever = U(D(cylZ(10, -92, -84), cylZ(5.95, -100, -80)),
    sweep([[-8, 2, -88], [-25, 8, -90], [-48, 30, -91]], 4.2, 0, { n: 16 }),
    cylZ(5.5, -116, -86, -48, 30), ...[0, 1, 2, 3].map((i) => cylZ(6.4, -114 + i * 6, -111 + i * 6, -48, 30)));
  one('palanca_arranque', 'acero_claro', null, D(lever, cylZ(5.95, -100, -80)), [-70, 34, -440], [-72, 16, 0]);

  /* ───── ADMISIÓN ───── */
  const py = 39;
  one('junta_admision', 'junta', null, D(rrectY(9, 15, 4, py, py + 0.9, 69, 0), cylY(7, 30, 50, 69, 0), ...[-11, 11].map((z) => cylY(2.4, 30, 50, 69, z, 12))), [0, 48, 0]);
  const elbow = [[69, 40, 0], [69, 52, 0], [67.5, 61, 0], [62, 67, 0], [55, 68, 0], [50.5, 68, 0], [45, 68, 0]];
  let man = U(rrectY(9, 15, 4, py + 0.9, py + 5, 69, 0), sweep(elbow, 10, 0), ringX(10, 0.1, 45, 49.5, 68, 0));
  man = D(man, sweep([[69, 30, 0], ...elbow.slice(1), [38, 68, 0]], 6.6, 0), ...[-11, 11].map((z) => cylY(2.4, 30, 60, 69, z, 12)));
  one('multiple_admision', 'aluminio', null, man, [0, 82, 0]);
  part('tuercas_admision', 'acero', null, [-11, 11].map((z) => ({
    m: D(cylY(4.2, py + 5, py + 9, 69, z, 6), cylY(1.9, py, py + 12, 69, z, 12)), e: [34, 100, z * 1.6],
  })));

  // Carburador Dell'Orto SHA 14-12
  let body = U(cylX(10.5, 27, 50.5, 68, 0), box(33, 49, 60, 78, -9, 9), cylY(10, 68, 86, 41, 0), cylY(9.5, 58, 61, 41, 0), box(36, 46, 58, 66, -8, 8));
  body = D(body, cylX(6, 20, 60, 68, 0), cylY(7.6, 61, 90, 41, 0), cylY(2.3, 50, 68, 41, 0));
  one('carburador', 'zamak', null, body.translate([-5.5, 0, 0]), [-60, 128, 0]);
  const slide = D(cylY(7.4, 62, 80, 41, 0), cylY(5.5, 68, 85, 41, 0), box(30, 41.5, 55, 65.5, -10, 10), cylY(1.2, 55, 70, 41, 0));
  one('corredera', 'bronce', 'slide', slide.translate([-5.5, 0, 0]), [-60, 188, 0]);
  one('tapa_carburador', 'acero_claro', null, U(D(cylY(10.6, 86, 90, 35.5, 0), cylY(1.3, 80, 100, 35.5, 0)), D(cylY(3.5, 89, 94, 35.5, 0), cylY(1.3, 80, 100, 35.5, 0))), [-60, 228, 0]);
  one('resorte_corredera', 'acero_claro', 'slide', helix(0, 0, 0, 16, 4.6, 6, 0.55).rotate([-90, 0, 0]).translate([35.5, 69, 0]), [-60, 206, 0]);
  one('cuba', 'zamak', null, D(cylY(12.5, 43, 58, 35.5, 0), cylY(11, 45, 60, 35.5, 0)), [-60, 72, 0]);
  one('flotante', 'plastico_amarillo', null, D(cylY(9.8, 46.5, 55, 35.5, 0), cylY(4.2, 40, 60, 35.5, 0)), [-60, 94, 0]);
  one('chicler', 'bronce', null, D(U(cylY(2.3, 48, 62, 35.5, 0), cylY(3.2, 48, 51, 35.5, 0, 6)), cylY(0.55, 40, 70, 35.5, 0)), [-60, 110, 30]);
  const filt = D(U(cylX(19, -2, 25, 68, 0), cylX(11.6, 24, 30, 68, 0)), cylX(15.5, 1, 23, 68, 0), cylX(10.55, 20, 40, 68, 0),
    ...Array.from({ length: 7 }, (_, i) => box(-5, 3, 55 + i * 4, 57 + i * 4, -11, 11)));
  one('filtro_aire', 'plastico_negro', null, filt.translate([-5.5, 0, 0]), [-132, 128, 0]);

  /* ───── ENCENDIDO EXTERNO ───── */
  one('bobina_alta', 'plastico_negro', null,
    U(cylZ(12, -17, 13, -36, 77), cylZ(5, 13, 19, -36, 77), box(-52, -36, 72, 82, -12, -4), D(box(-56, -50, 68, 86, -14, -2), cylZ(2.6, -20, 0, -53, 82))),
    [-10, 190, 0]);
  const wire = [[-36, 77, 17], [-30, 84, 33], [0, 100, 30], [70, 96, 20], [140, 70, 8], [184, 34, 0], [188, 10, 0], [187, 0, 0]];
  one('cable_bujia', 'goma', null, sweep(wire, 3.1, 0, { n: 14 }), [30, 225, 0]);
  const capuchon = D(U(cylX(7.5, 163, 188), sphere(7.5, 188, 0, 0, 32)), cylX(5.8, 150, 178), cylX(3, 160, 183), cylY(3.1, -1, 20, 187, 0));
  one('capuchon_bujia', 'plastico_negro', null, capuchon, [352, 0, 0]);

  /* ───── ESCAPE ───── */
  one('junta_escape', 'cobre', null, D(rrectY(9.5, 14, 4, -40.9, -40, 85.5, 0), cylY(10, -50, -30, 85.5, 0), ...[-10.5, 10.5].map((z) => cylY(2.4, -50, -30, 85.5, z, 12))), [0, -48, 0]);
  const pipe = [[85.5, -44, 0], [85.5, -55, 0], [80, -72, 0], [66, -86, 0], [44, -94, 0], [10, -97, 0], [-28, -97, 0], [-52, -97, 0]];
  let hdr = U(rrectY(9.5, 14, 4, -45, -40.9, 85.5, 0), sweep(pipe, 11.2, 9.6), ringX(14, 11, -44, -36, -97, 0));
  hdr = D(hdr, cylY(9.6, -52, -30, 85.5, 0), ...[-10.5, 10.5].map((z) => cylY(2.4, -60, -30, 85.5, z, 12)));
  one('cano_escape', 'cromo', null, hdr, [20, -108, 0]);
  part('tuercas_escape', 'acero', null, [-10.5, 10.5].map((z) => ({
    m: D(cylY(4.2, -49, -45, 85.5, z, 6), cylY(1.9, -60, -30, 85.5, z, 12)), e: [52, -132, z * 2],
  })));
  const bodyM = D(U(cylX(24, -176, -76, -97, 0), Manifold.cylinder(24, 11.4, 24, SEG).rotate([0, 90, 0]).translate([-100 + 0, -97, 0]).translate([0, 0, 0]),
    Manifold.cylinder(16, 14, 24, SEG).rotate([0, -90, 0]).translate([-175.9, -97, 0])), I(cylX(22.6, -175, -77, -97, 0), box(-180, -70, -130, -60, -30, 30)));
  const muff = U(
    D(cylX(24, -176, -76, -97, 0), cylX(22.6, -175, -77, -97, 0)),
    D(Manifold.cylinder(24, 24, 11.4, SEG).rotate([0, 90, 0]).translate([-77, -97, 0]), cylX(9.6, -90, -40, -97, 0)),
    D(cylX(24, -180, -175, -97, 0), cylX(5, -200, -150, -97, 0)),
    D(cylX(5, -192, -179, -97, 0), cylX(3.8, -200, -150, -97, 0)),
    D(cylX(9.6, -130, -46, -97, 0), cylX(8.4, -140, -40, -97, 0), ...[0, 1, 2, 3].map((i) => cylY(2.4, -120, -75, -122 + i * 9, 0, 10))),
    ...[-104, -140].map((x) => D(cylX(22.8, x, x + 1.4, -97, 0), cylX(9.3, x - 5, x + 5, -97, 0), ...[0, 90, 180, 270].map((a) => cylX(3.6, x - 5, x + 5, -97 + 15.5 * Math.sin(a * Math.PI / 180), 15.5 * Math.cos(a * Math.PI / 180), 16)))),
  );
  one('silenciador', 'cromo', null, muff, [-92, -108, 0]);
}
