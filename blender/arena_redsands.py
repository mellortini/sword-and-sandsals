"""Red Sands arena (#69): a caravan town's sand yard at the desert's edge, at noon, in the wind.

Big shapes first, because the game blurs and dims everything above the floor: a hot pale sky with streaks of blown
sand, red dunes and mesas, the caravan town (sandstone towers with domes, palms), a sandstone wall with arches and
striped awnings, a crowd in headscarves and bright robes under a few cloth sunshades, a sandstone barrier with striped
banners and braziers, and a floor of sand paper with ripples the wind drew (the floor stays sharp in the game).

  python -I tools/blender.py blender/arena_redsands.py -- <name.png> [W H samples]

Writes <name>_empty.png, <name>_people.png and <name>_people.json.
"""
import math, os, sys, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import arena_lib as al  # noqa: E402
sl, pc, L, R = al.sl, al.pc, al.L, al.R
X0, X1, Y0, Y1 = al.X0, al.X1, al.Y0, al.Y1

OUT, W, H, S = al.args('arena_redsands.png')
sc = al.setup(W, H, S, world='#f3dfc0', world_strength=0.8, sun_strength=3.0)
rnd = random.Random(69)


def paper(name, colour, fiber='washi', scale=0.12, k=0.9):
    return sl.tex_paper('rs_' + name, colour, fiber, k, scale=scale)


def board(name, kind, colour, scale=0.1, rot=0.0, nrm=0.6, rough=0.9):
    return sl.tex_board('rs_' + name, kind, tint=colour, scale=scale, rot=rot, nrm=nrm, rough=rough)


warm = sl.foil('rs_lamp', '#f0a24a', metal=0.0, rough=0.7, emit=1.0)
flame = sl.foil('rs_flame', '#e06a20', metal=0.0, rough=0.7, emit=0.9)
bronze = sl.foil('rs_bronze', '#c9953f', metal=0.6, rough=0.35, emit=0.15)

# ---------------------------------------------------------------- hot sky with blown sand
L(R(X0, 8, X1, Y1), paper('sky', '#e9d6b4', 'water', 0.08, 0.7), 0.0, 0.1, name='sky')
L(R(X0, 8, X1, 15.6), paper('sky_lo', '#f3e2c4', 'water', 0.08, 0.7), 0.1, 0.05, name='sky_band')
L(al.ellipse(15.5, 18.2, 1.6, 1.6, 40), sl.foil('rs_sun', '#fff0c8', metal=0.0, rough=0.8, emit=0.9), 0.12, 0.04, name='sun')
haze = paper('haze', '#e2b98a', 'water', 0.15)
for i in range(7):
    y = 16.0 + i * 0.6 + rnd.uniform(-0.2, 0.2)
    x = X0 + rnd.uniform(0, 30)
    L(pc.xf(pc.blob_pts(rnd.uniform(5, 9), rnd.uniform(0.12, 0.22), 0.1, i), x, y, rnd.uniform(-0.04, 0.04)), haze, 0.2 + 0.02 * i, 0.03, name='streak')

# ---------------------------------------------------------------- skyline: mesas, dunes, the caravan town, palms
mesa = paper('mesa', '#b8613e')
mesa_d = paper('mesa_d', '#9a4c32')
for mx, top, half in ((-21.0, 16.4, 6.0), (-6.0, 15.2, 4.0), (19.5, 16.8, 7.0)):
    L([(mx - half, 12.5), (mx - half * 0.7, top), (mx + half * 0.75, top), (mx + half, 12.5)], mesa, 0.5, 0.08, name='mesa')
    for k in range(3):
        y = top - 0.9 - k * 0.9
        L(R(mx - half * (0.72 + 0.08 * k), y - 0.12, mx + half * (0.77 + 0.07 * k), y + 0.05), mesa_d, 0.55, 0.02, name='stratum')
dune = [paper('dune_a', '#d4874e'), paper('dune_b', '#e0a265')]
for i in range(5):
    pts = [(X0 + i * 11 - 6 + 16 * s / 30, 12.3 + 2.0 * math.sin(math.pi * s / 30) ** 1.5) for s in range(31)]
    L(pts, dune[i % 2], 0.65 + 0.02 * i, 0.06, name='dune')
sand = paper('town_wall', '#e6c48e', scale=0.2)
sand_d = paper('town_wall_d', '#c99a62', scale=0.2)
dome = paper('dome', '#c8743e', scale=0.2)
for tx, th, tw in ((-14.0, 4.6, 1.5), (-10.6, 3.4, 2.4), (-2.0, 5.4, 1.3), (2.6, 3.0, 3.2), (8.4, 4.2, 1.8), (12.0, 3.2, 2.6)):
    L(R(tx - tw / 2, 12.4, tx + tw / 2, 12.4 + th), sand if tw < 2 else sand_d, 0.8, 0.1, name='tower')
    L([(tx - tw / 2, 12.4 + th)] + [(tx + tw / 2 * math.cos(math.pi - math.pi * a / 16), 12.4 + th + tw * 0.55 * math.sin(math.pi * a / 16)) for a in range(17)],
      dome, 0.85, 0.06, name='dome')
    for k in range(int(th // 1.4)):
        L(R(tx - 0.18, 13.0 + k * 1.4, tx + 0.18, 13.6 + k * 1.4, 0.1), paper('window', '#4a2a1e'), 0.9, 0.02, name='window')
palm_leaf = paper('palm', '#5f7d3a')
trunk = board('trunk', 'brown', '#7a5636', 0.3)


def palm(x, base, h, z):
    L([(x - 0.12, base), (x + 0.12, base), (x + 0.3, base + h), (x + 0.1, base + h)], trunk, z, 0.05, name='palm_trunk')
    for k in range(6):
        a = math.radians(-20 + k * 44)
        L(pc.xf(pc.blob_pts(1.3, 0.22, 0.06, k), x + 0.2 + 1.0 * math.cos(a), base + h + 0.25 * math.sin(a) - 0.2, a * 0.5 + (0.3 if k > 2 else -0.3)),
          palm_leaf, z + 0.04, 0.03, name='frond')


for x, h in ((-24.0, 3.6), (-17.5, 3.0), (-7.8, 3.8), (5.6, 3.2), (15.8, 3.9), (23.5, 3.1)):
    palm(x, 12.3, h, 1.0 + rnd.uniform(0, 0.05))

# ---------------------------------------------------------------- sandstone wall with arches and striped awnings
wall = board('wall', 'flute', '#d8b07a', 0.22, nrm=0.9)
wall_d = board('wall_d', 'brown', '#a77a4c', 0.18)
L(R(X0, 9.6, X1, 13.45), wall, 1.45, 0.18, name='wall')
L(R(X0, 13.3, X1, 13.75), wall_d, 1.65, 0.1, name='wall_cap')


def arch(x, y0, spring, r):
    return [(x - r, y0), (x + r, y0)] + [(x + r * math.cos(math.radians(a)), spring + r * math.sin(math.radians(a)))
                                         for a in range(0, 181, 12)]


stripes = [paper('awning_a', '#b8402e', scale=0.2), paper('awning_b', '#f0e2c4', scale=0.2), paper('awning_c', '#2f6a78', scale=0.2)]
for i in range(15):
    wx = X0 + 2.0 + i * 3.6
    L(arch(wx, 11.5, 12.5, 0.78), wall_d, 1.62, 0.07, name='arch_frame')
    L(arch(wx, 11.55, 12.45, 0.56), paper('arch_shade', '#5a3424'), 1.72, 0.04, name='arch_shade')
    if i % 2 == 0:   # a striped awning over every other arch
        for k in range(4):
            x0 = wx - 1.0 + k * 0.5
            L([(x0, 13.4), (x0 + 0.5, 13.4), (x0 + 0.56, 12.7), (x0 + 0.06, 12.7)], stripes[(k + i // 2) % 2 if k % 2 else 0 if i % 4 == 0 else 2], 1.78, 0.03, name='awning')

# ---------------------------------------------------------------- crowd in headscarves and bright robes, cloth sunshades
body_m = al.objcolor_paper('rs_crowd_body')
head_m = al.objcolor_paper('rs_crowd_head', 'water')
ROBE = ['#c9452f', '#e0a540', '#2f6a78', '#f0e4cc', '#7a3f6a', '#d9733a', '#3f7a52', '#b98a4a', '#5a4a8a', '#e8cf9a', '#8c2f2a']
SCARF = ['#f2ead6', '#d9b45a', '#c24a32', '#3a8a94', '#e9e0c8']
SHADE = ['#c9452f', '#2f6a78', '#e0a540', '#f0e4cc']
step = board('step', 'flute', '#c99a66', 0.3, nrm=0.9)
step_d = board('step_d', 'brown', '#b48656', 0.2)
lip = board('lip', 'kraft', '#e0c08e', 0.2)
PEOPLE = []
for t in range(1, al.TIERS):
    ytop = al.tier_top(t)
    n = 40 + rnd.randint(-2, 2)
    for k in range(2 * n):
        row = k % 2
        x = X0 + (k // 2 + rnd.uniform(0.1, 0.9) + 0.5 * row) * (X1 - X0) / n
        y = ytop - 1.15 + 0.42 * (1 - row) + rnd.uniform(-0.1, 0.1)
        z = al.tier_z(t) + row * 0.22 + (k // 2) * 0.0035
        s = rnd.uniform(1.0, 1.22)
        cloth = rnd.choice(ROBE)
        before = set(sc.collection.objects)
        body = al.tint(L([(x - 0.62 * s, y - 0.65 * s), (x + 0.62 * s, y - 0.65 * s), (x + 0.4 * s, y + 0.42 * s),
                          (x + 0.18 * s, y + 0.68 * s), (x - 0.18 * s, y + 0.68 * s), (x - 0.4 * s, y + 0.42 * s)],
                         body_m, z, 0.08, name='body'), cloth)
        hy = y + 0.86 * s
        head = al.tint(L(al.ellipse(x, hy, 0.28 * s, 0.31 * s, 24), head_m, z + 0.09, 0.08, name='head'), rnd.choice(al.SKIN[1:4]))
        scarf = rnd.choice(SCARF)
        if rnd.random() < 0.6:   # a headscarf falling to the shoulders
            al.tint(L([(x - 0.36 * s, hy + 0.05 * s), (x - 0.3 * s, hy + 0.34 * s), (x, hy + 0.44 * s), (x + 0.3 * s, hy + 0.34 * s),
                       (x + 0.36 * s, hy + 0.05 * s), (x + 0.42 * s, hy - 0.5 * s), (x + 0.24 * s, hy - 0.5 * s), (x + 0.22 * s, hy + 0.1 * s),
                       (x - 0.22 * s, hy + 0.1 * s), (x - 0.24 * s, hy - 0.5 * s), (x - 0.42 * s, hy - 0.5 * s)], body_m, z + 0.12, 0.05, name='scarf'), scarf)
        else:                     # a wound turban
            al.tint(L(al.ellipse(x, hy + 0.24 * s, 0.34 * s, 0.2 * s, 20), body_m, z + 0.13, 0.06, name='turban'), scarf)
        if row == 0 and rnd.random() < 0.07:   # a cloth sunshade on a pole
            ux, uy, ur = x + rnd.uniform(-0.25, 0.25), y + 1.6 * s, rnd.uniform(1.0, 1.3)
            al.tint(L(R(ux - 0.04, y + 0.3, ux + 0.04, uy + 0.1), body_m, z + 0.2, 0.04, name='pole'), '#5a3e28')
            al.tint(L([(ux - ur, uy - 0.1), (ux + ur, uy - 0.1), (ux + ur * 0.8, uy + 0.25), (ux - ur * 0.8, uy + 0.25)], body_m, z + 0.26, 0.05, name='shade'),
                    rnd.choice(SHADE))
        PEOPLE.append({'objs': [o for o in sc.collection.objects if o not in before], 'head': head,
                       'colour': tuple(body.color), 'tier': t})
    z = al.tier_z(t)
    L(R(X0, ytop - 3.0, X1, ytop - 1.55), step if t % 2 == 0 else step_d, z + 0.6, 0.12, name='step')
    L(R(X0, ytop - 1.7, X1, ytop - 1.5), lip, z + 0.75, 0.05, name='step_edge')

# ---------------------------------------------------------------- barrier: sandstone blocks, striped banners, braziers
bz = al.BARRIER_Z
L(R(X0, 1.2, X1, 4.4), board('barrier', 'kraft', '#d6ae78', 0.12), bz, 0.18, name='barrier')
L(R(X0, 4.1, X1, 4.75), board('barrier_cap', 'flute', '#b88a58', 0.5, nrm=1.0), bz + 0.2, 0.1, name='barrier_cap')
L(R(X0, 0.98, X1, 1.42), wall_d, bz + 0.2, 0.1, name='barrier_foot')
for row in range(2):
    y0 = 1.42 + row * 1.34
    for i in range(18):
        sx = X0 + i * 3.2 + (row % 2) * 1.6
        L(R(sx - 0.04, y0, sx + 0.04, y0 + 1.34), wall_d, bz + 0.2, 0.03, name='block_seam')
    L(R(X0, y0 + 1.3, X1, y0 + 1.38), wall_d, bz + 0.2, 0.03, name='block_course')
for i in range(8):
    bx = X0 + 3.4 + i * 6.8
    for k in range(5):   # a banner of red and cream stripes with a teal hem
        x0 = bx - 0.95 + k * 0.38
        L(R(x0, 2.2, x0 + 0.38, 4.25), stripes[k % 2], bz + 0.4, 0.05, name='banner')
    L([(bx - 0.95, 2.2), (bx + 0.95, 2.2), (bx + 0.95, 1.8), (bx, 1.5), (bx - 0.95, 1.8)], stripes[2], bz + 0.42, 0.05, name='banner_hem')
    L(al.ellipse(bx, 3.3, 0.24, 0.24, 20), bronze, bz + 0.5, 0.04, name='boss')
for i in range(7):
    lx = X0 + 6.8 + i * 6.8
    L(R(lx - 0.14, 1.35, lx + 0.14, 4.9), board('post', 'brown', '#6a4a30', 0.2), bz + 0.42, 0.08, name='torch_post')
    L(pc.xf(pc.blob_pts(0.42, 0.62, 0.14, i + 3), lx, 5.95), flame, bz + 0.5, 0.06, name='flame')
    L([(lx - 0.3, 5.9), (lx + 0.3, 5.9), (lx + 0.06, 6.9)], flame, bz + 0.52, 0.05, name='flame_tip')
    L(pc.xf(pc.blob_pts(0.2, 0.34, 0.14, i + 9), lx + 0.03, 5.75), warm, bz + 0.56, 0.05, name='flame_core')
    L([(lx - 0.3, 4.8), (lx + 0.3, 4.8), (lx + 0.62, 5.35), (lx - 0.62, 5.35)], bronze, bz + 0.62, 0.12, name='brazier')
    L(R(lx - 0.68, 5.3, lx + 0.68, 5.46, 0.07), bronze, bz + 0.7, 0.08, name='brazier_rim')

# ---------------------------------------------------------------- floor: sand paper, ripples the wind drew, drifts
fz = al.FLOOR_Z
L(R(X0, Y0, X1, al.FLOOR_TOP), board('floor', 'kraft', '#e2bf86', 0.07, nrm=0.55, rough=0.85), fz, 0.12, name='floor')
L(R(X0, 0.5, X1, al.FLOOR_TOP), board('floor_sh', 'kraft', '#c49a62', 0.07), fz + 0.14, 0.04, name='floor_shadow')
ripple = paper('ripple', '#cfa36a', scale=0.2)
ripple_l = paper('ripple_l', '#f0d4a0', scale=0.2)
for i in range(16):
    y = -0.6 - i * 0.62 + rnd.uniform(-0.1, 0.1)
    for j in range(3):
        x = X0 + rnd.uniform(0, X1 - X0)
        w = rnd.uniform(4.0, 9.0)
        pts = pc.wave_pts(w, 0.05, 1.2, rnd.uniform(0, 6), 0, 40)
        L([(px + x, py + y) for px, py in pts] + [(px + x, py + y - 0.07) for px, py in reversed(pts)], ripple if j % 2 else ripple_l,
          fz + 0.16 + 0.002 * i, 0.012, name='ripple')
drift = paper('drift', '#ecca92', scale=0.2)
for x, y, rx, ry in ((-19.0, -1.0, 4.4, 0.5), (12.5, -8.2, 5.2, 0.7), (21.5, -2.4, 3.0, 0.4), (-6.5, -7.8, 3.4, 0.5)):
    L(pc.xf(pc.blob_pts(rx, ry, 0.1, int(x)), x, y), drift, fz + 0.2, 0.02, name='drift')
pebble = paper('pebble', '#9a6e48', scale=0.3)
for i in range(26):
    x, y = rnd.uniform(X0, X1), rnd.uniform(-9.5, 0.2)
    L(pc.xf(pc.blob_pts(rnd.uniform(0.08, 0.2), rnd.uniform(0.05, 0.1), 0.3, i, 9), x, y), pebble, fz + 0.24, 0.03, name='pebble')

al.finish(sc, PEOPLE, OUT, W, H)
