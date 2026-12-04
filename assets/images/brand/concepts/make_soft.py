"""Minimal soft-3D (clay) paw icon variants + comparison sheet.

Usage: python3 assets/images/brand/concepts/make_soft.py
"""
import base64
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
RENDER = os.path.join(os.path.dirname(HERE), "render.swift")

PAW = '''
<path d="M256 262 C 300 262 322 300 346 334 C 370 368 372 410 338 424 C 306 438 284 420 256 420 C 228 420 206 438 174 424 C 140 410 142 368 166 334 C 190 300 212 262 256 262 Z"/>
<ellipse cx="132" cy="236" rx="34" ry="44" transform="rotate(-25 132 236)"/>
<ellipse cx="208" cy="160" rx="35" ry="47" transform="rotate(-12 208 160)"/>
<ellipse cx="304" cy="160" rx="35" ry="47" transform="rotate(12 304 160)"/>
<ellipse cx="380" cy="236" rx="34" ry="44" transform="rotate(25 380 236)"/>'''


def clay_filter(fid, shade, shade_op, light="#FFFFFF", light_op=0.7):
    """Soft clay look: inner shade along the lower-right, inner light along the upper-left."""
    return f'''<filter id="{fid}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="10" result="b"/>
  <feOffset in="b" dx="-6" dy="-12" result="o1"/>
  <feComposite in="SourceAlpha" in2="o1" operator="arithmetic" k2="1" k3="-1" result="rimLow"/>
  <feFlood flood-color="{shade}" flood-opacity="{shade_op}"/>
  <feComposite in2="rimLow" operator="in" result="shade"/>
  <feOffset in="b" dx="5" dy="10" result="o2"/>
  <feComposite in="SourceAlpha" in2="o2" operator="arithmetic" k2="1" k3="-1" result="rimHigh"/>
  <feFlood flood-color="{light}" flood-opacity="{light_op}"/>
  <feComposite in2="rimHigh" operator="in" result="light"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="light"/></feMerge>
</filter>'''


def soft_shadow(fid, color, opacity, dy=22, blur=20):
    return f'''<filter id="{fid}" x="-40%" y="-40%" width="180%" height="190%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="{blur}"/>
  <feOffset dy="{dy}" result="o"/>
  <feFlood flood-color="{color}" flood-opacity="{opacity}"/>
  <feComposite in2="o" operator="in"/>
</filter>'''


def paw(transform, fill, clay, shadow, extra=""):
    return f'''<g transform="{transform}">
  <g filter="url(#{shadow})"><g fill="#000">{PAW}</g></g>
  <g fill="{fill}" filter="url(#{clay})">{PAW}</g>{extra}
</g>'''


def place(cx, cy, scale):
    return f"translate({cx} {cy}) scale({scale}) translate(-256 -272)"


def svg(defs, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024">'
            f"<defs>{defs}</defs>{body}</svg>")


V = {}

# 1 — Coral clay paw on warm cream.
V["1-coral-on-cream"] = svg(f'''
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF8F1"/><stop offset="1" stop-color="#FBE9DC"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1">
  <stop offset="0" stop-color="#FF9378"/><stop offset="1" stop-color="#F2694C"/></linearGradient>
{clay_filter("clay", "#B8402A", 0.55, "#FFD9CC", 0.8)}
{soft_shadow("sh", "#C2563A", 0.28)}''', f'''
<rect width="512" height="512" rx="112" fill="url(#bg)"/>
{paw(place(256, 262, 0.82), "url(#f)", "clay", "sh")}''')

# 2 — White clay paw on soft coral.
V["2-white-on-coral"] = svg(f'''
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9A7E"/><stop offset="1" stop-color="#F06A4E"/></linearGradient>
{clay_filter("clay", "#E8A08C", 0.7, "#FFFFFF", 0.9)}
{soft_shadow("sh", "#A8331C", 0.35)}''', f'''
<rect width="512" height="512" rx="112" fill="url(#bg)"/>
{paw(place(256, 262, 0.82), "#FFF6F2", "clay", "sh")}''')

# 3 — White clay paw on calm sage; one coral toe marks "today".
V["3-sage-today"] = svg(f'''
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#B9D7C3"/><stop offset="1" stop-color="#86B596"/></linearGradient>
{clay_filter("clay", "#9DBFA8", 0.7, "#FFFFFF", 0.9)}
{clay_filter("clayC", "#B8402A", 0.55, "#FFD9CC", 0.8)}
{soft_shadow("sh", "#3E6B4C", 0.32)}''', f'''
<rect width="512" height="512" rx="112" fill="url(#bg)"/>
{paw(place(256, 262, 0.82), "#FFFFFF", "clay", "sh",
     '<ellipse cx="304" cy="160" rx="35" ry="47" transform="rotate(12 304 160)" fill="#F47A5C" filter="url(#clayC)"/>')}''')

# 4 — Soft day tile: a white clay tile with a coral paw pressed into it.
V["4-soft-tile"] = svg(f'''
<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F3EEFF"/><stop offset="1" stop-color="#DCD3FA"/></linearGradient>
<linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9378"/><stop offset="1" stop-color="#F2694C"/></linearGradient>
{clay_filter("clayT", "#C9BEE8", 0.8, "#FFFFFF", 1)}
{clay_filter("clay", "#B8402A", 0.55, "#FFD9CC", 0.8)}
{soft_shadow("shT", "#6B5AA8", 0.25, dy=26, blur=26)}
{soft_shadow("sh", "#B8402A", 0.22, dy=10, blur=10)}''', f'''
<rect width="512" height="512" rx="112" fill="url(#bg)"/>
<g filter="url(#shT)"><rect x="106" y="106" width="300" height="300" rx="84"/></g>
<rect x="106" y="106" width="300" height="300" rx="84" fill="#FFFFFF" filter="url(#clayT)"/>
{paw(place(256, 258, 0.5), "url(#f)", "clay", "sh")}''')

pngs = {}
for name, content in V.items():
    path = os.path.join(HERE, f"soft-{name}.svg")
    open(path, "w").write(content)
    png = os.path.join(HERE, f"soft-{name}.png")
    subprocess.run(["swift", RENDER, path, png, "512"], check=True)
    pngs[name] = png
    print("wrote", os.path.basename(png))

labels = ["1 · Coral on cream", "2 · White on coral", "3 · Sage + today", "4 · Soft tile"]
cells = []
for i, (name, label) in enumerate(zip(V, labels)):
    x, y = 40 + (i % 2) * 492, 40 + (i // 2) * 492
    data = base64.b64encode(open(pngs[name], "rb").read()).decode()
    cells.append(f'<image x="{x + 46}" y="{y}" width="360" height="360" href="data:image/png;base64,{data}"/>'
                 f'<text x="{x + 226}" y="{y + 410}" text-anchor="middle" font-family="-apple-system, Helvetica" '
                 f'font-size="30" font-weight="600" fill="#333">{label}</text>')
sheet = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">'
         '<rect width="1024" height="1024" fill="#F5F5F7"/>' + "".join(cells) + "</svg>")
open(os.path.join(HERE, "soft-sheet.svg"), "w").write(sheet)
subprocess.run(["swift", RENDER, os.path.join(HERE, "soft-sheet.svg"),
                os.path.join(HERE, "soft-concepts.png"), "1024"], check=True)
print("wrote soft-concepts.png")
