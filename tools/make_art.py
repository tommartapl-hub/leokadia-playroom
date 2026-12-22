"""Makes the Playroom pictures from art/manifest.json. tools/make-art.ipynb carries a copy of this file.

Commands, in order: check, encode, precision, draw, cutout, pack.
Each runs as its own process, so its memory is fully released before the next one starts.
"""
import gc
import glob
import hashlib
import json
import os
import statistics
import sys
import time
import zipfile
from pathlib import Path

OUT = Path(os.environ.get("ART_OUT", "/kaggle/working/art"))
TMP = Path(os.environ.get("ART_TMP", "/tmp/art-work"))
INPUT = Path(os.environ.get("ART_INPUT", "/kaggle/input"))
MANIFEST = Path(os.environ.get("ART_MANIFEST", "manifest.json"))
LOCAL_MODEL = os.environ.get("ART_MODEL_DIR")  # used only for testing on a PC
CUTOUT_MODEL = os.environ.get("ART_CUTOUT_MODEL", "birefnet-general")
DRAW_UNTIL = float(os.environ.get("ART_DRAW_UNTIL", "inf"))
PACK_TO = Path(os.environ.get("ART_PACK_TO", str(OUT.parent)))
BULK = os.environ.get("ART_BULK") == "1"  # thousands of pictures: small sheets, and the originals in their own ZIP
STOP_AT = float(os.environ.get("ART_STOP_AT", "inf"))
MAX_PICTURES = int(os.environ.get("ART_MAX_PICTURES", "600"))

manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
MODEL = manifest["model"]


def every_try(p):
    """A picture marked "tries": 8 is drawn 8 times with different seeds, named -t01 to -t08."""
    if not p.get("tries"):
        return [p]
    return [{**p, "id": f"{p['id']}-t{n + 1:02d}", "seed": p["seed"] + n} for n in range(p["tries"])]


manifest["pictures"] = [t for p in manifest["pictures"] for t in every_try(p)]


def full_prompt(p):
    return f"{manifest['stylePrefix']} {p['prompt']}"


def recipe(p):
    """Everything that decides how a picture looks. A changed recipe means the picture is made again."""
    return {
        "prompt": full_prompt(p), "seed": p["seed"], "width": p["width"], "height": p["height"],
        "steps": MODEL["steps"], "guidance": MODEL["guidance"], "model": MODEL["repo"],
        "revision": MODEL["revision"], "precision": MODEL.get("precision"), "references": p.get("references", []),
    }


def recipe_id(p):
    return hashlib.sha256(json.dumps(recipe(p), sort_keys=True).encode()).hexdigest()[:16]


def words_file(p):
    """The read description. Every try of a picture shares the same one."""
    return TMP / f"{hashlib.sha256((MODEL['revision'] + full_prompt(p)).encode()).hexdigest()[:16]}.pt"


def write_json(path, data):
    part = path.with_suffix(path.suffix + ".part")
    part.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")
    part.replace(path)


def save_png(img, path):
    part = path.with_name(path.name + ".part")
    img.save(part, "PNG")
    part.replace(path)


def record_of(folder, p):
    """The saved record for this picture in a folder, if the picture there is good and matches its recipe."""
    note, png = folder / "raw" / f"{p['id']}.json", folder / "raw" / f"{p['id']}.png"
    if not (note.exists() and png.exists()):
        return None
    record = json.loads(note.read_text(encoding="utf-8"))
    return record if record["recipeId"] == recipe_id(p) and record["ok"] else None


def earlier_folders():
    """Pictures from an earlier run, if its output was attached to the notebook as an input."""
    return [Path(d).parent for d in glob.glob(str(INPUT / "**" / "raw"), recursive=True)]


def reuse_earlier():
    import shutil
    for folder in earlier_folders():
        for p in manifest["pictures"]:
            if record_of(OUT, p) or not record_of(folder, p):
                continue
            for sub, ext in (("raw", "png"), ("raw", "json"), ("cutout", "png"), ("cutout", "json")):
                src = folder / sub / f"{p['id']}.{ext}"
                if src.exists():
                    shutil.copy2(src, OUT / sub / src.name)


def pending():
    return [p for p in manifest["pictures"] if not record_of(OUT, p)][:MAX_PICTURES]


def model_dir():
    if LOCAL_MODEL:
        return LOCAL_MODEL
    from huggingface_hub import snapshot_download
    # The extra single-file copy of the model (7 GB) and the sample photos are not needed.
    return snapshot_download(MODEL["repo"], revision=MODEL["revision"],
                             ignore_patterns=["flux-2-klein-4b.safetensors", "*.jpg"])


def find_reference(name):
    carried = Path(os.environ.get("ART_REFERENCES", "/tmp/references")) / name  # sent inside the notebook
    if carried.exists():
        return str(carried)
    hits = glob.glob(str(INPUT / "**" / name), recursive=True)
    if not hits:
        raise FileNotFoundError(f"Reference picture {name} is not attached to the notebook")
    return hits[0]


def devices():
    import torch
    return [f"cuda:{i}" for i in range(torch.cuda.device_count())] or ["cpu"]


def cmd_check():
    import shutil
    import torch
    for sub in ("raw", "cutout", "tests"):
        (OUT / sub).mkdir(parents=True, exist_ok=True)
    TMP.mkdir(parents=True, exist_ok=True)
    print("Python", sys.version.split()[0], "| torch", torch.__version__)
    if not torch.cuda.is_available():
        if not LOCAL_MODEL:
            sys.exit("STOP: the graphics card is off. Set Accelerator to GPU T4 x2, then run again.")
    for i in range(torch.cuda.device_count()):
        d = torch.cuda.get_device_properties(i)
        print(f"Graphics card {i}: {d.name}, {d.total_memory / 2**30:.1f} GB")
        (torch.ones(8, 8, device=f"cuda:{i}") @ torch.ones(8, 8, device=f"cuda:{i}")).sum().item()
    print(f"Free disk: {shutil.disk_usage(TMP).free / 2**30:.0f} GB")
    reuse_earlier()
    print(f"{len(manifest['pictures'])} pictures in the list, {len(pending())} to make now")


def cmd_encode():
    """Turns every description into numbers first, so the 8 GB text model never shares the card with the artist."""
    import torch
    from diffusers import Flux2KleinPipeline
    todo = [p for p in {words_file(p): p for p in pending()}.values() if not words_file(p).exists()]
    if not todo:
        return print("Nothing to read")
    started = time.time()
    dtype = torch.bfloat16
    pipe = Flux2KleinPipeline.from_pretrained(model_dir(), transformer=None, vae=None, torch_dtype=dtype)
    pipe.to(devices()[0])
    print(f"Text model ready in {time.time() - started:.0f}s")
    with torch.no_grad():
        for p in todo:
            embeds, _ = pipe.encode_prompt(full_prompt(p), device=devices()[0])
            if not torch.isfinite(embeds).all():
                raise RuntimeError(f"Damaged text numbers for {p['id']}")
            path = words_file(p)
            torch.save(embeds.cpu(), path.with_suffix(".part"))
            path.with_suffix(".part").replace(path)
    print(f"Read {len(todo)} descriptions in {time.time() - started:.0f}s in total")


def load_artist(device, dtype):
    import torch  # noqa: F401
    from diffusers import Flux2KleinPipeline
    pipe = Flux2KleinPipeline.from_pretrained(model_dir(), text_encoder=None, tokenizer=None, torch_dtype=dtype)
    pipe.to(device)
    pipe.set_progress_bar_config(disable=True)
    return pipe


def draw_one(pipe, p, device, dtype):
    import torch
    from PIL import Image
    embeds = torch.load(words_file(p), weights_only=True).to(device, dtype)
    refs = [Image.open(find_reference(r)).convert("RGB") for r in p.get("references", [])]
    started = time.time()
    with torch.no_grad():
        img = pipe(image=refs or None, prompt=None, prompt_embeds=embeds, width=p["width"], height=p["height"],
                   num_inference_steps=MODEL["steps"], guidance_scale=MODEL["guidance"],
                   generator=torch.Generator("cpu").manual_seed(p["seed"])).images[0]
    return img, time.time() - started


def is_blank(img):
    """Black, single-colour or damaged pictures have almost no variation."""
    import numpy as np
    return float(np.asarray(img.convert("L"), dtype="float32").std()) < 4


def cmd_precision():
    """T4 cards were not built for bfloat16, the model's own format. Try both and keep the faster good one."""
    import numpy as np
    import torch
    choice = OUT / "tests" / "precision.json"
    if MODEL.get("precision"):
        # Chosen 22 Dec 2026: float16 has the same style, is 7 times faster and needs less memory. See docs/PROGRESS.md.
        write_json(choice, {"chosen": MODEL["precision"]})
        return print("Using", MODEL["precision"], "as set in the picture list")
    todo = pending()
    if not todo:
        return print("Nothing to draw, so no test needed")
    device, p, results, images = devices()[0], todo[0], {}, {}
    for name in ("bfloat16", "float16"):
        dtype = getattr(torch, name)
        try:
            pipe = load_artist(device, dtype)
            draw_one(pipe, p, device, dtype)  # the first picture is always slow, so it is not timed
            img, seconds = draw_one(pipe, p, device, dtype)
            save_png(img, OUT / "tests" / f"precision-{name}.png")
            images[name] = np.asarray(img.convert("RGB"), dtype="float32")
            results[name] = {"seconds": round(seconds, 1), "blank": is_blank(img)}
            if device != "cpu":
                results[name]["peakGB"] = round(torch.cuda.max_memory_allocated(device) / 2**30, 1)
                torch.cuda.reset_peak_memory_stats(device)
        except (RuntimeError, ValueError) as err:
            results[name] = {"error": str(err)[:300]}
        pipe = None
        gc.collect()
        if device != "cpu":
            torch.cuda.empty_cache()
    good = [n for n, r in results.items() if "error" not in r and not r["blank"]]
    if len(images) == 2:
        results["difference"] = round(float(np.abs(images["bfloat16"] - images["float16"]).mean()), 1)
        # Same seed, so the two should nearly match. A big gap means float16 is damaging the picture.
        if "bfloat16" in good and "float16" in good and results["difference"] > 25:
            good.remove("float16")
    if not good:
        write_json(choice, results)
        sys.exit(f"STOP: neither number format gave a good picture: {results}")
    results["chosen"] = min(good, key=lambda n: results[n]["seconds"])
    write_json(choice, results)
    print(json.dumps(results, indent=2))


def draw_worker(index, count, device):
    import torch
    mine = pending()[index::count]
    if not mine:
        return
    name = json.loads((OUT / "tests" / "precision.json").read_text())["chosen"]
    dtype = getattr(torch, name)
    pipe = load_artist(device, dtype)
    for p in mine:
        if time.time() > DRAW_UNTIL:
            print(f"[{device}] Time is nearly up, stopping cleanly", flush=True)
            break
        try:
            try:
                img, seconds = draw_one(pipe, p, device, dtype)
            except torch.OutOfMemoryError:
                # Finish big pictures in overlapping pieces, which needs far less memory.
                print(f"[{device}] {p['id']}: short of memory, trying again in pieces", flush=True)
                gc.collect()
                torch.cuda.empty_cache()
                pipe.vae.enable_tiling()
                try:
                    img, seconds = draw_one(pipe, p, device, dtype)
                finally:
                    pipe.vae.disable_tiling()
        except (RuntimeError, FileNotFoundError) as err:
            print(f"[{device}] FAILED {p['id']}: {err}", flush=True)
            continue
        ok = not is_blank(img)
        save_png(img, OUT / "raw" / f"{p['id']}.png")
        write_json(OUT / "raw" / f"{p['id']}.json", {
            "id": p["id"], "recipeId": recipe_id(p), "ok": ok, "seconds": round(seconds, 2),
            "device": device, "torch": torch.__version__, **recipe(p), "precision": name})
        print(f"[{device}] {p['id']}: {seconds:.1f}s{'' if ok else '  BLANK, will be made again next run'}", flush=True)


def cmd_draw():
    import torch.multiprocessing as mp
    if not pending():
        return print("Every picture is already made")
    started, cards = time.time(), devices()
    ctx = mp.get_context("spawn")
    workers = [ctx.Process(target=draw_worker, args=(i, len(cards), d)) for i, d in enumerate(cards)]
    for w in workers:
        w.start()
    for w in workers:
        w.join()
    write_json(OUT / "tests" / "draw.json", {"cards": len(cards), "wallSeconds": round(time.time() - started, 1)})
    if any(w.exitcode for w in workers):
        sys.exit("STOP: one of the graphics cards had a problem. The message is above.")


def cmd_cutout():
    from PIL import Image
    from rembg import new_session, remove
    todo = []
    for p in manifest["pictures"]:
        note = OUT / "cutout" / f"{p['id']}.json"
        if p["cutout"] and record_of(OUT, p):
            if not note.exists() or json.loads(note.read_text())["recipeId"] != recipe_id(p):
                todo.append(p)
    if not todo:
        return print("No backgrounds to remove")
    # Always name the model: rembg's default one may not be used freely.
    session = new_session(CUTOUT_MODEL)
    for p in todo:
        if time.time() > STOP_AT:
            print("Time is nearly up, stopping cleanly")
            break
        started = time.time()
        cut = remove(Image.open(OUT / "raw" / f"{p['id']}.png").convert("RGB"), session=session)
        solid = cut.getchannel("A").point(lambda a: 255 if a > 127 else 0)
        share = solid.histogram()[255] / (cut.width * cut.height)
        box = solid.getbbox()
        touches = bool(box) and (box[0] == 0 or box[1] == 0 or box[2] == cut.width or box[3] == cut.height)
        save_png(cut, OUT / "cutout" / f"{p['id']}.png")
        write_json(OUT / "cutout" / f"{p['id']}.json", {
            "recipeId": recipe_id(p), "model": CUTOUT_MODEL, "seconds": round(time.time() - started, 2),
            "share": round(share, 3), "touchesEdge": touches, "suspicious": touches or not 0.02 < share < 0.9})
        print(f"{p['id']}: {time.time() - started:.1f}s", flush=True)


def contact_sheets():
    from PIL import Image, ImageDraw
    made = [p for p in manifest["pictures"] if record_of(OUT, p)]
    size, label, per_sheet = 300, 24, 8
    for old in OUT.glob("contact-sheet-*.jpg"):
        old.unlink()
    if not any(p["cutout"] for p in made):
        return choice_sheets(made)
    for start in range(0, len(made), per_sheet):
        group = made[start:start + per_sheet]
        # Each row: the picture as drawn, then its cut-out on a light and on a dark background.
        sheet = Image.new("RGB", (size * 3, (size + label) * len(group)), "white")
        pen = ImageDraw.Draw(sheet)
        for row, p in enumerate(group):
            top = row * (size + label)
            pen.text((6, top + 6), p["id"], fill="black")
            raw = Image.open(OUT / "raw" / f"{p['id']}.png").convert("RGB")
            raw.thumbnail((size, size))
            sheet.paste(raw, (0, top + label))
            cut_path = OUT / "cutout" / f"{p['id']}.png"
            if p["cutout"] and cut_path.exists():
                cut = Image.open(cut_path).convert("RGBA")
                cut.thumbnail((size, size))
                for col, colour in ((1, "#FFF6E5"), (2, "#3B2A25")):
                    tile = Image.new("RGB", cut.size, colour)
                    tile.paste(cut, (0, 0), cut)
                    sheet.paste(tile, (size * col, top + label))
        sheet.save(OUT / f"contact-sheet-{start // per_sheet + 1:02d}.jpg", quality=90)


def choice_sheets(made):
    """One sheet per picture, showing every try side by side for choosing."""
    from PIL import Image, ImageDraw
    size, label, across = 480, 24, 4
    families = {}
    for p in made:
        families.setdefault(p["id"].rsplit("-t", 1)[0], []).append(p)
    if BULK:
        return row_sheets(families)
    for name, group in families.items():
        rows = (len(group) + across - 1) // across
        sheet = Image.new("RGB", (size * across, (size + label) * rows), "white")
        pen = ImageDraw.Draw(sheet)
        for n, p in enumerate(group):
            left, top = n % across * size, n // across * (size + label)
            pen.text((left + 6, top + 6), p["id"], fill="black")
            img = Image.open(OUT / "raw" / f"{p['id']}.png").convert("RGB")
            img.thumbnail((size, size))
            sheet.paste(img, (left, top + label))
        sheet.save(OUT / f"contact-sheet-{name}.jpg", quality=90)


def row_sheets(families):
    """Many pictures per sheet, one row each, with every try beside each other."""
    from PIL import Image, ImageDraw
    size, label, rows = 300, 20, 6
    names = list(families)
    for start in range(0, len(names), rows):
        group = names[start:start + rows]
        sheet = Image.new("RGB", (size * max(len(families[n]) for n in group), (size + label) * len(group)), "white")
        pen = ImageDraw.Draw(sheet)
        for row, name in enumerate(group):
            top = row * (size + label)
            pen.text((4, top + 4), name, fill="black")
            for col, p in enumerate(families[name]):
                pen.text((size * (col + 1) - 26, top + 4), p["id"][-3:], fill="black")
                img = Image.open(OUT / "raw" / f"{p['id']}.png").convert("RGB")
                img.thumbnail((size, size))
                sheet.paste(img, (size * col, top + label))
        sheet.save(OUT / f"contact-sheet-{start // rows + 1:03d}.jpg", quality=88)


def zip_up(target, files):
    part = target.with_suffix(".part")
    with zipfile.ZipFile(part, "w", zipfile.ZIP_STORED) as z:
        for f in files:
            z.write(f, f.relative_to(OUT))
        z.write(MANIFEST, "manifest.json")
    part.replace(target)


def cmd_pack():
    def load(path):
        return json.loads(path.read_text()) if path.exists() else {}
    records = [r for r in (record_of(OUT, p) for p in manifest["pictures"]) if r]
    cuts = [json.loads(f.read_text()) for f in sorted((OUT / "cutout").glob("*.json"))]
    draw, times = load(OUT / "tests" / "draw.json"), [r["seconds"] for r in records]
    report = {
        "batch": manifest["batch"], "listed": len(manifest["pictures"]), "made": len(records),
        "missing": [p["id"] for p in manifest["pictures"] if not record_of(OUT, p)],
        "typicalSecondsPerPicture": round(statistics.median(times), 1) if times else None,
        "typicalSecondsPerCutout": round(statistics.median(c["seconds"] for c in cuts), 1) if cuts else None,
        "suspiciousCutouts": [f.stem for f in sorted((OUT / "cutout").glob("*.json"))
                              if json.loads(f.read_text())["suspicious"]],
        "graphicsCards": draw.get("cards"), "drawSecondsIncludingLoading": draw.get("wallSeconds"),
        "precision": load(OUT / "tests" / "precision.json"),
    }
    write_json(OUT / "report.json", report)
    contact_sheets()
    name = f"playroom-art-{manifest['batch']}"
    files = [f for f in sorted(OUT.rglob("*")) if f.is_file() and f.suffix != ".part"]
    if BULK:
        # Kaggle keeps at most 500 loose files, so the originals travel as one ZIP that stays there.
        zip_up(PACK_TO / f"{name}-originals.zip", [f for f in files if f.parent != OUT])
        files = [f for f in files if f.parent == OUT or f.parent.name == "tests"]
    target = PACK_TO / f"{name}.zip"
    zip_up(target, files)
    print(json.dumps(report, indent=2))
    print(f"\nFINISHED. Download this file: {target.name} ({target.stat().st_size / 2**20:.0f} MB)")


def mend(img, alpha):
    """Repairs a cut-out: drops faint haze and specks, and fills patches the remover wrongly made see-through.

    A patch inside the outline is filled only if its colour differs from the plain background, so real gaps
    (between legs, inside a handle) stay open.
    """
    import numpy as np
    from PIL import Image
    from scipy import ndimage
    rgb, a = np.asarray(img).astype("float32"), np.asarray(alpha).astype("float32")
    edge = np.concatenate([rgb[:, :12].reshape(-1, 3), rgb[:, -12:].reshape(-1, 3)])
    unlike = np.abs(rgb - np.median(edge, axis=0)).max(axis=2) > 20
    inside = ndimage.binary_fill_holes(ndimage.binary_closing(a > 110, iterations=4))
    a = np.where(a < 24, 0, np.minimum(255, (a - 24) * 255 / 215))
    a = np.where(inside & unlike, 255, a)
    parts, count = ndimage.label(a > 40)
    if count > 1:
        sizes = ndimage.sum(a > 40, parts, range(1, count + 1))
        specks = [i + 1 for i, s in enumerate(sizes) if s < 0.002 * sizes.max()]
        a[np.isin(parts, specks)] = 0
    return Image.fromarray(a.round().astype("uint8"), "L")


def cmd_finish():
    """Turns the chosen tries into finished app pictures: cut out, trimmed, sized for the iPad, saved as WebP.

    Works from the originals ZIP of an earlier run, attached to the notebook. manifest["picks"] lists them:
    {"id", "try", "scene", "size"}. A scene keeps its background and loses its rough painted edge.
    """
    import io
    from PIL import Image, ImageDraw
    done = OUT / "finished"
    done.mkdir(parents=True, exist_ok=True)
    packs = [zipfile.ZipFile(f) for f in glob.glob(str(INPUT / "**" / "*-originals.zip"), recursive=True)]
    where = {n: z.read for z in packs for n in z.namelist()}
    for f in INPUT.glob("**/raw/*.png"):  # a Kaggle dataset unpacks its ZIPs
        where.setdefault(f"raw/{f.name}", lambda _, f=f: f.read_bytes())
    session, notes = None, []
    for p in manifest["picks"]:
        target, name = done / f"{p['id']}.webp", f"raw/{p['id']}-t{p['try']:02d}.png"
        if target.exists():
            continue
        if time.time() > STOP_AT:
            print("Time is nearly up, stopping cleanly")
            break
        if name not in where:
            notes.append({"id": p["id"], "problem": f"{name} is not in the attached originals"})
            continue
        img = Image.open(io.BytesIO(where[name](name))).convert("RGB")
        note = {"id": p["id"], "try": p["try"]}
        if p.get("scene"):
            dx, dy = round(img.width * 0.055), round(img.height * 0.055)
            out = img.crop((dx, dy, img.width - dx, img.height - dy))
        else:
            if session is None:
                from rembg import new_session
                session = new_session(CUTOUT_MODEL)
            from rembg import remove
            cut = remove(img, session=session)
            alpha = mend(img, cut.getchannel("A"))
            cut.putalpha(alpha)
            box = alpha.point(lambda a: 255 if a > 40 else 0).getbbox()
            if not box:
                notes.append({**note, "problem": "nothing left after cutting out"})
                continue
            note["touchesEdge"] = box[0] == 0 or box[1] == 0 or box[2] == cut.width or box[3] == cut.height
            note["share"] = round(alpha.histogram()[255] / (cut.width * cut.height), 3)
            out = cut.crop((max(0, box[0] - 4), max(0, box[1] - 4), min(cut.width, box[2] + 4), min(cut.height, box[3] + 4)))
        out.thumbnail((p["size"], p["size"]), Image.LANCZOS)
        part = target.with_suffix(".part")
        out.save(part, "WEBP", quality=84, method=6)
        part.replace(target)
        notes.append({**note, "width": out.width, "height": out.height, "kB": round(target.stat().st_size / 1024)})
        print(f"{p['id']}: {out.width}x{out.height}, {notes[-1]['kB']} kB", flush=True)
    write_json(OUT / "finish-report.json", notes)
    # Checking sheets: every cut-out on a light and on a dark background.
    files, size, across, rows = sorted(done.glob("*.webp")), 230, 4, 6
    for start in range(0, len(files), across * rows):
        sheet = Image.new("RGB", (size * 2 * across, (size + 18) * rows), "white")
        pen = ImageDraw.Draw(sheet)
        for n, f in enumerate(files[start:start + across * rows]):
            left, top = n % across * size * 2, n // across * (size + 18)
            pen.text((left + 4, top + 3), f.stem, fill="black")
            pic = Image.open(f).convert("RGBA")
            pic.thumbnail((size - 6, size - 6))
            for col, colour in enumerate(("#FFF6E5", "#3B2A25")):
                tile = Image.new("RGB", (size, size), colour)
                tile.paste(pic, ((size - pic.width) // 2, (size - pic.height) // 2), pic)
                sheet.paste(tile, (left + col * size, top + 18))
        sheet.save(OUT / f"finish-sheet-{start // (across * rows) + 1:02d}.jpg", quality=88)
    target = PACK_TO / f"playroom-finished-{manifest['batch']}.zip"
    zip_up(target, sorted(done.glob("*.webp")) + sorted(OUT.glob("finish-*")))
    wrong = [n for n in notes if n.get("problem")]
    print(f"\nFINISHED: {len(files)} pictures, {len(wrong)} problems {wrong[:10]}. Download {target.name}")


if __name__ == "__main__":
    {"check": cmd_check, "encode": cmd_encode, "precision": cmd_precision, "draw": cmd_draw,
     "cutout": cmd_cutout, "pack": cmd_pack, "finish": cmd_finish}[sys.argv[1]]()
