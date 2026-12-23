"""python tools/paint_jupiter.py
Paints Jupiter for the space game: every drawing of it came back with a ring it does not have, so this one is made from our
own Neptune (its round shape, ink line and watercolour paper), painted with Jupiter's stripes and its red oval storm."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

space = Path(__file__).resolve().parent.parent / 'src/art/painted/space'
base = Image.open(space / 'neptune.webp').convert('RGBA'); W, H = base.size
im = np.array(base).astype(float); alpha = im[..., 3]
mars = np.array(Image.open(space / 'mars.webp').convert('RGB').resize((W, H), Image.LANCZOS)).astype(float).mean(2)
rnd = np.random.default_rng(5); noise = lambda s: (lambda n: n / np.abs(n).max())(gaussian_filter(rnd.standard_normal((H, W)), s))
y, x = np.mgrid[0:H, 0:W]; u = (x - W / 2) / (W / 2); v = (y - H / 2) / (H / 2); r = np.hypot(u, v)

# Stripes: tilted a little, bowed like bands round a ball, with wobbly painted edges
t = 0.17; along = u * np.cos(t) + v * np.sin(t); across = -u * np.sin(t) + v * np.cos(t)
across = across - 0.10 * (1 - along ** 2) + noise((5, 26)) * 0.035 + np.sin(along * 9) * 0.008
bands = [(-0.86, '#b98a62'), (-0.66, '#f3dcb4'), (-0.50, '#d98f52'), (-0.34, '#fbeccd'), (-0.10, '#c46a38'), (0.14, '#fdf3dc'), (0.34, '#e0924e'), (0.46, '#f6dcae'), (0.62, '#c98955'), (0.78, '#f0d3a4'), (2, '#a97a58')]
rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float)
out = np.zeros((H, W, 3)); low = -9
for top, colour in bands: out[(across >= low) & (across < top)] = rgb(colour); low = top
out = gaussian_filter(out, (1.3, 1.3, 0))
edge = sum(np.exp(-((across - b[0]) / 0.012) ** 2) for b in bands[:-1]); out *= (1 - 0.16 * edge * (0.6 + 0.4 * noise(9)))[..., None]     # darker rims, as wet paint dries

# The great red spot: a flat oval lying along the stripes
sx, sy = 0.36, 0.34; da, db = along - sx, (-u * np.sin(t) + v * np.cos(t)) - sy; q = np.hypot(da / 0.25, db / 0.145) + noise(8) * 0.03
def lay(mask, colour, k=1.0):
    global out
    m = gaussian_filter(mask.astype(float), 1.2)[..., None] * k; out = out * (1 - m) + rgb(colour) * m
lay(q < 1.22, '#fdf0d6'); lay(q < 1, '#c8452f'); lay(q < 0.74, '#dd6446'); lay(q < 0.42, '#c8452f', 0.7)

# Watercolour: blotches, the paper's grain, a light patch and a shaded rim
grain = mars - gaussian_filter(mars, 5); grain[np.abs(grain) > 14] = 0
out *= (1 + noise(16) * 0.09 + noise(5) * 0.04)[..., None]; out += grain[..., None] * 0.7
shade = np.clip((np.hypot(u + 0.22, v + 0.26) - 0.72) / 0.6, 0, 1) ** 1.4; out *= (1 - 0.42 * shade)[..., None] * np.array([1, 0.96, 0.95])
light = np.exp(-(((u + 0.42) / 0.24) ** 2 + ((v + 0.52) / 0.15) ** 2) ** 1.5)[..., None] * 0.5; out = out * (1 - light) + 255 * light

# Neptune's own ink line round the outside
lum = im[..., :3].mean(2); ink = np.clip((105 - lum) / 45, 0, 1) * (r > 0.9); ink = gaussian_filter(ink, 0.6)[..., None]
out = out * (1 - ink) + rgb('#4a2a1c') * ink
done = np.dstack([np.clip(out, 0, 255), alpha]).astype('uint8'); Image.fromarray(done).save(space / 'jupiter.webp', quality=90, method=6)
print('jupiter', W, H)
