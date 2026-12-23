# App icons from her painted face: python tools/make_icons.py public/icons <look.jpg>
from PIL import Image, ImageDraw, ImageFilter
import sys
face = Image.open('src/art/painted/leokadia/face-happy.webp').convert('RGBA'); W, H = face.size
S = 2048
def icon(scale, down):      # how tall the painting is against the icon, and where the nose goes
    im = Image.new('RGB', (S, S), '#ffcb2e'); glow = Image.new('L', (S, S), 0); ImageDraw.Draw(glow).ellipse((S*.1, S*.04, S*.9, S*.84), fill=150)
    im.paste(Image.new('RGB', (S, S), '#ffe487'), mask=glow.filter(ImageFilter.GaussianBlur(S*.11)))
    h = int(S * scale); w = int(h * W / H); f = face.resize((w, h), Image.LANCZOS); x, y = int(S * .5 - w * .51), int(S * down - h * .422)
    a = f.getchannel('A'); edge = a.filter(ImageFilter.GaussianBlur(S * .008)).point(lambda v: min(255, v * 5)); white = Image.new('RGBA', (w, h), '#fffaf0')
    im.paste(white, (x, y), edge); im.paste(f, (x, y), f); return im
full, safe = icon(1.3, .56), icon(1.06, .55)
for n, i, s in [('icon-192', full, 192), ('icon-512', full, 512), ('maskable-192', safe, 192), ('maskable-512', safe, 512), ('apple-touch-icon', full, 180), ('favicon', full, 64)]: i.resize((s, s), Image.LANCZOS).save(f'{sys.argv[1]}/{n}.png', optimize=True)
sheet = Image.new('RGB', (1500, 540), '#888'); x = 10
for i, s in [(full, 512), (safe, 512), (full, 180), (full, 96), (full, 48)]: sheet.paste(i.resize((s, s), Image.LANCZOS), (x, 10)); x += s + 12
sheet.save(sys.argv[2])