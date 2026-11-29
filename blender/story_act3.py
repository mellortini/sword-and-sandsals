"""Act 3 on the Red Sands (#314, docs/SCENARIUSZ.md act 3): five paper dioramas, the same camera, depth of field and
paper as act 2 (blender/story_act2.py). People are silhouettes: no faces in the story pictures.

  b1  The Caravan Town: tents and sandstone domes, palms, the oasis well, Sefa with her two knives
  b2  Smoke over the Oasis: black smoke over the palms, riders at the wells, a grey hood walking off on the dune
  b3  Small, Neat Hand: the barracks at night, a candle, letters, Sorrel writing
  b4  The Mask: a sandstone tomb by torchlight, a man on one knee in a golden collar, the grey mask in the sand
  b5  The Capital: the road to Aurelon's walls and golden dome at sunset, a caravan on it

  python -I tools/blender.py blender/story_act3.py -- [samples] [shot,...]

Writes assets/story/act3_<shot>.jpg (1920x1080). The words live in src/data/story.ts.
"""
import bpy, sys, os, math, random, subprocess
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_lib as sl  # noqa: E402
pc = sl.pc

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAMPLES = int(argv[0]) if argv else 96
ONLY = [p for p in (argv[1].split(',') if len(argv) > 1 else []) if p]
OUT = os.path.join(sl.GAME, 'assets', 'story')
W, H = 1920, 1080
FOCUS = 6.0
X0, X1, Y0, Y1 = -29.0, 29.0, -12.0, 22.0
os.makedirs(OUT, exist_ok=True)


def L(pts, mat, z, h=0.12, holes=(), name='l'):
    return pc.layer(pts, mat, h=h, z=z, holes=holes, name=name, bevel=0.015)


def R(x0, y0, x1, y1, r=0.0):
    return pc.xf(pc.rrect(x1 - x0, y1 - y0, r), (x0 + x1) / 2, (y0 + y1) / 2)


def E(rx, ry, x, y, n=40, rot=0.0):
    return pc.xf(pc.ellipse_pts(rx, ry, n), x, y, rot)


def paper(name, col, fiber='washi', scale=0.15):
    return sl.tex_paper(name, col, fiber, 0.9, scale=scale)


def board(name, col, kind='brown', scale=0.2, rot=0.0):
    return sl.tex_board(name, kind, tint=col, scale=scale, rot=rot)


def glow(name, col, k):
    return pc.glow_mat(name, col, k)


def begin(world, world_k, sun_k):
    sc = sl.setup(samples=SAMPLES, world=world, world_strength=world_k, sun_strength=sun_k)
    sc.render.film_transparent = False
    sc.render.resolution_x, sc.render.resolution_y = W, H
    sc.render.image_settings.file_format = 'JPEG'
    sc.render.image_settings.color_mode = 'RGB'
    sc.render.image_settings.quality = 90
    return sc, random.Random(314)


def shoot(sc, name, fstop=0.3, cam_y=4.7):
    fz = FOCUS * pc.ZK + 0.2
    cam = sc.camera
    cam.data.type = 'PERSP'
    cam.data.lens = 50
    cam.data.sensor_width = 36
    cam.data.sensor_fit = 'HORIZONTAL'
    dist = 50.5 * 50 / 36
    cam.location = (0, cam_y, fz + dist)
    cam.rotation_euler = (0, 0, 0)
    cam.data.dof.use_dof = True
    cam.data.dof.focus_distance = dist
    cam.data.dof.aperture_fstop = fstop
    cam.data.clip_end = 1000
    out = os.path.join(OUT, f'act3_{name}.jpg')
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print('STORY', out, flush=True)


def figure(x, y, z, mat, s=1.0, name='figure', wide=1.0):
    """a paper person, front on: a silhouette"""
    L(E(0.75 * s, 0.85 * s, x, y + 6.6 * s), mat, z + 0.1, 0.12, name=name + '_head')
    L([(x - 2.0 * s * wide, y + 5.2 * s), (x + 2.0 * s * wide, y + 5.2 * s), (x + 1.6 * s * wide, y + 1.0 * s), (x + 1.2 * s, y), (x - 1.2 * s, y),
       (x - 1.6 * s * wide, y + 1.0 * s)], mat, z, 0.12, name=name + '_body')
    L(R(x - 0.5 * s, y + 5.0 * s, x + 0.5 * s, y + 6.0 * s, 0.2 * s), mat, z + 0.05, 0.1, name=name + '_neck')


def hooded(x, y, z, mat, s=1.0, eyes=True):
    """the Grey Hand: a long hooded cloak, sparks where the eyes should be"""
    L([(x - 2.2 * s, y), (x + 2.2 * s, y), (x + 1.5 * s, y + 5.4 * s), (x + 1.1 * s, y + 7.6 * s), (x, y + 8.4 * s),
       (x - 1.1 * s, y + 7.6 * s), (x - 1.5 * s, y + 5.4 * s)], mat, z, 0.12, name='grey_hand')
    L(E(0.7 * s, 0.85 * s, x, y + 6.9 * s), paper('hood_hollow', '#0c0a0c', None), z + 0.1, 0.04, name='hood_hollow')
    if eyes:
        for dx in (-0.28, 0.28):
            L(E(0.12 * s, 0.09 * s, x + dx * s, y + 7.0 * s, 12), glow('spark_eye', '#ffb347', 14.0), z + 0.14, 0.02, name='eye')


def rain(z, rnd, n=140, col='#9fb3c4', y0=Y0, y1=Y1):
    m = paper('rain', col, 'water')
    for _ in range(n):
        x, y = rnd.uniform(X0, X1), rnd.uniform(y0, y1)
        L(pc.xf(pc.rrect(0.08, rnd.uniform(1.0, 2.2), 0.03), x, y, 0.22), m, z + rnd.uniform(0, 0.6), 0.01, name='rain')


def puddles(z, rnd, n=6, col='#5d7182'):
    m = sl.foil('puddle', col, metal=0.35, rough=0.08, emit=0.15, scale=0.06)
    for i in range(n):
        L(pc.xf(pc.blob_pts(rnd.uniform(2.0, 4.0), rnd.uniform(0.3, 0.6), 0.12, i + 4), rnd.uniform(X0 + 4, X1 - 4), rnd.uniform(-10.5, -6.0)), m, z, 0.02, name='puddle')


def wheel(x, y, z, r, mat, hub):
    L(E(r, r, x, y, 48), mat, z, 0.15, holes=[list(reversed(E(r * 0.82, r * 0.82, x, y, 48)))], name='rim')
    for i in range(8):
        L(pc.xf(pc.rrect(r * 1.6, 0.18, 0.05), x, y, math.pi * i / 4), mat, z + 0.05, 0.08, name='spoke')
    L(E(r * 0.18, r * 0.18, x, y, 20), hub, z + 0.12, 0.08, name='hub')


def headframe(x, z, mat, h=12.0):
    """a mine's wooden headframe: two legs, a cross beam, the wheel on top"""
    L([(x - 3.0, 0.0), (x - 2.2, 0.0), (x - 0.3, h), (x - 0.9, h)], mat, z, 0.1, name='hf_leg')
    L([(x + 3.0, 0.0), (x + 2.2, 0.0), (x + 0.3, h), (x + 0.9, h)], mat, z, 0.1, name='hf_leg')
    L(R(x - 2.2, h * 0.5, x + 2.2, h * 0.5 + 0.4), mat, z + 0.05, 0.06, name='hf_beam')
    L(E(1.4, 1.4, x, h + 0.5), mat, z + 0.1, 0.08, holes=[list(reversed(E(1.0, 1.0, x, h + 0.5)))], name='hf_wheel')


def palm(x, base, h, z, s=1.0):
    L([(x - 0.25 * s, base), (x + 0.25 * s, base), (x + 0.6 * s, base + h), (x + 0.25 * s, base + h)], board('trunk', '#7a5636', 'brown', 0.3), z, 0.06, name='palm_trunk')
    leaf = paper('palm', '#4f7a3a')
    for k in range(7):
        a = math.radians(-30 + k * 40)
        L(pc.xf(pc.blob_pts(2.6 * s, 0.45 * s, 0.06, k), x + 0.4 * s + 2.0 * s * math.cos(a), base + h + 0.5 * s * math.sin(a) - 0.3, a * 0.45 + (0.35 if k > 3 else -0.35)),
          leaf, z + 0.05, 0.04, name='frond')


def tent(x, w, h, z, a, b):
    L([(x - w / 2, 0.0), (x + w / 2, 0.0), (x, h)], a, z, 0.08, name='tent')
    for k in range(3):
        L([(x - w / 2 + w * (2 * k + 0.5) / 6, 0.0), (x - w / 2 + w * (2 * k + 1) / 6, 0.0), (x, h)], b, z + 0.03, 0.03, name='tent_stripe')


def domehouse(x, w, h, z, wall, dome):
    L(R(x - w / 2, 0.0, x + w / 2, h), wall, z, 0.1, name='house')
    L([(x - w / 2 + 0.3, h)] + [(x + (w / 2 - 0.3) * math.cos(math.pi - math.pi * a / 16), h + w * 0.35 * math.sin(math.pi * a / 16)) for a in range(17)], dome, z + 0.05, 0.08, name='dome')


def rider(x, y, z, mat, s=1.0, face=1):
    """a horse and rider in profile, facing `face`"""
    L(E(2.4 * s, 1.0 * s, x, y + 3.0 * s), mat, z, 0.1, name='horse')
    for dx in (-1.6, -1.0, 1.0, 1.6):
        L(R(x + dx * s - 0.18 * s, y, x + dx * s + 0.18 * s, y + 2.6 * s), mat, z - 0.02, 0.06, name='horse_leg')
    L([(x + face * 1.8 * s, y + 3.4 * s), (x + face * 3.2 * s, y + 5.0 * s), (x + face * 3.8 * s, y + 4.6 * s), (x + face * 2.4 * s, y + 3.0 * s)], mat, z + 0.02, 0.08, name='horse_neck')
    L(E(0.6 * s, 1.4 * s, x - face * 0.2 * s, y + 5.2 * s), mat, z + 0.04, 0.08, name='rider')
    L(E(0.4 * s, 0.45 * s, x - face * 0.2 * s, y + 7.0 * s), mat, z + 0.05, 0.08, name='rider_head')


# ------------------------------------------------------------------ b1: the caravan town and Sefa at the well
def shot_b1():
    sc, rnd = begin('#f3dfc0', 0.7, 2.6)
    L(R(X0, -2.0, X1, Y1), paper('sky', '#f0d8a8', 'water', 0.08), 0.0, 0.1, name='sky')
    L(E(2.6, 2.6, 18.0, 15.0), glow('sun', '#fff2c8', 1.4), 0.1, 0.04, name='sun')
    for i in range(5):
        pts = [(X0 - 6 + i * 13 + 18 * s / 30, 0.0 + 3.0 * math.sin(math.pi * s / 30) ** 1.5) for s in range(31)]
        L(pts, paper('dune%d' % (i % 2), ('#d99a5a', '#e8b878')[i % 2]), 0.3 + 0.02 * i, 0.06, name='dune')
    wall, dome = paper('wall', '#e6c48e'), paper('dome', '#c8743e')
    for x, w, h in ((-24, 5, 5), (-17, 4, 7), (13, 4.5, 6), (21, 5, 4.5)):
        domehouse(x, w, h, 0.6, wall, dome)
    for x, w, h, col in ((-9.0, 6.0, 5.0, '#b8402e'), (-2.0, 5.0, 4.2, '#2f6a78'), (6.0, 6.5, 5.4, '#b8402e')):
        tent(x, w, h, 0.8, paper('tent_%s' % col[1:], col), paper('tent_cream', '#f0e2c4'))
    L(R(X0, Y0, X1, 0.3), paper('sand', '#e2bf86'), 1.0, 0.1, name='sand')
    palm(-14.0, -3.0, 9.0, 1.4)
    palm(17.0, -4.0, 8.0, 1.4, 0.9)
    L(E(4.0, 1.2, 3.0, -6.0), paper('well', '#b89a6a'), 1.6, 0.12, name='well')
    L(E(3.0, 0.7, 3.0, -5.8), sl.foil('water', '#5f9aa8', metal=0.3, rough=0.1, emit=0.2), 1.75, 0.02, name='water')
    figure(-4.0, -9.0, 2.0, paper('sefa', '#3a2420'), 1.2, 'sefa', wide=0.8)
    blade = sl.foil('blade', '#c9ccd2', metal=0.7, rough=0.3, emit=0.15)
    for dx, a in ((-2.6, 0.5), (2.6, -0.5)):
        L(pc.xf(pc.rrect(0.22, 2.4, 0.08), -4.0 + dx, -4.0, a), blade, 2.3, 0.03, name='knife')
    shoot(sc, 'b1', fstop=0.3)


# ------------------------------------------------------------------ b2: smoke over the oasis
def shot_b2():
    sc, rnd = begin('#d8a878', 0.6, 2.0)
    L(R(X0, -2.0, X1, Y1), paper('sky_smoke', '#d8b088', 'water', 0.08), 0.0, 0.1, name='sky')
    smoke = [paper('smoke%d' % i, c) for i, c in enumerate(('#3a3230', '#4a403c', '#2a2422'))]
    for col_x in (-12.0, 4.0, 15.0):
        for k in range(8):
            L(pc.xf(pc.blob_pts(2.0 + k * 0.5, 1.4 + k * 0.2, 0.12, k + int(col_x)), col_x + k * 0.9 + rnd.uniform(-0.6, 0.6), 3.0 + k * 2.2),
              smoke[k % 3], 0.2 + 0.01 * k, 0.05, name='smoke')
    pts = [(2.0 + 26 * s / 30, 0.0 + 4.0 * math.sin(math.pi * s / 30) ** 1.5) for s in range(31)]
    L(pts, paper('dune_far', '#d99a5a'), 0.4, 0.06, name='dune')
    L([(19.5, 3.6), (20.5, 3.6), (20.3, 5.4), (20.0, 5.8), (19.7, 5.4)], paper('grey_far', '#6a6c72'), 0.45, 0.04, name='grey_hand_far')
    L(R(X0, Y0, X1, 0.5), paper('sand2', '#d8b47a'), 1.0, 0.1, name='sand')
    for x in (-22.0, -6.0, 9.0, 23.0):
        palm(x, -2.0, 8.0, 1.3, 0.9)
    for x in (-8.0, 7.0):
        for k, col in enumerate(('#c8402a', '#ec8a2c', '#f6cf55')):
            L(pc.xf(pc.teardrop_pts(3.0 - k * 0.9, 4.2 - k * 1.1), x, 1.0 + (4.2 - k * 1.1) * 0.35), glow('fire%d' % k, col, 6.0 + 3 * k), 1.5 + 0.05 * k, 0.04, name='fire')
        pc.point('fire', (x, 3.0, 3.0), 1200, '#ff8a3a', 1.5)
    rider(-16.0, -8.5, 2.0, paper('rider1', '#2a1c16'), 1.1, 1)
    rider(13.0, -9.0, 2.1, paper('rider2', '#2a1c16'), 1.2, -1)
    shoot(sc, 'b2', fstop=0.3)


# ------------------------------------------------------------------ b3: Sorrel writing by candle in the barracks
def shot_b3():
    sc, rnd = begin('#2a2018', 0.45, 0.6)
    L(R(X0, Y0, X1, Y1), board('wall', '#5a4636', 'brown', 0.12), 0.0, 0.1, name='wall')
    L(R(-24.0, 6.0, -16.0, 13.0, 0.3), paper('window', '#2a3448'), 0.2, 0.05, name='window')
    L(E(0.8, 0.8, -18.5, 11.0), glow('moon', '#d8e0f0', 1.2), 0.25, 0.03, name='moon')
    bunk = board('bunk', '#6e5440', 'brown', 0.2)
    for x in (8.0, 20.0):
        L(R(x - 5.0, -2.0, x + 5.0, -1.0), bunk, 0.5, 0.1, name='bunk')
        L(R(x - 5.0, 6.0, x + 5.0, 7.0), bunk, 0.5, 0.1, name='bunk')
        for dx in (-5.0, 4.6):
            L(R(x + dx, -9.0, x + dx + 0.4, 9.0), bunk, 0.55, 0.08, name='post')
        L(E(3.0, 0.8, x, 7.6), paper('sleeper', '#2a201a'), 0.6, 0.06, name='sleeper')
    L(R(-14.0, -12.0, 4.0, -4.0), board('table', '#6a4c34', 'brown', 0.2), 1.6, 0.15, name='table')
    page = paper('page', '#ecdfc0', 'white')
    for k in range(4):
        L(pc.xf(pc.rrect(4.0, 2.8, 0.05), -8.0 + k * 1.6, -5.4 + k * 0.3, -0.1 + 0.08 * k), page, 1.8 + 0.02 * k, 0.02, name='letter')
    L(R(-1.6, -4.0, -0.4, 0.4, 0.2), paper('candle', '#efe4c8', 'white'), 1.9, 0.1, name='candle')
    L(pc.xf(pc.teardrop_pts(0.7, 1.4), -1.0, 1.1), glow('flame', '#ffcf6a', 10.0), 2.0, 0.04, name='flame')
    pc.point('candle', (-1.0, 2.0, 4.0), 1100, '#ffb35c', 0.8)
    figure(-12.0, -10.0, 2.2, paper('sorrel', '#1a1210'), 1.15, 'sorrel', wide=0.85)
    L(pc.xf(pc.rrect(0.2, 2.0, 0.05), -9.0, -3.2, -0.9), paper('quill', '#f2ead6', 'white'), 2.4, 0.02, name='quill')
    shoot(sc, 'b3', fstop=0.28)


# ------------------------------------------------------------------ b4: the mask off in the tomb
def shot_b4():
    sc, rnd = begin('#3a2c20', 0.5, 0.9)
    stone = [paper('stone%d' % i, c) for i, c in enumerate(('#b8925e', '#a88250', '#c49e68'))]
    for row in range(14):
        for col in range(9):
            x = X0 + col * 6.6 + (row % 2) * 3.3
            L(R(x + 0.1, -2.0 + row * 1.8 + 0.1, x + 6.5, -2.0 + row * 1.8 + 1.7), stone[(row + col) % 3], 0.1, 0.06, name='block')
    L(R(X0, Y0, X1, -2.0), paper('tomb_sand', '#c8a46e'), 0.5, 0.1, name='floor')
    for x in (-20.0, 20.0):
        L(R(x - 0.3, 2.0, x + 0.3, 8.0), board('torch', '#4a3424', 'brown', 0.3), 0.6, 0.08, name='torch')
        for k, (col, w, h) in enumerate((('#c8402a', 1.6, 2.4), ('#ec8a2c', 1.1, 1.8), ('#f6cf55', 0.6, 1.0))):
            L(pc.xf(pc.teardrop_pts(w, h), x, 8.4 + h * 0.4), glow('torch_fire%d' % k, col, 7.0 + 3 * k), 0.7 + 0.04 * k, 0.03, name='fire')
        pc.point('torch', (x, 9.5, 3.0), 1500, '#ff9a4a', 1.2)
    grey = paper('cloak_grey', '#7a7c84')
    L([(-3.0, -8.0), (5.0, -8.0), (4.2, -4.0), (2.8, 1.6), (1.0, 3.2), (-1.0, 3.2), (-2.6, 1.6), (-3.6, -4.0)], grey, 1.6, 0.12, name='cloak')
    L([(-1.6, -8.0), (3.6, -8.0), (2.4, 1.4), (-0.6, 1.4)], paper('gold_cloak', '#c89a3a'), 1.7, 0.1, name='gold_cloak')
    L(E(2.0, 0.6, 1.0, 1.6), pc.gold_mat('collar_gold', '#d9b04a'), 1.75, 0.08, name='collar')
    L(E(1.0, 1.15, 1.0, 3.4), paper('head', '#2a1e18'), 1.8, 0.1, name='head')
    L(R(-6.0, -8.0, -2.6, -6.4, 0.3), grey, 1.62, 0.1, name='knee')
    L(E(1.6, 2.0, -11.0, -7.0, rot=0.6), paper('mask', '#d8d4cc', 'white'), 2.0, 0.08, name='mask')
    for dx, dy in ((-0.5, 0.4), (0.4, 0.0)):
        L(E(0.32, 0.22, -11.0 + dx, -6.6 + dy, rot=0.6), paper('mask_hole', '#1a1412', None), 2.05, 0.02, name='mask_eye')
    figure(14.0, -12.0, 4.5, paper('you', '#140e0c'), 1.6, 'you')
    shoot(sc, 'b4', fstop=0.3)


# ------------------------------------------------------------------ b5: the road to the capital
def shot_b5():
    sc, rnd = begin('#f0c8a0', 0.6, 2.0)
    L(R(X0, -2.0, X1, Y1), paper('sunset', '#f2b48a', 'water', 0.08), 0.0, 0.1, name='sky')
    L(R(X0, 8.0, X1, Y1), paper('sunset_hi', '#c98aa0', 'water', 0.08), 0.02, 0.06, name='sky_hi')
    L(E(3.0, 3.0, 0.0, 4.0), glow('sun', '#ffd9a0', 1.4), 0.08, 0.04, name='sun')
    L([(X0, 0.0)] + [(X0 + (X1 - X0) * s / 40, 3.0 + 1.2 * math.sin(s * 0.4)) for s in range(41)] + [(X1, 0.0)], paper('hill', '#8a7a6a'), 0.3, 0.08, name='hills')
    wall = paper('city_wall', '#d8ccb2')
    L(R(-14.0, 3.0, 14.0, 7.0), wall, 0.5, 0.1, name='city_wall')
    for i in range(29):
        L(R(-14.0 + i, 6.9, -13.5 + i, 7.6), wall, 0.52, 0.04, name='crenel')
    for tx in (-14.0, -7.0, 7.0, 14.0):
        L(R(tx - 1.0, 3.0, tx + 1.0, 10.0), paper('tower', '#cbbd9e'), 0.55, 0.1, name='tower')
        L([(tx - 1.5, 10.0), (tx + 1.5, 10.0), (tx, 12.6)], paper('troof', '#6a3a7a'), 0.6, 0.06, name='tower_roof')
    L([(-4.0, 7.0)] + [(4.0 * math.cos(math.pi - math.pi * a / 20), 7.0 + 4.0 * math.sin(math.pi * a / 20)) for a in range(21)], pc.gold_mat('dome', '#d9b04a'), 0.58, 0.08, name='dome')
    L(R(-0.1, 11.0, 0.1, 13.4), paper('pole', '#3a2a20'), 0.6, 0.02, name='pole')
    L([(0.1, 13.4), (2.0, 12.9), (0.1, 12.4)], paper('flag', '#a8322c'), 0.62, 0.02, name='flag')
    L(R(X0, Y0, X1, 1.0), paper('plain', '#c8a46e'), 0.9, 0.1, name='plain')
    L([(-12.0, Y0), (12.0, Y0), (1.4, 3.0), (-1.4, 3.0)], board('road', '#d8bc88', 'kraft', 0.2), 1.0, 0.08, name='road')
    wood = board('cart', '#7d5e3e', 'brown', 0.3)
    L(R(-3.0, -6.0, 5.0, -3.0, 0.2), wood, 1.6, 0.15, name='cart')
    L([(-2.6, -3.0)] + [(1.0 + 3.6 * math.cos(math.radians(a)), -3.0 + 3.0 * math.sin(math.radians(a))) for a in range(180, -1, -10)] + [(4.6, -3.0)],
      paper('cover', '#efe3c8'), 1.65, 0.08, name='cover')
    wheel(-1.0, -6.5, 1.9, 1.4, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    wheel(3.5, -6.5, 1.9, 1.4, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    for x in (-24.0, 22.0):
        L([(x - 0.6, Y0), (x + 0.6, Y0), (x + 0.2, 6.0), (x - 0.2, 6.0)], paper('cypress_t', '#3a2a20'), 3.0, 0.06, name='trunk')
        L(E(1.6, 6.0, x, 5.0), paper('cypress', '#2f4a30'), 3.1, 0.08, name='cypress')
    shoot(sc, 'b5', fstop=0.3)


SHOTS = {'b1': shot_b1, 'b2': shot_b2, 'b3': shot_b3, 'b4': shot_b4, 'b5': shot_b5}
if len(ONLY) == 1:
    SHOTS[ONLY[0]]()
else:
    for name in ONLY or SHOTS:
        subprocess.check_call([bpy.app.binary_path, '-b', '--disable-autoexec', '--python', os.path.abspath(__file__), '--', str(SAMPLES), name])
print('STORY done')
