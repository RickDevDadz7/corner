// ============================================================
// TAIREN — idiomas (português, inglês, espanhol)
// O app é escrito em português; aqui a tela é traduzida na hora, sem mexer no resto do código.
// Cada texto vira uma chave com os números trocados por {0}, {1}… ("faltam 40 g" → "faltam {0} g"),
// e os dicionários (i18n/en.js, i18n/es.js) dizem como fica em cada idioma.
// Padrão: o idioma do celular (pt, en ou es; qualquer outro abre em inglês). Dá pra trocar no Perfil.
// ============================================================
const LK = 'ronin:lang';
export const LANGS = { pt: 'Português', en: 'English', es: 'Español' };
function detect() {
  try { const s = localStorage.getItem(LK); if (s && LANGS[s]) return s; } catch (e) { }
  const l = String((navigator.languages && navigator.languages[0]) || navigator.language || 'pt').toLowerCase();
  return l.startsWith('pt') ? 'pt' : l.startsWith('es') ? 'es' : 'en';
}
export let LANG = detect();
let DICT = null;
export async function loadLang() {
  document.documentElement.lang = LANG === 'pt' ? 'pt-BR' : LANG;
  if (LANG === 'pt') return;
  try { DICT = (await import(`./i18n/${LANG}.js`)).default; } catch (e) { DICT = null; }
}
export function setLang(l) { if (!LANGS[l]) return; try { localStorage.setItem(LK, l); } catch (e) { } location.reload(); }

// número: 1.234,5 · 07:30 · 12 · 0,8 · 3–5
const NUM = /\d+(?:[.,:]\d+)*/g;
const norm = s => s.replace(/\s+/g, ' ').trim();
const miss = new Set();
// traduz um texto inteiro; devolve null se não souber
function look(s) {
  let out = DICT[s];
  if (out != null) return out;
  const nums = []; const key = s.replace(NUM, m => { nums.push(m); return `{${nums.length - 1}}`; });
  const t = DICT[key]; if (t == null) return null;
  return t.replace(/\{(\d+)\}/g, (_, i) => fmtNum(nums[+i] ?? ''));
}
// texto composto ("A. B. C", "Base: X · Y", "Trocar Arroz"): traduz pedaço por pedaço
const SEP = /(\. |: | · |; | → ?|, |• |\n)/;
const PRE = ['Trocar ', 'Ver execução: ', 'Próximo: ', 'Base: ', '· '];
function piece(x) {
  if (!/[A-Za-zÀ-ú]{2}/.test(x)) return x;
  const t = look(x) ?? look(x + '.') ?? look(x + ':');
  if (t != null) return look(x) != null ? t : t.replace(/[.:]$/, '');
  for (const p of PRE) if (x.startsWith(p)) { const a = p === '· ' ? '·' : look(p.trim()), b = look(x.slice(p.length)); if (a != null && b != null) return a + ' ' + b; }
  return null;
}
function split(s) {
  if (!SEP.test(s)) return null;
  const toks = s.split(SEP), out = []; let ok = 0, bad = 0, i = 0;
  // guloso: pega o maior trecho seguido que o dicionário conhece
  while (i < toks.length) {
    if (i % 2) { out.push(toks[i]); i++; continue; }
    let hit = null, j = toks.length - 1; if (j % 2) j--;
    for (; j >= i; j -= 2) { const c = toks.slice(i, j + 1).join(''), t = piece(c.trim()); if (t != null && /[A-Za-zÀ-ú]{2}/.test(c)) { hit = c.replace(c.trim(), t); break; } }
    if (hit != null) { out.push(hit); ok++; i = j + 1; }
    else { if (/[A-Za-zÀ-ú]{3}/.test(toks[i])) bad++; out.push(toks[i]); i++; }
  }
  if (!ok || bad > ok) return null;
  return out.join('');
}
export function tr(raw) {
  if (!DICT || !raw) return null;
  const s = norm(raw); if (!s || !/[A-Za-zÀ-ú]/.test(s)) return null;
  let out = look(s) ?? listRule(s) ?? piece(s) ?? split(s);
  if (out == null) { if (miss.size < 5000) miss.add(s); if (LANG === 'en' && /\d,\d/.test(s)) return raw.replace(NUM, fmtNum); return null; }
  // mantém o espaço das pontas (o texto pode estar colado num <b>)
  const a = raw.match(/^\s*/)[0], b = raw.match(/\s*$/)[0];
  return a + out + b;
}
// frases com lista no meio ("Ficaram de fora…: A, B, C."): traduz a frase e cada item
const L = { en: { fora: 'Left out to fit the time: ', coube: (m, l, a, b) => `Not everything fit in ${m} min: ${l} stayed below target. With about ${a} more min per session or ${b} more day, you'll get there.` },
  es: { fora: 'Quedaron fuera para caber en el tiempo: ', coube: (m, l, a, b) => `No cupo todo en ${m} min: ${l} quedaron por debajo del objetivo. Con unos ${a} min más por sesión o ${b} día más, llegas.` } };
const item = x => { const k = x.trim(); return DICT[k] ?? DICT[k.replace(NUM, (m, i) => '{0}')]?.replace('{0}', (k.match(NUM) || [''])[0]) ?? k; };
function listRule(s) {
  const T = L[LANG]; if (!T) return null;
  let m = s.match(/^Ficaram de fora pra caber no tempo: (.+)\.$/);
  if (m) return T.fora + m[1].split(/, (?![^()]*\))/).map(item).join(', ') + '.';
  m = s.match(/^Não coube tudo em (\d+) min: (.+) ficaram abaixo do alvo\. Com uns (\d+) min a mais por sessão ou (\d+) dia a mais, chega lá\.$/);
  if (m) return T.coube(m[1], m[2].split(', ').map(item).join(', '), m[3], m[4]);
  return null;
}
// 1.234,5 → 1,234.5 em inglês (hora 07:30 fica igual)
function fmtNum(n) {
  if (LANG !== 'en' || n.includes(':')) return n;
  return n.replace(/[.,]/g, c => c === '.' ? ',' : '.');
}
const SKIP = new Set(['SCRIPT', 'STYLE', 'style', 'TEXTAREA', 'INPUT', 'CODE']);
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
function walk(root) {
  if (!DICT || !root) return;
  if (root.nodeType === 3) { fixText(root); return; }
  if (root.nodeType !== 1) return;
  if (root.closest && root.closest('[data-noi18n],.bubble')) return;
  fixAttrs(root);
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, {
    acceptNode: n => n.nodeType === 1 ? (SKIP.has(n.tagName) || n.hasAttribute('data-noi18n') || n.classList.contains('bubble') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT
  });
  for (const el of root.querySelectorAll ? root.querySelectorAll('[placeholder],[aria-label],[title],[alt]') : []) fixAttrs(el);
  let n; while ((n = w.nextNode())) fixText(n);
}
function fixText(n) {
  if (n.__i18n === n.nodeValue) return;
  const p = n.parentElement; if (p && (SKIP.has(p.tagName) || p.closest('[data-noi18n],.bubble'))) return;
  const t = tr(n.nodeValue); if (t != null && t !== n.nodeValue) n.nodeValue = t;
  n.__i18n = n.nodeValue;
}
function fixAttrs(el) {
  for (const a of ATTRS) { const v = el.getAttribute?.(a); if (!v) continue; const t = tr(v); if (t != null && t !== v) el.setAttribute(a, t); }
}
let obs = null;
export function startI18n() {
  if (!DICT) return;
  walk(document.body);
  if (document.title) document.title = tr(document.title) || document.title;
  obs = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') fixText(m.target);
      else if (m.type === 'attributes') fixAttrs(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
// pra levantar o que ainda falta traduzir (console: roninI18nMissing())
window.roninI18nMissing = () => [...miss];
