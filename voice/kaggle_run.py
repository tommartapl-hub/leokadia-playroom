"""Runs on Kaggle: speaks every line in jobs.json and saves one clip each. Built into tools/voices.ipynb by kaggle_pack.py.

    python kaggle_run.py <input folder> <output folder> <part> <parts>

It makes clips exactly as gen.py does (same engine, settings, seeds and clean-up); the speaking speed is set afterwards on the PC."""
import json
import os
import sys
import tempfile
import time

from audio_tools import duration, finish_clip, middle_word, save_json
from engines import load_engine

source, out, part, parts = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
stop_at = float(os.environ.get('VOICE_STOP_AT', time.time() + 10 * 3600))


def plausible(seconds, text):      # the same rule as gen.py
    return 0.25 + len(text) * 0.025 <= seconds <= 1.6 + len(text) * 0.16


jobs = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'jobs.json'), encoding='utf-8'))[part::parts]
results, report = {}, os.path.join(out, f'results-{part}.json')
for voice in sorted({j['voice'] for j in jobs}):
    mine = [j for j in jobs if j['voice'] == voice]
    eng, t0 = load_engine('chatterbox', os.path.join(source, voice + '.wav')), time.time()
    for n, j in enumerate(mine, 1):
        if time.time() > stop_at:
            print('time is up; the rest is left for another run', flush=True)
            break
        text, lang, t, secs = j['text'], j['lang'], time.time(), None
        path = os.path.join(out, voice, j['key'] + '.m4a')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        for attempt in range(5):
            eng.seed = 1234 + j['take'] * 101 + attempt * 7
            try:
                with tempfile.TemporaryDirectory() as tmp:
                    raw = os.path.join(tmp, 'raw.wav')
                    if len(text) <= 4:
                        eng.synth(' '.join([text] * 3), lang, raw)
                        middle_word(raw, raw)
                    else:
                        eng.synth(text, lang, raw)
                    finish_clip(raw, path)
            except Exception as e:
                print(f'    {j["key"]}: failed ({type(e).__name__}: {e}), another take', flush=True)
                continue
            secs = duration(path)
            if plausible(secs, text) or attempt >= 2:
                break
        if secs is None:
            print(f'  SKIPPED {j["key"]}', flush=True)
            continue
        results[f'{voice}/{j["key"]}'] = {'text': text, 'take': j['take'], 'seconds': round(secs, 2), 'checked': plausible(secs, text)}
        save_json(report, results)
        left = (time.time() - t0) / n * (len(mine) - n) / 60
        print(f'  part {part} {voice} [{n}/{len(mine)}] {j["key"]} {time.time() - t:.1f}s, ~{left:.0f} min left', flush=True)
print(f'part {part}: {len(results)} of {len(jobs)} lines', flush=True)
