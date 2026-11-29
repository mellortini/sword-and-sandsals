"""The menagerie's beasts (#60): a lion and a bear as cut-out puppets on four legs, in the kit's paper style.

  python -I tools/blender.py blender/beasts.py -- [samples] [lion,bear]

Each beast gets its own kit, assets/chars/beasts/<id>/kit.json + sprites/body_<piece>.png, in the gladiator kit's format
(src/rig/PaperRig.ts), so the same puppet draws it: bones with joint offsets (units, y up, facing right), ordered layers,
sprites with their pivots. Parts are built in their bone's space with the joint at (0, 0), like blender/kit.py.
The near legs are drawn over the body, the far ones behind it a shade darker. Clips: src/anim/beastClips.ts.
"""
import bpy, sys, os, json, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sprite_lib as sl  # noqa: E402
import kit  # noqa: E402

pc = sl.pc
L, E, R = kit.L, kit.E, kit.R
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
SAMPLES = int(argv[0]) if argv else 48
ONLY = [p for p in (argv[1].split(',') if len(argv) > 1 else []) if p]
ROOT = os.path.join(sl.GAME, 'assets', 'chars', 'beasts')
sc = sl.setup(samples=SAMPLES)
HUMAN = json.load(open(os.path.join(sl.GAME, 'assets', 'chars', 'kit', 'kit.json')))


def paper(name, col, fiber='washi'):
    return sl.tex_paper(name, col, fiber, 0.9)


def shade(col, k):
    c = col.lstrip('#')
    return '#' + ''.join('%02x' % max(0, min(255, int(int(c[i:i + 2], 16) * k))) for i in (0, 2, 4))


def leg(c, mat, w, length, taper=0.8, name='leg'):
    """a leg segment hanging from its joint at (0, 0), rounded at both ends"""
    L(c, [(-w / 2, 0.15), (w / 2, 0.15), (w * taper / 2, -length), (-w * taper / 2, -length)], mat, 0.0, 0.08, name)
    L(c, E(w / 2, w / 2, 0.0, 0.0, 32), mat, 0.02, 0.08, name + '_top')


def paw(c, mat, claw, w=0.9):
    L(c, E(w / 2, 0.28, w * 0.18, -0.12, 32), mat, 0.0, 0.08, 'paw')
    for i in range(3):
        L(c, [(w * 0.45 + i * 0.02, -0.04 - i * 0.12), (w * 0.62, -0.1 - i * 0.12), (w * 0.45, -0.16 - i * 0.12)], claw, 0.1, 0.02, 'claw')


# ------------------------------------------------------------------ the lion
def lion():
    fur = '#c8923a'
    mane = '#8a4a1e'
    M = {k: paper('lion_' + k, v) for k, v in dict(fur=fur, belly='#e0b46a', mane=mane, mane_d=shade(mane, 0.8), dark='#3a2416',
                                                    nose='#5a3020', far=shade(fur, 0.8), claw='#efe6cf').items()}
    parts = {
        'torso': lambda c: (
            L(c, E(3.0, 1.35, 0.15, 0.1, 64), M['fur'], 0.0, 0.12, 'body'),
            L(c, E(2.2, 0.55, 0.3, -0.6, 48), M['belly'], 0.12, 0.04, 'belly')),
        'mane': lambda c: L(c, sl.torn(E(1.75, 1.7, 0.45, 0.4, 64), 0.12, 31, 0.25), M['mane'], 0.0, 0.1, 'mane'),
        'head': lambda c: (
            L(c, E(0.95, 0.85, 0.85, 0.35, 48), M['fur'], 0.0, 0.1, 'skull'),
            L(c, E(0.6, 0.42, 1.65, 0.0, 32), M['belly'], 0.1, 0.06, 'snout'),
            L(c, E(0.2, 0.14, 2.15, 0.12, 20), M['nose'], 0.16, 0.03, 'nose'),
            L(c, E(0.12, 0.1, 1.15, 0.6, 16), M['dark'], 0.16, 0.02, 'eye'),
            L(c, E(0.25, 0.22, 0.45, 1.05, 20), M['fur'], -0.05, 0.06, 'ear'),
            L(c, R(0.5, 0.06, 0.03, 1.75, -0.28, 0.1), M['dark'], 0.16, 0.02, 'mouth')),
        'tail': lambda c: (
            L(c, [(0.0, 0.12), (0.0, -0.12), (-1.2, -0.9), (-2.0, -1.0), (-2.0, -0.78), (-1.2, -0.64)], M['fur'], 0.0, 0.06, 'tail'),
            L(c, sl.torn(E(0.35, 0.3, -2.15, -0.9, 24), 0.05, 7, 0.1), M['mane'], 0.06, 0.05, 'tuft')),
        'leg_up': lambda c: leg(c, M['fur'], 0.95, 1.5),
        'leg_lo': lambda c: leg(c, M['fur'], 0.7, 1.35, 0.9),
        'paw': lambda c: paw(c, M['fur'], M['claw']),
        'thigh': lambda c: leg(c, M['fur'], 1.3, 1.6, 0.6),
        'shin': lambda c: leg(c, M['fur'], 0.65, 1.35, 0.9),
        'leg_up_far': lambda c: leg(c, M['far'], 0.9, 1.5),
        'leg_lo_far': lambda c: leg(c, M['far'], 0.65, 1.35, 0.9),
        'paw_far': lambda c: paw(c, M['far'], M['claw'], 0.85),
        'thigh_far': lambda c: leg(c, M['far'], 1.2, 1.6, 0.6),
    }
    bones = [
        ('pelvis', None, 0.0, 3.55), ('torso', 'pelvis', 0.0, 0.0), ('head', 'torso', 2.65, 0.75), ('tail', 'pelvis', -2.85, 0.5),
        ('leg_f2_up', 'torso', 1.5, -0.55), ('leg_f2_lo', 'leg_f2_up', 0.0, -1.5), ('paw_f2', 'leg_f2_lo', 0.0, -1.35),
        ('leg_b2_up', 'pelvis', -2.25, -0.35), ('leg_b2_lo', 'leg_b2_up', 0.0, -1.6), ('paw_b2', 'leg_b2_lo', 0.0, -1.35),
        ('leg_b_up', 'pelvis', -1.85, -0.35), ('leg_b_lo', 'leg_b_up', 0.0, -1.6), ('foot_b', 'leg_b_lo', 0.0, -1.35),
        ('leg_f_up', 'torso', 1.95, -0.55), ('leg_f_lo', 'leg_f_up', 0.0, -1.5), ('foot_f', 'leg_f_lo', 0.0, -1.35),
    ]
    layers = [('paw_f2', 'paw_far'), ('leg_f2_lo', 'leg_lo_far'), ('leg_f2_up', 'leg_up_far'),
              ('paw_b2', 'paw_far'), ('leg_b2_lo', 'leg_lo_far'), ('leg_b2_up', 'thigh_far'),
              ('tail', 'tail'), ('head', 'mane'), ('torso', 'torso'), ('head', 'head'),
              ('foot_b', 'paw'), ('leg_b_lo', 'shin'), ('leg_b_up', 'thigh'),
              ('foot_f', 'paw'), ('leg_f_lo', 'leg_lo'), ('leg_f_up', 'leg_up')]
    return parts, bones, layers


# ------------------------------------------------------------------ the bear
def bear():
    fur = '#6b4a2e'
    M = {k: paper('bear_' + k, v) for k, v in dict(fur=fur, fur_l='#8a6440', muzzle='#b08a5e', dark='#2a1a10', nose='#1f1410',
                                                    far=shade(fur, 0.78), claw='#e8dfcc').items()}
    parts = {
        'torso': lambda c: (
            L(c, E(3.3, 1.65, 0.0, 0.15, 64), M['fur'], 0.0, 0.12, 'body'),
            L(c, E(1.5, 1.0, 1.2, 1.0, 48), M['fur'], 0.04, 0.1, 'hump'),
            L(c, E(2.4, 0.5, 0.0, -0.85, 48), M['fur_l'], 0.12, 0.04, 'belly')),
        'head': lambda c: (
            L(c, E(1.0, 0.92, 0.75, 0.3, 48), M['fur'], 0.0, 0.1, 'skull'),
            L(c, E(0.32, 0.32, 0.25, 1.1, 24), M['fur'], -0.05, 0.06, 'ear'),
            L(c, E(0.16, 0.16, 0.25, 1.1, 16), M['fur_l'], -0.02, 0.03, 'ear_in'),
            L(c, E(0.62, 0.45, 1.55, 0.0, 32), M['muzzle'], 0.1, 0.06, 'muzzle'),
            L(c, E(0.22, 0.16, 2.05, 0.12, 20), M['nose'], 0.16, 0.03, 'nose'),
            L(c, E(0.11, 0.1, 1.05, 0.62, 16), M['dark'], 0.16, 0.02, 'eye')),
        'tail': lambda c: L(c, E(0.4, 0.3, -0.2, 0.0, 24), M['fur'], 0.0, 0.06, 'tail'),
        'leg_up': lambda c: leg(c, M['fur'], 1.25, 1.5, 0.85),
        'leg_lo': lambda c: leg(c, M['fur'], 1.0, 1.3, 0.95),
        'paw': lambda c: paw(c, M['fur'], M['claw'], 1.15),
        'thigh': lambda c: leg(c, M['fur'], 1.5, 1.6, 0.7),
        'shin': lambda c: leg(c, M['fur'], 0.95, 1.3, 0.95),
        'leg_up_far': lambda c: leg(c, M['far'], 1.15, 1.5, 0.85),
        'leg_lo_far': lambda c: leg(c, M['far'], 0.95, 1.3, 0.95),
        'paw_far': lambda c: paw(c, M['far'], M['claw'], 1.1),
        'thigh_far': lambda c: leg(c, M['far'], 1.4, 1.6, 0.7),
    }
    bones = [
        ('pelvis', None, 0.0, 3.75), ('torso', 'pelvis', 0.0, 0.0), ('head', 'torso', 2.9, 0.8), ('tail', 'pelvis', -3.1, 0.5),
        ('leg_f2_up', 'torso', 1.55, -0.75), ('leg_f2_lo', 'leg_f2_up', 0.0, -1.5), ('paw_f2', 'leg_f2_lo', 0.0, -1.3),
        ('leg_b2_up', 'pelvis', -2.35, -0.55), ('leg_b2_lo', 'leg_b2_up', 0.0, -1.6), ('paw_b2', 'leg_b2_lo', 0.0, -1.3),
        ('leg_b_up', 'pelvis', -1.9, -0.55), ('leg_b_lo', 'leg_b_up', 0.0, -1.6), ('foot_b', 'leg_b_lo', 0.0, -1.3),
        ('leg_f_up', 'torso', 2.0, -0.75), ('leg_f_lo', 'leg_f_up', 0.0, -1.5), ('foot_f', 'leg_f_lo', 0.0, -1.3),
    ]
    layers = [('paw_f2', 'paw_far'), ('leg_f2_lo', 'leg_lo_far'), ('leg_f2_up', 'leg_up_far'),
              ('paw_b2', 'paw_far'), ('leg_b2_lo', 'leg_lo_far'), ('leg_b2_up', 'thigh_far'),
              ('tail', 'tail'), ('torso', 'torso'), ('head', 'head'),
              ('foot_b', 'paw'), ('leg_b_lo', 'shin'), ('leg_b_up', 'thigh'),
              ('foot_f', 'paw'), ('leg_f_lo', 'leg_lo'), ('leg_f_up', 'leg_up')]
    return parts, bones, layers


BEASTS = {'lion': lion, 'bear': bear}

for beast, build in BEASTS.items():
    if ONLY and beast not in ONLY:
        continue
    out = os.path.join(ROOT, beast)
    os.makedirs(os.path.join(out, 'sprites'), exist_ok=True)
    parts, bones, layers = build()
    sprites = {}
    for piece, make in parts.items():
        coll = sl.new_coll(piece)
        make(coll)
        key = 'body_' + piece
        info = sl.render_coll(coll, os.path.join(out, 'sprites', key + '.png'))
        sprites[key] = dict(info, tint=None)
        sl.clear_coll(coll)
        bpy.data.collections.remove(coll)
        print('BEAST', beast, key, info['w'], info['h'], flush=True)
    # every gladiator bone the game may ask about (status effects, foley, the presenter) exists on the beast too: the ones
    # it lacks hang invisibly from the torso, so `screenPoint('arm_f_up')` lands on the beast's shoulder
    names = {n for n, *_ in bones}
    for hb in HUMAN['bones']:
        if hb['name'] in names:
            continue
        parent = hb['parent'] if hb['parent'] in names else 'torso'
        bones.append((hb['name'], parent, round(hb['x'] * 0.4, 3), round(hb['y'] * 0.4, 3)))
        names.add(hb['name'])
    kitjson = {
        'ppu': sl.PPU, 'sun_dir': HUMAN['sun_dir'], 'zk': HUMAN['zk'], 'head_scale': 1.0, 'neutral': HUMAN['neutral'],
        'jaw_center': [0.0, 0.0], 'ref_jaw': [1.0, 1.0],
        'bones': [dict(name=n, parent=p, x=x, y=y) for n, p, x, y in bones],
        'layers': [dict(bone=b, slot='body', piece=p) for b, p in layers],
        'pose_test': {n: 0.0 for n, *_ in bones},
        'skins': [dict(name='fur', color='#ffffff')], 'hair_colors': [dict(name='fur', color='#ffffff')],
        'faces': [dict(name='beast', jaw=[1.0, 1.0])], 'hairs': [], 'hair_top_back': [], 'hood_helmets': [], 'beards': [],
        'sets': [], 'sprites': sprites,
    }
    with open(os.path.join(out, 'kit.json'), 'w', newline='\n') as fh:
        json.dump(kitjson, fh, indent=1)
    print('BEAST', beast, 'done', flush=True)
