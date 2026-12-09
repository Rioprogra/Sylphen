# Subtítulos .srt por parte (tiempos relativos al inicio de cada parte) y uno del documental completo.
import json, os
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import re
TL = json.loads(re.sub(r'^window\.TL = |;\s*$', '', open(os.path.join(HERE, 'timeline.js')).read()))
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'.replace(',1000', ',999')
def cues(lines, off):
    out = []
    for l in lines:
        # partir líneas largas en dos tramos por la coma más cercana a la mitad
        txt, words = l['text'], l['words']
        if len(txt) > 84:
            cut = min([m.end() for m in re.finditer(r'[,] ', txt)] or [len(txt) // 2], key=lambda p: abs(p - len(txt) / 2))
            a, b = txt[:cut].strip(), txt[cut:].strip(); n = len(a.split())
            tm = words[min(n, len(words) - 1)]['t']
            out += [(l['t0'] - off, tm - off - .05, a), (tm - off, l['t1'] - off + .4, b)]
        else: out.append((l['t0'] - off, l['t1'] - off + .4, txt))
    return out
def write(path, cs):
    with open(path, 'w') as f:
        for i, (a, b, t) in enumerate(cs, 1): f.write(f'{i}\n{ts(a)} --> {ts(b)}\n{t}\n\n')
for p, (a, b) in enumerate(TL['parts'], 1):
    write(os.path.join(HERE, f'subtitulos_parte{p}_es.srt'), cues([l for l in TL['lines'] if a <= l['t0'] < b], a))
write(os.path.join(HERE, 'subtitulos_completo_es.srt'), cues(TL['lines'], 0))
print('ok')
