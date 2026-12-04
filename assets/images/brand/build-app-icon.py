"""Builds the app icons from lappka-app-icon-2026-12.svg (a calendar page with a paw). The splash is not built here.

Usage: python3 assets/images/brand/build-app-icon.py  (macOS; renders with render.swift via WebKit)

This replaces the icon outputs of build-icons.py; running that older script would bring the previous icons back.
"""
import os
import re
import subprocess
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
IMAGES = os.path.dirname(HERE)
ASSETS = os.path.dirname(IMAGES)
SIZE = 1029                      # the source's canvas
HEADER = 270                     # height of the calendar's top band

src = open(os.path.join(HERE, "lappka-app-icon-2026-12.svg")).read()
paths = re.findall(r"<path [^>]*/>", src)
cream = re.search(r'fill="([^"]+)"', paths[0])[1]
sand = re.search(r'fill="([^"]+)"', paths[1])[1]
paw = "".join(paths[2:])


def svg(body, view=f"0 0 {SIZE} {SIZE}"):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view}">{body}</svg>'


# Square corners: iOS and the stores round the icon themselves.
page = f'<rect width="{SIZE}" height="{SIZE}" fill="{cream}"/><rect width="{SIZE}" height="{HEADER}" fill="{sand}"/>'

# Android shows only the middle 72 of 108 units, so the layers are drawn with that margin around the icon.
pad = SIZE / 4
wide = f"{-pad} {-pad} {SIZE + 2 * pad} {SIZE + 2 * pad}"
android_page = (f'<rect x="{-pad}" y="{-pad}" width="{SIZE + 2 * pad}" height="{SIZE + 2 * pad}" fill="{cream}"/>'
                f'<rect x="{-pad}" y="{-pad}" width="{SIZE + 2 * pad}" height="{HEADER + pad}" fill="{sand}"/>')

# name: (svg, output, pixels, must have no transparency)
outputs = [
    (svg(page + paw), os.path.join(IMAGES, "icon.png"), 1024, True),
    (svg(page), os.path.join(ASSETS, "expo.icon", "Assets", "background.png"), 1024, True),
    (svg(paw), os.path.join(ASSETS, "expo.icon", "Assets", "lappka-paw.png"), 1024, False),
    (svg(android_page, wide), os.path.join(IMAGES, "android-icon-background.png"), 512, True),
    (svg(paw, wide), os.path.join(IMAGES, "android-icon-foreground.png"), 512, False),
    (svg(paw.replace('fill="#4B2D05"', 'fill="#FFFFFF"'), wide), os.path.join(IMAGES, "android-icon-monochrome.png"), 432, False),
    (src, os.path.join(IMAGES, "favicon.png"), 48, False),
]

# App Store icons may not carry an alpha channel, even a fully solid one.
FLATTEN = """
import AppKit
let url = URL(fileURLWithPath: CommandLine.arguments[1])
let img = CGImageSourceCreateImageAtIndex(CGImageSourceCreateWithURL(url as CFURL, nil)!, 0, nil)!
let ctx = CGContext(data: nil, width: img.width, height: img.height, bitsPerComponent: 8, bytesPerRow: 0,
    space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
ctx.draw(img, in: CGRect(x: 0, y: 0, width: img.width, height: img.height))
let out = CGImageDestinationCreateWithURL(url as CFURL, "public.png" as CFString, 1, nil)!
CGImageDestinationAddImage(out, ctx.makeImage()!, nil)
if !CGImageDestinationFinalize(out) { exit(1) }
"""

with tempfile.TemporaryDirectory() as tmp:
    flatten = os.path.join(tmp, "flatten.swift")
    open(flatten, "w").write(FLATTEN)
    for index, (content, png, size, solid) in enumerate(outputs):
        path = os.path.join(tmp, f"{index}.svg")
        # render.swift sizes the root element itself, so it must carry no width or height of its own.
        open(path, "w").write(re.sub(r'<svg width="\d+" height="\d+"', "<svg", content))
        subprocess.run(["swift", os.path.join(HERE, "render.swift"), path, png, str(size)], check=True)
        if solid:
            subprocess.run(["swift", flatten, png], check=True)
        print("wrote", os.path.relpath(png, ASSETS))
