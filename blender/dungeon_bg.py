"""Dungeon backgrounds (#309) as layered paper dioramas, framed like the arena (blender/arena.py): the fighters' plane is
50.5 x 28.4 units (x -25.25..25.25, y -9.5..18.9), the feet line about y = -4.5, the same perspective camera and depth of
field, so the puppets stand on the floor exactly as they do on the sand.

  port-sewers      the Port Sewers: brick vaults, a channel of black water behind the walkway, an outflow pipe, an iron
                   grate, moss and two torches
  flooded-mines    the Flooded Mines (#388): rock, pit props, a mine cart on rails, water over the planks, lanterns
  dune-tombs       the Tombs Under the Dune (#388): sandstone, niches with jars, a carved band, a shaft of light, sand
  arena-crypts     the Crypts Under the Arena (#388): burial niches with skulls, sarcophagi, candles, bones
  first-step-tomb  the Tomb of the First Step (#388): a stone chest with the last scroll and a wooden spoon, his relief
  the-pits         the Pits (#388): an iron grate, hanging chains, stained sand, a railing with watchers above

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


def flagstones(stone, mortar, rnd, z=2.0, y_top=-2.2):
    """the floor in front where the fighters stand: rows of stones growing towards the viewer"""
    L(R(X0, Y0, X1, y_top), mortar, z, 0.1, name='walk')
    y, row = y_top - 0.2, 0
    while y > Y0:
        h = 1.4 + (row * 0.5)
        x = X0 - (row % 2) * 2.0
        while x < X1:
            w = rnd.uniform(3.2, 4.6)
            L(R(x + 0.08, y - h + 0.08, x + w - 0.08, y - 0.08, 0.1), rnd.choice(stone), z + 0.1 + 0.01 * row, 0.06, name='flagstone')
            x += w
        y -= h
        row += 1


def rock_wall(z, mats, rnd, y0=-2.2, y1=Y1, n=70):
    """a wall of rough rock: blobs of dark paper over a darker backing"""
    L(R(X0, y0, X1, y1), paper('rock_back', '#1c1714', None), z, 0.08, name='rock_back')
    for i in range(n):
        x, y = rnd.uniform(X0, X1), rnd.uniform(y0, y1)
        L(pc.xf(pc.blob_pts(rnd.uniform(1.4, 3.4), rnd.uniform(1.0, 2.4), 0.12, i), x, y), rnd.choice(mats), z + 0.08 + 0.005 * (i % 10), 0.06, name='rock')


def candle(x, y, z, h=1.4):
    L(R(x - 0.25, y, x + 0.25, y + h, 0.08), paper('wax', '#efe3c4', 'white'), z, 0.1, name='candle')
    L(pc.xf(pc.teardrop_pts(0.28, 0.6), x, y + h + 0.28), pc.glow_mat('candle_flame', '#ffb347', 10.0), z + 0.12, 0.04, name='flame')
    pc.point('candle', (x, y + h + 0.6, (z + 0.8) * pc.ZK), 220, '#ffb35c', 0.3)


def flooded_mines(sc, rnd):
    rock_wall(0.0, [paper('rock%d' % i, c) for i, c in enumerate(('#3a332c', '#433a31', '#4b4136'))], rnd)
    wood = board('prop', '#6e4b30', 'brown', 0.3, rot=1.5708)
    beam = board('beam', '#5e4530', 'brown', 0.3)
    for x in (-20.0, -6.0, 8.0, 22.0):   # pit props: two posts and a cap
        for dx in (-2.4, 2.4):
            L(R(x + dx - 0.45, -2.2, x + dx + 0.45, 11.0, 0.1), wood, 0.8, 0.15, name='post')
        L(R(x - 3.4, 10.6, x + 3.4, 11.6, 0.1), beam, 0.95, 0.15, name='cap')
    # rails and a mine cart full of ore on the back level
    iron = sl.foil('rail', '#4a4d52', metal=0.6, rough=0.5, emit=0.05)
    L(R(X0, -0.6, X1, -0.35), iron, 1.0, 0.05, name='rail')
    L([(-14.0, -0.3), (-8.0, -0.3), (-7.4, 3.0), (-14.6, 3.0)], sl.foil('cart', '#6a5a48', metal=0.4, rough=0.6, emit=0.06), 1.1, 0.15, name='cart')
    ore = paper('ore', '#7a6a52')
    for i in range(6):
        L(pc.xf(pc.blob_pts(0.8, 0.5, 0.15, 50 + i), -13.5 + i * 1.1, 3.2 + (i % 2) * 0.3), ore, 1.25, 0.06, name='ore')
    for dx in (-12.5, -9.5):
        L(E(0.9, 0.9, dx, -0.4, 24), iron, 1.2, 0.08, name='wheel')
    # black water over the boards, the walkway of planks in front
    L(R(X0, -2.2, X1, -0.6), paper('mine_water', '#1a2a2e', 'water', 0.08), 1.4, 0.06, name='water')
    planks = [board('plank%d' % i, c, 'brown', 0.3) for i, c in enumerate(('#7d5e3e', '#6e5236', '#86663f'))]
    flagstones(planks, paper('mine_mud', '#241d18', None), rnd)
    for x in (-20.0, 8.0):
        L(R(x - 0.06, 7.0, x + 0.06, 9.6), paper('lamp_cord', '#2a221e', None), 1.3, 0.02, name='cord')
        L(E(0.6, 0.75, x, 6.4), pc.glow_mat('mine_lamp', '#ffcf7a', 6.0), 1.35, 0.08, name='lamp')
        pc.point('lamp', (x, 6.4, 2.0 * pc.ZK), 1400, '#ffbf6a', 0.6)
    return 2.1


def dune_tombs(sc, rnd):
    sand = [paper('sandstone%d' % i, c) for i, c in enumerate(('#b98a52', '#a87a48', '#c4965e'))]
    bricks(X0, -2.2, X1, Y1, 0.0, sand, rnd, bw=3.2, bh=1.4)
    dark = paper('niche', '#2a1a10', None)
    for x in (-18.0, -6.0, 6.0, 18.0):   # niches with jars
        L(arch_pts(x, 2.0, 2.2, 2.6), dark, 0.3, 0.05, name='niche')
        L(pc.xf(pc.blob_pts(0.9, 1.3, 0.08, int(x)), x, 3.6), paper('jar', '#8a4a2a'), 0.4, 0.08, name='jar')
    band = paper('carving', '#7a5230')
    for i in range(16):   # a carved band of little figures and suns
        x = -26.0 + i * 3.4
        L(E(0.5, 0.5, x, 12.5, 18) if i % 2 else R(x - 0.3, 11.8, x + 0.3, 13.2, 0.1), band, 0.4, 0.03, name='carving')
    L(R(X0, 11.2, X1, 11.5), band, 0.35, 0.03, name='band_line')
    # light falls from a crack in the ceiling
    pc.point('shaft', (5.0, 16.0, 2.5 * pc.ZK), 2600, '#ffe0a0', 2.0)
    flagstones([paper('tomb_floor%d' % i, c) for i, c in enumerate(('#a07a4e', '#94704a', '#ab8556'))], paper('tomb_mortar', '#3a2a1c', None), rnd)
    drift = paper('drift', '#d9b77a', 'washi')
    for i in range(5):   # sand blown in over the floor
        x = rnd.uniform(-24, 24)
        L(pc.xf(pc.blob_pts(rnd.uniform(3, 6), 0.6, 0.2, 70 + i), x, rnd.uniform(-9, -3)), drift, 2.4, 0.03, name='drift')
    torch(-21.0, 8.5, 1.5, rnd)
    torch(21.0, 8.5, 1.5, rnd)
    return 2.1


def arena_crypts(sc, rnd):
    stone = [paper('crypt%d' % i, c) for i, c in enumerate(('#5a5650', '#524e48', '#625e56'))]
    bricks(X0, -2.2, X1, Y1, 0.0, stone, rnd, bw=2.8, bh=1.2)
    dark = paper('loculus', '#0e0c0b', None)
    bone = paper('bone', '#e8e0cc', 'white')
    for row, y in enumerate((2.0, 6.0, 10.0)):   # burial niches, a skull in some
        for col in range(7):
            x = -21.0 + col * 7.0 + (row % 2) * 1.5
            L(R(x - 2.2, y, x + 2.2, y + 2.4, 0.2), dark, 0.3, 0.04, name='loculus')
            if rnd.random() < 0.55:
                L(E(0.6, 0.55, x, y + 0.9, 24), bone, 0.4, 0.06, name='skull')
                for dx in (-0.22, 0.22):
                    L(E(0.14, 0.14, x + dx, y + 0.95, 12), dark, 0.47, 0.02, name='eye')
    lid = paper('lid', '#7a756c')
    for x in (-12.0, 12.0):   # sarcophagi on the back level
        L(R(x - 4.0, -2.0, x + 4.0, 0.6, 0.2), lid, 1.0, 0.2, name='sarcophagus')
        L(R(x - 4.3, 0.5, x + 4.3, 1.1, 0.2), paper('lid_top', '#8a857a'), 1.2, 0.08, name='lid_top')
        candle(x - 3.0, 1.1, 1.3)
        candle(x + 3.2, 1.1, 1.3, 1.0)
    flagstones(stone, paper('crypt_mortar', '#1c1a18', None), rnd)
    for i in range(10):   # bones on the floor
        L(pc.xf(pc.rrect(rnd.uniform(1.0, 1.8), 0.22, 0.1), rnd.uniform(-24, 24), rnd.uniform(-9.5, -3.5), rnd.uniform(0, 3)), bone, 2.4, 0.03, name='bone')
    return 2.1


def first_step_tomb(sc, rnd):
    stone = [paper('fs%d' % i, c) for i, c in enumerate(('#4e4a52', '#46424a', '#56525a'))]
    bricks(X0, -2.2, X1, Y1, 0.0, stone, rnd, bw=3.0, bh=1.3)
    # his relief on the back wall: a cobbler-Master mid-step, sword up
    relief = paper('relief', '#8a8690')
    L(arch_pts(0.0, 0.0, 7.0, 8.0), paper('relief_niche', '#2a272e', None), 0.3, 0.05, name='niche')
    L(E(1.1, 1.25, 0.2, 12.0), relief, 0.4, 0.06, name='head')
    L([(-1.6, 10.6), (1.8, 10.6), (1.4, 5.0), (-1.2, 5.0)], relief, 0.4, 0.06, name='body')
    L([(-1.0, 5.0), (0.2, 5.0), (-2.2, 1.0), (-3.2, 1.2)], relief, 0.42, 0.05, name='leg_back')
    L([(0.4, 5.0), (1.4, 5.0), (2.8, 1.0), (1.8, 0.8)], relief, 0.42, 0.05, name='leg_front')
    L([(1.6, 10.2), (4.4, 13.8), (4.0, 14.2), (1.2, 10.8)], relief, 0.44, 0.04, name='arm')
    L(R(4.0, 13.8, 4.4, 17.6), relief, 0.46, 0.03, name='sword')
    # the stone chest in front of it, the scroll and the wooden spoon on the lid
    chest = paper('chest', '#6a6670')
    L(R(-7.0, -2.0, 7.0, 2.4, 0.2), chest, 1.0, 0.25, name='chest')
    L(R(-7.4, 2.2, 7.4, 3.0, 0.2), paper('chest_lid', '#7a7680'), 1.3, 0.1, name='lid')
    L(R(-3.4, 3.0, 1.0, 3.9, 0.4), paper('scroll', '#efe6cf', 'white'), 1.45, 0.08, name='scroll')
    L(R(-3.8, 3.0, -3.2, 3.9, 0.2), board('scroll_end', '#7d5e3e', 'brown', 0.3), 1.5, 0.06, name='scroll_end')
    L(R(2.2, 3.1, 5.6, 3.4, 0.1), board('spoon', '#a8743a', 'brown', 0.3), 1.45, 0.04, name='spoon_handle')
    L(E(0.6, 0.4, 5.9, 3.25, 20), board('spoon_bowl', '#a8743a', 'brown', 0.3), 1.5, 0.05, name='spoon_bowl')
    for x in (-9.0, 9.0):
        candle(x, -2.0, 1.4, 1.8)
    flagstones(stone, paper('fs_mortar', '#18161a', None), rnd)
    return 2.1


def the_pits(sc, rnd):
    rock_wall(0.0, [paper('pit_rock%d' % i, c) for i, c in enumerate(('#3e2e26', '#46342a', '#4e3a2e'))], rnd, y0=-2.2, y1=10.0)
    # the railing above with watchers in silhouette, torchlight on them
    L(R(X0, 10.0, X1, Y1), paper('pit_dark', '#120c0a', None), 0.2, 0.06, name='above')
    crowd = paper('pit_crowd', '#2a1c18')
    for i in range(14):
        x = -26.0 + i * 4.0 + rnd.uniform(-0.6, 0.6)
        L(E(0.7, 0.8, x, 13.4, 20), crowd, 0.3, 0.06, name='head')
        L([(x - 1.6, 10.2), (x + 1.6, 10.2), (x + 1.2, 12.6), (x - 1.2, 12.6)], crowd, 0.3, 0.06, name='body')
    iron = sl.foil('pit_iron', '#3f4246', metal=0.6, rough=0.5, emit=0.05)
    L(R(X0, 10.0, X1, 10.6), iron, 0.6, 0.06, name='rail')
    for i in range(18):
        L(R(-26.0 + i * 3.0 - 0.1, 10.6, -26.0 + i * 3.0 + 0.1, 12.0), iron, 0.6, 0.04, name='baluster')
    # the gate the fighters come through, chains hanging
    L(arch_pts(0.0, -2.2, 5.0, 4.0), paper('pit_gate', '#0a0706', None), 0.4, 0.05, name='gate')
    for i in range(9):
        L(R(-4.0 + i * 1.0 - 0.12, -2.2, -4.0 + i * 1.0 + 0.12, 5.4), iron, 0.5, 0.05, name='bar')
    for x in (-16.0, -11.0, 12.0, 17.0):
        y = 10.0
        for k in range(8):
            L(E(0.25, 0.4, x, y - k * 0.75, 12), iron, 0.7 + 0.01 * (k % 2), 0.03, name='link')
    # sand, stained
    sand = [paper('pit_sand%d' % i, c) for i, c in enumerate(('#8a6a48', '#7e6042', '#94744e'))]
    flagstones(sand, paper('pit_floor', '#3a2a1c', None), rnd)
    for i in range(6):
        L(pc.xf(pc.blob_pts(rnd.uniform(0.8, 1.6), rnd.uniform(0.3, 0.6), 0.2, 90 + i), rnd.uniform(-22, 22), rnd.uniform(-9, -3)), paper('stain', '#5a2018'), 2.4, 0.02, name='stain')
    torch(-21.0, 7.5, 1.5, rnd)
    torch(21.0, 7.5, 1.5, rnd)
    return 2.1


BUILDERS = {
    'port-sewers': port_sewers, 'flooded-mines': flooded_mines, 'dune-tombs': dune_tombs, 'arena-crypts': arena_crypts,
    'first-step-tomb': first_step_tomb, 'the-pits': the_pits,
}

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
