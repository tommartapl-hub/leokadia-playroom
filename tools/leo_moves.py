"""Leokadia blinks and walks: voice\\.venv\\Scripts\\python.exe -I tools\\leo_moves.py [preview.jpg]

Made only from her approved paintings (batch look-2), so nothing but the moving part changes from frame to frame:
  leokadia/blink          the standing picture (front) with the eyelids of front-blink
  leokadia/step-1 .. -4   the walking picture (walk-a) with its own two legs turned under the coat; four steps make one walk
The steps share one canvas, 520 x 680, with the ground at the bottom; the other pictures of her are 640 high."""
import math
import os
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import label

HERE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'src', 'art', 'painted', 'leokadia')
W, H, ROOM, K = 520, 680, 60, 3                    # canvas, room for the boots below it while drawing, and how much larger it is drawn before being made smaller again
INK, SKIN = (74, 43, 34, 255), (247, 165, 150, 255)
# The lower edge of the coat in walk-a.
HEM = [(60, 400), (84, 441), (100, 459), (112, 467), (126, 473), (140, 479), (160, 485), (185, 490.5), (205, 492), (222, 491), (240, 488), (262, 484.5), (280, 481), (295, 477), (304, 474), (305, 467), (312, 465), (313, 430)]
# Each leg: where it meets the coat, which way it points up to the hip, the hip itself.
NEAR = {'edge': ((126, 473), (187, 490)), 'up': (.71, -.70), 'hip': (200, 438), 'keep': (0, 200)}
FAR = {'edge': ((224, 490), (292, 477)), 'up': (-.51, -.86), 'hip': (226, 434), 'keep': (215, 404)}


def load(name):
    return Image.open(os.path.join(HERE, name + '.webp')).convert('RGBA')


def blink():
    base, shut = load('front'), load('front-blink')
    m = Image.new('L', base.size, 0)
    d = ImageDraw.Draw(m)
    for x, y, rx, ry in ((122, 160, 23, 24), (206, 153, 25, 23)):
        d.ellipse((x - rx, y - ry, x + rx, y + ry), fill=255)
    out = Image.composite(shut, base, m.filter(ImageFilter.GaussianBlur(2.2)))
    out.putalpha(base.getchannel('A'))
    return out


def parts():
    im = load('walk-a')
    m = Image.new('L', im.size, 0)
    ImageDraw.Draw(m).polygon([(0, 0), (0, 400)] + HEM + [(404, 430), (404, 0)], fill=255)
    a = np.asarray(im.getchannel('A')).astype(float) / 255
    top = np.asarray(m).astype(float) / 255
    x = np.arange(im.width)[None, :]

    def cut(mask):
        o, v = im.copy(), a * mask
        names, _ = label(v > .1)                    # only the piece itself, without crumbs of the coat's outline
        v = v * (names == np.bincount(names.ravel())[1:].argmax() + 1)
        o.putalpha(Image.fromarray((v * 255).astype('uint8')))
        return o
    return cut(top), [cut((1 - top) * ((x >= leg['keep'][0]) & (x < leg['keep'][1]))) for leg in (NEAR, FAR)]


def turned(part, leg, angle, lift):
    """The leg on a big canvas, longer under the coat, turned about its hip. A positive angle swings the foot forward."""
    big = Image.new('RGBA', (W * K, (H + ROOM) * K))
    ox, oy = (W - 404) // 2, H - 640
    d = ImageDraw.Draw(big)
    (ax, ay), (bx, by) = leg['edge']
    ux, uy = leg['up']
    q = [((x + ox) * K, (y + oy) * K) for x, y in ((ax - ux * 9, ay - uy * 9), (ax + ux * 40, ay + uy * 40), (bx + ux * 40, by + uy * 40), (bx - ux * 9, by - uy * 9))]
    d.polygon(q, fill=SKIN)
    d.line(q[:2], fill=INK, width=4 * K)
    d.line(q[2:], fill=INK, width=4 * K)
    p = part.resize((part.width * K, part.height * K), Image.LANCZOS)
    big.alpha_composite(p, (ox * K, oy * K))
    hx, hy = (leg['hip'][0] + ox) * K, (leg['hip'][1] + oy) * K
    return big.rotate(angle, Image.BICUBIC, center=(hx, hy), translate=(0, -lift * K))


def step(near, far, near_lift=0, far_lift=0):
    coat, (n, f) = parts()
    big = Image.new('RGBA', (W * K, (H + ROOM) * K))
    big.alpha_composite(turned(f, FAR, far, far_lift))
    big.alpha_composite(turned(n, NEAR, near, near_lift))
    big.alpha_composite(coat.resize((coat.width * K, coat.height * K), Image.LANCZOS), ((W - 404) // 2 * K, (H - 640) * K))
    im = big.resize((W, H + ROOM), Image.LANCZOS)
    rows = np.where((np.asarray(im)[..., 3] > 60).any(1))[0]
    out = Image.new('RGBA', (W, H))
    out.paste(im, (0, H - 1 - rows.max()))      # her lowest boot stands on the ground, so she rises a little when her legs pass
    return out


def main():
    made = {'blink': blink(),
            'step-1': step(0, 0),                       # as painted: the near leg behind
            'step-2': step(38, -30, near_lift=16),      # the near leg swings through
            'step-3': step(74, -74),                    # the near leg in front
            'step-4': step(46, -36, far_lift=16)}       # the far leg swings through
    for n, im in made.items():
        im.save(os.path.join(HERE, n + '.webp'), quality=90, method=6)
    if len(sys.argv) > 1:
        s = Image.new('RGB', (316 + W * 4, H), '#7fb7d8')
        x = 0
        for im in made.values():
            s.paste(im, (x, H - im.height), im)
            x += im.width
        s.save(sys.argv[1], quality=90)
    print({n: os.path.getsize(os.path.join(HERE, n + '.webp')) for n in made})


if __name__ == '__main__':
    main()
