"""Builds voice/test/compare.html: the 10 test lines side by side for each engine (plus today's Piper voice where
the app already has the same line). Open it straight from the folder; no server needed.

    voice/.venv/Scripts/python voice/make_compare.py"""
import html
import json
import os
import shutil
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from try_engines import LINES  # noqa: E402

TEST = os.path.join(HERE, 'test')
PIPER_SAME = {'pl4': 'pl/hello', 'pl5': 'pl/feed_bunny', 'en1': 'en/hello', 'en5': 'en/feed_bunny'}
ENGINES = [('piper', 'Piper (now)'), ('chatterbox', 'Chatterbox Multilingual'), ('neutts', 'neutts-nano-polish')]

os.makedirs(os.path.join(TEST, 'piper'), exist_ok=True)
for lid, src in PIPER_SAME.items():
    shutil.copy(os.path.join(HERE, '..', 'public', 'audio', 'piper', src + '.mp3'), os.path.join(TEST, 'piper', lid + '.mp3'))
reports = {}
for e, _ in ENGINES[1:]:
    p = os.path.join(TEST, e + '.json')
    if os.path.exists(p):
        reports[e] = json.load(open(p, encoding='utf-8'))

rows = []
for lid, lang, text in LINES:
    cells = []
    for e, _ in ENGINES:
        if e == 'piper':
            f = f'piper/{lid}.mp3' if lid in PIPER_SAME else None
            note = '' if f else 'not in the app'
        else:
            info = reports.get(e, {}).get('lines', {}).get(lid)
            f = f'{e}/{lid}.m4a' if info else None
            note = f"{info['audio_seconds']} s audio, made in {info['gen_seconds']} s" if info else ('Polish only' if e == 'neutts' and lang == 'en' else 'not generated')
        cells.append(f'<td>{f"<audio controls preload=none src={html.escape(f)!r}></audio>" if f else ""}<small>{html.escape(note)}</small></td>')
    rows.append(f'<tr><th><span class="l {lang}">{lang.upper()}</span> {html.escape(text)}</th>{"".join(cells)}</tr>')

loads = ' · '.join(f"{e}: model loads in {r['load_seconds']} s" for e, r in reports.items())
page = f'''<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Voice comparison</title>
<style>body{{font:16px/1.4 system-ui,sans-serif;margin:24px;color:#27264a;background:#fbfaff}}h1{{margin:0 0 4px}}p{{color:#666;margin:0 0 18px}}
table{{border-collapse:collapse;width:100%}}th,td{{padding:10px;border-bottom:1px solid #e4e2f5;text-align:left;vertical-align:top}}thead th{{background:#eceafd}}
tbody th{{font-weight:600;width:30%}}audio{{width:100%;max-width:300px;display:block}}small{{color:#888}}
.l{{display:inline-block;font-size:11px;font-weight:800;color:#fff;border-radius:5px;padding:1px 6px;margin-right:6px}}.pl{{background:#ff3b6b}}.en{{background:#6a4dff}}</style>
<h1>Voice comparison: default voices</h1>
<p>Same lines, each engine's own default voice, generated on this PC's CPU, then trimmed and loudness-levelled the same way. {html.escape(loads)}</p>
<table><thead><tr><th>Line</th>{"".join(f"<th>{n}</th>" for _, n in ENGINES)}</tr></thead><tbody>{"".join(rows)}</tbody></table></html>'''
open(os.path.join(TEST, 'compare.html'), 'w', encoding='utf-8').write(page)
print('wrote', os.path.join(TEST, 'compare.html'))
