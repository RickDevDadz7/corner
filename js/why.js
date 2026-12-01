// ============================================================
// TAIREN — por que cada exercício está no treino (e o resumo do dia)
// Texto curto, pelo padrão de movimento (slot), pelo objetivo e pelo esporte da pessoa.
// ============================================================
import { EXERCISES, MUSCLES } from './data.js';

const SLOT = {
  power_l: 'Potência de perna: ensina o corpo a gerar força rápido. Fica no começo do treino, com você descansado.',
  power_r: 'Potência rotacional: o quadril e o tronco giram rápido, o mesmo motor de um arremesso, de uma raquetada ou de uma mudança de direção.',
  power_p: 'Potência de empurrar: força aplicada rápido com o tronco e os braços.',
  squat: 'Agachamento: base de força de perna (quadríceps e glúteos). Muito músculo trabalhando numa série só.',
  lunge: 'Unilateral de perna: uma perna por vez. Corrige diferença entre os lados e treina equilíbrio.',
  quad_acc: 'Complemento de quadríceps: mais volume pra coxa sem carregar tanto a coluna.',
  quad_iso: 'Isolado de quadríceps: completa o volume da coxa com pouca fadiga geral.',
  hinge: 'Dobradiça de quadril: posteriores, glúteos e lombar trabalhando juntos. É a base pra correr, saltar e levantar coisas do chão.',
  glute: 'Glúteo forte: estabiliza o quadril e o joelho e é o principal motor da extensão de quadril.',
  glute_iso: 'Glúteo médio e lateral: estabiliza o joelho e o quadril quando você apoia numa perna só.',
  hamcurl: 'Flexão de joelho: posterior de coxa, músculo que mais distende em corrida e sprint.',
  calf: 'Panturrilha: absorve impacto em corrida e salto e protege tornozelo e tendão de Aquiles.',
  hpush: 'Empurrar na horizontal: peito, ombro da frente e tríceps no exercício que mais carrega peso nesse grupo.',
  ipush: 'Empurrar inclinado: parte de cima do peito e ombro.',
  dip: 'Paralela e variações: peito e tríceps com o peso do corpo.',
  chest_iso: 'Isolado de peito: completa o volume do peitoral com menos carga nos ombros.',
  vpush: 'Empurrar acima da cabeça: ombros e tríceps, e o core trabalhando pra estabilizar.',
  vpull: 'Puxar de cima: costas largas (dorsal) e bíceps. Equilibra todo o empurrar e protege o ombro.',
  hpull: 'Remada: meio das costas e parte de trás do ombro. Puxa os ombros pra trás e ajuda a postura.',
  hpull2: 'Segunda remada: mais volume de costas, com outro ângulo.',
  lat_iso: 'Isolado de dorsal: mais costas sem depender da pegada e do bíceps.',
  traps: 'Trapézio: sustenta ombro e pescoço.',
  rear: 'Parte de trás do ombro: equilibra o peito e protege a articulação do ombro.',
  lateral: 'Deltoide lateral: ombro mais largo e mais estável.',
  biceps: 'Bíceps: complemento direto pro braço.',
  biceps2: 'Segundo exercício de bíceps, com outro ângulo e pegada (pega também o antebraço).',
  triceps: 'Tríceps: é o maior volume do braço e trava o cotovelo em todo empurrar.',
  core_anti: 'Core anti-movimento: o tronco aprende a não ceder. É assim que ele trabalha na vida real e no esporte.',
  core_rot: 'Core e rotação: abdômen e oblíquos controlando o giro do tronco.',
  carry: 'Carregar peso: pegada, core e postura sob carga, tudo junto.',
  neck: 'Pescoço: aguenta impacto e protege a cervical.',
  er: 'Rotadores do ombro: o "manguito" que mantém o ombro no lugar. Prevenção barata.',
  lowback: 'Lombar: resistência dos músculos que seguram a coluna.',
  grip: 'Pegada: mão e antebraço fortes. Ajuda em toda puxada e em carregar peso.',
  adductor: 'Adutores (parte de dentro da coxa): protege a virilha, comum de lesionar em mudança de direção.',
  pogo: 'Saltitos: tendão mais elástico e reativo, pé mais leve.'
};
const TYPE = {
  comp: 'Multiarticular: várias articulações e muito músculo trabalhando juntos. É onde a força cresce mais.',
  iso: 'Isolado: trabalha um músculo específico pra completar o volume com pouca fadiga.',
  power: 'Potência: força aplicada rápido. Poucas repetições, sempre descansado.',
  core: 'Core: tronco firme pra transmitir força entre pernas e braços.',
  prehab: 'Prevenção: fortalece o que costuma lesionar. Leve e bem feito.'
};
const COMBAT = new Set(['boxe', 'muaythai', 'mma', 'jiu', 'karate']);
const SPORT_NOTE = {
  power_r: { combat: 'Na luta: soco e chute nascem no quadril.' },
  power_l: { combat: 'Na luta: explosão pra entrar e sair da distância.', corrida: 'Na corrida: passada mais econômica.' },
  hinge: { combat: 'Na luta: base firme e quadril forte pra projetar força.', corrida: 'Na corrida: posteriores protegem contra distensão.' },
  neck: { combat: 'Na luta: pescoço forte segura melhor o impacto na cabeça.' },
  core_anti: { combat: 'Na luta: tronco que aguenta golpe e transmite força.' },
  core_rot: { combat: 'Na luta: controle do giro em socos e chutes.' },
  rear: { combat: 'Na luta: equilibra o ombro de quem soca muito pra frente.' },
  er: { combat: 'Na luta: protege o ombro de quem soca e agarra.' },
  grip: { combat: 'Na luta agarrada e no clinch: pegada que não solta.' },
  calf: { corrida: 'Na corrida: menos risco de canelite e lesão no Aquiles.' },
  lunge: { corrida: 'Na corrida: cada passada é uma perna só.' },
  adductor: { combat: 'Na luta e no futebol: protege a virilha.' }
};

// slot do item (rotina automática) ou o primeiro que contém o exercício
const slotOf = it => it.slot && SLOT[it.slot] ? it.slot : null;
export function whyEx(it, ctx = {}) {
  const e = EXERCISES[it.ex]; if (!e) return '';
  const sl = slotOf(it), parts = [];
  parts.push(sl ? SLOT[sl] : (TYPE[e.t] || ''));
  if (!sl) { const mus = Object.entries(e.m || {}).sort((a, b) => b[1] - a[1]).map(([m]) => MUSCLES[m]).filter(Boolean); if (mus.length) parts.push({ works: mus.slice(0, 3) }); }
  const sp = ctx.sports || [];
  const n = sl && SPORT_NOTE[sl] ? (sp.some(s => COMBAT.has(s)) && SPORT_NOTE[sl].combat) || (sp.includes('corrida') && SPORT_NOTE[sl].corrida) : '';
  if (n) parts.push(n);
  if (ctx.care) parts.push('Escolhido pensando na dor ou lesão que você marcou.');
  return parts.filter(Boolean); // cada pedaço vira um <span> na tela (traduzido sozinho)
}

// resumo do dia: o que o treino trabalha e como encaixa no objetivo
const GOAL_LINE = {
  luta: 'Força e potência sem pesar, pra chegar inteiro no treino técnico.',
  forca: 'Os principais vêm primeiro e pesados, com descanso longo; o resto completa.',
  hipertrofia: 'Volume suficiente por músculo, perto da falha (sobrando 1–2 repetições), pra dar estímulo de crescimento.',
  emagrecer: 'Manter a força e o músculo enquanto a dieta tira a gordura. Descanso mais curto, sem exagero de volume.',
  saude: 'O essencial: corpo todo forte, articulações protegidas, sem exagero.',
  corrida: 'Força pesada e potência em pouco volume: melhora a economia da passada sem cansar as pernas.'
};
// devolve HTML com cada pedaço num <span> (assim cada frase/nome é traduzido separado)
export function daySummary(items, goal, muscles) {
  const by = t => items.filter(it => EXERCISES[it.ex]?.t === t).length;
  const sets = items.reduce((a, b) => a + (+b.sets || 0), 0), S = x => `<span>${x}</span>`;
  const order = [by('power') && `${by('power')} de potência no começo`, by('comp') && `${by('comp')} multiarticula${by('comp') > 1 ? 'res' : 'r'}`, by('iso') && `${by('iso')} isolado${by('iso') > 1 ? 's' : ''}`, (by('core') + by('prehab')) && `${by('core') + by('prehab')} de core/prevenção no fim`].filter(Boolean);
  return `${S('Foco em')} ${muscles.map(S).join(', ')}. ${S(sets + ' séries:')} ${order.map(S).join(', ')}. ${GOAL_LINE[goal] ? S(GOAL_LINE[goal]) : ''}`;
}
