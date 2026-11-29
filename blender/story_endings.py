"""The endings (#317, docs/SCENARIUSZ.md "Zakonczenia"): six paper epilogues, the same camera, depth of field and
paper as act 2 (blender/story_act2.py). People are silhouettes: no faces in the story pictures.

  e1  The New Order: the ludus yard full of village boys with sticks, the Order's banner with seven steps
  e2  The Old Order: two statues on Kamionka's green, goats
  e3  The Free Blade: out through the arena gate into the sunset
  e4  The Grey Hand: a grey hood at Kamionka's edge at night, every shutter closed
  e5  Next Year: Bartek's cart waiting outside Aurelon's walls at dusk
  e6  the court: Corvin in a plain grey coat before the King's judges

  python -I tools/blender.py blender/story_endings.py -- [samples] [shot,...]

Writes assets/story/ending_<shot>.jpg (1920x1080). The words live in src/data/story.ts.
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
    return sc, random.Random(317)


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
    out = os.path.join(OUT, f'ending_{name}.jpg')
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


def statue(x, z, mat, s=1.0):
    L(R(x - 2.2 * s, 0.0, x + 2.2 * s, 2.0 * s), mat, z, 0.12, name='plinth')
    figure(x, 2.0 * s, z + 0.1, mat, 0.9 * s, 'statue')


def goat(x, y, z, s=1.0):
    coat = paper('goat', '#efe7d4', 'white')
    for dx in (-1.1, -0.6, 0.6, 1.0):
        L(R(x + dx * s - 0.15 * s, y, x + dx * s + 0.15 * s, y + 1.2 * s), coat, z, 0.06, name='leg')
    L(E(1.6 * s, 0.8 * s, x, y + 1.7 * s), coat, z + 0.05, 0.08, name='body')
    L(E(0.5 * s, 0.38 * s, x - 1.8 * s, y + 2.5 * s, rot=-0.4), coat, z + 0.08, 0.06, name='head')
    L([(x - 1.7 * s, y + 2.8 * s), (x - 1.5 * s, y + 2.8 * s), (x - 1.2 * s, y + 3.5 * s)], paper('horn', '#8a7a62'), z + 0.1, 0.03, name='horn')


# ------------------------------------------------------------------ e1: the New Order: the ludus yard full of pupils
def shot_e1():
    sc, rnd = begin('#f3e2c4', 0.7, 2.4)
    L(R(X0, -2.0, X1, Y1), paper('sky', '#c8dce8', 'water', 0.08), 0.0, 0.1, name='sky')
    wall = board('wall', '#b89a72', 'brown', 0.15)
    L(R(X0, -2.0, X1, 8.0), wall, 0.3, 0.12, name='yard_wall')
    L(R(-6.0, 2.0, 6.0, 14.0), paper('banner', '#2f4a63'), 0.5, 0.05, name='banner')
    for k in range(7):
        L(R(-4.5 + k * 1.3, 4.0, -3.5 + k * 1.3, 4.6 + k * 1.1), paper('step_mark', '#f2c14e'), 0.55, 0.02, name='step')
    L(R(X0, Y0, X1, -2.0), paper('yard', '#d8bc88'), 0.8, 0.1, name='ground')
    pupils = [paper('pupil%d' % i, c) for i, c in enumerate(('#3a2a24', '#4a3028', '#2e2622'))]
    for i in range(9):
        x = -22.0 + i * 5.2 + rnd.uniform(-0.6, 0.6)
        s = rnd.uniform(0.55, 0.8)
        figure(x, -9.0 + rnd.uniform(0, 1.5), 1.4 + 0.02 * i, pupils[i % 3], s, 'pupil')
        L(pc.xf(pc.rrect(0.2, 3.0 * s, 0.05), x + 1.4 * s, -9.0 + 5.2 * s, -0.5), board('stick', '#7a5a3a', 'brown', 0.3), 1.5 + 0.02 * i, 0.03, name='stick')
    figure(20.0, -11.0, 2.2, paper('teacher', '#1e1410'), 1.3, 'you')
    shoot(sc, 'e1', fstop=0.3)


# ------------------------------------------------------------------ e2: the Old Order: two statues in Kamionka
def shot_e2():
    sc, rnd = begin('#f3e6d6', 0.65, 2.4)
    L(R(X0, -2.0, X1, Y1), paper('sky', '#f2d8b0', 'water', 0.08), 0.0, 0.1, name='sky')
    for x, w, h in ((-24, 5, 4), (-16, 4, 5), (16, 5, 4.5), (24, 4, 4)):
        L(R(x - w / 2, 0.0, x + w / 2, h), paper('house', '#cdb58c'), 0.5, 0.1, name='house')
        L([(x - w / 2 - 0.6, h), (x + w / 2 + 0.6, h), (x, h + w * 0.45)], paper('thatch', '#a8823e'), 0.6, 0.08, name='roof')
    L(R(X0, Y0, X1, 0.5), paper('green', '#9ab07a'), 0.9, 0.1, name='green')
    marble = paper('marble', '#d9d2c2')
    statue(-5.0, 1.5, marble, 1.6)
    statue(6.0, 1.5, paper('marble_new', '#e8e2d4'), 1.6)
    goat(9.5, -8.0, 2.4, 1.3)
    goat(-14.0, -9.5, 2.5, 1.1)
    shoot(sc, 'e2', fstop=0.3)


# ------------------------------------------------------------------ e3: the Free Blade walking out into the sunset
def shot_e3():
    sc, rnd = begin('#f0b88a', 0.6, 1.8)
    L(R(X0, -2.0, X1, Y1), paper('sunset', '#f2a878', 'water', 0.08), 0.0, 0.1, name='sky')
    L(E(4.0, 4.0, 0.0, 3.0), glow('sun', '#ffd9a0', 1.4), 0.08, 0.04, name='sun')
    L([(X0, 0.0)] + [(X0 + (X1 - X0) * s / 40, 2.0 + 1.0 * math.sin(s * 0.5)) for s in range(41)] + [(X1, 0.0)], paper('hills', '#8a6a5a'), 0.3, 0.08, name='hills')
    # the arena gate around the frame
    stone = paper('gate', '#5a4a40')
    L([(X0, Y0), (-9.0, Y0), (-9.0, 8.0)] + [(9.0 * math.cos(math.pi - math.pi * a / 20), 8.0 + 9.0 * math.sin(math.pi * a / 20)) for a in range(21)]
      + [(9.0, 8.0), (9.0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)], stone, 2.0, 0.15, name='gate')
    L(R(-9.0, Y0, 9.0, 0.0), paper('road', '#c8a46e'), 1.0, 0.08, name='road')
    figure(0.0, -4.0, 1.4, paper('you', '#1e1410'), 0.75, 'you')
    L(pc.xf(pc.rrect(0.15, 3.2, 0.05), 1.0, -0.6, 0.3), sl.foil('blade', '#c9ccd2', metal=0.7, rough=0.3, emit=0.15), 1.5, 0.03, name='sword')
    shoot(sc, 'e3', fstop=0.3)


# ------------------------------------------------------------------ e4: the Grey Hand at Kamionka's edge at night
def shot_e4():
    sc, rnd = begin('#1e2430', 0.5, 0.5)
    L(R(X0, -2.0, X1, Y1), paper('night', '#2e3648', 'water', 0.08), 0.0, 0.1, name='sky')
    L(E(1.4, 1.4, -16.0, 15.0), glow('moon', '#c8d2e0', 1.2), 0.1, 0.04, name='moon')
    for x, w, h in ((-8, 5, 4), (0, 4, 5), (8, 5, 4.5), (16, 4, 4)):
        L(R(x - w / 2, 0.0, x + w / 2, h), paper('house_n', '#3a3a44'), 0.5, 0.1, name='house')
        L([(x - w / 2 - 0.6, h), (x + w / 2 + 0.6, h), (x, h + w * 0.45)], paper('roof_n', '#2a2a34'), 0.6, 0.08, name='roof')
        L(R(x - 0.5, h * 0.4, x + 0.5, h * 0.4 + 1.2, 0.1), paper('shutter', '#1a1a20'), 0.65, 0.03, name='shutter')
    L(R(X0, Y0, X1, 0.5), paper('ground_n', '#3a4038'), 0.9, 0.1, name='ground')
    hooded = paper('grey_hood', '#8a8c94')
    x, y, s, z = -18.0, -10.0, 1.4, 2.2
    L([(x - 2.2 * s, y), (x + 2.2 * s, y), (x + 1.5 * s, y + 5.4 * s), (x + 1.1 * s, y + 7.6 * s), (x, y + 8.4 * s),
       (x - 1.1 * s, y + 7.6 * s), (x - 1.5 * s, y + 5.4 * s)], hooded, z, 0.12, name='grey_hand')
    L(E(0.7 * s, 0.85 * s, x, y + 6.9 * s), paper('hood_hollow', '#0c0a0c', None), z + 0.1, 0.04, name='hood_hollow')
    pc.point('moonlight', (-16.0, 10.0, 10.0), 1200, '#9fb4d8', 3.0)
    shoot(sc, 'e4', fstop=0.3)


# ------------------------------------------------------------------ e5: next year: Bartek's cart waits outside Aurelon
def shot_e5():
    sc, rnd = begin('#c89a8a', 0.55, 1.4)
    L(R(X0, -2.0, X1, Y1), paper('dusk', '#b88aa0', 'water', 0.08), 0.0, 0.1, name='sky')
    wall = paper('city_wall', '#a8987e')
    L(R(4.0, 0.0, X1, 8.0), wall, 0.4, 0.1, name='walls')
    for tx in (8.0, 16.0, 24.0):
        L(R(tx - 1.0, 0.0, tx + 1.0, 11.0), wall, 0.45, 0.1, name='tower')
        L([(tx - 1.5, 11.0), (tx + 1.5, 11.0), (tx, 13.4)], paper('troof', '#5a3a6a'), 0.5, 0.06, name='tower_roof')
    L(R(X0, Y0, X1, 0.5), paper('plain', '#a89070'), 0.8, 0.1, name='plain')
    wood = board('cart', '#7d5e3e', 'brown', 0.3)
    L(R(-16.0, -6.0, -6.0, -2.6, 0.2), wood, 1.6, 0.15, name='cart')
    L([(-15.6, -2.6)] + [(-11.0 + 4.6 * math.cos(math.radians(a)), -2.6 + 3.6 * math.sin(math.radians(a))) for a in range(180, -1, -10)] + [(-6.4, -2.6)],
      paper('cover', '#efe3c8'), 1.65, 0.08, name='cover')
    wheel(-14.0, -6.6, 1.9, 1.6, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    wheel(-8.0, -6.6, 1.9, 1.6, board('wheel', '#5e4530', 'brown', 0.3), board('hub', '#3e2e20', 'brown', 0.3))
    figure(-19.0, -8.0, 2.0, paper('bartek', '#2a1e1a'), 0.95, 'bartek')
    figure(2.0, -10.0, 2.2, paper('you', '#1e1410'), 1.1, 'you')
    shoot(sc, 'e5', fstop=0.3)


# ------------------------------------------------------------------ e6: Corvin before the King's court
def shot_e6():
    sc, rnd = begin('#3a2c24', 0.5, 1.0)
    L(R(X0, Y0, X1, Y1), board('hall', '#6a5440', 'brown', 0.12), 0.0, 0.1, name='wall')
    for x in (-18.0, 18.0):
        L(R(x - 3.0, -2.0, x + 3.0, 16.0), paper('kbanner', '#5a2a6a'), 0.2, 0.05, name='banner')
        L(E(1.2, 1.2, x, 11.0), pc.gold_mat('ksun', '#d9b04a'), 0.25, 0.03, name='sun_mark')
    L(R(-12.0, 0.0, 12.0, 4.0), board('bench', '#4a3424', 'brown', 0.2), 0.6, 0.15, name='bench')
    for x in (-7.0, 0.0, 7.0):
        figure(x, 3.0, 0.4, paper('judge', '#1a1210'), 0.8, 'judge')
    L(R(X0, Y0, X1, -2.0), paper('floor', '#8a6a4a'), 0.9, 0.1, name='floor')
    figure(0.0, -10.0, 2.0, paper('corvin_grey', '#6a6c72'), 1.2, 'corvin')
    L(pc.xf(pc.rrect(3.0, 2.0, 0.05), 10.0, -6.0, 0.2), paper('ledger', '#ecdfc0', 'white'), 2.1, 0.04, name='ledger')
    pc.point('court', (0.0, 8.0, 8.0), 1500, '#ffd9a0', 3.0)
    shoot(sc, 'e6', fstop=0.3)


SHOTS = {'e1': shot_e1, 'e2': shot_e2, 'e3': shot_e3, 'e4': shot_e4, 'e5': shot_e5, 'e6': shot_e6}
if len(ONLY) == 1:
    SHOTS[ONLY[0]]()
else:
    for name in ONLY or SHOTS:
        subprocess.check_call([bpy.app.binary_path, '-b', '--disable-autoexec', '--python', os.path.abspath(__file__), '--', str(SAMPLES), name])
print('STORY done')
