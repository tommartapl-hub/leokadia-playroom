"""python tools/encyk_films.py <films folder> sheet|make [ids: only cut these again]
sheet: <films>/<name>.jpg, 24 frames spread over the whole film with their times, so it can be looked at from end to end.
make:  public/encyk/<id>.mp4, the chosen seconds, silent, no wider than 960, plus public/encyk/film-credits.json."""
import sys, os, json, glob, subprocess, re
import imageio_ffmpeg
from PIL import Image, ImageDraw
FF = imageio_ffmpeg.get_ffmpeg_exe(); src, what = sys.argv[1], sys.argv[2]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); out = os.path.join(root, 'public', 'encyk')


def seconds(p):
    m = re.search(r'Duration: (\d+):(\d+):([\d.]+)', subprocess.run([FF, '-hide_banner', '-i', p], capture_output=True, text=True, errors='replace').stderr)
    return int(m[1]) * 3600 + int(m[2]) * 60 + float(m[3])


if what == 'sheet':
    for p in sorted(glob.glob(os.path.join(src, '*.webm'))):
        to = p[:-5] + '.jpg'
        if os.path.exists(to): continue
        d = seconds(p); W, H = 300, 170; sheet = Image.new('RGB', (W * 6, H * 4), 'white'); g = ImageDraw.Draw(sheet)
        for k in range(24):
            at = d * (k + 0.5) / 24; tmp = p[:-5] + '-f.jpg'; x, y = k % 6 * W, k // 6 * H
            subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{at:.2f}', '-i', p, '-frames:v', '1', '-vf', f'scale={W}:{H}:force_original_aspect_ratio=decrease', tmp])
            if not os.path.exists(tmp): continue
            sheet.paste(Image.open(tmp), (x, y)); g.rectangle((x, y, x + 46, y + 14), fill='yellow'); g.text((x + 2, y + 1), f'{at:.0f}s', fill='black'); os.remove(tmp)
        sheet.save(to, quality=82); print(os.path.basename(p), round(d), 's')
else:
    everyone, keep, total = json.load(open(os.path.join(src, 'credits.json'), encoding='utf8')), {}, 0
    for line in open(os.path.join(root, 'art', 'picks', 'encyk-films.txt'), encoding='utf8'):
        part = [s.strip() for s in line.split('|')]
        if line.startswith('#') or len(part) < 4 or not part[2]: continue
        i, n, start, long = part[:4]; to = os.path.join(out, i + '.mp4'); p = os.path.join(src, f'{i}--{n}.webm')
        if len(sys.argv) < 4 or i in sys.argv[3:]: subprocess.run([FF, '-hide_banner', '-loglevel', 'error', '-y', '-ss', start, '-i', p, '-t', long, '-an', '-vf', "scale='min(960,iw)':-2,fps=30", '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
                        '-profile:v', 'high', '-level', '3.1', '-pix_fmt', 'yuv420p', '-g', '60', '-movflags', '+faststart', to], check=True)
        keep[i] = everyone[f'{i}--{n}']; size = os.path.getsize(to); total += size; print(i, long, 's', round(size / 1e6, 2), 'MB')
    json.dump(keep, open(os.path.join(out, 'film-credits.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
    print(len(keep), 'films', round(total / 1e6, 1), 'MB')
