// Cinemática: biela-manivela, embrague centrífugo, reducción primaria, platino y corredera.
import { K, pinX, TIMING } from '../shared/constants.js';

const { R, CH, SK, PORT } = K;
const RAD = Math.PI / 180;

// Fase inicial del engranaje de 53 dientes para que engrane con el piñón de 15.
const M = 1.5, rp = (M * 15) / 2, rg = (M * 53) / 2;
const phi = Math.atan2(K.OUT.y, K.OUT.x);
const gear0 = phi + Math.PI - (rp * (5.5 * RAD - phi) - (Math.PI * M) / 2) / rg + 5.5 * RAD * (15 / 53);

export const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const engagement = (rpm) => smooth(2000, 2900, rpm);
export const mod360 = (d) => ((d % 360) + 360) % 360;

export function applyPose(nodes, st) {
  const th = st.angle * RAD;
  const px = pinX(th);
  const bx = R * Math.cos(th), by = R * Math.sin(th);
  const rodAng = Math.atan2(-by, px - bx);
  const e = engagement(st.rpm);
  const outAng = gear0 - (st.drum * 15) / 53;
  const d = mod360(st.angle);
  const pointsOpen = smooth(336, 342, d) * (1 - smooth(375 - 360 + 360, 395, d)) + (d < 35 ? 1 - smooth(15, 35, d) : 0);
  const lift = smooth(800, 6000, st.rpm) * 8;
  for (const n of nodes) {
    const m = n.mover;
    switch (n.kin) {
      case 'piston': m.position.set(px, 0, 0); break;
      case 'biela': case 'bigend': m.position.set(bx, by, 0); m.rotation.z = rodAng; break;
      case 'crank': m.rotation.z = th; break;
      case 'drum': m.rotation.z = st.drum; break;
      case 'output': m.position.copy(n.base); m.rotation.z = outAng; break;
      case 'shoeA': case 'shoeB': {
        const c = Math.cos(th), s = Math.sin(th);
        m.position.set(n.base.x * c - n.base.y * s, n.base.x * s + n.base.y * c, 0);
        m.rotation.z = th + e * 1.3 * RAD;
        break;
      }
      case 'platino': m.rotation.z = -pointsOpen * 3.5 * RAD; break;
      case 'slide': m.position.set(0, lift, 0); break;
      default: break;
    }
  }
}

// Estado del ciclo, arriba y debajo del pistón.
export function cycle(angle) {
  const d = mod360(angle);
  const px = pinX(d * RAD);
  const crown = px + CH, skirt = px - SK;
  const exOpen = crown < PORT.exTop - 0.02;
  const trOpen = crown < PORT.trTop - 0.02;
  const inOpen = skirt > PORT.inTop - 11.5 && (d <= TIMING.inOpen || d >= 360 - TIMING.inOpen);
  const ign = 360 - TIMING.ignition;
  let top, bottom;
  if (d >= ign || d < 8) top = 'Encendido';
  else if (d < TIMING.exOpen) top = 'Expansión (trabajo)';
  else if (d < TIMING.trOpen) top = 'Escape libre';
  else if (d <= 360 - TIMING.trOpen) top = 'Barrido: entra mezcla, sale gas quemado';
  else if (d < 360 - TIMING.exOpen) top = 'Escape (se cierra)';
  else top = 'Compresión';
  if (inOpen) bottom = 'Admisión al cárter';
  else if (d > TIMING.inOpen && d < TIMING.trOpen) bottom = 'Precompresión en el cárter';
  else if (d >= TIMING.trOpen && d <= 360 - TIMING.trOpen) bottom = 'Transferencia al cilindro';
  else bottom = 'Depresión en el cárter';
  return { d, px, crown, skirt, exOpen, trOpen, inOpen, top, bottom };
}
