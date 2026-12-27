"""Chroma-key a flat magenta (#FF00FF) background to transparency and trim to the sprite.
Usage: python3 art/keyout.py <raw.png> <out.png>
"""
import sys
from PIL import Image

src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert('RGBA')
px = im.load()
w, h = im.size
for y in range(h):
    for x in range(w):
        r, g, b, a = px[x, y]
        # distance from pure magenta, with a soft edge so anti-aliased fringes fade out
        d = ((255 - r) ** 2 + g ** 2 + (255 - b) ** 2) ** 0.5
        if d < 60:
            px[x, y] = (r, g, b, 0)
        elif d < 140:
            k = (d - 60) / 80
            px[x, y] = (r, g, b, int(255 * k))
bbox = im.getbbox()
if bbox:
    pad = 8
    bbox = (max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(w, bbox[2] + pad), min(h, bbox[3] + pad))
    im = im.crop(bbox)
im.save(dst, optimize=True)
print(dst, im.size)
