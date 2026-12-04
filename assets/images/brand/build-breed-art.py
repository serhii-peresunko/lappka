"""Draws a colour head portrait for every breed and writes them to src/data/breed-art.ts.

Usage:
  python3 assets/images/brand/build-breed-art.py             writes the TypeScript file
  python3 assets/images/brand/build-breed-art.py SHEET_DIR   also renders contact sheets there (macOS)

Each breed is a set of traits (head, ears, muzzle, coat, markings, eyes). Names match src/data/breeds.ts.
"""
import math
import os
import random
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))

# ---------------------------------------------------------------- colours
WHITE, SNOW, IVORY = "#FFFFFF", "#FBF8F2", "#F6EBD8"
CREAM, WHEAT, SAND = "#F1DDB6", "#E6C48F", "#D9B27C"
GOLD, APRICOT, ORANGE = "#E3A857", "#EDB57A", "#DE8B45"
RED, RUST, TAN = "#C86F36", "#A9552A", "#C58A52"
FAWN, BROWN, CHOC = "#CF9F6B", "#8A5A3B", "#5B3A29"
BLACK, SOOT, STEEL = "#2E2A29", "#46403E", "#6E7480"
GREY, SILVER, BLUE = "#8E9096", "#C4C6CB", "#8A93A6"
PINK, NOSE_PINK, TONGUE = "#F2B8B5", "#D98E8E", "#EE8A8E"
DARK = "#1F1A18"
INK = "#4A2D05"


def mix(a, b, t):
    pa, pb = [int(a[i:i + 2], 16) for i in (1, 3, 5)], [int(b[i:i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{round(x + (y - x) * t):02X}" for x, y in zip(pa, pb))


def edge(c):
    """The outline of a patch of fur: its own colour, pulled towards a dark brown."""
    return mix(c, "#2A1708", 0.42)


# ---------------------------------------------------------------- shapes
def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def path(d, fill, stroke=None, sw=2.2, extra=""):
    s = f' stroke="{stroke}" stroke-width="{f(sw)}" stroke-linejoin="round" stroke-linecap="round"' if stroke else ""
    return f'<path d="{d}" fill="{fill}"{s}{extra}/>'


def line(d, stroke, sw=2.2, extra=""):
    return path(d, "none", stroke, sw, extra)


def ellipse(cx, cy, rx, ry, fill, rot=0, extra=""):
    t = f' transform="rotate({f(rot)} {f(cx)} {f(cy)})"' if rot else ""
    return f'<ellipse cx="{f(cx)}" cy="{f(cy)}" rx="{f(rx)}" ry="{f(ry)}" fill="{fill}"{t}{extra}/>'


def mirrored(inner):
    return f'<g transform="matrix(-1 0 0 1 200 0)">{inner}</g>'


def both(inner):
    return inner + mirrored(inner)


def head_path(w, top, chin, mid=None, jaw=0.34, crown=0.31):
    """A head, symmetrical about x=100. jaw widens the lower face; crown flattens the top."""
    mid = mid if mid is not None else top + (chin - top) * 0.48
    r = w / 2

    def side(s):
        return (f"C{f(100 + s * w * crown)} {f(top)} {f(100 + s * r)} {f(top + (mid - top) * 0.38)} {f(100 + s * r)} {f(mid)} "
                f"C{f(100 + s * r)} {f(mid + (chin - mid) * 0.58)} {f(100 + s * w * jaw)} {f(chin)} 100 {f(chin)}")

    left = (f"C{f(100 - w * jaw)} {f(chin)} {f(100 - r)} {f(mid + (chin - mid) * 0.58)} {f(100 - r)} {f(mid)} "
            f"C{f(100 - r)} {f(top + (mid - top) * 0.38)} {f(100 - w * crown)} {f(top)} 100 {f(top)}Z")
    return f"M100 {f(top)}" + side(1) + left


def fluff(cx, cy, rx, ry, n, depth, kind="cloud", seed=1):
    """A closed furry outline: 'cloud' has round curls, 'tuft' has soft pointed locks."""
    rnd = random.Random(seed)
    pts = []
    for i in range(n):
        a = 2 * math.pi * i / n - math.pi / 2
        pts.append((cx + rx * math.cos(a), cy + ry * math.sin(a), a))
    d = f"M{f(pts[0][0])} {f(pts[0][1])}"
    for i in range(n):
        x1, y1, a1 = pts[i]
        x2, y2, a2 = pts[(i + 1) % n]
        am = a1 + math.pi / n
        j = 1 + rnd.uniform(-0.18, 0.18)
        if kind == "cloud":
            mx, my = cx + (rx + depth * j * 1.7) * math.cos(am), cy + (ry + depth * j * 1.7) * math.sin(am)
            d += f"Q{f(mx)} {f(my)} {f(x2)} {f(y2)}"
        else:  # a lock of fur: a shallow point that hangs downwards, one side full and the other hollow
            def at(angle, extra):
                return cx + (rx + extra) * math.cos(angle), cy + (ry + extra) * math.sin(angle)
            step = (a2 - a1) % (2 * math.pi)
            right = math.cos(am) >= 0
            t = 0.82 if right else 0.18
            tx, ty = at(a1 + step * t, depth * j * 0.95)
            full, hollow = depth * j * 0.78, depth * j * 0.05
            c1x, c1y = at(a1 + step * t * 0.5, full if right else hollow)
            c2x, c2y = at(a1 + step * (t + (1 - t) * 0.5), hollow if right else full)
            d += f"Q{f(c1x)} {f(c1y)} {f(tx)} {f(ty)}Q{f(c2x)} {f(c2y)} {f(x2)} {f(y2)}"
    return d + "Z"


# ---------------------------------------------------------------- dog ears (drawn for the left side, then mirrored)
def ear_erect(c, inner, w=34, h=48, x=66, y=72, lean=-14, tip=7):
    bx1, bx2 = x - w / 2, x + w / 2
    tx, ty = x + lean, y - h
    d = (f"M{f(bx1)} {f(y + 10)}C{f(bx1 - 4)} {f(y - h * 0.45)} {f(tx - tip)} {f(ty + tip)} {f(tx)} {f(ty)}"
         f"C{f(tx + tip * 1.6)} {f(ty - 1)} {f(bx2 + 3)} {f(y - h * 0.5)} {f(bx2 + 8)} {f(y - 4)}Z")
    di = (f"M{f(bx1 + 8)} {f(y + 2)}C{f(bx1 + 5)} {f(y - h * 0.35)} {f(tx + 2)} {f(ty + 12)} {f(tx + 4)} {f(ty + 10)}"
          f"C{f(tx + 12)} {f(ty + 14)} {f(bx2 - 3)} {f(y - h * 0.42)} {f(bx2 - 1)} {f(y - 6)}Z")
    return path(d, c, edge(c)) + path(di, inner)


def ear_round(c, inner, x=60, y=66, r=18):
    return ellipse(x, y, r, r * 1.05, c, extra=f' stroke="{edge(c)}" stroke-width="2.2"') + ellipse(x + 2, y + 3, r * 0.55, r * 0.6, inner)


def ear_drop(c, x=62, y=66, length=56, w=30, flare=14):
    d = (f"M{f(x + 12)} {f(y - 6)}C{f(x - 10)} {f(y - 12)} {f(x - flare - 8)} {f(y + 14)} {f(x - flare - w * 0.2)} {f(y + length * 0.72)}"
         f"C{f(x - flare - 2)} {f(y + length + 8)} {f(x - flare + w * 0.85)} {f(y + length)} {f(x + 2)} {f(y + length * 0.6)}"
         f"C{f(x + 10)} {f(y + length * 0.34)} {f(x + 16)} {f(y + 12)} {f(x + 12)} {f(y - 6)}Z")
    return path(d, c, edge(c))


def ear_long(c, x=62, y=70, length=92, w=40, wavy=False):
    if not wavy:
        d = (f"M{f(x + 10)} {f(y - 10)}C{f(x - 22)} {f(y - 12)} {f(x - w * 0.72)} {f(y + length * 0.42)} {f(x - w * 0.62)} {f(y + length * 0.74)}"
             f"C{f(x - w * 0.52)} {f(y + length + 8)} {f(x + w * 0.34)} {f(y + length + 6)} {f(x + w * 0.34)} {f(y + length * 0.66)}"
             f"C{f(x + w * 0.34)} {f(y + length * 0.42)} {f(x + 18)} {f(y + 14)} {f(x + 10)} {f(y - 10)}Z")
        return path(d, c, edge(c))
    base = fluff(x - 10, y + length * 0.46, w * 0.52, length * 0.54, 11, 5.5, "cloud", 3)
    locks = "".join(line(f"M{f(x - 22 + i * 11)} {f(y + 24 + i * 7)}q-8 14 1 26q7 11 -1 22", edge(c), 1.4, ' opacity="0.55"') for i in range(3))
    return path(base, c, edge(c)) + locks


def ear_semi(c, x=64, y=70):
    d = f"M{f(x - 14)} {f(y + 12)}C{f(x - 18)} {f(y - 14)} {f(x - 14)} {f(y - 34)} {f(x - 4)} {f(y - 36)}C{f(x + 8)} {f(y - 36)} {f(x + 20)} {f(y - 18)} {f(x + 24)} {f(y - 6)}Z"
    flap = f"M{f(x - 4)} {f(y - 36)}C{f(x - 22)} {f(y - 34)} {f(x - 34)} {f(y - 16)} {f(x - 26)} {f(y - 2)}C{f(x - 16)} {f(y - 10)} {f(x - 6)} {f(y - 18)} {f(x + 8)} {f(y - 26)}C{f(x + 4)} {f(y - 33)} {f(x)} {f(y - 36)} {f(x - 4)} {f(y - 36)}Z"
    return path(d, c, edge(c)) + path(flap, mix(c, "#000000", 0.12), edge(c))


def ear_button(c, x=62, y=66, s=1.0):
    d = (f"M{f(x + 20 * s)} {f(y - 10 * s)}C{f(x - 4 * s)} {f(y - 18 * s)} {f(x - 24 * s)} {f(y - 8 * s)} {f(x - 22 * s)} {f(y + 6 * s)}"
         f"C{f(x - 20 * s)} {f(y + 22 * s)} {f(x - 10 * s)} {f(y + 36 * s)} {f(x - 3 * s)} {f(y + 38 * s)}C{f(x + 4 * s)} {f(y + 26 * s)} {f(x + 16 * s)} {f(y + 8 * s)} {f(x + 20 * s)} {f(y - 10 * s)}Z")
    return path(d, c, edge(c))


def ear_rose(c, inner, x=60, y=66, s=1.0):
    d = (f"M{f(x + 20 * s)} {f(y - 6 * s)}C{f(x + 2 * s)} {f(y - 22 * s)} {f(x - 20 * s)} {f(y - 20 * s)} {f(x - 28 * s)} {f(y - 6 * s)}"
         f"C{f(x - 24 * s)} {f(y + 8 * s)} {f(x - 14 * s)} {f(y + 18 * s)} {f(x - 2 * s)} {f(y + 16 * s)}Z")
    di = f"M{f(x + 10 * s)} {f(y - 6 * s)}C{f(x)} {f(y - 14 * s)} {f(x - 14 * s)} {f(y - 12 * s)} {f(x - 19 * s)} {f(y - 4 * s)}C{f(x - 8 * s)} {f(y - 2 * s)} {f(x)} {f(y + 4 * s)} {f(x + 4 * s)} {f(y + 8 * s)}Z"
    return path(d, c, edge(c)) + path(di, inner)


# ---------------------------------------------------------------- face parts
def dog_eye(x, y, r, iris=DARK):
    out = ellipse(x, y, r, r * 1.08, iris)
    if iris not in (DARK,):
        out = ellipse(x, y, r, r * 1.08, iris, extra=f' stroke="{DARK}" stroke-width="1.4"') + ellipse(x, y, r * 0.52, r * 0.58, DARK)
    return out + ellipse(x + r * 0.32, y - r * 0.36, r * 0.32, r * 0.32, WHITE)


def dog_nose(y, w, color=DARK):
    d = (f"M{f(100 - w)} {f(y - w * 0.18)}C{f(100 - w * 0.9)} {f(y - w * 0.72)} {f(100 + w * 0.9)} {f(y - w * 0.72)} {f(100 + w)} {f(y - w * 0.18)}"
         f"C{f(100 + w)} {f(y + w * 0.34)} {f(100 + w * 0.36)} {f(y + w * 0.7)} 100 {f(y + w * 0.7)}C{f(100 - w * 0.36)} {f(y + w * 0.7)} {f(100 - w)} {f(y + w * 0.34)} {f(100 - w)} {f(y - w * 0.18)}Z")
    return path(d, color) + ellipse(100 - w * 0.34, y - w * 0.28, w * 0.28, w * 0.13, WHITE, extra=' opacity="0.45"')


def dog_mouth(y, w, tongue, color):
    out = ""
    if tongue:
        out += path(f"M{f(100 - w * 0.52)} {f(y + 7)}C{f(100 - w * 0.56)} {f(y + 25)} {f(100 + w * 0.56)} {f(y + 25)} {f(100 + w * 0.52)} {f(y + 7)}Z", TONGUE, mix(TONGUE, "#5A1F1F", 0.45), 1.8)
        out += line(f"M100 {f(y + 10)}v9", mix(TONGUE, "#7A2A2A", 0.4), 1.4)
    out += line(f"M100 {f(y - 2)}v7M{f(100 - w)} {f(y + 3)}C{f(100 - w * 0.72)} {f(y + 12)} {f(100 - w * 0.2)} {f(y + 12)} 100 {f(y + 5)}"
                f"C{f(100 + w * 0.2)} {f(y + 12)} {f(100 + w * 0.72)} {f(y + 12)} {f(100 + w)} {f(y + 3)}", color, 2.2)
    return out


# ---------------------------------------------------------------- dogs
def marking(kind, c, s):
    """Patches painted on the head (clipped to it). s holds the head's measures."""
    top, chin, ey, ex = s["top"], s["chin"], s["ey"], s["ex"]
    if kind == "blaze":
        return path(f"M{f(100 - 5)} {f(top - 4)}C{f(96)} {f(ey - 8)} {f(92)} {f(ey + 6)} {f(76)} {f(chin - 22)}L{f(78)} {f(chin + 6)}H122L124 {f(chin - 22)}C108 {f(ey + 6)} 104 {f(ey - 8)} 105 {f(top - 4)}Z", c)
    if kind == "wideblaze":
        return path(f"M90 {f(top - 4)}C90 {f(ey - 4)} 80 {f(ey + 12)} 62 {f(chin - 26)}L58 {f(chin + 8)}H142L138 {f(chin - 26)}C120 {f(ey + 12)} 110 {f(ey - 4)} 110 {f(top - 4)}Z", c)
    if kind == "mask":  # northern dogs: a pale lower face rising between and above the eyes
        return path(f"M100 {f(ey - 20)}C96 {f(ey - 2)} 90 {f(ey - 14)} {f(100 - ex)} {f(ey - 15)}C{f(100 - ex - 18)} {f(ey - 14)} {f(100 - ex - 20)} {f(ey + 8)} 34 {f(ey + 20)}V{f(chin + 10)}H166V{f(ey + 20)}C{f(100 + ex + 20)} {f(ey + 8)} {f(100 + ex + 18)} {f(ey - 14)} {f(100 + ex)} {f(ey - 15)}C110 {f(ey - 14)} 104 {f(ey - 2)} 100 {f(ey - 20)}Z", c)
    if kind == "urajiro":  # shiba and akita: pale cheeks and brow spots
        return (path(f"M100 {f(ey + 16)}C88 {f(ey + 6)} 72 {f(ey + 8)} 40 {f(ey + 16)}V{f(chin + 10)}H160V{f(ey + 16)}C128 {f(ey + 8)} 112 {f(ey + 6)} 100 {f(ey + 16)}Z", c)
                + both(ellipse(100 - ex + 3, ey - 14, 7.5, 5, c, -18)))
    if kind == "points":  # black-and-tan: brows, cheeks and muzzle sides
        return (both(ellipse(100 - ex + 3, ey - 13, 7, 5, c, -16))
                + both(path(f"M{f(100 - 6)} {f(ey + 22)}C{f(84)} {f(ey + 10)} {f(62)} {f(ey + 18)} {f(60)} {f(chin - 12)}C{f(72)} {f(chin + 4)} 90 {f(chin + 4)} 96 {f(chin - 6)}Z", c)))
    if kind == "eyepatches":  # colour over both eyes and the sides, leaving a pale centre
        return both(path(f"M{f(100 - 9)} {f(top - 6)}C{f(88)} {f(ey - 6)} {f(92)} {f(ey + 12)} {f(100 - ex + 4)} {f(ey + 22)}C{f(100 - ex - 14)} {f(ey + 30)} 30 {f(ey + 22)} 26 {f(ey + 6)}V{f(top - 6)}Z", c))
    if kind == "onepatch":
        return path(f"M{f(100 - ex - 2)} {f(ey - 22)}C{f(100 - ex + 18)} {f(ey - 20)} {f(100 - ex + 18)} {f(ey + 14)} {f(100 - ex)} {f(ey + 18)}C{f(100 - ex - 24)} {f(ey + 20)} {f(100 - ex - 26)} {f(ey - 18)} {f(100 - ex - 2)} {f(ey - 22)}Z", c)
    if kind == "blackmask":  # dark muzzle fading up between the eyes
        return path(f"M100 {f(ey - 4)}C94 {f(ey + 8)} 76 {f(ey + 12)} 70 {f(chin - 20)}C68 {f(chin)} 84 {f(chin + 8)} 100 {f(chin + 8)}C116 {f(chin + 8)} 132 {f(chin)} 130 {f(chin - 20)}C124 {f(ey + 12)} 106 {f(ey + 8)} 100 {f(ey - 4)}Z", c)
    if kind == "forehead":  # a dark cap running down in a V
        return path(f"M30 {f(top - 6)}H170V{f(ey - 4)}C140 {f(ey - 24)} 116 {f(ey - 16)} 100 {f(ey + 6)}C84 {f(ey - 16)} 60 {f(ey - 24)} 30 {f(ey - 4)}Z", c)
    if kind == "eyerings":
        return both(ellipse(100 - ex, ey + 1, 14, 12.5, c, -22))
    if kind == "spots":
        spots = [(76, top + 14, 5.5), (118, top + 10, 4), (133, top + 30, 6), (64, ey + 4, 4.5), (141, ey + 14, 4), (72, chin - 26, 4), (126, chin - 14, 3.4),
                 (100, top + 22, 3.2), (86, chin - 6, 2.6), (116, ey - 20, 3), (58, ey - 16, 3.6), (136, ey - 6, 2.6)]
        return "".join(ellipse(x, y, r, r * 0.86, c, (x * 7) % 90) for x, y, r in spots)
    if kind == "merle":
        blots = [(66, top + 18, 11, 8, 20), (132, top + 14, 9, 7, -30), (142, ey + 2, 8, 11, 12), (58, ey + 8, 7, 9, -12), (84, top + 8, 7, 4, 35), (120, top + 34, 5, 4, 0)]
        return "".join(ellipse(x, y, rx, ry, c, r) for x, y, rx, ry, r in blots)
    if kind == "cheeks":
        return both(ellipse(100 - ex - 10, ey + 28, 17, 14, c, 18))
    raise ValueError(kind)


def dog(o):
    coat = o["coat"]
    top, chin, w = o.get("top", 52), o.get("chin", 162), o.get("w", 104)
    ey, ex, er = o.get("ey", 98), o.get("ex", 22), o.get("er", 6.4)
    ec = o.get("earc", coat)
    inner = o.get("inner", mix(ec, PINK, 0.55))
    s = {"top": top, "chin": chin, "ey": ey, "ex": ex}
    hd = head_path(w, top, chin, o.get("mid"), o.get("jaw", 0.34), o.get("crown", 0.31))
    cid = "h" + o["id"]
    behind, front = "", ""

    # long fur around the head
    if "ruff" in o:
        r = o["ruff"]
        behind += path(fluff(100, r.get("cy", 112), r["rx"], r["ry"], r.get("n", 22), r.get("d", 7), r.get("kind", "tuft"), 5), r["c"], edge(r["c"]))
    # neck and chest
    chest = o.get("chest", coat)
    behind += path(f"M{f(100 - w * 0.33)} {f(chin - 24)}C{f(100 - w * 0.36)} {f(chin + 4)} {f(100 - w * 0.44)} 186 {f(100 - w * 0.54)} 198H{f(100 + w * 0.54)}C{f(100 + w * 0.44)} 186 {f(100 + w * 0.36)} {f(chin + 4)} {f(100 + w * 0.33)} {f(chin - 24)}Z", chest, edge(chest))
    if "bib" in o:
        behind += path(f"M82 {f(chin - 6)}C90 {f(chin + 6)} 110 {f(chin + 6)} 118 {f(chin - 6)}C124 180 116 192 100 198C84 192 76 180 82 {f(chin - 6)}Z", o["bib"])

    kind, p = o["ears"]
    draw = {"erect": lambda: ear_erect(ec, inner, **p), "round": lambda: ear_round(ec, inner, **p), "drop": lambda: ear_drop(ec, **p),
            "long": lambda: ear_long(ec, **p), "semi": lambda: ear_semi(ec, **p), "button": lambda: ear_button(ec, **p), "rose": lambda: ear_rose(ec, inner, **p)}
    ears = both(draw[kind]())
    if "earfringe" in o:  # long silky hair off the ears (papillon)
        ears = both(path(fluff(40, 62, 20, 27, 13, 8, "tuft", 9), o["earfringe"], edge(o["earfringe"]))) + ears
    if kind in ("erect", "round", "semi"):
        behind += ears
    else:
        front += ears

    if "fur" in o:  # a shaggy outline for the head itself
        furc, rx, ry, n, d, k = coat, w / 2 - 2, (chin - top) / 2 - 2, o["fur"][0], o["fur"][1], o["fur"][2]
        hd_out = path(fluff(100, (top + chin) / 2, rx, ry, n, d, k, 11), furc, edge(furc))
        hd = fluff(100, (top + chin) / 2, rx, ry, n, d, k, 11)
    else:
        hd_out = path(hd, coat)

    paint = "".join(marking(k, c, s) for k, c in o.get("marks", []))
    face = hd_out + (f'<clipPath id="{cid}"><path d="{hd}"/></clipPath><g clip-path="url(#{cid})">{paint}</g>' if paint else "") + line(hd, edge(coat), 2.2)

    # muzzle
    mz = o.get("muzzle", {})
    mc, mw, mh, my = mz.get("c", mix(coat, WHITE, 0.35)), mz.get("w", 56), mz.get("h", 42), mz.get("y", chin - 25)
    muzzle = ""
    if mc is not None:
        muzzle = path(head_path(mw, my - mh / 2, my + mh / 2, my + mz.get("drop", 3), mz.get("jaw", 0.38), mz.get("crown", 0.24)), mc)
        if mz.get("edge", False):
            muzzle = path(head_path(mw, my - mh / 2, my + mh / 2, my + mz.get("drop", 3), mz.get("jaw", 0.38), mz.get("crown", 0.24)), mc, mix(mc, DARK, 0.3), 1.6)
    if "jowls" in o:
        jc = mc or coat
        muzzle += both(path(f"M100 {f(my - 2)}C84 {f(my - 6)} {f(100 - mw / 2)} {f(my + 2)} {f(100 - mw / 2 - 1)} {f(my + 17)}C{f(100 - mw / 2 + 2)} {f(my + 30)} 88 {f(my + 28)} 100 {f(my + 13)}Z", jc, mix(jc, DARK, 0.32), 1.8))

    ny = o.get("ny", my - mh * 0.18)
    nw = o.get("nw", 13)
    extras = ""
    if "wrinkles" in o:
        wc = mix(coat, DARK, 0.45)
        extras += line(f"M84 {f(ey - 19)}q16 -8 32 0M90 {f(ey - 27)}q10 -5 20 0", wc, 2) + both(line(f"M{f(100 - nw - 3)} {f(ny - 8)}q-9 1 -13 11", wc, 2))
    if "brows" in o:  # bushy brows (schnauzer, westie)
        bc = o["brows"]
        extras += both(path(f"M{f(100 - ex + 12)} {f(ey - 8)}C{f(100 - ex + 4)} {f(ey - 24)} {f(100 - ex - 16)} {f(ey - 20)} {f(100 - ex - 20)} {f(ey - 4)}C{f(100 - ex - 8)} {f(ey - 12)} {f(100 - ex + 2)} {f(ey - 10)} {f(100 - ex + 12)} {f(ey - 8)}Z", bc, edge(bc), 1.4))

    eyes = both("")  # drawn one by one so a highlight sits on the same side in both
    eyes = dog_eye(100 - ex, ey, er, o.get("iris", DARK)) + dog_eye(100 + ex, ey, er, o.get("iris2", o.get("iris", DARK)))
    if "lids" in o:  # a droopy look (basset, saint bernard)
        eyes += both(line(f"M{f(100 - ex - er - 3)} {f(ey - 2)}q{f(er + 3)} -9 {f(2 * er + 6)} -2", mix(coat, DARK, 0.4), 2.4) + line(f"M{f(100 - ex - er)} {f(ey + er + 3)}q{f(er)} 4 {f(2 * er)} 0", "#C9706A", 1.8))

    beard = ""
    if "beard" in o:
        bc = o["beard"]
        beard = path(f"M100 {f(ny + 4)}C86 {f(ny - 2)} 70 {f(ny + 8)} 66 {f(ny + 26)}C64 {f(ny + 40)} 68 {f(ny + 52)} 74 {f(ny + 56)}C76 {f(ny + 47)} 80 {f(ny + 52)} 84 {f(ny + 60)}C88 {f(ny + 50)} 94 {f(ny + 56)} 100 {f(ny + 62)}C106 {f(ny + 56)} 112 {f(ny + 50)} 116 {f(ny + 60)}C120 {f(ny + 52)} 124 {f(ny + 47)} 126 {f(ny + 56)}C132 {f(ny + 52)} 136 {f(ny + 40)} 134 {f(ny + 26)}C130 {f(ny + 8)} 114 {f(ny - 2)} 100 {f(ny + 4)}Z", bc, edge(bc), 1.8)
    mouth_color = o.get("mouthc", edge(mc or coat) if mc != BLACK else "#0E0B0A")
    if (mc or coat) in (BLACK, SOOT, CHOC):
        mouth_color = "#120D0B"
    mouth = dog_mouth(ny + nw * 0.7 + 3, o.get("mw2", 15), o.get("tongue", True), mouth_color)
    nose = dog_nose(ny, nw, o.get("nosec", DARK))

    over = ""
    if "hair" in o:  # a fringe or top knot over the forehead
        style, hc = o["hair"]
        if style == "puff":
            over += path(fluff(100, top + 6, 30, 21, 13, 6, "cloud", 4), hc, edge(hc))
        elif style == "tuft":
            over += path(f"M72 {f(top + 18)}C76 {f(top - 6)} 92 {f(top - 14)} 100 {f(top + 2)}C104 {f(top - 16)} 126 {f(top - 6)} 128 {f(top + 18)}C116 {f(top + 6)} 110 {f(top + 20)} 106 {f(top + 28)}C102 {f(top + 18)} 96 {f(top + 16)} 90 {f(top + 28)}C88 {f(top + 18)} 82 {f(top + 8)} 72 {f(top + 18)}Z", hc, edge(hc), 1.8)
        elif style == "knot":  # shih tzu: a tied lock with a bow
            over += path(f"M86 {f(top + 4)}C76 {f(top - 22)} 94 {f(top - 30)} 100 {f(top - 12)}C106 {f(top - 30)} 124 {f(top - 22)} 114 {f(top + 4)}Z", hc, edge(hc), 1.8)
            over += path(f"M100 {f(top)}l-14 -7v14zM100 {f(top)}l14 -7v14z", "#E4768A", "#A94459", 1.4) + ellipse(100, top, 4, 4, "#C9566D")
    if "curtains" in o:  # long silky hair falling beside the face
        hc = o["curtains"]
        over += both(path(f"M{f(100 - w * 0.2)} {f(top + 8)}C{f(100 - w * 0.56)} {f(top + 6)} {f(100 - w * 0.68)} {f(ey + 30)} {f(100 - w * 0.62)} 184C{f(100 - w * 0.55)} 172 {f(100 - w * 0.5)} 178 {f(100 - w * 0.46)} 190C{f(100 - w * 0.36)} 168 {f(100 - w * 0.34)} 140 {f(100 - w * 0.36)} {f(ey + 6)}C{f(100 - w * 0.34)} {f(ey - 18)} {f(100 - w * 0.28)} {f(top + 16)} {f(100 - w * 0.2)} {f(top + 8)}Z", hc, edge(hc), 1.8))
    if "moustache" in o:
        hc = o["moustache"]
        beard += both(path(f"M99 {f(ny + 6)}C84 {f(ny + 2)} 66 {f(ny + 16)} 58 {f(ny + 40)}C70 {f(ny + 34)} 74 {f(ny + 42)} 76 {f(ny + 48)}C82 {f(ny + 30)} 90 {f(ny + 22)} 99 {f(ny + 18)}Z", hc, edge(hc), 1.6))

    return behind + face + muzzle + beard + front + eyes + extras + mouth + nose + over


def E(**p):
    return ("erect", p)


DOGS = {
    "Mixed breed": dict(coat=TAN, ears=("semi", dict(x=62, y=72)), marks=[("onepatch", BROWN), ("blaze", IVORY)], muzzle=dict(c=IVORY), bib=IVORY),
    "Cocker Spaniel": dict(coat=GOLD, ears=("long", dict(x=58, y=80, length=94, w=46, wavy=True)), earc=mix(GOLD, RUST, 0.25), w=96, muzzle=dict(c=mix(GOLD, WHITE, 0.3), w=54, h=44), iris="#4A2712"),
    "Labrador Retriever": dict(coat="#EBCB92", ears=("drop", dict(x=58, y=72, length=66, w=42, flare=12)), earc="#DDB372", w=108, jaw=0.4, muzzle=dict(c="#F4DEB4", w=60, h=44)),
    "Golden Retriever": dict(coat="#D99A45", ears=("long", dict(x=58, y=76, length=74, w=40)), earc="#C07F30", ruff=dict(rx=54, ry=54, cy=124, c="#DFA452", n=24, d=6), muzzle=dict(c="#EBBE78", w=56, h=44), bib="#EDC684"),
    "German Shepherd": dict(coat="#C08649", ears=E(w=36, h=60, x=66, y=74, lean=-12, tip=6), earc=BLACK, inner="#A9815F", w=98, chin=170, jaw=0.27, muzzle=dict(c="#3A322F", w=46, h=52, y=141), marks=[("forehead", BLACK), ("blackmask", "#332C2A")], iris="#5A3114", bib="#D9AE76"),
    "Corgi (Pembroke)": dict(coat=ORANGE, ears=E(w=42, h=52, x=62, y=74, lean=-16, tip=11), inner=PINK, w=106, jaw=0.3, marks=[("blaze", WHITE), ("cheeks", WHITE)], muzzle=dict(c=WHITE, w=56, h=40), bib=WHITE, chest=ORANGE),
    "Corgi (Cardigan)": dict(coat="#3A3331", ears=E(w=44, h=54, x=61, y=76, lean=-18, tip=17), inner="#C9A08E", w=104, jaw=0.31, marks=[("points", "#C98648"), ("blaze", WHITE)], muzzle=dict(c=WHITE, w=44, h=38), bib=WHITE),
    "French Bulldog": dict(coat="#D8AE7C", ears=E(w=40, h=48, x=62, y=76, lean=-10, tip=19), inner="#E7A9A0", w=116, top=62, chin=162, jaw=0.46, crown=0.38, ex=27, ey=102, er=7, muzzle=dict(c="#4A3A34", w=62, h=34, y=139), jowls=True, wrinkles=True, ny=126, nw=15, tongue=True, mw2=13, bib="#EFD7B4"),
    "English Bulldog": dict(coat="#FBF3E6", ears=("rose", dict(x=56, y=72, s=1.0)), earc="#C27F48", w=124, top=60, chin=164, jaw=0.5, crown=0.4, ex=29, ey=99, er=6, marks=[("eyepatches", "#C98A52"), ("blaze", "#FBF3E6")], muzzle=dict(c="#F6E4D2", w=70, h=36, y=138), jowls=True, wrinkles=True, ny=122, nw=16, mw2=19, nosec="#33231F"),
    "Poodle": dict(coat="#FBF6EE", ears=("long", dict(x=56, y=84, length=76, w=46, wavy=True)), earc="#F3E8D8", w=82, top=62, chin=166, jaw=0.27, fur=(26, 3.4, "cloud"), hair=("puff", "#FDFAF4"), muzzle=dict(c="#FFFDF8", w=42, h=44, y=141, edge=True), ex=18, er=5.6),
    "Beagle": dict(coat="#C9773B", ears=("long", dict(x=60, y=72, length=78, w=38)), earc="#8E4E27", w=100, marks=[("wideblaze", WHITE)], muzzle=dict(c=WHITE, w=56, h=42), bib=WHITE, iris="#4A2410"),
    "Rottweiler": dict(coat="#2B2625", ears=("button", dict(x=58, y=72, s=1.05)), w=116, jaw=0.45, crown=0.38, marks=[("points", "#B66A2E")], muzzle=dict(c="#B66A2E", w=56, h=40), iris="#5B2E10", bib="#2B2625"),
    "Dachshund": dict(coat="#8F4A26", ears=("long", dict(x=62, y=72, length=96, w=34)), earc="#6E351A", w=80, top=54, chin=174, jaw=0.22, crown=0.28, ex=17, ey=96, er=5.6, muzzle=dict(c="#A85C32", w=38, h=60, y=141), ny=130, nw=11, tongue=False, mw2=11),
    "Yorkshire Terrier": dict(coat="#C98A45", ears=E(w=30, h=44, x=66, y=76, lean=-10, tip=6), inner="#E3B58A", w=86, top=62, chin=158, ex=19, er=6, curtains="#D79E55", hair=("knot", "#D9A560"), moustache="#E4B873", muzzle=dict(c="#E2B170", w=42, h=32, y=137), nw=10, marks=[("forehead", "#B97C3C")], chest="#6F7787"),
    "Boxer": dict(coat="#C37A41", ears=("button", dict(x=60, y=70, s=0.92)), w=108, jaw=0.46, crown=0.38, marks=[("blackmask", "#3B2C27"), ("blaze", WHITE)], muzzle=dict(c="#453430", w=60, h=36, y=140), jowls=True, wrinkles=True, nw=15, bib=WHITE),
    "Siberian Husky": dict(coat="#6B7180", ears=E(w=36, h=52, x=66, y=74, lean=-10, tip=6), inner="#EAD9D6", w=108, jaw=0.3, marks=[("mask", WHITE)], muzzle=dict(c=WHITE, w=50, h=42), iris="#5FB4E5", bib=WHITE, ruff=dict(rx=55, ry=50, cy=122, c="#7B8190", n=22, d=6)),
    "Chihuahua": dict(coat="#E9C28C", ears=E(w=50, h=62, x=56, y=82, lean=-24, tip=11), inner="#EDB0A5", w=90, top=64, chin=156, jaw=0.2, crown=0.38, ex=22, ey=104, er=9, muzzle=dict(c="#F6E3C4", w=36, h=30, y=139), nw=9, mw2=10, iris="#3A1D0C", bib="#F6E3C4"),
    "Shih Tzu": dict(coat="#F7EBD6", ears=("long", dict(x=54, y=78, length=102, w=44, wavy=False)), earc="#C99462", w=104, top=62, chin=158, ex=24, ey=102, er=7, marks=[("eyepatches", "#D2A272"), ("blaze", "#FBF4E6")], hair=("knot", "#F3E2C4"), moustache="#FBF4E6", beard="#FBF4E6", muzzle=dict(c="#FBF4E6", w=50, h=30, y=136), nw=10, tongue=True, mw2=10),
    "Pomeranian": dict(coat="#E8934A", ears=E(w=24, h=32, x=70, y=72, lean=-6, tip=7), inner="#F0BE94", w=78, top=68, chin=156, ex=18, ey=105, er=6, ruff=dict(rx=69, ry=66, cy=114, c="#F0A55C", n=22, d=7), fur=(18, 3, "tuft"), muzzle=dict(c="#FBE2BE", w=34, h=28, y=137), nw=8, mw2=9),
    "Border Collie": dict(coat="#2E2927", ears=("semi", dict(x=63, y=72)), w=96, chin=166, jaw=0.27, marks=[("blaze", WHITE)], muzzle=dict(c=WHITE, w=46, h=46, y=139), ruff=dict(rx=55, ry=50, cy=126, c="#332E2C", n=22, d=8), bib=WHITE, iris="#5A3316"),
    "Australian Shepherd": dict(coat="#8F97A8", ears=("button", dict(x=60, y=68, s=1.0)), earc="#4B4A52", w=102, marks=[("merle", "#3F3E47"), ("points", "#C1803F"), ("blaze", WHITE)], muzzle=dict(c=WHITE, w=48, h=42), ruff=dict(rx=55, ry=50, cy=126, c="#A3AAB8", n=22, d=8), bib=WHITE, iris="#77BDE0", iris2="#6B4020"),
    "Cavalier King Charles Spaniel": dict(coat="#FDF8F0", ears=("long", dict(x=56, y=78, length=94, w=46, wavy=True)), earc="#B05A2C", w=96, marks=[("eyepatches", "#B8622F")], muzzle=dict(c="#FDF8F0", w=48, h=34, y=139, edge=True), ex=23, ey=101, er=8, nw=11, iris="#2A140A"),
    "Maltese": dict(coat="#FFFDF9", ears=("long", dict(x=58, y=76, length=100, w=38)), earc="#F4EEE4", w=88, top=62, chin=158, ex=19, ey=102, er=6.6, curtains="#FCF8F1", hair=("knot", "#FDFAF5"), moustache="#FFFEFC", muzzle=dict(c="#FFFFFF", w=40, h=30, y=137, edge=True), nw=9, mw2=9),
    "Jack Russell Terrier": dict(coat="#FDFBF6", ears=("button", dict(x=64, y=64, s=0.95)), earc="#B96E35", w=96, chin=164, jaw=0.28, marks=[("eyepatches", "#C47A3E"), ("blaze", "#FDFBF6")], muzzle=dict(c="#FDFBF6", w=46, h=42, edge=True)),
    "Dobermann": dict(coat="#292322", ears=E(w=26, h=66, x=70, y=72, lean=-8, tip=4), inner="#7C5347", w=82, top=56, chin=176, jaw=0.22, crown=0.3, ex=17, ey=98, er=5.4, marks=[("points", "#B4672C")], muzzle=dict(c="#B4672C", w=36, h=56, y=146), ny=134, nw=11, tongue=False, mw2=11, iris="#5B2E10"),
    "Great Dane": dict(coat="#9095A0", ears=("drop", dict(x=64, y=64, length=50, w=28, flare=12)), earc="#7B808B", w=94, top=48, chin=176, jaw=0.42, crown=0.34, ex=19, ey=92, er=5.6, muzzle=dict(c="#A9ADB6", w=58, h=56, y=142), jowls=True, ny=127, nw=14, lids=True, bib="#E9EAEE", tongue=False),
    "Saint Bernard": dict(coat="#FDF7EE", ears=("drop", dict(x=54, y=76, length=56, w=36)), earc="#8E4620", w=122, jaw=0.46, crown=0.38, marks=[("eyepatches", "#B4602A"), ("blaze", "#FDF7EE")], muzzle=dict(c="#FDF7EE", w=66, h=40, y=138, edge=True), jowls=True, lids=True, ex=27, er=5.6, nw=16, ruff=dict(rx=66, ry=52, cy=128, c="#A8572A", n=22, d=7), bib="#FDF7EE", chest="#FDF7EE"),
    "Alaskan Malamute": dict(coat="#565863", ears=E(w=32, h=36, x=60, y=70, lean=-12, tip=14), inner="#E4D6D2", w=118, jaw=0.37, marks=[("mask", "#F4F2EE"), ("forehead", "#43444D")], muzzle=dict(c="#F4F2EE", w=58, h=42), iris="#6A3A14", bib="#F4F2EE", ruff=dict(rx=66, ry=56, cy=122, c="#6A6C77", n=24, d=7)),
    "Akita Inu": dict(coat="#D0773A", ears=E(w=32, h=36, x=64, y=68, lean=-5, tip=9), inner="#EFD3B8", w=122, jaw=0.4, crown=0.37, ex=23, ey=99, er=4.8, marks=[("urajiro", "#FBF1E0")], muzzle=dict(c="#FBF1E0", w=52, h=40), bib="#FBF1E0", ruff=dict(rx=65, ry=54, cy=120, c="#DA8344", n=24, d=5), tongue=False),
    "Shiba Inu": dict(coat="#E58A3C", ears=E(w=34, h=42, x=63, y=74, lean=-12, tip=7), inner="#FBE8CF", w=102, jaw=0.27, ex=22, er=5.4, marks=[("urajiro", "#FFF4E2")], muzzle=dict(c="#FFF4E2", w=46, h=36), nw=11, bib="#FFF4E2", mw2=17),
    "Samoyed": dict(coat="#FFFEFA", ears=E(w=28, h=32, x=66, y=68, lean=-10, tip=11), inner="#F4CFCB", w=98, fur=(24, 4, "tuft"), ruff=dict(rx=70, ry=66, cy=116, c="#FBF8F0", n=28, d=9), muzzle=dict(c="#FFFFFF", w=46, h=36, edge=True), mw2=18, er=5.8, ex=21),
    "Pug": dict(coat="#E3BE8D", ears=("button", dict(x=56, y=72, s=0.88)), earc="#3A2E2A", w=112, top=62, chin=160, jaw=0.46, crown=0.38, ex=27, ey=101, er=10, marks=[("eyerings", "#5A453B"), ("blackmask", "#3B2E29")], muzzle=dict(c="#352924", w=56, h=32, y=138), wrinkles=True, ny=122, nw=13, mw2=14),
    "Bernese Mountain Dog": dict(coat="#2C2726", ears=("drop", dict(x=58, y=74, length=56, w=36)), w=114, jaw=0.4, marks=[("points", "#B9692C"), ("blaze", WHITE)], muzzle=dict(c=WHITE, w=50, h=42), ruff=dict(rx=62, ry=52, cy=128, c="#35302E", n=22, d=7), bib=WHITE),
    "West Highland White Terrier": dict(coat="#FFFDF8", ears=E(w=26, h=38, x=66, y=70, lean=-8, tip=5), inner="#F3C9C4", w=96, top=62, chin=158, fur=(30, 4.6, "tuft"), brows="#FFFEFB", moustache="#FFFEFB", muzzle=dict(c="#FFFFFF", w=44, h=30, y=136, edge=True), ex=19, ey=102, er=5.8, nw=11),
    "Staffordshire Bull Terrier": dict(coat="#7D6A5E", ears=("rose", dict(x=56, y=68, s=1.05)), inner="#B99188", w=118, top=58, chin=162, jaw=0.48, crown=0.4, ex=28, ey=99, er=5.6, marks=[("blaze", WHITE)], muzzle=dict(c="#F6F0EA", w=56, h=36, y=138), nw=14, mw2=24, bib=WHITE, nosec="#3A2F2D", iris="#6B461E"),
    "Basset Hound": dict(coat="#B96A32", ears=("long", dict(x=56, y=84, length=106, w=46)), earc="#98501F", w=90, top=52, chin=168, jaw=0.42, marks=[("wideblaze", "#FDF7EE")], muzzle=dict(c="#FDF7EE", w=54, h=48, y=140), jowls=True, lids=True, ex=19, ey=96, er=5.8, nw=14, wrinkles=True, bib="#FDF7EE", tongue=False),
    "Dalmatian": dict(coat="#FEFCF8", ears=("drop", dict(x=62, y=66, length=54, w=30)), earc="#2E2928", w=96, chin=168, jaw=0.3, marks=[("spots", "#2E2928"), ("onepatch", "#2E2928")], muzzle=dict(c="#FEFCF8", w=46, h=46, y=140, edge=True)),
    "Papillon": dict(coat="#FDF9F2", ears=E(w=46, h=56, x=54, y=80, lean=-26, tip=15), earc="#9A4C25", inner="#E0A58F", earfringe="#A9582B", w=82, top=62, chin=158, jaw=0.22, marks=[("eyepatches", "#A9582B")], muzzle=dict(c="#FDF9F2", w=34, h=34, y=137, edge=True), ex=18, ey=102, er=6, nw=8, mw2=9),
    "Schnauzer": dict(coat="#8B8D91", ears=("button", dict(x=64, y=60, s=0.88)), earc="#5C5E63", w=86, top=52, chin=160, jaw=0.44, crown=0.4, brows="#E7E8EA", beard="#D9DADD", moustache="#E7E8EA", muzzle=dict(c="#B9BBBF", w=48, h=36, y=134), ex=18, ey=96, er=5.2, nw=13, tongue=False),
    "Chow Chow": dict(coat="#C86F2E", ears=("round", dict(x=62, y=64, r=14)), inner="#8E4A22", w=96, top=64, chin=162, ex=20, ey=104, er=4.6, ruff=dict(rx=74, ry=69, cy=112, c="#D98238", n=30, d=5.5, kind="cloud"), muzzle=dict(c="#E59A55", w=52, h=36, y=139), nw=15, nosec="#241B24", tongue=True, wrinkles=True),
    "Newfoundland": dict(coat="#262322", ears=("drop", dict(x=54, y=78, length=48, w=32)), w=122, jaw=0.45, crown=0.37, ex=24, er=5, ruff=dict(rx=68, ry=58, cy=124, c="#2E2A29", n=26, d=8), muzzle=dict(c="#3D3836", w=58, h=40), jowls=True, nw=16, iris="#6A3E1E", nosec="#0F0C0B"),
    "Caucasian Shepherd": dict(coat="#C7A67A", ears=("round", dict(x=54, y=68, r=15)), inner="#9A7657", w=122, jaw=0.4, crown=0.37, ex=25, er=4.8, marks=[("blackmask", "#6E5240")], ruff=dict(rx=72, ry=62, cy=120, c="#D6BC93", n=26, d=9), muzzle=dict(c="#7A5C48", w=56, h=42), bib="#EADCC0", nw=15),
    "Belgian Malinois": dict(coat="#C68D4E", ears=E(w=30, h=62, x=68, y=74, lean=-8, tip=3), earc="#3B2C25", inner="#B58A68", w=88, top=58, chin=174, jaw=0.23, ex=18, ey=98, er=5.4, marks=[("blackmask", "#2F2421")], muzzle=dict(c="#352824", w=40, h=54, y=144), ny=133, nw=11, iris="#6A3A14", bib="#D9AA6E"),
    "Greyhound": dict(coat="#9AA0AC", ears=("rose", dict(x=70, y=58, s=0.82)), inner="#C7A7A8", w=70, top=50, chin=178, jaw=0.18, crown=0.3, ex=16, ey=94, er=5.4, marks=[("blaze", "#F4F3F1")], muzzle=dict(c="#E9E8E8", w=28, h=58, y=148), ny=142, nw=9, tongue=False, mw2=8, iris="#4A2A14", bib="#F4F3F1"),
}


# ---------------------------------------------------------------- cats
def cat_ear(c, inner, w=40, h=46, x=64, y=78, lean=-14, tip=4, tuft=None):
    out = ear_erect(c, inner, w=w, h=h, x=x, y=y, lean=lean, tip=tip)
    if tuft:
        tx, ty = x + lean, y - h
        out += path(f"M{f(tx - 2)} {f(ty + 6)}C{f(tx - 8)} {f(ty - 8)} {f(tx - 6)} {f(ty - 14)} {f(tx - 7)} {f(ty - 18)}C{f(tx + 1)} {f(ty - 10)} {f(tx + 4)} {f(ty - 2)} {f(tx + 6)} {f(ty + 4)}Z", tuft)
        out += line(f"M{f(x - 4)} {f(y - 6)}q6 -10 4 -22M{f(x + 3)} {f(y - 4)}q4 -8 2 -16", mix(inner, WHITE, 0.7), 1.8)
    return out


def cat_fold(c, inner, x=66, y=72):
    d = f"M{f(x - 18)} {f(y + 10)}C{f(x - 24)} {f(y - 10)} {f(x - 8)} {f(y - 20)} {f(x + 6)} {f(y - 16)}C{f(x + 16)} {f(y - 12)} {f(x + 22)} {f(y - 6)} {f(x + 24)} {f(y - 2)}Z"
    flap = f"M{f(x - 15)} {f(y + 2)}C{f(x - 10)} {f(y - 14)} {f(x + 12)} {f(y - 14)} {f(x + 18)} {f(y - 2)}C{f(x + 6)} {f(y - 6)} {f(x - 4)} {f(y - 2)} {f(x - 15)} {f(y + 2)}Z"
    return path(d, c, edge(c)) + path(flap, mix(c, "#000000", 0.14), edge(c), 1.6)


def cat_eye(x, y, rx, ry, iris, tilt):
    side = 1 if x < 100 else -1
    g = ellipse(x, y, rx, ry, iris, extra=f' stroke="{DARK}" stroke-width="1.8"')
    g += ellipse(x, y, rx * 0.34, ry * 0.86, DARK) + ellipse(x + rx * 0.3, y - ry * 0.4, rx * 0.22, rx * 0.22, WHITE)
    return f'<g transform="rotate({f(tilt * side)} {f(x)} {f(y)})">{g}</g>'


def cat_marking(kind, c, s):
    top, chin, ey, ex = s["top"], s["chin"], s["ey"], s["ex"]
    if kind == "tabby":
        m = line(f"M82 {f(top + 4)}q6 12 4 24M100 {f(top)}v26M118 {f(top + 4)}q-6 12 -4 24", c, 5)
        cheeks = both(line(f"M{f(100 - ex - 20)} {f(ey + 6)}q-12 -2 -26 -8M{f(100 - ex - 16)} {f(ey + 17)}q-14 4 -28 2M{f(100 - ex - 10)} {f(ey - 18)}q-10 -8 -22 -10", c, 4.4))
        return m + cheeks
    if kind == "rosettes":
        out = line(f"M88 {f(top + 4)}q4 14 2 24M100 {f(top)}v24M112 {f(top + 4)}q-4 14 -2 24", c, 4)
        for x, y in ((70, top + 24), (58, ey + 12), (68, ey + 28), (54, ey - 6), (80, top + 12)):
            out += both(ellipse(x, y, 4.8, 3.6, mix(c, "#E7A850", 0.45), (x * 5) % 80, f' stroke="{c}" stroke-width="2.2"'))
        return out + both(line(f"M{f(100 - ex - 14)} {f(ey + 8)}q-14 2 -26 -2", c, 3.4))
    if kind == "colorpoint":  # dark in the middle of the face, fading outwards
        r = s.get("pr", 50)
        return f'<ellipse cx="100" cy="{f(ey + 16)}" rx="{f(r * 0.78)}" ry="{f(r * 0.7)}" fill="{c}" fill-opacity="0.72"/>'
    if kind == "inverted_v":  # ragdoll and friends: a white wedge from between the eyes
        return path(f"M100 {f(ey - 24)}C96 {f(ey)} 82 {f(ey + 16)} 56 {f(ey + 38)}V{f(chin + 10)}H144V{f(ey + 38)}C118 {f(ey + 16)} 104 {f(ey)} 100 {f(ey - 24)}Z", c)
    if kind == "muzzlewhite":
        return path(f"M100 {f(ey + 8)}C86 {f(ey + 10)} 68 {f(ey + 24)} 64 {f(chin + 8)}H136C132 {f(ey + 24)} 114 {f(ey + 10)} 100 {f(ey + 8)}Z", c)
    if kind == "calico":
        return path(f"M30 {f(top - 6)}H92C88 {f(ey - 14)} 76 {f(ey + 8)} 36 {f(ey + 10)}Z", c) + path(f"M170 {f(top - 6)}H114C116 {f(ey - 18)} 140 {f(ey)} 170 {f(ey - 2)}Z", "#4A403C")
    if kind == "wrinkles":
        wc = mix(s["coat"], DARK, 0.28)
        return line(f"M84 {f(top + 18)}q16 -7 32 0M80 {f(top + 28)}q20 -9 40 0M88 {f(top + 38)}q12 -5 24 0", wc, 2) + both(line(f"M{f(100 - ex - 16)} {f(ey + 14)}q-10 2 -18 -2M{f(100 - ex - 14)} {f(ey + 21)}q-10 5 -18 3", wc, 1.8))
    raise ValueError(kind)


def cat(o):
    coat = o["coat"]
    top, chin, w = o.get("top", 58), o.get("chin", 160), o.get("w", 108)
    ey, ex = o.get("ey", 104), o.get("ex", 23)
    erx, ery = o.get("eye", (10.5, 10.5))
    ec = o.get("earc", coat)
    inner = o.get("inner", mix(ec, PINK, 0.7))
    s = {"top": top, "chin": chin, "ey": ey, "ex": ex, "id": o["id"], "coat": coat, "pr": o.get("pr", 50)}
    wedge = o.get("wedge", False)
    if wedge:  # oriental faces: wide at the eyes, narrowing to a fine chin
        r = w / 2
        hd = (f"M100 {f(top)}C{f(100 + r * 0.7)} {f(top)} {f(100 + r)} {f(top + 20)} {f(100 + r)} {f(ey - 4)}C{f(100 + r)} {f(ey + 18)} {f(100 + r * 0.42)} {f(chin)} 100 {f(chin)}"
              f"C{f(100 - r * 0.42)} {f(chin)} {f(100 - r)} {f(ey + 18)} {f(100 - r)} {f(ey - 4)}C{f(100 - r)} {f(top + 20)} {f(100 - r * 0.7)} {f(top)} 100 {f(top)}Z")
    else:
        hd = head_path(w, top, chin, o.get("mid", ey + 6), o.get("jaw", 0.36), o.get("crown", 0.33))

    behind = ""
    if "ruff" in o:
        r = o["ruff"]
        behind += path(fluff(100, r.get("cy", 118), r["rx"], r["ry"], r.get("n", 24), r.get("d", 8), r.get("kind", "tuft"), 7), r["c"], edge(r["c"]))
    chest = o.get("chest", coat)
    behind += path(f"M{f(100 - 33)} {f(chin - 22)}C66 {f(chin + 8)} 54 184 48 198H152C146 184 134 {f(chin + 8)} 133 {f(chin - 22)}Z", chest, edge(chest))
    if "bib" in o:
        behind += path(f"M80 {f(chin - 8)}C90 {f(chin + 6)} 110 {f(chin + 6)} 120 {f(chin - 8)}C126 180 114 192 100 198C86 192 74 180 80 {f(chin - 8)}Z", o["bib"])
    if o.get("fold"):
        behind_ears, front_ears = "", both(cat_fold(ec, inner, **o.get("earp", {})))
    else:
        behind_ears, front_ears = both(cat_ear(ec, inner, tuft=o.get("tuft"), **o.get("earp", {}))), ""
    behind += behind_ears

    if "fur" in o:
        n, d, k = o["fur"]
        hd = fluff(100, (top + chin) / 2, w / 2 - 2, (chin - top) / 2 - 2, n, d, k, 13)
    cid = "h" + o["id"]
    paint = "".join(cat_marking(k, c, s) for k, c in o.get("marks", []))
    face = path(hd, coat) + (f'<clipPath id="{cid}"><path d="{hd}"/></clipPath><g clip-path="url(#{cid})">{paint}</g>' if paint else "") + line(hd, edge(coat), 2.2)

    ny = o.get("ny", ey + 20)
    mz = o.get("muzzle", mix(coat, WHITE, 0.42))
    muzzle = both(ellipse(100 - 10, ny + 9, 13.5, 10.5, mz)) if mz else ""
    nosec = o.get("nosec", NOSE_PINK)
    nose = path(f"M93 {f(ny)}C96 {f(ny - 2.5)} 104 {f(ny - 2.5)} 107 {f(ny)}C106 {f(ny + 4)} 102 {f(ny + 7)} 100 {f(ny + 7)}C98 {f(ny + 7)} 94 {f(ny + 4)} 93 {f(ny)}Z", nosec, mix(nosec, DARK, 0.4), 1.4)
    dark_face = o.get("darkface", False)
    mc = "#D8C9BD" if dark_face else mix(mz or coat, DARK, 0.62)
    mouth = line(f"M100 {f(ny + 7)}v5C100 {f(ny + 18)} 91 {f(ny + 18)} 88 {f(ny + 13)}M100 {f(ny + 12)}C100 {f(ny + 18)} 109 {f(ny + 18)} 112 {f(ny + 13)}", mc, 2)
    wc = o.get("whisker", mix(coat, DARK, 0.5) if int(coat[1:3], 16) > 170 else "#F3EEE8")
    if o.get("curly"):
        wh = both(line(f"M80 {f(ny + 6)}q-14 -8 -24 0t-18 -2M80 {f(ny + 12)}q-14 -2 -22 7t-18 2", wc, 1.7))
    else:
        wh = both(line(f"M80 {f(ny + 5)}Q56 {f(ny - 3)} 32 {f(ny - 1)}M80 {f(ny + 11)}Q58 {f(ny + 10)} 34 {f(ny + 16)}", wc, 1.7))
    eyes = cat_eye(100 - ex, ey, erx, ery, o.get("iris", "#8DBE5A"), o.get("tilt", 8)) + cat_eye(100 + ex, ey, erx, ery, o.get("iris2", o.get("iris", "#8DBE5A")), o.get("tilt", 8))
    extra = ""
    if "flatlines" in o:  # persian and exotic: the creases beside a short nose
        fc = mix(coat, DARK, 0.35)
        extra += both(line(f"M{f(100 - 9)} {f(ny - 1)}q-9 2 -13 14", fc, 1.8))
    return behind + face + front_ears + muzzle + eyes + extra + wh + mouth + nose


def P(**p):
    return p


CATS = {
    "Mixed breed": dict(coat="#F4E7D3", marks=[("calico", "#E0934A")], iris="#9CBF5B", bib=WHITE),
    "British Shorthair": dict(coat="#8F98A9", w=124, jaw=0.44, crown=0.38, earp=P(w=34, h=32, x=60, y=76, lean=-10, tip=12), iris="#E8952F", eye=(11.5, 11.5), muzzle="#A4ACBB", nosec="#6F7481", ex=25),
    "Maine Coon": dict(coat="#9A7656", w=108, jaw=0.4, earp=P(w=40, h=58, x=62, y=78, lean=-16, tip=4), tuft="#3B2C20", marks=[("tabby", "#523A27"), ("muzzlewhite", "#F1E6D6")], muzzle="#F6EDE0", ruff=dict(rx=70, ry=56, cy=122, c="#B08C69", n=22, d=11), bib="#F1E6D6", iris="#C9B23F", nosec="#B8665A", tilt=14),
    "Scottish Fold": dict(coat="#C9C6C3", fold=True, w=120, top=62, jaw=0.43, crown=0.4, marks=[("tabby", "#A19C99")], iris="#E3A43A", eye=(12.5, 12.5), muzzle="#E8E6E4", ex=25),
    "Siamese": dict(coat="#F2E4CB", wedge=True, w=102, top=62, chin=166, earp=P(w=44, h=58, x=60, y=82, lean=-22, tip=3), earc="#4E342A", inner="#8A6256", marks=[("colorpoint", "#4A3128")], pr=46, iris="#58B7EA", eye=(10.5, 8), tilt=20, muzzle=None, nosec="#2E201C", darkface=True, chest="#EADABD", ny=125),
    "Persian": dict(coat="#F5E3C6", w=122, top=62, jaw=0.44, crown=0.4, earp=P(w=28, h=24, x=57, y=74, lean=-9, tip=11), fur=(20, 3.6, "tuft"), ruff=dict(rx=73, ry=63, cy=118, c="#F9EBD3", n=22, d=7), iris="#D9822B", eye=(12.5, 12), ex=27, ey=102, ny=113, flatlines=True, muzzle="#FDF4E4"),
    "Bengal": dict(coat="#E0A34E", w=104, earp=P(w=36, h=40, x=64, y=76, lean=-12, tip=9), marks=[("rosettes", "#4B2C17"), ("muzzlewhite", "#F8E8C8")], muzzle="#FBF0DA", iris="#9DBB45", eye=(11, 10), tilt=12, bib="#F6E2BC", nosec="#B25445"),
    "Ragdoll": dict(coat="#F8F0E4", w=114, earp=P(w=38, h=40, x=62, y=76, lean=-15, tip=8), earc="#8A6A58", marks=[("colorpoint", "#A98874"), ("inverted_v", "#FFFDF9")], pr=62, muzzle="#FFFFFF", iris="#69B2E8", eye=(11.5, 11), ruff=dict(rx=68, ry=54, cy=124, c="#FBF6EE", n=22, d=9), nosec=NOSE_PINK, whisker="#8F7B6E"),
    "Sphynx": dict(coat="#EBC3B0", wedge=True, w=100, top=60, chin=164, earp=P(w=54, h=60, x=56, y=84, lean=-27, tip=7), inner="#E09C93", marks=[("wrinkles", "#C9937F")], iris="#8FC0D8", eye=(11.5, 9.5), tilt=18, muzzle="#F3D5C6", whisker="#CDA08D"),
    "Russian Blue": dict(coat="#7D8798", w=102, jaw=0.28, earp=P(w=40, h=50, x=63, y=78, lean=-15, tip=4), inner="#B9959B", iris="#6FC27A", eye=(10.5, 9.5), tilt=14, muzzle="#939CAC", nosec="#5E6370"),
    "Abyssinian": dict(coat="#C87738", wedge=True, w=108, chin=162, earp=P(w=48, h=58, x=58, y=82, lean=-22, tip=5), inner="#EDB98E", tuft="#5A3018", marks=[("tabby", "#8E4A1E"), ("muzzlewhite", "#EFC898")], muzzle="#F4D8B4", iris="#C6A02E", eye=(11, 9), tilt=18, nosec="#A94A35"),
    "Norwegian Forest Cat": dict(coat="#8D7B6A", w=106, jaw=0.3, earp=P(w=38, h=50, x=64, y=76, lean=-11, tip=3), tuft="#2F261F", marks=[("tabby", "#463A30"), ("inverted_v", "#F7F2EA")], muzzle="#FFFDF8", ruff=dict(rx=74, ry=60, cy=124, c="#F4EEE4", n=24, d=12), bib="#FBF8F2", iris="#A9BE52", eye=(11, 10), tilt=12),
    "Siberian": dict(coat="#A8998A", w=118, jaw=0.43, crown=0.38, earp=P(w=36, h=40, x=60, y=76, lean=-13, tip=10), tuft="#6B5A4C", marks=[("tabby", "#6A584A"), ("muzzlewhite", "#EFE8DE")], muzzle="#F7F2EA", fur=(20, 3, "tuft"), ruff=dict(rx=71, ry=57, cy=122, c="#BCAE9E", n=20, d=8), iris="#C3B03C", eye=(11, 10.5)),
    "Birman": dict(coat="#F4E6CC", w=114, earp=P(w=34, h=36, x=61, y=76, lean=-13, tip=10), earc="#5C4034", inner="#9C7468", marks=[("colorpoint", "#583C30")], pr=52, ruff=dict(rx=66, ry=52, cy=126, c="#F7ECD6", n=22, d=9), iris="#4FA3E0", eye=(11, 11), muzzle=None, nosec="#3A2721", darkface=True, bib="#FFFDF8"),
    "American Shorthair": dict(coat="#C9CBCE", w=116, jaw=0.4, crown=0.36, earp=P(w=36, h=38, x=62, y=76, lean=-12, tip=8), marks=[("tabby", "#2F3033")], muzzle="#F1F1F2", iris="#A5BE4E", bib="#EDEEF0", nosec="#C06F68"),
    "Oriental Shorthair": dict(coat="#4A3228", wedge=True, w=96, top=64, chin=170, earp=P(w=50, h=64, x=56, y=84, lean=-27, tip=3), inner="#8C5E52", iris="#7CC251", eye=(10, 7.4), tilt=24, muzzle="#573C31", nosec="#2C1D17", darkface=True, ny=127),
    "Burmese": dict(coat="#6E4331", w=112, jaw=0.36, earp=P(w=36, h=40, x=61, y=76, lean=-15, tip=12), inner="#A87061", iris="#E9B12E", eye=(11.5, 11), muzzle="#7C4F3B", nosec="#3E2319", darkface=True),
    "Devon Rex": dict(coat="#B7AFA8", wedge=True, w=104, top=66, chin=160, earp=P(w=58, h=54, x=52, y=90, lean=-30, tip=11), inner="#D8ABA6", fur=(28, 2.6, "cloud"), iris="#D7B53E", eye=(13, 11), ex=24, tilt=16, curly=True, muzzle="#D2CBC5"),
    "Cornish Rex": dict(coat="#FBF6EE", wedge=True, w=90, top=62, chin=168, earp=P(w=46, h=62, x=61, y=82, lean=-18, tip=12), inner="#F0BDB8", marks=[("calico", "#E29A56")], fur=(34, 2, "cloud"), iris="#86B94F", eye=(10, 8.4), tilt=18, curly=True, muzzle="#FFFFFF", ny=126),
    "Exotic Shorthair": dict(coat="#E4A864", w=124, top=62, jaw=0.45, crown=0.4, earp=P(w=28, h=24, x=57, y=74, lean=-8, tip=11), marks=[("tabby", "#B8733A")], iris="#D8781F", eye=(13, 12.5), ex=27, ey=102, ny=114, flatlines=True, muzzle="#F9DDB4"),
    "Turkish Angora": dict(coat="#FFFEFB", w=100, jaw=0.27, earp=P(w=40, h=52, x=63, y=78, lean=-14, tip=3), inner="#F4BDBA", tuft="#E9E3DA", ruff=dict(rx=64, ry=54, cy=124, c="#FDFAF4", n=20, d=12), iris="#62B0E6", iris2="#E3A92F", eye=(11, 10), tilt=13, muzzle="#FFFFFF", whisker="#A79C92"),
    "Domestic shorthair": dict(coat="#A9917A", w=110, earp=P(w=38, h=42, x=63, y=76, lean=-13, tip=6), marks=[("tabby", "#594433"), ("muzzlewhite", "#F4EBDD")], muzzle="#FAF4EA", bib="#F4EBDD", iris="#A7B946"),
    "Domestic longhair": dict(coat="#E08F43", w=112, earp=P(w=38, h=44, x=62, y=76, lean=-13, tip=6), tuft="#A95F26", marks=[("tabby", "#B4611F"), ("muzzlewhite", "#FCEBD2")], muzzle="#FFF4E3", fur=(18, 3, "tuft"), ruff=dict(rx=71, ry=57, cy=122, c="#EDA55B", n=20, d=8), bib="#FCEBD2", iris="#CDA932"),
}


def slug(name):
    return "".join(ch for ch in name.lower() if ch.isalnum())


def draw(kind, name):
    table, painter = (DOGS, dog) if kind == "dog" else (CATS, cat)
    spec = dict(table[name], id=kind[0] + slug(name))
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">{painter(spec)}</svg>'


ART = {kind: {name: draw(kind, name) for name in table} for kind, table in (("dog", DOGS), ("cat", CATS))}

# every breed in the app must have a drawing, and every drawing its own
breeds = open(os.path.join(ROOT, "src", "data", "breeds.ts")).read()
for kind in ("dog", "cat"):
    import re
    wanted = set(re.findall(rf"\b{kind}\('([^']+)'", breeds)) | {"Mixed breed"}
    assert wanted == set(ART[kind]), (kind, "missing", wanted - set(ART[kind]), "extra", set(ART[kind]) - wanted)
assert len({s.replace(slug(n), "") for k in ART for n, s in ART[k].items()}) == sum(len(v) for v in ART.values())

out = ["// Generated by assets/images/brand/build-breed-art.py: edit the traits there, not this file.",
       "// One colour head portrait (200 x 200 SVG) per built-in breed.", "",
       "export const BREED_ART: Record<'dog' | 'cat', Record<string, string>> = {"]
for kind in ("dog", "cat"):
    out.append(f"  {kind}: {{")
    out += [f"    '{name}':\n      '{svg}'," for name, svg in ART[kind].items()]
    out.append("  },")
out.append("};\n")
open(os.path.join(ROOT, "src", "data", "breed-art.ts"), "w").write("\n".join(out))
print(len(ART["dog"]), "dogs,", len(ART["cat"]), "cats")

if len(sys.argv) > 1:
    folder = sys.argv[1]
    os.makedirs(folder, exist_ok=True)
    pages = [("dogs1", "dog", list(DOGS)[:22]), ("dogs2", "dog", list(DOGS)[22:]), ("cats", "cat", list(CATS))]
    for page, kind, names in pages:
        cols, cell = 5, 220
        rows = math.ceil(len(names) / cols)
        side = max(cols * cell, rows * (cell + 24))
        body = [f'<rect width="{side}" height="{side}" fill="#FFFDF5"/>']
        for i, name in enumerate(names):
            x, y = (i % cols) * cell, (i // cols) * (cell + 24)
            body.append(f'<circle cx="{x + 110}" cy="{y + 108}" r="102" fill="#FFF1DA"/>')
            # a group, not a nested <svg>: render.swift sizes every <svg> element to the page
            inner = ART[kind][name].split(">", 1)[1].rsplit("</svg>", 1)[0]
            body.append(f'<g transform="translate({x + 10} {y + 6})">{inner}</g>')
            body.append(f'<text x="{x + 110}" y="{y + 232}" font-family="-apple-system" font-size="14" text-anchor="middle" fill="#4A2D05">{name}</text>')
        src = os.path.join(folder, page + ".svg")
        open(src, "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {side} {side}">{"".join(body)}</svg>')
        subprocess.run(["swift", os.path.join(HERE, "render.swift"), src, os.path.join(folder, page + ".png"), "1100"], check=True)
