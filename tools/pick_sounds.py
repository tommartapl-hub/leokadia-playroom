"""python tools/pick_sounds.py <ffmpeg.exe> <all.json from the sound search> [--look folder]
Real recordings for Encykleokadia: takes the chosen one for each thing out of listen/audio, keeps its best few seconds, evens the loudness, and writes
public/encyk/<id>.m4a, the "s" mark in media.json and sound-credits.json. Chosen by what their makers wrote about them; Tom hears them all at the end."""
import json
import os
import subprocess
import sys

import numpy as np

ff, src = sys.argv[1:3]; look = sys.argv[sys.argv.index('--look') + 1] if '--look' in sys.argv else None; R = 32000
# thing: (file in listen/audio, longest it may last, start at this second or None = where the sound begins)
PICK = {'pl-stork': ('1roa2s9.ogg', 7, None), 'pl-wolf': ('9p3aso.ogg', 9, None), 'pl-accordion': ('14p0qbm.ogg', 9, None), 'pl-fiddle': ('12tem1t.ogg', 9, None), 'en-hedgehog': ('19nasy7.ogg', 7, None), 'en-robin': ('53hjbw.ogg', 9, None),
        'en-fox': ('3hphon.ogg', 7, None), 'en-recorder': ('kwkfgl.ogg', 9, None), 'ie-puffin': ('ue59cb.ogg', 8, None), 'ie-deer': ('nuropq.ogg', 7, None), 'ie-pony': ('1lru9db.ogg', 4, None), 'ie-harp': ('pblfon.ogg', 6, None), 'ie-whistle': ('pryamz.ogg', 7, None),
        'ie-bodhran': ('q7vylx.ogg', 9, None), 'de-boar': ('hcr334.ogg', 7, None), 'de-woodpecker': ('p0qdo0.ogg', 8, None), 'de-zither': ('1uijenf.ogg', 10, None), 'de-organ': ('1bz2bdq.ogg', 10, None), 'it-mandolin': ('qeylvl.ogg', 10, None), 'it-violin': ('k0dicf.ogg', 9, None),
        'eg-camel': ('1o97lj2.ogg', 6, None), 'eg-ibis': ('cqym1h.ogg', 7, None), 'eg-oud': ('1kk0qod.ogg', 7, None), 'eg-tabla': ('y3dokh.ogg', 9, None), 'ke-lion': ('ycoayu.wav', 9, None), 'ke-kalimba': ('1y706ma.ogg', 9, None),
        'in-peacock': ('1dt4sv4.ogg', 7, None), 'in-sitar': ('1xr3swi.ogg', 9, None), 'in-bansuri': ('z1xjgb.ogg', 10, None), 'jp-deer': ('1dx8udv.ogg', 7, None), 'jp-koto': ('1w8hsjy.ogg', 10, None), 'au-kookaburra': ('4k3b71.ogg', 9, None), 'au-didge': ('1cknbsu.ogg', 9, None),
        'br-toucan': ('1jczers.ogg', 7, None), 'br-samba': ('1orcguz.ogg', 9, None), 'br-berimbau': ('g7f13m.ogg', 9, None), 'mx-quetzal': ('8gdtdh.ogg', 8, None), 'mx-maracas': ('11e8h5h.ogg', 6, None), 'oc-whale': ('wwf4in.ogg', 10, None), 'bu-cricket': ('h7wri.ogg', 6, None),
        'am-howler': ('1jg85rh.ogg', 9, None), 'we-lightning': ('115xeh3.ogg', 9, None),
        'fr-rooster': ('oppwug.oga', 9, None), 'fr-hurdy': ('9z0apz.ogg', 9, None), 'fr-biniou': ('qwjcho.ogg', 9, None), 'es-guitar': ('tr0jyq.ogg', 9, None), 'no-lemming': ('ym1pel.ogg', 9, None),
        'no-orca': ('1c2rnzn.ogg', 9, None), 'us-alligator': ('1g8l9bh.ogg', 9, None), 'us-prairiedog': ('16unjh6.ogg', 9, None), 'us-banjo': ('12meo8z.flac', 9, None), 'us-jazz': ('uto6tv.ogg', 9, None),
        'us-rocket': ('5eoxd6.ogg', 9, None), 'pe-panpipe': ('rkpqar.wav', 9, None), 'pe-cajon': ('f0foxu.ogv', 9, None), 'cn-erhu': ('csswx0.ogg', 9, None), 'cn-gong': ('1trhm8w.ogg', 9, None),
        'za-vuvuzela': ('b5es6f.ogg', 9, None)}

HIGH = {'us-rocket': 150}      # mostly a rumble too deep for a tablet's speaker: keep what can be heard
# Makers that Commons names in the page's own words and not in its author field.
MAKER = {'ie-puffin': 'Lawrence Shove, The British Library Board', 'jp-deer': 'Lawrence Shove, The British Library Board', 'pl-wolf': 'U.S. Fish and Wildlife Service', 'br-berimbau': 'Aarchiba', 'mx-maracas': 'wikipedia-ce', 'pl-accordion': 'Clngre', 'fr-hurdy': 'Fenevad', 'us-rocket': 'NASA', 'no-orca': 'U.S. National Park Service', 'fr-biniou': 'Le Guennec and Le Bouc'}


def b36(h):
    s = ''
    while h: h, r = divmod(h, 36); s = '0123456789abcdefghijklmnopqrstuvwxyz'[r] + s
    return s or '0'


def file_of(rec):      # the same short name that tools/listen-page.ts gives it
    h = 0; t = rec['title'].encode('utf-16-le')
    for i in range(0, len(t), 2): h = (h * 31 + t[i] + t[i + 1] * 256) & 0xffffffff
    return b36(h) + rec['url'][rec['url'].rindex('.'):].lower()


recs = json.load(open(src, encoding='utf-8')); media_path = 'src/content/encyk/media.json'; media = json.load(open(media_path, encoding='utf-8')); credits = {}; sheet = []; LICENCE = {'Public domain': 'https://creativecommons.org/publicdomain/mark/1.0/'}
for i in media.values(): i.pop('s', None)
for id_, (name, most, at) in PICK.items():
    rec = next((r for r in recs.get(id_, []) if file_of(r) == name), None); path = 'listen/audio/' + name
    if not rec or not os.path.exists(path) or not media.get(id_, {}).get('n'): print('LEFT OUT', id_, 'record' if not rec else 'file' if not os.path.exists(path) else 'no picture'); continue
    raw = subprocess.run([ff, '-loglevel', 'error', '-i', path, '-ac', '1', '-ar', str(R), '-af', f'highpass=f={HIGH.get(id_, 45)}', '-f', 'f32le', '-'], capture_output=True).stdout; a = np.frombuffer(raw, 'f4').astype(float)
    w = R // 20; e = np.sqrt((a[:len(a) // w * w].reshape(-1, w) ** 2).mean(1)); loud = np.percentile(e, 95)
    n = int(most * 20)
    if at is None:      # the liveliest stretch of that length, begun just before a sound starts
        tot = np.convolve(np.minimum(e, loud), np.ones(min(n, len(e))), 'valid'); k = int(tot.argmax()); on = [j for j in range(max(0, k - 10), min(len(e), k + 40)) if e[j] > loud * 0.25]; k = max(0, (on[0] if on else k) - 2)
    else: k = int(at * 20)
    end = min(len(e), k + n); quiet = [j for j in range(k + n // 2, end) if e[j] < loud * 0.12]      # finish in a pause if there is one
    if quiet and end < len(e): end = quiet[-1] + 1
    s = a[k * w:end * w].copy(); f = min(len(s) // 4, int(0.5 * R)); s[-f:] *= np.linspace(1, 0, f) ** 1.5; g = int(0.03 * R); s[:g] *= np.linspace(0, 1, g)
    v = np.sqrt((s[:len(s) // w * w].reshape(-1, w) ** 2).mean(1)); s *= 0.13 / np.sqrt((v[v > v.max() * 0.2] ** 2).mean()); s = np.tanh(s / 0.85) * 0.85
    p = subprocess.run([ff, '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(R), '-ac', '1', '-i', '-', '-c:a', 'aac', '-b:a', '80k', '-map_metadata', '-1', f'public/encyk/{id_}.m4a'], input=s.astype('<f4').tobytes()); assert p.returncode == 0
    spec = np.abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2; hz = np.fft.rfftfreq(len(s), 1 / R); low = spec[hz < 120].sum() / spec.sum()
    print(f'{id_:14} {len(s) / R:4.1f}s from {k / 20:5.1f} peak {np.abs(s).max():.2f} middle {(spec * hz).sum() / spec.sum():6.0f} Hz below120 {low:.2f} clipped {(np.abs(a) > 0.99).mean():.4f}')
    media[id_]['s'] = 1; credits[id_] = {'title': rec['title'].removeprefix('File:').rsplit('.', 1)[0], 'author': MAKER.get(id_, rec['author']), 'licence': rec['licence'], 'page': rec['page']}
    if look:
        W = 1024; F = np.array([np.abs(np.fft.rfft(s[q:q + W] * np.hanning(W)))[:300] for q in range(0, len(s) - W, max(1, (len(s) - W) // 300))]); sheet.append((id_, len(s) / R, 20 * np.log10(F + 1e-4).T[::-1]))
json.dump(media, open(media_path, 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, separators=(',', ':')); json.dump(credits, open('public/encyk/sound-credits.json', 'w', encoding='utf-8', newline='\n'), ensure_ascii=False, indent=1)
if look:
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (6 * 320, (len(sheet) + 5) // 6 * 180), 'white'); d = ImageDraw.Draw(im)
    for n, (id_, sec, g) in enumerate(sheet):
        q = Image.fromarray(np.clip((g + 45) * 4.2, 0, 255).astype('u1')).resize((312, 156)); x, y = n % 6 * 320, n // 6 * 180; im.paste(q, (x, y + 18)); d.text((x + 2, y + 3), f'{id_} {sec:.1f}s', fill='black')
    im.save(os.path.join(look, 'sounds.png'))
print(len(credits), 'sounds')
