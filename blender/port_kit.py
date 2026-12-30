"""Paper building kit of the medieval port: materials, shapes, walls, roofs, ships, greenery.

Everything is drawn in screen px of the 1920x1080 frame (x right, y DOWN). `at(x, y, s)` moves the origin, so a building
is written once around (0, 0) = the middle of its doorstep and can stand anywhere in any size.
Sheets are stacked by themselves: `poly` finds what already lies under the new sheet and puts it right on top, so
nothing floats and no two sheets share a plane. Inside `flat()` the sheets are laid side by side on one level.
"""
import bpy, math, os, random, sys
from contextlib import contextmanager
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_lib as sl  # noqa: E402
pc = sl.pc

W, H, K = 1920, 1080, 50.0
BEVEL = 0.012
rnd = random.Random(29)


def reseed(n):
    rnd.seed(n)


def paper(name, color, fiber='washi', scale=0.18):
    return sl.tex_paper(name, color, fiber, 0.85, scale=scale)


def board(name, color, scale=0.2):
    return sl.tex_board(name, 'brown', tint=color, tint_k=0.9, scale=scale, nrm=0.5)


def fam(name, *colors, fiber='washi', scale=0.3):
    return [paper(f'{name}{i}', c, fiber, scale) for i, c in enumerate(colors)]


def glow(name, color, k):
    return bpy.data.materials.get(name) or pc.glow_mat(name, color, k)


# setup() clears the file, so it has to run before the first material is made
SAMPLES = int(os.environ.get('PORT_SAMPLES', '24'))
sc = sl.setup(samples=SAMPLES, world='#f4ecdf', world_strength=0.6, sun_strength=3.0)

# ------------------------------------------------------------------ palette
SEA = fam('sea', '#5f9fae', '#4f91a3', '#418297', '#35728a', fiber='water', scale=0.12)
FOAM = paper('foam', '#dcecea', 'white')
FAR = fam('far', '#b9c2ab', '#a3b194', '#8fa27d', fiber='water', scale=0.12)
CLIFF = fam('cliff', '#a39a8c', '#8d8478', '#b7ad9c')
GRASS = fam('grass', '#86a354', '#739247', '#9bb566', '#5f7f3c')
LEAF = fam('leaf', '#58803d', '#466b31', '#6f9549', '#83a657')
FIR = fam('fir', '#3f6340', '#335235', '#527a4c')
AUT = fam('aut', '#c98a3a', '#b5702c', '#d9a24d')
FLOWERS = fam('flower', '#d9573f', '#f2b8a7', '#f1c94f', '#fbf6ec', '#8f76b8', fiber='white')
STONE = fam('stone', '#b9b1a2', '#a89f90', '#c8c0b0', '#978e81')
STONE_D = paper('stone_d', '#7f776d')
STONE_W = fam('stonew', '#d9cdb4', '#cbbda2', '#e4dac4', '#bdae93')
PLASTER = {k: paper('pl_' + k, c) for k, c in dict(cream='#f3e6c9', white='#f7f1e3', ochre='#e6b566', rose='#dc9d80', blue='#a9bfc4', green='#b5bf90', red='#b65640').items()}
BRICK = fam('brick', '#b05c40', '#9e4e36', '#c06c4c', '#8c432f')
BEAM, BEAM_D, BEAM_L = board('beam', '#5b3a28'), board('beam_d', '#3f281d'), board('beam_l', '#7c5335')
PLANK = [board(f'plank{i}', c) for i, c in enumerate(('#a87a4c', '#95693f', '#b98a5a'))]
RED_ROOF = fam('roofr', '#b8502f', '#a54427', '#c9623b', '#94391f')
BLUE_ROOF = fam('roofb', '#4f6c85', '#435d75', '#5e7d96', '#384f65')
PLUM_ROOF = fam('roofp', '#6b4a7d', '#5b3d6c', '#7d5a90', '#4d325c')
MOSS_ROOF = fam('roofm', '#8a7347', '#786238', '#9c8455', '#6b7340')
GREEN_ROOF = fam('roofg', '#4e7a68', '#416959', '#5f8d79', '#365a4c')
COBBLE_BASE = paper('cob_base', '#93897b')
COBBLE = fam('cob', '#aea594', '#a69c8c', '#b6ac9a', '#a1978a', '#b2a48e')
ROAD_BASE = paper('road_base', '#8d7f69')
ROAD = fam('road', '#cdbd9d', '#c0af8f', '#d8caad', '#b6a587')
RED, RED_D, CREAM, WHITE = paper('red', '#ab2f25'), paper('red_d', '#84231c'), paper('cream', '#f3e3c2'), paper('white', '#f8f3e8', 'white')
NAVY, TEAL, PURPLE, YELLOW = paper('navy', '#2f4f7c'), paper('teal', '#2f8f86'), paper('purple', '#6d3f8f'), paper('yellow', '#e3b23c')
INK, DARK, ROPE = paper('ink', '#1f1a2e', 'water'), paper('dark', '#33231f'), paper('rope', '#c7a873')
STRAW, LEATHER, GLASS = paper('straw', '#d9b25a'), paper('leather', '#8a5436'), paper('glass', '#8fb3b5', 'water')
GOLD = sl.foil('gold', '#e2b64a', metal=0.65, rough=0.3, emit=0.3)
STEEL = sl.foil('steel', '#c3c9d1', metal=0.7, rough=0.35, emit=0.18)
IRON = sl.foil('iron', '#5a5d66', metal=0.6, rough=0.45, emit=0.12)
BRONZE = sl.foil('bronze', '#b9783e', metal=0.65, rough=0.38, emit=0.2)
LAMP, MAGIC = glow('lamp', '#ffbe55', 1.15), glow('magic', '#69e6d2', 1.15)
EMBER = glow('ember', '#ff7a1a', 1.5)
LIGHT_OFF = {LAMP.name: paper('lamp_off', '#6d5748'), MAGIC.name: paper('magic_off', '#3f8c85')}

# ------------------------------------------------------------------ where the next sheets go
coll, key = None, None
ox, oy, os_ = 0.0, 0.0, 1.0
CELL = 2.0
GW, GH, PAD = int((W + 400) / CELL), int((H + 400) / CELL), 200
hm = None                                         # height already stacked, per collection
read = None                                       # what a sheet looks at: hm, or a frozen copy inside flat()
FLAMES, CHIMNEYS, FLAGS = [], [], []


def start(k):
    global coll, key, hm, read, ox, oy, os_
    coll, key = sl.new_coll(k), k
    hm = np.zeros((GH, GW), np.float32)
    read, ox, oy, os_ = hm, 0.0, 0.0, 1.0
    return coll


@contextmanager
def at(x, y, s=1.0):
    global ox, oy, os_
    keep = ox, oy, os_
    ox, oy, os_ = ox + x * os_, oy + y * os_, os_ * s
    yield
    ox, oy, os_ = keep


@contextmanager
def flat():
    global read
    keep, read = read, hm.copy()
    yield
    read = keep


def cells(pts, holes):
    """grid cells under a polygon: those whose middle is inside, plus a trail along the edges for thin sheets"""
    a = (np.array(pts) + PAD) / CELL
    x0, y0 = np.maximum(np.floor(a.min(0)).astype(int), 0)
    x1, y1 = np.minimum(np.ceil(a.max(0)).astype(int) + 1, (GW, GH))
    if x1 <= x0 or y1 <= y0:
        return None
    X, Y = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
    m = np.zeros(X.shape, bool)
    for ring in [a] + [(np.array(q) + PAD) / CELL for q in holes]:
        for p, q in zip(ring, np.roll(ring, -1, 0)):
            if p[1] == q[1]:
                continue
            m ^= ((p[1] > Y) != (q[1] > Y)) & (X < (q[0] - p[0]) * (Y - p[1]) / (q[1] - p[1]) + p[0])
    if m.sum() < 12:
        c = a.mean(0)
        for p, q in zip(a, np.roll(a, -1, 0)):
            n = int(max(abs(q - p).max(), 1)) + 1
            for t in np.linspace(0, 1, n):
                e = p + (q - p) * t
                e = e + (c - e) * 0.15
                i, j = int(e[1]) - y0, int(e[0]) - x0
                if 0 <= i < m.shape[0] and 0 <= j < m.shape[1]:
                    m[i, j] = True
    return (slice(y0, y1), slice(x0, x1)), m


def poly(pts, mat, h=0.06, holes=(), lift=0.0):
    f = lambda q: [(ox + x * os_, oy + y * os_) for x, y in q]
    pts, holes = f(pts), [f(q) for q in holes]
    hit = cells(pts, holes)
    if hit is None or not hit[1].any():
        return None
    where, m = hit
    z = float(read[where][m].max()) + 0.006 + lift
    top = z + h + 2 * BEVEL / pc.ZK
    sub = hm[where]
    sub[m] = np.maximum(sub[m], top)
    u = lambda q: [((x - W / 2) / K, (H / 2 - y) / K) for x, y in q]
    return pc.layer(u(pts), mat, h=h, z=z + BEVEL / pc.ZK, holes=[u(q) for q in holes], name='l', bevel=BEVEL, coll=coll)


# ------------------------------------------------------------------ shapes
def box(x0, y0, x1, y1, r=0.0):
    r = min(r, (x1 - x0) / 2, (y1 - y0) / 2)
    if r <= 0:
        return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
    out = []
    for cx, cy, a0 in ((x1 - r, y1 - r, 0), (x0 + r, y1 - r, 90), (x0 + r, y0 + r, 180), (x1 - r, y0 + r, 270)):
        out += [(cx + r * math.cos(math.radians(a0 + i * 22.5)), cy + r * math.sin(math.radians(a0 + i * 22.5))) for i in range(5)]
    return out


def B(x0, y0, x1, y1, mat, h=0.06, r=0.0, holes=()):
    return poly(box(x0, y0, x1, y1, r), mat, h, holes)


def ell(cx, cy, rx, ry, n=28):
    return [(cx + rx * math.cos(i / n * math.tau), cy + ry * math.sin(i / n * math.tau)) for i in range(n)]


def E(cx, cy, rx, ry, mat, h=0.05, n=24):
    return poly(ell(cx, cy, rx, ry, n), mat, h)


def L(x0, y0, x1, y1, w, mat, h=0.05):
    """a straight strip (beam, rope, pole)"""
    d = math.hypot(x1 - x0, y1 - y0) or 1
    nx, ny = -(y1 - y0) / d * w / 2, (x1 - x0) / d * w / 2
    return poly([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)], mat, h)


def arch(cx, top, bottom, w, pointed=False, n=12):
    r = w / 2
    if pointed:                                   # two arcs of radius w meeting in a point
        rise = r * math.sqrt(3)
        left = [(cx + r - w * math.cos(math.radians(60 * i / n)), top + rise - w * math.sin(math.radians(60 * i / n))) for i in range(n + 1)]
        return [(cx - r, bottom), *left, *[(2 * cx - x, y) for x, y in reversed(left[:-1])], (cx + r, bottom)]
    return [(cx - r, bottom), *[(cx - r * math.cos(math.pi * i / n), top + r - r * math.sin(math.pi * i / n)) for i in range(n + 1)], (cx + r, bottom)]


def A(cx, top, bottom, w, mat, h=0.05, pointed=False):
    return poly(arch(cx, top, bottom, w, pointed), mat, h)


def star(x, y, r, mat, n=4, k=0.38):
    return poly([(x + (r if i % 2 == 0 else r * k) * math.sin(math.pi * i / n), y - (r if i % 2 == 0 else r * k) * math.cos(math.pi * i / n)) for i in range(2 * n)], mat, 0.03)


def flame(x, y, s=1.0, always=False):
    FLAMES.append(dict(layer=key, x=round(ox + x * os_, 1), y=round(oy + y * os_, 1), s=round(s * os_, 2), always=always))


def flag_cloth(x, y, kind, mat, s=1.0):
    """the cloth of a flag, hoist at (x, y), flying right; `kind`: swallow | pennant"""
    with at(x, y, s):
        if kind == 'swallow':
            poly([(0, -13), (24, -11), (50, -13), (38, 0), (50, 13), (24, 13), (0, 13)], mat, 0.04)
        else:
            poly([(0, -13), (50, 0), (0, 13)], mat, 0.04)


def flag(x, y, kind, mat, s=1.0):
    """a flag the game waves; far away ones are simply drawn"""
    if key == 'far':
        flag_cloth(x, y, kind, mat, s)
    else:
        FLAGS.append(dict(layer=key, image=f"town_flag_{kind}_{'red' if mat is RED else 'navy'}.png",
                          x=round(ox + x * os_, 1), y=round(oy + y * os_, 1), s=round(s * os_, 3)))


# ------------------------------------------------------------------ walls, windows, doors
def masonry(pts_box, base, stones, course=16, wide=(22, 40), keep=0.6, skip=()):
    """scattered dressed stones over a wall sheet, laid side by side"""
    x0, y0, x1, y1 = pts_box
    with flat():
        y, row = y0 + 3, 0
        while y + course - 3 <= y1:
            x = x0 + 3 - (row % 2) * wide[0] * 0.5
            while x < x1 - 4:
                w = rnd.uniform(*wide)
                a, b = max(x, x0 + 3), min(x + w - 3.5, x1 - 3)
                if b - a > 7 and rnd.random() < keep and not any(a < s[2] and b > s[0] and y < s[3] and y + course > s[1] for s in skip):
                    B(a, y, b, y + course - 3.5, rnd.choice(stones), 0.025, 2.5)
                x += w
            y += course
            row += 1


def wall(x0, y0, x1, y1, mats=None, h=0.14, skip=(), course=16, keep=0.55):
    mats = mats or STONE
    B(x0, y0, x1, y1, mats[1], h, 1.5)
    masonry((x0, y0, x1, y1), mats[1], [mats[0], mats[2], mats[0], mats[3]], course, keep=keep, skip=skip)


def crenels(x0, x1, y, mat, w=16, tall=14, gap=11):
    n = max(2, round((x1 - x0 + gap) / (w + gap)))
    step = (x1 - x0 + gap) / n
    with flat():
        for i in range(n):
            B(x0 + i * step, y - tall, x0 + i * step + step - gap, y + 3, mat, 0.12, 1.5)


def timber(x0, y0, x1, y1, plaster, posts=4, brace='x', w=8):
    """a half-timbered storey: plaster, sill and head beams, posts and braces"""
    B(x0, y0, x1, y1, plaster, 0.12)
    step = (x1 - x0 - w) / (posts - 1)
    with flat():
        for i in range(posts - 1):
            a, b = x0 + w + i * step, x0 + (i + 1) * step
            if brace == 'x' and i in (0, posts - 2):
                L(*((a, y1 - 5, b, y0 + 5) if i == 0 else (a, y0 + 5, b, y1 - 5)), w * 0.75, BEAM, 0.04)
            elif brace == 'k' and i % 2 == 0:
                L(a, (y0 + y1) / 2, (a + b) / 2, y1 - 3, w * 0.7, BEAM, 0.04)
                L(b, (y0 + y1) / 2, (a + b) / 2, y1 - 3, w * 0.7, BEAM, 0.04)
    with flat():
        for i in range(posts):
            B(x0 + i * step, y0, x0 + i * step + w, y1, BEAM, 0.05)
    for y in (y0, y1 - w):
        B(x0 - 3, y, x1 + 3, y + w, BEAM_D if y == y0 else BEAM, 0.05, 1.5)


def joists(x0, x1, y, step=20):
    """the ends of the floor beams under a jettied storey"""
    with flat():
        x = x0 + 4
        while x < x1 - 8:
            B(x, y, x + 8, y + 9, BEAM_D, 0.1, 1.5)
            x += step


def window(cx, cy, w, h, light=LAMP, frame=None, box_=False, arched=False):
    """leaded window with a wooden frame, no shutters"""
    f = frame or BEAM_L
    if arched:
        A(cx, cy - h / 2 - 5, cy + h / 2 + 4, w + 10, f, 0.07)
        A(cx, cy - h / 2, cy + h / 2, w, light, 0.02)
    else:
        B(cx - w / 2 - 5, cy - h / 2 - 5, cx + w / 2 + 5, cy + h / 2 + 5, f, 0.07, 2)
        B(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, light, 0.02)
    B(cx - 1.5, cy - h / 2 + 1, cx + 1.5, cy + h / 2, BEAM_D, 0.025)
    B(cx - w / 2, cy - 1.5, cx + w / 2, cy + 1.5, BEAM_D, 0.02)
    B(cx - w / 2 - 8, cy + h / 2 + 3, cx + w / 2 + 8, cy + h / 2 + 9, BEAM_L, 0.08, 1.5)
    if box_:
        for i in range(int(w // 7) + 1):
            E(cx - w / 2 + i * 7, cy + h / 2 + 1 + (i % 2) * 2, 6, 5, LEAF[i % 3], 0.03, 12)
        for i in range(int(w // 9) + 1):
            E(cx - w / 2 + 2 + i * 9, cy + h / 2 - 1 + (i % 2) * 3, 3, 3, FLOWERS[(i + box_) % 4], 0.03, 10)


def lancet(cx, top, bottom, w, light=LAMP, frame=None):
    A(cx, top - 6, bottom + 4, w + 11, frame or STONE_W[2], 0.07, True)
    A(cx, top, bottom, w, light, 0.02, True)
    B(cx - 1.2, top + 8, cx + 1.2, bottom, STONE_D, 0.02)


def door(cx, top, bottom, w, leaf=None, frame=None, pointed=False):
    A(cx, top - 9, bottom, w + 18, frame or STONE[2], 0.08, pointed)
    A(cx, top, bottom, w, leaf or PLANK[1], 0.04, pointed)
    with flat():
        for k in (-0.25, 0.0, 0.25):
            B(cx + k * w - 1.2, top + w * 0.45, cx + k * w + 1.2, bottom - 3, BEAM_D, 0.015)
    for y in (top + w * 0.62, bottom - 20):       # iron hinges
        poly([(cx - w / 2 + 2, y), (cx + w * 0.22, y + 2), (cx + w * 0.3, y + 3.5), (cx + w * 0.22, y + 5), (cx - w / 2 + 2, y + 7)], IRON, 0.02)
    E(cx + w * 0.3, (top + bottom) / 2 + 12, 4, 4, BRONZE, 0.05, 14)


# ------------------------------------------------------------------ roofs
def shingles(top, x0t, x1t, bottom, x0b, x1b, mats, row=13, tile=15):
    """rows of rounded shingles, the upper rows lying over the lower ones"""
    n = max(2, round((bottom - top) / row))
    row = (bottom - top) / n
    poly([(x0t, top), (x1t, top), (x1b, bottom), (x0b, bottom)], mats[3], 0.1)
    for i in range(n):
        yb = bottom - i * row + (2 if i == 0 else 0)
        k0, k1 = (yb - top) / (bottom - top), max(0.0, (yb - row - 5 - top) / (bottom - top))
        xl, xr = x0t + (x0b - x0t) * k0, x1t + (x1b - x1t) * k0
        ul, ur = x0t + (x0b - x0t) * k1, x1t + (x1b - x1t) * k1
        m = max(1, round((xr - xl) / tile))
        w = (xr - xl) / m
        pts = [(ul, top + (bottom - top) * k1), (ur, top + (bottom - top) * k1)]
        for j in range(m):                        # scalloped lower edge, right to left
            cx = xr - (j + 0.5) * w
            pts += [(cx + w / 2 * math.cos(a), yb - 4 + 5.5 * math.sin(a)) for a in (0.0, 0.6, 1.2, math.pi / 2, 1.94, 2.54)]
        pts += [(xl, yb - 4)]
        poly(pts, mats[i % 3 if i % 5 else 1], 0.02)
        with flat():                              # single tiles of another batch
            for j in range(m):
                if rnd.random() < 0.13:
                    cx = xl + (j + 0.5) * w
                    poly([(cx - w / 2 + 1.5, yb - row + 2), (cx + w / 2 - 1.5, yb - row + 2), (cx + w / 2 - 1.5, yb - 4), (cx, yb + 1), (cx - w / 2 + 1.5, yb - 4)], rnd.choice(mats), 0.012)


def ridge(x0, x1, y, mat):
    B(x0 - 3, y - 6, x1 + 3, y + 4, mat, 0.09, 4)


def gable(cx, base, half, rise, plaster, trim=None, over=16, thick=13, beams=True, win=None, mats=None):
    """a steep street-side gable: plaster, beams, bargeboards and the edge of the tiles on both slopes"""
    t, m = trim or BEAM, mats or RED_ROOF
    poly([(cx - half, base), (cx, base - rise), (cx + half, base)], plaster, 0.12)
    if beams:
        with flat():
            for s in (-1, 1):
                L(cx + s * half * 0.14, base - rise * 0.42, cx + s * half * 0.52, base - 4, 6.5, BEAM, 0.04)
        B(cx - half * 0.62, base - rise * 0.38 - 4, cx + half * 0.62, base - rise * 0.38 + 4, BEAM, 0.045)
        B(cx - 4, base - rise * 0.96, cx + 4, base - rise * 0.38, BEAM, 0.04)
    if win:
        window(cx, base - rise * win[2] if len(win) > 2 else base - rise * 0.2, win[0], win[1])
    k = rise / half
    n = max(5, int(math.hypot(half, rise) / 15))
    for s in (-1, 1):
        ex, ey = cx + s * (half + over), base + over * k
        top = base - rise
        d = math.hypot(half, rise)
        nx, ny = s * rise / d, -half / d                                # out of the slope
        out = lambda x, y, a: (x + nx * a, y + ny * a)
        L(cx, top + 5, ex, ey + 5, thick * 0.8, t, 0.1)                  # bargeboard
        poly([out(cx, top, 0), out(ex, ey, 0), out(ex, ey, thick), out(cx, top, thick)], m[3], 0.12)
        with flat():                                                     # tile ends along the slope
            for i in range(n):
                a, b = (i + 0.06) / n, (i + 0.94) / n
                p, q = (cx + (ex - cx) * a, top + (ey - top) * a), (cx + (ex - cx) * b, top + (ey - top) * b)
                poly([out(*p, 2), out(*q, 0), out(*q, thick + 3), out(*p, thick)], m[i % 3], 0.04)
    poly([(cx - 9, base - rise + 1), (cx, base - rise - thick * 1.7), (cx + 9, base - rise + 1), (cx, base - rise + 14)], t, 0.1)


def cone(cx, base, half, rise, mats, pennon=None, lean=0.0, ball=True):
    """a turret roof with flared eaves"""
    n = max(4, round(rise / 13))
    tip = cx + lean
    prof = lambda t: half * (t ** 0.92) + (6 * max(0, (t - 0.85) / 0.15))
    poly([(tip - 1.5, base - rise), (tip + 1.5, base - rise), (cx + prof(1), base), (cx - prof(1), base)], mats[3], 0.1)
    for i in range(n):
        t1, t0 = 1 - i / n, max(0.0, 1 - (i + 1.35) / n)
        y1, y0 = base - rise * (1 - t1), base - rise * (1 - t0)
        c1, c0 = tip + (cx - tip) * t1, tip + (cx - tip) * t0
        w1, w0 = prof(t1), prof(t0) + 1
        m = max(2, round(2 * w1 / 14))
        w = 2 * w1 / m
        pts = [(c0 - w0, y0), (c0 + w0, y0)]
        for j in range(m):
            x = c1 + w1 - (j + 0.5) * w
            bow = 5 * (1 - ((x - c1) / w1) ** 2)
            pts += [(x + w / 2 * math.cos(a), y1 - 4 + bow + 4.5 * math.sin(a)) for a in (0.2, 0.9, math.pi / 2, 2.24, 2.94)]
        poly(pts, mats[i % 3], 0.02)
    if ball:
        B(tip - 2, base - rise - 16, tip + 2, base - rise + 6, IRON, 0.05)
        E(tip, base - rise - 1, 5.5, 5.5, GOLD, 0.07, 14)
    if pennon:
        L(tip, base - rise, tip, base - rise - 50, 3, BEAM_D, 0.05)
        flag(tip + 1, base - rise - 37, 'swallow', pennon)


# ------------------------------------------------------------------ small things
def sign(cx, cy, ground=None, r=30, arm=1):
    """a round board on an iron bracket; the emblem is drawn on it afterwards"""
    B(cx - r - 4 if arm > 0 else cx - r, cy - r - 24, cx + r if arm > 0 else cx + r + 4, cy - r - 19, IRON, 0.12, 2)
    for d in (-0.5, 0.5):
        B(cx + d * r - 1.2, cy - r - 20, cx + d * r + 1.2, cy - r * 0.7, IRON, 0.03)
    E(cx, cy, r + 6, r + 6, BEAM_D, 0.1, 32)
    E(cx, cy, r, r, ground or CREAM, 0.03, 32)


def lantern(x, y, s=1.0, post=0):
    """an iron lantern; `post` > 0 stands it on a post of that height. It is lit at night"""
    with at(x, y, s):
        if post:
            B(-3.5, 0, 3.5, post, BEAM_D, 0.08)
            B(-8, post - 8, 8, post, STONE[3], 0.08, 2)
        poly([(-9, 0), (9, 0), (12, -20), (-12, -20)], IRON, 0.07)
        poly([(-6, -3), (6, -3), (8.5, -18), (-8.5, -18)], LAMP, 0.02)
        B(-1, -19, 1, -2, IRON, 0.02)
        poly([(-14, -19), (14, -19), (4, -30), (-4, -30)], IRON, 0.07)
        E(0, -32, 3.5, 3.5, IRON, 0.04, 12)


def barrel(x, base, s=1.0, lying=False):
    with at(x, base, s):
        if lying:
            E(0, -17, 18, 17, PLANK[1], 0.14, 28)
            E(0, -17, 13.5, 12.5, PLANK[2], 0.03, 28)
            for d in (-5, 0, 5):
                B(d - 0.7, -28, d + 0.7, -6, BEAM, 0.01)
            return
        poly([(-13, 0), (-17, -14), (-17, -26), (-13, -40), (13, -40), (17, -26), (17, -14), (13, 0)], PLANK[0], 0.12)
        with flat():
            for d in (-8, 0, 8):
                B(d - 0.8, -39, d + 0.8, -1, BEAM_L, 0.012)
        for y, w in ((-34, 15), (-10, 16.5)):
            B(-w, y, w, y + 4.5, IRON, 0.03, 1)
        E(0, -40, 12.5, 3.5, PLANK[2], 0.03, 20)


def crate(x, base, s=1.0, fill=None):
    with at(x, base, s):
        B(-20, -32, 20, 0, PLANK[1], 0.12, 1.5)
        with flat():
            for y in (-31, -20.5, -10):
                B(-19, y, 19, y + 9, PLANK[(int(-y) // 10) % 3], 0.02, 1)
        L(-17, -3, 17, -29, 5, BEAM_L, 0.03)
        for d in (-18, 18):
            B(d - 3, -33, d + 3, 0, BEAM_L, 0.04, 1)
        if fill:
            for i in range(6):
                E(-14 + i * 5.6, -34 - (i % 2) * 3, 5, 5, fill[i % len(fill)], 0.04, 12)


def sack(x, base, s=1.0, mat=None):
    with at(x, base, s):
        poly([(-15, 0), (-18, -12), (-13, -26), (-5, -31), (-9, -38), (9, -38), (5, -31), (13, -26), (18, -12), (15, 0)], mat or ROPE, 0.12)
        B(-6, -33, 6, -29.5, BEAM, 0.03, 1)


def rope_coil(x, base, s=1.0):
    with at(x, base, s):
        for i in range(3):
            E(0, -4 - i * 5, 16 - i, 5, ROPE if i % 2 == 0 else LEATHER, 0.05, 20)
        E(0, -15, 7, 2.2, DARK, 0.02, 14)


def pot(x, base, s=1.0, flowers=True):
    with at(x, base, s):
        for i, (dx, dy, r) in enumerate(((-9, -28, 11), (9, -28, 11), (0, -37, 13))):
            E(dx, dy, r, r * 0.85, LEAF[i], 0.05, 16)
        if flowers:
            for dx, dy in ((-10, -31), (3, -42), (10, -29), (-2, -28)):
                E(dx, dy, 3.6, 3.6, FLOWERS[abs(dx) % 3], 0.03, 10)
        poly([(-14, -20), (14, -20), (10, 0), (-10, 0)], RED_ROOF[0], 0.1)
        B(-16, -23, 16, -17, RED_ROOF[1], 0.05, 1.5)


def bush(x, y, r, flowers=0):
    for i, (dx, dy, k) in enumerate(((-0.75, 0.1, 0.62), (0.75, 0.1, 0.66), (-0.3, -0.3, 0.72), (0.35, -0.25, 0.7))):
        E(x + dx * r, y + dy * r - r * 0.4, r * k, r * k * 0.8, LEAF[i % 3], 0.05, 18)
    for _ in range(flowers):
        E(x + rnd.uniform(-0.9, 0.9) * r, y - r * rnd.uniform(0.15, 0.85), 3.4, 3.4, rnd.choice(FLOWERS), 0.025, 10)


def tree(x, base, s=1.0, mats=None):
    m = mats or LEAF
    with at(x, base, s):
        poly([(-8, 0), (-4, -40), (-16, -66), (-10, -70), (0, -50), (10, -74), (16, -70), (5, -40), (9, 0)], BEAM_L, 0.09)
        for i, (dx, dy, r) in enumerate(((-34, -76, 25), (34, -78, 26), (0, -72, 27), (-20, -104, 27), (22, -106, 28), (0, -128, 25))):
            pts = [(dx + (r + (3 if j % 2 else -1)) * math.cos(j / 22 * math.tau), dy + (r + (3 if j % 2 else -1)) * 0.86 * math.sin(j / 22 * math.tau)) for j in range(22)]
            poly(pts, m[i % 3], 0.06)
        for _ in range(9):
            E(rnd.uniform(-40, 40), rnd.uniform(-125, -75), 5, 3.4, m[-1], 0.02, 10)


def fir(x, base, s=1.0):
    with at(x, base, s):
        B(-4, -14, 4, 0, BEAM_L, 0.06)
        for i in range(5):
            w, y = 34 - i * 6, -10 - i * 21
            pts = [(-w * 0.3, y - 34), (w * 0.3, y - 34)] if i < 4 else [(0, y - 38)]
            pts += [(w * (1 - j / 3), y + (4 if j % 2 else -2)) for j in range(7)]
            poly(pts, FIR[i % 3], 0.06)


def ivy(x0, y0, x1, y1, n=16):
    for i in range(n):
        E(rnd.uniform(x0, x1), rnd.uniform(y0, y1), rnd.uniform(5, 8.5), rnd.uniform(4.5, 7), LEAF[i % 4], 0.025, 12)


def boot(cx, cy, r, mat):
    """the Order's boot inside a ring of radius r, stepping to the right"""
    poly([(cx + x * r, cy + y * r) for x, y in ((-0.42, -0.66), (0.12, -0.66), (0.14, 0.02), (0.6, 0.2), (0.64, 0.5), (-0.46, 0.5), (-0.34, -0.05))], mat, 0.02)


def banner(x, top, w, tall, mat, trim=None, emblem=True):
    B(x - w / 2 - 5, top - 5, x + w / 2 + 5, top + 1, BEAM_D, 0.06, 2)
    poly([(x - w / 2, top), (x + w / 2, top), (x + w / 2, top + tall), (x, top + tall - w * 0.38), (x - w / 2, top + tall)], mat, 0.05)
    if emblem:                                    # the Seventh Step: the Order's boot in a ring
        E(x, top + tall * 0.42, w * 0.3, w * 0.3, trim or GOLD, 0.03, 22)
        boot(x, top + tall * 0.42, w * 0.3, mat)


def shield(cx, cy, w, face, half=None, rim=None):
    pts = lambda k: [(cx - w / 2 * k, cy - w * 0.55 * k), (cx + w / 2 * k, cy - w * 0.55 * k), (cx + w / 2 * k, cy + w * 0.1 * k),
                     (cx + w * 0.32 * k, cy + w * 0.42 * k), (cx, cy + w * 0.68 * k), (cx - w * 0.32 * k, cy + w * 0.42 * k), (cx - w / 2 * k, cy + w * 0.1 * k)]
    poly(pts(1.0), rim or IRON, 0.07)
    poly(pts(0.82), face, 0.03)
    if half:
        q = pts(0.82)
        poly([(cx, q[0][1]), q[1], q[2], q[3], q[4]], half, 0.015)


def sword(x, y, long, ang=0.0, mat=None, w=6.5):
    """a knight's sword, point at (x, y), lying at `ang` degrees (0 = point up)"""
    a = math.radians(ang)
    r = lambda px, py: (x + px * math.cos(a) - py * math.sin(a), y + px * math.sin(a) + py * math.cos(a))
    b = long * 0.74
    poly([r(0, 0), r(w / 2, w * 1.4), r(w / 2, b), r(-w / 2, b), r(-w / 2, w * 1.4)], mat or STEEL, 0.04)
    poly([r(-w * 1.9, b), r(w * 1.9, b), r(w * 1.9, b + w * 0.8), r(-w * 1.9, b + w * 0.8)], BRONZE, 0.04)
    poly([r(-w * 0.3, b), r(w * 0.3, b), r(w * 0.3, long), r(-w * 0.3, long)], BEAM_D, 0.03)
    p = r(0, long)
    E(p[0], p[1], w * 0.62, w * 0.62, BRONZE, 0.04, 12)


def helm(cx, cy, s=1.0, plume=None):
    """a great helm seen from the front"""
    with at(cx, cy, s):
        if plume:
            for i, dx in enumerate((-8, 6, -1)):
                E(dx, -32 - (i == 2) * 6, 8, 12, plume, 0.04, 14)
        poly([(-19, 22), (-21, -8), (-15, -24), (0, -29), (15, -24), (21, -8), (19, 22), (0, 30)], STEEL, 0.1)
        B(-16, -8, 16, -3, DARK, 0.02, 1)
        B(-2.5, -24, 2.5, 26, BRONZE, 0.03)
        B(-20, -14, 20, -10, BRONZE, 0.03, 1)
        with flat():
            for y in (6, 13):
                for d in (-12, -7, 7, 12):
                    E(d, y, 1.5, 1.5, DARK, 0.01, 8)


def step(x0, x1, y, mats=None):
    """the stone doorstep a building stands on"""
    m = mats or STONE
    B(x0, y - 7, x1, y + 9, m[3], 0.12, 3)
    with flat():
        x = x0 + 3
        while x < x1 - 8:
            w = min(rnd.uniform(36, 62), x1 - 3 - x)
            if w > 8:
                B(x, y - 5, x + w - 3.5, y + 6, rnd.choice(m[:3]), 0.03, 2)
            x += w


# ------------------------------------------------------------------ ships
def cog(x, water, s=1.0, sail=None, stripes=None, furled=False, pennon=None):
    """a clinker-built cog: a round hull with castles fore and aft, one mast, one big square sail"""
    sail, pennon = sail or CREAM, pennon or RED
    with at(x, water, s):
        # mast, shrouds and the yard come first: the hull stands in front of them
        B(-5, -330, 5, -60, BEAM_L, 0.1, 2)
        for d in (-1, 1):
            for k in (0.55, 0.8):
                L(0, -300, d * 130 * k, -84, 2.2, BEAM_D, 0.03)
        for i in range(1, 6):                     # ratlines on the near side
            y = -84 - i * 28
            t = (300 + y) / 216
            L(130 * 0.55 * t, y, 130 * 0.8 * t, y, 1.8, BEAM_D, 0.02)
        L(0, -318, -176, -128, 2, BEAM_D, 0.03)
        L(0, -318, 186, -112, 2, BEAM_D, 0.03)
        if furled:
            pts = [(-112, -286)] + [(-112 + 224 * i / 28, -272 + 9 * abs(math.sin(i * math.pi / 4))) for i in range(29)] + [(112, -286)]
            poly(pts, sail, 0.1)
            for i in range(8):
                B(-100 + i * 28, -288, -96 + i * 28, -264, ROPE, 0.03)
        else:
            f = lambda u, v: (u * (104 + 14 * math.sin(math.pi * v)), -282 + 168 * v + 16 * (1 - u * u) * v)
            edge = [f(-1 + 2 * i / 14, 0) for i in range(15)] + [f(1, i / 10) for i in range(1, 11)] + [f(1 - 2 * i / 14, 1) for i in range(1, 15)] + [f(-1, 1 - i / 10) for i in range(1, 10)]
            poly(edge, sail, 0.08)
            if stripes:
                with flat():
                    for k in range(4):
                        a, b = -1 + (2 * k + 0.5) / 4, -1 + (2 * k + 1.5) / 4
                        poly([f(a, i / 10) for i in range(11)] + [f(b, 1 - i / 10) for i in range(11)], stripes, 0.02)
            E(0, -196, 34, 34, GOLD, 0.03, 32)
            boot(0, -194, 34, stripes or RED)
        B(-122, -292, 122, -283, BEAM, 0.07, 3)
        # crow's nest and pennant
        poly([(-20, -322), (20, -322), (14, -300), (-14, -300)], PLANK[1], 0.09)
        B(-23, -325, 23, -319, BEAM, 0.05, 2)
        L(0, -324, 0, -366, 3, BEAM_L, 0.05)
        flag(1, -354, 'swallow', pennon, 1.35)
        # castles
        for x0, x1, y, up in ((-196, -112, -104, 34), (118, 204, -118, 40)):
            B(x0, y - up, x1, y + 20, PLANK[0], 0.1, 2)
            with flat():
                for i in range(int((x1 - x0) // 14)):
                    B(x0 + 3 + i * 14, y - up + 8, x0 + 13 + i * 14, y + 12, PLANK[(i * 2) % 3], 0.02, 1)
            crenels(x0 - 2, x1 + 2, y - up, BEAM, 13, 11, 8)
            B(x0 - 4, y - up - 1, x1 + 4, y - up + 6, BEAM, 0.05, 1.5)
        for i, sx in enumerate((-172, -136, 142, 180)):
            shield(sx, -100 if sx < 0 else -118, 22, (RED, NAVY, YELLOW, RED)[i], (CREAM, None, NAVY, CREAM)[i])
        # hull: planks overlapping downwards
        hull = lambda t: (-206 + 62 * t ** 1.6, 214 - 70 * t ** 1.6)
        for i in range(6):
            t0, t1 = i / 6, (i + 1.25) / 6
            y = lambda t, u: -88 + 92 * t + 26 * (1 - abs(u) ** 2.2) * (1 - t * 0.6) - 0
            (a0, b0), (a1, b1) = hull(t0), hull(min(1, t1))
            up = [(a0 + (b0 - a0) * j / 16, y(t0, -1 + j / 8)) for j in range(17)]
            dn = [(a1 + (b1 - a1) * j / 16, y(min(1.02, t1), -1 + j / 8)) for j in range(17)]
            poly(up + dn[::-1], (PLANK[1], BEAM_L, PLANK[0])[i % 3], 0.05)
        pts = [(-210 + 428 * j / 16, -94 + 26 * (1 - abs(-1 + j / 8) ** 2.2)) for j in range(17)]
        poly(pts + [(px, py + 10) for px, py in pts[::-1]], BEAM_D, 0.07)
        for j in range(7):                        # rivets and oar holes
            E(-120 + j * 40, -30, 4.5, 4.5, DARK, 0.02, 12)


def rowboat(x, water, s=1.0, mat=None):
    with at(x, water, s):
        poly([(-62, -22), (-44, 4), (44, 4), (64, -24), (40, -16), (-40, -15)], mat or RED, 0.1)
        poly([(-63, -24), (-40, -17), (40, -18), (65, -26), (64, -20), (40, -11), (-40, -10), (-61, -18)], BEAM_L, 0.05)
        L(-20, -34, 34, 2, 3, PLANK[2], 0.04)


def foam(x0, x1, y, n):
    with flat():
        for i in range(n):
            x = x0 + (x1 - x0) * (i + rnd.uniform(0.1, 0.7)) / n
            w = rnd.uniform(10, 26)
            E(x, y + rnd.uniform(-3, 3), w, 1.7, FOAM, 0.015, 12)


def sea(x0, x1, top, bottom, rows=9):
    """the sea as overlapping paper waves, darker and bigger towards the viewer"""
    B(x0, top, x1, bottom, SEA[0], 0.06)
    for i in range(1, rows):
        t = (i / rows) ** 1.5
        y = top + (bottom - top) * t
        a, w = 2 + 5 * t, 26 + 44 * t
        pts, n = [], int((x1 - x0) / (w / 4))
        for j in range(n + 1):
            x = x0 + (x1 - x0) * j / n
            pts.append((x, y - a * abs(math.sin(x / w * math.pi / 2 + i * 1.3))))
        poly(pts + [(x1, bottom), (x0, bottom)], SEA[min(3, int(t * 4.5))], 0.03)
        foam(x0, x1, y + a + 3, int((x1 - x0) / 210))
