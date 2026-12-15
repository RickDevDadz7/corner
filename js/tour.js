// ============================================================
// RONIN — primeiro uso guiado: passa pelas telas destacando cada parte, com Próximo / Voltar / Pular.
// Cada passo: { r: rota, s: seletor (pode ter vários separados por vírgula; usa o primeiro que existir), t: título, d: texto }
// ============================================================
export const TOUR = [
  { r: 'hoje', s: null, t: 'Bem-vindo ao TAIREN', d: 'Um tour rápido, menos de 1 minuto. Pode pular quando quiser: ele fica em Perfil › Ver o tutorial.' },
  { r: 'hoje', s: '.dayrow', t: 'Resumo do dia', d: 'Treino, refeições, água e ciência. Cada bloco fica preto com ✓ quando você cumpre. Toque num bloco pra ir até ele.' },
  { r: 'hoje', s: '#h-agenda', t: 'Seu dia, hora a hora', d: 'Refeições, água e pré e pós-treino nos seus horários. Quanto mais você registra na hora, mais o Tairen acerta.' },
  { r: 'hoje', s: '#h-nutri', t: 'Calorias e macros', d: 'Quanto falta do dia. As metas são um ponto de partida: o Tairen ajusta pela tendência do seu peso.' },
  { r: 'nutri', s: '#n-menu', t: 'Cardápio sugerido', d: 'Um cardápio do dia nas suas metas e restrições, com trocas e lista de compras.' },
  { r: 'nutri', s: '[id^="meal-"]', t: 'Registrar o que comeu', d: 'Busca, recentes e leitor de código de barras em cada refeição.' },
  { r: 'treino', s: '#t-rotina', t: 'Sua rotina de força', d: 'Montada pelo seu perfil. Cada exercício explica por que está ali, e o volume sobe sozinho semana a semana, com semanas leves pra recuperar. Não consegue fazer algum? Em Trocar exercício tem versão mais fácil, outras opções e “Não consigo fazer este”.' },
  { r: 'treino', s: '#nav a[href="#esporte"]', t: 'Seu esporte', d: 'Cronômetro de rounds, gerador de treino, técnicas animadas e corrida com GPS.' },
  { r: 'treino', s: '#nav a[href="#coach"]', t: 'Coach', d: 'Tire dúvidas com o Tairen, que conhece o seu plano e o que você já treinou.' },
  { r: 'treino', s: '#topbar a[href="#perfil"]', t: 'Perfil', d: 'Sua semana, objetivo, dores do dia e saúde. Se marcar uma condição, responda a triagem logo abaixo: é ela que libera ou trava saltos e impacto. Mudou algo lá, o plano se ajusta na hora. Bom treino!' }
];
// Novidades: um tour curtinho quando chega função nova (não pra correção). Quem faz o tour completo já vê tudo.
export const NEWS = [
  { id: 'n373', steps: [
    { r: 'treino', s: '#t-rotina', t: 'Treinos diferentes entre si', d: 'No Full Body A, B e C (e no ABC), os exercícios complementares não se repetem mais de um treino pro outro. Os principais continuam fixos pra você progredir carga.' },
    { r: 'mobilidade', s: '#m-rec', t: 'Aquecimento pronto', d: 'Aquecimento, desaceleração e flexibilidade montados pro seu esporte, na ordem certa. Toque em Começar. Eles mudam a cada ciclo.' },
    { r: 'nutri', s: '#n-menu', t: 'Qualquer alimento', d: 'Na despensa e na lista de compras agora dá pra buscar qualquer alimento da tabela TACO, já com as calorias.' },
    { r: 'esporte-corrida', s: '#g-hist', t: 'Foto com os dados', d: 'Terminou a corrida? Tire uma selfie ou escolha uma foto: o Tairen coloca distância, tempo e ritmo embaixo, pronta pra postar.' }
  ] },
  { id: 'n349', steps: [
    { r: 'perfil', s: '#ps-forca', t: 'Academia e casa', d: 'Agora dá pra treinar nos dois lugares. Marque “Academia e casa” em Treino de força e, na tela Força, escolha onde vai treinar no dia: o Tairen monta o treino pro lugar.' },
    { r: 'treino', s: '#t-rotina', t: 'O porquê de cada exercício', d: 'Cada exercício tem “Por que este exercício?”, e cada treino abre com um resumo do que ele trabalha.' },
    { r: 'nutri', s: '#n-menu', t: 'Lista de compras', d: 'Agora ela acompanha o cardápio e você marca o que já tem em casa.' }
  ] },
  { id: 'n350', steps: [
    { r: 'perfil', s: '#p-apar', t: 'Idioma', d: 'O Tairen agora fala português, inglês e espanhol. Ele abre no idioma do celular e você troca aqui.' }
  ] },
  { id: 'n370', steps: [
    { r: 'perfil', s: '#hbox', t: 'Triagem de saúde', d: 'Marcou osteoporose, artrose ou obesidade (ou tem 65+)? Responda a triagem embaixo da condição: ela decide se saltos e impacto entram no seu treino.' },
    { r: 'treino', s: '#t-rotina', t: 'Não consigo fazer', d: 'Não consegue fazer um exercício? Toque em Trocar exercício: tem versão mais fácil, mais opções pro mesmo músculo e “Não consigo fazer este”, que tira ele de vez.' }
  ] },
  { id: 'n372', steps: [
    { r: 'perfil', s: '#ps-semana', t: 'Mais de um lugar', d: 'Boxe em casa num dia e na academia no outro? Corrida na rua e na esteira? Marque os dois lugares em Minha semana e escolha o do dia na tela do esporte: o Tairen lembra cada dia da semana.' }
  ] }
];
let store = { seen: () => false, done: () => { } };
export function tourStore(s) { store = s; }

let st = null;
export function startTour(go, steps = TOUR, key = 'tour') {
  stopTour();
  const root = document.createElement('div'); root.id = 'tour';
  root.innerHTML = '<div class="tr-hole"></div><div class="tr-card" role="dialog" aria-live="polite"><small class="tr-n"></small><h3 class="tr-t"></h3><p class="tr-d"></p><div class="tr-btns"><button type="button" class="btn small ghost" data-tr="skip">Pular</button><span></span><button type="button" class="btn small ghost" data-tr="back">Voltar</button><button type="button" class="btn small primary" data-tr="next">Próximo</button></div></div>';
  document.body.appendChild(root); document.body.classList.add('touring');
  st = { i: 0, steps, go, root, el: null, key };
  root.addEventListener('click', e => { const b = e.target.closest('[data-tr]'); if (!b) { e.stopPropagation(); return; } const a = b.dataset.tr; if (a === 'skip') return endTour(); move(a === 'next' ? 1 : -1); });
  // modo apresentação: a tela fica parada; só o Próximo/Voltar mexe
  st.onScroll = () => place(); window.addEventListener('resize', st.onScroll);
  st.block = e => { if (!e.target.closest?.('.tr-card')) e.preventDefault(); };
  window.addEventListener('touchmove', st.block, { passive: false }); window.addEventListener('wheel', st.block, { passive: false });
  document.documentElement.classList.add('tourlock');
  show();
}
function move(d) { let i = st.i + d; if (i >= st.steps.length) return endTour(); st.i = Math.max(0, i); show(d); }
function show(dir = 1) {
  const s = st.steps[st.i];
  if (location.hash.replace('#', '') !== s.r) st.go('#' + s.r);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    const el = s.s ? s.s.split(',').map(q => document.querySelector(q)).find(Boolean) : null;
    if (s.s && !el) { const n = st.i + dir; if (n < 0 || n >= st.steps.length) return endTour(); st.i = n; return show(dir); } // parte que essa pessoa não tem: pula
    st.el = el;
    if (el && el.tagName === 'DETAILS') el.open = false;
    const c = st.root.querySelector('.tr-card');
    c.querySelector('.tr-n').textContent = `${st.i + 1} de ${st.steps.length}`;
    // título só quando não há parte destacada (senão repete o nome que já está na tela)
    const tt = c.querySelector('.tr-t'); tt.textContent = el ? '' : s.t; tt.hidden = !!el; c.querySelector('.tr-d').textContent = s.d;
    if (el && !inBar(el)) {
      // põe a parte logo abaixo do topo (a explicação vai embaixo dela ou no rodapé)
      const r = el.getBoundingClientRect();
      window.scrollTo({ top: Math.max(0, r.top + window.scrollY - topY() - 10), behavior: 'instant' });
    }
    c.querySelector('[data-tr=back]').hidden = st.i === 0;
    c.querySelector('[data-tr=next]').textContent = st.i === st.steps.length - 1 ? 'Concluir' : 'Próximo';
    place(); c.querySelector('[data-tr=next]').focus({ preventScroll: true });
  }));
}
const TOP = 64;
const topY = () => { const t = document.querySelector('#topbar'); return t ? Math.max(0, t.getBoundingClientRect().bottom) : TOP; };
const barBottom = () => { const n = document.querySelector('#nav'); return n ? n.getBoundingClientRect().top - 8 : innerHeight - 8; };
const inBar = el => !!el.closest('#nav,#topbar');
function place() {
  if (!st) return;
  const h = st.root.querySelector('.tr-hole'), c = st.root.querySelector('.tr-card');
  st.root.classList.toggle('dim', !st.el);
  if (!st.el) { h.style.cssText = 'display:none'; c.style.cssText = ''; c.className = 'tr-card mid'; return; }
  c.className = 'tr-card'; c.style.cssText = 'visibility:hidden;top:0';
  const ch = c.offsetHeight, lim = barBottom(), r = st.el.getBoundingClientRect(), p = 6, bar = inBar(st.el);
  // parte grande demais: o destaque vai só até onde cabe, e a explicação fica fixa no rodapé
  const top = bar ? Math.max(4, r.top - p) : Math.max(topY() + 2, r.top - p);
  let bot = bar ? Math.min(innerHeight - 4, r.bottom + p) : Math.min(r.bottom + p, lim - ch - 12);
  bot = Math.max(bot, top + 24);
  h.style.cssText = `display:block;left:${Math.max(4, r.left - p)}px;top:${top}px;width:${Math.min(innerWidth - 8, r.width + 2 * p)}px;height:${bot - top}px`;
  const y = bar ? (r.top - 10 - ch >= topY() ? r.top - 10 - ch : lim - ch) : Math.min(bot + 10, lim - ch);
  c.style.cssText = `top:${Math.round(y)}px`;
}
export function endTour() { try { localStorage.setItem('ronin:tour', 'done'); } catch (e) { } const k = st?.key; stopTour(); try { store.done(k); } catch (e) { } }
export function stopTour() {
  if (!st) return;
  window.removeEventListener('resize', st.onScroll); window.removeEventListener('touchmove', st.block); window.removeEventListener('wheel', st.block);
  document.documentElement.classList.remove('tourlock');
  st.root.remove(); document.body.classList.remove('touring'); st = null;
}
export const tourSeen = () => { try { if (store.seen()) return true; return localStorage.getItem('ronin:tour') === 'done'; } catch (e) { return true; } };
export const touring = () => !!st;
