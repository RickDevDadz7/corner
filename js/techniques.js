// ============================================================
// RONIN — biblioteca de técnicas animadas (esqueleto com IK, traço próprio)
// Guarda ortodoxa: L = lado da frente (esquerdo), R = lado de trás (direito).
// ============================================================
import { solve, mix, draw, dual, EASE, placePartner } from './rig.js';

const D = Math.PI / 180;
// Guarda base
const G = { p: [0, 0.86, 0], py: -40, cy: -45, lean: 12, hL: [0.26, 0.17, 0.04], hR: [0.14, 0.21, -0.12], fL: [0.38, 0, -0.12], fR: [-0.3, 0, 0.12] };
const P = (o, from = G) => ({ ...from, ...o });
// quadro: pose, duração (ms), passo, opções { e: curva, fx: articulação com rastro, hit: estouro, hi: destaques }
const F = (p, d, step, o = {}) => ({ p, d, step, e: o.e || 'inout', fx: o.fx || null, pfx: o.pfx || null, hit: !!o.hit, hi: o.hi || [], q: o.q || null });

// ---------- Boxe: socos ----------
const JAB = P({ p: [0.05, 0.86, 0], cy: -60, lean: 15, hL: [0.85, 0.19, -0.03] });
const CROSS_LOAD = P({ p: [-0.02, 0.85, 0], cy: -52 });
const CROSS = P({ p: [0.08, 0.86, 0], py: -2, cy: 12, lean: 16, hR: [0.88, 0.18, 0], hL: [0.18, 0.22, 0.08], fR: [-0.27, 0.04, 0.1], tR: [0.75, -0.35, 0.55] });
const HOOK_LOAD = P({ cy: -62, py: -50, lean: 14, p: [0.02, 0.84, -0.02], hL: [0.22, 0.16, 0.12], fL: [0.38, 0, -0.12], tL: [0.5, 0, -0.86] });
const HOOK_MID = P({ cy: -30, py: -30, lean: 13, p: [0.04, 0.84, 0], hL: [0.3, 0.22, 0.5], eL: [-0.3, 0.3, 1], tL: [0.7, 0, -0.3] });
const HOOK = P({ cy: 10, py: -4, lean: 13, p: [0.07, 0.84, 0], hL: [0.48, 0.21, -0.02], eL: [-0.1, 0.4, 1], hR: [0.16, 0.22, -0.06], tL: [0.8, 0, 0.6] });
const UP5_DIP = P({ p: [0.03, 0.72, 0], lean: 22, cy: -60, py: -50, hL: [0.18, -0.28, 0.1], eL: [-0.6, -1, 0.3] });
const UP5 = P({ p: [0.07, 0.9, 0], cy: -20, py: -22, lean: 6, hL: [0.44, 0.2, 0.0], eL: [0.1, -1, 0.15], hR: [0.16, 0.24, -0.1] });
const BODYJAB = P({ p: [0.1, 0.72, 0], lean: 22, cy: -62, hL: [0.85, 0.05, -0.02], hR: [0.18, 0.24, -0.08] });
const OVER_MID = P({ p: [0.03, 0.82, 0], cy: -10, lean: 18, hR: [0.3, 0.45, -0.25], eR: [-0.2, 1, -0.6] });
const OVER = P({ p: [0.1, 0.78, 0], cy: 20, py: 0, lean: 30, hR: [0.78, 0.05, 0.03], eR: [0, 1, -0.4], fR: [-0.27, 0.05, 0.1], tR: [0.8, -0.35, 0.5] });

// ---------- Boxe: defesa ----------
const BLOCK = P({ lean: 18, p: [0, 0.83, 0], hL: [0.2, 0.33, 0.08], hR: [0.17, 0.34, -0.08], eL: [0.3, -1, 0.1], eR: [0.3, -1, -0.1] });
const PARRY = P({ hR: [0.34, 0.2, 0.12], eR: [0, -1, -0.3], cy: -40 });
const SLIP_OUT = P({ p: [0.05, 0.8, 0.1], cy: -25, lean: 22 });
const SLIP_IN = P({ p: [0.05, 0.8, -0.1], cy: -62, lean: 22 });
const BOB1 = P({ p: [0.03, 0.72, 0.1], lean: 28, cy: -35 });
const BOB2 = P({ p: [0.06, 0.66, 0], lean: 30, cy: -45 });
const BOB3 = P({ p: [0.04, 0.78, -0.1], lean: 22, cy: -58 });
const PULL = P({ p: [-0.1, 0.84, 0.02], lean: -6, cy: -40, fL: [0.38, 0, -0.12] });
function pivot(deg) {
  const a = deg * D, lead = G.fL, r = [G.fR[0] - lead[0], G.fR[2] - lead[2]];
  const rr = [r[0] * Math.cos(a) + r[1] * Math.sin(a), -r[0] * Math.sin(a) + r[1] * Math.cos(a)];
  const pr = [G.p[0] - lead[0], G.p[2] - lead[2]], pp = [pr[0] * Math.cos(a) + pr[1] * Math.sin(a), -pr[0] * Math.sin(a) + pr[1] * Math.cos(a)];
  return P({ fR: [lead[0] + rr[0], 0, lead[2] + rr[1]], p: [lead[0] + pp[0], 0.86, lead[2] + pp[1]], py: G.py + deg, cy: G.cy + deg, ay: deg, tL: [Math.cos((deg - 20) * D), 0, -Math.sin((deg - 20) * D)] });
}

// ---------- Muay thai ----------
const KICK_STEP = P({ p: [0.12, 0.86, -0.08], py: -15, fL: [0.48, 0, -0.3], tL: [0.45, 0, -0.9] });
const KICK_CH = P({ p: [0.14, 0.9, -0.12], py: 35, cy: 15, lean: -8, fL: [0.48, 0, -0.3], tL: [0.3, 0, -1], fR: [0.12, 0.55, 0.12], kR: [0.5, 0.9, -0.4], tR: [0.6, -0.6, -0.5], hR: [-0.05, -0.3, -0.22], eR: [-1, 0, -0.3], hL: [0.18, 0.26, 0.14] });
const KICK = P({ p: [0.15, 0.92, -0.15], py: 72, cy: 40, lean: -28, fL: [0.48, 0, -0.3], tL: [-0.45, 0, -1], fR: [1.12, 1.18, -0.38], kR: [0, 1, 0], tR: [0.6, 0.1, -0.8], hR: [-0.25, -0.38, -0.25], eR: [-1, 0, -0.2], hL: [0.18, 0.28, 0.16] });
const LOWKICK = P({ p: [0.14, 0.86, -0.12], py: 62, cy: 32, lean: -14, fL: [0.48, 0, -0.3], tL: [0.15, 0, -1], fR: [1.0, 0.34, -0.36], kR: [0.2, 1, -0.2], tR: [0.6, -0.3, -0.75], hR: [-0.2, -0.35, -0.25], eR: [-1, 0, -0.2], hL: [0.18, 0.28, 0.14] });
const SWITCH = P({ p: [-0.02, 0.88, 0.04], fL: [0.05, 0, -0.14], fR: [0.08, 0, 0.16], cy: -40 });
const SW_CH = P({ p: [0.02, 0.9, 0.12], py: -110, cy: -95, lean: -8, fR: [0.08, 0, 0.16], tR: [0.3, 0, 1], fL: [0.12, 0.55, -0.12], kL: [0.5, 0.9, 0.4], tL: [0.6, -0.6, 0.5], hL: [-0.05, -0.3, 0.22], eL: [-1, 0, 0.3], hR: [0.18, 0.26, -0.14] });
const SW_KICK = P({ p: [0.04, 0.92, 0.15], py: -140, cy: -120, lean: -26, fR: [0.08, 0, 0.16], tR: [0.1, 0, 1], fL: [1.06, 1.12, 0.42], kL: [0, 1, 0], tL: [0.6, 0.1, 0.8], hL: [-0.25, -0.38, 0.25], eL: [-1, 0, 0.2], hR: [0.18, 0.28, -0.16] });
const TEEP_CH = P({ p: [-0.02, 0.9, 0], lean: 2, fL: [0.26, 0.55, -0.1], kL: [1, 1, 0], tL: [1, 0.2, 0] });
const TEEP = P({ p: [-0.06, 0.92, 0], py: -25, lean: -20, cy: -40, fL: [0.86, 0.78, -0.08], kL: [0, 1, 0], tL: [0.25, 1, 0], hL: [0.2, 0.24, 0.08] });
const CLINCH = P({ p: [0.06, 0.88, 0], lean: 4, hL: [0.46, 0.14, 0.06], hR: [0.46, 0.14, -0.06], eL: [0, -0.4, 1], eR: [0, -0.4, -1] });
const KNEE = P({ p: [0.14, 0.92, 0.02], py: 8, cy: -10, lean: -14, hL: [0.44, -0.02, 0.06], hR: [0.44, -0.02, -0.06], eL: [0, -0.4, 1], eR: [0, -0.4, -1], fR: [0.12, 0.42, 0.04], kR: [1, 0.7, 0], tR: [0.2, -1, 0] });
const KNEE_D_MID = P({ p: [0.1, 0.9, 0.02], py: 10, cy: -5, lean: -8, hL: [0.44, -0.02, 0.08], hR: [0.44, -0.02, -0.04], eL: [0, -0.4, 1], eR: [0, -0.4, -1], fR: [-0.05, 0.42, 0.42], kR: [0.2, 0.5, 1], tR: [0.2, -1, 0] });
const KNEE_D = P({ p: [0.12, 0.92, 0.04], py: 35, cy: 10, lean: -12, hL: [0.44, -0.02, 0.1], hR: [0.44, -0.02, -0.02], eL: [0, -0.4, 1], eR: [0, -0.4, -1], fR: [0.15, 0.4, 0.2], kR: [0.8, 0.6, -0.6], tR: [0.2, -1, 0] });
const ELBOW_MID = P({ p: [0.04, 0.85, 0], cy: -15, py: -18, lean: 14, hR: [0.12, 0.3, -0.12], eR: [0.1, 0.25, -1], fR: [-0.27, 0.04, 0.1], tR: [0.8, -0.3, 0.5] });
const ELBOW = P({ p: [0.07, 0.85, 0], py: 0, cy: 28, lean: 14, hR: [0.14, 0.27, 0.16], eR: [1, 0.25, -0.15], fR: [-0.27, 0.05, 0.1], tR: [0.8, -0.35, 0.5] });
const ELBOW_UP_DIP = P({ p: [0.02, 0.74, 0], lean: 20, cy: -42, hR: [0.1, 0.05, -0.14], eR: [0, -1, -0.2] });
const ELBOW_UP = P({ p: [0.12, 0.92, 0], cy: 10, lean: 14, hR: [0.02, 0.42, -0.04], eR: [1, 0.15, 0], hL: [0.18, 0.24, 0.1], fR: [-0.27, 0.05, 0.1], tR: [0.8, -0.35, 0.5] });
const CHECK = P({ p: [-0.02, 0.88, 0.02], lean: 10, fL: [0.3, 0.36, -0.22], kL: [0.6, 0.6, -0.8], tL: [0.8, 0.2, -0.3], hL: [0.2, 0.3, 0.08], hR: [0.16, 0.32, -0.08] });

// ---------- MMA / quedas ----------
const LEVEL = P({ p: [0.06, 0.62, 0], lean: 32, cy: -40, hL: [0.35, -0.02, 0.1], hR: [0.3, 0.0, -0.1], fL: [0.42, 0, -0.12] });
const SHOT = P({ p: [0.42, 0.48, 0], py: -25, cy: -20, lean: 40, fL: [0.22, 0, -0.1], kL: [1, -0.6, 0], tL: [0.2, -0.2, 0], fR: [-0.48, 0, 0.14], hL: [0.6, -0.38, 0.2], hR: [0.6, -0.38, -0.2], eL: [0, -0.5, 1], eR: [0, -0.5, -1] });
const DRIVE = P({ p: [0.7, 0.62, 0], py: -10, cy: -5, lean: 32, fL: [0.6, 0, -0.12], fR: [0.05, 0, 0.16], hL: [0.5, -0.42, 0.14], hR: [0.5, -0.42, -0.14], eL: [0, -0.5, 1], eR: [0, -0.5, -1] });
const SPRAWL = P({ p: [-0.5, 0.24, 0], py: 0, cy: 0, lean: 74, fL: [-1.1, 0, -0.2], fR: [-1.1, 0, 0.2], kL: [0, -1, 0], kR: [0, -1, 0], tL: [0, -1, 0], tR: [0, -1, 0], hL: [0.42, -0.62, 0.22], hR: [0.42, -0.62, -0.22] });
const SPRAWL_UP = P({ p: [-0.3, 0.62, 0], lean: 30, fL: [0.0, 0, -0.15], fR: [-0.65, 0, 0.15] });

// ---------- Chão (deitado de costas, pés pra frente) ----------
const LIE = { p: [0.1, 0.12, 0], py: 0, cy: 0, ay: 0, lean: -94, hL: [0.28, -0.12, 0.14], hR: [0.28, -0.12, -0.14], eL: [-1, 0, 1], eR: [-1, 0, -1], fL: [0.5, 0, -0.16], fR: [0.5, 0, 0.16], kL: [0, 1, 0], kR: [0, 1, 0], tL: [1, 0, 0], tR: [1, 0, 0] };
const BRIDGE = P({ p: [0.12, 0.42, 0], lean: -122, hL: [0.1, 0.12, 0.25], hR: [0.1, 0.12, -0.25] }, LIE);
const SHRIMP1 = P({ p: [0.1, 0.2, 0.02], lean: -100, tw: 60, ay: 0, fL: [0.42, 0, -0.18], fR: [0.55, 0, 0.12] }, LIE);
const SHRIMP2 = P({ p: [-0.22, 0.16, 0.02], lean: -96, tw: 70, ay: 0, hL: [0.15, -0.42, 0.1], hR: [0.2, -0.4, 0.02], fL: [0.35, 0, -0.16], fR: [0.32, 0.08, 0.14], kR: [1, 0.4, 0] }, LIE);
const SIT = { p: [0, 0.12, 0], py: -10, cy: -20, ay: 0, lean: -28, hL: [0.3, 0.2, 0.08], hR: [-0.3, -0.42, -0.25], eR: [-1, 0, 0], fL: [0.5, 0, -0.14], kL: [0, 1, 0], fR: [0.15, 0, 0.22], kR: [0.3, 0.2, 1], tR: [1, 0, 0] };
const STAND1 = { ...SIT, p: [-0.12, 0.42, 0.06], lean: 12, cy: -40, fR: [-0.28, 0, 0.2], kR: [0, -0.5, 1] };
const STAND2 = P({ p: [-0.3, 0.86, 0], fL: [0.1, 0, -0.12], fR: [-0.55, 0, 0.12] });

// ---------- Jiu-jitsu: guarda, passagem, raspagem, finalização ----------
// upa: prende o braço, ponte por cima do ombro e rola
const UPA_TRAP = P({ hL: [0.12, 0.05, -0.05], hR: [0.16, 0.0, -0.18], eL: [-1, 0, 1], eR: [-1, 0, -0.5], fL: [0.42, 0, -0.2], fR: [0.42, 0, 0.2] }, LIE);
const UPA_UP = P({ p: [0.12, 0.44, 0.02], lean: -122, tw: 0, hL: [0.12, 0.05, -0.05], hR: [0.16, 0.0, -0.18], fL: [0.42, 0, -0.2], fR: [0.42, 0, 0.2] }, LIE);
// base de combate (postura dentro da guarda): de joelhos, sobe o pé da frente, coluna reta
const KNEEL = { p: [0, 0.5, 0], py: 0, cy: 0, ay: 0, lean: 25, hL: [0.38, -0.3, 0.15], hR: [0.38, -0.3, -0.15], eL: [-0.4, -1, 0.5], eR: [-0.4, -1, -0.5], fL: [-0.42, 0, -0.14], fR: [-0.42, 0, 0.14], kL: [1, -1, 0], kR: [1, -1, 0], tL: [-1, -0.2, 0], tR: [-1, -0.2, 0] };
const CBASE = { ...KNEEL, p: [0, 0.54, 0], lean: 6, py: -20, cy: -15, fL: [0.36, 0, -0.2], kL: [1, 0.6, 0], tL: [1, 0, -0.2], hL: [0.3, -0.3, 0.16], hR: [0.3, -0.3, -0.16] };
const CBASE_P = { ...CBASE, p: [0.02, 0.56, 0], lean: -2, hL: [0.22, -0.4, 0.2], hR: [0.22, -0.4, -0.2], eL: [-0.2, -1, 1], eR: [-0.2, -1, -1] };
// passagem toreando: agacha e segura as calças na altura do joelho (resto em "Chão em dupla")
const TOR0 = { p: [0, 0.7, 0], py: 0, cy: 0, ay: 0, lean: 32, hL: [0.5, -0.32, 0.18], hR: [0.5, -0.32, -0.18], eL: [-0.3, -1, 0.6], eR: [-0.3, -1, -0.6], fL: [0.12, 0, -0.26], fR: [-0.2, 0, 0.26], tL: [1, 0, -0.3], tR: [1, 0, 0.3] };

// ---------- Karatê (kamae de kumite: mais de lado, mão da frente estendida, base longa) ----------
const KA = { p: [0, 0.82, 0], py: -62, cy: -64, lean: 4, hL: [0.4, 0.12, 0.02], hR: [0.16, 0.1, -0.06], eL: [-0.2, -1, 0.4], eR: [-0.2, -1, -0.5], fL: [0.5, 0, -0.1], fR: [-0.44, 0, 0.14], tL: [0.9, 0, -0.3], tR: [0.4, 0, 0.9] };
const KP = o => ({ ...KA, ...o });
const KIZ_SL = KP({ p: [0.22, 0.8, 0], fL: [0.78, 0, -0.1], fR: [-0.22, 0, 0.14] });
const KIZ = KP({ p: [0.24, 0.8, 0], cy: -68, lean: 8, fL: [0.78, 0, -0.1], fR: [-0.2, 0, 0.14], hL: [0.92, 0.2, -0.04], hR: [0.14, 0.1, -0.08] });
const GYA_L = KP({ p: [0.06, 0.78, 0], cy: -66, hR: [0.08, -0.12, -0.12] });
const GYA = KP({ p: [0.14, 0.78, 0], py: -8, cy: 8, lean: 10, fR: [-0.4, 0.03, 0.14], tR: [0.8, -0.3, 0.5], hR: [0.92, 0.06, 0.0], hL: [0.0, -0.2, 0.16], eL: [-1, -0.3, 0.3] });
const MAE_CH = KP({ p: [0.04, 0.86, 0], py: -20, cy: -30, lean: 0, fR: [0.18, 0.58, 0.06], kR: [1, 0.8, 0], tR: [0.6, -0.8, 0] });
const MAE = KP({ p: [0.02, 0.88, 0], py: -15, cy: -25, lean: -12, fR: [0.92, 0.82, 0.04], kR: [0, 1, 0], tR: [0.3, 1, 0] });
const MAW_CH = KP({ p: [0.06, 0.88, -0.06], py: 20, cy: 0, lean: -10, fL: [0.5, 0, -0.1], tL: [0.4, 0, -0.9], fR: [0.25, 0.85, -0.25], kR: [0.6, 0.8, -0.6], tR: [0.6, -0.4, -0.6], hR: [0.12, 0.12, -0.2] });
const MAW = KP({ p: [0.08, 0.9, -0.1], py: 78, cy: 45, lean: -34, fL: [0.5, 0, -0.1], tL: [-0.4, 0, -1], fR: [0.98, 1.5, -0.32], kR: [0, 1, 0], tR: [0.5, -0.2, -0.85], hR: [0.12, 0.14, -0.2], hL: [0.22, 0.24, 0.16] });
const YOK_CH = KP({ p: [-0.02, 0.86, 0.02], py: -88, cy: -85, lean: -8, fR: [-0.3, 0, 0.12], fL: [0.2, 0.58, -0.04], kL: [0.6, 0.7, -0.7], tL: [0.3, -0.9, 0] });
const YOK = KP({ p: [-0.08, 0.86, 0.04], py: -92, cy: -90, lean: -30, fR: [-0.3, 0, 0.12], fL: [0.92, 0.86, -0.08], kL: [0, 1, 0], tL: [0, -1, 0.3], hL: [0.2, 0.18, 0.1] });
const AGE0 = KP({ hL: [0.1, -0.08, 0.1], hR: [0.38, -0.02, -0.04] });
const AGE = KP({ p: [0.04, 0.8, 0], cy: -15, hL: [0.17, 0.34, -0.05], eL: [0.2, -0.2, 1], hR: [-0.18, -0.32, 0], eR: [-0.15, -1, 0.1] });
const GED0 = KP({ _wk: 'armL', hL: [0.16, 0.3, -0.18], eL: [0, -1, 0.6], hR: [0.3, -0.1, -0.04] });
const GED = KP({ _wk: 'armL', lean: 8, hL: [0.5, -0.42, -0.04], eL: [0, -0.2, 1], hR: [0.02, -0.18, -0.16], eR: [-1, -0.3, -0.3] });
const TS_F1 = KP({ p: [0.12, 0.82, 0], fL: [0.8, 0, -0.1] });
const TS_F2 = KP({ p: [0.3, 0.82, 0], fL: [0.8, 0, -0.1], fR: [-0.14, 0, 0.14] });
const TS_B1 = KP({ p: [0.18, 0.82, 0], fL: [0.8, 0, -0.1], fR: [-0.44, 0, 0.14] });
// ---------- Boxe: gancho no corpo e passos ----------
const BHOOK_LOAD = P({ p: [0.06, 0.66, 0], lean: 26, cy: -62, py: -48, hL: [0.22, 0.04, 0.12], hR: [0.12, 0.18, -0.1], fL: [0.44, 0, -0.12], tL: [0.5, 0, -0.86] });
const BHOOK_ABRE = P({ p: [0.07, 0.66, 0], lean: 26, cy: -48, py: -34, hL: [0.2, -0.1, 0.5], eL: [-0.7, 0.05, 0.7], hR: [0.12, 0.2, -0.1], fL: [0.44, 0, -0.12], tL: [0.65, 0, -0.5] });
const BHOOK = P({ p: [0.12, 0.68, 0], lean: 24, cy: 12, py: 0, hL: [0.36, -0.12, -0.12], eL: [0.25, 0, 1], hR: [0.14, 0.2, -0.08], fL: [0.44, 0, -0.12], tL: [0.8, 0, 0.6] });
const STEP_F1 = P({ p: [0.12, 0.86, 0], fL: [0.62, 0, -0.12] });
const STEP_F2 = P({ p: [0.24, 0.86, 0], fL: [0.62, 0, -0.12], fR: [-0.06, 0, 0.12] });
const STEP_L1 = P({ p: [0.24, 0.86, -0.12], fL: [0.62, 0, -0.36], fR: [-0.06, 0, 0.12] });
const STEP_L2 = P({ p: [0.24, 0.86, -0.24], fL: [0.62, 0, -0.36], fR: [-0.06, 0, -0.12] });
// ---------- Muay thai: chute alto e entrada no clinch ----------
const HKICK = P({ p: [0.15, 0.93, -0.15], py: 76, cy: 44, lean: -38, fL: [0.48, 0, -0.3], tL: [0.08, 0, -1], fR: [1.0, 1.55, -0.38], kR: [0, 1, 0], tR: [0.55, 0.1, -0.8], hR: [-0.25, -0.38, -0.25], eR: [-1, 0, -0.2], hL: [0.18, 0.3, 0.16] });
const CL_REACH = P({ p: [0.1, 0.87, 0], lean: 10, hL: [0.6, 0.3, 0.0], hR: [0.6, 0.3, -0.06], eL: [0, 0.3, 1], eR: [0, 0.3, -1] });
const CL_PULL = P({ p: [0.12, 0.88, 0], lean: 2, hL: [0.4, 0.02, 0.04], hR: [0.4, 0.02, -0.04], eL: [0, -0.3, 1], eR: [0, -0.3, -1] });
// ---------- Jiu-jitsu / quedas: single leg ----------
const SL_SHOT = P({ p: [0.38, 0.5, 0], py: -30, cy: -25, lean: 42, fL: [0.25, 0, -0.1], kL: [1, -0.5, 0], fR: [-0.5, 0, 0.14], hL: [0.62, -0.45, 0.02], hR: [0.56, -0.5, -0.12], eL: [0, -0.4, 1], eR: [0, -0.4, -1] });
const SL_KNEE = P({ p: [0.44, 0.38, 0.04], py: -30, cy: -15, lean: 30, fL: [0.42, 0, -0.14], kL: [1, 0.3, 0], fR: [0.1, 0.06, 0.16], kR: [0, -1, 0], tR: [-1, -0.2, 0], hL: [0.42, -0.25, 0.04], hR: [0.42, -0.25, -0.12] });
const SL_UP = P({ p: [0.46, 0.82, 0], py: -20, cy: -20, lean: 18, fL: [0.6, 0, -0.14], fR: [0.06, 0, 0.16], wL: [0.76, 0.76, -0.14], wR: [0.76, 0.62, -0.04], eL: [0, -0.4, -1], eR: [0, -0.4, 1], _wk: 'armL armR', _act: 'armL armR' });
const SL_KNEE_H = { ...SL_KNEE, _act: 'armL armR', wL: [0.7, 0.52, -0.14], wR: [0.72, 0.42, -0.04], eL: [0, -0.4, -1], eR: [0, -0.4, 1], _wk: 'armL armR' };
const SL_END = P({ p: [0.3, 0.84, 0], fL: [0.5, 0, -0.14], fR: [0.05, 0, 0.16] });

// ============================================================
// Técnicas em dupla (v3.32): o parceiro (short azul) ataca, é derrubado ou recebe o golpe.
// Cada entrada: opções do parceiro + pose dele em cada quadro da técnica (null = mantém a anterior).
// Poses do parceiro na mesma convenção (olhando pra +X); placePartner gira 180° e põe a _d metros.
// ============================================================
const Q = (pose, o = {}) => ({ ...pose, ...o });
const PDOWN = P({ p: [0.06, 0.8, 0], lean: 36, hL: [0.24, 0.02, 0.12], hR: [0.24, 0.02, -0.12] });
const PKNEED = P({ p: [0.02, 0.84, 0], lean: 42, hL: [0.2, -0.05, 0.14], hR: [0.2, -0.05, -0.14] });
const PHIT = P({ p: [-0.06, 0.86, 0], lean: -6, cy: -30 });
const PFLAT = P({ p: [-0.05, 0.36, 0], py: 0, cy: 0, lean: 70, fL: [-0.75, 0, -0.18], fR: [-0.75, 0, 0.18], kL: [0, -1, 0], kR: [0, -1, 0], tL: [0, -1, 0], tR: [0, -1, 0], hL: [0.42, -0.5, 0.2], hR: [0.42, -0.5, -0.2] });
const PKNEEL = P({ p: [-0.1, 0.5, 0], py: 0, cy: 0, lean: 25, fL: [-0.5, 0, -0.14], fR: [-0.5, 0, 0.14], kL: [0, -1, 0], kR: [0, -1, 0], tL: [-1, 0, 0], tR: [-1, 0, 0], hL: [0.3, -0.1, 0.14], hR: [0.3, -0.1, -0.14] });
const PGRAB = P({ p: [-0.04, 0.86, 0], lean: -10, cy: -35, hL: [0.3, 0.1, 0.18], hR: [0.3, 0.1, -0.2] });
const PFALL = P({ p: [-0.28, 0.5, 0], py: 0, cy: 0, lean: -55, fL: [0.25, 0.3, -0.14], fR: [0.15, 0.2, 0.14], kL: [0, 1, 0], kR: [0, 1, 0], hL: [-0.1, -0.3, 0.3], hR: [-0.1, -0.3, -0.3] });
const PDOWNB = P({ ...LIE, p: [-0.35, 0.12, 0], hL: [0.2, 0.1, 0.25], hR: [0.2, 0.1, -0.25] }, LIE);
const PSL0 = P({ _ord: 'pb mb pt ps ph mt ms mn mh pn pf mf', p: [-0.02, 0.88, 0], lean: -2, fR: [0.24, 0.1, 0.12], kR: [1, 0.3, 0], tR: [1, -0.6, 0], hL: [0.3, 0.16, 0.22], hR: [0.26, 0.12, -0.2] });
const PSL1 = P({ _ord: 'pb mb pt ps ph mt ms mn mh pn pf mf', p: [-0.02, 0.88, 0], lean: -4, fR: [0.32, 0.34, 0.12], kR: [1, 0.4, 0], tR: [1, -0.4, 0], hL: [0.3, 0.16, 0.22], hR: [0.26, 0.12, -0.2] });
const PSL2 = P({ ...PSL1, p: [-0.12, 0.86, 0.04], lean: -16, fL: [-0.36, 0, -0.18], hL: [0.1, 0.2, 0.4], hR: [0.1, 0.1, -0.36] });
const PBKICK = P({ p: [0.15, 0.9, -0.15], py: 70, cy: 38, lean: -22, fL: [0.48, 0, -0.3], tL: [0.1, 0, -1], fR: [1.08, 0.95, -0.36], kR: [0, 1, 0], tR: [0.6, 0, -0.8], hR: [-0.25, -0.38, -0.25], eR: [-1, 0, -0.2], hL: [0.18, 0.28, 0.16] });
const PCAUGHT = P({ ...PBKICK, p: [0.1, 0.88, -0.12], lean: -18, hL: [0.2, 0.25, 0.25], fR: [1.0, 0.92, -0.3] });
const PSHOOT = P({ ...SHOT, _d: 1.05 });
// agarrar o chute (muay thai): braço da frente prende a perna e o direto sai na hora
const CATCH = P({ p: [0.06, 0.84, 0], lean: 12, cy: -40, hL: [0.38, -0.28, -0.02], eL: [-0.55, -0.9, 0.5], hR: [0.16, 0.24, -0.1] });
const CATCH_X = P({ ...CROSS, p: [0.2, 0.84, 0], hL: [0.32, -0.28, -0.02], eL: [-0.55, -0.9, 0.5] });
// contra no tempo (karatê): ele entra, você chega antes com o gyaku
const DEAI = KP({ p: [0.1, 0.78, 0], py: -8, cy: 8, lean: 12, fR: [-0.4, 0.03, 0.14], tR: [0.8, -0.3, 0.5], hR: [0.92, 0.12, 0.0], hL: [0.0, -0.2, 0.16], eL: [-1, -0.3, 0.3] });

// <chao-duo>
// ============================================================
// Chão em dupla (v3.33): o jiu com o parceiro (short azul).
// PW(d, ponto do mundo) → o mesmo ponto nas coords do parceiro posto a d metros (mão/pé dele encosta em você).
// SAME(q): parceiro olhando pro mesmo lado que você (pose escrita direto no mundo; o d soma no x).
// Mãos com w (mundo) quando encostam no outro; lado de perto da câmera = −z.
// ============================================================
const PW = (d, v) => [+(d - v[0]).toFixed(3), v[1], -v[2]];
const flipV = v => v && [-v[0], v[1], -v[2]];
const SAME = q => { const o = { ...q, p: flipV(q.p), py: (q.py ?? -40) + 180, cy: (q.cy ?? -45) + 180 }; for (const k of ['fL', 'fR', 'kL', 'kR', 'tL', 'tR', 'wL', 'wR']) if (q[k]) o[k] = flipV(q[k]); if (q.ay !== undefined) o.ay = q.ay + 180; return o; };
const KN = { py: 0, cy: 0, ay: 0, kL: [1, -1, 0], kR: [1, -1, 0], tL: [-1, -0.2, 0], tR: [-1, -0.2, 0] };

// ---------- você por baixo, ele de joelhos na sua guarda fechada ----------
const GD = 0.4;
const PG = { ...KN, _d: GD, p: [0, 0.5, 0], lean: 30, fL: [-0.42, 0, -0.14], fR: [-0.42, 0, 0.14], wL: PW(GD, [0.13, 0.3, 0.12]), wR: PW(GD, [0.13, 0.3, -0.12]), eL: [-0.3, -1, 0.8], eR: [-0.3, -1, -0.8] };
const GB0 = P({ p: [0.1, 0.14, 0], fL: [0.62, 0.55, 0.05], fR: [0.62, 0.52, -0.05], kL: [0.3, 1, -0.6], kR: [0.3, 1, 0.6], tL: [0, 0, 1], tR: [0, 0, -1], wL: [0.12, 0.36, -0.12], wR: [0.12, 0.36, 0.12], eL: [0, 0, -1], eR: [0, 0, 1] }, LIE);
// quebra de postura: puxa os joelhos e os braços dele, depois abraça a cabeça
const GB1 = P({ ...GB0, _wk: 'legL legR', p: [0.1, 0.16, 0], lean: -80, fL: [0.42, 0.58, 0.05], fR: [0.42, 0.55, -0.05], kL: [0.3, 1, -1], kR: [0.3, 1, 1], wL: [-0.12, 0.42, -0.22], wR: [-0.12, 0.42, 0.22] }, LIE);
const GB2 = P({ ...GB1, _wk: 'armL armR', lean: -76, wL: [-0.24, 0.5, -0.06], wR: [-0.24, 0.5, 0.06], eL: [0.3, 0.2, -1], eR: [0.3, 0.2, 1] }, LIE);
const PG_PULL = { ...PG, _d: 0.32, p: [0, 0.46, 0], lean: 62, wL: PW(0.32, [-0.1, 0.4, 0.22]), wR: PW(0.32, [-0.1, 0.4, -0.22]) };
const PG_DOWN = { ...PG, _d: 0.44, p: [0, 0.44, 0], lean: 82, wL: PW(0.44, [-0.1, 0.02, 0.36]), wR: PW(0.44, [-0.1, 0.02, -0.36]), eL: [0, 0, 1], eR: [0, 0, -1] };

// ---------- você por cima: base de combate dentro da guarda dele ----------
const BD = 0.35;
const KNEEL_D = { ...KNEEL, wL: [0.3, 0.4, -0.14], wR: [0.3, 0.4, 0.14] };
const CBASE_D = { ...CBASE, wL: [0.28, 0.42, -0.14], wR: [0.28, 0.42, 0.14] };
const CBASE_PD = { ...CBASE_P, wL: [0.26, 0.33, -0.15], wR: [0.26, 0.33, 0.15] };
const PB = { py: 0, cy: 0, ay: 0, _d: BD, p: [0.15, 0.24, 0], lean: -100, fL: PW(BD, [-0.22, 0.6, 0.05]), fR: PW(BD, [-0.22, 0.58, -0.05]), kL: [0.2, 1, -0.7], kR: [0.2, 1, 0.7], tL: [0, 0, 1], tR: [0, 0, -1], wL: PW(BD, [0.3, 0.4, 0.14]), wR: PW(BD, [0.3, 0.4, -0.14]), eL: [0, 0.3, -1], eR: [0, 0.3, 1] };
const PB_PULL = { ...PB, fL: PW(BD, [-0.16, 0.66, 0.05]), fR: PW(BD, [-0.16, 0.64, -0.05]), wL: PW(BD, [0.32, 0.46, 0.14]), wR: PW(BD, [0.32, 0.46, -0.14]) };
const PB_PUSH = { ...PB, p: [0.15, 0.17, 0], fL: PW(BD, [-0.24, 0.5, 0.06]), fR: PW(BD, [-0.24, 0.48, -0.06]), wL: PW(BD, [0.26, 0.33, 0.15]), wR: PW(BD, [0.26, 0.33, -0.15]) };

// ---------- triângulo: um braço dentro, outro fora; perna por cima do ombro; fecha o "4" ----------
const PT1 = { ...PG, _d: 0.44, lean: 46, wR: PW(0.44, [0.2, 0.02, -0.36]), eR: [-0.3, 0, -1], wL: PW(0.44, [-0.12, 0.3, 0.08]), eL: [0, -0.3, 1], _wk: 'armL' };
const TRD0 = P({ ...GB0, _wk: 'armL armR', _act: 'armL', wL: [0.18, 0.1, -0.34], eL: [0, -0.3, -1], wR: [-0.1, 0.33, 0.1] }, LIE);
const TRD1 = P({ ...TRD0, _wk: 'legL', p: [0.08, 0.2, 0], lean: -88, fL: [0.1, 0.84, 0.0], kL: [1, 0.4, -0.5], tL: [-0.4, 1, 0.6], fR: [0.6, 0.3, 0.2], kR: [0.4, 1, 0.6] }, LIE);
const PT2 = { ...PT1, _d: 0.6, p: [0, 0.46, 0], lean: 66, wR: PW(0.6, [0.3, 0.02, -0.38]), wL: PW(0.6, [-0.14, 0.28, 0.1]) };
const TRD2 = P({ ...TRD1, _wk: 'legL legR', p: [0.1, 0.22, 0], lean: -92, fL: [0.1, 0.66, 0.22], kL: [1, 0.6, -0.5], tL: [-0.2, 0, 1], fR: [0.4, 0.5, 0.32], kR: [-0.6, 1, 0.6], tR: [1, 0, 0], wL: [0.1, 0.56, -0.1], eL: [-0.6, 0, -1], wR: [0.1, 0.55, 0.08], eR: [-0.3, 0, 1], _act: '-legR' }, LIE);
const PT3 = { ...PT2, _d: 0.72, p: [0, 0.42, 0], lean: 92, _ord: 'mb pb mt ms mh pt ps pn pf mn mf ph', wR: PW(0.72, [0.32, 0.02, -0.38]), wL: PW(0.72, [-0.2, 0.26, 0.12]) };

// ---------- armlock: prende o braço no peito, ângulo, perna por cima da cabeça, quadril pra cima ----------
const PA1 = { ...PG, _d: 0.42, p: [0, 0.48, 0], lean: 48, wR: PW(0.42, [-0.22, 0.34, -0.06]), eR: [0, -0.3, -1], wL: PW(0.42, [0.15, 0.3, 0.14]), _wk: 'armR', _ord: 'mb pb mt ms mh pt ps pn ph pf mn mf' };
const ALD1 = P({ ...GB0, _wk: 'armL armR', _act: 'armL armR', wL: [-0.21, 0.36, -0.1], eL: [0, -0.2, -1], wR: [-0.23, 0.33, -0.02], eR: [0, -0.2, 1] }, LIE);
const ALD2 = P({ ...ALD1, _wk: 'legL', p: [0.08, 0.16, 0.02], py: 12, fL: [0.36, 0.98, -0.18], kL: [-0.6, 1, -0.6], tL: [0.6, 1, 0], fR: [0.55, 0.42, 0.18], kR: [0.4, 1, 0.6] }, LIE);
const PA2 = { ...PA1, lean: 52 };
const ALD3 = P({ ...ALD1, _wk: 'legL legR', p: [0.1, 0.26, 0], py: 0, lean: -102, fL: [0.42, 0.72, -0.16], kL: [-0.4, 1, -0.3], tL: [1, -0.3, 0], fR: [0.46, 0.28, 0.14], kR: [0.3, 1, 0.8], wL: [-0.26, 0.36, -0.1], wR: [-0.28, 0.33, -0.02] }, LIE);
const PA3 = { ...PG, _d: 0.6, p: [0, 0.44, 0], lean: 84, wR: PW(0.6, [-0.27, 0.36, -0.06]), eR: [0, -0.3, -1], wL: PW(0.6, [0.2, 0.02, 0.4]), _wk: 'armR', _ord: 'mb pb mt ms mh pt ps pn ph pf mn mf' };

// ---------- kimura: ele apoia a mão no chão, você senta, prende o punho e gira o braço pras costas ----------
const PK1 = { ...PG, _d: 0.42, p: [0, 0.48, 0], lean: 50, cy: 10, wR: PW(0.42, [0.07, 0.03, -0.2]), eR: [-0.4, -0.2, -1], wL: PW(0.42, [0.13, 0.3, 0.12]), _wk: 'armR' };
const KMD1 = P({ ...GB0, _wk: 'armL armR', _act: 'armL armR', _un: 'faR', p: [0.12, 0.14, 0], py: -10, cy: -5, lean: -42, fL: [0.5, 0.0, -0.3], kL: [0.2, 1, -0.6], tL: [1, 0, 0], fR: [0.6, 0.5, 0.05], wL: [0.07, 0.07, -0.16], eL: [0, -0.3, -1], wR: [0.05, 0.11, -0.08], eR: [0.8, 1, -0.5] }, LIE);
const PK2 = { ...PK1, _d: 0.46, lean: 40, cy: 20, _ord: 'mb pb pt ps pn ph mt ms mh mn pf mf' };
const KMD2 = P({ ...KMD1, p: [0.1, 0.14, 0], lean: -86, fL: [0.62, 0.5, -0.02], kL: [0.3, 1, -0.6], tL: [0, 0, 1], wL: [-0.12, 0.58, -0.18], eL: [0.3, -1, -1], wR: [-0.1, 0.54, -0.1], eR: [0.6, 1, -0.3] }, LIE);
const PK3 = { ...PG, _d: 0.46, p: [0, 0.44, 0], lean: 66, cy: 30, _ord: 'mb pb mt ms mh pt ps pn ph mn pf mf', wR: PW(0.46, [-0.12, 0.6, -0.2]), eR: [1, -1, -0.4], wL: PW(0.44, [0.25, 0.02, 0.35]), _wk: 'armR' };

// ---------- guilhotina: a cabeça dele desce, o braço abraça o pescoço por baixo e o quadril empurra ----------
const PGU0 = { ...PG, _d: 0.4, p: [0, 0.46, 0], lean: 92, wL: PW(0.4, [-0.05, 0.02, 0.32]), wR: PW(0.4, [-0.05, 0.02, -0.32]), eL: [0.3, 0, 1], eR: [0.3, 0, -1] };
const GUD0 = P({ ...GB0, wL: [-0.12, 0.42, -0.2], wR: [-0.12, 0.4, 0.2], eL: [0, 0, -1], eR: [0, 0, 1] }, LIE);
const GUD1 = P({ ...GB0, _wk: 'armL armR', _un: 'faL', _act: 'armR', p: [0.2, 0.14, 0], lean: -74, fL: [0.66, 0.55, 0.05], fR: [0.66, 0.52, -0.05], wL: [-0.1, 0.24, -0.02], eL: [1.4, -0.4, -0.3], wR: [-0.14, 0.21, -0.06], eR: [0.6, -0.3, -1] }, LIE);
const PGU1 = { ...PGU0, _d: 0.52, lean: 94, wL: PW(0.52, [-0.02, 0.02, 0.32]), wR: PW(0.52, [-0.02, 0.02, -0.32]) };
const GUD2 = P({ ...GUD1, p: [0.24, 0.2, 0], lean: -86, fL: [0.84, 0.56, 0.04], fR: [0.84, 0.54, -0.04], kL: [0.5, 1, -0.5], kR: [0.5, 1, 0.5], wL: [-0.02, 0.3, -0.02], eL: [1.4, -0.2, -0.3], wR: [-0.05, 0.2, -0.08] }, LIE);
const PGU2 = { ...PGU0, _d: 0.58, p: [0, 0.5, 0], lean: 104, fL: [-0.36, 0, -0.14], fR: [-0.36, 0, 0.14], wL: PW(0.6, [0.02, 0.02, 0.32]), wR: PW(0.6, [0.02, 0.02, -0.32]) };

// ---------- raspagem de tesoura: de lado, canela na barriga dele, a perna de baixo corta a base; sobe na montada ----------
const TSD1 = P({ _wk: 'legL legR', _act: 'legR', p: [0.08, 0.16, 0], lean: -74, tw: 20, fL: [0.44, 0.03, -0.26], kL: [0.2, 0.4, -1], tL: [1, 0, 0], fR: [0.3, 0.42, -0.14], kR: [0.4, 1, 0.8], tR: [0, 0, -1], wL: [0.02, 0.6, -0.04], eL: [0, -0.4, -1], wR: [0.16, 0.24, -0.2], eR: [0, -1, 0.3] }, LIE);
const TSD2 = P({ ...TSD1, p: [0.1, 0.14, 0], lean: -90, tw: 10, fL: [0.7, 0.03, -0.14], kL: [0.2, 0.4, -1], fR: [0.5, 0.62, -0.06], kR: [0.2, 1, 0.4], wL: [-0.08, 0.42, -0.04], wR: [-0.02, 0.3, -0.18] }, LIE);
const TSD2B = P({ ...TSD2, _wk: 'legR', p: [0.16, 0.14, 0], lean: -45, tw: 0, fL: [0.4, 0.02, -0.3], kL: [0.3, 1, -0.6], fR: [0.62, 0.3, 0.1], kR: [0.4, 1, 0.3], wL: [0.4, 0.4, -0.16], wR: [0.42, 0.38, 0.1], eL: [0, -1, -0.5], eR: [0, -1, 0.5] }, LIE);
const TSD3 = { p: [0.62, 0.42, 0], py: 0, cy: 0, ay: 0, lean: 25, fL: [0.22, 0, -0.32], fR: [0.22, 0, 0.32], kL: [1, -0.6, -0.5], kR: [1, -0.6, 0.5], tL: [-1, -0.2, 0], tR: [-1, -0.2, 0], wL: [0.97, 0.24, -0.13], wR: [0.97, 0.24, 0.13], eL: [-0.3, -1, 0.6], eR: [-0.3, -1, -0.6] };
const PS1 = { ...PG, _d: 0.42, lean: 50, wL: PW(0.42, [0.15, 0.3, 0.13]), wR: PW(0.42, [0.16, 0.24, -0.2]), _wk: 'armR' };
const PS2B = { py: 0, cy: 0, ay: 0, _d: 0.62, p: [0.05, 0.14, 0], lean: -55, fL: [0.42, 0, -0.16], fR: [0.42, 0, 0.16], kL: [0, 1, -0.2], kR: [0, 1, 0.2], tL: [1, 0, 0], tR: [1, 0, 0], wL: PW(0.62, [1.0, 0.03, 0.3]), wR: PW(0.62, [1.0, 0.03, -0.3]), eL: [-0.3, 0, 1], eR: [-0.3, 0, -1] };
const PS2 = { ...PG, _d: 0.52, p: [0, 0.4, 0], lean: -30, fL: [-0.2, 0.02, -0.16], fR: [-0.24, 0.02, 0.16], kL: [1, 0.6, 0], kR: [1, 0.6, 0], wL: PW(0.52, [0.95, 0.12, 0.34]), wR: PW(0.52, [0.95, 0.12, -0.34]), eL: [0, 0, 1], eR: [0, 0, -1] };
const PS3 = { ...LIE, py: 0, cy: 0, ay: 0, _d: 0.55, p: [0.1, 0.12, 0], fL: PW(0.55, [0.05, 0, 0.24]), fR: PW(0.55, [0.05, 0, -0.24]), kL: [0, 1, -0.4], kR: [0, 1, 0.4], tL: [1, 0, 0], tR: [1, 0, 0], wL: PW(0.55, [0.72, 0.52, 0.16]), wR: PW(0.55, [0.72, 0.52, -0.16]), _ord: 'pb mb pt ps pn ph pf mt ms mn mh mf' };

// ---------- passagem toreando: segura nos joelhos, joga as pernas pro lado, circula e cai nos 100 kg ----------
const TO = 0.82;
const PTO0 = { ...LIE, py: 0, cy: 0, ay: 0, _d: TO, p: [0.1, 0.12, 0], fL: PW(TO, [0.34, 0.4, 0.15]), fR: PW(TO, [0.34, 0.4, -0.15]), kL: [0.2, 1, -0.1], kR: [0.2, 1, 0.1], tL: [-1, 0.3, 0], tR: [-1, 0.3, 0], wL: PW(TO, [0.95, 0.45, 0.18]), wR: PW(TO, [0.95, 0.45, -0.18]), eL: [0, 0, -1], eR: [0, 0, 1] };
const PTO1 = { ...PTO0, fL: PW(TO, [0.36, 0.05, -0.28]), fR: PW(TO, [0.34, 0.04, -0.46]), kL: [0, 0.6, 1], kR: [0, 0.6, 1], tL: [-1, 0, 0], tR: [-1, 0, 0] };
const PTO2 = { ...PTO1 };
const PTO3 = { ...PTO1, wL: PW(TO, [0.92, 0.4, 0.42]), wR: PW(TO, [1.0, 0.52, -0.06]), eL: [0, 0, -1], eR: [0, 0, 1] };
const TORD0 = { ...TOR0, _wk: 'armL armR', p: [0.06, 0.72, 0], lean: 50, fL: [0.16, 0, -0.22], fR: [-0.3, 0, 0.22], kL: [1, 0.3, -0.3], kR: [1, 0.3, 0.3], tL: [1, 0, -0.2], tR: [1, 0, 0.3], wL: [0.58, 0.54, -0.15], wR: [0.58, 0.54, 0.15] };
const TORD1 = { ...TORD0, p: [0.1, 0.66, -0.04], lean: 56, cy: -15, fL: [0.22, 0, -0.26], wL: [0.58, 0.2, -0.38], wR: [0.6, 0.24, -0.2] };
const TORD2 = { ...TOR0, _wk: '', p: [0.55, 0.56, 0.45], py: 75, cy: 75, ay: 75, lean: 62, fL: [0.74, 0, 0.26], fR: [0.32, 0, 0.6], kL: [0.5, 0.2, -0.8], kR: [0.5, 0.2, -0.8], tL: [0.5, 0, -0.8], tR: [0.6, 0, -0.6], wL: [0.68, 0.22, -0.18], wR: [0.9, 0.24, 0.06], eL: [-0.3, -1, 0.6], eR: [-0.3, -1, -0.6] };
const TORD3 = { p: [1.0, 0.36, 0.6], py: 90, cy: 90, ay: 90, lean: 70, fL: [0.85, 0, 0.84], fR: [1.15, 0, 0.84], kL: [0, -0.6, -1], kR: [0, -0.6, -1], tL: [0, -0.2, 1], tR: [0, -0.2, 1], wL: [0.72, 0.16, 0.26], wR: [1.42, 0.1, 0.0], eL: [-0.3, -1, 0.5], eR: [-0.3, -1, -0.5] };

// ---------- upa com ele montado: prende braço e pé do mesmo lado, ponte, rola e cai na guarda dele ----------
// o rolamento é um giro em volta do eixo da coluna (tw), não do vertical: os dois rolam pro lado de perto da câmera
const W0 = v => PW(0, v), WD = v => flipV(v); // parceiro montado (_d 0): ponto e direção do mundo pro referencial dele
const UPM0 = P({ p: [0.1, 0.12, 0], fL: [0.42, 0, -0.22], fR: [0.42, 0, 0.22], kL: [0, 1, -0.3], kR: [0, 1, 0.3], wL: [0.02, 0.36, -0.22], wR: [0.02, 0.36, 0.22], eL: [-0.3, 0, -1], eR: [-0.3, 0, 1] }, LIE);
const UPM1 = P({ ...UPM0, _wk: 'armL armR', _act: 'armR', wL: [-0.25, 0.27, -0.13], eL: [-0.5, 0, -1], wR: [-0.1, 0.5, -0.24], eR: [0.4, 0.6, 1] }, LIE);
const UPM2 = P({ ...UPM1, _wk: 'armL armR legL', fL: [0.46, 0, -0.42], kL: [0, 1, -0.6] }, LIE);
const UPM3 = P({ ...UPM2, _wk: 'legL legR', p: [0.12, 0.44, -0.04], lean: -120, tw: 25, fR: [0.4, 0, 0.18], wL: [-0.22, 0.42, -0.16], wR: [-0.08, 0.62, -0.26] }, LIE);
const UPM4 = P({ ...UPM3, p: [0.12, 0.38, -0.2], lean: -66, tw: 100, fL: [0.42, 0, -0.5], kL: [-0.3, 0.6, -1], fR: [0.5, 0.06, -0.24], kR: [-0.3, 1, -0.4], wL: [-0.12, 0.42, -0.36], wR: [0.0, 0.5, -0.3] }, LIE);
const UPM5 = { _wk: '', p: [0.12, 0.52, -0.38], py: 0, cy: 0, ay: 0, lean: -36, tw: 180, fL: [0.5, 0, -0.52], fR: [0.5, 0, -0.24], kL: [-1, -1, 0], kR: [-1, -1, 0], tL: [1, -0.2, 0], tR: [1, -0.2, 0], wL: [-0.2, 0.24, -0.48], wR: [-0.2, 0.24, -0.28], eL: [0, 0, -1], eR: [0, 0, 1] };
const PM0 = { py: 0, cy: 0, ay: 0, tw: 0, _d: 0, p: [-0.05, 0.38, 0], lean: 14, fL: [-0.42, 0, -0.3], fR: [-0.42, 0, 0.3], kL: [1, -0.5, -0.8], kR: [1, -0.5, 0.8], tL: [-1, -0.2, 0], tR: [-1, -0.2, 0], wL: W0([-0.24, 0.24, 0.13]), wR: W0([-0.24, 0.24, -0.13]), eL: [-0.3, -1, 0.6], eR: [-0.3, -1, -0.6], _ord: 'mb mt ms mn mh pb pt ps pn ph mf pf' };
const PM1 = { ...PM0, wR: W0([-0.25, 0.27, -0.13]), _wk: 'armR', _ord: 'mb mt ms mn mh pb pt ps pn ph pf mf' };
const PM3 = { ...PM1, p: [0.05, 0.62, 0.05], lean: 32, tw: 22, fL: [-0.3, 0.16, -0.3], fR: [-0.3, 0.16, 0.3], wR: W0([-0.22, 0.42, -0.16]), wL: W0([-0.3, 0.1, 0.4]) };
const PM4 = { ...PM3, p: [0.16, 0.48, 0.26], lean: 66, tw: 100, fL: W0([0.3, 0.42, -0.2]), fR: W0([0.28, 0.2, -0.42]), kL: WD([-0.6, 0.6, -0.6]), kR: WD([-0.6, 0.2, -1]), tL: WD([1, 0, 0]), tR: WD([1, 0, 0]), wR: W0([-0.12, 0.42, -0.36]), wL: W0([-0.5, 0.2, 0.0]), _ord: 'pb mb pt ps ph mt ms mn mh pn pf mf' };
const PM5 = { ...PM4, _wk: '', p: [0.14, 0.12, 0.38], lean: 90, tw: 180, fL: W0([0.4, 0.5, -0.44]), fR: W0([0.4, 0.48, -0.3]), kL: WD([0.2, 1, 0.6]), kR: WD([0.2, 1, -0.6]), tL: WD([0, 0, -1]), tR: WD([0, 0, 1]), wL: W0([-0.02, 0.56, -0.24]), wR: W0([-0.02, 0.56, -0.52]), eL: [0, -1, 1], eR: [0, -1, -1] };

// ---------- mata-leão: nas suas costas dele com os ganchos; braço por baixo do queixo, trava no bíceps ----------
const ML0 = { p: [0, 0.12, 0], py: 0, cy: 0, ay: 0, lean: -10, fL: [0.58, 0.16, -0.08], fR: [0.58, 0.16, 0.08], kL: [0.4, 1, -1], kR: [0.4, 1, 1], tL: [1, 0, 0.3], tR: [1, 0, -0.3], wL: [0.3, 0.44, -0.05], wR: [0.3, 0.41, 0.03], eL: [0, 0.3, 1], eR: [0, -0.5, -1] };
const ML1 = { ...ML0, _wk: 'armL', wL: [0.08, 0.55, 0.17], eL: [1, 0.1, 0] };
const ML2 = { ...ML1, _wk: 'armL armR', wL: [0.03, 0.54, 0.18], wR: [-0.04, 0.8, 0.14], eR: [0.2, 1, -0.6] };
const ML3 = { ...ML2, lean: -14, wL: [0.0, 0.54, 0.18], wR: [-0.08, 0.78, 0.14] };
const PML0 = { ...SAME({ p: [0.32, 0.12, 0], py: 0, cy: 0, ay: 0, lean: -22, fL: [1.0, 0, -0.18], fR: [1.0, 0, 0.18], kL: [0.2, 1, -0.3], kR: [0.2, 1, 0.3], tL: [0.3, 1, 0], tR: [0.3, 1, 0], wL: [0.3, 0.5, -0.1], wR: [0.3, 0.48, 0.1], eL: [0, -1, 0.3], eR: [0, -1, -0.3] }), _d: 0 };
const PML3 = { ...SAME({ p: [0.3, 0.12, 0], py: 0, cy: 0, ay: 0, lean: -30, fL: [0.98, 0, -0.2], fR: [1.0, 0, 0.18], kL: [0.2, 1, -0.3], kR: [0.2, 1, 0.3], tL: [0.3, 1, 0], tR: [0.3, 1, 0], wL: [0.25, 0.38, -0.36], wR: [0.18, 0.6, 0.06], eL: [0, -1, 0.3], eR: [0, -1, -0.3] }), _d: 0 };
const PML1 = { ...SAME({ p: [0.32, 0.12, 0], py: 0, cy: 0, ay: 0, lean: -22, fL: [1.0, 0, -0.18], fR: [1.0, 0, 0.18], kL: [0.2, 1, -0.3], kR: [0.2, 1, 0.3], tL: [0.3, 1, 0], tR: [0.3, 1, 0], wL: [0.2, 0.6, -0.08], wR: [0.18, 0.6, 0.06], eL: [0, -1, 0.3], eR: [0, -1, -0.3] }), _d: 0 };
// </chao-duo>
// <lutas-rev>
// ============================================================
// Revisão das lutas (v3.34): poses refeitas a pedido do Rick.
// MIR(pose): espelha (base trocada, canhoto); pegadas: marcas fixas no chão pra ver o pé andar.
// ============================================================
const MIRV = v => v && [v[0], v[1], -v[2]];
function MIR(q) {
  const o = { ...q }; for (const k of ['p', 'wL', 'wR', 'fL', 'fR', 'kL', 'kR', 'tL', 'tR']) delete o[k];
  if (q.p) o.p = MIRV(q.p);
  for (const [a, b] of [['wL', 'wR'], ['fL', 'fR'], ['kL', 'kR'], ['tL', 'tR']]) { if (q[b]) o[a] = MIRV(q[b]); if (q[a]) o[b] = MIRV(q[a]); }
  for (const [a, b] of [['hL', 'hR'], ['eL', 'eR']]) { o[a] = q[b] && MIRV(q[b]); o[b] = q[a] && MIRV(q[a]); if (!o[a]) delete o[a]; if (!o[b]) delete o[b]; }
  for (const k of ['py', 'cy', 'ay', 'tw']) if (q[k] !== undefined) o[k] = -q[k];
  return o;
}
const FOOT = (f, w = 9) => ({ k: 'line', a: [f[0] - 0.08, 0.002, f[2]], b: [f[0] + 0.08, 0.002, f[2]], w, c: 'ftp', layer: 'back' });
const PRINTS = (...ps) => () => ps.flatMap(p => [FOOT(p.fL), FOOT(p.fR)]);

// cruzado por cima: a mão sai por fora e por cima, longe da cabeça, e desce no alvo
const OVR_UP = P({ p: [0.02, 0.72, 0.03], cy: -48, lean: 22, hR: [0.12, 0.42, -0.4], eR: [-0.3, 0.5, -1], kL: [1, 0, -0.3], kR: [1, -0.1, 0.3] });
const OVR_TOP = P({ p: [0.1, 0.69, 0.05], cy: -8, py: -16, lean: 28, hR: [0.5, 0.56, -0.3], eR: [0, 1, -0.7], fR: [-0.28, 0.04, 0.1], tR: [0.8, -0.3, 0.5], kL: [1, 0, -0.3], kR: [1, -0.3, 0.3] });
const OVR = P({ ...OVER, p: [0.15, 0.68, 0.08], cy: 30, lean: 34, hR: [0.76, 0.3, 0.2], eR: [0, 1, -0.5], hL: [0.14, 0.2, 0.14], kL: [1, 0, -0.3], kR: [1, -0.4, 0.3] });

// esquiva: o pé e o quadril giram e a cabeça sai da linha (sem tombar o tronco)
const SLIPO = P({ p: [0.02, 0.8, 0.09], py: -66, cy: -80, lean: 12, hL: [0.24, 0.2, 0.06], hR: [0.14, 0.24, -0.1], tL: [0.5, 0, -0.86], fL: [0.38, 0, -0.12] });
const SLIPI = P({ p: [0.06, 0.8, -0.09], py: -18, cy: -12, lean: 12, tR: [0.75, -0.35, 0.55], fR: [-0.27, 0.04, 0.12], hL: [0.24, 0.2, 0.06], hR: [0.16, 0.24, -0.08] });
// pêndulo: "U" grande por baixo do gancho
const BOBA = P({ p: [0.06, 0.64, 0.16], lean: 18, cy: -60, py: -50, kL: [1, 0, -0.4], kR: [1, 0, 0.4] });
const BOBB = P({ p: [0.1, 0.5, 0.02], lean: 24, cy: -45, kL: [1, 0, -0.4], kR: [1, 0, 0.4] });
const BOBC = P({ p: [0.08, 0.68, -0.16], lean: 16, cy: -22, py: -25, kL: [1, 0, -0.4], kR: [1, 0, 0.4] });
// gancho do parceiro no pêndulo: punho na altura da cabeça, de um lado pro outro (mãos em coords do mundo dele)
const PHB = P({ cy: -20, py: -25, lean: 10, p: [0.04, 0.84, 0], wL: [0.56, 1.4, -0.24], eL: [-0.3, 0.3, 1], tL: [0.7, 0, -0.3] });
const PHC = P({ cy: 22, py: 0, lean: 12, p: [0.07, 0.84, 0], wL: [0.5, 1.38, 0.24], eL: [-0.1, 0.5, 1], hR: [0.16, 0.22, -0.06], tL: [0.8, 0, 0.6] });

// chute de esquerda: pulinho trocando os pés, fica em base canhota e chuta com a esquerda (que ficou atrás)
const SW_AIR = P({ p: [0.04, 0.95, 0.01], py: 0, cy: 0, fL: [0.06, 0.1, -0.13], fR: [0.08, 0.1, 0.14], tL: [1, -0.4, 0], tR: [1, -0.4, 0] });
const G_S = MIR(G);
const SWK_CH = MIR(KICK_CH), SWK = MIR(KICK);

// cotovelada ascendente: o antebraço sobe por fora do rosto, cotovelo na linha do queixo
const ELB_UP = P({ ...ELBOW_UP, hR: [0.04, 0.5, -0.24], eR: [1, 0.35, -0.1] });

// kizami: o pé da frente desliza primeiro (rente ao chão), o de trás acompanha depois do soco
const KZ1 = KP({ p: [0.12, 0.8, 0], fL: [0.8, 0.03, -0.1], tL: [0.9, -0.15, -0.3] });
const KZ2 = KP({ p: [0.24, 0.8, 0], cy: -68, lean: 8, fL: [0.8, 0, -0.1], fR: [-0.44, 0, 0.14], hL: [0.92, 0.2, -0.04], hR: [0.14, 0.1, -0.08] });
const KZ3 = KP({ ...KZ2, fR: [-0.2, 0.02, 0.14] });
const KZ4 = KP({ p: [0.12, 0.8, 0], fL: [0.8, 0, -0.1], fR: [-0.44, 0.02, 0.14] });

// gazelle punch (Floyd Patterson): agacha fundo e sobe explodindo com o cruzado da mão da frente
const GZ_LOW = P({ p: [0, 0.68, 0], lean: 30, cy: -50, py: -40, hL: [0.2, 0.24, 0.08], hR: [0.12, 0.27, -0.08] });
const GZ_UP = P({ cy: 0, py: -6, lean: 4, p: [0.3, 0.92, 0], hL: [0.5, 0.26, -0.02], eL: [-0.2, 0.2, 1], hR: [0.16, 0.24, -0.06], fL: [0.66, 0.03, -0.12], fR: [-0.08, 0.08, 0.12], tL: [0.8, 0, 0.6] });
const GU_CRUZ = P({ cy: -55, lean: 14, hL: [0.16, -0.04, -0.22], eL: [0.2, -0.4, 1], hR: [0.14, 0.26, 0.02], eR: [0.1, -1, -0.3] });
const GU_BAIXA = P({ cy: -62, lean: 4, hL: [0.1, -0.26, 0.08], eL: [0, -1, 0.4], hR: [0.12, 0.22, -0.08] });
// guardas do muay thai: base mais de frente que a do boxe (pra checar chute)
const MT_ALTA = P({ cy: -22, lean: 4, hL: [0.22, 0.3, 0.1], hR: [0.18, 0.3, -0.14], eL: [0.1, -1, 0.5], eR: [0.1, -1, -0.5] });
const MT_LONGA = P({ cy: -22, lean: 4, hL: [0.74, 0.26, 0.02], hR: [0.16, 0.28, -0.1] });
const MT_FECHA = P({ cy: -22, lean: 10, hL: [0.16, 0.33, 0.02], hR: [0.15, 0.33, -0.08], eL: [0.3, -1, 0.1], eR: [0.3, -1, -0.1] });
// passo em L (base destra): o pé da frente recua até o de trás, um pulinho leva o pé de trás pro lado (quadril de frente),
// e o pé da frente volta pra frente girando a base pro adversário, que passou reto. Daí sai o direto.
const LR = -24; // quanto a base gira pra ficar de frente pro adversário no fim
const LS1 = P({ p: [-0.14, 0.86, 0.02], py: -22, cy: -26, fL: [-0.2, 0.03, -0.02] });
const LS2 = P({ p: [-0.24, 0.93, 0.3], py: -6, cy: -10, lean: 8, fL: [-0.24, 0.1, 0.12], fR: [-0.3, 0.1, 0.54] });
const LS3 = P({ p: [-0.25, 0.84, 0.32], py: -6, cy: -10, fL: [-0.24, 0, 0.12], fR: [-0.3, 0, 0.56] });
const LS4 = P({ p: [-0.2, 0.86, 0.33], py: -40 - LR, cy: -45 - LR, fL: [0.05, 0, 0.07], fR: [-0.47, 0, 0.56] });
const LS5 = P({ ...CROSS, p: [-0.12, 0.86, 0.33], py: -2 - LR, cy: 12 - LR, fL: [0.05, 0, 0.07], fR: [-0.45, 0.04, 0.55], tR: [0.75, -0.35, 0.55] });
// parceiro: entra com jab e passa pela linha onde você estava
const PLJ = P({ p: [0.3, 0.86, 0], cy: -60, lean: 15, hL: [0.85, 0.19, -0.03], fL: [0.72, 0, -0.12], fR: [0.02, 0, 0.12] });
const PLJ2 = P({ p: [0.5, 0.86, 0], cy: -50, fL: [0.9, 0, -0.12], fR: [0.22, 0, 0.12], hL: [0.6, 0.2, -0.03] });
// tipos de guarda do boxe (poses paradas)
const GU_ALTA = P({ lean: 10, hL: [0.16, 0.26, 0.02], hR: [0.1, 0.26, -0.1], eL: [0.2, -1, 0.3], eR: [0.1, -1, -0.3] });
// peek-a-boo (Cus D'Amato / Tyson): base quase de frente, agachado, luvas nas bochechas e cotovelos pra baixo.
// As mãos seguem a cabeça, então no balanço de um lado pro outro elas continuam coladas no rosto.
const PEEK = (x, y, z, lean) => {
  const b = P({ p: [x, y, z], lean, py: -14, cy: -14, hL: [0.2, 0.2, 0.1], hR: [0.2, 0.2, -0.1], eL: [1, 0, -0.25], eR: [1, -0.25, 0.25], fL: [0.2, 0, -0.24], fR: [-0.12, 0, 0.24], tL: [0.95, 0, -0.3], tR: [0.9, 0, 0.45], kL: [1, 0, -0.3], kR: [1, 0, 0.3] });
  const H = solve(b).head;
  return { ...b, wL: [H[0] + 0.14, H[1] - 0.1, H[2] - 0.09], wR: [H[0] + 0.14, H[1] - 0.1, H[2] + 0.09] };
};
const GU_PEEK = PEEK(0.02, 0.72, 0, 22), PEEK_E = PEEK(0.04, 0.66, -0.14, 28), PEEK_D = PEEK(0.04, 0.66, 0.14, 28);
const GU_PHILLY = P({ cy: -62, lean: 8, shrug: 1, hL: [0.1, -0.14, -0.12], eL: [0.1, -0.3, 1], hR: [0.1, 0.24, -0.04] });
const GU_LONGA = P({ lean: 8, hL: [0.74, 0.2, 0.02], hR: [0.12, 0.23, -0.1] });
// passos: frente, trás, lados (a base nunca muda)
const PS_F1 = P({ p: [0.12, 0.86, 0], fL: [0.62, 0.02, -0.12] });
const PS_F2 = P({ p: [0.24, 0.86, 0], fL: [0.62, 0, -0.12], fR: [-0.06, 0, 0.12] });
const PS_B1 = P({ p: [0.12, 0.86, 0], fL: [0.62, 0, -0.12], fR: [-0.3, 0.02, 0.12] });
const PS_L1 = P({ p: [0, 0.86, -0.15], fL: [0.38, 0.02, -0.42], fR: [-0.3, 0, 0.12] });
const PS_L2 = P({ p: [0, 0.86, -0.3], fL: [0.38, 0, -0.42], fR: [-0.3, 0, -0.18] });
const PS_R1 = P({ p: [0, 0.86, -0.15], fL: [0.38, 0, -0.42], fR: [-0.3, 0.02, 0.12] });

// double leg: entra, abraça as DUAS pernas atrás dos joelhos, levanta e ele cai de costas
const DL_GRAB = P({ p: [0.36, 0.44, 0], py: -20, cy: -10, lean: 48, fL: [0.62, 0, -0.1], kL: [1, -0.7, 0], tL: [0.4, -0.5, 0], fR: [-0.35, 0, 0.16], wL: [1.0, 0.42, -0.06], wR: [1.0, 0.42, 0.18], eL: [0, -0.3, -1], eR: [0, -0.3, 1] });
const DL_LIFT = P({ p: [0.5, 0.74, 0], py: -5, cy: 0, lean: 26, fL: [0.7, 0, -0.14], fR: [0.12, 0, 0.16], kL: [1, 0, -0.2], kR: [1, 0, 0.2], wL: [0.92, 0.74, -0.08], wR: [0.92, 0.74, 0.16], eL: [0, -0.3, -1], eR: [0, -0.3, 1] });
const DL_TOP = { ...KNEEL, p: [0.95, 0.5, 0], lean: 40, wL: [1.32, 0.3, -0.14], wR: [1.32, 0.3, 0.14] };
const PDL0 = P({ p: [0, 0.86, 0], py: -10, cy: -30, lean: 8, fL: [0.06, 0, -0.15], fR: [0.0, 0, 0.15], hL: [0.3, 0.1, 0.18], hR: [0.3, 0.1, -0.2] });
const PDL1 = P({ ...PDL0, _d: 1.0, lean: 30, p: [0, 0.82, 0], hL: [0.3, -0.25, 0.2], hR: [0.3, -0.25, -0.2] });
const PDL2 = P({ _d: 1.0, p: [0.0, 1.02, 0], py: 0, cy: 0, lean: -35, fL: [0.2, 0.55, -0.1], fR: [0.2, 0.55, 0.1], kL: [1, -0.2, 0], kR: [1, -0.2, 0], tL: [1, 0.4, 0], tR: [1, 0.4, 0], hL: [0.0, 0.2, 0.4], hR: [0.0, 0.2, -0.4] });
const PDLF = P({ _d: 1.0, p: [-0.15, 0.55, 0], py: 0, cy: 0, lean: -62, fL: [0.15, 0.4, -0.12], fR: [0.12, 0.3, 0.12], kL: [0, 1, 0], kR: [0, 1, 0], hL: [-0.1, -0.3, 0.35], hR: [-0.1, -0.3, -0.35] });
const PDL3 = { ...LIE, _d: 1.0, p: [-0.4, 0.12, 0], fL: [0.15, 0, -0.26], fR: [0.15, 0, 0.26], kL: [0, 1, -0.3], kR: [0, 1, 0.3], hL: [0.25, 0.05, 0.25], hR: [0.25, 0.05, -0.25], _ord: 'pb mb pt ps pn ph pf mt ms mn mh mf' };

// sprawl: ele entra na perna; você joga as pernas pra trás e afunda o quadril nas costas dele
const SPR2 = { p: [-0.02, 0.38, 0], py: 0, cy: 0, ay: 0, lean: 76, fL: [-0.95, 0, -0.24], fR: [-0.95, 0, 0.24], kL: [0, -1, 0], kR: [0, -1, 0], tL: [0, -1, 0], tR: [0, -1, 0], wL: [0.42, 0.34, -0.18], wR: [0.42, 0.34, 0.18], eL: [-0.2, 0, -1], eR: [-0.2, 0, 1] };
const SPR_UP2 = P({ p: [-0.35, 0.6, 0], lean: 30, fL: [-0.05, 0, -0.15], fR: [-0.7, 0, 0.15] });
const PSH = { ...SHOT, _d: 0.95 };
const PSFL = { ...PG, _d: 0.75, p: [0, 0.32, 0], lean: 100, fL: [-0.5, 0, -0.15], fR: [-0.5, 0, 0.15], wL: PW(0.75, [-0.18, 0.22, 0.2]), wR: PW(0.75, [-0.18, 0.22, -0.2]), eL: [0, -1, 0.3], eR: [0, -1, -0.3], _ord: 'pb pt ps pn ph pf mb mt ms mn mh mf' };
const PSKN = { ...PKNEEL, _d: 0.9 };

// fuga de quadril com ele nos 100 kg (do lado de lá): vira de lado pra ele, empurra e tira o quadril, põe o joelho
const PSC = { ...SAME({ ...TORD3, p: [-0.3, 0.3, 0.6], lean: 80, fL: [-0.45, 0, 0.84], fR: [-0.15, 0, 0.84], wL: [-0.66, 0.08, 0.0], wR: [0.12, 0.16, 0.22] }), _d: 0, _ord: 'mb mt ms mn mh pb pt ps pn ph pf mf' };
const PSC2 = { ...PSC, _ord: 'mb mt ms mh pb pt ps pn ph pf mn mf' };
const FU0 = P({ wL: [-0.22, 0.44, 0.08], wR: [-0.3, 0.5, 0.16], eL: [0, 0, -1], eR: [0, 0, -1] }, LIE);
const FU1 = P({ p: [0.1, 0.18, -0.06], lean: -96, tw: -60, fL: [0.45, 0, -0.22], fR: [0.42, 0, 0.04], kL: [0.2, 1, -0.6], kR: [0.2, 1, 0.2], wL: [-0.16, 0.42, 0.12], wR: [-0.26, 0.5, 0.16] }, LIE);
const FU2 = P({ ...FU1, p: [0.0, 0.18, -0.36], lean: -100, tw: -64, fL: [0.32, 0, -0.5], fR: [0.36, 0.04, -0.16], wL: [-0.14, 0.42, 0.1], wR: [-0.24, 0.48, 0.14] }, LIE);
const FU3 = P({ ...FU2, fR: [0.08, 0.3, -0.1], kR: [0.3, 0.6, 1], tR: [1, 0, 0] }, LIE);

// age-uke contra o soco no rosto; cruzado no corpo com o parceiro
const PKZ = KP({ p: [0.24, 0.8, 0], cy: -68, lean: 6, fL: [0.78, 0, -0.1], fR: [-0.2, 0, 0.14], hL: [0.95, 0.42, -0.04], hR: [0.14, 0.1, -0.08] });
const PBODY = P({ p: [-0.06, 0.82, 0], lean: 26, cy: -20, py: -30, hR: [0.12, -0.12, -0.22], hL: [0.24, 0.18, 0.06] });
// parceiro levando o cruzado no fígado: guarda alta, o lado da costela fica aberto e ele dobra um pouco com o impacto
const PLIV = { ...G, lean: (G.lean || 0) + 14, cy: (G.cy || 0) + 14 };
// depois do impacto: o ar some, ele dobra pro lado do fígado e a guarda cai
const PFOLD = P({ p: [-0.1, 0.78, 0], lean: 38, cy: 24, py: -20, hR: [0.08, -0.26, -0.16], eR: [0, -1, -0.3], hL: [0.22, 0.04, 0.14] });
const PFOLD2 = P({ p: [-0.12, 0.72, 0], lean: 46, cy: 30, py: -14, fL: [0.3, 0, -0.14], hR: [0.06, -0.3, -0.14], eR: [0, -1, -0.3], hL: [0.18, -0.1, 0.16] });
// </lutas-rev>

const LIMB = { haL: 'armL', elL: 'armL', haR: 'armR', elR: 'armR', anL: 'legL', knL: 'legL', anR: 'legR', knR: 'legR' };
const T = (id, sport, cat, n, sub, frames, steps, furos, opts = {}) => ({ id, sport, cat, n, sub, frames, steps, furos, still: !!opts.still, props: opts.props, body: opts.body, partner: opts.partner || null, gloves: opts.gloves ?? true, cam: opts.cam ?? 22, ox: opts.ox ?? 0, tilt: opts.tilt ?? 0, zoom: opts.zoom ?? 1,
  act: [...new Set(frames.map(f => LIMB[f.fx]).filter(Boolean))].flatMap(x => x.startsWith('leg') ? [x, 'foot' + x.slice(3)] : [x]) });
const SC = ['boxe', 'muaythai', 'mma'];

export const TECHNIQUES = [
  // ===== SOCOS =====
  T('jab', SC, 'Socos', 'Jab', 'O golpe mais usado: mede distância e abre caminho.',
    [F(G, 520, 0), F(JAB, 150, 1, { e: 'snap', fx: 'haL', hit: true }), F(JAB, 90, 2, { hi: ['shL'] }), F(G, 230, 3)],
    ['Guarda: queixo baixo, mãos no rosto, peso no meio.', 'A mão da frente sai reta e gira o punho no fim.', 'O ombro da frente sobe e protege o queixo.', 'Volta pelo mesmo caminho, rápido, pra guarda.'],
    ['Baixar a mão de trás quando o jab sai.', 'Puxar o braço pra trás antes de soltar (avisa o golpe).', 'Voltar devagar ou por baixo, deixando o rosto aberto.']),
  T('jabcorpo', SC, 'Socos', 'Jab no corpo', 'Troca de nível: desce com as pernas e acerta a linha da cintura.',
    [F(G, 500, 0), F(P({ p: [0.06, 0.74, 0], lean: 22 }), 200, 0, { hi: ['knL', 'knR'] }), F(BODYJAB, 150, 1, { e: 'snap', fx: 'haL', hit: true }), F(BODYJAB, 100, 2), F(G, 320, 3)],
    ['Dobre os joelhos: o nível muda pelas pernas, não pela coluna.', 'O jab sai reto na altura do plexo.', 'A mão de trás fica no rosto (é quando chega o contra-golpe).', 'Suba já em guarda.'],
    ['Abaixar só o tronco, olhando pro chão.', 'Ficar embaixo depois do golpe.', 'Soltar sem a cabeça fora da linha central.']),
  T('direto', SC, 'Socos', 'Direto', 'O soco de força: nasce no pé de trás.',
    [F(G, 480, 0), F(CROSS_LOAD, 140, 0, { e: 'load' }), F(CROSS, 170, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['anR', 'pel'] }), F(CROSS, 110, 2), F(G, 300, 3)],
    ['Da guarda, gire o pé de trás (o calcanhar sobe).', 'O quadril gira pra frente e leva o ombro junto.', 'O braço só termina o movimento: mão reta até o alvo.', 'A mão da frente fica no rosto. Volta pra guarda.'],
    ['Soco só de braço, sem girar o pé e o quadril.', 'Inclinar o corpo além do joelho da frente.', 'Abrir o cotovelo (vira um soco "de lado").']),
  T('gancho', SC, 'Socos', 'Cruzado', 'Curto e em arco: a força vem da rotação.',
    [F(G, 480, 0), F(HOOK_LOAD, 170, 0, { e: 'load' }), F(HOOK_MID, 90, 1, { e: 'lin', fx: 'haL', hi: ['pel', 'anL'] }), F(HOOK, 110, 2, { e: 'snap', fx: 'haL', hit: true }), F(HOOK, 110, 3), F(G, 320, 3)],
    ['Peso levemente na perna da frente.', 'Gire o pé e o quadril da frente pra dentro.', 'Braço travado em ~90°, cotovelo na altura do punho.', 'O punho segue o giro do tronco e volta pro rosto.'],
    ['Abrir o braço pra "carregar" o golpe (o adversário vê).', 'Girar só o braço, sem o pé da frente.', 'Deixar a mão de trás cair durante o giro.'], { cam: 76, tilt: 22, zoom: 1.15 }),
  T('uppercut5', SC, 'Socos', 'Uppercut', 'De baixo pra cima: rápido, escondido e perfeito de perto.',
    [F(G, 450, 0), F(UP5_DIP, 250, 0, { e: 'load', hi: ['knL'] }), F(UP5_DIP, 110, 1, { hi: ['haL'] }), F(UP5, 180, 2, { e: 'snap', fx: 'haL', hit: true }), F(UP5, 190, 3), F(G, 320, 3)],
    ['Desça um pouco o peso sobre a perna da frente.', 'O punho desce curto, palma pra cima, cotovelo colado.', 'Gire o quadril da frente e empurre com a perna: o punho sobe.', 'Acerta o queixo e volta pra guarda.'],
    ['Abrir o cotovelo pra fora.', 'Perder a mão de trás do rosto.', 'Subir na ponta dos pés.'], { cam: 8 }),
  T('overhand', ['boxe', 'mma'], 'Socos', 'Cruzado por cima (overhand)', 'Por cima da guarda: arco alto, corpo cai junto.',
    [F(G, 480, 0), F(OVR_UP, 200, 0, { e: 'load', fx: 'haR' }), F(OVR_TOP, 130, 1, { e: 'lin', fx: 'haR' }), F(OVR, 130, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(OVR, 140, 2, { hi: ['pel'] }), F(G, 400, 3)],
    ['Troque levemente de nível, cabeça fora da linha.', 'A mão de trás faz um arco por cima, como um laço.', 'O peso do corpo vai junto pra frente.', 'Volte rápido pra guarda: é golpe de risco.'],
    ['Lançar de muito longe.', 'Cabeça no centro, sem esquiva.', 'Ficar caído pra frente depois do golpe.'], { cam: 28, tilt: 12, zoom: 1.05 }),
  // ===== DEFESA =====
  T('bloqueio', SC, 'Defesa', 'Bloqueio (guarda alta)', 'A defesa mais simples: luvas na testa, cotovelos fechados.',
    [F(G, 480, 0), F(BLOCK, 160, 0, { e: 'snap', hi: ['haL', 'haR'] }), F(BLOCK, 380, 1, { hi: ['elL', 'elR'] }), F(G, 300, 2)],
    ['Luvas sobem até a testa, antebraços na frente do rosto.', 'Cotovelos colados protegem as costelas.', 'Queixo baixo, olhos abertos; responda logo depois.'],
    ['Fechar os olhos e esperar.', 'Ficar só na guarda alta (vira saco de pancada).', 'Abrir os cotovelos.']),
  T('aparada', ['boxe', 'mma'], 'Defesa', 'Aparada (parry)', 'Desvia o jab com um tapinha da mão de trás.',
    [F(G, 520, 0), F(PARRY, 110, 0, { e: 'snap', fx: 'haR', hi: ['haR'] }), F(PARRY, 90, 1), F(G, 200, 2), F(CROSS, 170, 3, { e: 'snap', fx: 'haR', hit: true }), F(G, 300, 3)],
    ['Espere o jab chegar perto.', 'A mão de trás dá um tapa curto pra dentro, desviando o soco.', 'Não persiga a mão do adversário: movimento curto.', 'Responda com o direto na hora.'],
    ['Abrir muito a mão (abre o rosto).', 'Aparar cedo demais.', 'Aparar e não contra-atacar.'], { cam: 50 }),
  T('esquiva', SC, 'Defesa', 'Esquiva', 'Sair da linha do soco sem perder a posição.',
    [F(G, 480, 0), F(SLIPO, 200, 0, { e: 'snap', hi: ['head'] }), F(SLIPO, 260, 1, { hi: ['anL', 'pel'] }), F(G, 240, 2), F(SLIPI, 200, 0, { e: 'snap', hi: ['head'] }), F(SLIPI, 240, 1, { hi: ['anR', 'pel'] }), F(G, 300, 3)],
    ['Veja o soco vindo, mãos no rosto.', 'Gire o pé e o quadril: o ombro vai pra trás e a cabeça sai pra fora do soco.', 'O tronco não tomba pro lado; o giro é que tira a cabeça da linha.', 'Volte já armado pra contra-atacar.'],
    ['Esquivar só com o pescoço.', 'Inclinar o tronco pro lado em vez de girar.', 'Esquivar demais e perder o equilíbrio.'], { cam: 70 }),
  T('pendulo', ['boxe', 'mma'], 'Defesa', 'Pêndulo', 'Passar por baixo do gancho em "U".',
    [F(G, 450, 0), F(BOBA, 260, 0, { hi: ['knL', 'knR'], fx: 'head', pfx: 'haL' }), F(BOBB, 220, 1, { e: 'lin', fx: 'head', pfx: 'haL' }), F(BOBC, 240, 2, { fx: 'head', pfx: 'haL' }), F(G, 320, 3)],
    ['Dobre os joelhos: desça com as pernas, não com as costas.', 'Passe a cabeça por baixo do golpe, desenhando um "U".', 'Mãos no rosto o tempo todo.', 'Suba do outro lado, já em posição de bater.'],
    ['Curvar a coluna e olhar pro chão.', 'Descer demais (fica lento pra voltar).', 'Baixar as mãos.'], { cam: 72 }),
  T('recuo', ['boxe'], 'Defesa', 'Recuo e contra (pull counter)', 'Tira a cabeça pra trás e devolve com o direto.',
    [F(G, 480, 0), F(PULL, 180, 0, { e: 'snap', hi: ['head'] }), F(PULL, 120, 1, { hi: ['anR'] }), F(CROSS, 170, 2, { e: 'snap', fx: 'haR', hit: true }), F(G, 300, 3)],
    ['Leia o jab.', 'Desloque o peso pra perna de trás, tirando a cabeça do alcance.', 'Os pés não saem do lugar.', 'Volte com o direto enquanto o braço dele recolhe.'],
    ['Inclinar pra trás só com a cintura.', 'Levantar o queixo.', 'Recuar sem contra-atacar.']),
  T('pivo', ['boxe', 'muaythai', 'mma'], 'Defesa', 'Pivô', 'Girar sobre um pé pra sair do canto. Funciona nos dois pés.',
    [F(G, 520, 0, { hi: ['anL'] }), F(pivot(-35), 260, 1, { fx: 'anR', hi: ['anL'] }), F(pivot(-70), 280, 1, { fx: 'anR' }), F(pivot(-70), 360, 2), F(pivot(-70), 300, 3), F(G, 600, 3)],
    ['Peso na ponta do pé da frente (dá pra fazer também girando no pé de trás).', 'O outro pé varre o chão em arco, longe do pé que gira.', 'O corpo gira junto, guarda sempre fechada.', 'Agora você está de frente pro lado dele, não pras cordas.'],
    ['Cruzar os pés.', 'Girar com o peso no calcanhar.', 'Baixar as mãos durante o giro.'], { cam: 30, tilt: 38, zoom: 0.95, props: PRINTS(G, pivot(-70)) }),
  // ===== CHUTES =====
  T('chute', ['muaythai', 'mma'], 'Chutes', 'Chute de direita', 'O golpe símbolo do muay thai: a canela é o taco.',
    [F(G, 450, 0), F(KICK_STEP, 160, 0, { hi: ['anL'] }), F(KICK_CH, 150, 1, { e: 'lin', fx: 'anR', hi: ['pel'] }), F(KICK, 140, 2, { e: 'snap', fx: 'anR', hit: true }), F(KICK, 130, 3, { hi: ['haR'] }), F(KICK_CH, 220, 3), F(G, 320, 3)],
    ['Passo curto pra fora com o pé da frente.', 'Gire nesse pé (o calcanhar aponta pro alvo) e jogue o quadril.', 'A perna vem como um taco: acerta com a canela.', 'O braço de trás desce pra equilibrar; o da frente protege o rosto.'],
    ['Não girar o pé de apoio (trava o quadril e força o joelho).', 'Acertar com o peito do pé.', 'Dobrar e "estalar" a perna em vez de passar o quadril.'], { cam: 8 }),
  T('chutebaixo', ['muaythai', 'mma'], 'Chutes', 'Chute baixo (low kick)', 'Na coxa do adversário: tira a base dele aos poucos.',
    [F(G, 450, 0), F(KICK_STEP, 150, 0, { hi: ['anL'] }), F(P({ fR: [0.2, 0.32, 0.05], kR: [0.4, 0.8, -0.3], py: 25, cy: 10 }, KICK_STEP), 130, 1, { e: 'lin', fx: 'anR' }), F(LOWKICK, 130, 2, { e: 'snap', fx: 'anR', hit: true }), F(LOWKICK, 110, 3), F(G, 360, 3)],
    ['Passo pra fora com o pé da frente.', 'Gire o quadril e desça a canela na coxa dele, levemente de cima pra baixo.', 'Mão da frente no rosto: ele pode devolver um soco.', 'Volte pra base.'],
    ['Chutar sem preparar (com socos antes fica mais fácil acertar).', 'Acertar com o pé no joelho (machuca você).', 'Chutar de longe demais.'], { cam: 10 }),
  T('chuteesq', ['muaythai', 'mma'], 'Chutes', 'Chute de esquerda (troca de base)', 'Troca os pés rápido e chuta com a perna da frente.',
    [F(G, 450, 0, { hi: ['anL'] }), F(SW_AIR, 110, 0, { e: 'snap', fx: 'anL', hi: ['anL', 'anR'] }), F(G_S, 110, 0, { hi: ['anR'] }), F(SWK_CH, 150, 1, { e: 'lin', fx: 'anL', hi: ['pel'] }), F(SWK, 140, 2, { e: 'snap', fx: 'anL', hit: true }), F(SWK, 120, 2), F(SWK_CH, 220, 3), F(G_S, 260, 3), F(G, 380, 3)],
    ['Pulinho curto: o pé esquerdo vai pra trás e o direito pra frente.', 'Agora a esquerda ficou atrás: gire no pé direito e jogue o quadril.', 'A canela esquerda acerta o corpo (fígado do lado dele).', 'Volte pra guarda normal.'],
    ['Troca de base lenta (avisa o chute).', 'Chutar sem girar o pé de apoio.', 'Baixar as duas mãos.'], { cam: 15 }),
  T('teep', ['muaythai', 'mma'], 'Chutes', 'Teep (chute frontal)', 'O "jab" das pernas: empurra e controla a distância.',
    [F(G, 450, 0), F(TEEP_CH, 190, 0, { hi: ['knL'] }), F(TEEP, 150, 1, { e: 'snap', fx: 'anL', hit: true, hi: ['pel'] }), F(TEEP, 140, 2, { hi: ['shL'] }), F(TEEP_CH, 180, 3), F(G, 300, 3)],
    ['Levante o joelho da frente bem alto.', 'Empurre com a sola do pé, estendendo o quadril pra frente.', 'O tronco inclina um pouco pra trás pra equilibrar.', 'Recolha o joelho e pise de volta na base.'],
    ['Chutar com a perna esticada desde o início (sem levantar o joelho).', 'Inclinar pra trás demais e sair da base.', 'Baixar as mãos.'], { cam: 5 }),
  // ===== JOELHOS E COTOVELOS =====
  T('joelhada', ['muaythai', 'mma'], 'Joelhos e cotovelos', 'Joelhada reta', 'No clinch ou na entrada: o quadril faz o golpe.',
    [F(G, 400, 0), F(CLINCH, 230, 0, { hi: ['haL', 'haR'] }), F(KNEE, 170, 1, { e: 'snap', fx: 'knR', hit: true, hi: ['pel'] }), F(KNEE, 120, 2), F(CLINCH, 220, 3), F(G, 300, 3)],
    ['Mãos atrás da cabeça do adversário (clinch).', 'Puxe com os braços enquanto o quadril vai pra frente.', 'O joelho sobe reto, ponta do pé pra baixo.', 'Volte pra base, pronto pra outra.'],
    ['Inclinar pra frente e "dar" o joelho só com a perna.', 'Soltar o clinch na hora do golpe.', 'Ficar na ponta do pé de apoio sem equilíbrio.']),
  T('joelhadadiag', ['muaythai'], 'Joelhos e cotovelos', 'Joelhada diagonal (no clinch)', 'Entra pelo lado, nas costelas.',
    [F(G, 400, 0), F(CLINCH, 230, 0, { hi: ['haL', 'haR'] }), F(KNEE_D_MID, 160, 1, { e: 'lin', fx: 'knR', hi: ['pel'] }), F(KNEE_D, 150, 2, { e: 'snap', fx: 'knR', hit: true }), F(KNEE_D, 200, 2), F(CLINCH, 220, 3), F(G, 300, 3)],
    ['Clinch firme, puxando a cabeça dele pro lado oposto.', 'Gire o quadril e traga o joelho em diagonal.', 'Acerte as costelas com a ponta do joelho.', 'Alterne os lados.'],
    ['Abrir o joelho demais (vira empurrão).', 'Soltar o pescoço dele.', 'Ficar parado depois da joelhada.'], { cam: 76, tilt: 22, zoom: 1.1 }),
  T('cotovelada', ['muaythai', 'mma'], 'Joelhos e cotovelos', 'Cotovelada horizontal', 'Curta, de perto, como um gancho.',
    [F(G, 450, 0), F(P({ cy: -55 }), 140, 0, { e: 'load' }), F(ELBOW_MID, 110, 1, { e: 'lin', fx: 'elR', hi: ['anR'] }), F(ELBOW, 140, 2, { e: 'snap', fx: 'elR', hit: true, hi: ['pel'] }), F(ELBOW, 200, 2, { hi: ['elR'] }), F(G, 320, 3)],
    ['Bem perto do adversário.', 'Gire o pé de trás e o quadril, como num gancho.', 'A ponta do cotovelo passa na altura da sobrancelha dele.', 'A outra mão protege o rosto.'],
    ['Usar de longe.', 'Abrir o braço (vira tapa).', 'Esquecer a guarda da outra mão.'], { cam: 76, tilt: 22, zoom: 1.15 }),
  T('cotoveladasobe', ['muaythai'], 'Joelhos e cotovelos', 'Cotovelada ascendente', 'De baixo pra cima, por dentro da guarda.',
    [F(G, 450, 0), F(ELBOW_UP_DIP, 220, 0, { e: 'load', hi: ['knL', 'knR'] }), F(ELB_UP, 160, 1, { e: 'snap', fx: 'elR', hit: true }), F(ELB_UP, 160, 2), F(G, 340, 3)],
    ['Dobre os joelhos.', 'Empurre o chão e suba o cotovelo por dentro, na linha do queixo.', 'A mão passa do lado da sua orelha.', 'Volte pra guarda.'],
    ['Subir de longe.', 'Abrir o cotovelo pro lado.', 'Ficar com o rosto aberto embaixo.'], { cam: 38, tilt: 6 }),
  T('checar', ['muaythai', 'mma'], 'Defesa', 'Checar o chute', 'Bloqueia o chute baixo com a canela.',
    [F(G, 480, 0), F(CHECK, 170, 0, { e: 'snap', hi: ['knL'] }), F(CHECK, 360, 1, { hi: ['anL'] }), F(G, 220, 2), F(JAB, 150, 3, { e: 'snap', fx: 'haL', hit: true }), F(G, 260, 3)],
    ['Leia o chute vindo na sua perna da frente.', 'Levante o joelho e vire a canela pra fora, encontrando o chute.', 'Guarda alta: pode vir soco junto.', 'Pise e devolva na hora.'],
    ['Checar com a perna mole (dói igual).', 'Levantar a perna tarde.', 'Baixar a guarda ao checar.'], { cam: 35 }),
  // ===== QUEDAS =====
  T('double', ['mma', 'jiu'], 'Quedas', 'Queda de duas pernas (double leg)', 'Troca de nível, entra fundo e empurra.',
    [F(G, 450, 0), F(LEVEL, 220, 0, { hi: ['knL', 'knR'] }), F(SHOT, 230, 1, { e: 'snap', fx: 'pel', hi: ['knL'] }), F(DL_GRAB, 260, 2, { hi: ['haL', 'haR'] }), F(DL_LIFT, 320, 3, { fx: 'pel', hi: ['pel'] }), F(DRIVE, 260, 3, { fx: 'pel' }), F(DL_TOP, 380, 3, { e: 'inout', hit: true }), F(DL_TOP, 560, 3), F(G, 1, 0)],
    ['Troque de nível com as pernas, costas retas, olhando pra frente.', 'Passo fundo entre os pés dele; o joelho da frente quase encosta no chão.', 'Abrace as duas pernas atrás dos joelhos, juntando uma na outra, cabeça colada no lado dele.', 'Levante o joelho e o quadril, tirando os pés dele do chão: ele cai de costas.'],
    ['Abaixar a cabeça e olhar pro chão.', 'Entrar de longe (dá tempo de ele fazer sprawl).', 'Parar no meio: a queda é um movimento contínuo.'], { cam: 12, ox: -25 }),
  T('sprawl', ['mma', 'jiu'], 'Quedas', 'Sprawl', 'A defesa de queda: tira as pernas e cai com o quadril.',
    [F(G, 450, 0), F(G, 260, 0, { hi: ['pel'] }), F(SPR2, 240, 1, { e: 'snap', fx: 'anR', hi: ['anL', 'anR'] }), F(SPR2, 420, 2, { hi: ['pel'] }), F(SPR_UP2, 320, 3), F(SPR_UP2, 260, 3), F(G, 400, 3)],
    ['Ele abaixa e entra nas suas pernas.', 'Jogue as pernas pra trás, bem abertas, longe das mãos dele.', 'Afunde o quadril nas costas dele e empurre a cabeça pra baixo.', 'Levante e volte pra base antes dele.'],
    ['Cair de joelhos (ele termina a queda).', 'Quadril alto: o peso não chega nele.', 'Demorar pra reagir.'], { cam: 10, ox: 70 }),
  // ===== CHÃO =====
  T('ponte', ['jiu', 'mma'], 'Chão', 'Ponte (upa)', 'O motor de toda fuga por baixo.',
    [F(LIE, 520, 0), F(BRIDGE, 240, 1, { e: 'snap', fx: 'pel', hi: ['pel', 'anL', 'anR'] }), F(BRIDGE, 320, 2, { hi: ['shL', 'shR'] }), F(LIE, 420, 3)],
    ['Deitado, pés plantados perto do quadril.', 'Empurre o chão com os pés e jogue o quadril pro teto.', 'O peso vai pros ombros (nunca pro pescoço).', 'Desça controlando.'],
    ['Pés longe do quadril: a ponte perde força.', 'Empurrar com o pescoço.', 'Fazer devagar: a ponte é explosiva.'], { gloves: false, cam: 25, ox: 15, zoom: 1.3 }),
  T('fuga', ['jiu', 'mma'], 'Chão', 'Fuga de quadril', 'Criar espaço por baixo e recuperar a guarda.',
    [F(FU0, 520, 0, { hi: ['haL', 'haR'] }), F(FU1, 300, 1, { hi: ['anL', 'anR'] }), F(FU2, 340, 2, { fx: 'pel', hi: ['pel', 'haL', 'haR'] }), F(FU3, 300, 3, { hi: ['knR'] }), F(FU3, 420, 3), F(FU0, 520, 0)],
    ['Ele está nos 100 kg: mãos fazendo moldura no pescoço e no ombro dele.', 'Pés plantados: vire de lado, de frente pra ele, apoiado no ombro.', 'Leve o quadril pra trás enquanto as mãos empurram ("moldura").', 'Recolha o joelho pro espaço que abriu.'],
    ['Ficar reto de costas (o quadril não sai).', 'Empurrar com os braços esticados sem mover o quadril.', 'Esquecer de colocar o joelho no espaço.'], { gloves: false, cam: 30, ox: 25, zoom: 1.3 }),
  T('levantada', ['jiu', 'mma'], 'Chão', 'Levantada técnica', 'Levantar do chão sem se expor.',
    [F(SIT, 520, 0, { hi: ['haR'] }), F(STAND1, 300, 1, { fx: 'anR', hi: ['haR', 'anL'] }), F(STAND1, 200, 2), F(STAND2, 340, 3), F(STAND2, 400, 3)],
    ['Sentado, mão de trás apoiada no chão atrás de você, outra mão protegendo o rosto.', 'Pé da frente plantado, levante o quadril apoiado na mão e no pé.', 'A perna de baixo passa por trás, entre a mão e o pé.', 'Já levanta em guarda, recuando.'],
    ['Levantar de frente, de cabeça baixa.', 'Tirar a mão do chão cedo demais.', 'Levantar perto do adversário.'], { gloves: false, cam: 18, zoom: 1.3 })
,
  // ===== JIU-JITSU: GUARDA, PASSAGEM, RASPAGEM, FINALIZAÇÃO =====
  T('upa', ['jiu', 'mma'], 'Chão', 'Upa (fuga da montada)', 'Prende um braço e o pé dele, faz ponte por cima do ombro e rola.',
    [F(UPM0, 480, 0), F(UPM1, 360, 0), F(UPM2, 320, 1, { fx: 'anL' }), F(UPM3, 280, 2, { e: 'snap', fx: 'pel' }), F(UPM4, 320, 3, { fx: 'pel' }), F(UPM5, 360, 3, { hit: true }), F(UPM5, 620, 3), F(UPM0, 1, 0)],
    ['Prenda o braço dele junto ao seu peito (as duas mãos no mesmo braço).', 'Com o pé do mesmo lado, prenda o pé dele por fora.', 'Ponte explosiva por cima do ombro do lado preso: ele não tem braço nem pé pra apoiar.', 'Role junto e caia dentro da guarda dele, postura alta.'],
    ['Ponte reta pra cima (sem direção, ele só se equilibra).', 'Prender o braço sem prender o pé do mesmo lado.', 'Esperar ele subir a montada no peito.'], { gloves: false, cam: 28, ox: 15, zoom: 1.3 }),
  T('basecombate', ['jiu'], 'Guarda e passagem', 'Postura na guarda (base de combate)', 'A base pra não ser raspado nem finalizado dentro da guarda.',
    [F(KNEEL_D, 520, 0, { hi: ['knL', 'knR'] }), F(CBASE_D, 300, 1, { fx: 'anL', hi: ['anL'] }), F(CBASE_D, 260, 2, { hi: ['pel'] }), F(CBASE_PD, 260, 2, { e: 'snap', hi: ['haL', 'haR'] }), F(CBASE_PD, 500, 3, { hi: ['head'] }), F(KNEEL_D, 500, 0)],
    ['Dentro da guarda, de joelhos: mãos no quadril ou na faixa dele.', 'Suba um pé ao lado do quadril dele (base de combate), o outro joelho fica no chão.', 'Coluna reta, cabeça alta, cotovelos fechados.', 'Empurre o quadril dele pra baixo com as mãos: é daqui que você abre a guarda.'],
    ['Coluna curvada e cabeça baixa (vira presa pro triângulo e pra guilhotina).', 'Mãos no peito dele (braço fica fácil de pegar).', 'Joelhos colados um no outro (base estreita, raspagem fácil).'], { gloves: false, cam: 40 }),
  T('toreando', ['jiu', 'mma'], 'Guarda e passagem', 'Passagem toreando', 'Agarra as calças, joga as pernas pro lado e passa pela lateral.',
    [F(TORD0, 520, 0), F(TORD0, 200, 1), F(TORD1, 300, 1, { e: 'snap', fx: 'haL' }), F(TORD2, 380, 2, { fx: 'pel' }), F(TORD3, 380, 3, { e: 'inout', hit: true }), F(TORD3, 600, 3), F(TORD0, 1, 0)],
    ['Em pé, quadril baixo e longe dos pés dele; pegue as calças na altura do joelho.', 'Empurre as duas pernas dele pro chão, pra um lado, com força.', 'Circule rápido pro lado oposto, passando pela linha das pernas.', 'Desça o peito no lado dele e estabilize nos 100 kg.'],
    ['Ficar parado em frente às pernas (ele recompõe a guarda).', 'Quadril alto e perto (ele puxa você pra guarda).', 'Soltar as pernas antes de cravar o peso no lado.'], { gloves: false, cam: 55 }),
  T('tesoura', ['jiu'], 'Guarda e passagem', 'Raspagem de tesoura', 'Canela atravessada na barriga dele, a perna de baixo corta a base.',
    [F(GB0, 480, 0), F(TSD1, 400, 0), F(TSD1, 260, 1), F(TSD2, 280, 2, { e: 'snap', fx: 'anL' }), F(TSD2B, 360, 3, { e: 'inout', fx: 'pel' }), F(TSD3, 320, 3, { hit: true }), F(TSD3, 620, 3), F(GB0, 1, 0)],
    ['Na guarda, gola numa mão e manga na outra; vire de lado.', 'A canela de cima atravessa a barriga dele; a perna de baixo fica no chão, atrás do joelho dele.', 'Puxe a gola e a manga enquanto as pernas fecham como tesoura: a de cima empurra, a de baixo varre.', 'Ele cai de costas e você sobe junto pra montada.'],
    ['Ficar de costas reto (a tesoura não tem força).', 'Não puxar com as mãos: as pernas sozinhas não derrubam.', 'Raspar e ficar deitado, sem subir junto.'], { gloves: false, cam: 30, ox: 15, zoom: 1.3 }),
  T('triangulo', ['jiu', 'mma'], 'Guarda e passagem', 'Triângulo', 'Uma perna por cima do ombro, fecha o "4" e puxa a cabeça.',
    [F(GB0, 520, 0), F(TRD0, 380, 0), F(TRD1, 360, 1, { fx: 'anL' }), F(TRD2, 340, 2, { e: 'snap', fx: 'anR' }), F(TRD2, 300, 3, { hit: true }), F(TRD2, 420, 3), F(GB0, 640, 0)],
    ['Da guarda, controle um braço dele pra dentro e o outro pra fora.', 'Suba o quadril e passe a perna por cima do ombro dele, atrás do pescoço.', 'Feche o "4": o pé de cima trava atrás do seu próprio joelho.', 'Puxe a cabeça dele, aperte os joelhos e ajuste o ângulo virando o quadril.'],
    ['Deixar os dois braços dele do mesmo lado (não é triângulo, é só guarda).', 'Ficar reto de frente pra ele (corte o ângulo virando o quadril).', 'Esquecer de puxar a cabeça (ele posta e escapa).'], { gloves: false, cam: 30, ox: 15, zoom: 1.3 }),
  // ===== NOVAS (v3.31): karatê, movimentação, chute alto, clinch, single leg, armlock =====
  T('kizami', ['karate'], 'Socos', 'Kizami-zuki', 'O soco da mão da frente com deslize: rápido, pra marcar ponto.',
    [F(KA, 500, 0), F(KZ1, 170, 1, { fx: 'anL', hi: ['anL'] }), F(KZ2, 120, 1, { e: 'snap', fx: 'haL', hit: true }), F(KZ3, 160, 2, { fx: 'anR', hi: ['anR'] }), F(KZ4, 200, 3, { fx: 'anR', hi: ['anR'] }), F(KA, 260, 3, { fx: 'anL' })],
    ['Kamae: de lado, mão da frente na altura do peito.', 'O pé da frente desliza rente ao chão e o soco sai junto, reto.', 'O pé de trás desliza atrás e recupera a base.', 'Volta deslizando: primeiro o pé de trás, depois o da frente.'],
    ['Soltar o soco depois do passo (chega atrasado).', 'Puxar o braço pra trás antes (avisa o golpe).', 'Ficar parado na frente depois de pontuar.'], { gloves: false, cam: 30, tilt: 22, props: PRINTS(KA) }),
  T('gyaku', ['karate'], 'Socos', 'Gyaku-zuki', 'O soco reverso: a mão de trás, com a força do quadril.',
    [F(KA, 480, 0), F(GYA_L, 150, 0, { e: 'load' }), F(GYA, 160, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['pel', 'anR'] }), F(GYA, 140, 2, { hi: ['haL'] }), F(KA, 380, 3)],
    ['Da kamae, o quadril começa o giro.', 'O pé de trás empurra o chão e o quadril fica de frente.', 'A mão de trás sai reta e a da frente puxa pra cintura (hikite).', 'Volta pra kamae protegendo o rosto.'],
    ['Soco só de braço, sem girar o quadril.', 'Inclinar o tronco pra frente.', 'Deixar a mão da frente caída sem voltar pra guarda.'], { gloves: false, cam: 16 }),
  T('maegeri', ['karate'], 'Chutes', 'Mae-geri', 'O chute frontal: sobe o joelho e estica, acertando com a planta do pé.',
    [F(KA, 460, 0), F(MAE_CH, 200, 0, { hi: ['knR'] }), F(MAE, 150, 1, { e: 'snap', fx: 'anR', hit: true }), F(MAE, 120, 2), F(MAE_CH, 180, 3), F(KA, 320, 3)],
    ['Sobe o joelho de trás bem alto, apontando pro alvo.', 'Estica a perna e empurra o quadril pra frente.', 'Acerta com a planta do pé (dedos puxados pra cima).', 'Recolhe o joelho antes de pisar.'],
    ['Chutar com a perna esticada desde o chão.', 'Acertar com os dedos esticados (machuca).', 'Largar a perna sem recolher.'], { gloves: false, cam: 6 }),
  T('mawashigeri', ['karate'], 'Chutes', 'Mawashi-geri jodan', 'O chute circular na cabeça: joelho alto e estala com o peito do pé.',
    [F(KA, 460, 0), F(MAW_CH, 200, 0, { e: 'lin', hi: ['knR', 'anL'] }), F(MAW, 150, 1, { e: 'snap', fx: 'anR', hit: true }), F(MAW, 120, 2, { hi: ['pel'] }), F(MAW_CH, 200, 3), F(KA, 340, 3)],
    ['Sobe o joelho de trás de lado, bem alto.', 'Gira o pé de apoio: o calcanhar aponta pro alvo.', 'Estala a perna e acerta com o peito do pé, na cabeça.', 'Recolhe pelo mesmo caminho e volta pra kamae.'],
    ['Não girar o pé de apoio (trava o quadril).', 'Baixar as mãos durante o chute.', 'Empurrar em vez de estalar e recolher.'], { gloves: false, cam: 8 }),
  T('yokogeri', ['karate'], 'Chutes', 'Yoko-geri', 'O chute lateral: o calcanhar empurra em linha reta.',
    [F(KA, 460, 0), F(YOK_CH, 220, 0, { hi: ['knL'] }), F(YOK, 160, 1, { e: 'snap', fx: 'anL', hit: true }), F(YOK, 130, 2), F(YOK_CH, 200, 3), F(KA, 340, 3)],
    ['Fica bem de lado e sobe o joelho da frente na frente do peito.', 'Gira o pé de apoio pra trás.', 'Empurra o calcanhar reto até o alvo, tronco inclina pra equilibrar.', 'Recolhe o joelho e pisa de volta.'],
    ['Chutar de frente (vira um mae-geri torto).', 'Acertar com a ponta do pé.', 'Cair pra trás depois do chute.'], { gloves: false, cam: 4 }),
  T('ageuke', ['karate'], 'Defesa', 'Age-uke (defesa alta)', 'O antebraço sobe e desvia o golpe acima da cabeça.',
    [F(KA, 480, 0), F(AGE0, 200, 0, { hi: ['haL'] }), F(AGE, 170, 1, { e: 'snap', fx: 'haL', hi: ['elL'] }), F(AGE, 300, 2), F(KA, 420, 3)],
    ['Da guarda, o braço que defende começa perto do quadril.', 'Sobe girando o antebraço até acima da testa.', 'O cotovelo fica um pouco à frente da cabeça, inclinado.', 'A outra mão puxa pra cintura e já prepara o contra-ataque.'],
    ['Bloquear em cima da cabeça, sem inclinação (o golpe escorrega pro rosto).', 'Levantar o ombro junto.', 'Esquecer de contra-atacar.'], { gloves: false, cam: 40 }),
  T('gedanbarai', ['karate'], 'Defesa', 'Gedan-barai (defesa baixa)', 'Varre pra baixo e pra fora o chute ou soco baixo.',
    [F(KA, 480, 0), F(GED0, 200, 0, { hi: ['haL'] }), F(GED, 170, 1, { e: 'snap', fx: 'haL' }), F(GED, 280, 2), F(KA, 420, 3)],
    ['A mão que defende começa perto da orelha oposta.', 'Desce em diagonal, varrendo pra fora.', 'Termina acima do joelho da frente, braço quase esticado.', 'Volta pra guarda.'],
    ['Defender só com a mão, sem o antebraço.', 'Abaixar o tronco junto.', 'Varrer pra dentro, trazendo o golpe pro corpo.'], { gloves: false, cam: 30 }),
  T('tsugiashi', ['karate'], 'Movimentação', 'Deslize (tsugi-ashi)', 'Entrar e sair da distância sem cruzar os pés.',
    [F(KA, 480, 0), F(TS_F1, 200, 0, { hi: ['anL'] }), F(TS_F2, 220, 1, { hi: ['anR'] }), F(TS_F2, 200, 1), F(TS_B1, 220, 2, { hi: ['anR'] }), F(KA, 260, 3)],
    ['Kamae, peso na ponta dos pés.', 'O pé da frente desliza pra frente e o de trás acompanha a mesma distância.', 'Pra sair, o pé de trás recua primeiro e o da frente acompanha.', 'A base nunca diminui nem aumenta.'],
    ['Cruzar os pés.', 'Saltar alto (fica sem base no ar).', 'Mover o tronco antes das pernas.'], { gloves: false, cam: 14 }),
  T('ganchocorpo', SC, 'Socos', 'Cruzado no corpo (fígado)', 'O liver shot: desce com as pernas e acerta o fígado, no lado direito do adversário.',
    [F(G, 480, 0), F(BHOOK_LOAD, 260, 0, { e: 'load', hi: ['knL', 'knR'] }), F(BHOOK_ABRE, 150, 1, { e: 'lin', fx: 'haL' }), F(BHOOK, 150, 1, { e: 'snap', fx: 'haL', hit: true, hi: ['pel'] }), F(BHOOK, 220, 2), F(G, 420, 3), F(G, 500, 3)],
    ['Dobre os joelhos e incline pro lado da frente.', 'Gire o pé e o quadril, como no cruzado.', 'O soco entra em arco na altura da costela.', 'Sobe já em guarda, mão de trás no rosto.'],
    ['Abaixar só o tronco.', 'Abrir demais o braço (fica lento).', 'Ficar embaixo depois do golpe.'], { cam: 40 }),
  T('gazela', ['boxe'], 'Socos', 'Gazelle punch', 'O soco do Floyd Patterson: agacha fundo e explode pra cima com o cruzado da frente.',
    [F(G, 480, 0), F(GZ_LOW, 320, 0, { e: 'load', hi: ['knL', 'knR'] }), F(GZ_LOW, 160, 0), F(GZ_UP, 150, 1, { e: 'snap', fx: 'haL', hit: true, hi: ['knL', 'knR', 'pel'] }), F(GZ_UP, 150, 2), F(G, 380, 3)],
    ['Abaixe fundo dobrando os joelhos (muitas vezes depois de uma esquiva), guarda colada.', 'Empurre o chão com as duas pernas e avance: o corpo sobe junto com o soco.', 'O golpe sai em arco, entre o cruzado e o uppercut, na cabeça.', 'Caia de volta em base e guarda; se errar, fica exposto.'],
    ['Pular sem avançar (perde a força).', 'Abrir a guarda ao agachar.', 'Usar de longe: é golpe pra fechar a distância rápido.'], { cam: 76, tilt: 22 }),
  T('g_padrao', ['boxe'], 'Guardas', 'Guarda padrão', 'A base de todo boxeador: mão da frente na altura do queixo e um pouco à frente, mão de trás colada no queixo.',
    [F(G, 1400, 0), F(G, 1400, 0)], ['Mão da frente à frente do rosto, pronta pro jab; mão de trás no queixo; cotovelos protegendo a costela.', 'Protege: equilíbrio entre ataque e defesa, serve pra tudo.', 'Abre: nada em especial; é o ponto de partida das outras guardas.'],
    ['Mão de trás longe do queixo.', 'Cotovelos abertos (costela exposta).', 'Queixo pra cima.'], { cam: 98, tilt: 10, still: true }),
  T('g_alta', ['boxe'], 'Guardas', 'Guarda alta', 'Luvas na testa e cotovelos colados no corpo: um escudo na frente da cabeça.',
    [F(GU_ALTA, 1400, 0), F(GU_ALTA, 1400, 0)], ['Luvas na altura da testa, cotovelos fechados nas costelas, queixo pra baixo.', 'Protege: cabeça e costela contra sequências de socos.', 'Abre: o meio do corpo por baixo dos braços (uppercut); cansa os ombros e tira visão.'],
    ['Ficar parado só cobrindo.', 'Fechar os olhos atrás das luvas.'], { cam: 98, tilt: 10, still: true }),
  T('g_peek', ['boxe'], 'Guardas', 'Peek-a-boo', 'A guarda do Cus D’Amato e do Mike Tyson: tronco curvado, luvas coladas no queixo e cotovelos fechados no corpo.',
    [F(GU_PEEK, 700, 0), F(PEEK_E, 520, 0), F(GU_PEEK, 420, 0), F(PEEK_D, 520, 0), F(GU_PEEK, 420, 0)], ['Joelhos dobrados e tronco bem curvado pra frente; luvas coladas no queixo; cotovelos fechados na frente da barriga e da costela.', 'Protege: o queixo e o corpo ao mesmo tempo; ótima pra entrar curto, com muito movimento de cabeça.', 'Abre: difícil de usar de longe; sem movimento de cabeça vira alvo parado.'],
    ['Usar sem mexer a cabeça o tempo todo.', 'Ficar alto demais (perde o sentido da guarda).'], { cam: 60, tilt: 10 }),
  T('g_philly', ['boxe'], 'Guardas', 'Philly shell', 'Mão da frente baixa na barriga, ombro da frente protegendo o queixo, mão de trás no rosto (Floyd Mayweather).',
    [F(GU_PHILLY, 1400, 0), F(GU_PHILLY, 1400, 0)], ['Base mais de lado, braço da frente cruzando a barriga, ombro da frente levantado, mão de trás no queixo.', 'Protege: o ombro desvia o direto (rolagem de ombro) e deixa pronto pro contra-ataque.', 'Abre: o lado da mão baixa pra cruzados; leva muito tempo pra dominar.'],
    ['Copiar sem saber rolar o ombro.', 'Deixar o queixo fora da linha do ombro.'], { cam: 98, tilt: 10, still: true }),
  T('g_longa', ['boxe'], 'Guardas', 'Guarda longa', 'Braço da frente esticado medindo e travando o adversário, mão de trás no queixo.',
    [F(GU_LONGA, 1400, 0), F(GU_LONGA, 1400, 0)], ['Braço da frente esticado na direção do rosto ou do ombro dele, mão de trás no queixo.', 'Protege: controla a distância e atrapalha o adversário de entrar.', 'Abre: se ele passar do braço esticado, a cabeça fica exposta.'],
    ['Deixar o braço esticado parado (ele aprende a desviar).', 'Inclinar o corpo pra frente junto.'], { cam: 45, tilt: 10, still: true }),
  T('g_cruzada', ['boxe'], 'Guardas', 'Braços cruzados', 'O antebraço da frente cruza na frente do corpo e a mão de trás fica alta (Archie Moore, George Foreman).',
    [F(GU_CRUZ, 1400, 0), F(GU_CRUZ, 1400, 0)], ['Antebraço da frente na horizontal, na frente da barriga; mão de trás no queixo; cotovelos fechados.', 'Protege: o tronco fica bem coberto e dá pra aparar socos retos com os antebraços.', 'Abre: os lados da cabeça pra cruzados; o jab demora a sair.'],
    ['Cruzar alto demais e tapar a visão.', 'Ficar só na defesa.'], { cam: 98, tilt: 10, still: true }),
  T('g_baixa', ['boxe'], 'Guardas', 'Guarda baixa', 'Mão da frente solta perto do quadril, base mais de lado: velocidade e reflexo (Thomas Hearns, Roy Jones).',
    [F(GU_BAIXA, 1400, 0), F(GU_BAIXA, 1400, 0)], ['Base de lado, braço da frente relaxado embaixo, mão de trás no queixo; o jab sai de baixo, rápido.', 'Protege: pouco; a defesa vem da distância, dos pés e do reflexo.', 'Abre: a cabeça pra mão de trás do adversário; exige muita velocidade e leitura.'],
    ['Usar sem ter distância e reflexo treinados.', 'Baixar também a mão de trás.'], { cam: 98, tilt: 10, still: true }),
  T('gmt_alta', ['muaythai'], 'Guardas', 'Guarda alta tailandesa', 'A guarda clássica do muay thai: mãos altas e um pouco à frente, peso atrás.',
    [F(MT_ALTA, 1400, 0), F(MT_ALTA, 1400, 0)], ['Mãos na altura da testa e um pouco à frente, cotovelos abertos, base mais de frente, perna da frente leve pra checar chute.', 'Protege: chutes na cabeça e socos; deixa a perna pronta pra checar.', 'Abre: o meio do corpo pra joelhadas e chutes na linha da cintura.'],
    ['Ficar de lado como no boxe (não dá pra checar chute).', 'Abaixar a guarda ao chutar.'], { cam: 98, tilt: 10, still: true }),
  T('gmt_longa', ['muaythai'], 'Guardas', 'Guarda longa', 'Braço da frente esticado no rosto ou no ombro dele, mão de trás no queixo.',
    [F(MT_LONGA, 1400, 0), F(MT_LONGA, 1400, 0)], ['Braço da frente esticado tocando ou ameaçando o adversário; mão de trás no queixo.', 'Protege: mede a distância e atrapalha socos e cotoveladas.', 'Abre: se ele passar do braço, ou chutar por baixo do braço esticado.'],
    ['Braço duro e parado: ele puxa e entra.'], { cam: 5, tilt: 10, still: true }),
  T('gmt_fechada', ['muaythai'], 'Guardas', 'Guarda fechada', 'Antebraços colados na frente do rosto, cotovelos juntos.',
    [F(MT_FECHA, 1400, 0), F(MT_FECHA, 1400, 0)], ['Antebraços juntos na frente do rosto, cotovelos fechados, queixo baixo.', 'Protege: aguenta uma sequência de socos e cotoveladas de perto.', 'Abre: não vê os golpes e não contra-ataca; o corpo fica exposto a joelhadas.'],
    ['Ficar muito tempo nela.', 'Fechar os olhos.'], { cam: 98, tilt: 10, still: true }),
  T('passoL', ['boxe'], 'Movimentação', 'Passo em L', 'Contra quem entra reto: sai pro lado da mão de trás, gira a base e acerta o direto.',
    [F(G, 520, 0), F(LS1, 200, 0, { fx: 'anL', hi: ['anL'] }), F(LS2, 150, 1, { e: 'lin', fx: 'anR', hi: ['anR', 'anL'] }), F(LS3, 160, 1), F(LS4, 230, 2, { fx: 'anL', hi: ['anL', 'pel'] }), F(LS5, 160, 3, { e: 'snap', fx: 'haR', hit: true }), F(LS5, 200, 3), F(LS4, 260, 3), F(G, 360, 3)],
    ['Ele entra reto: o pé da frente recua até perto do de trás (sem arrastar, passo curto).', 'Quase junto, um pulinho leva o pé de trás pro lado (direita, na base destra); o quadril fica de frente. O desenho dos pés é um L.', 'O pé da frente volta pra frente girando a base pro adversário: ele passou reto e você está no ângulo.', 'Sai o direto pela lateral dele. Use fora da distância de soco; dentro dela fica sem base.'],
    ['Arrastar os pés: é um passo-pulinho rápido.', 'Ir longe demais pro lado (sai da distância do contra-ataque).', 'Baixar a guarda no movimento.', 'Esquecer de girar a base: fica de lado pra ele.'], { cam: 0, tilt: 68 }),
  T('passos', ['boxe', 'muaythai', 'karate'], 'Movimentação', 'Passos: entra, sai e lateral', 'O pé do lado pra onde você vai se move primeiro.',
    [F(G, 460, 0), F(PS_F1, 220, 0, { fx: 'anL', hi: ['anL'] }), F(PS_F2, 220, 0, { fx: 'anR', hi: ['anR'] }), F(PS_B1, 220, 1, { fx: 'anR', hi: ['anR'] }), F(G, 240, 1, { fx: 'anL', hi: ['anL'] }), F(PS_L1, 240, 2, { fx: 'anL', hi: ['anL'] }), F(PS_L2, 240, 2, { fx: 'anR', hi: ['anR'] }), F(PS_R1, 240, 2, { fx: 'anR', hi: ['anR'] }), F(G, 300, 3, { fx: 'anL', hi: ['anL'] })],
    ['Pra frente: o pé da frente anda, o de trás acompanha.', 'Pra trás: o pé de trás sai primeiro.', 'Pro lado: o pé daquele lado vai primeiro, o outro acompanha.', 'A distância entre os pés não muda; mãos na guarda.'],
    ['Cruzar os pés.', 'Pular em vez de deslizar.', 'Andar com o peso todo no calcanhar.'], { cam: 35, tilt: 55, zoom: 0.95, props: PRINTS(G) }),
  T('chutealto', ['muaythai'], 'Chutes', 'Chute alto (na cabeça)', 'O mesmo chute de direita, só que na altura da cabeça.',
    [F(G, 450, 0), F(KICK_STEP, 160, 0, { hi: ['anL'] }), F(KICK_CH, 160, 1, { e: 'lin', fx: 'anR', hi: ['pel'] }), F(HKICK, 150, 2, { e: 'snap', fx: 'anR', hit: true }), F(HKICK, 130, 3), F(KICK_CH, 220, 3), F(G, 320, 3)],
    ['Passo pra fora com o pé da frente.', 'Gire o pé de apoio e jogue o quadril mais pra cima.', 'A canela acerta o pescoço ou a cabeça; o tronco inclina pra trás.', 'O braço da frente protege o rosto o tempo todo.'],
    ['Tentar chutar alto sem girar o pé de apoio.', 'Abaixar as duas mãos.', 'Chutar alto sem mobilidade de quadril (aqueça bem antes).'], { cam: 8 }),
  T('clinch', ['muaythai'], 'Joelhos e cotovelos', 'Entrada no clinch', 'Mãos na nuca, cotovelos fechados e puxa pra baixo.',
    [F(G, 460, 0), F(CL_REACH, 200, 0, { hi: ['haL', 'haR'] }), F(CL_PULL, 220, 1, { fx: 'haL', hi: ['elL', 'elR'] }), F(KNEE, 170, 2, { e: 'snap', fx: 'knR', hit: true, hi: ['pel'] }), F(CL_PULL, 220, 3), F(G, 380, 3)],
    ['Entra com as mãos por dentro, uma sobre a outra na nuca dele.', 'Cotovelos fechados apertando o pescoço.', 'Puxa a cabeça pra baixo e já sobe a joelhada.', 'Postura alta: quadril pra frente, você por cima.'],
    ['Segurar com os cotovelos abertos (ele escapa).', 'Puxar com os braços esticados, longe do corpo.', 'Inclinar pra frente e perder a postura.'], { cam: 30 }),
  T('singleleg', ['jiu', 'mma'], 'Quedas', 'Queda de uma perna (single leg)', 'Entra numa perna, levanta ela e tira o equilíbrio.',
    [F(G, 460, 0), F(LEVEL, 200, 0, { hi: ['knL', 'knR'] }), F(SL_SHOT, 220, 1, { fx: 'pel' }), F(SL_KNEE_H, 220, 2), F(SL_UP, 280, 3, { e: 'inout' }), F(SL_UP, 220, 3), F(SL_END, 380, 3, { e: 'inout', hit: true }), F(SL_END, 560, 3), F(G, 1, 0)],
    ['Muda o nível com as pernas, olhando pra frente.', 'Entra na perna da frente dele, cabeça encostada no peito.', 'Joelho de trás no chão, abraça a perna na altura do joelho.', 'Levanta com a perna presa e gira pra derrubar.'],
    ['Abaixar só o tronco (ele faz sprawl em você).', 'Cabeça pra baixo, olhando pro chão.', 'Segurar o pé em vez do joelho.'], { gloves: false, cam: 40 }),
  T('armlock', ['jiu', 'mma'], 'Guarda e passagem', 'Armlock da guarda', 'Ângulo, perna por cima da cabeça dele e quadril pra cima.',
    [F(GB0, 520, 0), F(ALD1, 360, 0), F(ALD2, 340, 1, { fx: 'anL' }), F(ALD2, 200, 2), F(ALD3, 380, 3, { e: 'snap', fx: 'pel', hit: true }), F(ALD3, 520, 3), F(GB0, 640, 0)],
    ['Da guarda fechada, prende o braço dele no seu peito.', 'Pé no quadril dele e gira o corpo, fazendo ângulo.', 'A perna de cima passa por cima da cabeça dele.', 'Joelhos fechados e quadril pra cima: o cotovelo dele fica preso.'],
    ['Fazer sem ângulo (fica de frente e ele tira o braço).', 'Joelhos abertos.', 'Esquecer de controlar o punho dele contra o peito.'], { gloves: false, cam: 30, ox: 15, zoom: 1.3 }),
  T('agarrachute', ['muaythai'], 'Defesa', 'Agarrar o chute e devolver', 'Prende a perna dele no braço e solta o direto antes que ele caia em base.',
    [F(G, 460, 0), F(CATCH, 180, 0, { e: 'snap', hi: ['haL'] }), F(CATCH, 200, 1, { hi: ['elL'] }), F(CATCH_X, 170, 2, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(CATCH_X, 160, 3), F(G, 400, 3)],
    ['Viu o chute no corpo: dá um passinho pra dentro e recebe com o braço da frente.', 'O antebraço passa por baixo da perna e prende contra a costela.', 'Ele fica numa perna só: é a hora de devolver.', 'Direto ou chute baixo na perna de apoio e solta a perna.'],
    ['Tentar agarrar de longe (o chute chega com força total).', 'Segurar com as duas mãos e baixar a guarda.', 'Ficar parado segurando sem contra-atacar.'], { cam: 26, partner: { d: 1.28 } }),
  T('deai', ['karate'], 'Defesa', 'Contra no tempo (deai)', 'Ele começa a entrar e você chega antes com o gyaku.',
    [F(KA, 520, 0), F(KA, 160, 0, { hi: ['head'] }), F(GYA_L, 120, 1, { e: 'load' }), F(DEAI, 150, 2, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(DEAI, 180, 3), F(KA, 420, 3)],
    ['Na distância, olhando o quadril e o ombro dele.', 'Ele começa a entrar: é o sinal.', 'O gyaku sai no mesmo instante, com o quadril, sem recuar.', 'Pontua e sai da linha dele.'],
    ['Esperar o golpe dele chegar pra reagir (aí já é tarde).', 'Recuar antes de contra-atacar.', 'Soco sem o quadril, que não pontua.'], { gloves: false, cam: 16, partner: { d: 1.45, gloves: false } }),
  T('mataleao', ['jiu', 'mma'], 'Chão', 'Mata-leão', 'Das costas: o braço passa por baixo do queixo, trava no bíceps e a outra mão vai na nuca.',
    [F(ML0, 520, 0, { hi: ['anL', 'anR'] }), F(ML0, 200, 0), F(ML1, 320, 1, { fx: 'haL', hi: ['elL'] }), F(ML2, 320, 2), F(ML3, 320, 3, { e: 'inout', fx: 'elL', hit: true }), F(ML3, 520, 3), F(ML0, 700, 0)],
    ['Nas costas dele, com os ganchos: seus pés por dentro das coxas dele.', 'O braço de cima passa por baixo do queixo, com o cotovelo no meio do pescoço.', 'A mão desse braço segura a dobra do seu outro braço (no bíceps); a outra mão vai atrás da cabeça dele. Sem essa trava não aperta.', 'Feche os cotovelos e estufe o peito. Bateu, soltou na hora.'],
    ['Apertar o queixo em vez do pescoço (dói, mas não finaliza).', 'Cruzar os pés na frente dele: ele trava seu tornozelo.', 'Fazer força só com o braço, sem fechar os cotovelos.'], { gloves: false }),
  T('kimura', ['jiu', 'mma'], 'Guarda e passagem', 'Kimura da guarda', 'Ele apoia a mão no chão: você senta, prende o punho e trava o braço dele.',
    [F(GB0, 520, 0), F(GB0, 360, 0), F(KMD1, 380, 1, { fx: 'haL' }), F(KMD1, 260, 2), F(KMD2, 420, 3, { e: 'inout', fx: 'haL', hit: true }), F(KMD2, 520, 3), F(GB0, 640, 0)],
    ['Guarda fechada: espere ele apoiar uma mão no chão.', 'Abra a guarda e sente de lado: a mão do mesmo lado segura o punho dele.', 'O outro braço passa por cima do braço dele e segura o seu próprio punho (o "4").', 'Deite de novo e gire o punho dele pras costas, devagar. Bateu, soltou.'],
    ['Segurar o punho sem passar o braço por cima do braço dele (ele puxa e solta).', 'Ficar de frente pra ele: deite em ângulo.', 'Girar rápido: no treino, gire devagar e solte quando ele bater.'], { gloves: false }),
  T('guilhotina', ['jiu', 'mma'], 'Guarda e passagem', 'Guilhotina da guarda', 'A cabeça dele desceu: o braço abraça o pescoço por baixo e o quadril empurra ele pra longe.',
    [F(GB0, 520, 0), F(GUD0, 380, 0), F(GUD1, 360, 1, { fx: 'haL' }), F(GUD1, 240, 2), F(GUD2, 420, 3, { e: 'inout', fx: 'pel', hit: true }), F(GUD2, 520, 3), F(GB0, 640, 0)],
    ['A cabeça dele desce do lado do seu ombro.', 'Seu braço passa por cima da nuca e o antebraço fica embaixo do pescoço dele.', 'A outra mão segura essa mão (palma com palma) junto ao seu peito.', 'Feche a guarda, empurre o quadril dele pra longe e puxe o antebraço pra cima. Bateu, soltou.'],
    ['Puxar só com os braços, sem esticar o corpo.', 'Antebraço no queixo em vez do pescoço.', 'Guarda aberta: ele passa e escapa.'], { gloves: false }),
  T('quebrapostura', ['jiu'], 'Guarda e passagem', 'Quebra de postura (guarda fechada)', 'Puxa com os joelhos e as mãos ao mesmo tempo: a cabeça dele desce no seu peito.',
    [F(GB0, 520, 0, { hi: ['anL', 'anR'] }), F(GB0, 220, 1, { hi: ['haL', 'haR'] }), F(GB1, 300, 2, { e: 'snap', fx: 'knL', hi: ['knL', 'knR', 'haL'] }), F(GB2, 360, 3, { hi: ['haL', 'haR'] }), F(GB2, 460, 3), F(GB0, 620, 0)],
    ['Guarda fechada: tornozelos cruzados nas costas dele.', 'Segure os punhos ou as mangas dele.', 'Puxe os joelhos pro peito e os braços dele pra fora, ao mesmo tempo.', 'Postura quebrada: abrace a cabeça e ataque (triângulo, armlock, raspagem).'],
    ['Puxar só com os braços (ele é mais forte que seus bíceps).', 'Guarda fechada parada, sem puxar: ele levanta a postura.', 'Abrir a guarda sem motivo.'], { gloves: false, cam: 30, ox: 15, zoom: 1.3 })
];

// ---------- técnicas em dupla ----------
const qOf = (t, i) => { for (let j = i; j >= 0; j--) if (t.frames[j].q) return t.frames[j].q; return t.frames.find(f => f.q)?.q || null; };
const JAB_CRUZA = { ...JAB, _d: 0.72, wL: [0.82, 1.12, -0.02], _over: 'L' };
const DUO = {
  bloqueio: { o: { d: 1.15 }, q: [G, CROSS_LOAD, CROSS, G] },
  aparada: { o: { d: 1.1 }, q: [G, JAB, JAB, G, PHIT, G] },
  // o 1º jab atravessa pro outro lado, desenhado por cima do vermelho, e volta (desenho do Rick com o lápis)
  esquiva: { o: { d: 1.1, cam: 15, tilt: 50, fit: true, zmax: 1.05, props: PRINTS(G) }, q: [G, JAB_CRUZA, JAB_CRUZA, G, CROSS, CROSS, G] },
  // o gancho dele passa por cima da cabeça, com o braço desenhado na frente (o boneco vermelho não muda)
  pendulo: { o: { d: 0.85, cam: 20, tilt: 26, fit: true, zmax: 1.05 }, q: [G, HOOK_LOAD, { ...PHB, wL: [0.86, 1.56, -0.3], _over: 'L' }, { ...PHC, wL: [0.42, 1.52, 0.42], _over: 'L' }, G] },
  recuo: { o: { d: 1.12 }, q: [G, JAB, JAB, PHIT, G] },
  checar: { o: { d: 1.25 }, q: [G, LOWKICK, LOWKICK, Q(G, { _d: 1.08 }), Q(PHIT, { _d: 1.08 }), G] },
  clinch: { o: { d: 0.8 }, q: [Q(G, { _d: 1.0 }), G, PDOWN, PKNEED, PDOWN, Q(G, { _d: 1.0 })] },
  ageuke: { o: { d: 1.3, gloves: false, cam: 15, tilt: 10, fit: true, zmax: 1.05 }, q: [KA, KIZ_SL, PKZ, PKZ, KA] },
  sprawl: { o: { d: 1.15, cam: 16, tilt: 22, fit: true, zmax: 1.05 }, q: [G, PSH, PSFL, PSFL, PSKN, PDOWN, G] },
  double: { o: { d: 1.12, cam: 16, tilt: 14, fit: true, zmax: 1.0 }, q: [G, G, PDL1, PDL1, PDL2, PDLF, PDL3, PDL3, G] },
  fuga: { o: { d: 0, gloves: false, cam: 0, tilt: 62, fit: true }, q: [PSC, PSC, PSC, PSC2, PSC2, PSC] },
  passoL: { o: { d: 1.35, cam: 0, tilt: 68, fit: true, zmax: 1.0, props: PRINTS(G, LS3) }, q: [G, PLJ, PLJ2, PLJ2, PLJ2, PLJ2, PLJ2, PLJ2, G] },
  singleleg: { o: { d: 1.05, gloves: false, cam: 20, fit: true, zmax: 1.05 }, q: [G, G, G, PSL0, PSL1, PSL2, PFALL, PDOWNB, G] }
};
DUO.agarrachute = { o: { d: 1.28 }, q: [G, KICK_CH, PBKICK, PCAUGHT, Q(PCAUGHT, { lean: -30 }), G] };
DUO.deai = { o: { d: 1.45, gloves: false }, q: [KA, KA, KIZ_SL, Q(KIZ_SL, { lean: -10, cy: -40 }), KIZ_SL, KA] };
// em dupla: câmera mais de lado (um não cobre o outro) e a dupla centralizada no quadro
// <chao-duo-q>
const GUARD = 'mb mt ms mh pb pt ps pn ph pf mn mf';
DUO.quebrapostura = { o: { d: GD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 20, zoom: 0.95, ord: GUARD }, q: [PG, PG, PG_PULL, PG_DOWN, PG_DOWN, PG] };
DUO.basecombate = { o: { d: BD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 10, zoom: 0.95, ord: 'pb mb pt ps ph mt ms mn mh mf pn pf' }, q: [PB_PULL, PB, PB, PB_PUSH, PB_PUSH, PB_PULL] };
DUO.triangulo = { o: { d: GD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 20, zoom: 0.95, ord: 'mb pb mt ms mh pt ps pn ph pf mn mf' }, q: [PG, PT1, PT2, PT3, PT3, PT3, PG] };
DUO.armlock = { o: { d: GD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 20, zoom: 0.95, ord: 'mb pb mt ms mh pt ps pn ph mn pf mf' }, q: [PG, PA1, PA2, PA2, PA3, PA3, PG] };
DUO.kimura = { o: { d: GD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 20, zoom: 0.95, ord: 'mb mt ms mh pb pt ps pn ph mn pf mf' }, q: [PG, PK1, PK2, PK2, PK3, PK3, PG] };
DUO.guilhotina = { o: { d: GD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 20, zoom: 0.95, ord: GUARD }, q: [PG, PGU0, PGU1, PGU1, PGU2, PGU2, PG] };
DUO.tesoura = { o: { d: GD, gloves: false, fit: true, cam: 6, tilt: 4, ox: 10, zoom: 0.9, ord: GUARD }, q: [PG, PS1, PS1, PS2, PS2B, PS3, PS3, PG] };
DUO.toreando = { o: { d: TO, gloves: false, fit: true, cam: 14, tilt: 28, ox: -20, zoom: 0.82, ord: 'pb mb pt ps pn ph pf mt ms mn mh mf' }, q: [PTO0, PTO0, PTO1, PTO2, PTO3, PTO3, PTO0] };
DUO.upa = { o: { d: 0, gloves: false, fit: true, cam: 14, tilt: 30, ord: 'mb mt ms mn mh pb pt ps pn ph mf pf' }, q: [PM0, PM1, PM1, PM3, PM4, PM5, PM5, PM0] };
DUO.mataleao = { o: { d: 0, gloves: false, fit: true, zmax: 1.6, cam: 40, tilt: 10, ord: 'mb pb mt ms mh pt ps pn ph mn pf mf' }, q: [PML0, PML0, PML1, PML1, PML3, PML3, PML0] };
// </chao-duo-q>
// enquadramento automático (chão em dupla): mede os dois bonecos em todos os quadros e no meio deles e escolhe zoom/ox/oy
function fitView(t) {
  const a = t.cam * D, T = (t.tilt || 0) * D, ca = Math.cos(a), sa = Math.sin(a);
  let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9;
  const add = J => { for (const k in J) { const p = J[k], u = p[0] * ca + p[2] * sa, z = -p[0] * sa + p[2] * ca, v = p[1] * Math.cos(T) + z * Math.sin(T); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } };
  const n = t.frames.length;
  for (let i = 0; i < n; i++) for (const k of [0, 0.5]) {
    const A = t.frames[i], B = t.frames[(i + 1) % n]; add(solve(mix(A.p, B.p, k)));
    const qa = qOf(t, i), qb = qOf(t, (i + 1) % n), q = qa && qb ? mix(qa, qb, k) : qa || qb;
    if (q) add(placePartner(solve(q), q._d ?? t.partner.d ?? 1.1, q._dz ?? 0));
  }
  const tg = targetOf(t); if (tg) add({ tg });
  const PAD = 17, s = Math.sin(T), Z = Math.min(t.partner?.zmax ?? 1.3, (230 - 2 * PAD) / ((u1 - u0) * 96), (200 - 2 * PAD) / ((v1 - v0) * 96));
  const cx = 100 + (u0 + u1) / 2 * 96 * Z, cy = 150 + 40 * Z - 66 * s - (v0 + v1) / 2 * 96 * Z;
  t.zoom = +Z.toFixed(3); t.ox = Math.round(115 - cx); t.oy = Math.round(100 - cy);
}
for (const t of TECHNIQUES) { const x = DUO[t.id]; if (!x) continue; t.partner = x.o; t.cam = x.o.cam ?? 12; t.ox = x.o.ox ?? -Math.round((x.o.d ?? 1.1) * 46); t.zoom = x.o.zoom ?? 0.92; if (x.o.tilt) t.tilt = x.o.tilt; if (x.o.props) t.props = x.o.props; t.frames.forEach((f, i) => { if (x.q[i]) f.q = x.q[i]; }); if (x.o.fit) fitView(t); }
// revisão v3.34: enquadramento automático também nas técnicas solo refeitas
// chutes circulares: câmera um pouco de cima pra ver o giro do pé de apoio e do quadril
for (const t of TECHNIQUES) if (['chute', 'chutealto', 'mawashigeri'].includes(t.id)) { t.cam = 24; t.tilt = 22; }
for (const t of TECHNIQUES) if (['chute', 'chutealto', 'mawashigeri', 'ponte', 'levantada', 'overhand', 'ganchocorpo', 'pivo', 'chuteesq', 'cotoveladasobe', 'kizami', 'passos', 'gazela', 'g_padrao', 'g_alta', 'g_peek', 'g_philly', 'g_longa', 'g_cruzada', 'g_baixa', 'gmt_alta', 'gmt_longa', 'gmt_fechada'].includes(t.id)) fitView(t);
for (const t of TECHNIQUES) if (['pivo', 'kizami', 'passos', 'passoL', 'esquiva'].includes(t.id)) t.noshadow = true;

// escondidas por enquanto (2026-12-11): nestas os dois bonecos ficam embolados. Pra voltar uma, tire o id da lista.
const EMBOLADAS = ['fuga', 'upa', 'toreando', 'tesoura', 'triangulo', 'armlock', 'mataleao', 'kimura', 'guilhotina', 'quebrapostura'];
for (let i = TECHNIQUES.length - 1; i >= 0; i--) if (EMBOLADAS.includes(TECHNIQUES[i].id)) TECHNIQUES.splice(i, 1);

// ============================================================
// Técnicas novas (v3.60, 2026-12-11): karatê, boxe e muay thai. Só um boneco (nada de embolar).
// ============================================================
// ---------- Karatê ----------
const OI_MID = KP({ p: [0.46, 0.8, 0], py: -10, cy: -20, fL: [0.5, 0, -0.1], fR: [0.42, 0.07, 0.14], tR: [1, -0.2, 0] });
const OI = KP({ p: [0.82, 0.78, 0], py: 40, cy: 20, lean: 8, fL: [0.5, 0, -0.1], tL: [1, 0, -0.2], fR: [1.28, 0, 0.14], tR: [1, 0, 0.1], hR: [0.9, 0.08, 0.04], eR: [0, -1, -0.3], hL: [0.0, -0.22, 0.18], eL: [-1, -0.2, 0.3] });
const URA_L = KP({ p: [0.1, 0.81, 0], cy: -50, hL: [0.16, 0.2, -0.2], eL: [1, -0.1, 0.2] });
const URA = KP({ p: [0.18, 0.81, 0], cy: -66, hL: [0.74, 0.3, 0.1], eL: [0.1, -0.5, 1] });
const SOTO_L = KP({ cy: -68, hL: [0.04, 0.38, 0.42], eL: [-0.1, -0.1, 1], hR: [0.36, 0.0, -0.05] });
const SOTO = KP({ cy: -42, lean: 6, hL: [0.38, 0.2, -0.14], eL: [0.1, -1, 0.3], hR: [0.02, -0.24, -0.2], eR: [-1, -0.4, -0.2] });
const UCHI_L = KP({ cy: -42, hL: [0.2, -0.1, -0.34], eL: [0, -0.4, 1], hR: [0.36, 0.0, -0.05] });
const UCHI = KP({ cy: -66, hL: [0.34, 0.24, 0.32], eL: [0.1, -1, -0.1], hR: [0.02, -0.24, -0.2], eR: [-1, -0.4, -0.2] });
const KOKUTSU = KP({ p: [-0.17, 0.76, 0], py: -70, cy: -72, lean: 0, fL: [0.34, 0, -0.04], tL: [1, 0, -0.1], fR: [-0.46, 0, 0.12], tR: [0.1, 0, 1], kR: [-0.2, 0, 1], hL: [0.5, 0.16, 0.08], eL: [-0.2, -1, 0.4], hR: [0.2, -0.08, -0.02], eR: [-0.4, -0.6, -1] });
const SHUTO_L = { ...KOKUTSU, hL: [0.18, 0.34, -0.04], eL: [0.3, -0.8, 0.6], hR: [0.36, -0.06, -0.06], eR: [-0.2, -1, -0.4], _act: '-armR' };
const USH_PE = KP({ p: [0.08, 0.82, 0], py: -105, cy: -74, fL: [0.38, 0, -0.08], tL: [-0.6, 0, 0.75] });
const USH_T = KP({ p: [0.1, 0.83, 0], py: -140, cy: -140, ay: -130, lean: 12, fL: [0.36, 0, -0.08], tL: [-0.7, 0, 0.5], fR: [-0.2, 0.04, 0.16], tR: [-0.6, -0.1, 0.7], hL: [0.18, 0.1, 0.07], hR: [0.18, 0.08, -0.07], eL: [0.1, -1, 0.15], eR: [0.1, -1, -0.15] });
const USH_CH = KP({ p: [0.12, 0.88, 0], py: -175, cy: -170, ay: -170, lean: 28, fL: [0.28, 0, -0.08], tL: [-1, 0, 0.2], fR: [0.3, 0.52, 0.08], kR: [-0.5, -0.4, 0.2], tR: [-0.8, -0.5, 0], hL: [0.18, 0.1, 0.07], hR: [0.18, 0.08, -0.07], eL: [0.1, -1, 0.15], eR: [0.1, -1, -0.15] });
const USH = KP({ p: [0.16, 0.9, 0], py: -178, cy: -174, ay: -174, lean: 55, fL: [0.24, 0, -0.08], tL: [-1, 0, 0.2], fR: [1.04, 0.96, 0.06], kR: [0, -1, 0], tR: [0.1, -1, 0], hL: [0.18, 0.1, 0.07], hR: [0.18, 0.08, -0.07], eL: [0.1, -1, 0.15], eR: [0.1, -1, -0.15] });
// chute gancho: a perna passa quase esticada do lado do alvo e volta varrendo, com o joelho só um pouco dobrado
const URM_MAO = { py: -75, cy: -60, ay: -50, hL: [0.2, 0.04, 0.16], eL: [0.1, -1, 0.3], hR: [0.22, 0.08, -0.08], eR: [0.1, -1, -0.2] };
const URM_CH = { ...YOK_CH, ...URM_MAO, lean: -6, tL: [-0.2, -0.95, 0.2] };
const URM_EXT = { ...YOK, ...URM_MAO, p: [-0.06, 0.86, 0.04], lean: -12, fL: [0.9, 1.2, -0.34], kL: [0, 1, 0], tL: [0.92, 0.08, -0.38] };
const URM = { ...YOK, ...URM_MAO, p: [-0.06, 0.86, 0.04], lean: -15, fL: [0.72, 1.4, 0.3], kL: [0, 1, -0.3], tL: [0.74, 0.56, 0.37] };
const ASHI_CH = KP({ p: [0.16, 0.82, 0], py: -25, cy: -35, fR: [0.14, 0.08, 0.34], tR: [0.9, -0.1, 0.3], hL: [0.46, 0.16, 0.06] });
const ASHI = KP({ p: [0.26, 0.82, 0], py: 20, cy: -5, lean: -6, fR: [0.92, 0.08, -0.12], kR: [0.4, 0.3, -0.9], tR: [0.2, 0, -1], hL: [0.34, 0.08, 0.2], hR: [0.3, 0.12, -0.12] });
// bases (paradas)
const ZENKUTSU = { p: [0.1, 0.74, 0], py: 0, cy: 0, ay: 0, lean: 2, fL: [0.56, 0, -0.18], fR: [-0.46, 0, 0.18], tL: [1, 0, 0], tR: [0.85, 0, 0.5], kL: [1, 0.2, -0.1], kR: [1, 0, 0.1], hL: [0.56, 0.02, 0.06], eL: [-0.2, -1, 0.3], hR: [0.06, -0.28, -0.22], eR: [-1, -0.2, -0.2] };
const KIBA = { p: [0, 0.68, 0], py: -90, cy: -90, ay: -90, lean: 3, fL: [0.46, 0, 0], fR: [-0.46, 0, 0], tL: [0.15, 0, 1], tR: [-0.15, 0, 1], kL: [0.8, 0, 0.7], kR: [-0.8, 0, 0.7], hL: [0.16, -0.26, 0.22], hR: [0.16, -0.26, -0.22], eL: [-1, -0.2, 0.3], eR: [-1, -0.2, -0.3] };
const NEKO = KP({ p: [-0.26, 0.76, 0], py: -45, cy: -50, fR: [-0.4, 0, 0.14], tR: [0.6, 0, 0.8], fL: [-0.02, 0.08, -0.06], tL: [0.75, -0.65, 0], kL: [1, 0.3, -0.1], hL: [0.42, 0.16, 0.08], hR: [0.2, 0.02, -0.04] });

// ---------- Boxe ----------
const UPR_DIP = P({ p: [0.02, 0.74, 0], lean: 20, cy: -52, hR: [0.16, -0.26, -0.12], eR: [-0.6, -1, -0.3] });
const UPR = P({ p: [0.08, 0.9, 0], cy: 8, py: -8, lean: 6, hR: [0.46, 0.2, 0.0], eR: [0.1, -1, -0.15], hL: [0.18, 0.24, 0.1], fR: [-0.27, 0.05, 0.1], tR: [0.8, -0.35, 0.5] });
const BCROSS = P({ p: [0.1, 0.7, 0], py: -4, cy: 10, lean: 28, hR: [0.86, 0.02, 0.0], hL: [0.18, 0.24, 0.08], fR: [-0.27, 0.05, 0.1], tR: [0.75, -0.35, 0.55] });
const ROLL = P({ p: [-0.17, 0.81, 0.02], lean: -17, cy: -74, py: -52, shrug: 1, hL: [0.1, -0.14, -0.12], eL: [0.1, -0.3, 1], hR: [0.14, 0.24, -0.02] });
const ELBBLK = P({ p: [0.02, 0.78, 0], lean: 20, cy: -15, py: -25, hR: [0.06, 0, -0.08], eR: [0.6, -1, 0], hL: [0.18, 0.24, 0.08] });
const ELBBLK_L = P({ p: [0.02, 0.76, 0], lean: 22, cy: -62, py: -50, hL: [0.24, 0.06, 0.08], eL: [0.6, -1, 0], hR: [0.14, 0.24, -0.1] });
const FEINT = P({ p: [0.06, 0.82, 0], cy: -52, lean: 15, hL: [0.46, 0.19, 0.0] });

// ---------- Muay thai ----------
const ELBD_UP = P({ p: [0.04, 0.9, 0], cy: -30, lean: 4, hR: [-0.04, 0.46, -0.26], eR: [0.4, 1, -0.4] });
const ELBD = P({ p: [0.12, 0.8, 0], cy: 18, py: 0, lean: 24, hR: [0.12, 0.14, -0.1], eR: [1, 0.15, -0.2], hL: [0.18, 0.24, 0.1], fR: [-0.27, 0.05, 0.1], tR: [0.8, -0.35, 0.5] });
const FLY_LOAD = P({ p: [0.1, 0.7, 0], lean: 18, cy: -35, hL: [0.3, 0.14, 0.08], hR: [0.18, 0.2, -0.1] });
const FLY_UP = P({ p: [0.32, 1.04, 0], py: -15, cy: -20, lean: 4, fL: [0.34, 0.56, -0.12], kL: [1, 0.5, 0], tL: [0.4, -1, 0], fR: [-0.02, 0.4, 0.14], kR: [0.6, -0.6, 0], tR: [0.2, -1, 0] });
const FLY = P({ p: [0.58, 1.12, 0], py: 8, cy: -8, lean: -12, fL: [0.2, 0.5, -0.14], kL: [0.4, -1, 0], tL: [-0.2, -1, 0], fR: [0.58, 0.66, 0.06], kR: [1, 0.7, 0], tR: [0.1, -1, 0], hL: [0.36, 0.1, 0.1], hR: [0.1, 0.0, -0.22] });
const FLY_LAND = P({ p: [0.62, 0.82, 0], lean: 12, fL: [0.98, 0, -0.12], fR: [0.32, 0, 0.12] });
const TEEPR_CH = P({ p: [0.1, 0.9, 0], py: -10, cy: -25, lean: 0, fR: [0.26, 0.56, 0.08], kR: [1, 1, 0], tR: [1, 0.2, 0] });
const TEEPR = P({ p: [0.1, 0.92, 0], py: -2, cy: -20, lean: -20, fR: [0.96, 0.8, 0.06], kR: [0, 1, 0], tR: [0.25, 1, 0], hL: [0.2, 0.24, 0.08] });

const TS = (id, sport, cat, n, sub, frames, steps, furos, o = {}) => T(id, sport, cat, n, sub, frames, steps, furos, o);
const KT = { gloves: false, cam: 22 };
const STILL = p => [F(p, 1400, 0), F(p, 1400, 0)];
const NOVAS = [
  // ===== KARATÊ =====
  TS('zenkutsu', ['karate'], 'Guardas', 'Zenkutsu-dachi (base frontal)', 'Base longa com o peso na perna da frente.', STILL(ZENKUTSU),
    ['Um pé bem à frente, joelho dobrado; a perna de trás fica esticada.', 'Pés na largura dos ombros e quadril de frente.', 'Cerca de 60% do peso na perna da frente.'],
    ['Pés em linha, sem largura (perde o equilíbrio).', 'Levantar o calcanhar de trás.', 'Joelho da frente caindo pra dentro.'], { ...KT, cam: 18, still: true }),
  TS('kiba', ['karate'], 'Guardas', 'Kiba-dachi (base do cavaleiro)', 'Pés afastados e joelhos pra fora, como montado a cavalo.', STILL(KIBA),
    ['Pés bem afastados e paralelos.', 'Dobre os joelhos empurrando eles pra fora.', 'Tronco reto, punhos na cintura.'],
    ['Inclinar o tronco pra frente.', 'Joelhos caindo pra dentro.', 'Pés abertos pra fora.'], { ...KT, cam: 6, still: true }),
  TS('kokutsu', ['karate'], 'Guardas', 'Kokutsu-dachi (base recuada)', 'O peso fica atrás: base de defesa.', STILL(KOKUTSU),
    ['Cerca de 70% do peso na perna de trás, com o joelho dobrado.', 'O pé de trás aponta pro lado e o da frente pro adversário.', 'Calcanhares na mesma linha.'],
    ['Peso na perna da frente.', 'Joelho de trás caindo pra dentro.', 'Bumbum pra fora.'], { ...KT, cam: 18, still: true }),
  TS('nekoashi', ['karate'], 'Guardas', 'Neko-ashi-dachi (base do gato)', 'Quase todo o peso atrás: o pé da frente fica livre pra chutar.', STILL(NEKO),
    ['Peso quase todo na perna de trás, joelho dobrado.', 'O pé da frente toca o chão só com a ponta.', 'Quadril baixo e tronco reto.'],
    ['Apoiar peso no pé da frente.', 'Ficar com as pernas esticadas.', 'Inclinar o tronco.'], { ...KT, cam: 18, still: true }),
  TS('oizuki', ['karate'], 'Socos', 'Oi-zuki (soco avançando)', 'Um passo inteiro à frente com o soco do mesmo lado da perna.',
    [F(KA, 520, 0), F(OI_MID, 260, 0, { e: 'load', hi: ['anR'] }), F(OI, 200, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(OI, 260, 2), F(OI_MID, 260, 3), F(KA, 380, 3)],
    ['Da guarda, traga a perna de trás pra frente sem subir a cabeça.', 'O soco chega junto com o pé no chão.', 'A outra mão volta pra cintura (hikite).', 'Recue em guarda.'],
    ['Subir e descer no meio do passo.', 'Socar antes do pé chegar.', 'Esquecer a mão que volta.'], KT),
  TS('uraken', ['karate'], 'Socos', 'Uraken (soco com o dorso)', 'Chicote rápido com o dorso do punho, no lado do rosto.',
    [F(KA, 480, 0), F(URA_L, 200, 0, { e: 'load', hi: ['elL'] }), F(URA, 110, 1, { e: 'snap', fx: 'haL', hit: true }), F(URA_L, 150, 2), F(KA, 320, 3)],
    ['Traga o punho da frente perto do ombro oposto, cotovelo apontando o alvo.', 'Estenda o antebraço como um chicote.', 'Volte na mesma velocidade.', 'Termine em guarda.'],
    ['Usar o braço todo duro.', 'Deixar o braço esticado depois.', 'Abrir a outra mão da guarda.'], { ...KT, cam: 45 }),
  TS('sotouke', ['karate'], 'Defesa', 'Soto-uke (defesa de fora pra dentro)', 'O antebraço vem de fora e tira o soco da linha do peito.',
    [F(KA, 480, 0), F(SOTO_L, 240, 0, { e: 'load', hi: ['elL'] }), F(SOTO, 160, 1, { e: 'snap', fx: 'haL', hit: true, hi: ['pel'] }), F(SOTO, 300, 2), F(KA, 380, 3)],
    ['Leve o punho ao lado da orelha.', 'Traga o antebraço pra frente do corpo girando o quadril.', 'Termine com o cotovelo a um palmo das costelas.', 'Contra-ataque ou volte em guarda.'],
    ['Defender só com o braço.', 'Passar muito da linha do corpo.', 'Cotovelo colado demais.'], { ...KT, cam: 26 }),
  TS('uchiuke', ['karate'], 'Defesa', 'Uchi-uke (defesa de dentro pra fora)', 'O antebraço sai de baixo do outro braço e abre pra fora.',
    [F(KA, 480, 0), F(UCHI_L, 240, 0, { e: 'load' }), F(UCHI, 160, 1, { e: 'snap', fx: 'haL', hit: true, hi: ['pel'] }), F(UCHI, 300, 2), F(KA, 380, 3)],
    ['Cruze o punho por baixo do outro braço, na altura das costelas.', 'Abra o antebraço pra fora girando o quadril.', 'Punho na altura do ombro, cotovelo perto do corpo.', 'Volte em guarda.'],
    ['Abrir demais o braço.', 'Cotovelo subindo.', 'Não girar o quadril.'], { ...KT, cam: 26 }),
  TS('shutouke', ['karate'], 'Defesa', 'Shuto-uke (defesa com a mão aberta)', 'Corta o golpe com a borda da mão, em base recuada.',
    [F(KA, 480, 0), F(SHUTO_L, 260, 0, { e: 'load' }), F(KOKUTSU, 180, 1, { e: 'snap', fx: 'haL', hit: true, hi: ['anR'] }), F(KOKUTSU, 320, 2), F(KA, 380, 3)],
    ['Leve a mão aberta perto da orelha oposta.', 'Corte pra frente enquanto o peso vai pra perna de trás.', 'A outra mão fica aberta na frente do peito.', 'Volte em guarda.'],
    ['Peso na perna da frente.', 'Mão mole.', 'Braço esticado demais.'], { ...KT, cam: 30 }),
  TS('ushirogeri', ['karate'], 'Chutes', 'Ushiro-geri (chute de costas)', 'Gira de costas e empurra o calcanhar em linha reta.',
    [F(KA, 520, 0), F(USH_PE, 300, 0, { fx: 'anL', hi: ['anL'] }), F(USH_T, 260, 0, { hi: ['anL'] }), F(USH_CH, 220, 1, { e: 'lin', fx: 'anR' }), F(USH, 170, 2, { e: 'snap', fx: 'anR', hit: true, hi: ['pel'] }), F(USH, 220, 2), F(USH_CH, 240, 3), F(USH_T, 220, 3), F(KA, 360, 3)],
    ['Gire sobre o pé da frente, olhando por cima do ombro.', 'Recolha o joelho junto do corpo.', 'Empurre o calcanhar reto até o alvo, tronco inclinado.', 'Recolha antes de pisar.'],
    ['Chutar sem olhar o alvo.', 'Abrir a perna em arco.', 'Cair pra frente depois.'], { ...KT, cam: 8 }),
  TS('uramawashi', ['karate'], 'Chutes', 'Ura-mawashi-geri (chute gancho)', 'A perna passa do alvo e volta puxando o calcanhar.',
    [F(KA, 520, 0), F(URM_CH, 260, 0, { hi: ['knL'] }), F(URM_EXT, 200, 1, { e: 'lin', fx: 'anL' }), F(URM, 150, 2, { e: 'snap', fx: 'anL', hit: true, hi: ['pel'] }), F(URM_CH, 260, 3), F(KA, 360, 3)],
    ['Levante o joelho de lado, como no yoko-geri.', 'Estique a perna um pouco ao lado do alvo.', 'Dobre o joelho com força: o calcanhar acerta voltando.', 'Recolha e pise em guarda.'],
    ['Fazer sem alongamento (comece baixo).', 'Não girar o pé de apoio.', 'Baixar as mãos.'], { ...KT, cam: 24, tilt: 18 }),
  TS('ashibarai', ['karate'], 'Movimentação', 'Ashi-barai (rasteira)', 'Varre o pé do adversário no momento em que ele apoia.',
    [F(KA, 520, 0), F(ASHI_CH, 240, 0, { e: 'load', hi: ['anR'] }), F(ASHI, 170, 1, { e: 'snap', fx: 'anR', hit: true, hi: ['pel'] }), F(ASHI, 220, 2), F(ASHI_CH, 200, 3), F(KA, 340, 3)],
    ['Aproxime a perna de trás sem avisar com o tronco.', 'Varra rente ao chão com a sola do pé.', 'Acerte na altura do tornozelo.', 'Volte em guarda já pronto pra pontuar.'],
    ['Chutar a canela com força.', 'Olhar pro chão.', 'Fazer fora do tempo.'], { ...KT, tilt: 20 }),
  // ===== BOXE =====
  TS('uppercuttras', ['boxe', 'muaythai'], 'Socos', 'Uppercut de trás', 'O uppercut de força, com a mão de trás.',
    [F(G, 450, 0), F(UPR_DIP, 250, 0, { e: 'load', hi: ['knR'] }), F(UPR, 170, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['anR', 'pel'] }), F(UPR, 190, 2), F(G, 320, 3)],
    ['Desça o peso sobre a perna de trás.', 'Empurre com a perna e gire o quadril: o punho sobe.', 'A palma fica virada pra você.', 'Volte pra guarda.'],
    ['Baixar a mão antes de socar.', 'Abrir o cotovelo.', 'Largar a mão da frente.'], { cam: 30 }),
  TS('diretocorpo', ['boxe', 'muaythai'], 'Socos', 'Direto no corpo', 'Desce com as pernas e manda o direto na boca do estômago.',
    [F(G, 480, 0), F(P({ p: [0.02, 0.74, 0], lean: 24, cy: -50 }), 200, 0, { e: 'load', hi: ['knL', 'knR'] }), F(BCROSS, 170, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(BCROSS, 120, 2), F(G, 340, 3)],
    ['Dobre os joelhos pra mudar de nível.', 'Gire o pé de trás e mande o braço reto.', 'A mão da frente protege o rosto.', 'Suba em guarda.'],
    ['Curvar só as costas.', 'Olhar pro chão.', 'Ficar embaixo depois.']),
  TS('um_dois', ['boxe', 'muaythai'], 'Combinações', 'Jab e direto (1-2)', 'A combinação mais importante: um abre, o outro entra.',
    [F(G, 480, 0), F(JAB, 150, 0, { e: 'snap', fx: 'haL', hit: true }), F(CROSS_LOAD, 120, 1), F(CROSS, 160, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(G, 320, 2)],
    ['Jab pra medir a distância.', 'Quando o jab volta, o direto já sai girando o quadril.', 'Termine em guarda.'],
    ['Pausa entre os dois.', 'Baixar a mão que não bate.', 'Inclinar demais no direto.'], { cam: 35 }),
  TS('um_dois_tres', ['boxe', 'muaythai'], 'Combinações', 'Jab, direto e cruzado (1-2-3)', 'O terceiro golpe aproveita o giro que sobrou do direto.',
    [F(G, 480, 0), F(JAB, 150, 0, { e: 'snap', fx: 'haL', hit: true }), F(CROSS_LOAD, 110, 1), F(CROSS, 160, 1, { e: 'snap', fx: 'haR', hit: true }), F(HOOK_MID, 130, 2, { e: 'lin', fx: 'haL' }), F(HOOK, 110, 2, { e: 'snap', fx: 'haL', hit: true, hi: ['pel'] }), F(G, 340, 3)],
    ['Jab.', 'Direto girando o quadril.', 'O quadril volta e leva o cruzado.', 'Guarda.'],
    ['Abrir o braço no cruzado.', 'Perder a base.', 'Parar entre os golpes.'], { cam: 35, tilt: 14 }),
  TS('um_um_dois', ['boxe'], 'Combinações', 'Jab duplo e direto (1-1-2)', 'O segundo jab pega quem recuou do primeiro.',
    [F(G, 450, 0), F(JAB, 140, 0, { e: 'snap', fx: 'haL', hit: true }), F(FEINT, 110, 0), F(JAB, 130, 1, { e: 'snap', fx: 'haL', hit: true }), F(CROSS_LOAD, 110, 1), F(CROSS, 160, 2, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(G, 320, 3)],
    ['Primeiro jab.', 'Recolha só um pouco e mande o segundo.', 'Direto logo em seguida.', 'Guarda.'],
    ['Recolher o jab até o peito.', 'Ficar parado depois.', 'Baixar a mão de trás.'], { cam: 35 }),
  TS('finta', ['boxe', 'muaythai'], 'Movimentação', 'Finta de jab e direto', 'Mostra o jab, o adversário reage, e entra o direto.',
    [F(G, 520, 0), F(FEINT, 120, 0, { e: 'snap', fx: 'haL' }), F(G, 190, 1), F(CROSS_LOAD, 100, 1), F(CROSS, 160, 2, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(G, 340, 3)],
    ['Comece o jab com o ombro e o passo, sem esticar.', 'Veja a reação dele.', 'Mande o direto no espaço que abriu.', 'Volte pra guarda.'],
    ['Finta fraca demais (ninguém acredita).', 'Fintar sempre igual.', 'Ficar com a guarda aberta.'], { cam: 35 }),
  TS('rolamento', ['boxe'], 'Defesa', 'Rolamento de ombro (shoulder roll)', 'O soco bate no ombro da frente e você devolve o direto.',
    [F(G, 520, 0), F(ROLL, 190, 0, { e: 'snap', hi: ['shL'] }), F(ROLL, 260, 1, { hi: ['anR'] }), F(CROSS, 180, 2, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(G, 340, 3)],
    ['Gire o corpo pra trás e suba o ombro da frente até o queixo.', 'O peso vai pra perna de trás.', 'Volte o giro com o direto.', 'Guarda.'],
    ['Queixo pra cima.', 'Inclinar sem girar.', 'Tentar contra o cruzado do outro lado.'], { cam: 45 }),
  TS('cotovelocorpo', ['boxe', 'muaythai'], 'Defesa', 'Defesa do corpo com o cotovelo', 'O cotovelo desce e o golpe no corpo bate no braço.',
    [F(G, 500, 0), F(ELBBLK, 180, 0, { e: 'snap', hi: ['elR'] }), F(ELBBLK, 280, 1), F(G, 260, 2), F(ELBBLK_L, 180, 0, { e: 'snap', hi: ['elL'] }), F(ELBBLK_L, 280, 1), F(G, 320, 2)],
    ['Gire o tronco e leve o cotovelo até a costela.', 'A mão continua perto do rosto.', 'Volte pra guarda e responda.'],
    ['Baixar a mão junto (abre o rosto).', 'Abaixar a cabeça demais.', 'Afastar o cotovelo do corpo.'], { cam: 55 }),
  // ===== MUAY THAI =====
  TS('cotoveladadesce', ['muaythai'], 'Joelhos e cotovelos', 'Cotovelada descendente', 'Sobe o cotovelo e desce cortando por cima da guarda.',
    [F(G, 480, 0), F(ELBD_UP, 240, 0, { e: 'load', fx: 'elR' }), F(ELBD, 150, 1, { e: 'snap', fx: 'elR', hit: true, hi: ['pel'] }), F(ELBD, 150, 2), F(G, 340, 3)],
    ['Levante o cotovelo acima da cabeça.', 'Desça em diagonal usando o peso do corpo.', 'Acerte com a ponta do cotovelo.', 'Volte pra guarda.'],
    ['Usar de longe.', 'Largar a outra mão.', 'Cair pra frente.'], { cam: 30 }),
  TS('joelhadavoadora', ['muaythai'], 'Joelhos e cotovelos', 'Joelhada voadora', 'Salta de uma perna e acerta com o outro joelho.',
    [F(G, 500, 0), F(FLY_LOAD, 240, 0, { e: 'load', hi: ['knL', 'knR'] }), F(FLY_UP, 190, 1, { e: 'lin', fx: 'knL' }), F(FLY, 170, 2, { e: 'snap', fx: 'knR', hit: true, hi: ['pel'] }), F(FLY_LAND, 260, 3), F(G, 460, 3)],
    ['Flexione as pernas pra pegar impulso.', 'Suba o joelho da frente pra ganhar altura.', 'Troque no ar: o joelho de trás acerta.', 'Caia equilibrado e volte à guarda.'],
    ['Fazer de muito longe.', 'Cair de perna esticada.', 'Abrir a guarda no salto.'], { cam: 10 }),
  TS('teeptras', ['muaythai'], 'Chutes', 'Teep de trás', 'O chute frontal com a perna de trás: mais lento e mais forte.',
    [F(G, 450, 0), F(TEEPR_CH, 220, 0, { hi: ['knR'] }), F(TEEPR, 160, 1, { e: 'snap', fx: 'anR', hit: true, hi: ['pel'] }), F(TEEPR, 150, 2), F(TEEPR_CH, 200, 3), F(G, 320, 3)],
    ['Levante o joelho de trás bem alto.', 'Empurre com a sola, jogando o quadril.', 'Incline um pouco o tronco pra equilibrar.', 'Recolha e volte à base.'],
    ['Chutar com a perna esticada desde o começo.', 'Baixar as mãos.', 'Cair pra frente.'], { cam: 5 }),
  TS('dois_chute', ['muaythai'], 'Combinações', 'Jab, direto e chute baixo', 'As mãos levantam a guarda dele e a perna fica livre.',
    [F(G, 480, 0), F(JAB, 150, 0, { e: 'snap', fx: 'haL', hit: true }), F(CROSS, 180, 1, { e: 'snap', fx: 'haR', hit: true }), F(KICK_STEP, 180, 2), F(LOWKICK, 180, 2, { e: 'snap', fx: 'anR', hit: true, hi: ['pel'] }), F(KICK_STEP, 220, 3), F(G, 340, 3)],
    ['Jab.', 'Direto.', 'Passo pro lado e chute na coxa.', 'Guarda.'],
    ['Chutar sem dar o passo.', 'Baixar as duas mãos no chute.', 'Pausa longa entre os golpes.'], { cam: 20, tilt: 14 })
];
TECHNIQUES.push(...NOVAS);
for (const t of NOVAS) fitView(t);

// revisão do Rick (v3.60): guardas num ângulo em que dá pra ver os dois braços e passos vistos menos de cima
for (const [id, v] of Object.entries({ g_padrao: { cam: 76, tilt: 8 }, g_alta: { cam: 118, tilt: 8 }, g_peek: { cam: 80, tilt: 8 }, gmt_alta: { cam: 118, tilt: 8 }, gmt_fechada: { cam: 118, tilt: 8 }, passos: { cam: 28, tilt: 30 }, passoL: { cam: 12, tilt: 46 } })) {
  const t = TECHNIQUES.find(x => x.id === id); Object.assign(t, v); fitView(t);
}

// revisão do Rick (v3.60): ângulos em que se entende o movimento e sequências mais devagar
for (const [id, v] of Object.entries({ cotoveladadesce: { cam: 42, tilt: 10 }, uramawashi: { cam: 0, tilt: 14 }, ganchocorpo: { cam: 92, tilt: 16 } })) {
  const t = TECHNIQUES.find(x => x.id === id); Object.assign(t, v); fitView(t);
}
for (const [id, o, q] of [
  ['cotovelocorpo', { d: 1.24 }, [G, { ...BHOOK, _over: 'L' }, { ...BHOOK, _over: 'L' }, G, { ...BCROSS, _over: 'R' }, { ...BCROSS, _over: 'R' }, G]]
]) { const t = TECHNIQUES.find(x => x.id === id); t.partner = { ...o, zmax: 1.05 }; t.cam = 14; t.tilt = 10; t.frames.forEach((f, i) => { f.q = q[i]; }); fitView(t); }
// a luva do azul para no cotovelo, com a marca do impacto ali (é isso que mostra a defesa)
{ const t = TECHNIQUES.find(x => x.id === 'cotovelocorpo');
  for (const [i, el, w] of [[1, 'elR', 'wL'], [4, 'elL', 'wR']]) {
    const e = solve(t.frames[i].p)[el], q = { ...t.frames[i].q, [w]: [t.partner.d - e[0] - 0.07, e[1], -e[2]] };
    Object.assign(t.frames[i], { q, fx: el, hit: true, hi: [el] }); Object.assign(t.frames[i + 1], { q, hi: [el] });
  }
  t.frames = [t.frames[0], t.frames[4], t.frames[5], t.frames[6]]; // só o lado que aparece pra câmera
}
// guarda do gyaku e do contra no tempo: a mão de trás fica recolhida embaixo, pra um braço não cruzar o outro
for (const id of ['gyaku', 'deai', 'oizuki']) { const t = TECHNIQUES.find(x => x.id === id); const abre = o => o === KA ? { ...KA, hR: [0.04, -0.2, -0.14], eR: [-1, -0.4, -0.3] } : o; for (const f of t.frames) { f.p = { ...abre(f.p), _act: '-armR' }; if (f.q) f.q = { ...abre(f.q), _act: '-armR' }; } // o braço de trás passa sempre por trás do tronco
  if (id === 'deai') fitView(t); }
// agarrar o chute: o azul só abaixa a mão do lado do chute, ao lado do corpo; a outra fica no queixo
{ const t = TECHNIQUES.find(x => x.id === 'agarrachute');
  const queixo = { hL: [0.24, 0.24, 0.08], eL: [0.2, -1, 0.2] };
  const meia = { ...queixo, hR: [0.18, -0.04, -0.18], eR: [-0.2, -1, -0.4] };   // descendo
  const baixa = { ...queixo, hR: [0.08, -0.34, -0.22], eR: [-0.3, -0.6, -0.8] }; // embaixo
  t.frames.forEach((fr, i) => {
    const q = { ...qOf(t, i) }; delete q.wL; delete q.wR; delete q._act;
    const lado = i === 0 || i === t.frames.length - 1 ? { ...queixo, hR: G.hR, eR: [-0.2, -1, -0.3] } : i === 1 ? meia : baixa;
    fr.q = { ...q, ...lado };
  }); }
// pêndulo sem o adversário (o gancho dele só confundia): os movimentos do vermelho são os mesmos
{ const t = TECHNIQUES.find(x => x.id === 'pendulo'); delete t.partner; t.pdepth = false; for (const f of t.frames) { delete f.q; delete f.pfx; f.fx = null; } t.ox = 0; t.oy = 0; fitView(t); t.zoom *= 0.88; t.oy += 14;
  // uma corda parada no alto: enquanto ele está abaixado, a cabeça passa por baixo dela de um lado pro outro (treino da corda)
  t.props = J => {
    if (J.head[1] > 1.38) return [];
    const a = [-0.45, 1.6, 0.14], b = [1.0, 1.6, 0.14];
    return [{ k: 'line', a, b, w: 11, c: 'varao', layer: 'front' }, { k: 'line', a, b, w: 7, c: 'vara', layer: 'front' }];
  }; }
// soto-uke e uchi-uke vistos de frente, com a seta do caminho do braço: um fecha, o outro abre
for (const id of ['sotouke', 'uchiuke']) { const t = TECHNIQUES.find(x => x.id === id); t.cam = 125; t.tilt = 8; t.depth = false; fitView(t);
  t.rota = [0, .2, .4, .6, .8, 1].map(k => solve(mix(t.frames[1].p, t.frames[2].p, k)).haL); }
// esquiva: o azul entra como na versão antiga (pés parados no chão, o corpo se joga junto com o soco),
// com o jab novo atravessando por cima do vermelho. Os braços dele ficam sempre na mesma camada, pra não piscar.
{ const t = TECHNIQUES.find(x => x.id === 'esquiva');
  // o braço do direto fica dobrado, com a luva ao lado do rosto, até a hora de soltar o direto
  const queixo = q => { const H = solve(q).head; return { ...q, wR: [H[0] + 0.06, H[1] - 0.02, H[2] + 0.17], eR: [-0.3, -1, 0.2] }; };
  const fixo = q => ({ ...q, _over: 'L' }); // igual em TODOS os quadros: se mudar no meio, um braço pula por cima do outro
  const guarda = fixo(queixo({ ...G, wL: solve(G).haL }));
  const jab = fixo(queixo({ ...JAB, p: [0.22, 0.83, 0], lean: 22, wL: [1.15, 1.12, -0.02] }));
  const direto = fixo({ ...CROSS, eR: [-0.2, -1, -0.4], wL: solve(CROSS).haL, wR: solve(CROSS).haR });
  [guarda, jab, jab, guarda, direto, direto, guarda].forEach((q, i) => { t.frames[i].q = q; });
}
// overhand: o braço de trás fica sempre atrás da cabeça (antes trocava de camada no meio e piscava)
for (const f of TECHNIQUES.find(x => x.id === 'overhand').frames) f.p = { ...f.p, _act: '-armR' };
// shoulder roll: sozinho, na mesma guarda philly shell. Os braços ficam presos no corpo; só o tronco vira e vai pra trás.
{ const t = TECHNIQUES.find(x => x.id === 'rolamento');
  const rola = { ...GU_PHILLY, p: [-0.18, 0.81, 0.02], lean: -16, cy: -86, py: -56 };
  const [a, b, c, , e] = t.frames; // sem o direto no desenho: de frente ele se embolava com a defesa (o texto continua explicando)
  t.frames = [{ ...a, p: GU_PHILLY, d: 600 }, { ...b, p: rola, d: 320 }, { ...c, p: rola, d: 520 }, { ...e, p: GU_PHILLY, d: 420, step: 2 }];
  delete t.partner; for (const f of t.frames) { delete f.q; f.fx = null; f.hit = false; }
  t.cam = 98; t.tilt = 10; t.ox = 0; t.oy = 0; fitView(t);
}
for (const [id, k] of Object.entries({ rolamento: 1.5, cotovelocorpo: 1.3, um_dois: 2, um_dois_tres: 2.1, um_um_dois: 2.1, dois_chute: 2, finta: 1.6, ushirogeri: 1.4, uramawashi: 1.7 })) for (const f of TECHNIQUES.find(x => x.id === id).frames) f.d = Math.round(f.d * k);

// ============================================================
// Golpes novos (v3.61, 2026-12-11). Regras das revisões do Rick: um boneco só (não embola), o braço de trás
// não passa por cima do corpo, o braço nunca cobre a própria cabeça, o pé acompanha a perna e a câmera
// mostra o movimento.
// ============================================================
// ---------- Boxe ----------
const RH_LOAD = P({ p: [-0.02, 0.83, 0.02], cy: -58, py: -48, lean: 14, hR: [0.2, 0.18, -0.14] });
const RH_MID = P({ p: [0.03, 0.84, 0.01], cy: -16, py: -20, lean: 13, hR: [0.3, 0.2, -0.5], eR: [-0.3, 0.3, -1], fR: [-0.28, 0.03, 0.11], tR: [0.7, -0.2, 0.55] });
const RH = P({ p: [0.08, 0.84, 0.02], cy: 20, py: 2, lean: 14, hR: [0.46, 0.2, 0.04], eR: [-0.1, 0.35, -1], hL: [0.16, 0.22, 0.1], fR: [-0.27, 0.05, 0.1], tR: [0.8, -0.35, 0.55] });
const BUP_DIP = P({ p: [0.04, 0.66, 0], lean: 28, cy: -58, py: -48, hL: [0.2, -0.3, 0.14], eL: [-0.6, -1, 0.3] });
const BUP = P({ p: [0.12, 0.76, 0], lean: 22, cy: -22, py: -22, hL: [0.5, -0.08, 0.02], eL: [0.1, -1, 0.2], hR: [0.16, 0.24, -0.1] });
const CHK_OUT = { ...HOOK, p: [-0.06, 0.84, 0.14], py: 14, cy: 26, fR: [-0.34, 0.02, 0.42], tR: [0.9, 0, 0.2] };
const CHK_END = P({ p: [-0.04, 0.85, 0.16], py: -20, cy: -28, fL: [0.3, 0, 0.02], fR: [-0.36, 0, 0.42] });
const AB_IN = P({ p: [0.1, 0.84, 0], lean: 14, cy: -30, hL: [0.6, 0.12, 0.2], hR: [0.56, 0.12, -0.2], eL: [0, -0.6, 1], eR: [0, -0.6, -1] });
const AB = P({ p: [0.2, 0.82, 0], lean: 24, cy: -26, hL: [0.42, -0.08, -0.04], hR: [0.4, -0.06, 0.06], eL: [0, -0.5, 1], eR: [0, -0.5, -1] });
// ---------- Muay thai ----------
const INS_CH = P({ p: [-0.02, 0.89, 0.02], py: -50, cy: -48, lean: -2, fL: [0.24, 0.34, -0.34], kL: [0.8, 0.6, -0.6], tL: [0.7, -0.6, -0.3], fR: [-0.28, 0, 0.12] });
const INS = P({ p: [0.02, 0.88, 0.02], py: -58, cy: -52, lean: -10, fL: [0.86, 0.36, 0.1], kL: [0.2, 1, -0.2], tL: [0.8, -0.3, 0.45], fR: [-0.28, 0, 0.12] });
const SUP_LOAD = P({ p: [0.18, 0.86, 0], lean: 8, cy: -40, fL: [0.42, 0, -0.12], fR: [0.34, 0.42, 0.12], kR: [1, 0.5, 0], tR: [0.4, -1, 0] });
const SUP = P({ p: [0.52, 1.02, 0], lean: 20, cy: 14, py: 4, hR: [0.9, 0.18, 0.02], hL: [0.14, 0.2, 0.14], fL: [0.62, 0.3, -0.12], kL: [1, 0.2, 0], tL: [0.5, -0.9, 0], fR: [-0.12, 0.52, 0.14], kR: [0.4, -1, 0], tR: [-0.6, -0.8, 0] });
const SUP_LAND = P({ p: [0.62, 0.8, 0], lean: 14, cy: 0, py: -10, hR: [0.5, 0.2, -0.04], fL: [0.94, 0, -0.12], fR: [0.34, 0, 0.12] });
const SPIN_HANDS = { hL: [0.2, 0.2, 0.08], hR: [0.18, 0.22, -0.08], eL: [0.1, -1, 0.2], eR: [0.1, -1, -0.2] };
const SPIN_PE = P({ ...SPIN_HANDS, p: [0.08, 0.84, 0], py: -105, cy: -78, fL: [0.38, 0, -0.08], tL: [-0.6, 0, 0.75] });
const SPIN_T = P({ ...SPIN_HANDS, p: [0.12, 0.85, 0], py: -160, cy: -165, ay: -165, lean: 6, fL: [0.38, 0, -0.08], tL: [-0.8, 0, 0.5], fR: [-0.08, 0.03, 0.2], tR: [-0.7, -0.1, 0.6] });
const SPIN_E = P({ ...SPIN_HANDS, p: [0.22, 0.85, 0], py: -185, cy: -205, ay: -205, lean: -6, hR: [-0.08, 0.2, -0.2], eR: [-1, 0.2, -0.5], fL: [0.38, 0, -0.08], tL: [-0.2, 0, -1], fR: [0.52, 0, 0.18], tR: [-0.7, 0, 0.6] });
// ---------- Karatê ----------
const HIKI = { hL: [0.02, -0.22, 0.18], eL: [-1, -0.3, 0.3] }; // punho da frente recolhido na cintura
const HIZA_PEGA = KP({ p: [0.1, 0.84, 0], py: -30, cy: -35, lean: 8, hL: [0.52, 0.18, 0.08], hR: [0.5, 0.18, -0.08], eL: [0, -0.5, 1], eR: [0, -0.5, -1] });
const HIZA = KP({ p: [0.16, 0.92, 0.02], py: 5, cy: -12, lean: -10, hL: [0.4, -0.04, 0.08], hR: [0.4, -0.04, -0.08], eL: [0, -0.4, 1], eR: [0, -0.4, -1], fR: [0.24, 0.62, 0.06], kR: [1, 0.7, 0], tR: [0.2, -1, 0] });
const EMPI_L = KP({ p: [0.1, 0.8, 0], py: -40, cy: -48, hR: [0.12, 0.28, -0.14], eR: [0.1, 0.25, -1], hL: [0.46, 0.14, 0.04] });
const EMPI = KP({ ...HIKI, p: [0.16, 0.8, 0], py: -2, cy: 28, lean: 8, hR: [0.14, 0.27, 0.16], eR: [1, 0.25, -0.15], fR: [-0.4, 0.04, 0.14], tR: [0.9, -0.2, 0.4] });
const SHU_L = KP({ cy: -68, hR: [-0.04, 0.36, -0.3], eR: [-0.2, -0.1, -1], hL: [0.48, 0.14, 0.02] });
const SHU_MID = KP({ p: [0.08, 0.8, 0], py: -30, cy: -20, hR: [0.32, 0.3, -0.48], eR: [-0.4, 0, -1], hL: [0.3, -0.02, 0.14] });
const SHU = KP({ ...HIKI, p: [0.14, 0.79, 0], py: -8, cy: 14, lean: 8, hR: [0.68, 0.24, 0.04], eR: [-0.1, 0, -1], fR: [-0.42, 0.03, 0.14], tR: [0.8, -0.15, 0.55] });
const KAK_UP = KP({ p: [0.02, 0.9, 0], py: -22, cy: -30, lean: -20, fR: [0.52, 1.72, 0.04], kR: [-1, 0.4, 0], tR: [-0.4, 1, 0] });
const KAK = KP({ p: [0.12, 0.9, 0], py: -15, cy: -25, lean: -10, fR: [0.84, 1.08, 0.04], kR: [0, 1, 0], tR: [0.5, 0.85, 0] });
const USHM_MAO = { hL: [0.18, 0.1, 0.07], hR: [0.18, 0.08, -0.07], eL: [0.1, -1, 0.15], eR: [0.1, -1, -0.15] };
const USHM_A = KP({ ...USHM_MAO, p: [0.14, 0.9, 0], py: -165, cy: -162, ay: -162, lean: 42, fL: [0.26, 0, -0.08], tL: [-1, 0, 0.2], fR: [0.86, 1.12, -0.46], kR: [0, -1, 0], tR: [0.1, -1, 0] });
const USHM = KP({ ...USHM_MAO, p: [0.16, 0.9, 0], py: -195, cy: -190, ay: -190, lean: 44, fL: [0.26, 0, -0.08], tL: [-0.9, 0, -0.35], fR: [0.98, 1.36, 0.04], kR: [0, -1, 0], tR: [0, -1, 0.1] });
const USHM_FIM = KP({ ...USHM_MAO, p: [0.16, 0.89, 0], py: -222, cy: -212, ay: -212, lean: 28, fL: [0.26, 0, -0.08], tL: [-0.65, 0, -0.75], fR: [0.55, 0.95, 0.52], kR: [-0.3, -1, 0], tR: [-0.3, -1, 0.3] });
// ---------- Jiu-jitsu: só treino sozinho (em dupla os bonecos embolam) ----------
const FS0 = { ...LIE, tw: 0, ext: 0 };
const FS1 = { ...SHRIMP1, ext: 0 };
const FS2 = { ...SHRIMP2, ext: 0 };
// queda de costas: senta, rola e bate os braços no chão, queixo no peito. Mãos sempre em coordenada do mundo.
const UK0 = { ...LIE, p: [0.12, 0.36, 0], lean: -4, ext: -10, wL: [0.62, 0.66, -0.16], wR: [0.62, 0.66, 0.16], fL: [0.5, 0, -0.16], fR: [0.5, 0, 0.16] };
const UK1 = { ...UK0, p: [0.1, 0.14, 0], lean: -45, ext: -20, wL: [0.34, 0.52, -0.2], wR: [0.34, 0.52, 0.2], fL: [0.6, 0.18, -0.16], fR: [0.6, 0.18, 0.16] };
const UK2 = { ...UK0, p: [0.12, 0.16, 0], lean: -94, ext: -26, wL: [-0.02, 0.03, -0.52], wR: [-0.02, 0.03, 0.52], eL: [0, 1, -0.3], eR: [0, 1, 0.3], fL: [0.45, 0.72, -0.16], fR: [0.45, 0.72, 0.16], kL: [-0.4, 1, 0], kR: [-0.4, 1, 0] };
const NOVOS_61 = [
  TS('cruzadotras', ['boxe', 'muaythai'], 'Socos', 'Cruzado de trás', 'O cruzado com a mão de trás: curto e muito forte.',
    [F(G, 480, 0), F(RH_LOAD, 200, 0, { e: 'load' }), F(RH_MID, 110, 1, { e: 'lin', fx: 'haR', hi: ['pel', 'anR'] }), F(RH, 130, 2, { e: 'snap', fx: 'haR', hit: true }), F(RH, 140, 2), F(G, 360, 3)],
    ['Peso um pouco na perna de trás.', 'Gire o pé de trás e o quadril pra dentro.', 'Braço em ~90°, o punho segue o giro do tronco.', 'Volte rápido pra guarda.'],
    ['Abrir o braço antes de bater.', 'Girar só o braço, sem o quadril.', 'Baixar a mão da frente.'], { cam: 20, tilt: 36 }),
  TS('uppercorpo', ['boxe', 'muaythai'], 'Socos', 'Uppercut no corpo', 'Desce e sobe o punho nas costelas ou no estômago.',
    [F(G, 480, 0), F(BUP_DIP, 260, 0, { e: 'load', hi: ['knL', 'knR'] }), F(BUP, 170, 1, { e: 'snap', fx: 'haL', hit: true, hi: ['pel'] }), F(BUP, 180, 2), F(G, 360, 3)],
    ['Dobre os joelhos pra descer.', 'Suba o punho curto, palma pra cima, empurrando com a perna.', 'A outra mão fica no rosto.', 'Suba em guarda.'],
    ['Abrir o cotovelo.', 'Curvar só as costas.', 'Baixar a mão de trás.'], { cam: 20 }),
  TS('checkhook', ['boxe'], 'Defesa', 'Check hook', 'Solta o cruzado e sai girando enquanto ele avança.',
    [F(G, 520, 0), F(HOOK_LOAD, 200, 0, { e: 'load' }), F(HOOK_MID, 100, 0, { e: 'lin', fx: 'haL' }), F(HOOK, 130, 1, { e: 'snap', fx: 'haL', hit: true }), F(CHK_OUT, 260, 2, { hi: ['anR'] }), F(CHK_END, 280, 3), F(G, 400, 3)],
    ['Espere ele vir pra frente.', 'Solte o cruzado com a mão da frente.', 'Ao mesmo tempo, gire levando o pé de trás pro lado.', 'Você sai da linha, já em guarda.'],
    ['Ficar parado na frente dele.', 'Girar sem soltar o soco.', 'Cruzar os pés.'], { cam: 14, tilt: 42 }),
  TS('clinchboxe', ['boxe'], 'Defesa', 'Clinch (amarrar)', 'Cola no adversário e prende os braços dele pra ganhar tempo.',
    [F(G, 520, 0), F(AB_IN, 280, 0, { hi: ['haL', 'haR'] }), F(AB, 260, 1, { hi: ['elL', 'elR'] }), F(AB, 700, 2), F(AB_IN, 240, 3), F(G, 380, 3)],
    ['Dê um passo pra dentro com as mãos abertas.', 'Abrace por cima dos braços dele e aperte os cotovelos.', 'Cabeça colada, peso um pouco em cima dele.', 'Quando o juiz separar, saia em guarda.'],
    ['Entrar de longe com os braços abertos.', 'Deixar a cabeça solta.', 'Ficar segurando sem apertar.'], { cam: 40, tilt: 14 }),
  TS('chuteinterno', ['muaythai'], 'Chutes', 'Chute por dentro da coxa', 'Rápido, com a perna da frente, na parte de dentro da coxa dele.',
    [F(G, 480, 0), F(INS_CH, 200, 0, { hi: ['knL'] }), F(INS, 150, 1, { e: 'snap', fx: 'anL', hit: true, hi: ['pel'] }), F(INS, 130, 2), F(INS_CH, 180, 3), F(G, 360, 3)],
    ['Tire o pé da frente do chão, abrindo um pouco pra fora.', 'Bata de fora pra dentro com a canela.', 'Mãos no rosto o tempo todo.', 'Volte o pé pra base.'],
    ['Avisar o chute levando o corpo antes.', 'Acertar com os dedos.', 'Baixar a guarda.'], { cam: 25, tilt: 12 }),
  TS('superman', ['muaythai'], 'Socos', 'Superman punch', 'Finge um chute, salta e solta o direto no ar.',
    [F(G, 520, 0), F(SUP_LOAD, 260, 0, { hi: ['knR'] }), F(SUP, 210, 1, { e: 'snap', fx: 'haR', hit: true, hi: ['pel'] }), F(SUP, 150, 2), F(SUP_LAND, 240, 3), F(G, 480, 3)],
    ['Suba o joelho de trás como se fosse chutar.', 'Salte jogando essa perna pra trás e mande o direto.', 'A outra mão fica no rosto.', 'Caia equilibrado e volte à guarda.'],
    ['Saltar de muito longe.', 'Baixar a mão da frente.', 'Cair com as pernas esticadas.'], { cam: 12 }),
  TS('cotovelogiratorio', ['muaythai'], 'Joelhos e cotovelos', 'Cotovelada giratória', 'Gira de costas e acerta com o cotovelo.',
    [F(G, 520, 0), F(SPIN_PE, 300, 0, { fx: 'anL', hi: ['anL'] }), F(SPIN_T, 260, 1), F(SPIN_E, 190, 2, { e: 'snap', fx: 'elR', hit: true, hi: ['pel'] }), F(SPIN_E, 220, 2), F(SPIN_T, 240, 3), F(SPIN_PE, 220, 3), F(G, 380, 3)],
    ['Gire sobre o pé da frente.', 'Olhe por cima do ombro antes de soltar o braço.', 'O cotovelo vem na altura da cabeça.', 'Volte pelo mesmo caminho.'],
    ['Girar sem olhar.', 'Esticar o braço.', 'Perder o equilíbrio.'], { cam: 8, tilt: 12 }),
  TS('hizageri', ['karate'], 'Chutes', 'Hiza-geri (joelhada)', 'Puxa o adversário e sobe o joelho.',
    [F(KA, 480, 0), F(HIZA_PEGA, 240, 0, { hi: ['haL', 'haR'] }), F(HIZA, 170, 1, { e: 'snap', fx: 'knR', hit: true, hi: ['pel'] }), F(HIZA, 160, 2), F(HIZA_PEGA, 240, 3), F(KA, 340, 3)],
    ['Estique as duas mãos pra agarrar.', 'Puxe pra baixo e suba o joelho com o quadril.', 'Ponta do pé pra baixo.', 'Volte pra base.'],
    ['Subir o joelho sem o quadril.', 'Soltar as mãos antes.', 'Curvar as costas.'], { gloves: false, cam: 10 }),
  TS('empi', ['karate'], 'Socos', 'Empi-uchi (cotovelada)', 'O golpe de perto: o cotovelo entra com o giro do quadril.',
    [F(KA, 480, 0), F(EMPI_L, 240, 0, { e: 'load', fx: 'elR' }), F(EMPI, 150, 1, { e: 'snap', fx: 'elR', hit: true, hi: ['pel'] }), F(EMPI, 200, 2), F(KA, 380, 3)],
    ['Prepare o cotovelo na altura do ombro.', 'Gire o quadril e passe o cotovelo na frente.', 'A outra mão puxa firme pra cintura.', 'Volte à base.'],
    ['Usar de longe.', 'Girar só o braço.', 'Levantar o ombro demais.'], { gloves: false, cam: 0, tilt: 12 }),
  TS('shutouchi', ['karate'], 'Socos', 'Shuto-uchi (mão em faca)', 'Corta de fora pra dentro com o lado da mão aberta.',
    [F(KA, 480, 0), F(SHU_L, 260, 0, { e: 'load', fx: 'haR' }), F(SHU_MID, 100, 1, { e: 'lin', fx: 'haR', hi: ['pel'] }), F(SHU, 130, 2, { e: 'snap', fx: 'haR', hit: true }), F(SHU, 200, 2), F(KA, 380, 3)],
    ['Leve a mão aberta pra perto da orelha.', 'Gire o quadril e abra o caminho em arco.', 'Acerte com o lado da mão, na altura do pescoço.', 'Volte à base.'],
    ['Bater com os dedos.', 'Girar só o braço.', 'Esquecer de puxar a outra mão.'], { gloves: false, cam: 0, tilt: 12 }),
  TS('kakato', ['karate'], 'Chutes', 'Kakato-otoshi (chute machado)', 'A perna sobe reta e desce batendo com o calcanhar.',
    [F(KA, 500, 0), F(MAE_CH, 220, 0, { hi: ['knR'] }), F(KAK_UP, 300, 1, { fx: 'anR' }), F(KAK_UP, 130, 1), F(KAK, 150, 2, { e: 'snap', fx: 'anR', hit: true, hi: ['pel'] }), F(KAK, 140, 2), F(MAE_CH, 220, 3), F(KA, 360, 3)],
    ['Levante o joelho.', 'Estique a perna bem acima do alvo.', 'Desça com força, batendo com o calcanhar.', 'Recolha e volte à base.'],
    ['Tentar sem alongar antes.', 'Cair com o pé solto no chão.', 'Abaixar as mãos.'], { gloves: false, cam: 6 }),
  TS('ushiromawashi', ['karate'], 'Chutes', 'Ushiro-mawashi-geri (gancho giratório)', 'Gira de costas e varre o alvo com o calcanhar.',
    [F(KA, 520, 0), F(USH_PE, 320, 0, { fx: 'anL', hi: ['anL'] }), F(USH_T, 280, 0), F(USH_CH, 240, 1, { hi: ['knR'] }), F(USHM_A, 220, 2, { e: 'lin', fx: 'anR' }), F(USHM, 160, 2, { e: 'lin', fx: 'anR', hit: true, hi: ['pel'] }), F(USHM_FIM, 200, 2, { e: 'lin', fx: 'anR' }), F(USH_CH, 300, 3), F(USH_T, 260, 3), F(USH_PE, 240, 3), F(KA, 400, 3)],
    ['Gire sobre o pé da frente e olhe por cima do ombro.', 'Recolha o joelho.', 'Estique a perna e varra de um lado pro outro com o calcanhar.', 'Recolha e volte pelo mesmo caminho.'],
    ['Girar sem olhar.', 'Chutar antes de virar o pé de apoio.', 'Perder o equilíbrio no fim.'], { gloves: false, cam: 10, tilt: 14 }),
  TS('fugasolo', ['jiu'], 'Chão', 'Fuga de quadril (sozinho)', 'O treino que ensina a sair de baixo, sem precisar de parceiro.',
    [F(FS0, 600, 0), F(FS1, 420, 1, { hi: ['anL', 'anR'] }), F(FS2, 460, 2, { fx: 'pel', hi: ['pel'] }), F(FS2, 400, 2), F(FS0, 650, 3)],
    ['Deitado de costas, pés plantados perto do quadril.', 'Vire de lado, apoiado no ombro e no pé.', 'Empurre com o pé e jogue o quadril pra trás, mãos pra frente.', 'Volte e faça pro outro lado.'],
    ['Ficar reto de costas.', 'Mexer só as pernas.', 'Apoiar na cabeça.'], { gloves: false, cam: 30 }),
  TS('ukemi', ['jiu', 'karate'], 'Chão', 'Queda de costas (ushiro ukemi)', 'Aprender a cair sem se machucar vem antes de qualquer queda.',
    [F(UK0, 700, 0), F(UK1, 320, 1, { e: 'lin' }), F(UK2, 240, 2, { e: 'snap', fx: 'haL', hit: true }), F(UK2, 600, 2), F(UK1, 450, 3), F(UK0, 450, 3)],
    ['Comece agachado, queixo no peito.', 'Sente e role pra trás com as costas redondas.', 'Bata os dois braços no chão, um pouco afastados do corpo.', 'Volte sem apoiar o cotovelo.'],
    ['Deixar a cabeça bater.', 'Apoiar as mãos pra trás.', 'Cair com as costas duras.'], { gloves: false, cam: 24, tilt: 18 }),
];
TECHNIQUES.push(...NOVOS_61);
// o braço que bate passa por trás da própria cabeça, igual em todos os quadros (senão ele pula de camada)
for (const t of NOVOS_61) if (['empi', 'shutouchi'].includes(t.id)) for (const f of t.frames) f.p = { ...f.p, _act: '-armR' };
for (const t of NOVOS_61) fitView(t);
// v3.61, revisão do Rick: check hook, clinch e chute por dentro ganham o boneco azul.
// O azul anda dando passos (o pé levanta antes de mudar de lugar) e todos os quadros dele têm os mesmos campos.
{ const acha = id => NOVOS_61.find(t => t.id === id);
  const B = (o = {}) => ({ ...G, tL: [1, 0, -0.2], tR: [0.5, 0, 0.85], ...o });
  // pel = quanto o tronco avançou; fe/fr = quanto cada pé avançou; le/lr = altura do pé no ar
  const anda = (pel, fe, fr, le = 0, lr = 0, o = {}) => B({ ...o, p: [pel, o.y ?? 0.86, 0], fL: [0.38 + fe, le, -0.12], fR: [-0.3 + fr, lr, 0.12] });
  const dupla = (t, o, q) => { t.partner = o; t.cam = o.cam; t.tilt = o.tilt; t.frames.forEach((f, i) => { f.q = q[i]; }); fitView(t); };
  { // check hook: o azul avança com o direto, leva o cruzado e passa reto, porque o vermelho saiu girando
    const t = acha('checkhook');
    t.frames[4].p = { ...t.frames[4].p, p: [-0.06, 0.84, 0.34], fR: [-0.34, 0.02, 0.62], fL: [0.38, 0, 0.04] };
    t.frames[5].p = { ...t.frames[5].p, p: [-0.04, 0.85, 0.38], fL: [0.3, 0, 0.22], fR: [-0.36, 0, 0.64] };
    t.frames.splice(6, 0, F(P({ p: [-0.02, 0.86, 0.18], fL: [0.36, 0.09, 0.02], fR: [-0.34, 0, 0.36] }), 260, 3));
    const d = 1.6, soco = { cy: -8, lean: 8, hR: [0.66, 0.16, 0.02], hL: [0.16, 0.2, 0.1] };
    const s3 = d - solve(t.frames[3].p).haL[0] - 0.13 - solve(B(soco)).head[0];
    dupla(t, { d, cam: -10, tilt: 45, zmax: 1.05 }, [
      anda(0, 0, 0),
      anda(s3 * 0.3, s3 * 0.45, 0, 0.1),
      anda(s3 * 0.65, s3 * 0.8, s3 * 0.3, 0, 0.06, { cy: -55 }),
      anda(s3, s3, s3 * 0.8, 0, 0, soco),
      anda(s3 + 0.14, s3 + 0.22, s3 * 0.9, 0.08, 0, { ...soco, lean: 24, y: 0.82 }),
      anda(s3 + 0.22, s3 + 0.32, s3 + 0.12, 0, 0, { lean: 20, y: 0.82 }),
      anda(s3 * 0.5, s3 * 0.6, s3 * 0.35, 0, 0.09),
      anda(0, 0, 0)
    ]); }
  { // clinch: os dois se aproximam e os braços do vermelho dão a volta no azul, até as costas dele
    const t = acha('clinchboxe'), d = 1.45;
    const preso = { lean: 16, cy: -30, hL: [0.3, -0.34, 0.2], hR: [0.3, -0.34, -0.2], eL: [-0.4, -1, 0.5], eR: [-0.4, -1, -0.5] };
    const cabV = solve(t.frames[2].p).head, cabA = solve(B(preso)).head;
    const s = d - cabV[0] - 0.2 - cabA[0], dz = cabV[2] + 0.17 + cabA[2];
    const azul = solve(anda(s, s, s * 0.85, 0, 0, preso)).chest, cx = d - azul[0], cy = azul[1], cz = dz - azul[2];
    const q = [
      anda(0, 0, 0),
      anda(s * 0.6, s * 0.8, s * 0.25, 0, 0.06),
      anda(s, s, s * 0.85, 0, 0, preso),
      anda(s, s, s * 0.85, 0, 0, preso),
      anda(s * 0.55, s * 0.7, s * 0.3, 0.07, 0),
      anda(0, 0, 0)
    ];
    // por frame: 0 = guarda, 1 = braços abertos entrando, 2 = abraçado
    const fase = [0, 1, 2, 2, 1, 0];
    t.frames.forEach((fr, i) => {
      const J = solve(fr.p), k = fase[i];
      const w = k === 2 ? { wL: [cx + 0.13, cy + 0.04, cz - 0.1], wR: [cx + 0.13, cy - 0.08, cz + 0.1] }
        : k === 1 ? { wL: [cx - 0.2, cy + 0.08, cz - 0.42], wR: [cx - 0.2, cy + 0.02, cz + 0.42] }
        : { wL: J.haL, wR: J.haR };
      const e = k ? { eL: [0.1, -0.35, 1], eR: [0.1, -0.35, -1] } : { eL: [-0.25, -1, 0.55], eR: [-0.25, -1, -0.55] };
      fr.p = { ...fr.p, ...w, ...e, _act: 'armL -armR legL -legR' };
      delete fr.hi;
    });
    // camadas: o braço de trás do vermelho passa por trás do azul; o da frente, por cima das costas dele
    dupla(t, { d, cam: -12, tilt: 18, zmax: 1.12, ord: 'mb pb pt pn ps ph pf mt mn ms mh mf' }, q.map(x => ({ ...x, _dz: +dz.toFixed(3) }))); }
  { // chute por dentro: o azul está em guarda e a perna da frente dele abre com a batida
    const t = acha('chuteinterno'), pe = solve(t.frames[2].p).anL, joelho = solve(B()).knL;
    const d = +(pe[0] + joelho[0] + 0.05).toFixed(3), dz = +(pe[2] + joelho[2] - 0.08).toFixed(3);
    const firme = B({ p: [0, 0.86, 0] }), bateu = B({ p: [-0.04, 0.81, 0], lean: 18, fL: [0.34, 0.05, -0.28], hL: [0.3, 0.08, 0.1] });
    dupla(t, { d, cam: 22, tilt: 18, zmax: 1.05 }, [firme, firme, bateu, bateu, firme, firme].map(x => ({ ...x, _dz: dz }))); }
}

// braço de trás apagado (ver depth no rig.js). Ficam de fora as guardas que o Rick aprovou como estão e as de chão em camadas.
const SEM_DEPTH = ['g_peek', 'rolamento', 'g_philly', 'g_longa', 'g_cruzada', 'g_baixa', 'gmt_longa', 'pendulo'];
// qual braço fica atrás é decidido uma vez, pela pose inicial de cada boneco
const bracoDeTras = (pose, cam) => { const J = solve(pose), a = cam * D, z = p => -p[0] * Math.sin(a) + p[2] * Math.cos(a), d = z(J.shR) - z(J.shL); return Math.abs(d) > 0.07 ? (d > 0 ? 'R' : 'L') : false; };
for (const t of TECHNIQUES) if (!SEM_DEPTH.includes(t.id) && !t.partner?.ord) {
  t.depth = bracoDeTras(t.frames[0].p, t.cam);
  const q = t.partner && qOf(t, 0);
  if (q) t.pdepth = bracoDeTras({ ...q, py: (q.py ?? -40) + 180, cy: (q.cy ?? -45) + 180, ay: (q.ay ?? 0) + 180 }, t.cam);
}

export const CATS = ['Socos', 'Combinações', 'Chutes', 'Joelhos e cotovelos', 'Defesa', 'Guardas', 'Movimentação', 'Quedas', 'Chão', 'Guarda e passagem'];

export const TIRED = {
  title: 'Por que eu canso?',
  sub: 'Na maioria das vezes, o pulmão aguenta. São estes furos que esvaziam o tanque.',
  items: [
    ['Prende a respiração', 'Solte um "tss" curto em cada golpe. Respiração travada = cansaço dobrado.', null],
    ['Tensão o tempo todo', 'Ombros e mãos soltos entre os golpes; só aperta no impacto. Músculo tenso gasta energia parado.', null],
    ['Começa rápido demais', 'Os primeiros 30 s decidem o round: comece no ritmo que você aguenta até o fim e acelere no final.', null],
    ['Base aeróbia fraca', 'É ela que recupera você no minuto de descanso. 2 treinos leves e longos por semana fazem diferença.', 'mt-energia'],
    ['Tanque vazio', 'Pouco carboidrato ou pouco sono derrubam o desempenho mais do que parece.', 'carb-combate']
  ]
};
// versão da pessoa: muda a linguagem pelo esporte, a ordem pelo nível e pelo objetivo; mostra os 4 que mais importam
export function tiredFor(sport, level = 'intermediario', weak = []) {
  const it = Object.fromEntries(TIRED.items.map(x => [x[0], [...x]]));
  if (sport === 'jiu') {
    it['Prende a respiração'] = ['Prende a respiração', 'Solte o ar quando fizer força (ponte, pegada, explosão). No rola, respirar travado esvazia o tanque.', null];
    it['Tensão o tempo todo'] = ['Aperta tudo o tempo todo', 'Segure só o que importa e use quadril e peso. Pegada apertada sem parar queima o antebraço.', null];
    it['Começa rápido demais'] = ['Explode sem parar', 'Escapar no desespero cansa e não funciona: escolha o momento da explosão.', null];
  } else if (sport === 'karate') {
    it['Começa rápido demais'] = ['Fica parado no calcanhar', 'No kumite, ficar na ponta dos pés mantém a reação rápida; parado no calcanhar, cada entrada custa o dobro.', null];
  }
  let order = ['Prende a respiração', 'Tensão o tempo todo', 'Começa rápido demais', 'Base aeróbia fraca', 'Tanque vazio'];
  if (level === 'avancado') order = ['Base aeróbia fraca', 'Tanque vazio', 'Começa rápido demais', 'Tensão o tempo todo', 'Prende a respiração'];
  if (weak.some(w => /gas/.test(w))) order = ['Base aeróbia fraca', ...order.filter(k => k !== 'Base aeróbia fraca')];
  return order.map(k => it[k]).filter(Boolean).slice(0, 4);
}

// pose de impacto (miniatura)
export function peak(t) { return (t.frames.find(f => f.hit) || t.frames[Math.min(2, t.frames.length - 1)]).p; }
// alvo = onde a parte que golpeia chega no impacto (só nos golpes, não no chão/defesa)
export function targetOf(t) {
  const h = t.frames.find(f => f.hit && f.fx && f.fx !== 'pel'); if (!h || !t.gloves || t.partner) return null; // com parceiro, o alvo é ele
  return solve(h.p)[h.fx];
}
// um quadro qualquer (folha de revisão): i = índice do quadro
// parceiro (segundo boneco): q = pose dele no quadro (mesma convenção, olhando pra +X); _d = distância (m)
const UN = p => p && p._un ? p._un.split(' ') : [];
const AC = (p, t) => [...(t.act || []), ...(p && p._act ? p._act.split(' ') : [])];
const WK = p => p && p._wk ? p._wk.split(' ') : [];
function partnerOf(t, q) { if (!t.partner || !q) return null; return { J: placePartner(solve(q), q._d ?? t.partner.d ?? 1.1, q._dz ?? 0), gloves: t.partner.gloves ?? t.gloves, front: !!(q._front ?? t.partner.front), ord: q._ord ?? t.partner.ord ?? null, over: q._over || null, depth: t.pdepth || false, act: q._act ? q._act.split(' ') : null, under: q._un ? q._un.split(' ') : [], wk: q._wk ? q._wk.split(' ') : [] }; }
export function techFrameSVG(t, i) { const k = Math.max(0, Math.min(i, t.frames.length - 1)), f = t.frames[k], J = solve(f.p); return draw(J, { path: t.rota && k > 0 && k < 4 ? t.rota : null, under: UN(f.p), wk: WK(f.p), depth: t.depth, gloves: t.gloves, cam: t.cam, ox: t.ox, oy: t.oy, noshadow: t.noshadow, act: AC(f.p, t), tilt: t.tilt, zoom: t.zoom, target: f.hit ? targetOf(t) : null, props: t.props?.(J), partner: partnerOf(t, qOf(t, k)), ...(t.body || {}) }); }
// meio do caminho entre o quadro i e o próximo (folha de revisão: confere a transição)
export function midFrameSVG(t, i, k = 0.5) { const a = t.frames[i], b = t.frames[(i + 1) % t.frames.length], M = mix(a.p, b.p, k), J = solve(M), qa = qOf(t, i), qb = qOf(t, (i + 1) % t.frames.length); return draw(J, { under: UN(M), wk: WK(M), act: AC(M, t), depth: t.depth, gloves: t.gloves, cam: t.cam, ox: t.ox, oy: t.oy, noshadow: t.noshadow, tilt: t.tilt, zoom: t.zoom, partner: partnerOf(t, qa && qb ? mix(qa, qb, k) : qa || qb) }); }
export function thumbSVG(t) { const k = Math.max(0, t.frames.findIndex(f => f.hit)), J = solve(peak(t)); return draw(J, { cor: t.cor, props: t.props?.(J), ...(t.body || {}), under: UN(peak(t)), wk: WK(peak(t)), depth: t.depth, gloves: t.gloves, cam: t.cam, ox: t.ox, oy: t.oy, noshadow: t.noshadow, act: AC(peak(t), t), tilt: t.tilt, zoom: t.zoom, target: targetOf(t), partner: partnerOf(t, qOf(t, k || Math.floor(t.frames.length / 2))) }); }

// ---------- animação ----------
export function animate(el, tech, onStep) {
  const fr = tech.frames;
  let i = 0, t0 = performance.now() + (tech.loop ? 0 : 700), // começa parado na guarda antes do primeiro golpe
    speed = 1, raf = 0, paused = false, pausedAt = 0, lastStep = -1;
  let trail = [], trail2 = [], burstT = 0, burstP = null, path = [];
  const target = targetOf(tech);
  function frame(now) {
    if (paused) return;
    const nextI = (i + 1) % fr.length, next = fr[nextI];
    let t = (now - t0) / (next.d * speed);
    if (t >= 1) {
      if (next.hit) burstT = now;
      i = nextI; t0 = now; t = 0;
      if (i === 0 && !tech.loop) { t0 = now + 450 * speed; trail = []; trail2 = []; path = []; } // loop (esteira, bike…): emenda direto
    }
    const a = fr[i], b = fr[(i + 1) % fr.length];
    const k = EASE[b.e](Math.max(0, Math.min(1, t)));
    const M = mix(a.p, b.p, k), J = solve(M), qa = qOf(tech, i), qb = qOf(tech, (i + 1) % fr.length), pq = qa && qb ? mix(qa, qb, k) : qa || qb;
    if (b.fx && t > 0) { trail.push(J[b.fx]); if (trail.length > 9) trail.shift(); if (target && b.fx !== 'pel' && (!path.length || Math.hypot(...J[b.fx].map((v, j) => v - path[path.length - 1][j])) > 0.015)) path.push(J[b.fx]); }
    else if (trail.length) trail.shift();
    let burst = null;
    const since = now - burstT;
    if (burstT && since < 260 * speed) { if (a.fx) burstP = J[a.fx]; burst = burstP ? { p: burstP, s: 1.15 - since / (260 * speed) * 0.6 } : null; }
    const show = k > 0.5 ? b : a;
    const po = partnerOf(tech, pq);
    if (b.pfx && po && t > 0) { trail2.push(po.J[b.pfx]); if (trail2.length > 10) trail2.shift(); } else if (trail2.length) trail2.shift();
    const o = { cor: tech.cor, depth: tech.depth, under: UN(M), wk: WK(M), gloves: tech.gloves, partner: po, hi: show.hi, trail: trail.length > 1 ? trail : null, trail2: trail2.length > 1 ? trail2 : null, burst, cam: tech.cam, ox: tech.ox, oy: tech.oy, noshadow: tech.noshadow, act: AC(M, tech), tilt: tech.tilt, zoom: tech.zoom, target: burstT && now - burstT < 550 * speed ? target : null, path: tech.rota ? (i < 3 ? tech.rota : null) : path.length > 2 ? path : null, props: tech.props ? tech.props(J) : null, ...(tech.body || {}) };
    el.innerHTML = tech.view2 ? dual(draw(J, o), draw(J, { ...o, ...tech.view2 })) : draw(J, o);
    if (show.step !== lastStep) { lastStep = show.step; onStep && onStep(show.step); }
    raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
  return {
    stop() { cancelAnimationFrame(raf); paused = true; },
    setSpeed(s) { speed = s; },
    toggle() { if (paused) { paused = false; const dt = performance.now() - pausedAt; t0 += dt; burstT += dt; raf = requestAnimationFrame(frame); } else { paused = true; pausedAt = performance.now(); cancelAnimationFrame(raf); } return paused; }
  };
}
