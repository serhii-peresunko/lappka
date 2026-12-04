"""Builds every app icon size from the Figma logo (lappka-logo-figma.svg).

Usage: python3 assets/images/brand/build-icons.py  (macOS; renders with render.swift via WebKit)

Outputs:
  images/icon.png                     1024, full-bleed square (stores/OS round the corners)
  images/android-icon-foreground.png  512, paw + calendar inside the adaptive-icon safe zone
  images/android-icon-background.png  512, cream gradient
  images/android-icon-monochrome.png  432, white silhouette for themed icons
  images/splash-icon.png              512, paw + calendar on transparent
  expo.icon/Assets/lappka-paw.png     1024, iOS foreground layer
  expo.icon/Assets/background.png     1024, iOS background layer
  images/favicon.png                  48, rounded logo
"""
import os
import re
import subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
IMAGES = os.path.dirname(HERE)
ASSETS = os.path.dirname(IMAGES)
RENDER = os.path.join(HERE, "render.swift")
OUT_SVG = os.path.join(HERE, "variants")
os.makedirs(OUT_SVG, exist_ok=True)

SIZE = 2584                      # Figma canvas
ART_CX, ART_CY = 1292, 1300      # centre of the toes + calendar artwork

src = open(os.path.join(HERE, "lappka-logo-figma.svg")).read()

# The rounded background is the first <path>, filled with the cream gradient.
bg_path = re.search(r'<path d="M2018\.75 0H565\.25[^>]*/>', src).group(0)
bg_id = re.search(r'fill="url\(#([^)]+)\)"', bg_path).group(1)
bg_gradient = re.search(r'<linearGradient id="%s".*?</linearGradient>' % bg_id, src, re.S).group(0)
full_bleed = src.replace(bg_path, f'<rect width="{SIZE}" height="{SIZE}" fill="url(#{bg_id})"/>')
foreground = src.replace(bg_path, "")


def place(inner, scale=1.0, cx=SIZE / 2, cy=SIZE / 2):
    """Nest an SVG (with its own 2584 viewBox) scaled about (cx, cy) onto a 2584 canvas."""
    w = SIZE * scale
    x, y = SIZE / 2 - cx * scale, SIZE / 2 - cy * scale
    inner = re.sub(r'<svg width="\d+" height="\d+"',
                   f'<svg x="{x:.1f}" y="{y:.1f}" width="{w:.1f}" height="{w:.1f}"', inner, count=1)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">{inner}</svg>'


# Monochrome: the mark (the calendar with its day dots cut out, and the four toes) as one white silhouette.
mark = re.search(r'<g filter="url\(#filter0[^"]*\)">(.*?)</g>', src, re.S).group(1)
silhouette = "".join(p + "/>" for p in re.findall(r'<path d="[^"]*"', mark))
mono = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">'
        f'<g fill="#FFFFFF" transform="translate({SIZE / 2} {SIZE / 2}) scale(0.66) translate({-ART_CX} {-ART_CY})">'
        f"{silhouette}</g></svg>")

background = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {SIZE} {SIZE}">'
              f"<defs>{bg_gradient}</defs>"
              f'<rect width="{SIZE}" height="{SIZE}" fill="url(#{bg_id})"/></svg>')

variants = {
    # name: (svg, png path, size)
    "icon": (full_bleed, os.path.join(IMAGES, "icon.png"), 1024),
    "android-foreground": (place(foreground, 0.7, ART_CX, ART_CY),
                           os.path.join(IMAGES, "android-icon-foreground.png"), 512),
    "android-background": (background, os.path.join(IMAGES, "android-icon-background.png"), 512),
    "android-monochrome": (mono, os.path.join(IMAGES, "android-icon-monochrome.png"), 432),
    "splash": (place(foreground, 1.1, ART_CX, ART_CY), os.path.join(IMAGES, "splash-icon.png"), 512),
    "ios-layer": (foreground, os.path.join(ASSETS, "expo.icon", "Assets", "lappka-paw.png"), 1024),
    "ios-background": (background, os.path.join(ASSETS, "expo.icon", "Assets", "background.png"), 1024),
    "favicon": (src, os.path.join(IMAGES, "favicon.png"), 48),
}

for name, (content, png, size) in variants.items():
    path = os.path.join(OUT_SVG, f"{name}.svg")
    open(path, "w").write(content)
    subprocess.run(["swift", RENDER, path, png, str(size)], check=True)
    print("wrote", os.path.relpath(png, ASSETS))
