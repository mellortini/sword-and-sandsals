"""The kingdom's map (#68) as a paper map on a carter's table: a pale sea on the west, the land torn out of cream paper,
the five places as little paper dioramas (no names: the game writes them), forests, a river, and the roads left to the
game, which draws Bartek's route over the picture.

  brackwater  the port on the west coast: houses, a pier, a ship
  kamionka    the village in the south: huts, strip fields, the First Step's little statue
  kragmoor    the moor up north: grey hills, a mine head, a rain cloud
  red-sands   the desert in the south-east: dunes, a caravan town, palms
  aurelon     the capital in the east: a walled city with a golden dome

  python -I tools/blender.py blender/world_map.py -- [samples]

Writes assets/world/kingdom_map.jpg (1920x1080). A place at share (u, v) of the picture sits at
x = -24 + 48u, y = 13.5 - 27v (src/data/kingdom.ts keeps the same shares).
"""
import bpy, sys, os, math, random
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_lib as sl  # noqa: E402
pc = sl.pc

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
S = int(argv[0]) if argv else 96
W, H = 1920, 1080
OUT = os.path.join(sl.GAME, 'assets', 'world', 'kingdom_map.jpg')
HW, HH = 24.0, 13.5


def at(u, v):
    return (-HW + 2 * HW * u, HH - 2 * HH * v)


def L(pts, mat, z, h=0.12, holes=(), name='l'):
    return pc.layer(pts, mat, h=h, z=z, holes=holes, name=name, bevel=0.012)


def R(x0, y0, x1, y1, r=0.0):
    return pc.xf(pc.rrect(x1 - x0, y1 - y0, r), (x0 + x1) / 2, (y0 + y1) / 2)


def E(rx, ry, x, y, n=40):
    return pc.xf(pc.ellipse_pts(rx, ry, n), x, y)


def paper(name, col, fiber='washi', scale=0.15):
    return sl.tex_paper(name, col, fiber, 0.9, scale=scale)


def board(name, col, kind='brown', scale=0.2, rot=0.0):
    return sl.tex_board(name, kind, tint=col, scale=scale, rot=rot)


def tri(x, y, w, h):
    return [(x - w / 2, y), (x + w / 2, y), (x, y + h)]


def house(x, y, w, h, z, wall, roof, s=1.0):
    L(R(x - w / 2 * s, y, x + w / 2 * s, y + h * s, 0.03), wall, z, 0.05, name='house')
    L(tri(x, y + h * s - 0.05, (w + 0.35) * s, h * 0.8 * s), roof, z + 0.06, 0.05, name='roof')


def tree(x, y, z, s, mats, rnd):
    L(R(x - 0.06 * s, y - 0.25 * s, x + 0.06 * s, y + 0.1 * s), board('trunk', '#5a3e28', 'brown', 0.3), z, 0.03, name='trunk')
    m = rnd.choice(mats)
    for k in range(3):
        L(tri(x, y + k * 0.32 * s, (1.0 - k * 0.25) * s, 0.7 * s), m, z + 0.04 + 0.03 * k, 0.03, name='tree')


def forest(cx, cy, n, spread, z, rnd, mats):
    pts = sorted(((cx + rnd.uniform(-spread, spread), cy + rnd.uniform(-spread * 0.55, spread * 0.55)) for _ in range(n)), key=lambda p: -p[1])
    for i, (x, y) in enumerate(pts):
        tree(x, y, z + 0.01 * i, rnd.uniform(0.75, 1.05), mats, rnd)


def build(rnd):
    # the carter's table, and the map sheet on it with a torn edge
    L(R(-30, -18, 30, 18), board('table', '#4a3020', 'brown', 0.12, 0.2), 0.0, 0.2, name='table')
    sea = paper('sea', '#8fb0b4', 'water', 0.1)
    L(sl.torn(R(-23.4, -13.1, 23.4, 13.1, 0.2), 0.12, 1, 0.3), paper('sheet_back', '#d9c7a2'), 0.25, 0.04, name='sheet_back')
    L(sl.torn(R(-23.0, -12.7, 23.0, 12.7, 0.15), 0.08, 2, 0.3), sea, 0.32, 0.04, name='sea')
    for i in range(9):   # paper waves on the sea, west of the coast
        y = 11.5 - i * 2.8
        pts = pc.wave_pts(5.5, 0.12, 1.4, i * 1.3, 0, 60)
        pts = [(x - 18.5 + (i % 2) * 1.2, y + dy) for x, dy in pts]
        L(pts + [(x, y - 0.12) for x, y in reversed(pts)], paper('wave', '#c4d8d6', 'water'), 0.4, 0.015, name='wave')

    # the land: cream-green paper torn along the west coast, with a bay for Brackwater
    bx, by = at(0.3, 0.53)
    coast = [(-13.2, 12.7), (-12.0, 10.0), (-13.4, 7.2), (-11.6, 4.6), (-12.2, 2.4), (bx - 1.8, by + 1.6), (bx - 0.6, by + 0.2),
             (bx - 1.6, by - 1.4), (-12.6, -3.6), (-11.2, -6.4), (-12.8, -9.2), (-11.6, -12.7)]
    land = coast + [(23.0, -12.7), (23.0, 12.7)]
    L(sl.torn(land, 0.1, 3, 0.25), paper('land_edge', '#efe3c2'), 0.42, 0.05, name='land_edge')
    L(sl.torn([(x + 0.35, y) for x, y in coast] + [(23.0, -12.7), (23.0, 12.7)], 0.08, 4, 0.25), paper('land', '#d6d6a0'), 0.48, 0.05, name='land')

    # the river from the northern hills to the sea, by Brackwater
    river = [(-1.0, 6.4), (-3.0, 4.6), (-4.2, 2.8), (-6.4, 1.6), (bx + 0.4, by + 0.7)]
    for i in range(len(river) - 1):
        (x0, y0), (x1, y1) = river[i], river[i + 1]
        a = math.atan2(y1 - y0, x1 - x0)
        ln = math.hypot(x1 - x0, y1 - y0)
        L(pc.xf(pc.rrect(ln + 0.4, 0.42 + 0.06 * i, 0.2), (x0 + x1) / 2, (y0 + y1) / 2, a), paper('river', '#7fa3aa', 'water'), 0.55, 0.02, name='river')

    greens = [paper('pine%d' % i, c) for i, c in enumerate(('#4f6b3a', '#5d7a3f', '#465f34'))]

    # Kragmoor up north: grey-green moor, hills, a mine head, and the rain cloud over it
    kx, ky = at(0.44, 0.2)
    L(sl.torn(pc.xf(pc.blob_pts(9.0, 3.9, 0.08, 5), kx, ky + 0.9), 0.08, 5, 0.3), paper('moor', '#8f9a7e'), 0.56, 0.04, name='moor')
    hill = [paper('hill%d' % i, c) for i, c in enumerate(('#6f7867', '#7d8673', '#646c5c'))]
    for i, (dx, dy, w, h) in enumerate(((-5.5, 1.8, 4.4, 2.6), (-2.2, 2.6, 5.0, 3.4), (2.4, 2.2, 4.6, 2.9), (5.6, 1.4, 3.8, 2.2), (0.2, 0.8, 3.6, 1.8))):
        pts = [(kx + dx - w / 2, ky + dy - 1.2)] + [(kx + dx - w / 2 + w * t / 20, ky + dy - 1.2 + h * math.sin(math.pi * t / 20) ** 1.3) for t in range(21)]
        L(pts, hill[i % 3], 0.6 + 0.04 * i, 0.05, name='hill')
    wood = board('minehead', '#5e4632', 'brown', 0.3)
    L([(kx - 0.9, ky - 0.6), (kx - 0.15, ky + 1.6), (kx + 0.15, ky + 1.6), (kx + 0.9, ky - 0.6), (kx + 0.55, ky - 0.6), (kx, ky + 1.0), (kx - 0.55, ky - 0.6)], wood, 0.85, 0.04, name='minehead')
    L(E(0.42, 0.42, kx, ky + 1.55), wood, 0.88, 0.03, name='wheel')
    house(kx + 1.6, ky - 0.7, 1.1, 0.8, 0.86, paper('kwall', '#9a9488'), paper('kroof', '#4e5a5e'))
    house(kx - 1.8, ky - 0.8, 0.9, 0.7, 0.86, paper('kwall2', '#8e897d'), paper('kroof', '#4e5a5e'))
    cloud = paper('cloud', '#e9ebea')
    for k, (dx, dy, rx, ry) in enumerate(((-4.4, 3.0, 1.3, 0.7), (-2.9, 3.35, 1.6, 0.85), (-1.5, 3.0, 1.2, 0.65))):
        L(E(rx, ry, kx + dx, ky + dy), cloud, 1.1 + 0.08 * (k % 2), 0.04, name='cloud')
    rain = paper('rain', '#8fa4b4')
    for i in range(9):
        x = kx - 4.9 + i * 0.42
        L(pc.xf(pc.rrect(0.07, 0.7, 0.03), x, ky + 1.9 - (i % 3) * 0.25, 0.25), rain, 1.0, 0.01, name='rain')
    forest(kx - 7.5, ky - 1.0, 9, 1.6, 0.7, rnd, greens)

    # Brackwater: the port, red roofs, a pier and a ship in the bay
    walls = [paper('bwall%d' % i, c) for i, c in enumerate(('#e4d6bc', '#d8c6a6', '#eadcc0'))]
    roofs = [paper('broof%d' % i, c) for i, c in enumerate(('#b0583c', '#9c4a34', '#c06a44'))]
    for i, (dx, dy, w, h) in enumerate(((-0.2, 0.9, 1.1, 0.9), (1.0, 1.4, 1.0, 1.1), (2.1, 0.6, 1.2, 0.9), (0.6, -0.4, 1.0, 0.8), (1.9, -0.6, 0.9, 0.8), (3.0, 1.2, 0.9, 0.9))):
        house(bx + dx, by + dy, w, h, 0.8 + 0.02 * (6 - i), walls[i % 3], roofs[i % 3])
    L(R(bx + 2.7, by - 0.1, bx + 3.3, by + 3.0, 0.05), walls[1], 0.85, 0.05, name='lighthouse')
    L(tri(bx + 3.0, by + 2.95, 0.9, 0.7), roofs[0], 0.9, 0.04, name='lighthouse_top')
    pier = board('pier', '#7a5a3c', 'brown', 0.3)
    L(R(bx - 3.2, by - 0.15, bx - 0.6, by + 0.25), pier, 0.7, 0.04, name='pier')
    sx, sy = bx - 4.0, by - 2.2
    L([(sx - 1.3, sy), (sx + 1.3, sy), (sx + 0.9, sy - 0.55), (sx - 0.9, sy - 0.55)], board('hull', '#6a4630', 'brown', 0.3), 0.7, 0.05, name='hull')
    L(R(sx - 0.05, sy, sx + 0.05, sy + 2.0), board('mast', '#4e3424', 'brown', 0.3), 0.72, 0.03, name='mast')
    L([(sx + 0.1, sy + 0.3), (sx + 0.1, sy + 1.9), (sx + 1.2, sy + 0.4)], paper('sail', '#f2ead6'), 0.75, 0.03, name='sail')
    forest(bx + 4.5, by + 4.0, 7, 1.3, 0.72, rnd, greens)

    # Kamionka in the south: a handful of huts, strip fields and the First Step's little statue
    vx, vy = at(0.43, 0.82)
    fields = [paper('field%d' % i, c) for i, c in enumerate(('#c9b25a', '#a9b45e', '#d4bf6a', '#94a454'))]
    for i in range(6):
        L(pc.xf(pc.rrect(1.2, 2.6, 0.1), vx + 2.0 + i * 1.25, vy + 0.4, 0.15), fields[i % 4], 0.6, 0.02, name='field')
    hut_wall = paper('hut_wall', '#cdb58c')
    thatch = paper('thatch', '#a8823e')
    for i, (dx, dy) in enumerate(((-1.2, 0.6), (0.0, 1.0), (-0.4, -0.4), (0.9, 0.0), (-1.8, -0.5))):
        house(vx + dx, vy + dy, 0.9, 0.7, 0.8 + 0.02 * (5 - i), hut_wall, thatch)
    stone = paper('statue', '#b8b2a6')
    L(R(vx - 3.1, vy - 0.5, vx - 2.3, vy - 0.2), stone, 0.82, 0.04, name='plinth')
    L([(vx - 2.85, vy - 0.2), (vx - 2.55, vy - 0.2), (vx - 2.5, vy + 0.9), (vx - 2.9, vy + 0.9)], stone, 0.85, 0.04, name='statue')
    L(E(0.2, 0.2, vx - 2.7, vy + 1.1), stone, 0.86, 0.03, name='statue_head')
    forest(vx - 5.5, vy + 1.6, 10, 1.8, 0.66, rnd, greens)
    forest(vx + 6.5, vy + 3.4, 8, 1.5, 0.66, rnd, greens)

    # Red Sands in the south-east: ochre desert, dunes, a caravan town with palms
    dx0, dy0 = at(0.79, 0.74)
    L(sl.torn(pc.xf(pc.blob_pts(7.5, 4.4, 0.08, 9), dx0 + 0.6, dy0 - 0.4), 0.08, 6, 0.3), paper('desert', '#dcae6a'), 0.56, 0.04, name='desert')
    for i, (ox, oy, w, h) in enumerate(((-4.6, 1.4, 3.6, 0.9), (3.6, 2.2, 3.0, 0.7), (-3.4, -2.4, 4.2, 1.0), (1.6, -2.9, 4.6, 1.1), (5.0, -1.2, 2.8, 0.7))):
        pts = [(dx0 + ox - w / 2 + w * s / 24, dy0 + oy + h * math.sin(math.pi * s / 24) ** 1.6 * (1.0 + 0.25 * math.sin(math.pi * s / 12))) for s in range(25)]
        L(pts, paper('dune%d' % (i % 2), ('#c99550', '#e8c286')[i % 2]), 0.6 + 0.02 * i, 0.03, name='dune')
    sand_wall = paper('swall', '#e8cf9c')
    for i, (ddx, ddy) in enumerate(((-0.6, 0.2), (0.5, 0.6), (1.4, 0.0), (0.2, -0.6))):
        L(R(dx0 + ddx - 0.45, dy0 + ddy, dx0 + ddx + 0.45, dy0 + ddy + 0.7, 0.04), sand_wall, 0.85 + 0.02 * i, 0.05, name='cube_house')
        L(E(0.3, 0.18, dx0 + ddx, dy0 + ddy + 0.72), paper('sdome', '#c9874e'), 0.88 + 0.02 * i, 0.03, name='dome')
    palm = paper('palm', '#5f7f3e')
    for px, py in ((dx0 - 1.9, dy0 + 0.2), (dx0 + 2.4, dy0 + 0.9), (dx0 + 2.0, dy0 - 0.8)):
        L(R(px - 0.05, py, px + 0.05, py + 1.2), board('palm_trunk', '#7a5a38', 'brown', 0.3), 0.9, 0.03, name='palm_trunk')
        for k in range(5):
            L(pc.xf(pc.blob_pts(0.55, 0.12, 0.05, k), px + 0.35 * math.cos(k * 1.26), py + 1.2 + 0.2 * math.sin(k * 1.26), k * 1.26), palm, 0.93, 0.02, name='frond')

    # Aurelon in the east: a walled capital on its hill, towers and a golden dome
    ax, ay = at(0.74, 0.34)
    L(sl.torn(pc.xf(pc.blob_pts(5.0, 2.6, 0.06, 11), ax, ay - 0.4), 0.06, 7, 0.3), paper('capital_hill', '#b7b884'), 0.58, 0.04, name='capital_hill')
    wall = paper('cwall', '#e6dcc6')
    L(R(ax - 3.0, ay - 1.0, ax + 3.0, ay + 0.4, 0.05), wall, 0.8, 0.05, name='city_wall')
    for i in range(13):
        L(R(ax - 3.0 + i * 0.48, ay + 0.35, ax - 2.75 + i * 0.48, ay + 0.6), wall, 0.82, 0.03, name='crenel')
    for tx in (-3.0, -1.0, 1.0, 3.0):
        L(R(ax + tx - 0.35, ay - 1.0, ax + tx + 0.35, ay + 1.3, 0.03), paper('tower', '#d8ccb2'), 0.84, 0.05, name='tower')
        L(tri(ax + tx, ay + 1.25, 0.9, 0.7), paper('troof', '#7a4a8c'), 0.87, 0.03, name='tower_roof')
    L(R(ax - 1.2, ay + 0.3, ax + 1.2, ay + 1.4, 0.04), wall, 0.83, 0.05, name='palace')
    dome = [(ax - 1.0, ay + 1.4)] + [(ax + math.cos(math.pi - math.pi * t / 20) * 1.0, ay + 1.4 + math.sin(math.pi * t / 20) * 1.0) for t in range(21)]
    L(dome, pc.gold_mat('dome_gold', '#d9b04a'), 0.86, 0.05, name='dome')
    banner = paper('banner', '#a8322c')
    L([(ax, ay + 2.4), (ax, ay + 3.2), (ax + 0.6, ay + 3.0), (ax, ay + 2.8)], banner, 0.9, 0.02, name='banner')
    forest(ax - 5.5, ay + 3.6, 8, 1.4, 0.7, rnd, greens)
    forest(ax + 5.5, ay - 3.4, 7, 1.3, 0.7, rnd, greens)
    forest(3.0, -1.5, 9, 1.6, 0.7, rnd, greens)

    # a compass rose on the sea, and the border strips of the map
    cx, cy = -19.0, -9.0
    L(E(1.6, 1.6, cx, cy), paper('rose_disc', '#efe3c2'), 0.5, 0.03, name='rose')
    for k in range(4):
        a = k * math.pi / 2
        pts = [(0, 1.9), (0.32, 0), (0, -0.2), (-0.32, 0)]
        L(pc.xf(pts, cx, cy, a), paper('rose_n' if k == 0 else 'rose', '#a8322c' if k == 0 else '#5a4a3a'), 0.55, 0.02, name='rose_point')
    frame = board('frame', '#6a4a30', 'brown', 0.25)
    for pts in (R(-23.0, 12.1, 23.0, 12.7), R(-23.0, -12.7, 23.0, -12.1), R(-23.0, -12.7, -22.4, 12.7), R(22.4, -12.7, 23.0, 12.7)):
        L(pts, frame, 1.2, 0.04, name='frame')


sc = sl.setup(samples=S, world='#2a2018', world_strength=0.35, sun_strength=2.2)
sc.render.film_transparent = False
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.image_settings.file_format = 'JPEG'
sc.render.image_settings.color_mode = 'RGB'
sc.render.image_settings.quality = 90
build(random.Random(5))
pc.point('lamp', (-14.0, 9.0, 14.0), 2500, '#ffc98a', 4.0)

cam = sc.camera
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 2 * HW
cam.location = (0, 0, 40)
cam.rotation_euler = (0, 0, 0)
cam.data.dof.use_dof = False
cam.data.clip_end = 1000
os.makedirs(os.path.dirname(OUT), exist_ok=True)
sc.render.filepath = OUT
bpy.ops.render.render(write_still=True)
print('MAP', OUT, flush=True)
