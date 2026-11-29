"""The prologue in Kamionka (#297, docs/SCENARIUSZ.md 4, "Prolog"): four paper dioramas, the same camera, depth of field
and paper as the act 1 scenes (blender/story_act1.py).

  p1  the festival: bunting, lanterns, the First Step's little statue, Fabian's lute, Gruby's pig over the fire
  p2  the brawl: a ring of villagers round two fighters, straw on the ground, Adi chalking the odds
  p3  the goat: tied to a post, a small purse of coins on a barrel beside it
  p4  Bartek's cart on the road out at dawn, the sea and the port of Brackwater far ahead

  python -I tools/blender.py blender/story_prolog.py -- [samples] [shot,...]

Writes assets/story/prolog_<shot>.jpg (1920x1080). The words live in src/data/prologue.ts. People are silhouettes, as in
act 1: no faces in the story pictures.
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
    return sc, random.Random(97)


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
    out = os.path.join(OUT, f'prolog_{name}.jpg')
    sc.render.filepath = out
    bpy.ops.render.render(write_still=True)
    print('STORY', out, flush=True)


def figure(x, y, z, mat, s=1.0, name='figure'):
    """a paper person, front on: a silhouette, as in act 1"""
    L(E(0.75 * s, 0.85 * s, x, y + 6.6 * s), mat, z + 0.1, 0.12, name=name + '_head')
    L([(x - 2.0 * s, y + 5.2 * s), (x + 2.0 * s, y + 5.2 * s), (x + 1.6 * s, y + 1.0 * s), (x + 1.2 * s, y), (x - 1.2 * s, y),
       (x - 1.6 * s, y + 1.0 * s)], mat, z, 0.12, name=name + '_body')
    L(R(x - 0.5 * s, y + 5.0 * s, x + 0.5 * s, y + 6.0 * s, 0.2 * s), mat, z + 0.05, 0.1, name=name + '_neck')


def house(x, w, h, roof, wall, z, rnd):
    """a village house in silhouette against the sky, a lit window"""
    L(R(x - w / 2, 0.0, x + w / 2, h), wall, z, 0.12, name='house')
    L([(x - w / 2 - 0.8, h), (x + w / 2 + 0.8, h), (x, h + w * 0.45)], roof, z + 0.1, 0.1, name='roof')
    if rnd.random() < 0.8:
        wx = x + rnd.uniform(-w / 4, w / 4)
        L(R(wx - 0.6, h * 0.45, wx + 0.6, h * 0.45 + 1.3, 0.1), glow('window', '#ffcf7a', 2.5), z + 0.14, 0.03, name='window')


def bunting(x0, x1, y, sag, z, rnd, n=18):
    """a string of little flags between two poles"""
    cols = ('#c8402a', '#e2b64a', '#3a6a8a', '#f4ecd8', '#5f8a3a')
    pts = [(x0 + (x1 - x0) * t, y - sag * math.sin(math.pi * t)) for t in [i / 40 for i in range(41)]]
    L(pts + [(px, py - 0.08) for px, py in reversed(pts)], paper('string', '#3a2a20', None), z, 0.02, name='string')
    for i in range(n):
        t = (i + 0.5) / n
        px, py = x0 + (x1 - x0) * t, y - sag * math.sin(math.pi * t)
        L([(px - 0.55, py), (px + 0.55, py), (px, py - 1.3)], paper('flag%d' % (i % 5), cols[i % 5]), z + 0.03, 0.03, name='flag')


def lantern(x, y, z, k=6.0):
    L(R(x - 0.06, y + 0.5, x + 0.06, y + 1.4), paper('lantern_cord', '#3a2a20', None), z, 0.02, name='cord')
    L(E(0.55, 0.7, x, y), glow('lantern', '#ffb35c', k), z + 0.04, 0.08, name='lantern')
    pc.point('lantern', (x, y, (z + 0.8) * pc.ZK), 120, '#ffb35c', 0.5)


def fire(x, y, z, s=1.0):
    for k, (col, w, h) in enumerate((('#c8402a', 3.0, 4.2), ('#ec8a2c', 2.2, 3.2), ('#f6cf55', 1.2, 2.0))):
        L(pc.xf(pc.teardrop_pts(w * s, h * s), x, y + h * s * 0.35), glow('fire%d' % k, col, 6.0 + 3 * k), z + 0.08 * k, 0.05, name='fire')
    pc.point('fire', (x, y + 2.0 * s, (z + 1.5) * pc.ZK), 900 * s, '#ff8a3a', 1.5)


def goat(x, y, z, s=1.0):
    """a paper goat in profile, facing left: body, legs, head with a beard and horns"""
    coat = paper('goat', '#efe7d4', 'white')
    coat_d = paper('goat_d', '#d8ccb2', 'white')
    horn = paper('horn', '#8a7a62')
    for dx in (-2.2, -1.4, 1.2, 2.0):
        L(R(x + dx * s - 0.25 * s, y, x + dx * s + 0.25 * s, y + 2.2 * s, 0.1 * s), coat_d, z, 0.1, name='leg')
    L(E(3.2 * s, 1.6 * s, x, y + 3.2 * s), coat, z + 0.1, 0.12, name='body')
    L([(x - 2.6 * s, y + 3.8 * s), (x - 3.3 * s, y + 5.6 * s), (x - 2.6 * s, y + 5.8 * s), (x - 1.8 * s, y + 4.2 * s)], coat, z + 0.15, 0.1, name='neck')
    L(E(1.0 * s, 0.7 * s, x - 3.5 * s, y + 6.0 * s, rot=-0.4), coat, z + 0.2, 0.1, name='head')
    L([(x - 4.0 * s, y + 5.5 * s), (x - 3.6 * s, y + 5.5 * s), (x - 3.85 * s, y + 4.6 * s)], coat_d, z + 0.24, 0.04, name='beard')
    for dx in (-0.1, 0.25):
        L([(x - 3.2 * s + dx * s, y + 6.5 * s), (x - 2.9 * s + dx * s, y + 6.5 * s), (x - 2.2 * s + dx * s, y + 7.8 * s)], horn, z + 0.24 - dx * 0.1, 0.04, name='horn')
    L(E(0.12 * s, 0.12 * s, x - 3.8 * s, y + 6.2 * s, 12), paper('goat_eye', '#2a221e', None), z + 0.26, 0.02, name='eye')
    L([(x + 3.0 * s, y + 3.8 * s), (x + 3.8 * s, y + 4.6 * s), (x + 3.2 * s, y + 3.4 * s)], coat_d, z + 0.12, 0.04, name='tail')


def wheel(x, y, z, r, mat, hub):
    L(E(r, r, x, y, 48), mat, z, 0.15, holes=[list(reversed(E(r * 0.82, r * 0.82, x, y, 48)))], name='rim')
    for i in range(8):
        a = math.pi * i / 4
        L(pc.xf(pc.rrect(r * 1.6, 0.18, 0.05), x, y, a), mat, z + 0.05, 0.08, name='spoke')
    L(E(r * 0.18, r * 0.18, x, y, 20), hub, z + 0.12, 0.08, name='hub')


# ------------------------------------------------------------------ p1: the festival
def shot_p1():
    sc, rnd = begin('#3a2a3a', 0.35, 0.8)
    L(R(X0, Y0, X1, Y1), paper('dusk', '#e8a070', 'water', 0.08), 0.0, 0.1, name='sky')
    L(R(X0, 6.0, X1, Y1), paper('dusk_hi', '#7a5a8a', 'water', 0.08), 0.1, 0.06, name='sky_hi')
    for i, x in enumerate((-24.0, -15.0, -7.0, 9.0, 17.0, 25.0)):
        house(x, rnd.uniform(5.5, 7.5), rnd.uniform(6.0, 8.5), paper('roof%d' % (i % 2), ('#6a3a2a', '#5a3a30')[i % 2]),
              paper('wall%d' % (i % 2), ('#4a3a40', '#3e3038')[i % 2]), 0.6 + 0.05 * i, rnd)
    L(R(X0, Y0, X1, 0.5), board('square', '#7d6450', 'kraft', 0.25), 1.2, 0.1, name='square')
    bunting(-27.0, 27.0, 15.5, 3.0, 1.5, rnd)
    for x in (-18.0, -4.0, 12.0, 22.0):
        lantern(x, 11.0 + rnd.uniform(-0.6, 0.6), 1.6)
    # the First Step's little statue in the middle of the square
    stone = paper('village_stone', '#d8cdb8', 'white')
    L(R(-1.6, 0.0, 1.6, 2.6, 0.1), stone, 1.8, 0.2, name='plinth')
    figure(0.0, 2.6, 2.0, paper('statue', '#ebe3d2', 'white'), 0.55, 'statue')
    L(pc.xf(pc.rrect(0.16, 3.0, 0.05), 1.2, 6.4, -0.35), paper('statue_sword', '#ebe3d2', 'white'), 2.3, 0.05, name='statue_sword')
    # Fabian with his lute on the left, Gruby at the pig on the right, villagers between
    crowd = paper('crowd', '#2a1e24')
    for i, x in enumerate((-20.0, -11.0, 6.5, 15.0)):
        figure(x, -6.0 + rnd.uniform(-0.5, 0.5), 3.0 + 0.1 * i, crowd, rnd.uniform(1.0, 1.25), 'villager')
    figure(-15.0, -9.0, 4.0, paper('fabian', '#3a2a30'), 1.35, 'fabian')
    L(E(1.6, 1.2, -13.4, -1.6, rot=-0.5), board('lute', '#a8743a', 'brown', 0.3), 4.3, 0.12, name='lute')
    L(pc.xf(pc.rrect(0.35, 4.2, 0.1), -11.6, 0.4, -0.95), board('lute_neck', '#6e4b30', 'brown', 0.3), 4.35, 0.08, name='lute_neck')
    figure(19.0, -9.0, 4.0, paper('gruby', '#3a2a30'), 1.7, 'gruby')
    fire(12.0, -9.5, 4.4, 1.0)
    L(R(8.0, -4.5, 16.5, -4.1, 0.1), board('spit', '#4a3a2a', 'brown', 0.3), 4.8, 0.06, name='spit')
    L(E(2.6, 1.3, 12.2, -4.3), paper('pig', '#b86a4a'), 4.9, 0.15, name='pig')
    shoot(sc, 'p1', fstop=0.3)


# ------------------------------------------------------------------ p2: the brawl
def shot_p2():
    sc, rnd = begin('#2e2420', 0.4, 1.6)
    L(R(X0, Y0, X1, Y1), paper('evening', '#d98a5a', 'water', 0.08), 0.0, 0.1, name='sky')
    L(R(X0, Y0, X1, 2.0), board('dirt', '#8a6a48', 'kraft', 0.25), 0.8, 0.1, name='dirt')
    # the ring: villagers all round, the near ones dark and out of focus
    for i in range(9):
        x = -26.0 + i * 6.5 + rnd.uniform(-1, 1)
        figure(x, 1.0, 1.2, paper('ring_far', '#5a3a30'), 0.9, 'ring')
    straw = paper('straw', '#e2c060')
    for i in range(40):
        x, y = rnd.uniform(-22, 22), rnd.uniform(-8, 1.5)
        L(pc.xf(pc.rrect(rnd.uniform(0.6, 1.4), 0.08, 0.03), x, y, rnd.uniform(0, math.pi)), straw, 1.3, 0.02, name='straw')
    # you, small and lean, against the village strongman, big as a door
    figure(-6.5, -6.0, 3.0, paper('you', '#3a2420'), 1.25, 'you')
    figure(6.5, -6.0, 3.0, paper('strongman', '#2a1a18'), 1.75, 'strongman')
    L(pc.xf(pc.rrect(0.3, 5.0, 0.1), -3.6, 2.6, -0.8), board('stick', '#7d5e3e', 'brown', 0.3), 3.3, 0.08, name='stick')
    # Adi's slate of odds on a barrel at the side
    L(R(18.0, -6.0, 23.0, -1.0, 0.3), board('barrel', '#6e4b30', 'brown', 0.3), 3.6, 0.2, name='barrel')
    L(R(17.6, -1.0, 23.4, 3.6, 0.2), paper('slate', '#2a2a2e', None), 3.8, 0.06, name='slate')
    chalk = paper('chalk', '#e8e4dc', 'white')
    for i, w in enumerate((3.6, 2.4, 3.0)):
        L(R(18.4, 2.6 - i * 1.2, 18.4 + w, 2.9 - i * 1.2, 0.1), chalk, 3.9, 0.02, name='odds')
    L(pc.xf(pc.rrect(2.2, 0.3, 0.1), 21.6, 0.6, 0.6), chalk, 3.9, 0.02, name='odds_x')
    # the near ones at the edges, so the two fighters stay in sight
    for x in (-27.0, -20.0, 20.0, 27.5):
        figure(x + rnd.uniform(-1, 1), -14.0, 7.0, paper('ring_near', '#1a1214'), 2.2, 'ring_near')
    shoot(sc, 'p2', fstop=0.28)


# ------------------------------------------------------------------ p3: the goat
def shot_p3():
    sc, rnd = begin('#f3e6d6', 0.55, 2.2)
    L(R(X0, Y0, X1, Y1), paper('morning', '#cfe0e8', 'water', 0.08), 0.0, 0.1, name='sky')
    for i, (col, y0) in enumerate((('#9ab07a', 3.0), ('#7e9a62', 0.5))):
        pts = pc.wave_pts(X1 - X0 + 2, 0.8, 0.12 + 0.05 * i, i * 2.1, y0, 120)
        L(pts + [(X1 + 1, Y0), (X0 - 1, Y0)], paper('hill%d' % i, col, 'water'), 0.5 + 0.5 * i, 0.1, name='hill')
    L(R(X0, Y0, X1, -3.0), board('yard', '#9a7a52', 'kraft', 0.25), 2.0, 0.1, name='yard')
    # a fence behind, the post and the goat on its rope
    rail = board('rail', '#7d5e3e', 'brown', 0.3, rot=1.5708)
    for x in range(-26, 28, 6):
        L(R(x - 0.3, -3.0, x + 0.3, 4.0, 0.1), rail, 2.2, 0.1, name='fence_post')
    L(R(X0, 1.6, X1, 2.2), rail, 2.3, 0.06, name='fence_rail')
    L(R(-9.0, -8.0, -8.0, 3.0, 0.2), board('post', '#5e4530', 'brown', 0.3, rot=1.5708), 3.0, 0.15, name='post')
    goat(-2.0, -9.0, 3.5, 1.3)
    rope = paper('rope', '#c8a46a')
    pts = [(-8.2, 0.5), (-6.0, -1.2), (-4.2, -1.0), (-6.0, -1.5)]
    L([(x, y) for x, y in pts[:3]] + [(-4.0, -0.7), (-6.0, -0.9), (-8.0, 0.9)], rope, 3.6, 0.03, name='rope')
    # the price: a purse of coins on a barrel
    L(R(10.0, -10.0, 16.0, -3.5, 0.4), board('barrel', '#6e4b30', 'brown', 0.3), 3.2, 0.2, name='barrel')
    L(pc.xf(pc.blob_pts(1.6, 1.3, 0.1, 21), 13.8, -2.2), paper('purse', '#8a5a3a'), 3.5, 0.15, name='purse')
    for i in range(5):
        L(E(0.45, 0.45, 11.0 + i * 0.8, -3.2 + (i % 2) * 0.2, 24), sl.foil('coin', '#c99a3e', metal=0.6, rough=0.35, emit=0.2), 3.55 + i * 0.01, 0.05, name='coin')
    shoot(sc, 'p3', fstop=0.3)


# ------------------------------------------------------------------ p4: Bartek's cart on the road
def shot_p4():
    sc, rnd = begin('#f3e6d6', 0.6, 2.4)
    L(R(X0, 2.0, X1, Y1), paper('dawn', '#f2c9a0', 'water', 0.08), 0.0, 0.1, name='sky')
    L(E(3.0, 3.0, -12.0, 5.0), glow('sun', '#ffe6b0', 1.5), 0.15, 0.05, name='sun')
    # far off: the sea and Brackwater's walls and arena on the shore
    L(R(X0, 2.0, X1, 4.2), paper('sea', '#5a86a8', 'water'), 0.4, 0.06, name='sea')
    port = paper('port', '#8a7a8a')
    L(R(8.0, 4.0, 22.0, 6.0, 0.1), port, 0.5, 0.06, name='walls')
    L(E(2.6, 1.6, 15.0, 6.4), port, 0.55, 0.06, name='arena')
    for x in (9.0, 12.0, 19.0, 21.0):
        L(R(x - 0.5, 4.0, x + 0.5, 7.6), port, 0.52, 0.05, name='tower')
    for i, (col, y0) in enumerate((('#9ab07a', 1.5), ('#86a06a', -2.0))):
        pts = pc.wave_pts(X1 - X0 + 2, 0.6, 0.1 + 0.05 * i, i * 1.3, y0, 120)
        L(pts + [(X1 + 1, Y0), (X0 - 1, Y0)], paper('field%d' % i, col, 'water'), 1.0 + 0.6 * i, 0.1, name='field')
    # the road running off towards the port
    L([(-8.0, Y0), (12.0, Y0), (3.0, 1.2), (1.5, 1.2)], board('road', '#c8a878', 'kraft', 0.2), 2.4, 0.08, name='road')
    # the cart: a box, two wheels, Bartek on the seat, you behind with a bundle, the ox in front
    wood = board('cart', '#7d5e3e', 'brown', 0.3)
    L(R(-6.0, -6.0, 6.0, -2.0, 0.2), wood, 3.4, 0.2, name='cart')
    wheel(-3.5, -7.0, 3.8, 2.2, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    wheel(3.5, -7.0, 3.8, 2.2, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    figure(-3.0, -2.0, 3.6, paper('bartek', '#3a2a30'), 0.9, 'bartek')
    figure(2.0, -2.0, 3.5, paper('you_cart', '#4a3028'), 0.8, 'you')
    L(pc.xf(pc.blob_pts(1.2, 0.9, 0.1, 33), 4.4, -1.3), paper('bundle', '#b89a6a'), 3.6, 0.1, name='bundle')
    ox = paper('ox', '#5a4a3a')
    L(E(3.4, 2.0, -11.5, -4.4), ox, 3.3, 0.15, name='ox')
    for dx in (-14.0, -12.6, -10.6, -9.2):
        L(R(dx - 0.35, -9.5, dx + 0.35, -5.5, 0.1), ox, 3.2, 0.1, name='ox_leg')
    L(E(1.2, 1.0, -15.4, -3.4), ox, 3.4, 0.12, name='ox_head')
    L(R(-14.0, -3.4, -6.0, -3.0, 0.1), wood, 3.5, 0.05, name='shaft')
    # wild flowers along the near verge, out of focus
    for i in range(18):
        x = rnd.uniform(X0, X1)
        L(E(0.5, 0.5, x, rnd.uniform(-11.5, -9.5), 14), paper('flower%d' % (i % 3), ('#e2b64a', '#c8402a', '#f4ecd8')[i % 3]), 7.0, 0.03, name='flower')
    shoot(sc, 'p4', fstop=0.3)


SHOTS = {'p1': shot_p1, 'p2': shot_p2, 'p3': shot_p3, 'p4': shot_p4}
if len(ONLY) == 1:
    SHOTS[ONLY[0]]()
else:
    for name in ONLY or SHOTS:
        subprocess.check_call([bpy.app.binary_path, '-b', '--disable-autoexec', '--python', os.path.abspath(__file__), '--', str(SAMPLES), name])
print('STORY done')
