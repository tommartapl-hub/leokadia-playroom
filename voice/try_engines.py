"""Generate the same 10 test lines with each engine's default voice, for voice/test/compare.html.

    voice/.venv/Scripts/python voice/try_engines.py chatterbox
    voice/.venv-neutts/Scripts/python voice/try_engines.py neutts      (Polish only: the model is Polish-only)

Writes voice/test/<engine>/<id>.m4a and voice/test/<engine>.json (timings)."""
import os
import sys
import time
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from audio_tools import finish_clip, duration, save_json  # noqa: E402
from engines import load_engine  # noqa: E402

LINES = [
    ('pl1', 'pl', 'Gdzie jest żółty balon?'),
    ('pl2', 'pl', 'Szesnaście, siedemnaście, osiemnaście, dziewiętnaście, dwadzieścia.'),
    ('pl3', 'pl', 'Dziesięć, dwadzieścia, trzydzieści, czterdzieści, pięćdziesiąt, sześćdziesiąt, siedemdziesiąt, osiemdziesiąt, dziewięćdziesiąt, sto.'),
    ('pl4', 'pl', 'Cześć, Leokadio! Bawimy się!'),
    ('pl5', 'pl', 'Nakarm króliczka marchewką!'),
    ('en1', 'en', "Hello Leokadia! Let's play!"),
    ('en2', 'en', 'Where is the yellow balloon?'),
    ('en3', 'en', 'Sixteen, seventeen, eighteen, nineteen, twenty.'),
    ('en4', 'en', 'Ten, twenty, thirty, forty, fifty, sixty, seventy, eighty, ninety, one hundred.'),
    ('en5', 'en', 'Feed the bunny a carrot!'),
]

if __name__ == '__main__':
    name = sys.argv[1]
    out = os.path.join(HERE, 'test', name)
    os.makedirs(out, exist_ok=True)
    t0 = time.time()
    eng = load_engine(name, voice=None)
    report = {'engine': name, 'load_seconds': round(time.time() - t0, 1), 'lines': {}}
    print(f'{name}: loaded in {report["load_seconds"]} s')
    for lid, lang, text in LINES:
        if lang not in eng.languages:
            continue
        t = time.time()
        with tempfile.TemporaryDirectory() as tmp:
            raw = os.path.join(tmp, 'raw.wav')
            eng.synth(text, lang, raw)
            dst = finish_clip(raw, os.path.join(out, lid + '.m4a'))
        secs = time.time() - t
        report['lines'][lid] = {'lang': lang, 'text': text, 'gen_seconds': round(secs, 1), 'audio_seconds': round(duration(dst), 2)}
        print(f'  {lid} {secs:5.1f} s  {text}')
        save_json(os.path.join(HERE, 'test', name + '.json'), report)
    print('done in', round(time.time() - t0), 's')
