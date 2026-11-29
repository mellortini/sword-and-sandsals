"""Act 4 in Aurelon (#315, docs/SCENARIUSZ.md act 4): four paper dioramas, the same camera, depth of field and
paper as act 2 (blender/story_act2.py). People are silhouettes: no faces in the story pictures.

  c1  The Great Arena: tier on tier of the capital's crowd, purple banners with the sun, you small on the sand
  c2  Lord Hale: a quiet room with purple drapes, a heavy purse on the table, a lord leaning
  c3  The Jury: five chairs, four plain and one gilded with coins on its seat, Old Hask with his mug
  c4  The Ledgers: burial niches with bones, two open ledgers with a red seal by a candle

  python -I tools/blender.py blender/story_act4.py -- [samples] [shot,...]

Writes assets/story/act4_<shot>.jpg (1920x1080). The words live in src/data/story.ts.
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
    return sc, random.Random(315)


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
    out = os.path.join(OUT, f'act4_{name}.jpg')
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


# ------------------------------------------------------------------ c1: the Great Arena
def shot_c1():
    sc, rnd = begin('#f0d8b0', 0.7, 2.4)
    L(R(X0, -2.0, X1, Y1), paper('sky', '#bcd0e0', 'water', 0.08), 0.0, 0.1, name='sky')
    stone = [paper('stand%d' % i, c) for i, c in enumerate(('#d8c8a8', '#c8b898', '#e0d2b4'))]
    crowd = [paper('crowd%d' % i, c) for i, c in enumerate(('#7a3f6a', '#a8322c', '#d9b04a', '#2f6a78', '#e8dcc4', '#5a4a3a'))]
    for t in range(7):
        y0 = 2.0 + t * 2.4
        L(R(X0, y0, X1, y0 + 2.4), stone[t % 3], 0.2 + 0.05 * (6 - t), 0.08, name='tier')
        for k in range(70):
            x = X0 + k * (X1 - X0) / 70 + rnd.uniform(0, 0.4)
            L(E(0.32, 0.36, x, y0 + 1.9, 12), crowd[(k + t) % 6], 0.26 + 0.05 * (6 - t), 0.03, name='head')
            L(R(x - 0.36, y0 + 0.9, x + 0.36, y0 + 1.6), crowd[(k * 7 + t) % 6], 0.25 + 0.05 * (6 - t), 0.03, name='body')
    for x in (-20.0, -10.0, 0.0, 10.0, 20.0):
        L([(x - 1.4, 19.0), (x + 1.4, 19.0), (x + 1.4, 14.0), (x, 13.0), (x - 1.4, 14.0)], paper('banner_p', '#5a2a6a'), 0.8, 0.04, name='banner')
        L(E(0.6, 0.6, x, 16.4), pc.gold_mat('banner_sun', '#d9b04a'), 0.85, 0.03, name='sun_mark')
    L(R(X0, -1.0, X1, 2.2), board('barrier', '#8a6a4a', 'brown', 0.15), 0.9, 0.12, name='barrier')
    L(R(X0, Y0, X1, -1.0), paper('arena_sand', '#e2c896'), 1.2, 0.1, name='sand')
    figure(0.0, -10.0, 2.0, paper('you', '#2a1c16'), 1.1, 'you')
    shoot(sc, 'c1', fstop=0.3)


# ------------------------------------------------------------------ c2: Lord Hale and his purse
def shot_c2():
    sc, rnd = begin('#2a1e24', 0.45, 0.7)
    L(R(X0, Y0, X1, Y1), paper('room', '#4a3040'), 0.0, 0.1, name='wall')
    for x in (-22.0, 22.0):
        for k in range(5):
            L(R(x - 3.0 + k * 1.2, -2.0, x - 2.2 + k * 1.2, Y1), paper('drape%d' % (k % 2), ('#5a2a6a', '#6a3a7a')[k % 2]), 0.3, 0.05, name='drape')
    L(R(-8.0, 6.0, 8.0, 15.0, 0.3), paper('window', '#e8c890'), 0.2, 0.05, name='window')
    pc.point('window', (0.0, 10.0, 6.0), 1200, '#ffcf8a', 3.0)
    L(R(-14.0, -12.0, 14.0, -4.0), board('table', '#4a2e20', 'brown', 0.2), 1.6, 0.15, name='table')
    L(pc.xf(pc.blob_pts(2.4, 1.8, 0.1, 5), -2.0, -2.6), paper('purse', '#7a2a2a'), 1.8, 0.12, name='purse')
    L(E(0.9, 0.4, -2.0, -0.9), pc.gold_mat('purse_tie', '#d9b04a'), 1.9, 0.04, name='tie')
    for k in range(6):
        L(E(0.5, 0.18, 2.0 + k * 0.9, -4.2 + (k % 2) * 0.2), pc.gold_mat('coin', '#d9b04a'), 1.85, 0.03, name='coin')
    figure(10.0, -10.0, 2.2, paper('hale', '#1a1014'), 1.35, 'hale', wide=0.9)
    shoot(sc, 'c2', fstop=0.3)


# ------------------------------------------------------------------ c3: the jury's chairs, one gilded
def shot_c3():
    sc, rnd = begin('#3a2c24', 0.5, 1.0)
    L(R(X0, Y0, X1, Y1), board('hall', '#6a5440', 'brown', 0.12), 0.0, 0.1, name='wall')
    L(R(X0, Y0, X1, -3.0), paper('floor', '#8a6a4a'), 0.5, 0.1, name='floor')
    wood = board('chair', '#4a3424', 'brown', 0.25)
    for i, x in enumerate((-18.0, -9.0, 0.0, 9.0, 18.0)):
        gilt = i == 2
        mat = pc.gold_mat('gilt', '#d9b04a') if gilt else wood
        L(R(x - 2.4, -6.0, x + 2.4, 8.0 if gilt else 6.0, 0.3), mat, 1.0, 0.12, name='chair_back')
        L(R(x - 2.8, -7.0, x + 2.8, -5.6, 0.2), mat, 1.1, 0.1, name='chair_seat')
        for dx in (-2.4, 2.0):
            L(R(x + dx, -11.0, x + dx + 0.4, -7.0), mat, 1.05, 0.08, name='chair_leg')
    for k in range(9):
        L(E(0.6, 0.22, rnd.uniform(-2.2, 2.2), -5.4 + rnd.uniform(0, 0.4)), pc.gold_mat('coin', '#d9b04a'), 1.2, 0.03, name='coin')
    figure(-24.0, -12.0, 3.0, paper('hask', '#1a1210'), 1.3, 'hask')
    L(R(-21.8, -4.0, -20.8, -1.6, 0.2), paper('mug', '#8a6a4a'), 3.2, 0.06, name='mug')
    shoot(sc, 'c3', fstop=0.3)


# ------------------------------------------------------------------ c4: Corvin's ledgers under the bones
def shot_c4():
    sc, rnd = begin('#2a2420', 0.45, 0.6)
    L(R(X0, Y0, X1, Y1), paper('crypt', '#6a6052'), 0.0, 0.1, name='wall')
    bone = paper('bone', '#e4dcc8', 'white')
    for row in range(3):
        for col in range(6):
            x, y = -24.0 + col * 9.6, 3.0 + row * 5.6
            L(R(x - 3.6, y, x + 3.6, y + 4.0, 0.3), paper('niche', '#2a2420', None), 0.2, 0.05, name='niche')
            L(E(0.9, 1.0, x - 1.6 + (col % 2), y + 1.3), bone, 0.25, 0.05, name='skull')
            L(pc.xf(pc.rrect(3.0, 0.4, 0.15), x + 1.2, y + 0.7, 0.1), bone, 0.26, 0.04, name='bone')
    L(R(X0, Y0, X1, -1.0), paper('crypt_floor', '#4a4238'), 0.6, 0.1, name='floor')
    page = paper('page', '#ecdfc0', 'white')
    ink = paper('ink', '#2a2220', None)
    for i, (x, a) in enumerate(((-6.0, 0.06), (4.0, -0.08))):
        L(pc.xf([(-4.0, -2.6), (0.0, -2.2), (0.0, 2.4), (-4.0, 2.0)], x, -6.0, a), page, 1.6 + 0.05 * i, 0.05, name='page_l')
        L(pc.xf([(0.0, -2.2), (4.0, -2.6), (4.0, 2.0), (0.0, 2.4)], x, -6.0, a), page, 1.61 + 0.05 * i, 0.05, name='page_r')
        for k in range(5):
            L(pc.xf(pc.rrect(2.8, 0.1, 0.03), x - 2.0, -7.6 + k * 0.7, a), ink, 1.7 + 0.05 * i, 0.01, name='line')
            L(pc.xf(pc.rrect(2.6, 0.1, 0.03), x + 2.0, -7.6 + k * 0.7, a), ink, 1.7 + 0.05 * i, 0.01, name='line')
    L(E(0.5, 0.5, 6.0, -4.6, 16), paper('seal', '#a32a1e'), 1.8, 0.05, name='seal')
    L(R(12.0, -9.0, 13.2, -4.0, 0.2), paper('candle', '#efe4c8', 'white'), 1.7, 0.1, name='candle')
    L(pc.xf(pc.teardrop_pts(0.7, 1.4), 12.6, -3.3), glow('flame', '#ffcf6a', 10.0), 1.8, 0.04, name='flame')
    pc.point('candle', (12.6, -2.0, 4.0), 1400, '#ffb35c', 0.8)
    shoot(sc, 'c4', fstop=0.3)


SHOTS = {'c1': shot_c1, 'c2': shot_c2, 'c3': shot_c3, 'c4': shot_c4}
if len(ONLY) == 1:
    SHOTS[ONLY[0]]()
else:
    for name in ONLY or SHOTS:
        subprocess.check_call([bpy.app.binary_path, '-b', '--disable-autoexec', '--python', os.path.abspath(__file__), '--', str(SAMPLES), name])
print('STORY done')
