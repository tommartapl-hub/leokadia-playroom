"""Draws the football: a late-1970s style pattern of black curved triangles whose points join into twelve rings.

The pattern is geometry, not a picture: on a 32-panel ball a ring sits round each of the 12 pentagons, and the black shapes are what is
left between the rings. Drawn by us, with no brand's name or logo. Run: python tools/make_ball.py <out.webp> [size]
"""
import sys

import numpy as np
from PIL import Image
from scipy import ndimage

out, size = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 640
S = size * 2
g = (1 + 5 ** 0.5) / 2
verts = np.array([v for a in (-1, 1) for b in (-g, g) for v in ((0, a, b), (a, b, 0), (b, 0, a))], float)
verts /= np.linalg.norm(verts[0])


def turn(ax, deg):
    a, c, s = np.radians(deg), np.cos(np.radians(deg)), np.sin(np.radians(deg))
    return {"x": np.array([[1, 0, 0], [0, c, -s], [0, s, c]]), "y": np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]]), "z": np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])}[ax]


verts = verts @ (turn("z", 14) @ turn("y", 24) @ turn("x", 17)).T
faces = np.array([verts[i] + verts[j] + verts[k] for i in range(12) for j in range(i) for k in range(j) if min(verts[i] @ verts[j], verts[j] @ verts[k], verts[i] @ verts[k]) > 0.4])
faces /= np.linalg.norm(faces, axis=1)[:, None]

R = 0.93
y, x = np.mgrid[0:S, 0:S]
x, y = (x + 0.5) / S * 2 - 1, (y + 0.5) / S * 2 - 1
r = np.hypot(x, y)
rng = np.random.default_rng(7)
wob = lambda k, amp: ndimage.zoom(rng.normal(size=(k, k)), S / k, order=3)[:S, :S] * amp      # a slightly unsteady hand
nx, ny = x / R + wob(14, 0.003), y / R + wob(14, 0.003)
nz = np.sqrt(np.clip(1 - nx ** 2 - ny ** 2, 0, 1))
P = np.stack([nx, ny, nz], -1)
to_v = np.degrees(np.arccos(np.clip(P @ verts.T, -1, 1)))
near = np.sort(to_v, axis=-1)
ring = near[..., 0]
soft = lambda d, w: np.clip(0.5 - d / w, 0, 1)
black = soft(31.35 - ring, 0.9)                                      # outside every ring: the curved triangles
inset = soft(np.abs(ring - 33.3) - 0.32, 0.5) * soft(32.9 - ring, 0.5) * (near[..., 1] - ring > 0.5)          # the fine white line inside them
# Seams: equal distance between a pentagon and its hexagons, and between neighbouring hexagons.
to_f = np.degrees(np.arccos(np.clip(P @ faces.T, -1, 1)))
f = np.sort(to_f, axis=-1)
a, b = ring + 1.6, f[..., 0]
seam = np.maximum(soft(np.abs(a - b) - 0.35, 0.6), soft(f[..., 1] - f[..., 0] - 0.7, 0.6) * (b < a))

paper = np.array([255, 253, 246.0])
shade = np.clip((nx * 0.55 + ny * 0.75 + 0.15), 0, 1) ** 1.5
wash = 1 + wob(9, 0.012) + wob(40, 0.008)
col = paper * wash[..., None]
col = col * (1 - shade[..., None] * np.array([0.30, 0.25, 0.14]))                                     # cool shadow, lower right
ink, dark = np.array([59, 42, 37.0]), np.array([44, 38, 44.0]) * (1 + wob(12, 0.10))[..., None] + (1 - shade[..., None]) * 16
mix = lambda c, k, m: c * (1 - m[..., None]) + k * m[..., None]
col = mix(col, np.array([150, 136, 130.0]), seam * 0.6)
col = mix(col, dark, black)
col = mix(col, np.array([236, 230, 222.0]), inset * black * 0.75)
shine = np.exp(-(((nx + 0.42) / 0.20) ** 2 + ((ny + 0.52) / 0.13) ** 2) ** 1.5)
col = mix(col, np.array([255, 255, 255.0]), shine * 0.72)
edge = R + wob(10, 0.004)
col = mix(col, ink, np.clip((r - (edge - 0.040)) / 0.008, 0, 1))
alpha = np.clip((edge + 0.006 - r) / 0.006, 0, 1)
img = Image.fromarray(np.dstack([np.clip(col, 0, 255), alpha * 255]).astype("uint8"), "RGBA").resize((size, size), Image.LANCZOS)
img.crop(img.getbbox()).save(out, "WEBP", quality=92)
print(out, img.size)
