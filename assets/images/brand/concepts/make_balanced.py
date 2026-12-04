"""Balanced, symmetric soft-3D logo variants for lappka + comparison sheet.

Usage: python3 assets/images/brand/concepts/make_balanced.py
"""
import base64
import os
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
RENDER = os.path.join(os.path.dirname(HERE), "render.swift")

PAD = ('<path d="M256 262 C 300 262 322 300 346 334 C 370 368 372 410 338 424 C 306 438 284 420 256 420 '
       'C 228 420 206 438 174 424 C 140 410 142 368 166 334 C 190 300 212 262 256 262 Z"/>')
TOES = '''
<ellipse cx="132" cy="236" rx="34" ry="44" transform="rotate(-25 132 236)"/>
<ellipse cx="208" cy="160" rx="35" ry="47" transform="rotate(-12 208 160)"/>
<ellipse cx="304" cy="160" rx="35" ry="47" transform="rotate(12 304 160)"/>
<ellipse cx="380" cy="236" rx="34" ry="44" transform="rotate(25 380 236)"/>'''
PAW = PAD + TOES


def clay(fid, shade, shade_op, light="#FFFFFF", light_op=0.8, blur=10, d=12):
    """Soft clay: inner shade lower-right, inner light upper-left."""
    return f'''<filter id="{fid}" x="-15%" y="-15%" width="130%" height="130%" color-interpolation-filters="sRGB">
  <feGaussianBlur in="SourceAlpha" stdDeviation="{blur}" result="b"/>
  <feOffset in="b" dx="{-d / 2}" dy="{-d}" result="o1"/>
  <feComposite in="SourceAlpha" in2="o1" operator="arithmetic" k2="1" k3="-1" result="rimLow"/>
  <feFlood flood-color="{shade}" flood-opacity="{shade_op}"/>
  <feComposite in2="rimLow" operator="in" result="shade"/>
  <feOffset in="b" dx="{d / 2.4}" dy="{d * 0.85}" result="o2"/>
  <feComposite in="SourceAlpha" in2="o2" operator="arithmetic" k2="1" k3="-1" result="rimHigh"/>
  <feFlood flood-color="{light}" flood-opacity="{light_op}"/>
  <feComposite in2="rimHigh" operator="in" result="light"/>
  <feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="shade"/><feMergeNode in="light"/></feMerge>
</filter>'''


def shadow(fid, color, opacity, dy=22, blur=20):
    return f'''<filter id="{fid}" x="-40%" y="-40%" width="180%" height="190%">
  <feGaussianBlur in="SourceAlpha" stdDeviation="{blur}"/>
  <feOffset dy="{dy}" result="o"/>
  <feFlood flood-color="{color}" flood-opacity="{opacity}"/>
  <feComposite in2="o" operator="in"/>
</filter>'''


COMMON = f'''
<linearGradient id="cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF9F3"/><stop offset="1" stop-color="#FBE9DC"/></linearGradient>
<linearGradient id="coral" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF9579"/><stop offset="1" stop-color="#EF6447"/></linearGradient>
<linearGradient id="paper" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#FBF5F0"/></linearGradient>
{clay("clayCoral", "#B23C26", 0.55, "#FFD9CC", 0.85)}
{clay("clayWhite", "#D9C4B6", 0.75, "#FFFFFF", 1)}
{shadow("shSoft", "#C0573B", 0.26)}
{shadow("shSmall", "#B8402A", 0.22, dy=8, blur=8)}
'''


def svg(defs, body):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="1024" height="1024">'
            f"<defs>{COMMON}{defs}</defs>"
            f'<rect width="512" height="512" rx="112" fill="url(#cream)"/>{body}</svg>')


V = {}

# V1 — Paw-calendar: the main pad is a little calendar page (white, coral cap),
# the toes are coral. One symmetric object.
SQUARE = '<rect x="148" y="252" width="216" height="210" rx="60"/>'
TOES_V1 = '''
<ellipse cx="122" cy="222" rx="34" ry="44" transform="rotate(-25 122 222)"/>
<ellipse cx="204" cy="148" rx="35" ry="47" transform="rotate(-12 204 148)"/>
<ellipse cx="308" cy="148" rx="35" ry="47" transform="rotate(12 308 148)"/>
<ellipse cx="390" cy="222" rx="34" ry="44" transform="rotate(25 390 222)"/>'''
RINGS = '<rect x="204" y="232" width="17" height="38" rx="8.5"/><rect x="291" y="232" width="17" height="38" rx="8.5"/>'
V["v1-paw-calendar"] = svg(f'''
<clipPath id="sqClip">{SQUARE}</clipPath>''', f'''
<g transform="translate(256 260) scale(0.86) translate(-256 -280)">
  <g filter="url(#shSoft)">{TOES_V1}{SQUARE}</g>
  <g fill="url(#coral)" filter="url(#clayCoral)">{TOES_V1}</g>
  <g fill="url(#paper)" filter="url(#clayWhite)">{SQUARE}</g>
  <g filter="url(#clayCoral)"><g clip-path="url(#sqClip)"><rect x="140" y="244" width="232" height="70" fill="url(#coral)"/></g></g>
  <g fill="#FFFFFF" filter="url(#clayWhite)">{RINGS}</g>
  <g fill="#EADFD6">
    <circle cx="210" cy="356" r="10"/><circle cx="256" cy="356" r="10"/><circle cx="302" cy="356" r="10"/>
    <circle cx="210" cy="406" r="10"/><circle cx="302" cy="406" r="10"/>
  </g>
  <circle cx="256" cy="406" r="14" fill="#F06A4D"/>
</g>''')

# V2 — Day tile: a soft white tile with a coral cap and a coral paw, centred.
V["v2-day-tile"] = svg('''
<clipPath id="tileClip"><rect x="116" y="118" width="280" height="280" rx="78"/></clipPath>''', f'''
<g filter="url(#shSoft)"><rect x="116" y="118" width="280" height="280" rx="78"/></g>
<rect x="116" y="118" width="280" height="280" rx="78" fill="url(#paper)" filter="url(#clayWhite)"/>
<g filter="url(#clayCoral)"><g clip-path="url(#tileClip)"><rect x="110" y="110" width="300" height="74" fill="url(#coral)"/></g></g>
<g transform="translate(256 300) scale(0.42) translate(-256 -272)">
  <g filter="url(#shSmall)">{PAW}</g>
  <g fill="url(#coral)" filter="url(#clayCoral)">{PAW}</g>
</g>''')

pngs = {}
for name, content in V.items():
    path = os.path.join(HERE, f"{name}.svg")
    open(path, "w").write(content)
    png = os.path.join(HERE, f"{name}.png")
    subprocess.run(["swift", RENDER, path, png, "512"], check=True)
    pngs[name] = png
    print("wrote", os.path.basename(png))

labels = ["V1 · Paw-calendar", "V2 · Day tile"]
cells = []
for i, (name, label) in enumerate(zip(V, labels)):
    x = 40 + i * 492
    data = base64.b64encode(open(pngs[name], "rb").read()).decode()
    cells.append(f'<image x="{x + 46}" y="40" width="360" height="360" href="data:image/png;base64,{data}"/>'
                 f'<text x="{x + 226}" y="450" text-anchor="middle" font-family="-apple-system, Helvetica" '
                 f'font-size="30" font-weight="600" fill="#333">{label}</text>')
sheet = ('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">'
         '<rect width="1024" height="1024" fill="#F5F5F7"/>'
         '<g transform="translate(0 262)">' + "".join(cells) + "</g></svg>")
open(os.path.join(HERE, "balanced-sheet.svg"), "w").write(sheet)
subprocess.run(["swift", RENDER, os.path.join(HERE, "balanced-sheet.svg"),
                os.path.join(HERE, "balanced-concepts.png"), "1024"], check=True)
print("wrote balanced-concepts.png")
