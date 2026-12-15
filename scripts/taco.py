import json, re, unicodedata, sys
src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src))
def num(v):
    try: return max(0.0, float(v))
    except: return 0.0
def norm(s): return ''.join(c for c in unicodedata.normalize('NFD', s.lower()) if unicodedata.category(c) != 'Mn')
cats = {}
rows = []
for x in d:
    n = re.sub(r'\s*,\s*', ' ', x['description']).strip()
    n = re.sub(r'\s+', ' ', n)
    k = num(x['energy_kcal'])
    if not n or k <= 0 and num(x['protein_g']) + num(x['carbohydrate_g']) + num(x['lipid_g']) == 0 and 'Água' not in n: continue
    c = x['category']; ci = cats.setdefault(c, len(cats))
    rows.append([n, round(k), round(num(x['protein_g']), 1), round(num(x['carbohydrate_g']), 1), round(num(x['lipid_g']), 1), round(num(x['fiber_g']), 1), ci])
seen = set(); uniq = []
for r in rows:
    key = norm(r[0])
    if key in seen: continue
    seen.add(key); uniq.append(r)
js = ['// Tabela Brasileira de Composição de Alimentos (TACO, 4ª ed., NEPA/UNICAMP), valores por 100 g da parte comestível.',
      '// Fonte do JSON: github.com/marcelosanto/tabela_taco (licença MIT). Gerado por scripts/taco.py; não edite à mão.',
      '// Linha: [nome, kcal, proteína g, carbo g, gordura g, fibra g, categoria]',
      'export const TACO_CATS = ' + json.dumps(list(cats.keys()), ensure_ascii=False) + ';',
      'export const TACO = [']
js += ['  ' + json.dumps(r, ensure_ascii=False, separators=(',', ':')) + ',' for r in uniq]
js += ['];', '']
open(out, 'w').write('\n'.join(js))
print(len(uniq), 'alimentos', len(cats), 'categorias')
