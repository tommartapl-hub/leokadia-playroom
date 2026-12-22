"""Puts finished pictures into the app: python tools/place_art.py <finished folder> [name=left,top,right,bottom ...]

folder--name.webp becomes src/art/painted/folder/name.webp. A name with a box (in percent of the picture) first loses
the leftover painted shadow in that box: bluish or purplish patches reached from the empty space outside.
"""
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

source, target = Path(sys.argv[1]), Path(__file__).resolve().parent.parent / "src/art/painted"
boxes = {k: [float(v) for v in b.split(",")] for k, b in (a.split("=") for a in sys.argv[2:])}
done = 0
for f in sorted(source.rglob("*.webp")):
    folder, name = f.stem.split("--")
    out = target / folder / f"{name}.webp"
    out.parent.mkdir(parents=True, exist_ok=True)
    box = boxes.pop(f.stem, None)
    if not box:
        shutil.copyfile(f, out)
    else:
        px = np.array(Image.open(f).convert("RGBA"))
        h, w = px.shape[:2]
        r, g, b, a = (px[..., i].astype(int) for i in range(4))
        where = np.zeros((h, w), bool)
        where[int(h * box[1] / 100):int(h * box[3] / 100), int(w * box[0] / 100):int(w * box[2] / 100)] = True
        shade = where & (a > 0) & (b > r + 8)
        spread = ndimage.binary_propagation(ndimage.binary_dilation(a < 40) & (shade | (a < 40)), mask=shade | (a < 40))
        px[..., 3] = np.where(shade & spread, 0, a)
        parts, n = ndimage.label(px[..., 3] > 40)
        sizes = ndimage.sum(px[..., 3] > 40, parts, range(1, n + 1))
        keep = np.isin(parts, [i + 1 for i, s in enumerate(sizes) if s > 0.02 * sizes.max()])
        px[..., 3] = np.where(where & ~ndimage.binary_dilation(keep, iterations=2), 0, px[..., 3])
        clean = Image.fromarray(px)
        clean.crop(clean.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()).save(out, "WEBP", quality=88, method=6)
    done += 1
print(f"{done} pictures placed" + (f", NOT FOUND: {list(boxes)}" if boxes else ""))
