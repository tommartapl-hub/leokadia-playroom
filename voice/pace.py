"""Speaking speed of a voice, without changing its pitch.

    voice\\.venv\\Scripts\\python.exe voice\\pace.py --voice tom-en

The clips as generated are kept in voice/originals/<voice>/, and the app's clips are always made from those, so the
speed can be changed (edit PACE) and re-run as often as you like without losing quality. gen.py uses this too."""
import argparse
import json
import os
import shutil
from concurrent.futures import ThreadPoolExecutor

from audio_tools import duration, run, save_json

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

# A line should last about lead + letters / rate seconds. Long gaps are shortened to `gap` first, and no clip is ever
# sped up by less than `least` or more than `most` (beyond that it sounds rushed). Voices not listed here are left as generated.
PACE = {'tom-en': {'lead': 0.35, 'rate': 15.0, 'gap': 0.18, 'least': 1.15, 'most': 1.6}}


def original(voice, lang, key):
    return os.path.join(HERE, 'originals', voice, lang, key + '.m4a')


def apply_pace(voice, text, src, dst):
    """src (as generated) -> dst (at the voice's pace). Returns (seconds, speed-up used)."""
    p = PACE[voice]
    gaps = f"silenceremove=stop_periods=-1:stop_duration={p['gap']}:stop_threshold=-40dB:stop_silence={p['gap']}"
    tmp = dst + '.tmp.wav'
    try:
        run(['-i', src, '-af', gaps, '-c:a', 'pcm_s16le', tmp])
        tempo = min(p['most'], max(p['least'], duration(tmp) / (p['lead'] + len(text) / p['rate'])))
        run(['-i', tmp, '-af', f'atempo={tempo:.3f},apad=pad_dur=0.06', '-ar', '24000', '-ac', '1',
             '-c:a', 'aac', '-b:a', '64k', '-movflags', '+faststart', dst])
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    return duration(dst), tempo


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--voice', required=True, choices=list(PACE))
    voice = ap.parse_args().voice
    lang = voice.rpartition('-')[2]
    out = os.path.join(ROOT, 'public', 'audio', voice)
    man_path = os.path.join(out, 'manifest.json')
    man = json.load(open(man_path, encoding='utf-8'))

    def one(item):
        key, a = item
        clip, orig = os.path.join(out, lang, key + '.m4a'), original(voice, lang, key)
        if not os.path.exists(orig):
            if 'tempo' in a:
                raise SystemExit(f'{key}: already paced but its original is missing; regenerate it with gen.py --redo --keys {key}')
            os.makedirs(os.path.dirname(orig), exist_ok=True)
            shutil.copy2(clip, orig)
        secs, tempo = apply_pace(voice, a['text'], orig, clip)
        return key, secs, tempo

    before = sum(a['seconds'] for a in man['lines'].values())
    with ThreadPoolExecutor(6) as ex:
        for key, secs, tempo in ex.map(one, list(man['lines'].items())):
            man['lines'][key].update(seconds=round(secs, 2), tempo=round(tempo, 2))
    save_json(man_path, man)
    after = sum(a['seconds'] for a in man['lines'].values())
    print(f"{voice}: {len(man['lines'])} clips, {before:.0f} s -> {after:.0f} s in all")


if __name__ == '__main__':
    main()