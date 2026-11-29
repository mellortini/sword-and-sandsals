"""The finale (#316, docs/SCENARIUSZ.md act 4): two paper dioramas, the same camera, depth of field and paper as act 2
(blender/story_act2.py). People are silhouettes: no faces in the story pictures.

  d1  The Last Scroll: the First Step's stone chest under Kamionka, seven steps cut in it, the scroll, a wooden spoon,
      a worn sandal, a shaft of light
  d2  The Seventh Step: Corvin down on the Great Arena's sand in his golden cloak, the grey hood by him, the jury's
      gilded chair empty, the crowd on its feet

  python -I tools/blender.py blender/story_finale.py -- [samples] [shot,...]

Writes assets/story/finale_<shot>.jpg (1920x1080). The words live in src/data/story.ts.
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
    return sc, random.Random(316)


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
    out = os.path.join(OUT, f'finale_{name}.jpg')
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


# ------------------------------------------------------------------ d1: the last scroll in the stone chest
def shot_d1():
    sc, rnd = begin('#2a2420', 0.45, 0.7)
    stone = [paper('stone%d' % i, c) for i, c in enumerate(('#7a7266', '#6e665a', '#857c70'))]
    for row in range(14):
        for col in range(9):
            x = X0 + col * 6.6 + (row % 2) * 3.3
            L(R(x + 0.1, -2.0 + row * 1.8 + 0.1, x + 6.5, -2.0 + row * 1.8 + 1.7), stone[(row + col) % 3], 0.1, 0.06, name='block')
    L(R(X0, Y0, X1, -2.0), paper('floor', '#4a443c'), 0.5, 0.1, name='floor')
    # a shaft of light from a crack above, falling on the chest
    L([(-2.0, Y1), (2.0, Y1), (7.0, -4.0), (-5.0, -4.0)], glow('shaft', '#f2e2b0', 0.35), 0.6, 0.01, name='shaft')
    chest = paper('chest', '#9a9284')
    L(R(-10.0, -10.0, 10.0, -3.0, 0.2), chest, 1.2, 0.2, name='chest')
    L(R(-10.6, -3.6, 10.6, -2.6, 0.2), paper('chest_lip', '#a8a092'), 1.4, 0.1, name='chest_lip')
    for k in range(7):   # the seven steps cut into its front
        L(R(-6.3 + k * 1.8, -8.6, -5.1 + k * 1.8, -8.6 + 0.5 + k * 0.6), paper('step_cut', '#6e665a'), 1.42, 0.02, name='step')
    # on it: the scroll open, a wooden spoon, a worn sandal
    page = paper('scroll', '#efe2c2', 'white')
    L(R(-4.0, -2.6, 4.0, 0.6, 0.1), page, 1.6, 0.04, name='scroll')
    for x in (-4.0, 4.0):
        L(E(0.5, 1.8, x, -1.0), paper('roll', '#d8c8a2', 'white'), 1.65, 0.08, name='roll')
    L(R(-2.6, -0.9, 2.6, -0.7), paper('sentence', '#3a2a22', None), 1.62, 0.01, name='sentence')
    L(pc.xf(pc.rrect(3.6, 0.3, 0.1), -7.4, -1.8, 0.2), board('spoon', '#9a7a4a', 'brown', 0.3), 1.6, 0.04, name='spoon_handle')
    L(E(0.6, 0.45, -5.5, -1.4, rot=0.2), board('spoon', '#9a7a4a', 'brown', 0.3), 1.62, 0.04, name='spoon_bowl')
    L(pc.xf(pc.blob_pts(1.5, 0.6, 0.08, 7), 7.2, -1.6), board('sandal', '#6a4a30', 'brown', 0.3), 1.6, 0.04, name='sandal')
    pc.point('shaft', (2.0, 6.0, 8.0), 1600, '#f8e8c0', 2.0)
    figure(-20.0, -12.0, 3.4, paper('you', '#16100e'), 1.5, 'you')
    shoot(sc, 'd1', fstop=0.3)


# ------------------------------------------------------------------ d2: Corvin down, the gilded chair empty
def shot_d2():
    sc, rnd = begin('#f0d8b0', 0.65, 2.2)
    L(R(X0, -2.0, X1, Y1), paper('sky', '#c8d6e2', 'water', 0.08), 0.0, 0.1, name='sky')
    stone = [paper('stand%d' % i, c) for i, c in enumerate(('#d8c8a8', '#c8b898', '#e0d2b4'))]
    crowd = [paper('crowd%d' % i, c) for i, c in enumerate(('#7a3f6a', '#a8322c', '#d9b04a', '#2f6a78', '#e8dcc4', '#5a4a3a'))]
    for t in range(6):
        y0 = 4.0 + t * 2.4
        L(R(X0, y0, X1, y0 + 2.4), stone[t % 3], 0.2 + 0.05 * (5 - t), 0.08, name='tier')
        for k in range(70):
            x = X0 + k * (X1 - X0) / 70 + rnd.uniform(0, 0.4)
            arm = rnd.random() < 0.35   # some on their feet, arms up
            L(E(0.32, 0.36, x, y0 + 1.9 + (0.3 if arm else 0), 12), crowd[(k + t) % 6], 0.26 + 0.05 * (5 - t), 0.03, name='head')
            L(R(x - 0.36, y0 + 0.9, x + 0.36, y0 + 1.6 + (0.3 if arm else 0)), crowd[(k * 7 + t) % 6], 0.25 + 0.05 * (5 - t), 0.03, name='body')
    # the jury's box: the gilded chair, empty
    L(R(-4.0, 1.0, 4.0, 4.0), board('box', '#6a4a30', 'brown', 0.2), 0.7, 0.1, name='jury_box')
    L(R(-1.0, 3.6, 1.0, 7.4, 0.2), pc.gold_mat('gilt', '#d9b04a'), 0.75, 0.08, name='gilded_chair')
    L(R(X0, -1.0, X1, 1.2), board('barrier', '#8a6a4a', 'brown', 0.15), 0.9, 0.12, name='barrier')
    L(R(X0, Y0, X1, -1.0), paper('arena_sand', '#e2c896'), 1.2, 0.1, name='sand')
    # Corvin on the sand, his golden cloak spread; the grey hood beside him; you standing
    L(pc.xf(pc.blob_pts(5.0, 1.3, 0.08, 3), 4.0, -7.2), paper('gold_cloak', '#c89a3a'), 1.8, 0.08, name='cloak')
    L(E(4.0, 1.0, 4.0, -6.8), paper('corvin', '#2a1e18'), 1.9, 0.1, name='corvin')
    L(E(0.9, 0.85, -0.8, -6.5), paper('corvin_head', '#2a1e18'), 1.95, 0.08, name='corvin_head')
    L(pc.xf(pc.blob_pts(1.4, 0.7, 0.1, 8), 10.5, -8.6), paper('hood', '#7a7c84'), 1.85, 0.05, name='grey_hood')
    figure(-9.0, -10.0, 2.2, paper('you', '#1e1410'), 1.3, 'you')
    L(pc.xf(pc.rrect(0.3, 6.0, 0.08), -5.4, -4.2, -0.35), sl.foil('blade', '#c9ccd2', metal=0.7, rough=0.3, emit=0.15), 2.4, 0.04, name='sword')
    shoot(sc, 'd2', fstop=0.3)


SHOTS = {'d1': shot_d1, 'd2': shot_d2}
if len(ONLY) == 1:
    SHOTS[ONLY[0]]()
else:
    for name in ONLY or SHOTS:
        subprocess.check_call([bpy.app.binary_path, '-b', '--disable-autoexec', '--python', os.path.abspath(__file__), '--', str(SAMPLES), name])
print('STORY done')
