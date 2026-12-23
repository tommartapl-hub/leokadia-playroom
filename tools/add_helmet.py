"""python tools/add_helmet.py <in.webp> <out.webp> <neck, as a part of the height from the top> [size]

Puts a round glass helmet on Leokadia's space pictures: big enough for all of her hair, with an inked edge, a soft blue tint,
two shines and a metal collar. The glass goes over her hair and face; the picture is made bigger so nothing is cut off."""
import sys

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

src, out, neck = Image.open(sys.argv[1]).convert("RGBA"), sys.argv[2], float(sys.argv[3])
grow = float(sys.argv[4]) if len(sys.argv) > 4 else 1.05
px = np.array(src).astype(int)
r, g, b, a = (px[..., i] for i in range(4))
hair = (a > 120) & (r > 190) & (g > 130) & (b < 150) & (r - b > 70)              # yellow hair
hair[int(src.height * neck):] = False
ys, xs = np.nonzero(hair)
x0, x1, y0, y1 = np.percentile(xs, 0.2), np.percentile(xs, 99.8), ys.min(), src.height * neck
cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
rad = np.hypot(xs - cx, ys - cy).max() * grow
cy = max(cy, y1 - rad * 0.93)                                                     # the glass sits down in the collar
pad = int(rad * 0.25)
W, H = src.width + pad * 2, src.height + pad * 2
base = Image.new("RGBA", (W, H))
base.paste(src, (pad, pad))
cx, cy, rad, y1 = float(cx + pad), float(cy + pad), float(rad), float(y1 + rad * 0.22)
S = 3                                                                             # drawn big, then made small: smooth edges
glass = True
def layer(draw):
    im = Image.new("L", (W * S, H * S))
    draw(ImageDraw.Draw(im))
    if glass: im.paste(0, (0, int(y1 * S), W * S, H * S))                          # the glass stops at the collar
    return im.resize((W, H), Image.LANCZOS)
ring = lambda k: [(cx - rad * k) * S, (cy - rad * k) * S, (cx + rad * k) * S, (cy + rad * k) * S]
line = max(3, rad * 0.028)
def put(mask, colour, strength=1.0):
    lay = Image.new("RGBA", (W, H), colour)
    lay.putalpha(mask.point(lambda v: int(v * strength)))
    base.alpha_composite(lay)
ball = layer(lambda d: d.ellipse(ring(1), fill=255))
inner = layer(lambda d: d.ellipse(ring(0.86), fill=255)).filter(ImageFilter.GaussianBlur(rad * 0.07))
behind = Image.new("RGBA", (W, H), (214, 238, 250, 255))                          # a pale tint behind her head
behind.putalpha(ball.point(lambda v: int(v * 0.55)))
behind.alpha_composite(base)
base = behind
put(ImageChops.subtract(ball, inner), (150, 205, 235, 255), 0.55)                 # thicker glass towards the edge
put(layer(lambda d: d.arc(ring(0.86), 200, 252, fill=255, width=int(rad * 0.09 * S))).filter(ImageFilter.GaussianBlur(1)), (255, 255, 255, 255), 0.85)
put(layer(lambda d: d.arc(ring(0.86), 262, 272, fill=255, width=int(rad * 0.09 * S))).filter(ImageFilter.GaussianBlur(1)), (255, 255, 255, 255), 0.85)
put(layer(lambda d: d.arc(ring(0.88), 20, 62, fill=255, width=int(rad * 0.05 * S))).filter(ImageFilter.GaussianBlur(1)), (255, 255, 255, 255), 0.5)
put(layer(lambda d: d.ellipse(ring(1), outline=255, width=int(line * S))), (62, 40, 38, 255))
glass = False
ny, cw, ch = y1, float(np.sqrt(max(1, rad ** 2 - (y1 - cy) ** 2))) + line, rad * 0.12                                     # the collar
box = lambda e: [(cx - cw - e) * S, (ny - ch - e) * S, (cx + cw + e) * S, (ny + ch + e) * S]
put(layer(lambda d: d.rounded_rectangle(box(0), radius=ch * S, fill=255)), (62, 40, 38, 255))
put(layer(lambda d: d.rounded_rectangle(box(-line), radius=(ch - line) * S, fill=255)), (205, 213, 224, 255))
put(layer(lambda d: d.rounded_rectangle([(cx - cw + ch) * S, (ny - ch * 0.55) * S, (cx + cw - ch) * S, (ny - ch * 0.2) * S], radius=ch * 0.2 * S, fill=255)), (255, 255, 255, 255), 0.8)
base.crop(base.getchannel("A").point(lambda v: 255 if v > 20 else 0).getbbox()).save(out, "WEBP", quality=90, method=6)
print(out, base.size, "helmet", round(rad))
