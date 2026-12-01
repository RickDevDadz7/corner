# Gera js/i18n/en.js e js/i18n/es.js a partir dos tN.tsv (português<TAB>inglês<TAB>espanhol)
import json, re, glob, os
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(os.path.dirname(here))
en, es, bad = {}, {}, []
files = sorted(glob.glob(os.path.join(here, 't*.tsv')), key=lambda x: int(re.findall(r'\d+', os.path.basename(x))[0]))
for f in files:
    for n, ln in enumerate(open(f, encoding='utf8'), 1):
        p = ln.rstrip('\n').split('\t')
        if not ln.strip(): continue
        if len(p) != 3: bad.append(f'{os.path.basename(f)}:{n}'); continue
        k, e, s = p
        ph = sorted(re.findall(r'\{\d+\}', k))
        if sorted(re.findall(r'\{\d+\}', e)) != ph or sorted(re.findall(r'\{\d+\}', s)) != ph: bad.append(f'{os.path.basename(f)}:{n} placeholders')
        if e != k: en[k] = e
        if s != k: es[k] = s
for name, d in (('en', en), ('es', es)):
    open(os.path.join(root, 'js', 'i18n', name + '.js'), 'w', encoding='utf8').write('// gerado por scripts/i18n/build.py (chave = texto em português, números como {0}, {1}…)\nexport default ' + json.dumps(d, ensure_ascii=False, indent=0) + ';\n')
print(len(en), len(es), 'problemas:', bad)
