"""Grandma Bear's wave, made from her own painting (cook/babcia-bear.webp).
Her forearm (on our right) is taken off her hip and drawn again, raised, in her own fur with a mitten to match the other. The place where the
mitten was is painted with her dress and fur. Home shows the two pictures together and swings the arm from the elbow.
Run: voice\\.venv\\Scripts\\python.exe tools\\make_wave.py"""
import os
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ART = os.path.join(ROOT, 'src', 'art', 'painted', 'cook')
src = Image.open(os.path.join(ART, 'babcia-bear.webp')).convert('RGBA')
W, H = src.size
WIDE, K = 660, 3                 # room on the right for the raised arm; shapes are drawn K times larger, then made smaller for smooth edges
ELBOW, WRIST = (478, 366), (556, 246)
INK = (52, 26, 24, 255)

def shape(draw):
    i = Image.new('L', (WIDE * K, H * K), 0)
    draw(ImageDraw.Draw(i))
    return i.resize((WIDE, H), Image.LANCZOS)

def poly(pts): return lambda d: d.polygon([(x * K, y * K) for x, y in pts], fill=255)
def line(pts, w):
    def f(d):
        d.line([(x * K, y * K) for x, y in pts], fill=255, width=round(w * K), joint='curve')
        for x, y in pts: d.ellipse([(x - w / 2) * K, (y - w / 2) * K, (x + w / 2) * K, (y + w / 2) * K], fill=255)
    return f
def paint(base, mask, fill):     # fill: a colour or a picture
    top = fill if isinstance(fill, Image.Image) else Image.new('RGBA', base.size, fill)
    top = top.copy(); top.putalpha(ImageChops.multiply(top.getchannel('A'), mask)); base.alpha_composite(top)

# Fur to paint with: a plain patch of her tummy fur, mirrored back and forth so there is no seam.
tile = src.crop((235, 636, 300, 656)).convert('RGBA').resize((130, 60), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))
fur = Image.new('RGBA', (WIDE, H))
for y in range(0, H, 60):
    for x in range(0, WIDE, 130):
        t = tile if (x // 130) % 2 == 0 else tile.transpose(Image.FLIP_LEFT_RIGHT)
        fur.paste(t if (y // 60) % 2 == 0 else t.transpose(Image.FLIP_TOP_BOTTOM), (x, y))
fur.putalpha(255)
pink = src.getpixel((104, 520))[:3] + (255,)

# ---- Her body without that forearm
wide = Image.new('RGBA', (WIDE, H)); wide.paste(src, (0, 0))
gone = shape(poly([(660, 352), (512, 352), (500, 372), (470, 384), (440, 388), (424, 392), (398, 404), (389, 412), (386, 440), (393, 462), (400, 500), (432, 506), (464, 500), (660, 470)]))
wide.putalpha(ImageChops.subtract(wide.getchannel('A'), gone))
side = [(384, 384), (440, 380), (446, 410), (451, 440), (457, 475), (461, 508), (404, 508), (398, 470), (390, 440)]
back = Image.new('RGBA', (WIDE, H))
paint(back, shape(poly(side)), fur)
paint(back, shape(poly([(384, 384), (418, 384), (424, 430), (430, 470), (433, 510), (404, 510), (398, 470), (390, 440)])), pink)
paint(back, shape(line([(418, 384), (424, 430), (430, 470), (432, 506)], 3)), INK)
paint(back, shape(line([(442, 376), (447, 410), (452, 440), (458, 475), (461, 506)], 6)), INK)
paint(back, shape(line([(388, 414), (389, 440), (395, 464), (401, 502)], 5)), INK)
back.alpha_composite(wide)
back.save(os.path.join(ART, 'babcia-wave.webp'), quality=88, method=6)

# ---- The raised forearm: a rounded sleeve of fur, dark outline, and her mitten
arm = Image.new('RGBA', (WIDE, H))
way = [ELBOW, (506, 330), (532, 292), WRIST]
paint(arm, shape(line(way, 76)), INK)
paint(arm, shape(line(way, 64)), fur)
paint(arm, shape(line([(498, 386), (526, 346), (552, 306), (574, 268)], 9)).filter(ImageFilter.GaussianBlur(4)), (110, 58, 24, 120))
# The mitten, like the one on her other hand: white, a soft blue shadow, a thumb and a cuff.
palm = [(562, 226), (574, 196), (588, 170)]
thumb = [(556, 214), (534, 188)]
paint(arm, ImageChops.lighter(shape(line(palm, 82)), shape(line(thumb, 40))), INK)
paint(arm, ImageChops.lighter(shape(line(palm, 71)), shape(line(thumb, 29))), (253, 253, 252, 255))
paint(arm, ImageChops.multiply(shape(line([(590, 236), (606, 200), (616, 172)], 22)).filter(ImageFilter.GaussianBlur(5)), shape(line(palm, 71))), (196, 220, 236, 210))
paint(arm, shape(line([(546, 200), (556, 188), (560, 172)], 4)), INK)
paint(arm, shape(line([(524, 238), (548, 256), (582, 268)], 5)), INK)
arm.save(os.path.join(ART, 'babcia-arm.webp'), quality=88, method=6)
print('elbow at %.1f%% %.1f%%' % (100 * ELBOW[0] / WIDE, 100 * ELBOW[1] / H))
