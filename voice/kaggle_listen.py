"""Runs on Kaggle after kaggle_run.py: a speech recogniser writes down what it hears in each clip (heard-<part>.json).

    python kaggle_listen.py <output folder> <part> <parts>

It only reports. Single letters, names and very short words are often misheard even when the clip is fine."""
import glob
import json
import os
import subprocess
import sys

import imageio_ffmpeg
import numpy as np
import torch
from transformers import WhisperForConditionalGeneration, WhisperProcessor

out, part, parts = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
MODEL = 'openai/whisper-large-v3-turbo'
LANG = {'voice-a': 'english', 'voice-b': 'polish'}
processor = WhisperProcessor.from_pretrained(MODEL)
model = WhisperForConditionalGeneration.from_pretrained(MODEL, dtype=torch.float16).to('cuda').eval()


def sound(path):
    raw = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), '-loglevel', 'error', '-i', path, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32)


heard = {}
for voice, language in LANG.items():
    clips = sorted(glob.glob(os.path.join(out, voice, '*.m4a')))[part::parts]
    for i in range(0, len(clips), 16):
        some = clips[i:i + 16]
        x = processor([sound(c) for c in some], sampling_rate=16000, return_tensors='pt').input_features.to('cuda', torch.float16)
        with torch.no_grad():
            ids = model.generate(x, language=language, task='transcribe', max_new_tokens=120)
        for c, text in zip(some, processor.batch_decode(ids, skip_special_tokens=True)):
            heard[f'{voice}/{os.path.basename(c)[:-4]}'] = text.strip()
with open(os.path.join(out, f'heard-{part}.json'), 'w', encoding='utf-8') as f:
    json.dump(heard, f, ensure_ascii=False, indent=1)
print(f'listened to {len(heard)} clips in part {part}', flush=True)
