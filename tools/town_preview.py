"""Compose a rendered town (town.json + layers) into one picture the way src/scenes/townBackdrop.ts draws it.

  python -I tools/town_preview.py <dir> <out.png> [day|night]
"""
import json, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

d, out, night = sys.argv[1], sys.argv[2], sys.argv[3:] == ['night']
m = json.load(open(f'{d}/town.json', encoding='utf-8'))
W, H = m['size']
top, low, tint = ((0x2d, 0x37, 0x68), (0x8b, 0x5d, 0x78), (0x9a, 0x8a, 0xa8)) if night else ((0x9f, 0xc6, 0xd6), (0xf5, 0xdd, 0xb0), (255, 255, 255))
load = lambda n: Image.open(f'{d}/{n}').convert('RGBA')


def tinted(im):
    if tint == (255, 255, 255):
        return im
    r, g, b, a = im.split()
    return Image.merge('RGBA', [c.point(lambda v, t=t: v * t // 255) for c, t in zip((r, g, b), tint)] + [a])


def ramp(h, stops):
    im = Image.new('L', (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        for (a, va), (b, vb) in zip(stops, stops[1:]):
            if a <= t <= b:
                im.putpixel((0, y), int(va + (vb - va) * (t - a) / (b - a)))
    return im


sh = m['sky']['h']
sky = Image.merge('RGB', [ramp(sh, [(0, a), (1, b)]).resize((W, sh)) for a, b in zip(top, low)])
paper = load(m['sky']['image']).convert('RGB')
sky.paste(ImageChops.multiply(sky.crop((0, 0, *paper.size)), paper), (m['sky']['x'], m['sky']['y']))
im = Image.new('RGBA', (W, H), (*low, 255))
im.paste(sky, (0, 0))
for i, (x, y, s) in enumerate(((260, 90, 1.0), (740, 60, 0.8), (1390, 120, 1.05), (1240, 50, 0.7))):
    c = tinted(load(m['clouds'][i]['image']))
    im.alpha_composite(c.resize((int(c.width * s), int(c.height * s))), (x, y))
im.alpha_composite(tinted(load(m['far'])).filter(ImageFilter.GaussianBlur(1.3)))
im.alpha_composite(tinted(load(m['background'])))
air = tuple(int(v + (255 - v) * (0 if night else 0.35)) for v in low)


def haze(t, b, k):
    a = ramp(b - t, [(0, 0), (0.35, int(153 * k)), (0.78, int(255 * k)), (1, 0)]).resize((W, b - t))
    band = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    band.paste(Image.merge('RGBA', [Image.new('L', a.size, v) for v in air] + [a]).crop((0, max(0, -t), W, b - t)), (0, max(0, t)))
    im.alpha_composite(band)


rows, r = [(600, (-250, 640, 0.3)), (800, (160, 790, 0.16)), (9999, None)], 0
for b in m['buildings']:
    while b['y'] + b['h'] > rows[r][0]:
        haze(*rows[r][1])
        r += 1
    s = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    cx, cy, w, h = b['x'] + b['w'] / 2 + 10, b['y'] + b['h'] - 10, b['w'] * 0.95, 20 + r * 9
    ImageDraw.Draw(s).ellipse((cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), fill=(40, 24, 16, 110))
    im.alpha_composite(s.filter(ImageFilter.GaussianBlur(9)))
    im.alpha_composite(tinted(load(b['image'])), (b['x'], b['y']))
if night:
    im.alpha_composite(load(m['lights']))
f = load(m['flame']['image'])
for q in m['flames']:
    if q['always'] or night:
        g = f.resize((max(1, int(f.width * q['s'])), max(1, int(f.height * q['s']))))
        im.alpha_composite(g, (max(0, int(q['x'] - g.width * m['flame']['ax'])), max(0, int(q['y'] - g.height * m['flame']['ay']))))
im.convert('RGB').save(out)
