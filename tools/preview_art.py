"""Small stand-in pictures for trying a game before its real pictures are finished: python tools/preview_art.py <batch> [folder ...]

Cuts the chosen tries straight out of the checking sheets (300 px, flat background removed by flood fill, no image model)
into src/art/preview/, which git ignores. The app uses one only where there is no real picture in src/art/painted/.
"""
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

ROOT = Path(__file__).resolve().parent.parent
batch, folders = sys.argv[1], set(sys.argv[2:])
source, out = ROOT / "art/source" / batch, ROOT / "src/art/preview"
manifest = json.loads((source / "manifest.json").read_text(encoding="utf-8"))
picks = {}
for line in (ROOT / f"art/picks/{batch}.txt").read_text(encoding="utf-8").splitlines():
    parts = line.split("#")[0].split()
    if parts:
        picks[parts[0].replace("/", "--")] = int(parts[1])
sheets, done = {}, 0
for i, p in enumerate(manifest["pictures"]):
    folder, name = p["id"].split("--")
    if folders and folder not in folders:
        continue
    n = i // 6 + 1
    if n not in sheets:
        sheets[n] = Image.open(source / f"contact-sheet-{n:03d}.jpg").convert("RGB")
    col, row = picks.get(p["id"], 2) - 1, i % 6
    cell = sheets[n].crop((col * 300, row * 320 + 20, col * 300 + 300, row * 320 + 320))
    target = out / folder / f"{name}.webp"
    target.parent.mkdir(parents=True, exist_ok=True)
    if p["kind"] == "scene":
        w, h = 300, 226
        cell.crop((18, 14, w - 18, h - 14)).resize((1056, 792), Image.LANCZOS).save(target, "WEBP", quality=85)
    else:
        px = np.asarray(cell).astype(int)
        # Background: pixels near the smooth colour of the border, reached from the edge.
        edge = np.concatenate([px[2:6].reshape(-1, 3), px[:, 2:6].reshape(-1, 3), px[:, -6:-2].reshape(-1, 3)])
        base = np.median(edge, axis=0)
        near = np.abs(px - base).max(axis=2) < 34
        shade = (px.min(axis=2) > 95) & (np.abs((px - px.mean(axis=2, keepdims=True)) - (base - base.mean())).max(axis=2) < 20)
        glow = px.min(axis=2) > 205
        free = near | shade | (glow & (np.arange(300)[:, None] < 130))
        parts, _ = ndimage.label(free)
        rim = np.unique(np.concatenate([parts[0], parts[-1], parts[:, 0], parts[:, -1]]))
        solid = ~np.isin(parts, rim[rim > 0])
        blobs, count = ndimage.label(solid)
        if count:
            size = ndimage.sum(solid, blobs, range(1, count + 1))
            solid = np.isin(blobs, [k + 1 for k, s in enumerate(size) if s > 0.03 * size.max()])
        alpha = ndimage.gaussian_filter(ndimage.binary_erosion(solid).astype(float), 0.7)
        img = Image.fromarray(np.dstack([px, alpha * 255]).astype("uint8"), "RGBA")
        box = img.getchannel("A").point(lambda v: 255 if v > 60 else 0).getbbox()
        img = img.crop(box) if box else img
        img.resize((img.width * 2, img.height * 2), Image.LANCZOS).save(target, "WEBP", quality=88)
    done += 1
print(f"{done} stand-in pictures")
