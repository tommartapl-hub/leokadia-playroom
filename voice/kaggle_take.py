"""Puts the clips made on Kaggle into the app: voice\\.venv\\Scripts\\python.exe voice\\kaggle_take.py <unpacked folder>

A clip is only taken if its line still has the same words. The speaking speed is set here, as in gen.py. Safe to run again."""
import glob
import json
import os
import shutil
import sys
from concurrent.futures import ThreadPoolExecutor

from audio_tools import duration, save_json
from gen import ROOT, plausible, update_index
from kaggle_pack import SETTINGS, VOICES, signature
from pace import PACE, apply_pace, original

source = sys.argv[1]
lines = json.load(open(os.path.join(ROOT, 'voice', 'lines.json'), encoding='utf-8'))
results = {}
for f in glob.glob(os.path.join(source, 'results-*.json')):
    results.update(json.load(open(f, encoding='utf-8')))
for voice, alias in VOICES.items():
    lang, base = voice[-2:], os.path.join(ROOT, 'public', 'audio', voice)
    man = json.load(open(os.path.join(base, 'manifest.json'), encoding='utf-8'))
    mine = [(k.split('/')[1], r) for k, r in results.items() if k.startswith(alias + '/')]

    def take(item):
        key, r = item
        clip, final = os.path.join(source, alias, key + '.m4a'), os.path.join(base, lang, key + '.m4a')
        if lines.get(key, {}).get(lang) != r['text'] or not os.path.exists(clip):
            return key, None
        entry = {'text': r['text'], 'sig': signature(r['text'], man['reference']), 'engine': 'chatterbox', 'seconds': r['seconds'], 'take': r['take'], 'checked': plausible(duration(clip), r['text'])}
        os.makedirs(os.path.dirname(final), exist_ok=True)
        if voice in PACE:
            keep = original(voice, lang, key)
            os.makedirs(os.path.dirname(keep), exist_ok=True)
            shutil.copyfile(clip, keep)
            secs, tempo = apply_pace(voice, r['text'], keep, final)
            entry.update(seconds=round(secs, 2), tempo=round(tempo, 2))
        else:
            shutil.copyfile(clip, final)
        return key, entry

    with ThreadPoolExecutor(4) as ex:
        done = list(ex.map(take, mine))
    good = {k: e for k, e in done if e}
    man['lines'].update(good)
    man.update({'settings': SETTINGS})
    save_json(os.path.join(base, 'manifest.json'), man)
    odd = [k for k, e in good.items() if not e['checked']]
    print(f'{voice}: {len(good)} taken, left out {[k for k, e in done if not e]}, odd length {odd}')
update_index()
