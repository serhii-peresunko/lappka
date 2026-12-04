"""Generates alternative lappka icon concepts and a comparison sheet.

Usage: python3 assets/images/brand/concepts/make_concepts.py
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

GLOSS = '''
<ellipse cx="222" cy="298" rx="30" ry="12" transform="rotate(-28 222 298)"/>
<ellipse cx="118" cy="216" rx="10" ry="15" transform="rotate(-25 118 216)"/>
<ellipse cx="195" cy="137" rx="11" ry="16" transform="rotate(-12 195 137)"/>
<ellipse cx="291" cy="137" rx="11" ry="16" transform="rotate(12 291 137)"/>
<ellipse cx="366" cy="212" rx="10" ry="15" transform="rotate(25 366 212)"/>'''

# bean palettes: (highlight, light, mid, edge, thickness, shadow)
PALETTES = {
    "coral": ("#FFC9B3", "#FF8B68", "#EE5A3B", "#C9432A", "#C24A2E", "#5A2414"),
    "amber": ("#FFE2A6", "#FFB547", "#F28A1E", "#D2680F", "#C9620F", "#6A3208"),
    "white": ("#FFFFFF", "#FBF8F5", "#ECE6E0", "#D9D0C8", "#CFC5BC", "#2A1E16"),
}

COMMON_DEFS = '''
<radialGradient id="gloss" cx="0.5" cy="0.5" r="0.5">
  <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.9"/>
  <stop offset="1" stop-color="#FFFFFF" stop-opacity="0"/>
</radialGradient>
<filter id="puff" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="9" result="h"/>
  <feSpecularLighting in="h" surfaceScale="6" specularConstant="0.7" specularExponent="20" lighting-color="#FFFFFF" result="spec">
    <fePointLight x="150" y="40" z="260"/>
  </feSpecularLighting>
  <feComposite in="spec" in2="SourceAlpha" operator="in" result="specIn"/>
  <feComposite in="SourceGraphic" in2="specIn" operator="arithmetic" k2="1" k3="0.3"/>
</filter>
<filter id="blur12" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="12"/></filter>
<filter id="blur4" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4"/></filter>
<filter id="drop" x="-30%" y="-30%" width="160%" height="160%">
  <feDropShadow dx="0" dy="12" stdDeviation="14" flood-color="#000" flood-opacity="0.22"/>
</filter>
<g id="paw">''' + PAW + '''</g>
'''


def bean_gradient(name):
    h, l, m, e, _, _ = PALETTES[name]
    return f'''<radialGradient id="bean-{name}" cx="0.38" cy="0.3" r="0.8" fx="0.34" fy="0.24">
  <stop offset="0" stop-color="{h}"/><stop offset="0.32" stop-color="{l}"/>
  <stop offset="0.75" stop-color="{m}"/><stop offset="1" stop-color="{e}"/></radialGradient>'''


def paw3d(transform, palette, ground="#000", ground_opacity=0.28, gloss=True):
    _, _, _, _, thick, shadow = PALETTES[palette]
    g = f'<g fill="url(#gloss)">{GLOSS}</g>' if gloss else ""
    return f'''<g transform="{transform}">
  <use href="#paw" fill="{ground}" fill-opacity="{ground_opacity}" filter="url(#blur12)" transform="translate(6 24)"/>
  <use href="#paw" fill="{shadow}" fill-opacity="0.25" filter="url(#blur4)" transform="translate(2 8)"/>
  <use href="#paw" fill="{thick}" transform="translate(0 7)"/>
  <use href="#paw" fill="url(#bean-{palette})" filter="url(#puff)"/>
  {g}
</g>'''


def place(cx, cy, scale, rotate=0):
    """Transform that puts the paw's centre (256, 272) at (cx, cy)."""
    return f"translate({cx} {cy}) rotate({rotate}) scale({scale}) translate(-256 -272)"


def svg(defs, body):
    gradients = "".join(bean_gradient(p) for p in PALETTES)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024">'
            f"<defs>{COMMON_DEFS}{gradients}{defs}</defs>{body}</svg>")


concepts = {}

# A — "Day page": a single tear-off day with a big paw as the date.
concepts["a-day-page"] = svg('''
<linearGradient id="bgA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3E2"/><stop offset="1" stop-color="#FFDDB8"/></linearGradient>
<linearGradient id="headA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF8F6E"/><stop offset="1" stop-color="#F2603F"/></linearGradient>
<clipPath id="pageA"><rect x="96" y="104" width="320" height="320" rx="64"/></clipPath>
''', f'''
<rect width="512" height="512" rx="112" fill="url(#bgA)"/>
<rect x="104" y="116" width="320" height="320" rx="64" fill="#E9C7A3"/>
<rect x="96" y="104" width="320" height="320" rx="64" fill="#FFFFFF" filter="url(#drop)"/>
<g clip-path="url(#pageA)"><rect x="90" y="96" width="340" height="84" fill="url(#headA)"/></g>
<rect x="170" y="84" width="20" height="46" rx="10" fill="#2B2B2E"/>
<rect x="322" y="84" width="20" height="46" rx="10" fill="#2B2B2E"/>
{paw3d(place(256, 308, 0.5), "coral", ground="#7A3A1A", ground_opacity=0.22)}
''')

# B — "Care ring": a progress ring (tracker) around a white 3D paw on deep navy.
concepts["b-care-ring"] = svg('''
<linearGradient id="bgB" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#26305A"/><stop offset="1" stop-color="#121731"/></linearGradient>
<linearGradient id="ringB" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5EF2C6"/><stop offset="1" stop-color="#2EA8FF"/></linearGradient>
''', f'''
<rect width="512" height="512" rx="112" fill="url(#bgB)"/>
<circle cx="256" cy="256" r="168" fill="none" stroke="#FFFFFF" stroke-opacity="0.08" stroke-width="34"/>
<circle cx="256" cy="256" r="168" fill="none" stroke="url(#ringB)" stroke-width="34" stroke-linecap="round"
        stroke-dasharray="792 1056" transform="rotate(-90 256 256)"/>
<circle cx="256" cy="88" r="9" fill="#FFFFFF" fill-opacity="0.9"/>
{paw3d(place(256, 262, 0.56), "white", ground="#000", ground_opacity=0.45)}
''')

# C — "Badge": a big amber 3D paw with a small calendar badge, on sage green.
concepts["c-paw-badge"] = svg('''
<linearGradient id="bgC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDEBD8"/><stop offset="1" stop-color="#A9CBA2"/></linearGradient>
<linearGradient id="headC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF7A6B"/><stop offset="1" stop-color="#E8473A"/></linearGradient>
<clipPath id="badgeC"><rect x="318" y="300" width="132" height="132" rx="32"/></clipPath>
''', f'''
<rect width="512" height="512" rx="112" fill="url(#bgC)"/>
{paw3d(place(236, 250, 0.74), "amber", ground="#2E5A2A", ground_opacity=0.3)}
<g transform="rotate(8 384 366)">
  <rect x="318" y="300" width="132" height="132" rx="32" fill="#FFFFFF" filter="url(#drop)"/>
  <g clip-path="url(#badgeC)"><rect x="310" y="292" width="150" height="40" fill="url(#headC)"/></g>
  <g fill="#E3DDD5">
    <circle cx="350" cy="356" r="7"/><circle cx="384" cy="356" r="7"/><circle cx="418" cy="356" r="7"/>
    <circle cx="350" cy="390" r="7"/><circle cx="418" cy="390" r="7"/>
  </g>
  <circle cx="384" cy="390" r="11" fill="#E8473A"/>
</g>
''')

# D — "Week grid": a 3x3 grid of soft day tiles; today's tile holds the paw.
tiles = []
for row in range(3):
    for col in range(3):
        x, y = 92 + col * 116, 92 + row * 116
        if (row, col) == (1, 1):
            continue
        done = (row, col) in {(0, 0), (0, 1), (0, 2), (1, 0)}
        fill = "#FFFFFF" if done else "#FFFFFF"
        op = "0.95" if done else "0.35"
        dot = f'<circle cx="{x + 48}" cy="{y + 48}" r="10" fill="#7B61FF"/>' if done else ""
        tiles.append(f'<rect x="{x}" y="{y}" width="96" height="96" rx="26" fill="{fill}" fill-opacity="{op}"/>{dot}')
concepts["d-week-grid"] = svg('''
<linearGradient id="bgD" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#A99BFF"/><stop offset="1" stop-color="#6A4FF0"/></linearGradient>
''', f'''
<rect width="512" height="512" rx="112" fill="url(#bgD)"/>
{''.join(tiles)}
<rect x="196" y="196" width="120" height="120" rx="32" fill="#FFFFFF" filter="url(#drop)"/>
{paw3d(place(256, 258, 0.3), "coral", ground="#3A2A80", ground_opacity=0.25)}
''')

pngs = {}
for name, content in concepts.items():
    path = os.path.join(HERE, f"{name}.svg")
    open(path, "w").write(content)
    png = os.path.join(HERE, f"{name}.png")
    subprocess.run(["swift", RENDER, path, png, "512"], check=True)
    pngs[name] = png
    print("wrote", os.path.basename(png))

# Comparison sheet: current icon + 4 concepts.
labels = {"a-day-page": "A · Day page", "b-care-ring": "B · Care ring",
          "c-paw-badge": "C · Paw + badge", "d-week-grid": "D · Week grid"}
cells = []
for i, (name, label) in enumerate(labels.items()):
    x, y = 40 + (i % 2) * 492, 40 + (i // 2) * 492
    data = base64.b64encode(open(pngs[name], "rb").read()).decode()
    cells.append(f'<image x="{x + 46}" y="{y}" width="360" height="360" href="data:image/png;base64,{data}"/>'
                 f'<text x="{x + 226}" y="{y + 410}" text-anchor="middle" font-family="-apple-system, Helvetica" '
                 f'font-size="30" font-weight="600" fill="#333">{label}</text>')
sheet = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">'
         '<rect width="1024" height="1024" fill="#F5F5F7"/>' + "".join(cells) + "</svg>")
sheet_svg = os.path.join(HERE, "sheet.svg")
open(sheet_svg, "w").write(sheet)
subprocess.run(["swift", RENDER, sheet_svg, os.path.join(HERE, "concepts.png"), "1024"], check=True)
print("wrote concepts.png")
