import base64, json, os, subprocess, sys
import numpy as np, sherpa_onnx, soundfile as sf
sys.path.insert(0, os.path.dirname(__file__))
from content import all_clips

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'clips'); os.makedirs(OUT, exist_ok=True)

def engine(name):
    d = os.path.join(HERE, f'vits-piper-{name}')
    cfg = sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(
        vits=sherpa_onnx.OfflineTtsVitsModelConfig(model=f'{d}/{name}.onnx', tokens=f'{d}/tokens.txt',
                                                   data_dir=f'{d}/espeak-ng-data'), num_threads=4))
    return sherpa_onnx.OfflineTts(cfg)

voices = {'en': engine('en_GB-jenny_dioco-medium'), 'pl': engine('pl_PL-gosia-medium')}
clips = all_clips()
pack = {}
MAN = os.path.join(HERE, 'manifest.json')
man = json.load(open(MAN)) if os.path.exists(MAN) else {}
for key, (en, pl) in clips.items():
    for lang, text in (('en', en), ('pl', pl)):
        old = os.path.join(OUT, f'{lang}_{key}.mp3')
        if os.path.exists(old) and man.get(f'{lang}:{key}', text) == text:
            man[f'{lang}:{key}'] = text
            pack[f'{lang}:{key}'] = base64.b64encode(open(old, 'rb').read()).decode(); continue
        man[f'{lang}:{key}'] = text
        a = voices[lang].generate(text, sid=0, speed=0.88)
        s = np.array(a.samples, dtype=np.float32)
        wav = os.path.join(OUT, f'{lang}_{key}.wav'); mp3 = wav[:-4] + '.mp3'
        sf.write(wav, s, a.sample_rate)
        # trim leading/trailing silence, gentle loudness lift, small fade, mono mp3
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-af',
                        'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
                        'silenceremove=start_periods=1:start_threshold=-45dB,areverse,'
                        'adelay=40,loudnorm=I=-16:TP=-1.5,apad=pad_dur=0.08',
                        '-ar', '24000', '-ac', '1', '-b:a', '48k', mp3], check=True)
        pack[f'{lang}:{key}'] = base64.b64encode(open(mp3, 'rb').read()).decode()
json.dump(man, open(MAN, 'w'), ensure_ascii=False, indent=0)
json.dump(pack, open(os.path.join(HERE, 'audio.json'), 'w'), separators=(',', ':'))
print(len(pack), 'clips', os.path.getsize(os.path.join(HERE, 'audio.json')) // 1024, 'KB')
