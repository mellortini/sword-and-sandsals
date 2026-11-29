"""Dungeon backgrounds (#309) as layered paper dioramas, framed like the arena (blender/arena.py): the fighters' plane is
50.5 x 28.4 units (x -25.25..25.25, y -9.5..18.9), the feet line about y = -4.5, the same perspective camera and depth of
field, so the puppets stand on the floor exactly as they do on the sand.

  port-sewers   the Port Sewers: brick vaults, a channel of black water behind the walkway, an outflow pipe, an iron
                grate, moss and two torches

  python -I tools/blender.py blender/dungeon_bg.py -- <dungeon-id> [samples]

Writes assets/bg/dungeon_<id>.jpg (1920x1080); the dungeon scene (src/scenes/dungeon.ts) draws it behind the fight.
"""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_lib as sl  # noqa: E402
pc = sl.pc

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
DUNGEON = argv[0] if argv else 'port-sewers'
S = int(argv[1]) if len(argv) > 1 else 96
W, H = 1920, 1080
OUT = os.path.join(sl.GAME, 'assets', 'bg', f'dungeon_{DUNGEON.replace("-", "_")}.jpg')
X0, X1, Y0, Y1 = -27.0, 27.0, -10.5, 20.5


def L(pts, mat, z, h=0.15, holes=(), name='l'):
    return pc.layer(pts, mat, h=h, z=z, holes=holes, name=name, bevel=0.015)


def R(x0, y0, x1, y1, r=0.0):
    return pc.xf(pc.rrect(x1 - x0, y1 - y0, r), (x0 + x1) / 2, (y0 + y1) / 2)


def E(rx, ry, x, y, n=40):
    return pc.xf(pc.ellipse_pts(rx, ry, n), x, y)


def paper(name, col, fiber='washi', scale=0.15):
    return sl.tex_paper(name, col, fiber, 0.9, scale=scale)


def board(name, col, kind='brown', scale=0.2, rot=0.0):
    return sl.tex_board(name, kind, tint=col, scale=scale, rot=rot)


def arch_pts(cx, base, half, rise, n=24):
    """an arched opening: straight sides from `base`, a round top"""
    pts = [(cx - half, base)]
    for i in range(n + 1):
        a = math.pi - math.pi * i / n
        pts.append((cx + half * math.cos(a), base + rise + half * 0.9 * math.sin(a)))
    pts.append((cx + half, base))
    return pts


def bricks(x0, y0, x1, y1, z, mats, rnd, bw=2.2, bh=0.9):
    """a wall of paper bricks over a dark mortar backing"""
    L(R(x0, y0, x1, y1), paper('mortar', '#2a221e', None), z, 0.08, name='mortar')
    y, row = y0, 0
    while y < y1:
        x = x0 - (row % 2) * bw / 2
        while x < x1:
            if rnd.random() > 0.04:
                L(R(max(x0, x + 0.06), y + 0.06, min(x1, x + bw - 0.06), min(y1, y + bh - 0.06), 0.05), rnd.choice(mats), z + 0.1, 0.06, name='brick')
            x += bw
        y += bh
        row += 1


def torch(x, y, z, rnd):
    L(R(x - 0.18, y - 2.2, x + 0.18, y, 0.06), board('torch', '#4a3424', 'brown', 0.3), z, 0.1, name='torch')
    L(R(x - 0.5, y - 2.4, x + 0.5, y - 2.0, 0.05), sl.foil('bracket', '#5f646c', metal=0.6, rough=0.5, emit=0.08), z + 0.1, 0.05, name='bracket')
    for k, (col, w, h) in enumerate((('#c8402a', 0.9, 1.6), ('#ec8a2c', 0.65, 1.2), ('#f6cf55', 0.35, 0.7))):
        L(pc.xf(pc.teardrop_pts(w, h), x, y + h * 0.4), pc.glow_mat('torch_fire%d' % k, col, 7.0 + 3 * k), z + 0.15 + 0.05 * k, 0.04, name='fire')
    pc.point('torch', (x, y + 1.0, (z + 1.2) * pc.ZK), 1600, '#ff9a4a', 1.2)


def port_sewers(sc, rnd):
    # the back: brick vaults one behind another, darker as they go
    bricks(X0, -1.0, X1, Y1, 0.0, [paper('brick_far%d' % i, c) for i, c in enumerate(('#4a3a32', '#423228', '#513f34'))], rnd)
    dark = paper('vault_dark', '#120d0c', None)
    for cx in (-18.0, 0.0, 18.0):
        L(arch_pts(cx, -1.0, 6.2, 5.0), dark, 0.3, 0.06, name='vault')
        L(arch_pts(cx, -1.0, 3.6, 3.2), paper('vault_deeper', '#070505', None), 0.36, 0.04, name='vault_deep')
    # the near arches framing the scene, in warmer bricks
    near = [paper('brick%d' % i, c) for i, c in enumerate(('#7a5a44', '#6e5040', '#86644a'))]
    for x0, x1 in ((X0, -22.5), (22.5, X1)):
        bricks(x0, -1.0, x1, Y1, 1.0, near, rnd)
    span = [(X0, Y1), (X1, Y1), (X1, 13.0)] + [(22.5 * math.cos(math.pi * i / 30), 9.0 + 4.6 * math.sin(math.pi * i / 30)) for i in range(31)] + [(X0, 13.0)]
    L(span, paper('ceiling', '#3a2a22'), 1.1, 0.12, name='near_arch')
    for i in range(1, 30, 2):   # the arch's edge stones catch the light
        a = math.pi * i / 30
        x, y = 22.5 * math.cos(a), 9.0 + 4.6 * math.sin(a)
        L(pc.xf(pc.rrect(1.2, 0.45, 0.06), x, y, a - math.pi / 2), near[i % 3], 1.25, 0.05, name='voussoir')
    # the outflow pipe on the back wall, a dribble of water, and the iron grate under the middle vault
    pipe = sl.foil('pipe', '#6a5a48', metal=0.4, rough=0.6, emit=0.06)
    L(R(-24.0, 6.0, -15.0, 7.6, 0.3), pipe, 0.5, 0.2, name='pipe')
    L(E(0.9, 0.9, -15.0, 6.8), paper('pipe_mouth', '#0a0807', None), 0.75, 0.04, name='pipe_mouth')
    water_l = paper('dribble', '#6f8f86', 'water')
    L([(-15.3, 6.4), (-14.6, 6.4), (-14.2, -0.6), (-15.6, -0.6)], water_l, 0.7, 0.03, name='dribble')
    iron = sl.foil('grate', '#3f4246', metal=0.6, rough=0.5, emit=0.05)
    for i in range(7):
        L(R(-2.6 + i * 0.86 - 0.12, -1.0, -2.6 + i * 0.86 + 0.12, 4.4), iron, 0.45, 0.06, name='bar')
    L(R(-3.0, 1.6, 3.0, 1.95), iron, 0.5, 0.05, name='crossbar')
    # moss and slime along the stones
    moss = paper('moss', '#4a5a2e')
    for i in range(30):
        x = rnd.uniform(X0, X1)
        L(pc.xf(pc.blob_pts(rnd.uniform(0.4, 1.1), rnd.uniform(0.15, 0.35), 0.15, i), x, rnd.uniform(-0.8, 0.4)), moss, 1.3, 0.03, name='moss')
    # the channel of black water behind the walkway, with a few pale ripples and floating rubbish
    L(R(X0, -2.2, X1, -0.8), paper('channel', '#1b2624', 'water', 0.08), 1.4, 0.06, name='channel')
    for i in range(3):
        pts = pc.wave_pts(X1 - X0 + 2, 0.06, 0.6 + 0.2 * i, i * 2.0, -1.2 - 0.3 * i, 160)
        L(pts + [(x, y - 0.06) for x, y in reversed(pts)], paper('ripple', '#4f6660', 'water'), 1.5 + 0.02 * i, 0.02, name='ripple')
    L(pc.xf(pc.rrect(1.6, 0.4, 0.1), 9.0, -1.3, 0.2), board('plank', '#5e4530', 'brown', 0.3), 1.6, 0.05, name='plank')
    # the walkway: wet flagstones where the fighters stand
    stone = [paper('flag%d' % i, c, 'washi') for i, c in enumerate(('#6a5e52', '#62564a', '#74685a'))]
    L(R(X0, Y0, X1, -2.2), paper('walk_mortar', '#2e2622', None), 2.0, 0.1, name='walk')
    y, row = -2.4, 0
    while y > Y0:
        h = 1.4 + (row * 0.5)
        x = X0 - (row % 2) * 2.0
        while x < X1:
            w = rnd.uniform(3.2, 4.6)
            L(R(x + 0.08, y - h + 0.08, x + w - 0.08, y - 0.08, 0.1), rnd.choice(stone), 2.1 + 0.01 * row, 0.06, name='flagstone')
            x += w
        y -= h
        row += 1
    L(R(X0, -2.5, X1, -2.2), paper('kerb', '#857766'), 2.3, 0.08, name='kerb')
    for i in range(8):   # puddles catching the torchlight
        x, y = rnd.uniform(-22, 22), rnd.uniform(-9.0, -3.5)
        L(pc.xf(pc.blob_pts(rnd.uniform(0.8, 1.8), rnd.uniform(0.15, 0.3), 0.1, 40 + i), x, y), paper('puddle', '#2f3e3c', 'water'), 2.4, 0.02, name='puddle')
    torch(-21.0, 9.5, 1.5, rnd)
    torch(21.0, 9.5, 1.5, rnd)
    return 2.1


BUILDERS = {'port-sewers': port_sewers}

sc = sl.setup(samples=S, world='#1a1412', world_strength=0.2, sun_strength=0.5)
sc.render.film_transparent = False
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.color_mode = 'RGB'
sc.render.image_settings.quality = 90
floor_z = BUILDERS[DUNGEON](sc, random.Random(11))

fz = floor_z * pc.ZK + 0.2
cam = sc.camera
cam.data.type = 'PERSP'
cam.data.lens = 50
cam.data.sensor_width = 36
cam.data.sensor_fit = 'HORIZONTAL'
dist = 50.5 * 50 / 36
cam.location = (0, 4.7, fz + dist)
cam.rotation_euler = (0, 0, 0)
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = dist
cam.data.dof.aperture_fstop = 0.35
cam.data.clip_end = 1000
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('DUNGEON', OUT, flush=True)
