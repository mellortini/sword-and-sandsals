"""Act 2 in Kragmoor (#313, docs/SCENARIUSZ.md act 2): six paper dioramas, the same camera, depth of field and paper as
the prologue and act 1 (blender/story_prolog.py). People are silhouettes: no faces in the story pictures.

  a1  Rain Town: the mine town's pits in the rain, Bale in a cage with his bowl
  a2  The Anvil: Brann at his forge by the mouth of the old mine, sparks off the anvil
  a3  The Anvil Falls: night, the forge gone cold, Brann on the ground, the Grey Hand standing over him
  a4  the hero down in the rain and mud, the Grey Hand walking away into the dark
  a5  What Magpie Did: the Guild's ledger by a candle, a torn robe of the Order on a peg, Magpie turned away
  a6  South: Bartek's cart leaving the rain for the desert, Sorrel on its tail, Hask's sealed letter in front

  python -I tools/blender.py blender/story_act2.py -- [samples] [shot,...]

Writes assets/story/act2_<shot>.jpg (1920x1080). The words live in src/data/story.ts.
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
    return sc, random.Random(313)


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
    out = os.path.join(OUT, f'act2_{name}.jpg')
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


# ------------------------------------------------------------------ a1: rain town, Bale in his cage
def shot_a1():
    sc, rnd = begin('#3e4a56', 0.6, 0.9)
    L(R(X0, -2.0, X1, Y1), paper('sky', '#6c7d8c', 'water', 0.08), 0.0, 0.1, name='sky')
    hills = paper('hills', '#47545e')
    L([(X0, 1.0)] + pc.wave_pts(X1 - X0, 1.6, 0.08, 0.7, 8.0, 90) + [(X1, 1.0)], hills, 0.3, 0.08, name='hills')
    wood = board('hf', '#3e3430', 'brown', 0.3)
    headframe(-17.0, 0.6, wood, 13.0)
    headframe(14.0, 0.6, wood, 11.0)
    town = paper('town', '#3a4248')
    for x, w, h in ((-25, 5, 5), (-9, 4, 6), (-4, 5, 4.5), (21, 6, 5.5), (6, 4, 4)):
        L(R(x - w / 2, 0.0, x + w / 2, h), town, 0.9, 0.1, name='house')
        L([(x - w / 2 - 0.6, h), (x + w / 2 + 0.6, h), (x, h + w * 0.4)], town, 1.0, 0.08, name='roof')
        L(R(x - 0.5, h * 0.4, x + 0.5, h * 0.4 + 1.2, 0.1), glow('win', '#ffc37a', 3.0), 1.05, 0.03, name='window')
    L(R(X0, Y0, X1, -3.0), board('mud', '#5a4a3c', 'brown', 0.15), 1.5, 0.1, name='mud')
    puddles(1.62, rnd)
    # the cage by the pits: bars over a dark box, Bale inside, big, with his bowl
    iron = sl.foil('bars', '#3c4046', metal=0.6, rough=0.45, emit=0.06)
    L(R(-6.5, -6.5, 6.5, 6.5), paper('cage_back', '#6a5e52'), 2.2, 0.08, name='cage_back')
    figure(-0.5, -6.0, 2.4, paper('bale', '#1e1612'), 1.35, 'bale', wide=1.25)
    L(E(1.0, 0.45, 2.6, -1.6), board('bowl', '#9a7a52', 'brown', 0.3), 2.7, 0.06, name='bowl')
    pc.point('cage_lamp', (4.0, 3.0, 7.0), 900, '#ffc37a', 1.5)
    for i in range(10):
        L(R(-6.3 + i * 1.4 - 0.12, -6.5, -6.3 + i * 1.4 + 0.12, 6.5), iron, 3.0, 0.06, name='bar')
    L(R(-6.6, 6.2, 6.6, 6.9), iron, 3.1, 0.08, name='bar_top')
    L(R(-6.6, -6.8, 6.6, -6.1), iron, 3.1, 0.08, name='bar_bottom')
    pc.point('lamp', (9.0, 4.0, 6.0), 400, '#ffb35c', 1.0)
    L(E(0.6, 0.8, 9.0, 3.6), glow('lantern', '#ffb35c', 6.0), 3.2, 0.06, name='lantern')
    rain(4.5, rnd)
    shoot(sc, 'a1', fstop=0.35)


# ------------------------------------------------------------------ a2: Brann at his forge
def shot_a2():
    sc, rnd = begin('#3a3430', 0.5, 1.2)
    rock = [paper('rock%d' % i, c) for i, c in enumerate(('#7a726a', '#857c72', '#6e675f'))]
    L(R(X0, -2.0, X1, Y1), rock[0], 0.0, 0.1, name='rock_back')
    for i in range(26):
        L(pc.xf(pc.blob_pts(rnd.uniform(2.5, 5.0), rnd.uniform(1.6, 3.0), 0.12, i), rnd.uniform(X0, X1), rnd.uniform(-1, Y1)), rock[i % 3], 0.15 + 0.01 * i, 0.06, name='rock')
    # the mine mouth, timbered
    L([(-22.0, 0.0), (-8.0, 0.0)] + [(-15.0 + 7.0 * math.cos(math.radians(a)), 7.0 + 6.0 * math.sin(math.radians(a))) for a in range(0, 181, 10)],
      paper('mouth', '#0d0b0a', None), 0.6, 0.04, name='mine_mouth')
    timber = board('timber', '#5e4632', 'brown', 0.3)
    for x in (-21.5, -8.5):
        L(R(x - 0.6, 0.0, x + 0.6, 12.0), timber, 0.7, 0.1, name='prop')
    L(R(-22.4, 11.4, -7.6, 12.6), timber, 0.75, 0.1, name='lintel')
    L(R(X0, Y0, X1, -4.0), board('ground', '#5a4c3e', 'brown', 0.15), 1.0, 0.1, name='ground')
    # the forge: a stone hearth with coals, the anvil, Brann with his hammer up, sparks
    L(R(8.0, 0.0, 18.0, 6.0, 0.3), paper('hearth', '#5a524a'), 1.2, 0.15, name='hearth')
    L(R(9.0, 4.4, 17.0, 6.0, 0.2), glow('coals', '#ff6a2a', 5.0), 1.4, 0.06, name='coals')
    pc.point('forge', (13.0, 7.0, 4.0), 2600, '#ff7a3a', 2.0)
    iron = paper('anvil', '#2a2624')
    L([(0.5, -1.5), (5.5, -1.5), (4.8, 0.5), (6.8, 1.6), (6.8, 2.6), (-0.6, 2.6), (-1.4, 1.9), (1.2, 0.5)], iron, 1.8, 0.15, name='anvil')
    figure(-4.5, -8.0, 2.0, paper('brann', '#1a1210'), 1.45, 'brann', wide=1.3)
    L(pc.xf(pc.rrect(0.35, 5.0, 0.1), -1.5, 4.0, -0.7), timber, 2.3, 0.08, name='hammer_shaft')
    L(pc.xf(pc.rrect(2.2, 1.3, 0.15), 0.3, 6.0, -0.7), iron, 2.4, 0.12, name='hammer_head')
    for i in range(16):
        a = rnd.uniform(0.2, 2.9)
        d = rnd.uniform(1.0, 4.5)
        L(E(0.12, 0.12, 3.0 + d * math.cos(a), 2.8 + d * math.sin(a), 10), glow('spark', '#ffc04a', 12.0), 2.6, 0.02, name='spark')
    shoot(sc, 'a2', fstop=0.3)


# ------------------------------------------------------------------ a3: the forge gone cold, the Grey Hand over Brann
def shot_a3():
    sc, rnd = begin('#2a3242', 0.55, 0.5)
    L(R(X0, -2.0, X1, Y1), paper('night', '#3a4458', 'water', 0.08), 0.0, 0.1, name='night')
    L(E(1.6, 1.6, 16.0, 16.0), glow('moon', '#c8d2e0', 1.2), 0.1, 0.04, name='moon')
    L(R(X0, Y0, X1, -2.0), board('ground_n', '#5e5850', 'brown', 0.15), 1.0, 0.1, name='ground')
    L(R(8.0, 0.0, 18.0, 6.0, 0.3), paper('hearth_n', '#34302c'), 1.2, 0.15, name='hearth')
    L(R(9.0, 4.4, 17.0, 6.0, 0.2), glow('embers', '#8a2a14', 1.5), 1.4, 0.06, name='embers')
    iron = paper('anvil_n', '#141212')
    L([(0.5, -1.5), (5.5, -1.5), (4.8, 0.5), (6.8, 1.6), (6.8, 2.6), (-0.6, 2.6), (-1.4, 1.9), (1.2, 0.5)], iron, 1.8, 0.15, name='anvil')
    # Brann lying on his side, his hammer fallen away
    body = paper('brann_down', '#120e0c')
    L(E(5.5, 1.3, -6.0, -5.2), body, 2.0, 0.12, name='brann_body')
    L(E(0.95, 0.85, -12.2, -4.8), body, 2.05, 0.1, name='brann_head')
    L(pc.xf(pc.rrect(0.35, 5.0, 0.1), 2.5, -6.2, 1.2), board('shaft_n', '#3e2e22', 'brown', 0.3), 2.1, 0.06, name='hammer_shaft')
    L(pc.xf(pc.rrect(2.2, 1.3, 0.15), 4.6, -5.5, 1.2), iron, 2.15, 0.1, name='hammer_head')
    hooded(-14.5, -8.0, 2.3, paper('grey_hand', '#8a8c94'), 1.35)
    pc.point('cold', (-10.0, 4.0, 10.0), 1500, '#9fb4d8', 3.0)
    shoot(sc, 'a3', fstop=0.3)


# ------------------------------------------------------------------ a4: you down in the rain, the Grey Hand walking off
def shot_a4():
    sc, rnd = begin('#3a4656', 0.55, 0.6)
    L(R(X0, -2.0, X1, Y1), paper('storm', '#56626e', 'water', 0.08), 0.0, 0.1, name='sky')
    L([(X0, 0.5)] + pc.wave_pts(X1 - X0, 1.2, 0.09, 2.0, 5.0, 90) + [(X1, 0.5)], paper('hills_n', '#3a444e'), 0.3, 0.08, name='hills')
    L(R(X0, Y0, X1, 0.8), board('mud_n', '#6a5c4c', 'brown', 0.15), 1.0, 0.1, name='mud')
    puddles(1.12, rnd, 8, '#3e4a56')
    # far off on the road, small, walking away: the Grey Hand
    hooded(12.0, 0.5, 0.9, paper('grey_hand_far', '#22242a'), 0.6, eyes=False)
    # the hero down in the mud, on one arm, near
    you = paper('you_down', '#140e0c')
    L(E(6.0, 1.5, -6.0, -7.4, rot=0.05), you, 2.6, 0.12, name='you_body')
    L(E(1.0, 0.95, 0.6, -5.8), you, 2.65, 0.1, name='you_head')
    L(pc.xf(pc.rrect(0.6, 3.6, 0.2), 1.6, -7.8, 0.3), you, 2.62, 0.1, name='you_arm')
    L(pc.xf(pc.rrect(0.25, 6.0, 0.08), -12.0, -9.0, 1.45), sl.foil('blade', '#7d8791', metal=0.6, rough=0.4, emit=0.1), 2.7, 0.04, name='sword')
    rain(3.5, rnd, 170, '#7f93a6')
    shoot(sc, 'a4', fstop=0.35)


# ------------------------------------------------------------------ a5: the ledger, the torn robe, Magpie turned away
def shot_a5():
    sc, rnd = begin('#2a2018', 0.4, 0.7)
    L(R(X0, Y0, X1, Y1), board('wall', '#4a3a2e', 'brown', 0.12), 0.0, 0.1, name='wall')
    # the torn robe of the Order on a peg: pale cloth, seven-step emblem
    L(R(-17.5, 13.0, -16.5, 14.0, 0.2), board('peg', '#3a2a20', 'brown', 0.3), 0.3, 0.1, name='peg')
    robe = paper('robe', '#cfc8b8', 'white')
    L([(-17.0, 13.5), (-13.5, 11.5), (-12.0, -1.0), (-14.0, -0.4), (-15.2, -1.4), (-16.8, -0.5), (-18.6, -1.6), (-20.4, -0.6), (-22.0, -1.0), (-20.5, 11.5)], robe, 0.4, 0.08, name='robe')
    step = paper('emblem', '#8a2a1a')
    for k in range(7):
        L(R(-19.2 + k * 0.45, 5.0, -18.9 + k * 0.45, 5.4 + k * 0.4), step, 0.5, 0.02, name='step')
    L([(-14.6, 2.0), (-12.6, -1.0), (-13.8, -0.6)], paper('tear', '#4a3a2e'), 0.52, 0.02, name='tear')
    # the table, the ledger open, a candle
    L(R(-4.0, -12.0, 24.0, -2.0), board('table', '#5e4430', 'brown', 0.2), 2.0, 0.15, name='table')
    page = paper('page', '#ecdfc0', 'white')
    L([(2.0, -5.0), (9.0, -4.4), (9.0, 0.6), (2.0, 0.0)], page, 2.2, 0.06, name='page_l')
    L([(9.0, -4.4), (16.0, -5.0), (16.0, 0.0), (9.0, 0.6)], page, 2.21, 0.06, name='page_r')
    ink = paper('ink', '#2a2220', None)
    for k in range(6):
        L(R(3.0, -3.8 + k * 0.6, 8.0 - (k % 3) * 0.8, -3.7 + k * 0.6), ink, 2.25, 0.01, name='line')
        L(R(10.0, -3.8 + k * 0.6, 15.0 - (k % 2) * 1.2, -3.7 + k * 0.6), ink, 2.25, 0.01, name='line')
    L(R(10.0, -0.9, 14.6, -0.7), paper('strike', '#8a2a1a'), 2.27, 0.01, name='strike')
    L(R(19.0, -2.0, 20.2, 2.8, 0.2), paper('candle', '#efe4c8', 'white'), 2.3, 0.1, name='candle')
    L(pc.xf(pc.teardrop_pts(0.7, 1.4), 19.6, 3.5), glow('flame', '#ffcf6a', 10.0), 2.4, 0.04, name='flame')
    pc.point('candle', (19.6, 4.0, 4.0), 900, '#ffb35c', 0.8)
    # Magpie, turned away, in shadow at the right
    figure(23.0, -12.0, 3.4, paper('magpie', '#18120f'), 1.6, 'magpie')
    shoot(sc, 'a5', fstop=0.28)


# ------------------------------------------------------------------ a6: the road south, Sorrel on the cart, Hask's letter
def shot_a6():
    sc, rnd = begin('#f3e2c4', 0.55, 2.0)
    # the sky: rain clouds over the hills on the left, clear and hot to the right
    L(R(X0, 2.0, X1, Y1), paper('sky_s', '#e8cfa4', 'water', 0.08), 0.0, 0.1, name='sky')
    for i in range(9):
        L(pc.xf(pc.blob_pts(rnd.uniform(4.0, 6.5), rnd.uniform(1.6, 2.6), 0.1, i), -27.0 + i * 3.0 + rnd.uniform(-1, 1), rnd.uniform(9.0, 18.0)),
          paper('cloud_n%d' % (i % 2), ('#6d7a86', '#58646e')[i % 2]), 0.1 + 0.02 * i, 0.05, name='cloud')
    rn = paper('rain_s', '#7d8c98', 'water')
    for i in range(40):
        x = rnd.uniform(-28, -6)
        L(pc.xf(pc.rrect(0.07, 1.4, 0.03), x, rnd.uniform(3.0, 10.0), 0.2), rn, 0.29, 0.01, name='rain')
    L(E(2.4, 2.4, 20.0, 14.0), glow('sun', '#fff0c0', 1.5), 0.12, 0.04, name='sun')
    L([(X0, 2.0)] + [(X0 + 26 * s / 30, 2.0 + 3.2 * math.sin(math.pi * s / 30) ** 0.8 + 0.6 * math.sin(s * 0.9)) for s in range(31)] + [(X0 + 26, 2.0)],
      paper('hills_rain', '#55616a'), 0.3, 0.08, name='hills')
    for i in range(4):
        pts = [(-2 + i * 8 + 9 * s / 20, 2.0 + 2.2 * math.sin(math.pi * s / 20) ** 1.5) for s in range(21)]
        L(pts, paper('dune%d' % (i % 2), ('#d99a5a', '#e8b878')[i % 2]), 0.32 + 0.02 * i, 0.06, name='dune')
    L(R(X0, Y0, X1, 2.2), paper('plain', '#c8b07a'), 0.8, 0.1, name='plain')
    L([(-10.0, Y0), (10.0, Y0), (16.0, 2.2), (14.0, 2.2)], board('road', '#d8bc88', 'kraft', 0.2), 1.0, 0.08, name='road')
    # Bartek's cart heading off to the right, Sorrel sitting on its tail, legs dangling
    wood = board('cart', '#7d5e3e', 'brown', 0.3)
    L(R(2.0, -3.0, 12.0, 0.4, 0.2), wood, 1.6, 0.15, name='cart')
    L([(2.4, 0.4)] + [(7.0 + 4.6 * math.cos(math.radians(a)), 0.4 + 3.6 * math.sin(math.radians(a))) for a in range(180, -1, -10)] + [(11.6, 0.4)],
      paper('cover', '#efe3c8'), 1.65, 0.08, name='cover')
    wheel(4.2, -3.6, 1.9, 1.7, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    wheel(10.0, -3.6, 1.9, 1.7, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    figure(2.0, -1.8, 1.9, paper('sorrel', '#3a2420'), 0.55, 'sorrel', wide=0.8)
    L(pc.xf(pc.rrect(0.3, 1.8, 0.1), 1.4, -2.6, 0.3), paper('sorrel_leg', '#3a2420'), 1.85, 0.05, name='leg')
    # Hask's letter in front, out of focus: folded paper, a red seal
    L(pc.xf(pc.rrect(9.0, 6.0, 0.1), -17.0, -8.0, 0.12), paper('letter', '#f2e8d0', 'white'), 6.0, 0.05, name='letter')
    L([(-21.2, -5.6), (-12.8, -4.6), (-17.2, -8.2)], paper('flap', '#e6dabc', 'white'), 6.05, 0.03, name='flap')
    L(E(1.0, 1.0, -17.1, -7.6, 24), paper('seal', '#a32a1e'), 6.1, 0.08, name='seal')
    shoot(sc, 'a6', fstop=0.3)


SHOTS = {'a1': shot_a1, 'a2': shot_a2, 'a3': shot_a3, 'a4': shot_a4, 'a5': shot_a5, 'a6': shot_a6}
if len(ONLY) == 1:
    SHOTS[ONLY[0]]()
else:
    for name in ONLY or SHOTS:
        subprocess.check_call([bpy.app.binary_path, '-b', '--disable-autoexec', '--python', os.path.abspath(__file__), '--', str(SAMPLES), name])
print('STORY done')
