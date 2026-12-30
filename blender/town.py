"""Brackwater, the port town of the game's hub, as a layered paper diorama built from blender/port_kit.py.

  python -I tools/blender.py blender/town.py -- [samples] [only,...] [out dir]

The open harbour with a moored cog lies in the middle, the arena stands on its rock to the right, the hospice and the
guildhall on the left headland; below them the quay, and in front the market square with the shops. `only` renders
some layers (town.json is always written in full). Output: assets/bg/town_<id>.png + town.json.

Layers, back to front: sky, sun, clouds, `far` (blurred), `bg` (sea and headlands), `ship`, `front` (the quay and the
square), then one per building. Whatever moves is a sprite of its own: the ship, the flags, the gull, the townsfolk
(a body and a leg each), flames and smoke; src/scenes/townBackdrop.ts and townLife.ts animate them.
"""
import bpy, sys, os, math, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import port_kit as k  # noqa: E402
from port_kit import *  # noqa: E402,F401,F403
from port_kit import rnd, sc  # noqa: E402

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
sc.cycles.samples = int(argv[0]) if argv else 96
ONLY = [p for p in (argv[1].split(',') if len(argv) > 1 else []) if p]
OUT = os.path.abspath(argv[2]) if len(argv) > 2 else os.path.join(sl.GAME, 'assets', 'bg')
os.makedirs(OUT, exist_ok=True)


# ================================================================== the back row
def leagues():
    """the arena: a round stone keep with a timber gallery, a towered gate with a portcullis and the Order's banners"""
    for x, m in ((-222, RED), (-152, NAVY), (152, NAVY), (222, RED)):                  # flags over the far rim
        L(x, -300, x, -412, 3.5, BEAM_D, 0.05)
        flag(x + 2, -399, 'pennant', m)
    B(-262, -336, 262, -210, STONE_W[3], 0.12)                                          # the far rim of the drum
    crenels(-262, 262, -336, STONE_W[3], 18, 13, 12)
    # upper drum with the timber gallery and its shingled hood
    wall(-284, -262, 284, -120, STONE_W, 0.14, course=17)
    with flat():
        for i in range(12):
            x = -258 + i * 47
            if abs(x) > 105:
                A(x, -232, -180, 24, BEAM_L, 0.05)
    for i in range(12):
        x = -258 + i * 47
        if abs(x) > 105:
            A(x, -227, -183, 17, LAMP if i % 3 == 0 else DARK, 0.02)
    B(-296, -296, 296, -256, PLANK[0], 0.12)
    with flat():
        for i in range(42):
            B(-294 + i * 14, -294, -283 + i * 14, -258, PLANK[(i * 5) % 3], 0.02, 1)
    for i in range(15):                                                                  # openings of the gallery
        B(-282 + i * 40, -284, -262 + i * 40, -268, DARK, 0.02, 2)
    joists(-296, 296, -256, 24)
    shingles(-326, -276, 276, -290, -310, 310, RED_ROOF, 12, 15)
    # lower drum
    wall(-322, -168, 322, 0, STONE_W, 0.16, course=18)
    B(-328, -176, 328, -164, STONE_W[2], 0.08, 2)
    with flat():
        for i in range(9):
            x = -288 + i * 72
            if abs(x) > 110:
                A(x, -128, -8, 42, STONE_W[2], 0.08)
    for i in range(9):
        x = -288 + i * 72
        if abs(x) > 110:
            A(x, -121, -8, 30, BEAM_D, 0.02)
            A(x, -112, -8, 20, LAMP if i in (1, 7) else DARK, 0.02)
    for x, m in ((-252, RED), (-180, NAVY), (180, NAVY), (252, RED)):
        banner(x, -160, 32, 78, m)
    # corner turrets
    for s in (-1, 1):
        with at(s * 322, 0):
            wall(-34, -236, 34, 0, STONE, 0.2, course=16)
            B(-40, -246, 40, -232, STONE[2], 0.1, 2)
            crenels(-40, 40, -246, STONE[2], 13, 13, 9)
            cone(0, -250, 36, 82, BLUE_ROOF, ball=True)
            for y in (-196, -110):
                A(0, y, y + 34, 11, DARK, 0.03)
    # the gate: two round towers, the portcullis between them
    wall(-62, -254, 62, 0, STONE, 0.22, course=16, skip=((-50, -150, 50, 0),))
    crenels(-62, 62, -254, STONE[2], 16, 14, 11)
    A(0, -140, 0, 104, STONE_W[2], 0.1)
    A(0, -126, 0, 80, DARK, 0.03)
    with flat():
        for x in range(-32, 40, 13):
            B(x - 2, -118 + abs(x) * 0.55, x + 2, -34, IRON, 0.05)
    for y in (-94, -72, -50):
        B(-38, y, 38, y + 4, IRON, 0.03)
    for x in range(-32, 40, 13):
        poly([(x - 3.5, -36), (x + 3.5, -36), (x, -26)], IRON, 0.05)
    for s in (-1, 1):
        with at(s * 84, 0):
            wall(-40, -302, 40, 0, STONE, 0.24, course=16)
            B(-46, -312, 46, -298, STONE[2], 0.1, 2)
            joists(-46, 46, -298, 15)
            crenels(-46, 46, -312, STONE[2], 14, 14, 9)
            cone(0, -318, 42, 104, BLUE_ROOF, pennon=RED if s < 0 else NAVY)
            for y in (-262, -178):
                lancet(0, y, y + 40, 13)
            banner(0, -128, 42, 88, RED if s < 0 else NAVY)
    shield(0, -196, 62, RED, NAVY, GOLD)                                                 # the arena's arms
    sword(0, -232, 74, 0, None, 7)
    for s in (-1, 1):
        B(s * 134 - 5, -70, s * 134 + 5, 0, STONE[2], 0.12)
        poly([(s * 134 - 13, -84), (s * 134 + 13, -84), (s * 134 + 8, -66), (s * 134 - 8, -66)], IRON, 0.08)
        flame(s * 134, -82, 0.8)
    step(-366, 366, 0)


def temple():
    """the Hospice of St. Lumen: a stone chapel with a rose window, a bell spire and the infirmary wing"""
    # the infirmary: whitewashed, timbered, a warm row of windows
    timber(34, -112, 176, 0, PLASTER['white'], 5, 'k', 7)
    for x in (62, 105, 148):
        window(x, -66, 20, 30, box_=1)
    shingles(-176, 44, 162, -108, 22, 188, MOSS_ROOF, 12, 14)
    ridge(44, 162, -176, MOSS_ROOF[1])
    # the bell tower and its spire
    with at(-118, 0):
        wall(-37, -262, 37, 0, STONE_W, 0.18, course=16)
        for y in (-172, -86):
            B(-41, y, 41, y + 7, STONE_W[2], 0.06, 1.5)
        for d in (-15, 15):
            A(d, -238, -186, 18, STONE_W[2], 0.05, True)
            A(d, -232, -186, 12, DARK, 0.02, True)
        E(0, -203, 9, 9, BRONZE, 0.06, 18)
        lancet(0, -152, -100, 15)
        lancet(0, -66, -20, 15)
        B(-44, -270, 44, -258, STONE_W[2], 0.1, 2)
        for d in (-38, 38):
            poly([(d - 6, -262), (d, -296), (d + 6, -262)], STONE_W[2], 0.1)
        cone(0, -268, 36, 128, GREEN_ROOF, ball=False)
        B(-1.8, -424, 1.8, -388, IRON, 0.06)
        E(0, -428, 9, 9, GOLD, 0.06, 20)                                                 # St. Lumen's sun
        star(0, -428, 19, GOLD, 8, 0.45)
    # the nave front
    poly([(-84, 0), (-84, -176), (0, -282), (84, -176), (84, 0)], STONE_W[1], 0.2)
    masonry((-82, -174, 82, 0), STONE_W[1], [STONE_W[0], STONE_W[2], STONE_W[3]], 17, keep=0.5, skip=((-46, -260, 46, -112), (-40, -112, 40, 0)))
    for s in (-1, 1):
        L(0, -288, s * 96, -168, 14, GREEN_ROOF[1], 0.12)
        L(0, -280, s * 90, -168, 6, STONE_W[2], 0.12)
        poly([(s * 76, 0), (s * 76, -150), (s * 88, -166), (s * 100, -150), (s * 100, 0)], STONE_W[2], 0.12)   # buttress
    B(-3, -322, 3, -282, STONE_W[2], 0.07)
    B(-11, -312, 11, -306, STONE_W[2], 0.05)
    E(0, -178, 42, 42, STONE_W[2], 0.08, 36)
    E(0, -178, 34, 34, STONE_D, 0.02, 36)
    with flat():                                                                          # the rose
        for i in range(8):
            a = i / 8 * math.tau
            E(22 * math.cos(a), -178 + 22 * math.sin(a), 7.6, 7.6, (LAMP, MAGIC)[i % 2], 0.02, 16)
    E(0, -178, 9, 9, LAMP, 0.03, 18)
    A(0, -106, 0, 72, STONE_W[2], 0.1, True)
    A(0, -94, 0, 56, STONE_W[3], 0.05, True)
    A(0, -84, 0, 44, PLANK[1], 0.04, True)
    B(-1.2, -72, 1.2, -2, BEAM_D, 0.02)
    for s in (-1, 1):
        E(s * 6, -34, 3, 3, BRONZE, 0.04, 12)
        lantern(s * 52, -52, 0.8)
    step(-172, 190, 0, STONE_W)
    for x in (52, 96, 140, 176):
        bush(x, 4, 13, 3)


def trophies():
    """the Hall of Fame: a brick guildhall with a stepped gable, a gilded herald and the champions' shields"""
    steps, half, y = 6, 104, -196
    pts = [(-half, 0), (-half, y)]
    for i in range(steps):                                                                # the stepped gable
        x0 = -half + i * 15.5
        pts += [(x0, y - i * 25), (x0, y - (i + 1) * 25), (x0 + 15.5, y - (i + 1) * 25)]
    poly(pts + [(-px, py) for px, py in reversed(pts)], BRICK[0], 0.18)
    masonry((-half, -192, half, 0), BRICK[0], [BRICK[1], BRICK[2], BRICK[3]], 11, (15, 24), 0.4)
    for i in range(steps):                                                                # pale coping stones
        x0, yy = -half + i * 15.5, y - (i + 1) * 25
        for s in (-1, 1):
            a, b = sorted((s * (x0 - 3), s * (x0 + 17)))
            if i < steps - 1:
                B(a, yy - 5, b, yy + 2, STONE_W[2], 0.07, 1)
    B(-14, y - 6 * 25 - 5, 14, y - 6 * 25 + 2, STONE_W[2], 0.08, 1)
    with flat():                                                                          # blind niches of the gable
        for x, t in ((-54, -248), (-27, -290), (27, -290), (54, -248)):
            A(x, t, -206, 17, PLASTER['cream'], 0.02, True)
    # the gilded herald
    B(-10, -362, 10, -350, STONE_W[2], 0.08)
    poly([(-7, -362), (-11, -386), (-6, -404), (6, -404), (11, -386), (7, -362)], GOLD, 0.09)
    E(0, -411, 6.5, 7, GOLD, 0.07, 16)
    L(5, -400, 28, -416, 5, GOLD, 0.06)
    poly([(26, -421), (40, -428), (38, -412), (28, -413)], GOLD, 0.06)
    # the clock
    E(0, -238, 25, 25, STONE_W[2], 0.08, 32)
    E(0, -238, 20, 20, NAVY, 0.02, 32)
    with flat():
        for i in range(12):
            a = i / 12 * math.tau
            E(15.5 * math.sin(a), -238 - 15.5 * math.cos(a), 1.8, 1.8, GOLD, 0.02, 8)
    L(0, -238, 0, -251, 2.4, GOLD, 0.03)
    L(0, -238, 9, -233, 2.4, GOLD, 0.03)
    B(-half - 5, -200, half + 5, -190, STONE_W[2], 0.09, 2)
    for x in (-74, -25, 25, 74):                                                          # the great hall's windows
        lancet(x, -178, -114, 26)
    B(-half - 5, -104, half + 5, -94, STONE_W[2], 0.09, 2)
    for x, a, b in ((-74, RED, CREAM), (74, NAVY, YELLOW)):                                # the champions' arms
        shield(x, -62, 34, a, b, GOLD)
        for s in (-1, 1):
            sword(x + s * 19, -88, 66, s * 34, None, 4.5)
        shield(x, -62, 30, a, b, GOLD)
    door(0, -80, 0, 50, PLANK[0], STONE_W[2], True)
    for s in (-1, 1):
        lantern(s * 40, -46, 0.8)
    step(-118, 118, 0)


# ================================================================== the middle row
def enchanter():
    """Mirra Inkwell's crooked tower: a stone foot, a jettied timber top, a leaning plum roof and a moon on it"""
    poly([(-52, 0), (-44, -148), (44, -148), (52, 0)], STONE[1], 0.16)
    masonry((-43, -146, 43, 0), STONE[1], [STONE[0], STONE[2], STONE[3]], 15, skip=((-30, -96, 30, 0),))
    ivy(-52, -60, -30, 0, 14)
    ivy(-48, -110, -36, -60, 8)
    timber(-62, -236, 62, -148, PLASTER['blue'], 4, 'x', 7)
    joists(-62, 62, -148, 17)
    window(0, -194, 30, 38, MAGIC, box_=2)
    # a hanging oriel on the right, propped by a brace
    L(58, -122, 78, -146, 7, BEAM_D, 0.08)
    B(52, -212, 92, -146, PLASTER['blue'], 0.14)
    B(49, -152, 95, -144, BEAM, 0.06, 1.5)
    window(72, -182, 20, 28, MAGIC)
    shingles(-240, 58, 86, -212, 46, 100, PLUM_ROOF, 11, 11)
    cone(0, -232, 74, 142, PLUM_ROOF, lean=20, ball=False)
    with at(20, -374):
        B(-1.6, -18, 1.6, 6, IRON, 0.05)
        poly([(12 * math.cos(math.radians(a)), -30 + 12 * math.sin(math.radians(a))) for a in range(40, 321, 20)] +
             [(6 + 9.5 * math.cos(math.radians(a)), -30 + 9.5 * math.sin(math.radians(a))) for a in range(300, 59, -20)], GOLD, 0.07)
    # a dormer with a round eye
    E(-20, -272, 15, 15, BEAM_L, 0.08, 22)
    E(-20, -272, 10, 10, MAGIC, 0.02, 22)
    door(0, -84, 0, 42, PLASTER['blue'], STONE[2], True)
    star(0, -62, 8, GOLD, 5, 0.42)
    # bottles on the sill, a shingle with a potion, a cauldron
    sign(-72, -112, CREAM, 21, -1)
    poly([(-76, -122), (-68, -122), (-68, -114), (-61, -103), (-65, -97), (-79, -97), (-83, -103), (-76, -114)], TEAL, 0.03)
    B(-78, -125, -66, -121, BEAM, 0.03, 1)
    for i, m in enumerate((PURPLE, TEAL, RED)):
        with at(-44 + i * 13 if i < 2 else 42, 0, 0.7):
            poly([(-3, -26), (3, -26), (3, -18), (9, -8), (7, 0), (-7, 0), (-9, -8), (-3, -18)], m, 0.08)
    with at(72, 0):
        E(0, -14, 19, 15, IRON, 0.1, 24)
        B(-21, -28, 21, -23, IRON, 0.05, 2)
        E(0, -28, 17, 3.5, TEAL, 0.03, 20)
        for d in (-11, 11):
            B(d - 2, -4, d + 2, 3, IRON, 0.04)
    step(-62, 98, 2)


def skills():
    """the Academy: an arcaded timber house with a stair turret, a scroll sign and an owl on the ridge"""
    timber(-122, -196, 92, -96, PLASTER['ochre'], 7, 'x', 7)
    for x in (-76, -15, 46):
        window(x, -148, 27, 40)
    joists(-122, 92, -96, 17)
    shingles(-278, -104, 78, -192, -140, 104, BLUE_ROOF, 13, 15)
    ridge(-104, 78, -278, BLUE_ROOF[1])
    for x in (-70, 26):                                                                   # dormers
        with at(x, -206):
            B(-19, -36, 19, 0, PLASTER['ochre'], 0.12)
            window(0, -18, 16, 18)
            gable(0, -34, 20, 24, PLASTER['ochre'], beams=False, over=5, thick=7, mats=BLUE_ROOF)
    # the arcade: scroll shelves in its shade
    B(-116, -88, 88, 0, BEAM_D, 0.05)
    with flat():
        for r in range(2):
            for i in range(13):
                E(-106 + i * 15.4, -52 + r * 26, 5.6, 5.6, (CREAM, PLASTER['cream'], YELLOW, CREAM)[(i * 3 + r) % 4], 0.04, 14)
    for y in (-42, -16):
        B(-114, y, 86, y + 4, BEAM_L, 0.05)
    with flat():
        for i in range(5):
            x = -116 + i * 50.5
            B(x - 6, -70, x + 6, 0, STONE_W[0], 0.16, 1.5)
    with flat():
        for i in range(4):
            a, b = -110 + i * 50.5, -71.5 + i * 50.5
            poly([(a - 7, -90), (b + 7, -90), (b + 7, -66), *[((a + b) / 2 + (b - a) / 2 * math.cos(t / 10 * math.pi), -66 - 18 * math.sin(t / 10 * math.pi)) for t in range(11)], (a - 7, -66)], STONE_W[0], 0.15)
    B(-124, -96, 94, -86, STONE_W[2], 0.1, 2)
    # the stair turret
    with at(112, 0):
        wall(-28, -226, 28, 0, STONE_W, 0.2, course=15)
        for y in (-196, -136):
            lancet(0, y, y + 34, 12)
        door(0, -66, 0, 32, PLANK[1], STONE_W[2])
        cone(0, -222, 36, 92, BLUE_ROOF, pennon=NAVY)
    with at(-12, -286):                                                                   # the owl
        E(0, -14, 12, 15, BEAM_L, 0.08, 20)
        E(0, -30, 11, 9.5, BEAM_L, 0.05, 20)
        for d in (-1, 1):
            E(d * 4.6, -30, 4.4, 4.4, CREAM, 0.03, 14)
            E(d * 4.6, -30, 1.9, 1.9, INK, 0.02, 10)
            poly([(d * 5, -37), (d * 11, -46), (d * 10, -34)], BEAM, 0.03)
        poly([(-2.2, -28), (2.2, -28), (0, -22)], YELLOW, 0.03)
    sign(-136, -122, CREAM, 21, -1)
    B(-147, -130, -125, -113, PLASTER['cream'], 0.03)
    for y in (-132, -114):
        B(-150, y, -122, y + 5, ROPE, 0.04, 2.5)
    for y in (-123, -118.5):
        B(-143, y, -130, y + 1.5, INK, 0.012)
    step(-128, 146, 1, STONE_W)


def monument():
    """the monument of the First Step: the cobbler's son from Kamionka mid-step with his sword raised, in green bronze"""
    cu, cud = paper('verd', '#6fa08c', 'water'), paper('verd_d', '#4f7f6e', 'water')
    B(-46, -10, 46, 4, STONE[3], 0.1, 2)
    B(-38, -20, 38, -8, STONE[2], 0.1, 2)
    B(-31, -72, 31, -18, STONE[0], 0.14, 1.5)
    B(-37, -78, 37, -69, STONE[2], 0.1, 2)
    B(-21, -56, 21, -32, BRONZE, 0.05, 2)
    for i in range(3):
        B(-15, -51 + i * 6, 15 - i * 5, -49 + i * 6, BEAM_D, 0.012)
    poly([(-24, -76), (-10, -76), (-1, -106), (-14, -110)], cud, 0.08)                     # far leg
    poly([(3, -106), (16, -110), (21, -92), (18, -76), (32, -76), (32, -80), (24, -83), (28, -96), (18, -116)], cud, 0.1)
    poly([(-20, -104), (18, -104), (15, -158), (-13, -160)], cu, 0.1)
    poly([(-12, -106), (10, -106), (8, -138), (-8, -138)], cud, 0.03)
    poly([(-13, -158), (-30, -140), (-40, -104), (-28, -98), (-14, -120)], cud, 0.05)       # cloak
    E(2, -174, 12.5, 13.5, cu, 0.08, 22)
    poly([(-11, -176), (-8, -189), (6, -191), (15, -182), (4, -181)], cud, 0.04)
    L(10, -152, 32, -188, 9, cu, 0.07)
    sword(41, -246, 62, 10, STEEL, 6)
    L(-8, -150, -32, -128, 8, cu, 0.07)
    E(-34, -126, 5.5, 5.5, cu, 0.05, 14)
    for i in range(9):                                                                    # wreath and flowers from Kamionka
        a = math.pi * (0.05 + 0.9 * i / 8)
        E(34 * math.cos(a), -7 - 9 * math.sin(a), 6, 4, LEAF[i % 3], 0.03, 12)
    for x in (-24, -8, 9, 25):
        E(x, -10, 4, 4, FLOWERS[abs(x) % 4], 0.03, 10)


def ludus():
    """Magpie's ludus: a walled training yard with a timber gatehouse, dummies and a palus behind the wall"""
    for x in (-108, 112):                                                                 # inside, over the wall
        B(x - 3, -150, x + 3, -60, BEAM_D, 0.07)
        B(x - 22, -128, x + 22, -120, BEAM, 0.05, 3)
        E(x, -104, 17, 22, STRAW, 0.1, 22)
        E(x, -140, 12, 13, STRAW, 0.08, 20)
        E(x, -106, 8, 8, RED, 0.02, 16)
    B(66, -164, 80, -60, BEAM_L, 0.12, 3)
    for y in (-150, -128, -106):
        B(64, y, 82, y + 5, ROPE, 0.03)
    for s in (-1, 1):
        a, b = (-142, -52) if s < 0 else (52, 142)
        wall(a, -86, b, 0, STONE, 0.16, course=15)
        crenels(a, b, -86, STONE[1], 15, 12, 10)
    ivy(-140, -70, -112, 0, 14)
    # the gatehouse
    wall(-56, -100, 56, 0, STONE, 0.2, course=15, skip=((-44, -92, 44, 0),))
    timber(-64, -158, 64, -100, PLASTER['cream'], 5, 'k', 7)
    joists(-64, 64, -100, 16)
    for x in (-36, 36):
        window(x, -128, 16, 22)
    shingles(-206, -44, 44, -154, -80, 80, RED_ROOF, 12, 14)
    ridge(-44, 44, -206, RED_ROOF[1])
    A(0, -86, 0, 78, STONE[2], 0.08)
    A(0, -76, 0, 62, PLANK[1], 0.04)
    B(-1.3, -74, 1.3, -2, BEAM_D, 0.03)
    with flat():
        for y in (-52, -32, -12):
            for x in (-22, -11, 11, 22):
                E(x, y, 2.4, 2.4, IRON, 0.03, 10)
    B(-18, -146, 18, -112, CREAM, 0.08, 2)                                                # crossed swords over the gate
    for s in (-1, 1):
        sword(s * 13, -143, 34, s * 38, None, 4)
    banner(-96, -78, 26, 60, RED, CREAM)
    banner(96, -78, 26, 60, RED, CREAM)
    for s in (-1, 1):
        poly([(s * 62 - 9, -34), (s * 62 + 9, -34), (s * 62 + 6, -22), (s * 62 - 6, -22)], IRON, 0.07)
        B(s * 62 - 2.5, -24, s * 62 + 2.5, 0, IRON, 0.06)
        flame(s * 62, -32, 0.6)
    step(-146, 146, 1)


# ================================================================== the front row
def weaponsmith():
    """the weaponsmith: a tall timber house, blades on the back wall of the open shop, spears by the door"""
    timber(-104, -128, 104, 0, PLASTER['cream'], 2, '', 9)
    B(-94, -112, 44, -40, BEAM_D, 0.03)
    with flat():
        for i in range(4):
            B(-93, -111 + i * 18, 43, -95 + i * 18, BEAM, 0.015)
    for i, (x, m) in enumerate(((-78, STEEL), (-52, STEEL), (-26, BRONZE), (0, STEEL), (26, STEEL))):
        sword(x, -108, 62, 0, m, 7.5 if i % 2 == 0 else 6)
    B(-92, -92, 42, -88, ROPE, 0.02)
    B(-100, -44, 50, -32, PLANK[2], 0.16, 2)                                               # the counter
    B(-95, -32, 45, 0, PLANK[1], 0.12)
    with flat():
        for i in range(7):
            B(-94 + i * 20, -31, -76 + i * 20, -1, PLANK[(i * 2) % 3], 0.02, 1)
    sword(-70, -48, 104, -90, None, 7)
    with at(0, 0):
        poly([(-12, -44), (-6, -58), (12, -58), (18, -44)], LEATHER, 0.06)
    door(76, -96, 0, 40, PLANK[0], BEAM)
    # the jettied storey and the gable
    timber(-116, -206, 116, -132, PLASTER['cream'], 6, 'x', 8)
    joists(-114, 116, -132, 19)
    window(-46, -168, 28, 34, box_=1)
    window(46, -168, 28, 34, box_=2)
    gable(0, -204, 116, 104, PLASTER['cream'], win=(24, 26, 0.17), mats=RED_ROOF)
    sign(-104, -118, CREAM, 27, -1)
    for s in (-1, 1):
        sword(-104 + s * 13, -136, 40, s * 40, None, 5)
    for i, x in enumerate((104, 113, 122)):                                               # spears in a rack
        L(x - 4, 0, x + 4, -140, 4, BEAM_L, 0.05)
        poly([(x, -138), (x + 5, -168), (x + 9.5, -138), (x + 4.5, -132)], STEEL, 0.04)
    B(94, -62, 130, -55, BEAM, 0.05, 2)
    step(-122, 132, 1)
    barrel(-120, 6, 0.8)
    for i, a in enumerate((-12, 3, 14)):
        sword(-121 + i * 5 - 4, -30, 52, 180 + a, None, 4.5)


def forge():
    """Old Crease's forge: a low stone smithy, a huge chimney, the open hearth, the anvil on its stump"""
    with at(62, 0):                                                                       # the chimney breast
        poly([(-34, 0), (-34, -150), (-22, -190), (-22, -282), (22, -282), (22, -190), (34, -150), (34, 0)], STONE[3], 0.2)
        masonry((-21, -280, 21, -190), STONE[3], [STONE[1], STONE[0], STONE[1]], 14, (16, 26), 0.7)
        B(-28, -292, 28, -278, STONE[2], 0.1, 2)
        for d in (-13, 13):
            poly([(d - 7, -292), (d + 7, -292), (d + 5, -308), (d - 5, -308)], RED_ROOF[1], 0.09)
        CHIMNEYS.append(dict(layer=k.key, x=round(k.ox + k.os_ * -13, 1), y=round(k.oy + k.os_ * -308, 1)))
    wall(-112, -122, 112, 0, STONE, 0.2, course=17, skip=((-98, -104, 30, 0),))
    B(-98, -106, 32, 0, DARK, 0.03)
    A(-34, -92, -4, 92, BRICK[0], 0.1)                                                     # the hearth
    A(-34, -78, -4, 66, DARK, 0.03)
    E(-34, -14, 29, 8, EMBER, 0.03, 24)
    for x, s in ((-52, 0.62), (-16, 0.66), (-34, 0.9)):
        flame(x, -12, s, always=True)
    B(-82, -14, 14, 0, STONE[3], 0.12, 2)
    B(-104, -116, 38, -104, BEAM, 0.1, 2)
    for x in (-98, 30):
        B(x - 5, -108, x + 5, 0, BEAM, 0.14, 1)
    for i, x in enumerate((50, 66, 82, 97)):                                              # tools on the wall
        B(x - 2, -90, x + 2, -48, BEAM_L, 0.05)
        if i % 2:
            B(x - 9, -96, x + 9, -84, IRON, 0.06, 2)
        else:
            poly([(x - 7, -96), (x + 7, -96), (x + 3, -82), (x - 3, -82)], IRON, 0.06)
    B(44, -100, 104, -96, BEAM_D, 0.04)
    shingles(-196, -92, 20, -112, -130, 128, MOSS_ROOF, 13, 16)
    poly([(20, -196), (34, -196), (128, -112), (112, -112)], MOSS_ROOF[1], 0.02)
    for x, y, r in ((-70, -128, 10), (-54, -122, 8), (72, -124, 9), (-20, -168, 7), (-34, -172, 8)):
        E(x, y, r * 1.6, r * 0.7, LEAF[0], 0.02, 14)
    # the anvil, bucket and glowing blade
    with at(74, 4):
        poly([(-22, 0), (-19, -34), (19, -34), (22, 0)], BEAM_L, 0.14)
        for d in (-9, 2, 11):
            B(d, -31, d + 1.3, -3, BEAM, 0.012)
        poly([(-46, -58), (-28, -62), (30, -62), (30, -52), (16, -46), (14, -40), (24, -34), (-24, -34), (-14, -40), (-16, -48), (-34, -52)], IRON, 0.14)
        B(-28, -64, 30, -59, STEEL, 0.03, 1)
        L(-36, -67, 20, -67, 5, EMBER, 0.03)
        L(18, -70, 38, -90, 4.5, PLANK[2], 0.05)
        poly([(6, -84), (22, -72), (15, -64), (0, -76)], IRON, 0.08)
    with at(18, 6):
        poly([(-13, -26), (13, -26), (10, 0), (-10, 0)], PLANK[0], 0.12)
        B(-13, -20, 13, -16, IRON, 0.03)
        E(0, -26, 12, 3, SEA[1], 0.03, 18)
    sign(-122, -98, CREAM, 25, -1)
    B(-125, -106, -119, -80, BEAM_L, 0.04)
    B(-137, -114, -107, -101, IRON, 0.05, 2)
    step(-118, 116, 1)
    poly([(-128, 6), (-120, -14), (-106, -20), (-94, -8), (-88, 6)], INK, 0.1)              # coal
    for dx, dy in ((-116, -8), (-104, -11), (-98, -2)):
        E(dx, dy, 5, 4, IRON, 0.03, 8)


def armourer():
    """the armourer: blue slates, a striped awning, a cuirass on a stand, great helms and painted shields"""
    timber(-92, -120, 92, 0, PLASTER['rose'], 2, '', 9)
    B(-82, -104, 34, -38, BEAM_D, 0.03)
    helm(-58, -72, 0.72, RED)
    with at(-18, -68):                                                                   # a cuirass
        poly([(-21, -26), (-9, -22), (0, -18), (9, -22), (21, -26), (24, -12), (17, -4), (16, 20), (0, 27), (-16, 20), (-17, -4), (-24, -12)], STEEL, 0.1)
        B(-1.4, -17, 1.4, 24, BRONZE, 0.03)
        B(-17, 12, 17, 17, BRONZE, 0.03, 1)
    shield(18, -74, 28, NAVY, YELLOW)
    B(-88, -42, 40, -31, PLANK[2], 0.16, 2)
    B(-84, -31, 36, 0, PLASTER['red'], 0.12)
    for x, a, b in ((-62, RED, CREAM), (-24, YELLOW, None), (14, NAVY, CREAM)):
        shield(x, -17, 21, a, b)
    door(66, -92, 0, 38, PLANK[1], BEAM)
    for i in range(7):                                                                    # awning
        x = -92 + i * 19.4
        m = NAVY if i % 2 == 0 else CREAM
        poly([(x + 5, -124), (x + 24.4, -124), (x + 19.4, -92), (x, -92)], m, 0.07 + 0.001 * i)
        E(x + 9.7, -91, 9.7, 7, m, 0.03, 16)
    timber(-102, -188, 102, -124, PLASTER['rose'], 5, 'k', 8)
    window(-46, -156, 24, 28, box_=3)
    window(46, -156, 24, 28, box_=1)
    joists(4 + 40, 102, -124, 17)
    shingles(-266, -70, 70, -184, -122, 122, BLUE_ROOF, 13, 15)
    ridge(-70, 70, -266, BLUE_ROOF[1])
    with at(0, -204):
        B(-21, -36, 21, 0, PLASTER['rose'], 0.12)
        window(0, -18, 18, 18)
        gable(0, -34, 23, 28, PLASTER['rose'], beams=False, over=6, thick=8, mats=BLUE_ROOF)
    sign(104, -100, CREAM, 25, 1)
    shield(104, -102, 27, NAVY, CREAM)
    step(-98, 98, 1)


def trainer():
    """the training yard: an open shed, a palisade, sand, the palus, dummies and the magpie on the sign"""
    with flat():                                                                          # palisade
        for i in range(15):
            x = -28 + i * 14.4
            y = -92 - (i * 7 % 3) * 4
            poly([(x, 0), (x, y), (x + 6, y - 12), (x + 12, y), (x + 12, 0)], PLANK[(i * 2) % 3], 0.12)
    for y in (-74, -30):
        B(-30, y, 190, y + 6, BEAM, 0.05)
    poly([(-40, 0), (0, -28), (196, -28), (200, 4), (-60, 4)], paper('sand', '#dfc391', scale=0.35), 0.06)
    # the shed
    timber(-150, -124, -10, 0, PLASTER['green'], 2, '', 9)
    B(-62, -106, -20, 0, BEAM_D, 0.03)
    for i, x in enumerate((-52, -40, -29)):
        L(x, -8, x + 3, -92, 5, (BEAM_L, PLANK[2], BEAM_L)[i], 0.05)
    door(-106, -92, 0, 42, PLANK[1], BEAM)
    shingles(-196, -128, -28, -118, -168, 8, GREEN_ROOF, 13, 15)
    ridge(-128, -28, -196, GREEN_ROOF[1])
    # the palus wound with rope, two dummies
    with at(164, 2):
        B(-10, -150, 10, 0, BEAM_L, 0.16, 4)
        for y in (-126, -108, -90, -58):
            B(-12, y, 12, y + 7, ROPE, 0.04, 2)
        L(-26, -84, 26, -92, 7, PLANK[2], 0.06)
    with at(84, 2):
        B(-4, -124, 4, 0, BEAM_D, 0.1)
        B(-36, -96, 36, -87, BEAM, 0.08, 3)
        poly([(-20, -98), (20, -98), (24, -66), (17, -34), (-17, -34), (-24, -66)], STRAW, 0.14)
        for y in (-82, -52):
            B(-22, y, 22, y + 5, ROPE, 0.03, 1)
        E(0, -66, 11, 11, RED, 0.02, 20)
        E(0, -66, 5, 5, CREAM, 0.02, 14)
        E(0, -114, 16, 17, STRAW, 0.12, 24)
        for d in (-6, 6):
            for a in (-1, 1):
                L(d - 3.5, -117 - 3.5 * a, d + 3.5, -117 + 3.5 * a, 2, DARK, 0.015)
        shield(-36, -66, 27, NAVY, CREAM)
        sword(44, -140, 60, 8, PLANK[2], 6)
    with at(28, 3):                                                                       # practice swords in a barrel
        for i, a in enumerate((-14, 0, 13)):
            L(-4 + i * 4, -20, -10 + i * 10, -74, 5, PLANK[2], 0.04)
            L(-14 + i * 9, -58 , -2 + i * 9, -58 - a * 0.2, 4, BEAM, 0.03)
        barrel(0, 0, 0.85)
    L(192, 0, 192, -186, 5, BEAM_D, 0.07)
    poly([(190, -186), (138, -174), (190, -160)], RED, 0.04)
    sign(-148, -92, CREAM, 27, -1)
    with at(-148, -92, 0.95):                                                             # the magpie
        poly([(-8, 2), (-25, 16), (-21, 20), (2, 9)], INK, 0.03)
        E(-1, 1, 14, 9, INK, 0.04, 22)
        E(10, -7, 7, 7, INK, 0.03, 18)
        E(-3, 4, 8, 4.5, WHITE, 0.02, 16)
        poly([(16, -8), (25, -5), (16, -4)], YELLOW, 0.03)
        E(12, -9, 1.6, 1.6, WHITE, 0.02, 8)
    step(-158, 204, 3)


def tavern():
    """the Crooked Step: the biggest, most crooked house of the street, two gables, casks, a lantern and a boot sign"""
    wall(-176, -112, 176, 0, STONE, 0.18, course=17, skip=((-150, -96, -10, 0), (12, -104, 84, 0), (100, -90, 160, -20)))
    B(-160, -104, 176, -96, BEAM, 0.03)
    for x in (-116, -50):                                                                 # broad warm windows
        window(x, -58, 46, 46)
        with flat():
            for d in (-12, 12):
                B(x + d - 0.9, -80, x + d + 0.9, -36, BEAM_D, 0.03)
    door(46, -98, 0, 54, PLANK[0], BEAM)
    window(130, -58, 38, 40)
    poly([(-184, -112), (-180, -192), (180, -188), (184, -112)], PLASTER['white'], 0.14)   # the storey leans a little
    timber(-182, -192, 182, -114, PLASTER['white'], 9, 'x', 8)
    joists(-182, 182, -114, 20)
    for i, x in enumerate((-124, -40, 44, 128)):
        window(x, -152, 26, 32, box_=1 + i)
    shingles(-280, -160, 160, -186, -200, 200, RED_ROOF, 13, 16)
    ridge(-160, 160, -280, RED_ROOF[1])
    with at(142, -262):                                                                   # chimney
        wall(-15, -62, 15, 10, BRICK, 0.16, course=10)
        B(-20, -70, 20, -60, STONE[2], 0.08, 2)
        CHIMNEYS.append(dict(layer=k.key, x=round(k.ox, 1), y=round(k.oy - 70 * k.os_, 1)))
    for x, half, rise in ((-92, 58, 82), (56, 50, 70)):
        with at(x, -190):
            gable(0, 0, half, rise, PLASTER['white'], win=(22, 28, 0.27), over=11, thick=11, mats=RED_ROOF)
    # the boot of the Crooked Step
    sign(-186, -104, CREAM, 30, -1)
    poly([(-198, -124), (-184, -124), (-183, -104), (-168, -96), (-168, -88), (-199, -88), (-196, -104)], LEATHER, 0.05)
    B(-200, -89, -167, -85, BEAM_D, 0.03)
    B(-199, -126, -183, -120, RED, 0.03, 1)
    # casks, a bench with mugs, a lantern by the door
    barrel(122, 8, 0.95)
    barrel(158, 8, 0.95)
    barrel(140, -30, 0.9, True)
    B(-150, -26, -24, -19, PLANK[2], 0.12, 2)
    for x in (-138, -36):
        B(x - 4, -20, x + 4, 5, BEAM, 0.1)
    for x in (-110, -74, -48):
        B(x - 6, -40, x + 6, -26, BRONZE, 0.07, 2)
        E(x, -40, 7.5, 3.5, WHITE, 0.03, 14)
    lantern(92, -70, 1.0)
    step(-188, 184, 2)
    pot(12, 5, 0.85)


# ================================================================== the land
def village(x0, x1, base, n, s=1.0):
    """a crowd of little far houses climbing the shore"""
    for i in range(n):
        x = x0 + (x1 - x0) * (i + 0.5 + rnd.uniform(-0.25, 0.25)) / n
        w, hh = rnd.uniform(26, 38) * s, rnd.uniform(20, 38) * s
        y = base + rnd.uniform(-7, 7) * s
        m, r = rnd.choice((PLASTER['cream'], PLASTER['white'], PLASTER['ochre'], PLASTER['rose'])), rnd.choice((RED_ROOF, RED_ROOF, BLUE_ROOF, MOSS_ROOF))
        B(x - w / 2, y - hh, x + w / 2, y + 12, m, 0.06)
        with flat():
            for dx in (-0.22, 0.22):
                B(x + dx * w - 2.5 * s, y - hh * 0.62, x + dx * w + 2.5 * s, y - hh * 0.62 + 7 * s, LAMP if rnd.random() < 0.6 else BEAM_D, 0.02)
        poly([(x - w / 2 - 4 * s, y - hh + 2), (x, y - hh - w * 0.72), (x + w / 2 + 4 * s, y - hh + 2)], r[rnd.randrange(3)], 0.07)


def ridge_line(y0, amp, seed, mat, x0=-40, x1=1960, bottom=640, fade=None):
    pts = [(x0, bottom)]
    for i in range(61):
        x = x0 + (x1 - x0) * i / 60
        y = y0 - amp * math.sin(x * 0.0062 + seed) - amp * 0.45 * math.sin(x * 0.017 + seed * 2)
        if fade:                                                                          # slopes down to the shore
            a, b = fade
            t = max(0.0, min(1.0, (x - a) / (b - a)))
            y = bottom - 10 + (y - bottom + 10) * t * t * (3 - 2 * t)
        pts.append((x, y))
    poly(pts + [(x1, bottom)], mat, 0.06)


def lighthouse(x, base, s):
    with at(x, base, s):
        poly([(-90, 22), (-70, -8), (-34, -20), (10, -26), (50, -14), (86, 4), (104, 22)], CLIFF[1], 0.1)
        poly([(-60, 22), (-40, 0), (0, -10), (44, 2), (70, 22)], CLIFF[0], 0.06)
        poly([(-19, -18), (-13, -132), (13, -132), (19, -18)], PLASTER['white'], 0.1)
        for i in (0, 2):
            y = -30 - i * 34
            a = lambda q: 19 - 6 * ((-18 - q) / 114)
            poly([(-a(y), y), (-a(y - 28), y - 28), (a(y - 28), y - 28), (a(y), y)], RED, 0.03)
        B(-19, -138, 19, -130, STONE[3], 0.08, 2)
        B(-10, -158, 10, -137, LAMP, 0.05)
        for d in (-10, 0, 10):
            B(d - 1.2, -159, d + 1.2, -136, IRON, 0.03)
        poly([(-16, -157), (16, -157), (0, -180)], RED, 0.08)
        E(0, -181, 3, 3, GOLD, 0.05, 10)


def far():
    k.sea(-30, 1950, 372, 660, 12)
    ridge_line(338, 30, 0.4, FAR[0], x1=700, fade=(620, 160))
    ridge_line(392, 24, 2.0, FAR[1], x1=640, fade=(560, 120))
    village(-10, 470, 452, 11, 1.0)
    ridge_line(474, 12, 3.4, FAR[2], x1=620, fade=(600, 330))
    lighthouse(1010, 418, 0.85)
    cog(690, 396, 0.15, CREAM, NAVY)
    cog(1160, 424, 0.22, CREAM, RED)
    rowboat(820, 414, 0.35, BEAM_L)


def paving(y0, y1, x0=-30, x1=1950, keep=0.5):
    """trodden earth with worn cobbles: flat ovals in drifts, bigger towards the viewer (rows would read as a wall)"""
    y, row = y0, 0
    while y < y1:
        s = 0.55 + 0.85 * (y - 540) / 540
        with flat():
            x = x0 + (row % 2) * 21 * s
            while x < x1:
                drift = math.sin(x * 0.009 + y * 0.047) + math.sin(x * 0.0043 - y * 0.03 + 2)
                if rnd.random() < keep + 0.3 * drift:
                    E(x + rnd.uniform(-4, 4) * s, y + rnd.uniform(-1.2, 1.2) * s, rnd.uniform(9, 16.5) * s, rnd.uniform(3.2, 4.6) * s, rnd.choice(COBBLE), 0.018, 16)
                x += 42 * s
        y += 12.5 * s
        row += 1


def road_x(y):
    t = (y - 560) / 520
    return 902 - 168 * t, 1018 + 168 * t


def road(y0, y1=1110):
    l0, r0 = road_x(y0)
    l1, r1 = road_x(y1)
    poly([(l0 - 8, y0), (r0 + 8, y0), (r1 + 14, y1), (l1 - 14, y1)], ROAD_BASE, 0.05)
    y, row = y0 + 1.5, 0
    while y < y1 - 8:
        t = (y - 560) / 520
        l, r = road_x(y + 6)
        tall, n = 13 + 25 * t, 5 + row % 2
        cuts = [l] + [l + (r - l) * (i + rnd.uniform(-0.18, 0.18)) / n for i in range(1, n)] + [r]
        with flat():
            for a, b in zip(cuts, cuts[1:]):
                B(a + 2, y, b - 2.5, y + tall - 3.5, rnd.choice(ROAD), 0.035, 5)
        for x in (l - 7, r + 7):                                                          # kerb stones
            B(x - 5, y, x + 5, y + tall - 2, STONE[2 if row % 2 else 0], 0.06, 2)
        y += tall
        row += 1


def retaining(x0, x1, y0, y1, steps=None):
    """the harbour wall between two terraces, with a coping and a stair"""
    B(x0, y0, x1, y1, STONE[3], 0.14)
    masonry((x0, y0 + 6, x1, y1), STONE[3], [STONE[1], STONE[0], STONE[1], STONE[2]], 15, (26, 46), 0.85)
    B(x0, y0 - 5, x1, y0 + 5, STONE[2], 0.1, 2)
    if steps:
        n = 6
        for i in range(n):
            y = y0 - 4 + i * (y1 - y0 + 6) / n
            l, r = road_x(y)
            B(steps + l - 960 - 26, y, steps + r - 960 + 26, y + (y1 - y0 + 6) / n + 2, STONE_W[2 if i % 2 == 0 else 0], 0.05, 2)


def fountain(x, y):
    """the market fountain; the game runs the water, so its spouts match blender/town.py's"""
    E(x, y, 108, 23, STONE[3], 0.14, 40)
    E(x, y - 6, 108, 21, STONE[2], 0.06, 40)
    E(x, y - 6, 95, 15.5, SEA[1], 0.03, 40)
    with flat():
        for i in range(9):
            E(x - 70 + i * 17, y - 6 + rnd.uniform(-5, 5), 6, 1.6, FOAM, 0.02, 10)
    poly([(x - 14, y - 8), (x - 9, y - 66), (x + 9, y - 66), (x + 14, y - 8)], STONE[0], 0.12)
    poly([(x - 47, y - 76), (x + 47, y - 76), (x + 28, y - 60), (x - 28, y - 60)], STONE[2], 0.1)
    E(x, y - 77, 44, 5, SEA[0], 0.03, 30)
    poly([(x - 7, y - 78), (x - 5, y - 118), (x + 5, y - 118), (x + 7, y - 78)], STONE[0], 0.08)
    A(x, y - 140, y - 112, 16, STONE[2], 0.07, True)
    for s in (-1, 1):
        for pts in ([(x + s * (6 + 40 * t), y - 118 - 30 * math.sin(math.pi * t * 0.7) + 50 * t * t) for t in [i / 12 for i in range(13)]],
                    [(x + s * (40 + 34 * t), y - 66 + 60 * t * t) for t in [i / 8 for i in range(9)]]):
            poly(pts + [(px + s * 3, py + 3.5) for px, py in reversed(pts)], FOAM, 0.02)


def stall(x, base, s, stripe, goods):
    """a market stall under a striped cloth"""
    with at(x, base, s):
        for d in (-52, 52):
            B(d - 3, -98, d + 3, 0, BEAM, 0.08)
        B(-58, -42, 58, -32, PLANK[2], 0.14, 2)
        B(-54, -32, 54, -2, PLANK[1], 0.1)
        for i in range(8):
            E(-44 + i * 12.6, -47 + (i % 2) * 2, 7, 6, goods[i % len(goods)], 0.06, 14)
        for i in range(6):
            xx, m = -66 + i * 22, stripe if i % 2 == 0 else CREAM
            poly([(xx + 7, -118), (xx + 27, -118), (xx + 22, -88), (xx, -88)], m, 0.07 + 0.001 * i)
            E(xx + 11, -88, 11, 7, m, 0.03, 16)


def crane(x, base, s):
    """a treadwheel harbour crane"""
    with at(x, base, s):
        poly([(-46, 0), (-34, -96), (34, -96), (46, 0)], PLANK[1], 0.14)
        with flat():
            for i in range(6):
                B(-34, -90 + i * 15, 34, -78 + i * 15, PLANK[i % 3], 0.02, 1)
        E(0, -44, 30, 30, BEAM, 0.08, 32)
        E(0, -44, 23, 23, DARK, 0.03, 32)
        for i in range(4):
            a = i / 4 * math.pi
            L(-24 * math.cos(a), -44 - 24 * math.sin(a), 24 * math.cos(a), -44 + 24 * math.sin(a), 4, BEAM_L, 0.02)
        shingles(-140, -10, 10, -92, -52, 52, MOSS_ROOF, 12, 13)
        L(-26, -112, 108, -206, 11, BEAM, 0.12)
        L(20, -100, 66, -176, 7, BEAM_L, 0.08)
        L(104, -204, 104, -96, 2.2, ROPE, 0.03)
        crate(104, -66, 0.8)


def verge(x0, x1):
    B(x0, 1052, x1, 1110, GRASS[1], 0.1, 8)
    with flat():
        x = x0 + 6
        while x < x1 - 4:
            poly([(x - 8, 1060), (x - 5, 1047), (x - 1, 1055), (x + 3, 1044), (x + 6, 1055), (x + 10, 1048), (x + 11, 1060)], GRASS[rnd.randrange(3)], 0.04)
            x += 23
    for i in range(int((x1 - x0) / 17)):
        E(x0 + 10 + i * 17 + rnd.uniform(-5, 5), 1068 + rnd.uniform(-6, 7), 4.5, 4.5, rnd.choice(FLOWERS), 0.03, 10)


def background():
    """the sea and the two headlands with the harbour between them"""
    k.sea(-30, 1950, 520, 700, 8)
    poly([(-30, 720), (-30, 506), (380, 500), (520, 512), (604, 548), (634, 600), (640, 720)], CLIFF[1], 0.12)
    masonry((-30, 566, 612, 700), CLIFF[1], [CLIFF[0], CLIFF[2], CLIFF[1]], 21, (40, 78), 0.45)
    poly([(-30, 570), (-30, 500), (380, 494), (520, 506), (610, 546), (560, 566), (420, 574)], GRASS[1], 0.1)
    poly([(-30, 574), (-30, 538), (470, 536), (580, 556), (520, 574)], COBBLE_BASE, 0.05)
    paving(543, 568, -20, 510, 0.6)
    poly([(1080, 720), (1092, 600), (1120, 540), (1180, 500), (1950, 486), (1950, 720)], CLIFF[1], 0.12)
    masonry((1110, 548, 1950, 700), CLIFF[1], [CLIFF[0], CLIFF[2], CLIFF[1]], 22, (40, 80), 0.45)
    poly([(1104, 560), (1130, 522), (1190, 488), (1950, 476), (1950, 556), (1400, 566)], GRASS[1], 0.1)
    poly([(1150, 556), (1180, 524), (1950, 516), (1950, 552)], COBBLE_BASE, 0.05)
    paving(526, 546, 1200, 1950, 0.6)
    for x, s in ((1142, 0.8), (1890, 1.0)):
        fir(x, 534, s)
    tree(16, 560, 0.9)
    for i in range(9):                                                                    # the stair up to the arena gate
        y = 548 + i * 15
        B(1500 - 44 - i * 3, y, 1500 + 44 + i * 3, y + 17, STONE_W[2 if i % 2 == 0 else 0], 0.05, 2)
    ivy(1590, 566, 1700, 620, 26)
    ivy(300, 580, 380, 620, 18)
    rowboat(1080, 676, 0.72, NAVY)


SHIP = (838, 640, 0.98)                                                                   # middle of the hull at the waterline


def ship():
    cog(*SHIP, CREAM, RED, pennon=NAVY)


def front():
    """the quay with its crane, stall and fountain, then the market square with the road to the player"""
    retaining(-30, 1950, 672, 712)
    for x in range(660, 1090, 62):                                                        # mooring posts
        B(x - 7, 652, x + 7, 684, BEAM_L, 0.14, 3)
        B(x - 9, 662, x + 9, 667, ROPE, 0.04, 2)
    B(-30, 700, 1950, 800, COBBLE_BASE, 0.08)
    paving(716, 762)
    crane(1108, 730, 0.9)
    tree(1880, 730, 0.95, AUT + [AUT[2]])
    stall(600, 742, 0.86, RED, [RED, AUT[2], LEAF[2]])
    barrel(690, 734, 0.72)
    barrel(714, 738, 0.78)
    crate(748, 738, 0.76, [SEA[1], SEA[0], STONE[2]])
    fountain(1400, 742)
    for x0, x1 in ((-30, road_x(780)[0] - 22), (road_x(780)[1] + 22, 1950)):             # low wall above the square
        wall(x0, 768, x1, 798, STONE, 0.12, course=14, keep=0.8)
        B(x0, 762, x1, 771, STONE[2], 0.08, 2)
    B(-30, 794, 1950, 1110, COBBLE_BASE, 0.08)
    paving(808, 1046)
    road(712)
    for s in (-1, 1):
        x = (road_x(770)[0] - 24) if s < 0 else (road_x(770)[1] + 24)
        lantern(x, 718, 1.05, 62)
    # grass and flowers where nobody treads: along the low wall
    for x0, x1 in ((-20, 700), (1200, 1940)):
        for x in range(x0, x1, 58):
            if rnd.random() < 0.6:
                bush(x + rnd.uniform(-14, 14), 806, rnd.uniform(8, 13), 2)
    sack(1140, 990, 0.8)
    sack(1158, 996, 0.9, STRAW)
    verge(-30, road_x(1056)[0] - 30)
    verge(road_x(1056)[1] + 30, 1950)


# ================================================================== what moves in the port
FX, FY = 960, 800                                                                         # where a walker's feet stand in its render
SKIN = fam('skin', '#e3b18c', '#d29a74', '#c98a63')


def head(x, y, skin, hair=None, bald=False):
    """a face in the gladiators' manner, looking right: big nose, heavy lids"""
    sk, dk = SKIN[skin], SKIN[min(2, skin + 1)]
    if hair:
        E(x - 5, y - 2, 20, 20, hair, 0.05, 26)
    E(x, y, 18, 20, sk, 0.08, 28)
    if hair and not bald:
        poly([(x - 20, y - 2), (x - 19, y - 14), (x - 8, y - 23), (x + 8, y - 22), (x + 16, y - 12), (x + 4, y - 14), (x - 8, y - 11), (x - 12, y)], hair, 0.05)
    E(x - 9, y + 2, 4.5, 6, dk, 0.04, 14)                                                  # ear
    for d in (3.5, 12.5):
        E(x + d, y - 4, 4, 3.6, WHITE, 0.025, 14)
        E(x + d + 1.4, y - 3.4, 1.7, 1.9, INK, 0.015, 10)
        poly([(x + d - 4.6, y - 4), (x + d - 3.6, y - 8), (x + d + 3.6, y - 8), (x + d + 4.6, y - 4)], dk, 0.02)
    E(x + 14, y + 3, 7.5, 5.6, dk, 0.05, 18)
    E(x + 3, y + 6, 4, 3, paper('blush', '#d98a72'), 0.012, 12)
    B(x + 6, y + 12, x + 12, y + 13.4, paper('mouth', '#b0675a'), 0.012, 0.7)


def leg(hose, boot_):
    """one leg, hip at (0, -62): the game swings two copies of it"""
    poly([(-9, -64), (9, -64), (7, -30), (7, -12), (-7, -12), (-8, -30)], hose, 0.07)
    poly([(-8, -20), (8, -20), (9, -8), (19, -4), (20, 0), (-9, 0)], boot_, 0.07)


def arm(x, y, x1, y1, sleeve, skin, w=13):
    L(x, y, x1, y1, w, sleeve, 0.07)
    E(x, y, w / 2, w / 2, sleeve, 0.02, 14)
    E(x1, y1, 6.2, 6.2, SKIN[skin], 0.06, 16)


def fishwife():
    poly([(-27, -10), (-15, -88), (-15, -124), (13, -126), (15, -88), (29, -10)], TEAL, 0.1)
    poly([(-6, -14), (-4, -88), (14, -88), (25, -14)], CREAM, 0.04)
    B(-16, -91, 16, -85, LEATHER, 0.04, 2)
    head(2, -146, 0, BRICK[1])
    poly([(-20, -138), (-23, -154), (-12, -170), (6, -171), (18, -160), (6, -161), (-8, -154), (-12, -136)], WHITE, 0.06)
    poly([(16, -84), (50, -84), (45, -62), (21, -62)], PLANK[2], 0.1)                      # a basket of herrings
    for i in range(4):
        poly([(21 + i * 7, -83), (24 + i * 7, -98), (28 + i * 7, -83)], SEA[i % 2], 0.03)
    for y in (-78, -70):
        B(19, y, 47, y + 2.5, BEAM_L, 0.02)
    arm(-2, -114, 30, -86, TEAL, 0)


def monk():
    brown, dark_ = paper('habit', '#8a6142'), paper('habit_d', '#6d4a32')
    poly([(-27, -8), (-20, -90), (-17, -126), (14, -128), (18, -90), (27, -8)], brown, 0.1)
    for x0, x1 in ((-10, -13), (8, 12)):
        L(x0, -84, x1, -12, 2.2, dark_, 0.02)
    B(-20, -88, 19, -82, ROPE, 0.04, 2)
    L(8, -84, 11, -48, 3.4, ROPE, 0.04)
    E(-4, -128, 20, 9, dark_, 0.06, 22)                                                    # the cowl
    head(2, -148, 1, BEAM, bald=True)
    B(-3, -170, 9, -166, SKIN[0], 0.02, 2)
    poly([(18, -112), (42, -104), (40, -84), (16, -92)], RED_D, 0.07)                       # a book
    poly([(20, -110), (40, -103), (39, -100), (19, -107)], CREAM, 0.02)
    arm(-2, -116, 26, -92, brown, 1, 16)


def sailor():
    poly([(-18, -56), (-17, -126), (14, -128), (18, -56)], CREAM, 0.1)
    with flat():
        for i in range(5):
            y = -120 + i * 14
            B(-16.2, y, 15.8, y + 6.5, NAVY, 0.018)
    B(-19, -66, 19, -59, LEATHER, 0.04, 1.5)
    with at(-30, -118, 1.0):                                                               # a sack on the shoulder
        E(0, -8, 23, 25, ROPE, 0.12, 24)
        E(15, -22, 7, 6, ROPE, 0.05, 14)
    head(2, -146, 1, BEAM_D)
    poly([(-10, -136), (4, -128), (16, -132), (14, -120), (2, -115), (-10, -122)], BEAM_D, 0.05)   # beard
    poly([(-20, -152), (-15, -170), (2, -176), (15, -167), (18, -156)], RED, 0.08)
    B(-21, -158, 19, -152, RED_D, 0.05, 3)
    arm(0, -114, -14, -140, NAVY, 1)


def merchant():
    poly([(-29, -30), (-23, -84), (-18, -126), (14, -128), (24, -96), (28, -72), (28, -30)], PURPLE, 0.1)
    B(-30, -36, 29, -28, GOLD, 0.05, 2)
    B(1, -122, 6, -36, GOLD, 0.03)
    B(-24, -82, 28, -75, LEATHER, 0.05, 2)
    poly([(8, -74), (22, -74), (25, -58), (15, -52), (5, -58)], YELLOW, 0.07)               # the purse
    head(2, -146, 0, AUT[1])
    poly([(4, -133), (18, -135), (22, -131), (11, -127), (2, -128)], AUT[1], 0.04)          # moustache
    E(-1, -164, 27, 6, INK, 0.06, 26)
    poly([(-16, -165), (-12, -180), (10, -181), (15, -165)], INK, 0.07)
    poly([(-12, -170), (-30, -192), (-38, -190), (-26, -176), (-14, -165)], RED, 0.05)
    arm(-2, -114, 22, -88, PURPLE, 0, 15)


def guard():
    poly([(-19, -50), (-18, -126), (15, -128), (19, -50)], IRON, 0.1)
    poly([(-14, -44), (-13, -124), (11, -126), (14, -44), (0, -52)], RED, 0.06)
    E(0, -92, 10, 10, GOLD, 0.03, 20)
    boot(0, -92, 10, RED)
    B(-19, -70, 19, -64, LEATHER, 0.05, 1.5)
    head(2, -146, 1, BEAM)
    poly([(-19, -152), (-15, -168), (0, -175), (14, -169), (19, -152)], STEEL, 0.08)
    B(-26, -156, 27, -150, STEEL, 0.06, 3)
    L(31, 0, 31, -196, 4.5, BEAM_L, 0.06)
    poly([(24, -192), (31, -222), (38, -192), (31, -186)], STEEL, 0.06)
    arm(-2, -114, 31, -96, IRON, 1)


def boy():
    poly([(-17, -54), (-15, -116), (12, -118), (17, -54)], PLASTER['ochre'], 0.1)
    B(-18, -74, 18, -68, LEATHER, 0.04, 1.5)
    head(2, -140, 0, AUT[1])
    sword(56, -148, 62, 38, PLANK[2], 6)
    arm(0, -106, 22, -102, PLASTER['ochre'], 0)


# id: (body, hose, boots, size among the grown-ups)
FOLK = dict(fishwife=(fishwife, CREAM, LEATHER, 1.0), monk=(monk, SKIN[1], LEATHER, 1.0), sailor=(sailor, BEAM, INK, 1.02),
            merchant=(merchant, RED_D, INK, 1.0), guard=(guard, NAVY, LEATHER, 1.05), boy=(boy, LEAF[1], LEATHER, 0.68))


def gull_sprite():
    poly([(960 + x, 540 + y) for x, y in ((-34, -9), (-17, -17), (0, -3), (17, -17), (34, -9), (16, -9), (5, 6), (-5, 6), (-16, -9))], WHITE, 0.05)
    for s in (-1, 1):
        poly([(960 + s * 34, 531), (960 + s * 25, 526.5), (960 + s * 24, 531)], STONE_D, 0.02)


# ================================================================== the sky the game animates
def sky():
    B(-30, -30, 1950, 560, sl.tex_paper('sky', '#ffffff', 'washi', 0.35, scale=0.12), 0.1)


def sun():
    E(960, 540, 84, 84, paper('halo', '#fae0a4', 'water'), 0.04, 48)
    E(960, 540, 56, 56, paper('sun', '#fff1bd', 'white'), 0.05, 48)


def cloud(seed):
    k.reseed(seed + 5)
    n = 4 + seed % 2
    for j in range(n):
        u = (j - (n - 1) / 2)
        E(960 + u * 42, 540 - 16 * (1.4 - abs(u) * 0.7), rnd.uniform(38, 58), rnd.uniform(20, 30), paper('cloud', '#fffaf0', 'white'), 0.06)


def smoke_sprite():
    E(960, 540, 22, 18, paper('smoke', '#cfc5bd', 'water'), 0.06, 30)
    E(952, 534, 10, 8, paper('smoke_l', '#e2dad2', 'water'), 0.03, 20)


def flame_sprite():
    d = lambda cy, s, m, h: poly([(960, cy - 1.5 * s)] + [(960 + s * math.cos(a), cy + s * math.sin(a)) for a in [math.radians(-35 + i * 250 / 24) for i in range(25)]], m, h)
    d(522, 18, glow('fire', '#ff7a1a', 1.5), 0.05)
    d(530, 9, glow('fire_hot', '#ffd25a', 1.7), 0.04)


# ================================================================== places, build, render
NAMES = dict(trophies='Hall of Fame', leagues='Arena', temple='Hospice of St. Lumen', enchanter='Enchantress', skills='Academy',
             monument='Monument of the First Step', ludus='Magpie\'s Ludus', weaponsmith='Weaponsmith', forge='Forge', armourer='Armourer',
             trainer='Trainer', tavern='Tavern')
# id: (x, doorstep y, size), back to front
PLACES = [('temple', 236, 566, 0.98), ('trophies', 512, 562, 0.86), ('leagues', 1500, 544, 0.94),
          ('ludus', 148, 742, 0.92), ('enchanter', 436, 744, 0.94), ('monument', 1226, 756, 0.9), ('skills', 1734, 738, 0.92),
          ('forge', 140, 1002, 0.96), ('weaponsmith', 394, 1000, 0.94), ('armourer', 636, 1000, 0.98),
          ('trainer', 1322, 998, 0.88), ('tavern', 1716, 1000, 1.0)]
FN = globals()
CLOUDS = 4


def walker(i):
    def body():
        with at(FX, FY):
            FOLK[i][0]()

    def one_leg():
        with at(FX, FY):
            leg(FOLK[i][1], FOLK[i][2])
    return [(f'folk_{i}', body), (f'folk_{i}_leg', one_leg)]


def cloth(kind, mat):
    return lambda: flag_cloth(960, 540, kind, mat)


def place(p):
    def build():
        with at(*p[1:]):
            FN[p[0]]()
    return build


JOBS = [('far', far), ('bg', background), ('ship', ship), ('front', front)] + [(p[0], place(p)) for p in PLACES]
WORLD = [name for name, _ in JOBS]
JOBS += [('sky', sky), ('sun', sun), ('flame', flame_sprite), ('smoke', smoke_sprite), ('gull', gull_sprite)]
JOBS += [(f'cloud{i}', (lambda i=i: cloud(i))) for i in range(CLOUDS)]
JOBS += [(f'flag_{kind}_{c}', cloth(kind, m)) for kind in ('swallow', 'pennant') for c, m in (('red', RED), ('navy', NAVY))]
JOBS += [job for i in FOLK for job in walker(i)]
colls = {}
for name, build in JOBS:
    colls[name] = k.start(name)
    k.reseed(100 + sum(map(ord, name)))
    build()


def pixel_box(c, pad=4):
    x0, y0, x1, y1 = sl.bbox_xy(c.all_objects)
    left, right = max(0, math.floor(W / 2 + x0 * K) - pad), min(W, math.ceil(W / 2 + x1 * K) + pad)
    top, bottom = max(0, math.floor(H / 2 - y1 * K) - pad), min(H, math.ceil(H / 2 - y0 * K) + pad)
    return left, top, right - left, bottom - top


bpy.context.view_layer.update()
boxes = {c: pixel_box(colls[c]) for c in colls if c not in ('far', 'bg')}
lit = {o.name: o.data.materials[0] for c in WORLD for o in colls[c].all_objects if o.data.materials and o.data.materials[0] in (LAMP, MAGIC)}


def sprite(c):
    x, y, w, h = boxes[c]
    return dict(image=f'town_{c}.png', x=x, y=y, w=w, h=h)


def moving(c, ax, ay):
    """a sprite the game places by a point of its own: (ax, ay) in the render"""
    x, y, w, h = boxes[c]
    return dict(image=f'town_{c}.png', w=w, h=h, ax=round((ax - x) / w, 4), ay=round((ay - y) / h, 4))


manifest = {
    'size': [W, H], 'background': 'town_bg.png', 'far': 'town_far.png',
    'smoke': dict(image='town_smoke.png', w=boxes['smoke'][2], h=boxes['smoke'][3]), 'chimneys': CHIMNEYS,
    'sky': sprite('sky'), 'sun': dict(image='town_sun.png', w=boxes['sun'][2], h=boxes['sun'][3]),
    'clouds': [dict(image=f'town_cloud{i}.png', w=boxes[f'cloud{i}'][2], h=boxes[f'cloud{i}'][3]) for i in range(CLOUDS)],
    'lights': 'town_lights.png',
    'flame': moving('flame', 960, 540), 'flames': FLAMES,
    'fountain': dict(x=1400, y=742),
    # the quay and the square, in front of the ship
    'front': sprite('front'),
    # rocks about the middle of its hull at the waterline
    'ship': dict(**sprite('ship'), px=SHIP[0], py=SHIP[1]),
    # hoist points; `layer` = the building (or the ship) the pole belongs to
    'flags': FLAGS,
    'flagSprites': {f'town_{c}.png': moving(c, 960, 540) for c in boxes if c.startswith('flag_')},
    'gull': moving('gull', 960, 540),
    # walkers stand at their feet; a leg hangs from the hip, `hip` px above the feet
    'folk': [dict(id=i, size=f[3], hip=62, body=moving(f'folk_{i}', FX, FY), leg=moving(f'folk_{i}_leg', FX, FY - 62)) for i, f in FOLK.items()],
    'buildings': [dict(id=p[0], name=NAMES[p[0]], **sprite(p[0])) for p in PLACES],
}
with open(os.path.join(OUT, 'town.json'), 'w', encoding='utf-8', newline='\n') as f:
    json.dump(manifest, f, indent=2)
    f.write('\n')

cam = sc.camera
cam.data.type, cam.data.ortho_scale, cam.data.sensor_fit = 'ORTHO', W / K, 'HORIZONTAL'
cam.location, cam.rotation_euler = (0, 0, 60), (0, 0, 0)
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.film_transparent = True
sc.render.image_settings.color_mode = 'RGBA'


def lamps(on):
    for name, mat in lit.items():
        bpy.data.objects[name].data.materials[0] = mat if on else LIGHT_OFF[mat.name]


lamps(False)
for c in list(colls) + ['lights']:
    if ONLY and c not in ONLY:
        continue
    if c == 'lights':
        lamps(True)
        for q, col in colls.items():
            col.hide_render = q not in WORLD
        cam.location.z, cam.data.clip_end = 400, 1000
        for i, q in enumerate(WORLD):
            for o in colls[q].all_objects:
                o.is_holdout = o.name not in lit
                o.location.z += 12 * i
    else:
        for q, col in colls.items():
            col.hide_render = q != c
    sc.render.use_border = sc.render.use_crop_to_border = c in boxes
    if c in boxes:
        x, y, w, h = boxes[c]
        sc.render.border_min_x, sc.render.border_max_x = x / W, (x + w) / W
        sc.render.border_min_y, sc.render.border_max_y = 1 - (y + h) / H, 1 - y / H
    sc.render.filepath = os.path.join(OUT, f'town_{c}.png')
    bpy.ops.render.render(write_still=True)
    print('TOWN', c, boxes.get(c), flush=True)
