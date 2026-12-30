"""The wood-and-iron interface kit (#418): frames, buttons, cards and the icon sheet, in the paper of the port town.

  python -I tools/blender.py blender/wood_ui.py -- [samples] [only,...]

Output: assets/ui/wood/*.png. The frames are nine-slices for CSS border-image (src/ui/wood.css); icons.png is a grid of
COLS columns in the order of ICONS, which src/ui/icons.ts repeats.
"""
import bpy, math, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import port_kit as k  # noqa: E402
from port_kit import *  # noqa: E402,F401,F403

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
sc = k.sc
sc.cycles.samples = int(argv[0]) if argv else 96
ONLY = [p for p in (argv[1].split(',') if len(argv) > 1 else []) if p]
OUT = os.path.join(k.sl.GAME, 'assets', 'ui', 'wood')
os.makedirs(OUT, exist_ok=True)
PARCH, PARCH_L, PARCH_D = paper('parch', '#ecd7a8'), paper('parch_l', '#f7ead0'), paper('parch_d', '#cdb080')
GREY, RED_B, GREEN = paper('greyp', '#a99c86'), paper('red_b', '#c03a2c'), paper('greenp', '#4f7a3c')
COLS, CELL_PX, SCALE = 8, 120, 1.5


def corners(w, h, f):
    for sx in (-1, 1):
        for sy in (-1, 1): f(sx*w/2, sy*h/2, -sx, -sy)
def nail(x, y, r=4, m=None): E(x, y, r, r, m or IRON, 0.05, 14)
def rough(w, h, amp, seed):
    rnd.seed(seed); pts = []
    for (x0, y0), (x1, y1) in zip([(-w/2,-h/2),(w/2,-h/2),(w/2,h/2),(-w/2,h/2)], [(w/2,-h/2),(w/2,h/2),(-w/2,h/2),(-w/2,-h/2)]):
        n = max(2, int(math.hypot(x1-x0, y1-y0)/26))
        for i in range(n): pts.append((x0+(x1-x0)*i/n+rnd.uniform(-amp, amp), y0+(y1-y0)*i/n+rnd.uniform(-amp, amp)))
    return pts

def a_panel():
    B(-330, -210, 330, 210, PARCH, 0.05)
    for y in (-1, 1): B(-350, y*212-20, 350, y*212+20, BEAM, 0.16, 3)
    for x in (-1, 1): B(x*332-19, -232, x*332+19, 232, BEAM_L, 0.16, 3)
    def c(x, y, dx, dy):
        poly([(x-dx*8, y-dy*8), (x+dx*62, y-dy*8), (x+dx*50, y+dy*17), (x+dx*32, y+dy*32), (x+dx*17, y+dy*50), (x-dx*8, y+dy*62)], IRON, 0.05)
        for p, q in ((8, 8), (44, 5), (5, 44)): nail(x+dx*p, y+dy*q, 4.5, STEEL)
    corners(680, 440, c)
def a_btn(m, trim):
    def f():
        poly(rough(248, 58, 1.0, 3), m, 0.14)
        for s in (-1, 1):
            poly([(s*127, -32), (s*98, -32), (s*106, -14), (s*98, 0), (s*106, 14), (s*98, 32), (s*127, 32)], trim, 0.05)
            nail(s*115, -17, 4, BRONZE); nail(s*115, 17, 4, BRONZE)
    return f
def a_card(face, wood):
    def f():
        B(-84, -110, 84, 110, wood, 0.12, 8)
        B(-74, -100, 74, 100, face, 0.04, 3)
        corners(168, 220, lambda x, y, dx, dy: nail(x+dx*9, y+dy*9, 3.6, BRONZE))
    return f
def a_round():
    E(0, 0, 47, 47, BEAM_D, 0.14, 40); E(0, 0, 39, 39, PARCH_L, 0.04, 40)


# ---------------------------------------------------------------- icons, about 100 px, over nothing
def i_sword(): sword(34, -40, 104, 41, STEEL, 13)
def haft(): L(-34, 40, 26, -32, 9, BEAM_L, 0.08); L(-34, 40, -18, 21, 11, RED_D, 0.03)
def i_axe():
    L(-34, 44, 24, -42, 9, BEAM_L, 0.08); L(-34, 44, -19, 22, 11, RED_D, 0.03)
    q = lambda pts: [(8 + x * .83 - y * .56, -18 + x * .56 + y * .83) for x, y in pts]
    poly(q([(-6, -11), (10, -12), (30, -30), (40, -14), (42, 2), (38, 18), (28, 32), (10, 11), (-6, 10)]), STEEL, 0.08)
    poly(q([(-8, -9), (7, -9), (7, 8), (-8, 8)]), IRON, 0.03); nail(8, -18, 3.5, BRONZE)
def i_spear():
    L(-38, 42, 24, -28, 7, BEAM_L, 0.08); poly([(42, -48), (36, -16), (24, -20), (12, -28)] , STEEL, 0.07); L(15, -10, 26, -22, 11, RED, 0.04)
def i_hammer():
    haft(); poly([(-2, -34), (16, -50), (48, -18), (32, 0)], STEEL, 0.1); L(13, -24, 28, -38, 7, BRONZE, 0.03)
def i_trident():
    L(-38, 42, 14, -16, 7, BEAM_L, 0.08); L(-6, -28, 26, 4, 7, STEEL, 0.06)
    for x, y in ((-6, -28), (10, -12), (26, 4)):
        poly([(x-3, y+3), (x+3, y-3+6), (x+22, y-16), (x+26, y-28), (x+13, y-25)], STEEL, 0.05)
def i_helmet(): helm(0, 10, 1.25, RED)
def i_shoulders():
    for i, (y, w) in enumerate(((26, 30), (8, 37), (-12, 42))):
        poly([(-w, y+16), (-w*.92, y-6), (-w*.4, y-20), (w*.4, y-20), (w*.92, y-6), (w, y+16), (0, y+8)], STEEL if i != 1 else IRON, 0.06)
    nail(-24, -10, 4, BRONZE); nail(24, -10, 4, BRONZE)
def i_armor():
    poly([(-36, -36), (-17, -42), (0, -28), (17, -42), (36, -36), (31, -10), (33, 22), (22, 42), (-22, 42), (-33, 22), (-31, -10)], STEEL, 0.1)
    B(-2, -26, 2, 24, IRON, 0.02); poly([(-32, 20), (32, 20), (30, 29), (-30, 29)], LEATHER, 0.04); B(-7, 18, 7, 31, GOLD, 0.03, 2)
    for s in (-1, 1): L(s*28, -10, s*5, 0, 3, IRON, 0.015)
    B(-26, 8, 26, 10.5, IRON, 0.015)
    for s in (-1, 1): nail(s*27, -30, 4, BRONZE)
def i_shield(): shield(0, -5, 74, RED, PARCH_L, IRON)
def i_greaves():
    for x in (-19, 19):
        with at(x, 0):
            poly([(-15, -36), (0, -44), (15, -36), (12, 38), (-12, 38)], STEEL, 0.09); E(0, -26, 11, 11, BRONZE, 0.04, 20); B(-2, -10, 2, 34, IRON, 0.02)
            for y in (6, 24): B(-14, y, 14, y+5, LEATHER, 0.02)
def i_boots():
    for x, y in ((-15, -5), (11, 5)):
        with at(x, y):
            poly([(-15, -38), (11, -38), (11, 8), (34, 18), (36, 34), (-17, 34)], LEATHER, 0.09); B(-18, 30, 37, 37, BEAM_D, 0.05, 2); B(-18, -40, 14, -29, BEAM_L, 0.04, 2); B(-15, -8, 11, -2, GOLD, 0.02)
def i_offhand():
    with at(0, 0, .82):
        sword(34, -44, 92, 41, STEEL, 15)
def i_home():
    B(-28, -4, 28, 38, PLASTER['cream'], 0.08); B(-28, 14, 28, 18, BEAM, .03); A(0, 6, 38, 18, BEAM_D, 0.04)
    poly([(0, -44), (44, 2), (36, 8), (0, -26), (-36, 8), (-44, 2)], RED_ROOF[0], 0.08); poly([(0, -27), (28, -1), (-28, -1)], PLASTER['cream'], 0.02)
def i_book():
    poly([(-38, -32), (0, -26), (38, -32), (38, 34), (0, 40), (-38, 34)], RED, 0.06)
    for s in (-1, 1):
        poly([(0, -22), (s*32, -29), (s*32, 27), (0, 34)], PARCH_L, 0.05)
        for y in (-12, 0, 12): L(s*6, y+1, s*26, y-3, 3, GREY, 0.01)
    poly([(10, -24), (18, -26), (18, 8), (14, 3), (10, 9)], GOLD, 0.02)
def i_map():
    poly([(-40, -28), (-14, -34), (14, -26), (40, -32), (40, 28), (14, 34), (-14, 26), (-40, 32)], PARCH_L, 0.08)
    poly([(-14, -34), (14, -26), (14, 34), (-14, 26)], PARCH, 0.02)
    with flat():
        for x, y in ((-30, 16), (-20, 8), (-8, 6), (2, -2)): E(x, y, 3.6, 3, RED, 0.02, 10)
    L(12, -16, 28, 2, 6, RED, .03); L(28, -16, 12, 2, 6, RED, .03)
def i_bag():
    poly([(-30, -12), (30, -12), (38, 22), (28, 40), (-28, 40), (-38, 22)], LEATHER, 0.1); frame_h = [(-18, -12), (-18, -34), (18, -34), (18, -12)]
    for p, q in zip(frame_h, frame_h[1:]): L(*p, *q, 7, BEAM_D, 0.05)
    poly([(-32, -14), (32, -14), (28, 8), (0, 18), (-28, 8)], BEAM_L, 0.05); B(-7, 8, 7, 24, GOLD, 0.04, 2)
def i_menu():
    pts = []
    for i in range(8):
        for d, r in ((-.17, 31), (-.11, 43), (.11, 43), (.17, 31)): a = i/8*math.tau+d; pts.append((math.cos(a)*r, math.sin(a)*r))
    poly(pts, IRON, 0.1, [list(reversed(ell(0, 0, 13, 13, 20)))]); 
def i_coin():
    for x, y in ((-10, 18), (10, 4), (-6, -12)): E(x, y, 29, 25, BRONZE, 0.05, 30); E(x, y-2, 25, 21, GOLD, 0.03, 30)
    boot(-6, -14, 20, BRONZE)
def i_buy():
    poly([(-15, -22), (15, -22), (36, 14), (28, 38), (-28, 38), (-36, 14)], LEATHER, 0.1); poly([(-20, -40), (0, -34), (20, -40), (13, -20), (-13, -20)], LEATHER, 0.05); B(-17, -24, 17, -17, ROPE, 0.04, 3); E(0, 12, 14, 14, GOLD, 0.04, 24)
def i_today():
    E(0, 0, 24, 24, GOLD, 0.08, 30)
    for i in range(8): a = i/8*math.tau; L(math.cos(a)*30, math.sin(a)*30, math.cos(a)*44, math.sin(a)*44, 8, YELLOW, 0.06)
def i_sell():
    B(-3, -38, 3, 34, BRONZE, 0.07); B(-20, 32, 20, 40, BRONZE, 0.07, 3); L(-34, -26, 34, -26, 6, BRONZE, 0.05); E(0, -38, 6, 6, GOLD, 0.05, 16)
    for s in (-1, 1):
        L(s*34, -26, s*20, 6, 2, IRON, .02); L(s*34, -26, s*46, 6, 2, IRON, .02); poly([(s*17, 6), (s*49, 6), (s*42, 18), (s*24, 18)], GOLD, 0.06)
def i_exit(): A(0, -42, 40, 60, STONE[1], 0.08); A(0, -33, 40, 44, BEAM_L, 0.05); [B(x-1, -24, x+1, 40, BEAM_D, .015) for x in (-8, 8)]; E(14, 8, 4, 4, GOLD, 0.03, 12)
def i_lock():
    for p, q in zip([(-15, 0), (-15, -20), (-8, -30), (8, -30), (15, -20)], [(-15, -20), (-8, -30), (8, -30), (15, -20), (15, 0)]): L(*p, *q, 8, STEEL, .07)
    B(-27, -6, 27, 36, IRON, 0.1, 5); E(0, 11, 6, 6, INK, 0.02, 14); B(-2.5, 12, 2.5, 25, INK, 0.015)
def i_energy(): poly([(10, -44), (-26, 6), (-4, 6), (-12, 44), (28, -10), (6, -10)], YELLOW, 0.1)
def i_weight(): poly([(-40, -20), (36, -20), (36, -4), (14, 4), (12, 18), (26, 32), (-26, 32), (-12, 18), (-14, 4)], IRON, 0.1)

def i_heart():
    poly([(0, 40), (-38, 2), (-40, -18), (-28, -34), (-12, -34), (0, -20), (12, -34), (28, -34), (40, -18), (38, 2)], RED_B, 0.1); E(-20, -16, 7, 5, FLOWERS[1], 0.02, 14)
def i_target():
    for r, m in ((42, RED), (31, PARCH_L), (20, RED), (9, GOLD)): E(0, 0, r, r, m, 0.05, 36)
    L(2, -2, 40, -40, 5, BEAM_L, 0.05); poly([(30, -40), (42, -52), (44, -42), (54, -42), (42, -30)], NAVY, 0.04)
def i_crown():
    poly([(-38, 30), (-44, -22), (-22, 0), (0, -36), (22, 0), (44, -22), (38, 30)], GOLD, 0.1); B(-38, 20, 38, 32, BRONZE, 0.04, 2)
    for x, y in ((-44, -24), (0, -38), (44, -24)): E(x, y, 6, 6, RED, 0.05, 14)
def i_magic():
    B(-10, -42, 10, -12, GLASS, 0.06); poly([(-10, -16), (10, -16), (36, 26), (30, 40), (-30, 40), (-36, 26)], GLASS, 0.07); poly([(-20, 6), (20, 6), (32, 26), (27, 36), (-27, 36), (-32, 26)], PURPLE, 0.03)
    B(-13, -48, 13, -38, BEAM_L, 0.06, 2); star(-4, 22, 11, YELLOW, 4, .4); star(14, 12, 6, YELLOW, 4, .4)
def i_mug():
    poly([(-30, -20), (18, -20), (14, 40), (-26, 40)], PLANK[1], 0.1); [B(-28, y, 17, y + 7, IRON, 0.03) for y in (-8, 24)]
    for p, q in (((16, -8), (36, -6)), ((36, -8), (36, 22)), ((36, 20), (14, 24))): L(*p, *q, 8, BEAM_L, 0.06)
    for x, r in ((-24, 11), (-8, 14), (10, 12)): E(x, -24, r, r * .85, PARCH_L, 0.04, 18)
def i_scroll():
    B(-28, -30, 28, 32, PARCH_L, 0.06); [B(-36, y, 36, y + 13, PARCH, 0.09, 6) for y in (-42, 28)]
    for y, w in ((-18, 18), (-8, 20), (2, 14)): B(-20, y, -20 + 2 * w, y + 3.5, GREY, 0.01)
    E(12, 18, 9, 9, RED, 0.05, 18)
def i_scrap():
    poly([(-40, 26), (-26, -6), (4, 2), (0, 34)], IRON, 0.08); poly([(-4, 34), (8, -20), (40, -6), (34, 34)], STEEL, 0.08); poly([(-22, -2), (-10, -36), (14, -28), (10, 0)], BRONZE, 0.07)
    for x, y in ((-24, 14), (24, 8), (-4, -20)): nail(x, y, 4, DARK)
def i_pitch():
    B(-28, -18, 28, 38, BEAM, 0.1, 6); [B(-30, y, 30, y + 7, IRON, 0.03) for y in (-10, 22)]; E(0, -20, 28, 10, INK, 0.05, 26); poly([(-16, -16), (-4, -16), (-6, 10), (-10, 14), (-14, 8)], INK, 0.03)
def i_oil():
    poly([(-10, -30), (10, -30), (12, -14), (30, 6), (30, 40), (-30, 40), (-30, 6), (-12, -14)], GREEN, 0.1); B(-8, -44, 8, -28, STRAW, 0.05, 2); B(-20, 8, 20, 30, PARCH_L, 0.03); poly([(0, 10), (7, 21), (0, 28), (-7, 21)], YELLOW, 0.03)
def i_thread():
    B(-26, -42, 26, -30, BEAM_L, 0.08, 3); B(-26, 30, 26, 42, BEAM_L, 0.08, 3); B(-19, -30, 19, 30, RED, 0.1, 3)
    for y in range(-24, 28, 9): L(-19, y + 3, 19, y - 2, 2.4, RED_D, 0.015)
    L(34, -30, 24, 34, 4, STEEL, 0.05)
def i_bandage():
    poly([(4, 10), (42, 18), (42, 38), (0, 36)], CREAM, 0.05); E(-8, 4, 34, 34, CREAM, 0.1, 32); E(-8, 4, 23, 23, PARCH_D, 0.02, 28); E(-8, 4, 19, 19, CREAM, 0.03, 26); B(-12, -8, -4, 16, RED, 0.02); B(-20, 0, 4, 8, RED, 0.02)
def i_left(): poly([(-30, 0), (14, -36), (14, -14), (32, -14), (32, 14), (14, 14), (14, 36)], PARCH_L, 0.09)
def i_right(): poly([(30, 0), (-14, -36), (-14, -14), (-32, -14), (-32, 14), (-14, 14), (-14, 36)], PARCH_L, 0.09)
def i_star(): star(0, 2, 46, GOLD, 5, .44)
def i_trophy():
    for s_ in (-1, 1): L(s_ * 24, -30, s_ * 40, -24, 7, BRONZE, 0.05); L(s_ * 40, -26, s_ * 32, 0, 7, BRONZE, 0.05); L(s_ * 33, -1, s_ * 14, 8, 7, BRONZE, 0.05)
    poly([(-28, -40), (28, -40), (24, -4), (10, 14), (-10, 14), (-24, -4)], GOLD, 0.1); B(-5, 12, 5, 28, BRONZE, 0.06); B(-22, 26, 22, 40, BEAM_L, 0.1, 3); star(0, -18, 11, RED, 5, .45)


def a_plank():
    """a dark board let into the panel: headers, notes, totals"""
    B(-128, -32, 128, 32, BEAM_D, 0.05, 4)
    B(-124, -28, 124, 28, BEAM, 0.03, 3)


ICONS = 'sword axe spear hammer trident offhand helmet shoulders armor shield greaves boots home book map bag menu coin buy today sell exit lock energy weight heart target crown magic mug scroll scrap pitch oil thread bandage left right star trophy'.split()
FN = globals()


def icons():
    for n, name in enumerate(ICONS):
        with at((n % COLS - (COLS - 1) / 2) * CELL_PX, (n // COLS - (ROWS - 1) / 2) * CELL_PX, 0.98):
            FN['i_' + name]()


ROWS = math.ceil(len(ICONS) / COLS)
# name: (what draws it, half width, half height)
JOBS = {'panel': (a_panel, 356, 236), 'button': (a_btn(PLANK[1], IRON), 134, 38), 'button_red': (a_btn(RED_B, IRON), 134, 38),
        'card': (a_card(PARCH_L, BEAM_L), 90, 116), 'card_locked': (a_card(PARCH_D, BEAM_D), 90, 116), 'round': (a_round, 54, 54),
        'plank': (a_plank, 134, 38), 'icons': (icons, COLS * CELL_PX / 2, ROWS * CELL_PX / 2)}
colls = {}
for name, (draw, _, _) in JOBS.items():
    colls[name] = k.start(name)
    k.reseed(7)
    with at(k.W / 2, k.H / 2):
        draw()

bpy.context.view_layer.update()
cam, r = sc.camera, sc.render
cam.data.type, cam.data.ortho_scale, cam.data.sensor_fit = 'ORTHO', k.W / k.K, 'HORIZONTAL'
cam.location, cam.rotation_euler = (0, 0, 60), (0, 0, 0)
r.resolution_x, r.resolution_y = int(k.W * SCALE), int(k.H * SCALE)
r.film_transparent, r.image_settings.color_mode = True, 'RGBA'
r.use_border = r.use_crop_to_border = True
for name, (_, hw, hh) in JOBS.items():
    if ONLY and name not in ONLY:
        continue
    for q, c in colls.items():
        c.hide_render = q != name
    r.border_min_x, r.border_max_x = 0.5 - hw / k.W, 0.5 + hw / k.W
    r.border_min_y, r.border_max_y = 0.5 - hh / k.H, 0.5 + hh / k.H
    r.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    print('WOOD', name, flush=True)
