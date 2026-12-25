"""Makes the family voices on Kaggle's graphics cards instead of this PC (Tom and Marta agreed, 24 Dec 2026).

    voice\\.venv\\Scripts\\python.exe voice\\kaggle_pack.py trial      20 lines we already have, to compare
    voice\\.venv\\Scripts\\python.exe voice\\kaggle_pack.py all        every line still missing
    voice\\.venv\\Scripts\\python.exe voice\\kaggle_pack.py dn_        only the missing lines whose name starts like this (or several: dn_,pr_)

Writes tools/voices.ipynb (the words and the program) and voice/work/kaggle/voice-a.wav and voice-b.wav (the samples: sound only,
12 seconds, no names). The samples go in a PRIVATE dataset, never in the notebook or in git, and are deleted when the voices are done.
Bring the result back with kaggle_take.py. Polish is only packed if its exact words are in approved-polish.json."""
import hashlib
import json
import os
import shutil
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VOICES = {'tom-en': 'voice-a', 'marta-pl': 'voice-b'}
SETTINGS = {'exaggeration': 0.55, 'cfg_weight': 0.35, 'temperature': 0.75}
PACKAGES = ['torch==2.6.0', 'torchaudio==2.6.0', 'chatterbox-tts==0.1.7', 'soundfile==0.14.0', 'imageio-ffmpeg', 'setuptools<81']


def signature(text, reference):      # the same as gen.py
    return hashlib.sha256(json.dumps([text, 'chatterbox', SETTINGS, reference], ensure_ascii=False).encode()).hexdigest()[:16]


def approved():
    data = json.load(open(os.path.join(HERE, 'approved-polish.json'), encoding='utf-8'))
    found = set()

    def walk(x):
        if isinstance(x, str):
            found.add(x)
        for y in (x.values() if isinstance(x, dict) else x if isinstance(x, list) else ()):
            walk(y)
    walk(data)
    return found


def main():
    mode = sys.argv[1]
    subprocess.run(['node', os.path.join(ROOT, 'scripts', 'export-lines.ts')], check=True, cwd=ROOT, stdout=subprocess.DEVNULL)
    lines = json.load(open(os.path.join(HERE, 'lines.json'), encoding='utf-8'))
    ok, jobs = approved(), []
    # Clips that were hard to understand get another take: a list of names such as voice-b/dn_build.
    retake = os.path.join(HERE, 'work', 'retake.json')
    again = set(json.load(open(retake, encoding='utf-8'))) if os.path.exists(retake) else set()
    for voice, alias in VOICES.items():
        lang = voice[-2:]
        man = json.load(open(os.path.join(ROOT, 'public', 'audio', voice, 'manifest.json'), encoding='utf-8'))
        have, waiting, mine = [], 0, []
        for key, words in lines.items():
            text, old = words[lang], man['lines'].get(key)
            if f'{alias}/{key}' in again:
                mine.append((key, text, (old or {}).get('take', 0) + 1))
            elif old and old['sig'] == signature(text, man['reference']) and os.path.exists(os.path.join(ROOT, 'public', 'audio', voice, lang, key + '.m4a')):
                have.append((key, text, old.get('take', 0)))
            elif lang == 'pl' and text not in ok:
                waiting += 1
            else:
                mine.append((key, text, (old or {}).get('take', 0)))
        if mode == 'trial':
            long = [h for h in have if len(h[1]) > 14]
            mine = long[::max(1, len(long) // 10)][:10]
        elif mode != 'all':
            mine = [m for m in mine if m[0].startswith(tuple(mode.split(',')))]
        jobs += [{'voice': alias, 'lang': lang, 'key': k, 'text': t, 'take': n} for k, t, n in mine]
        print(f'{voice}: {len(have)} there already, {len(mine)} packed, {waiting} waiting for approval')
    jobs.sort(key=lambda j: (j['voice'], len(j['text'])))      # both cards get the same mix of long and short

    folder = os.path.join(HERE, 'work', 'kaggle')
    os.makedirs(folder, exist_ok=True)
    for voice, alias in VOICES.items():
        shutil.copyfile(os.path.join(HERE, 'work', f'{voice}-chatterbox.wav'), os.path.join(folder, alias + '.wav'))

    code = lambda text: {'cell_type': 'code', 'execution_count': None, 'metadata': {}, 'outputs': [], 'source': text.splitlines(True)}
    read = lambda name: open(os.path.join(HERE, name), encoding='utf-8').read()
    run = f'''import glob, os, shutil, subprocess, sys, time
found = glob.glob('/kaggle/input/**/voice-a.wav', recursive=True)
assert found, 'attach the private dataset with the samples'
source, out, py = os.path.dirname(found[0]), '/tmp/voices', '/tmp/env/bin/python'
subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'uv'], check=True)
subprocess.run(['uv', 'venv', '-q', '--python', '3.11', '/tmp/env'], check=True)
subprocess.run(['uv', 'pip', 'install', '-q', '--python', py, *{PACKAGES!r}], check=True)
cards = int(subprocess.run([py, '-c', 'import torch; print(torch.cuda.device_count())'], capture_output=True, text=True, check=True).stdout)
assert cards, 'no graphics card: choose GPU T4 x2'
env = dict(os.environ, VOICE_DEVICE='cuda', PYTHONUNBUFFERED='1', HF_HUB_DISABLE_TELEMETRY='1', TQDM_DISABLE='1', VOICE_STOP_AT=str(time.time() + 9 * 3600))
subprocess.run([py, '-c', "from huggingface_hub import snapshot_download as s; s('ResembleAI/chatterbox', allow_patterns=['ve.pt','t3_mtl23ls_v2.safetensors','s3gen.pt','grapheme_mtl_merged_expanded_v1.json','conds.pt','Cangjie5_TC.json'])"], check=True, env=env)
os.makedirs(out, exist_ok=True)
running = [(time.sleep(60 * i), subprocess.Popen([py, '-W', 'ignore', '/tmp/work/kaggle_run.py', source, out, str(i), str(cards)], env=dict(env, CUDA_VISIBLE_DEVICES=str(i))))[1] for i in range(cards)]      # not at the same moment: both would make the same folder
codes = [p.wait() for p in running]
listening = [subprocess.Popen([py, '-W', 'ignore', '/tmp/work/kaggle_listen.py', out, str(i), str(cards)], env=dict(env, CUDA_VISIBLE_DEVICES=str(i))) for i in range(cards)]
print('listening', [p.wait() for p in listening])      # only a report: the clips are kept even if this fails
shutil.make_archive('/kaggle/working/playroom-voices-{mode}', 'zip', out)
print('finished', codes)
assert not any(codes), codes'''
    # Written to /tmp, so that only the finished clips end up in the notebook's output.
    files = [code(f'%%writefile /tmp/work/{n}\n' + body) for n, body in
             [('audio_tools.py', read('audio_tools.py')), ('engines.py', read('engines.py')), ('kaggle_run.py', read('kaggle_run.py')), ('kaggle_listen.py', read('kaggle_listen.py')), ('jobs.json', json.dumps(jobs, ensure_ascii=False, indent=0))]]
    book = {'cells': [{'cell_type': 'markdown', 'metadata': {}, 'source': [f"# Leokadia's Playroom: voices ({mode})\n\n{len(jobs)} lines. GPU T4 x2, Internet on. Keep this notebook private."]},
                      code("import os\nos.makedirs('/tmp/work', exist_ok=True)"), *files, code(run)],
            'metadata': {'kernelspec': {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'}, 'language_info': {'name': 'python'},
                         'kaggle': {'accelerator': 'nvidiaTeslaT4', 'isGpuEnabled': True, 'isInternetEnabled': True, 'language': 'python', 'sourceType': 'notebook'}},
            'nbformat': 4, 'nbformat_minor': 4}
    with open(os.path.join(ROOT, 'tools', 'voices.ipynb'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(book, f, ensure_ascii=False, indent=1)
    print(f'tools/voices.ipynb: {len(jobs)} lines, {sum(len(j["text"]) for j in jobs)} letters')


if __name__ == '__main__':
    main()
