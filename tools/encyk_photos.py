"""python tools/encyk_photos.py <originals folder>: turns the chosen photographs into the app's own small copies.
public/encyk/<id>-1.webp (big), <id>-t.webp (card), public/encyk/credits.json and src/content/encyk/media.json."""
import sys, os, json, glob
from PIL import Image, ImageOps
src, root = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
out = os.path.join(root, 'public', 'encyk'); os.makedirs(out, exist_ok=True)
credits = json.load(open(os.path.join(src, 'credits.json'), encoding='utf8')); media, keep, total = {}, {}, 0
for i in sorted(credits):
    n = 0
    for k, c in enumerate(credits[i]):
        p = os.path.join(src, f'{i}-{k + 1}.jpg')
        made = [os.path.join(out, f'{i}-{n + 1}.webp')] + ([os.path.join(out, f'{i}-t.webp')] if n == 0 else [])
        if not all(os.path.exists(m) and os.path.getmtime(m) > os.path.getmtime(p) for m in made):     # only new or changed photographs are done again
            try: im = ImageOps.exif_transpose(Image.open(p)).convert('RGB')
            except Exception as e: print(i, k + 1, 'cannot be opened:', e); continue
            big = im.copy(); big.thumbnail((1200, 1000), Image.LANCZOS); big.save(made[0], quality=76, method=6)
            if len(made) > 1: ImageOps.fit(im, (440, 380), Image.LANCZOS, centering=(0.5, 0.42)).save(made[1], quality=76, method=6)
        n += 1; total += sum(os.path.getsize(m) for m in made)
        keep.setdefault(i, []).append(c)
    if n:
        media[i] = {'n': n}
        if os.path.exists(os.path.join(out, i + '.m4a')): media[i]['s'] = 1
        if os.path.exists(os.path.join(out, i + '.mp4')): media[i]['f'] = 1
json.dump(media, open(os.path.join(root, 'src', 'content', 'encyk', 'media.json'), 'w', encoding='utf8'), separators=(',', ':'))
json.dump(keep, open(os.path.join(out, 'credits.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=0)
print(len(media), 'things,', sum(m['n'] for m in media.values()), 'photographs,', round(total / 1e6, 1), 'MB')
