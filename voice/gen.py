"""Generate every spoken line of the app in one or more voices.

    voice\\gen --voice marta-pl --voice tom-en          (family voices, cloned from voice/refs/)
    voice\\gen --voice chatterbox-pl --voice chatterbox-en   (the engine's own default voice)
    voice\\gen --voice marta-pl --engine neutts         (Polish with neutts-nano-polish instead; needs refs/marta-pl.txt)

A voice is <name>-<lang>. For a family voice, put the recording at voice/refs/<name>-<lang>.<any audio type>.
Steps: export the lines from src/content/content.ts -> clean the reference clip (trim, mono, model's sample rate,
level) -> generate each line -> trim, loudness-normalise, AAC (.m4a) -> public/audio/<voice>/<lang>/<key>.m4a
and public/audio/<voice>/manifest.json. Lines whose words, engine, settings and reference haven't changed
are skipped, so re-running only does what's new. Safe to stop and re-run at any time.

Options: --keys n1,n2 (only these lines)  --redo (regenerate even if unchanged)  --limit N (first N lines, for a trial)
         --review voice/review-notes.json (regenerate every line marked wrong, with a new take)
The current Piper clips (public/audio/piper) are never touched: they stay as the fallback."""
import argparse
import glob
import hashlib
import json
import os
import subprocess
import sys
import tempfile
import time

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VENVS = {'chatterbox': os.path.join(HERE, '.venv'), 'neutts': os.path.join(HERE, '.venv-neutts')}


def reexec_in_venv(engine):
    """Each engine lives in its own environment (they need different torch versions). Hop into the right one."""
    venv = os.path.normcase(os.path.abspath(VENVS[engine]))
    if os.path.normcase(os.path.abspath(sys.prefix)) == venv:
        return
    py = os.path.join(venv, 'Scripts', 'python.exe') if os.name == 'nt' else os.path.join(venv, 'bin', 'python')
    if not os.path.exists(py):
        sys.exit(f'The {engine} environment is missing: expected {py}')
    sys.exit(subprocess.call([py, '-W', 'ignore', os.path.abspath(__file__), *sys.argv[1:]]))


def export_lines():
    subprocess.run(['node', os.path.join(ROOT, 'scripts', 'export-lines.ts')], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)
    with open(os.path.join(HERE, 'lines.json'), encoding='utf-8') as f:
        return json.load(f)


def file_hash(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()[:16]


def find_ref(voice):
    hits = [p for p in glob.glob(os.path.join(HERE, 'refs', voice + '.*')) if not p.endswith(('.txt', '.md'))]
    return hits[0] if hits else None


def plausible(seconds, text):
    """Catch the two usual TTS failures: cut short, or babbling on long after the words end."""
    chars = len(text)
    return 0.25 + chars * 0.025 <= seconds <= 1.6 + chars * 0.16


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--voice', action='append', required=True, help='<name>-<lang>, e.g. marta-pl; repeat for several')
    ap.add_argument('--engine', default='chatterbox', choices=['chatterbox', 'neutts'])
    ap.add_argument('--keys', help='comma-separated line keys to do (default: all)')
    ap.add_argument('--limit', type=int, help='only the first N lines (trial run)')
    ap.add_argument('--redo', action='store_true', help='regenerate even if nothing changed')
    ap.add_argument('--review', help='review notes JSON from review.html: regenerate lines marked wrong')
    a = ap.parse_args()
    reexec_in_venv(a.engine)

    sys.path.insert(0, HERE)
    from audio_tools import clean_reference, duration, finish_clip, middle_word, save_json
    from engines import load_engine
    from pace import PACE, apply_pace, original

    lines = export_lines()
    keys = list(lines)
    if a.keys:
        want = a.keys.split(',')
        keys = [k for k in keys if k in want]
    if a.limit:
        keys = keys[:a.limit]
    review = {}
    if a.review:
        with open(a.review, encoding='utf-8') as f:
            review = {n['id']: n for n in json.load(f).get('notes', []) if n.get('wrong')}

    for voice in a.voice:
        name, _, lang = voice.rpartition('-')
        if lang not in ('pl', 'en') or not name:
            sys.exit(f'--voice {voice}: expected <name>-pl or <name>-en')
        out_dir = os.path.join(ROOT, 'public', 'audio', voice)
        os.makedirs(os.path.join(out_dir, lang), exist_ok=True)
        man_path = os.path.join(out_dir, 'manifest.json')
        man = json.load(open(man_path, encoding='utf-8')) if os.path.exists(man_path) else {'lines': {}}

        ref = find_ref(voice)
        ref_text = None
        if ref:
            work = os.path.join(HERE, 'work'); os.makedirs(work, exist_ok=True)
            rate = 24000 if a.engine == 'chatterbox' else 16000
            clean = clean_reference(ref, os.path.join(work, f'{voice}-{a.engine}.wav'), rate)
            ref_id = file_hash(ref)
            if os.path.exists(os.path.join(HERE, 'refs', voice + '.txt')):
                ref_text = open(os.path.join(HERE, 'refs', voice + '.txt'), encoding='utf-8').read().strip()
            print(f'{voice}: cloning from {os.path.basename(ref)} ({duration(clean):.1f} s after clean-up)')
        elif name in ('chatterbox', 'neutts'):
            clean, ref_id = None, 'default'
            print(f'{voice}: {a.engine} default voice')
        else:
            sys.exit(f'{voice}: no recording found. Put it at voice/refs/{voice}.m4a (or .mp3, .wav…)')

        kw = {'ref_text': ref_text} if a.engine == 'neutts' and ref else {}
        t0 = time.time()
        eng = load_engine(a.engine, clean, **kw)
        if lang not in eng.languages:
            sys.exit(f'{a.engine} does not speak {lang}')
        settings = getattr(eng, 'kw', {})
        print(f'  model loaded in {time.time() - t0:.0f} s')

        todo = []
        for k in keys:
            text = lines[k][lang]
            sig = hashlib.sha256(json.dumps([text, a.engine, settings, ref_id], ensure_ascii=False).encode()).hexdigest()[:16]
            have = man['lines'].get(k)
            path = os.path.join(out_dir, lang, k + '.m4a')
            flagged = f'{voice}:{k}' in review or f'{lang}:{k}' in review
            if a.redo or flagged or not have or have.get('sig') != sig or not os.path.exists(path):
                todo.append((k, text, sig, path, (have or {}).get('take', 0) + (1 if flagged else 0)))
        print(f'  {len(todo)} of {len(keys)} lines to generate')
        done, t_start = 0, time.time()
        for k, text, sig, path, take in todo:
            t = time.time()
            secs = None
            gen_path = original(voice, lang, k) if voice in PACE else path   # paced voices keep the clip as generated too
            os.makedirs(os.path.dirname(gen_path), exist_ok=True)
            for attempt in range(5):
                eng.seed = 1234 + take * 101 + attempt * 7
                try:
                    with tempfile.TemporaryDirectory() as tmp:
                        raw = os.path.join(tmp, 'raw.wav')
                        if a.engine == 'chatterbox' and len(text) <= 4:   # it crashes on words this short: say it three times, keep one
                            eng.synth(' '.join([text] * 3), lang, raw)
                            middle_word(raw, raw)
                        else:
                            eng.synth(text, lang, raw)
                        finish_clip(raw, gen_path)
                except Exception as e:   # the model occasionally crashes on a line; a different seed usually works
                    print(f'    {k}: the model failed ({type(e).__name__}: {e}), trying another take')
                    continue
                secs = duration(gen_path)
                if plausible(secs, text) or attempt >= 2:
                    break
                print(f'    {k}: {secs:.1f} s looks wrong for "{text}", trying another take')
            if secs is None:
                print(f'  SKIPPED {k}: no take worked; the app keeps the built-in voice for this line')
                continue
            man['lines'][k] = {'text': text, 'sig': sig, 'engine': a.engine, 'seconds': round(secs, 2), 'take': take,
                               'checked': plausible(secs, text)}
            if voice in PACE:
                secs, tempo = apply_pace(voice, text, gen_path, path)
                man['lines'][k].update(seconds=round(secs, 2), tempo=round(tempo, 2))
            man.update({'voice': voice, 'lang': lang, 'engine': a.engine, 'settings': settings, 'reference': ref_id})
            save_json(man_path, man)
            done += 1
            left = (time.time() - t_start) / done * (len(todo) - done)
            print(f'  [{done}/{len(todo)}] {k} ({time.time() - t:.1f} s, ~{left / 60:.0f} min left)  {text}')
        update_index()
        print(f'{voice}: done in {(time.time() - t0) / 60:.1f} min')


def update_index():
    """public/audio/voices.json lists every voice folder, for the voice picker in the grown-ups' corner."""
    base = os.path.join(ROOT, 'public', 'audio')
    voices = []
    for d in sorted(os.listdir(base)):
        m = os.path.join(base, d, 'manifest.json')
        if os.path.exists(m):
            j = json.load(open(m, encoding='utf-8'))
            voices.append({'id': d, 'lang': j.get('lang'), 'engine': j.get('engine'), 'lines': len(j.get('lines', {})), 'format': 'm4a'})
    with open(os.path.join(base, 'voices.json'), 'w', encoding='utf-8') as f:
        json.dump({'voices': voices}, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
