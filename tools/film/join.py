"""python tools/film/join.py <ffmpeg.exe> <folder> <out.mp4> <music.py's python file>
Joins the filmed scenes with short cross-fades, lays our own tune underneath (it dips when somebody speaks), adds the closing words, evens out the loudness."""
import os
import subprocess
import sys
import wave

import numpy as np

ff, d, out, music = sys.argv[1:5]; R, FADE = 48000, 0.4
names = [n for n in ('intro', 'animals', 'space', 'find', 'football', 'cook', 'egg', 'end') if os.path.exists(f'{d}/{n}.mp4')]


def load(p):
    raw = subprocess.run([ff, '-loglevel', 'error', '-i', p, '-ac', '2', '-ar', str(R), '-f', 'f32le', '-'], capture_output=True, check=True).stdout; return np.frombuffer(raw, 'f4').reshape(-1, 2).astype(float)


def frames(p):
    e = subprocess.run([ff, '-i', p, '-map', '0:v', '-c', 'copy', '-f', 'null', '-'], capture_output=True, text=True).stderr; return int(e.rsplit('frame=', 1)[1].split()[0])


length = [frames(f'{d}/{n}.mp4') / 60 for n in names]; start = [0.0]
for L in length[:-1]: start.append(round((start[-1] + L - FADE) * 60) / 60)
total = start[-1] + length[-1]; n = int(total * R); game = np.zeros((n, 2)); print(' | '.join(f'{a} {s:.1f}s' for a, s in zip(names, start)), f'| total {total:.1f}s')
for name, s, L in zip(names, start, length):
    a = load(f'{d}/{name}.wav')[:int(L * R)].copy(); f = int(FADE * R); k = min(f, len(a)); g = np.ones(len(a)); g[:k] = np.linspace(0, 1, k) if s else 1; g[-k:] *= np.linspace(1, 0, k)
    a *= g[:, None]
    if name == 'animals':      # the fox's name starts with the scene: lay its own recording in, so that the fade does not soften it
        a[:int(1.0 * R)] = 0; q = load(f'{d}/fennec.m4a'); q *= np.abs(a).max() / np.abs(q).max(); at = int(0.12 * R); a[at:at + len(q)] += q[:len(a) - at]
    i = int(s * R); a = a[:n - i]; game[i:i + len(a)] += a
for key, at in (('film_title', 0.9), ('film_end', 2.5), ('film_end_pl', 3.9)):
    if not os.path.exists(f'{d}/{key}.m4a'): continue
    a = load(f'{d}/{key}.m4a') * 0.95; i = int((start[-1] + at) * R); a = a[:n - i]; game[i:i + len(a)] += a
subprocess.run([sys.executable, '-I', music, f'{d}/music.wav', f'{total:.3f}'], check=True); tune = load(f'{d}/music.wav')[:n]; tune = np.pad(tune, ((0, n - len(tune)), (0, 0)))
# How loud the game is, moment by moment: the tune steps back quickly and comes back slowly.
w = R // 100; e = np.sqrt((game[:n // w * w] ** 2).mean(1).reshape(-1, w).mean(1)); duck = np.ones(len(e)); v = 1.0
ahead = np.array([e[i:i + 12].max() for i in range(len(e))])
for i, q in enumerate(ahead): want = 1 - 0.84 * min(1, q / 0.045); v += (want - v) * (0.22 if want < v else 0.02); duck[i] = v
g = np.interp(np.arange(n), np.arange(len(duck)) * w, duck); mix = game + tune * 0.52 * g[:, None]; mix *= 0.7 / max(0.7, np.abs(mix).max())
with wave.open(f'{d}/mix.wav', 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes((np.clip(mix, -1, 1) * 32767).astype('<i2').tobytes())
m = subprocess.run([ff, '-i', f'{d}/mix.wav', '-af', 'loudnorm=I=-15:TP=-1.5:LRA=9:print_format=json', '-f', 'null', '-'], capture_output=True, text=True).stderr
import json; j = json.loads(m[m.rindex('{'):m.rindex('}') + 1])
loud = f"loudnorm=I=-15:TP=-1.5:LRA=9:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}"
args, chain, last = [], [], '[0:v]'
for a in names: args += ['-i', f'{d}/{a}.mp4']
chain += [f'[{i}:v]scale=in_color_matrix=bt601:out_color_matrix=bt709:in_range=tv:out_range=tv,setparams=colorspace=bt709:color_primaries=bt709:color_trc=bt709:range=tv,fps=60,settb=1/60,setpts=PTS-STARTPTS[v{i}]' for i in range(len(names))]; last = '[v0]'
for i in range(1, len(names)): chain.append(f'{last}[v{i}]xfade=transition=fade:duration={FADE}:offset={start[i]:.4f}[x{i}]'); last = f'[x{i}]'
chain.append(f'{last}fade=t=out:st={total - 0.7:.3f}:d=0.7:color=0xfffaf0,format=yuv420p[v]')
subprocess.run([ff, '-y', '-loglevel', 'error', *args, '-i', f'{d}/mix.wav', '-filter_complex', ';'.join(chain) + f';[{len(names)}:a]{loud},aresample=48000[a]', '-map', '[v]', '-map', '[a]', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-profile:v', 'high', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', '-map_metadata', '-1', out], check=True)
print('saved', round(os.path.getsize(out) / 1e6, 1), 'MB')
