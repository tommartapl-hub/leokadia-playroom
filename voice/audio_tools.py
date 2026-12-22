"""Audio clean-up shared by the engine test and gen.py. Uses the ffmpeg that ships with imageio-ffmpeg,
so nothing needs installing system-wide."""
import json
import os
import subprocess

import imageio_ffmpeg

FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()

# Trim silence at both ends, then level to -16 LUFS (speech) with a -1.5 dB ceiling, tiny fade-in, short tail.
TRIM = ('silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,'
        'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse')
LEVEL = 'loudnorm=I=-16:TP=-1.5:LRA=11'


def run(args):
    subprocess.run([FFMPEG, '-hide_banner', '-loglevel', 'error', '-y', *args], check=True)


def clean_reference(src, dst, rate, max_seconds=12.0):
    """Any phone recording (m4a, mp3, wav, ogg, opus…) -> trimmed, levelled mono WAV at the model's sample rate.
    Gentle high-pass removes handling rumble; the clip is cut to max_seconds (models only use the first ~6-10 s)."""
    run(['-i', src, '-af', f'highpass=f=70,{TRIM},{LEVEL},atrim=0:{max_seconds}',
         '-ac', '1', '-ar', str(rate), '-c:a', 'pcm_s16le', dst])
    return dst


def finish_clip(wav_in, out_path, codec='aac'):
    """Generated speech -> trimmed, loudness-normalised, mono, 24 kHz, compressed for the app.
    aac -> .m4a (plays everywhere, including iPhone and the StanbyME); mp3 for the old Piper set."""
    af = f'{TRIM},adelay=40,{LEVEL},apad=pad_dur=0.08'
    enc = {'aac': ['-c:a', 'aac', '-b:a', '56k', '-movflags', '+faststart'],
           'mp3': ['-c:a', 'libmp3lame', '-b:a', '48k'],
           'opus': ['-c:a', 'libopus', '-b:a', '32k']}[codec]
    run(['-i', wav_in, '-af', af, '-ar', '24000', '-ac', '1', *enc, out_path])
    return out_path


def duration(path):
    """Seconds, from ffmpeg's own report (no ffprobe needed)."""
    r = subprocess.run([FFMPEG, '-hide_banner', '-i', path], capture_output=True, text=True)
    for line in r.stderr.splitlines():
        if 'Duration:' in line:
            h, m, s = line.split('Duration:')[1].split(',')[0].strip().split(':')
            return int(h) * 3600 + int(m) * 60 + float(s)
    return 0.0


def save_json(path, data):
    tmp = path + '.tmp'
    with open(tmp, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    os.replace(tmp, path)
