"""Makes src/art/painted/dino/valley.webp from try 2 of dino/valley: python tools/dino_valley.py <raw folder>

The painted grass started too low, so the back row of dinosaurs hung in the sky. The plain band of grass
is unfolded (there, back, there again), so every join meets its own mirror image and no seam shows.
"""
import sys
from pathlib import Path

import numpy as np
from PIL import Image

SKY, TOP, LOW, END, SIDE = 236, 672, 762, 990, 22      # crop top, first and last row of plain grass, last clean row, rough painted edge
STRETCH = 1.25
EDGE = 250      # width of the strip on the left with things in it

im = np.array(Image.open(Path(sys.argv[1]) / "dino--valley-t02.png").convert("RGB"))[:, SIDE:-SIDE]
band = im[TOP:LOW]
taller = Image.fromarray(band).resize((band.shape[1], round(band.shape[0] * STRETCH)), Image.LANCZOS)
taller = np.array(taller)
# A leaf and a shadow reach into the band at the far left. Away from their own places they are covered with clean grass, mirrored from beside them.
n, w = taller.shape[:2]
clean = taller.astype(float)
clean[:, :EDGE] = taller[:, EDGE:2 * EDGE][:, ::-1]
fade = lambda a, b: np.clip((np.arange(n) - a) / (b - a), 0, 1)[:, None, None]
first = taller * (1 - fade(18, 48)) + clean * fade(18, 48)
last = clean * (1 - fade(62, 82)) + taller * fade(62, 82)
out = np.concatenate([im[SKY:TOP], first, clean[::-1], last, im[LOW:END]]).round().clip(0, 255).astype("uint8")
grass = (out.shape[0] - (TOP - SKY)) / out.shape[0]
to = Path(__file__).resolve().parent.parent / "src/art/painted/dino/valley.webp"
Image.fromarray(out).save(to, "WEBP", quality=86, method=6)
print(out.shape[1], "x", out.shape[0], f"grass is the lowest {grass:.0%}", to.stat().st_size, "bytes")
