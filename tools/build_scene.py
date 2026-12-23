"""python tools/build_scene.py <scene> <folder of finished pictures> [more folders, later ones win] [--look out.jpg]

Builds one Find Leokadia scene from its plan in art/scenes/<scene>.json:
  public/find/<scene>-all.webp                          the whole scene in one flat picture: shown first, and while it moves
  public/find/<scene>-ground.webp, <scene>-0.webp ...   the ground, and every picture packed on a few big sheets (sharp close-ups, moving things)
  public/find/<scene>-icons.webp                        Leokadia and the 15 finds in a row, for the list
  src/content/find/<scene>.json                         where everything stands, how big it is, and what can be found
The plan says where the big things, the 15 finds, Leokadia and her lookalikes go. The crowd is filled in here: row by row,
the least used picture that fits, never near its own twin and never in front of something she has to find.
Afterwards every find is measured: how much of it can really be seen behind the things standing in front of it."""
import json
import random
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

root = Path(__file__).resolve().parent.parent
args = sys.argv[1:]; look = None
if '--look' in args: i = args.index('--look'); look = args[i + 1]; del args[i:i + 2]
scene, folders = args[0], [Path(a) for a in args[1:]]
plan = json.loads((root / f'art/scenes/{scene}.json').read_text('utf8')); W, H = plan['size']; rnd = random.Random(plan.get('seed', 1))

pics = {}
for folder in folders:
    for f in folder.rglob('*.webp'):
        section, _, name = f.stem.partition('--')
        if section in (f'find-{scene}', f'new-find-{scene}') or (section in ('find-any', 'new-find-any')): pics[name] = f
images = {}
def unblack(im):     # solid black gaps left by the cutting-out (between the spokes of a wheel, say) become real gaps; ink lines are too thin to be touched
    big = im.convert('RGB').convert('L').point(lambda v: 255 if v < 34 else 0); core = big.filter(ImageFilter.MinFilter(7)); grown = core
    for _ in range(6): grown = Image.composite(grown.filter(ImageFilter.MaxFilter(3)), Image.new('L', im.size), im.convert('RGB').convert('L').point(lambda v: 255 if v < 90 else 0))
    a = np.array(im); a[..., 3][np.array(grown) > 0] = 0; return Image.fromarray(a)
def image(name):
    if name not in images:
        im = Image.open(pics[name]).convert('RGBA'); box = im.getchannel('A').point(lambda v: 255 if v > 30 else 0).getbbox(); im = im.crop(box); images[name] = unblack(im) if name in plan.get('holes', []) else im
    return images[name]
def width(name, h): im = image(name); return h * im.width / im.height

# ---- the ground: a clean piece of the painting, laid like tiles with every other one turned over, then washed paler so the crowd stands out
def tiled(p):
    im = Image.open(pics[p['from']]).convert('RGB'); a = im.crop([int(v * s) for v, s in zip(p['crop'], (im.width, im.height, im.width, im.height))])
    tw = p['tile']; th = round(tw * a.height / a.width); a = a.resize((tw, th), Image.LANCZOS); out = Image.new('RGB', (W, H))
    for r, y in enumerate(range(0, H, th)):
        for c, x in enumerate(range(0, W, tw)):
            t = a.transpose(Image.FLIP_LEFT_RIGHT) if c % 2 else a; out.paste(t.transpose(Image.FLIP_TOP_BOTTOM) if r % 2 else t, (x, y))
    return Image.blend(out, Image.new('RGB', (W, H), p.get('wash', '#fff3dc')), p.get('pale', 0.35))
ground = tiled(plan['ground'])
if 'sky' in plan:     # above the roofs: a pale painted sky instead of paving
    end, top, low = plan['sky']; fade = Image.linear_gradient('L').resize((W, end)); sky = Image.composite(Image.new('RGB', (W, end), low), Image.new('RGB', (W, end), top), fade)
    clouds = Image.new('L', (W // 8, end // 8)); g = ImageDraw.Draw(clouds)
    for _ in range(26): cx, cy, r = rnd.randrange(W // 8), rnd.randrange(end // 14), rnd.randrange(7, 17); g.ellipse((cx - r * 2, cy - r * 0.6, cx + r * 2, cy + r * 0.6), fill=150)
    if plan.get('rays'):     # under the sea: slanting sunlight in place of clouds
        clouds = Image.new('L', (W // 8, end // 8)); g = ImageDraw.Draw(clouds)
        for cx in range(20, W // 8, 58): r = rnd.randrange(5, 13); g.polygon([(cx - r, -4), (cx + r, -4), (cx + r * 2 - 22, end // 8), (cx - r * 2 - 22, end // 8)], fill=rnd.randrange(38, 72))
    sky.paste('#ffffff', mask=clouds.filter(ImageFilter.GaussianBlur(3)).resize((W, end), Image.BICUBIC)); ground.paste(sky, (0, 0))
if 'space' in plan:   # on the Moon: the painted stars, with the Earth hanging above
    p = plan['space']; ground.paste(tiled(p).crop((0, 0, W, p['end'])), (0, 0)); x, y, h = p['earth']
    e = Image.open(root / 'src/art/painted/space/earth.webp').convert('RGBA').resize((h, h), Image.LANCZOS); ground.paste(e, (x - h // 2, y - h // 2), e)
for patch in plan.get('patches', []):
    mask = Image.new('L', (W // 4, H // 4)); ImageDraw.Draw(mask).polygon([(x / 4, y / 4) for x, y in patch['shape']], fill=255)
    mask = mask.filter(ImageFilter.GaussianBlur(14)).point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.GaussianBlur(1.2)).resize((W, H), Image.BICUBIC)
    edge = mask.filter(ImageFilter.MaxFilter(9)); ground.paste(Image.new('RGB', (W, H), patch.get('edge', '#6b8a3a')), mask=edge); ground.paste(tiled(patch), mask=mask)

# ---- everything that stands on it: name, x of its middle, y of its feet, height, mirrored, what it is
things = [dict(n=n, x=x, y=y, h=h, m=bool(m[0]) if m else False, k='prop') for n, x, y, h, *m in plan['fixed']]
things += [dict(n=i, x=x, y=y, h=h, m=bool(m[0]) if m else False, k='item:' + i) for i, (x, y, h, *m) in plan['items'].items()]
x, y, h, *m = plan['leokadia']; things.append(dict(n='leokadia', x=x, y=y, h=h, m=bool(m[0]) if m else False, k='leokadia'))
things += [dict(n=n, x=x, y=y, h=h, m=False, k='look') for n, x, y, h in plan['looks']]
for t in things: t['w'] = width(t['n'], t['h'])
box = lambda t: (t['x'] - t['w'] / 2, t['y'] - t['h'], t['x'] + t['w'] / 2, t['y'])
def over(a, b):
    w, h = min(a[2], b[2]) - max(a[0], b[0]), min(a[3], b[3]) - max(a[1], b[1]); return w * h if w > 0 and h > 0 else 0
area = lambda b: (b[2] - b[0]) * (b[3] - b[1])
SIZE = plan.get('sizes', {}); people = plan.get('person', 165)
def height(n):
    if n in SIZE: return SIZE[n]
    return people * {'one': 1, 'two': 1.08, 'three': 1.12, 'four': 1.15}.get(n.split('-')[0], 0.8)
crowd = [n for n in sorted(pics) if n.split('-')[0] in ('one', 'two', 'three', 'four') and n not in plan.get('not', [])] + plan.get('filler', [])
used = {n: 0 for n in crowd}; where = {n: [] for n in crowd}; far = plan.get('apart', 900)
row = plan['from']; line = 0; gap = plan.get('row', 132)
while row <= H + 30:
    x = -rnd.random() * 120 + (60 if line % 2 else 0)
    while x < W + 40:
        best = None
        for n in sorted(crowd, key=lambda n: (used[n], rnd.random())):
            h = height(n) * rnd.uniform(0.95, 1.06); w = width(n, h); cx, cy = x + w * 0.46, row + rnd.uniform(-26, 26)
            if any((cx - a) ** 2 + (cy - b) ** 2 < far ** 2 for a, b in where[n]): continue
            b = (cx - w / 2, cy - h, cx + w / 2, cy); bad = False
            if any(abs(cx - (l + r) / 2) < (r - l) / 2 + w * 0.2 and abs(cy - (t + d) / 2) < (d - t) / 2 for l, t, r, d in plan.get('clear', [])): continue
            for t in things:
                o = over(b, box(t))
                if not o: continue
                special, small = t['k'] != 'prop' and t['k'] != 'crowd', min(area(b), area(box(t)))
                if t['k'] == 'leokadia' and t['y'] < cy: bad = True; break     # only the thing chosen in the plan may stand in front of her
                if t['y'] < cy: limit = 0.03 if special else 0.34 if t['k'] == 'prop' else 0.36
                else: limit = 0.5 if special else 0.42
                if o > limit * small: bad = True; break
            if not bad: best = dict(n=n, x=cx, y=cy, h=h, w=w, m=rnd.random() < 0.5, k='crowd'); break
        if best: things.append(best); used[best['n']] += 1; where[best['n']].append((best['x'], best['y'])); x += best['w'] * 0.86
        else: x += 34
    row += gap; line += 1
things.sort(key=lambda t: t['y'] + plan.get('lift', {}).get(t['n'], 0))

# ---- how much of each find can be seen
S = 4; owner = np.full((H // S + 200, W // S + 400), -1, np.int32); shown = {}
shapes = {}
for i, t in enumerate(things):
    w, h = max(1, round(t['w'] / S)), max(1, round(t['h'] / S)); a = np.array(image(t['n']).getchannel('A').resize((w, h))) > 110
    if t['m']: a = a[:, ::-1]
    X, Y = round(t['x'] / S - w / 2) + 200, round(t['y'] / S - h) + 150
    y0, y1, x0, x1 = max(0, Y), min(owner.shape[0], Y + h), max(0, X), min(owner.shape[1], X + w); part = owner[y0:y1, x0:x1]; part[a[y0 - Y:y1 - Y, x0 - X:x1 - X]] = i; shapes[i] = (a, X, Y)
owner[:150] = -2; owner[150 + H // S:] = -2; owner[:, :200] = -2; owner[:, 200 + W // S:] = -2
trouble = 0
for i, t in enumerate(things):
    if t['k'] in ('prop', 'crowd'): continue
    a, X, Y = shapes[i]; seen = (owner == i).sum() / a.sum(); top = (owner[Y:Y + int(a.shape[0] * 0.42), max(0, X):X + a.shape[1]] == i).sum() / max(1, a[:int(a.shape[0] * 0.42)].sum())
    ys, xs = np.nonzero(owner == i); t['c'] = (round(float(xs.mean() - 200) * S), round(float(ys.mean() - 150) * S)) if len(xs) else None
    ok = (0.45 <= seen <= 0.9 and top > 0.93) if t['k'] == 'leokadia' else seen >= 0.72; trouble += not ok
    print(f"{'ok ' if ok else 'BAD'} {t['k']:18} {t['n']:14} seen {seen * 100:3.0f}%  (top {top * 100:3.0f}%)")
near = [(a, b) for a in things for b in things if a is not b and a['k'].startswith(('item', 'leo')) and b['k'].startswith(('item', 'leo')) and (a['x'] - b['x']) ** 2 + (a['y'] - b['y']) ** 2 < 260 ** 2]
if near: trouble += 1; print('BAD too close together:', {tuple(sorted((a['n'], b['n']))) for a, b in near})
bare = (owner[150:150 + H // S, 200:200 + W // S] == -1).mean()
faces = sum({'one': 1, 'two': 2, 'three': 3, 'four': 4}.get(t['n'].split('-')[0], 0) for t in things if t['k'] == 'crowd')
print(f"{len(things)} pictures standing, {faces} people and animals in the crowd, {len(set(t['n'] for t in things))} different, most used {max(used.values())} times, ground showing {bare * 100:.0f}%, problems {trouble}")

# ---- pack the pictures on big sheets
need = {}
for t in things: need[t['n']] = max(need.get(t['n'], 0), t['h'])
ready = {}
for n, h in need.items():
    im = image(n); k = min(1, h * (1.5 if h > 330 else 2.1) / im.height); ready[n] = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS) if k < 1 else im
SW, SH, sheets, spots = 4096, 2048, [], {}; x = y = tall = 0
for n in sorted(ready, key=lambda n: -ready[n].height):
    im = ready[n]
    if x + im.width + 4 > SW: x, y, tall = 0, y + tall, 0
    if not sheets or y + im.height + 4 > SH: sheets.append(Image.new('RGBA', (SW, SH))); x = y = tall = 0
    sheets[-1].paste(im, (x + 2, y + 2)); spots[n] = [len(sheets) - 1, x + 2, y + 2, im.width, im.height]; x += im.width + 4; tall = max(tall, im.height + 4)
out = root / 'public/find'; out.mkdir(parents=True, exist_ok=True)
for old in out.glob(f'{scene}-*.webp'): old.unlink()
for i, s in enumerate(sheets): s.crop((0, 0, SW, s.getbbox()[3] + 2)).save(out / f'{scene}-{i}.webp', quality=84, method=6)
k = 0.7; small = (round(W * k), round(H * k)); ground = ground.resize(small, Image.LANCZOS); ground.save(out / f'{scene}-ground.webp', quality=72, method=6)
flat = ground.convert('RGBA'); shade = Image.new('RGBA', small); g = ImageDraw.Draw(shade)
for t in things:
    w = t['w'] * 0.42 * k; s = min(w * 0.2, 14 * k); g.ellipse((t['x'] * k - w, (t['y'] - 9) * k - s, t['x'] * k + w, (t['y'] - 9) * k + s), fill=(70, 45, 60, 70))
flat.alpha_composite(shade)
for t in things:
    im = ready[t['n']].resize((max(1, round(t['w'] * k)), max(1, round(t['h'] * k))), Image.LANCZOS)
    if t['m']: im = im.transpose(Image.FLIP_LEFT_RIGHT)
    X, Y = round(t['x'] * k - im.width / 2), round(t['y'] * k - im.height); cx, cy = max(0, -X), max(0, -Y)
    if cx < im.width and cy < im.height and X < flat.width and Y < flat.height: flat.alpha_composite(im.crop((cx, cy, im.width, im.height)), (X + cx, Y + cy))
flat = flat.convert('RGB'); flat.save(out / f'{scene}-all.webp', quality=78, method=6)
if look: flat.resize((round(W * 0.55), round(H * 0.55)), Image.LANCZOS).save(look, quality=86)
order = ['leokadia', *plan['items']]; icons = Image.new('RGBA', (176 * len(order), 176))
for i, n in enumerate(order): im = image(n).copy(); im.thumbnail((168, 168), Image.LANCZOS); icons.paste(im, (176 * i + (176 - im.width) // 2, (176 - im.height) // 2))
icons.save(out / f'{scene}-icons.webp', quality=86, method=6)
data = dict(size=[W, H], sheets=len(sheets), icons=order, pics=spots, things=[[t['n'], round(t['x']), round(t['y']), round(t['h']), int(t['m']), '' if t['k'] == 'prop' else t['k'], *(t.get('c') or [])] for t in things], also=plan.get('also', {}))
to = root / 'src/content/find'; to.mkdir(parents=True, exist_ok=True); (to / f'{scene}.json').write_text(json.dumps(data, separators=(',', ':')), 'utf8')
print(len(sheets), 'sheets', round(sum(f.stat().st_size for f in out.glob(f'{scene}-*.webp')) / 1e6, 1), 'MB')
sys.exit(1 if trouble else 0)
