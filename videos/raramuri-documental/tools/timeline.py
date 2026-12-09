# timeline.json + out/vo/lines.json -> timeline.js (window.TL) con las palabras de la narración en tiempo absoluto.
import json, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TL = json.load(open(os.path.join(HERE, 'timeline.json'))); VO = json.load(open(os.path.join(HERE, 'out/vo/lines.json')))
G = {l['id']: l['texto'] for l in json.load(open(os.path.join(HERE, 'guion.json')))['lineas']}
TL['lines'] = []
for k, t0 in TL['vo'].items():
    v = VO[k]; TL['lines'].append({'id': k, 't0': t0, 't1': round(t0 + v['dur'], 3), 'text': G[k],
                                    'words': [{'t': round(t0 + w['t'], 3), 'w': w['w']} for w in v['words']]})
# comprobaciones: ninguna línea se encima ni cruza el corte de su parte
L = sorted(TL['lines'], key=lambda l: l['t0'])
for a, b in zip(L, L[1:]): assert a['t1'] + .4 < b['t0'], (a['id'], b['id'], a['t1'], b['t0'])
for l in L:
    p = TL['parts'][int(l['id'][0]) - 1]; assert p[0] + 1 < l['t0'] and l['t1'] < p[1] - 2, l['id']
open(os.path.join(HERE, 'timeline.js'), 'w').write('window.TL = ' + json.dumps(TL, ensure_ascii=False) + ';\n')
for l in L: print(l['id'], l['t0'], l['t1'], ' '.join(f"{w['w']}@{w['t']:.1f}" for w in l['words']))
