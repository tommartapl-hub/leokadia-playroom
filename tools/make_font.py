"""Adds the Polish letters that Fredoka doesn't have (ą ć ę ń ś ź ż and their capitals), built from Fredoka's own shapes.

The acute comes from its own ó, the dot from its own full stop, and only the ogonek (the little tail) is drawn here, as thick as the letter.
Fredoka is under the SIL Open Font License, which allows this; the result has its own name, as the licence asks, and stays under the same licence.
No font library is needed. Run: python tools/make_font.py      Writes src/fonts/playroom-polish-<weight>.woff
"""
import math
import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "node_modules/@fontsource/fredoka/files"
NAME = "Playroom Polish"


def read_woff(path):
    d = path.read_bytes()
    n = struct.unpack(">H", d[12:14])[0]
    out = {}
    for i in range(n):
        tag, off, comp, orig, _ = struct.unpack(">4sIIII", d[44 + i * 20:64 + i * 20])
        raw = d[off:off + comp]
        out[tag.decode()] = raw if comp == orig else zlib.decompress(raw)
    return d[4:8], out


class Font:
    def __init__(self, path):
        self.flavor, self.t = read_woff(path)
        t = self.t
        self.upm = struct.unpack(">H", t["head"][18:20])[0]
        long = struct.unpack(">h", t["head"][50:52])[0]
        self.n = struct.unpack(">H", t["maxp"][4:6])[0]
        self.loca = list(struct.unpack(f">{self.n + 1}{'I' if long else 'H'}", t["loca"][:(self.n + 1) * (4 if long else 2)]))
        if not long:
            self.loca = [v * 2 for v in self.loca]
        self.nh = struct.unpack(">H", t["hhea"][34:36])[0]
        self.cmap = self.read_cmap()

    def read_cmap(self):
        c = self.t["cmap"]
        out = {}
        for i in range(struct.unpack(">H", c[2:4])[0]):
            off = struct.unpack(">HHI", c[4 + i * 8:12 + i * 8])[2]
            if struct.unpack(">H", c[off:off + 2])[0] != 4:
                continue
            seg = struct.unpack(">H", c[off + 6:off + 8])[0] // 2
            g = lambda k: struct.unpack(f">{seg}H", c[off + 14 + k:off + 14 + k + seg * 2])
            end, start, delta, ro = g(0), g(seg * 2 + 2), g(seg * 4 + 2), g(seg * 6 + 2)
            for s in range(seg):
                for ch in range(start[s], min(end[s], 0xFFFE) + 1):
                    if ro[s]:
                        p = off + 16 + seg * 6 + s * 2 + ro[s] + (ch - start[s]) * 2
                        gid = struct.unpack(">H", c[p:p + 2])[0]
                        gid = (gid + delta[s]) & 0xFFFF if gid else 0
                    else:
                        gid = (ch + delta[s]) & 0xFFFF
                    if gid:
                        out[ch] = gid
        return out

    def adv(self, g):
        g = min(g, self.nh - 1)
        return struct.unpack(">H", self.t["hmtx"][g * 4:g * 4 + 2])[0]

    def contours(self, g):
        """The outlines of a glyph as lists of (x, y, on-curve), with parts put together."""
        d = self.t["glyf"][self.loca[g]:self.loca[g + 1]]
        if not d:
            return []
        nc = struct.unpack(">h", d[:2])[0]
        p = 10
        if nc < 0:
            out = []
            while True:
                fl, gi = struct.unpack(">HH", d[p:p + 4])
                p += 4
                dx, dy = struct.unpack(">hh" if fl & 1 else ">bb", d[p:p + (4 if fl & 1 else 2)])
                p += 4 if fl & 1 else 2
                a, b, c, e = 1.0, 0.0, 0.0, 1.0
                f2 = lambda q: struct.unpack(">h", d[q:q + 2])[0] / 16384
                if fl & 8:
                    a = e = f2(p); p += 2
                elif fl & 0x40:
                    a, e = f2(p), f2(p + 2); p += 4
                elif fl & 0x80:
                    a, b, c, e = f2(p), f2(p + 2), f2(p + 4), f2(p + 6); p += 8
                out += [[(x * a + y * c + dx, x * b + y * e + dy, o) for x, y, o in k] for k in self.contours(gi)]
                if not fl & 0x20:
                    return out
        ends = struct.unpack(f">{nc}H", d[p:p + nc * 2]); p += nc * 2
        p += 2 + struct.unpack(">H", d[p:p + 2])[0]
        n, flags = ends[-1] + 1, []
        while len(flags) < n:
            f = d[p]; p += 1; flags.append(f)
            if f & 8:
                flags += [f] * d[p]; p += 1
        def axis(short, same):
            nonlocal p
            v, out = 0, []
            for f in flags:
                if f & short:
                    v += d[p] if f & same else -d[p]; p += 1
                elif not f & same:
                    v += struct.unpack(">h", d[p:p + 2])[0]; p += 2
                out.append(v)
            return out
        xs = axis(2, 16); ys = axis(4, 32)
        pts, s, out = [(x, y, bool(f & 1)) for x, y, f in zip(xs, ys, flags)], 0, []
        for e in ends:
            out.append(pts[s:e + 1]); s = e + 1
        return out


def box(cs):
    xs = [p[0] for c in cs for p in c]; ys = [p[1] for c in cs for p in c]
    return min(xs), min(ys), max(xs), max(ys)


def move(cs, dx, dy):
    return [[(x + dx, y + dy, o) for x, y, o in c] for c in cs]


def tail(x, w, u):
    """The ogonek: starts inside the foot of the letter, curls left and down, and ends with a round tip pointing right."""
    P = [(x, u * 0.03), (x - u * 0.115, -u * 0.085), (x - u * 0.075, -u * 0.225), (x + u * 0.055, -u * 0.178)]
    left, right = [], []
    N = 14
    for i in range(N + 1):
        t = i / N
        b = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3]
        d = [-3 * (1 - t) ** 2, 3 * (1 - t) ** 2 - 6 * t * (1 - t), 6 * t * (1 - t) - 3 * t * t, 3 * t * t]
        X, Y = sum(k * q[0] for k, q in zip(b, P)), sum(k * q[1] for k, q in zip(b, P))
        dx, dy = sum(k * q[0] for k, q in zip(d, P)), sum(k * q[1] for k, q in zip(d, P))
        m = math.hypot(dx, dy)
        nx, ny = -dy / m * w / 2, dx / m * w / 2
        left.append((X + nx, Y + ny)); right.append((X - nx, Y - ny))
    a0 = math.atan2(left[-1][1] - Y, left[-1][0] - X)
    cap = [(X + math.cos(a0 - math.pi * k / 8) * w / 2, Y + math.sin(a0 - math.pi * k / 8) * w / 2) for k in range(1, 8)]
    pts = left + cap + right[::-1]
    area = sum(p[0] * q[1] - q[0] * p[1] for p, q in zip(pts, pts[1:] + pts[:1]))
    return [[(px, py, True) for px, py in (pts if area < 0 else pts[::-1])]]      # outlines run clockwise


def encode(cs):
    cs = [[(round(x), round(y), o) for x, y, o in c] for c in cs]
    pts, out, ends, k = [p for c in cs for p in c], b"", [], -1
    for c in cs:
        k += len(c); ends.append(k)
    x0, y0, x1, y1 = box(cs)
    out = struct.pack(">hhhhh", len(cs), x0, y0, x1, y1) + struct.pack(f">{len(ends)}H", *ends) + struct.pack(">H", 0)
    out += bytes(1 if o else 0 for _, _, o in pts)
    for ax in (0, 1):
        v = 0
        for p in pts:
            out += struct.pack(">h", p[ax] - v); v = p[ax]
    return out + b"\0" * (-len(out) % 4)


def build(weight, show=False):
    f = Font(SRC / f"fredoka-latin-{weight}-normal.woff")
    g = lambda ch: f.contours(f.cmap[ord(ch)])
    o, oacute = g("o"), g("ó")
    top = lambda cs: box(cs)[3]
    mark = [c for c in oacute if min(p[1] for p in c) > top(o) * 0.98]
    if not mark:
        raise SystemExit("ó is one piece: its accent can't be lifted off")
    dot, u = g("."), f.upm
    xh, caph, omid = top(g("x")), top(g("H")), (box(o)[0] + box(o)[2]) / 2
    Omark = [c for c in g("Ó") if min(p[1] for p in c) > top(g("O")) * 0.98] or mark
    Omid = (box(g("O"))[0] + box(g("O"))[2]) / 2
    stem = box(g("I"))[2] - box(g("I"))[0]
    if show:
        print(weight, "upm", u, "x", xh, "caps", caph, "acute", box(mark), "dot", box(dot), "stem", stem)
    made = {}
    for ch, base in zip("ćńśźĆŃŚŹ", "cnszCNSZ"):
        b = g(base); bx = box(b); mid = (bx[0] + bx[2]) / 2; big = base.isupper()
        made[ch] = b + move(Omark if big else mark, mid - (Omid if big else omid), top(b) - top(g("O") if big else o))
    for ch, base in zip("żŻ", "zZ"):
        b = g(base); bx, dx = box(b), box(dot)
        gap = box(mark)[1] - top(o) if base == "z" else box(Omark)[1] - top(g("O"))
        made[ch] = b + move(dot, (bx[0] + bx[2]) / 2 - (dx[0] + dx[2]) / 2, top(b) + max(gap, u * 0.05) - dx[1])
    for ch, base, at in (("ą", "a", 0), ("Ą", "A", 0), ("ę", "e", 0.60), ("Ę", "E", 0.74)):
        b = g(base); bx = box(b)
        foot = [p[0] for c in b for p in c if p[1] < u * 0.06]
        x = max(foot) - stem * 0.42 if not at else bx[0] + (bx[2] - bx[0]) * at
        made[ch] = b + tail(x, stem * 0.62, u)
    # Append the new letters to the font's own tables, and list only them in its character map.
    t, glyf, loca = dict(f.t), f.t["glyf"], list(f.loca)
    glyf += b"\0" * (-len(glyf) % 4)
    loca[-1] = len(glyf) if loca[-1] != len(f.t["glyf"]) else loca[-1]
    hm = [struct.unpack(">Hh", t["hmtx"][i * 4:i * 4 + 4]) for i in range(f.nh)]
    lsb = struct.unpack(f">{f.n - f.nh}h", t["hmtx"][f.nh * 4:f.nh * 4 + (f.n - f.nh) * 2]) if f.n > f.nh else ()
    hm += [(hm[-1][0], v) for v in lsb]
    base_of = dict(zip("ćńśźĆŃŚŹżŻąĄęĘ", "cnszCNSZzZaAeE"))
    chars, ids = sorted(made), {}
    for ch in chars:
        ids[ch] = len(loca) - 1
        data = encode(made[ch])
        if loca[-1] != len(glyf):
            glyf = glyf[:loca[-1]] + b"\0" * (len(glyf) - loca[-1]); loca[-1] = len(glyf)
        glyf += data; loca.append(len(glyf))
        hm.append((f.adv(f.cmap[ord(base_of[ch])]), round(box(made[ch])[0])))
    n = len(loca) - 1
    t["glyf"], t["loca"] = glyf, struct.pack(f">{n + 1}I", *loca)
    t["hmtx"] = b"".join(struct.pack(">Hh", a, l) for a, l in hm)
    t["hhea"] = t["hhea"][:34] + struct.pack(">H", n)
    pmax = max(sum(len(c) for c in v) for v in made.values()); cmax = max(len(v) for v in made.values())
    m = bytearray(t["maxp"]); struct.pack_into(">H", m, 4, n)
    for off, v in ((6, pmax), (8, cmax)):
        struct.pack_into(">H", m, off, max(v, struct.unpack_from(">H", m, off)[0]))
    t["maxp"] = bytes(m)
    lows = [box(v) for v in made.values()]
    h = bytearray(t["head"]); struct.pack_into(">h", h, 50, 1)
    for off, v, pick in ((36, min(b[0] for b in lows), min), (38, min(b[1] for b in lows), min), (40, max(b[2] for b in lows), max), (42, max(b[3] for b in lows), max)):
        struct.pack_into(">h", h, off, round(pick(v, struct.unpack_from(">h", h, off)[0])))
    struct.pack_into(">I", h, 8, 0)
    t["head"] = bytes(h)
    seg = [(ord(c), ids[c]) for c in chars] + [(0xFFFF, 0)]
    k = len(seg); e = int(math.log2(k)); sr = 2 * 2 ** e
    sub = struct.pack(">HHHH", k * 2, sr, e, k * 2 - sr) + struct.pack(f">{k}H", *[c for c, _ in seg]) + b"\0\0" + struct.pack(f">{k}H", *[c for c, _ in seg])
    sub += struct.pack(f">{k}H", *[(i - c) & 0xFFFF if c != 0xFFFF else 1 for c, i in seg]) + struct.pack(f">{k}H", *[0] * k)
    t["cmap"] = struct.pack(">HHHHI", 0, 1, 3, 1, 12) + struct.pack(">HHH", 4, len(sub) + 6, 0) + sub
    names = [(1, NAME), (2, "Regular"), (4, f"{NAME} {weight}"), (6, f"PlayroomPolish-{weight}"), (0, "Based on Fredoka, Copyright 2016 The Fredoka Project Authors"), (13, "SIL Open Font License 1.1")]
    recs, store = b"", b""
    for i, s in sorted(names):
        s = s.encode("utf-16-be"); recs += struct.pack(">HHHHHH", 3, 1, 0x409, i, len(s), len(store)); store += s
    t["name"] = struct.pack(">HHH", 0, len(names), 6 + len(recs)) + recs + store
    t["post"] = struct.pack(">I", 0x00030000) + t["post"][4:32]
    for tag in ("GSUB", "GPOS", "GDEF", "DSIG", "kern", "hdmx", "LTSH", "VDMX", "STAT", "fvar", "gvar", "HVAR", "avar", "cvt ", "fpgm", "prep", "gasp"):
        t.pop(tag, None)
    return write_woff(f.flavor, t), made


def write_woff(flavor, t):
    tags, n = sorted(t), len(t)
    pad = lambda b: b + b"\0" * (-len(b) % 4)
    csum = lambda b: sum(struct.unpack(f">{len(pad(b)) // 4}I", pad(b))) & 0xFFFFFFFF
    e = int(math.log2(n)); sr = 16 * 2 ** e
    sfnt = flavor + struct.pack(">HHHH", n, sr, e, n * 16 - sr)
    off, whole = 12 + 16 * n, b""
    for tag in tags:
        sfnt += struct.pack(">4sIII", tag.encode(), csum(t[tag]), off, len(t[tag])); off += len(pad(t[tag])); whole += pad(t[tag])
    h = bytearray(t["head"]); struct.pack_into(">I", h, 8, (0xB1B0AFBA - csum(sfnt + whole)) & 0xFFFFFFFF); t["head"] = bytes(h)
    out, body, off = b"", b"", 44 + 20 * n
    for tag in tags:
        z = zlib.compress(t[tag], 9); z = z if len(z) < len(t[tag]) else t[tag]
        chk = csum(t[tag]) if tag != "head" else csum(bytes(t[tag][:8]) + b"\0\0\0\0" + t[tag][12:])
        out += struct.pack(">4sIIII", tag.encode(), off + len(body), len(z), len(t[tag]), chk); body += pad(z)
    total = 12 + 16 * n + sum(len(pad(t[x])) for x in tags)
    return b"wOFF" + flavor + struct.pack(">IHHIHHIIIII", 44 + len(out) + len(body), n, 0, total, 1, 0, 0, 0, 0, 0, 0) + out + body


if __name__ == "__main__":
    folder = ROOT / "src/fonts"; folder.mkdir(exist_ok=True)
    for w in (500, 600, 700):
        data, made = build(w, True)
        (folder / f"playroom-polish-{w}.woff").write_bytes(data)
        print(f"playroom-polish-{w}.woff {len(data)} bytes, {''.join(sorted(made))}")
    (folder / "LICENSE.txt").write_text((ROOT / "node_modules/@fontsource/fredoka/LICENSE").read_text(encoding="utf8"), encoding="utf8")
