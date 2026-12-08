"""Génère la maquette complète et l'enregistre dans blend/maquette_vNN.blend (nouvelle version
à chaque exécution, aucun fichier existant n'est écrasé).
Usage : python build_maquette.py   (module bpy 5.3.1)  ou  blender -b -P build_maquette.py"""
import os
import sys
import time

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from params import *  # noqa: F401,F403,E402
import geom as g  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILES = {"A": (0, SEAM_X, 0, SEAM_Y), "B": (SEAM_X, L, 0, SEAM_Y),
         "C": (0, SEAM_X, SEAM_Y, W), "D": (SEAM_X, L, SEAM_Y, W)}


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.unit_settings.system = "METRIC"
    s.unit_settings.scale_length = 0.001      # 1 unité Blender = 1 mm
    s.unit_settings.length_unit = "MILLIMETERS"


def collections():
    names = ["01_Base", "02_Modules", "03_Places", "04_Marquages", "05_Barrieres",
             "06_Supports_capteurs", "07_Supports_electronique", "08_Cables",
             "09_Local_technique", "10_Vehicules_reference", "11_Deco", "12_Pieces_test"]
    out = {}
    for n in names:
        c = bpy.data.collections.new(n)
        bpy.context.scene.collection.children.link(c)
        out[n] = c
    return out


def material(name, rgb):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.diffuse_color = (*rgb, 1)
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*rgb, 1)
        bsdf.inputs["Roughness"].default_value = 0.8 if name == "asphalte" else 0.5
    return m


def set_mat(ob, role):
    ob.data.materials.clear()
    ob.data.materials.append(material(role, COLORS[role]))


# ---------------------------------------------------------------- marquages
def road_boxes(z0, z1):
    li, lo = LANE_IN, LANE_OUT
    return [g.box("r", 0, li[0], z0, LANE_END, li[1], z1), g.box("r", 0, lo[0], z0, LANE_END, lo[1], z1),
            g.box("r", JUNCTION[0], JUNCTION[2], z0, JUNCTION[1], JUNCTION[3], z1),
            g.box("r", AISLE[0], AISLE[2], z0, AISLE[1], AISLE[3], z1),
            g.box("r", PLACES[0][1], PLACES_Y[0], z0, PLACES[-1][2], PLACES_Y[1], z1)]


def white_shapes(z0, z1):
    s = []
    for y in (LANE_IN[0], LANE_IN[1], LANE_OUT[0], LANE_OUT[1]):        # rives des voies
        s.append(g.box("w", 0, y - EDGE_LINE / 2, z0, LANE_END, y + EDGE_LINE / 2, z1))
    xs = sorted({p[1] for p in PLACES} | {p[2] for p in PLACES})
    for x in xs:                                                        # séparations des places
        s.append(g.box("w", x - LINE / 2, PLACES_Y[0], z0, x + LINE / 2, PLACES_Y[1], z1))
    s.append(g.box("w", xs[0] - LINE / 2, PLACES_Y[1] - LINE / 2, z0, xs[-1] + LINE / 2, PLACES_Y[1] + LINE / 2, z1))
    for lane in (LANE_IN, LANE_OUT):                                    # passage piéton
        y = lane[0] + 4
        while y + 5 <= lane[1] - 3:
            s.append(g.box("w", 25, y, z0, 45, y + 5, z1))
            y += 10
    for cx, cy, d in ((62, 120, 1), (62, 205, -1), (330, 135, 1), (430, 135, 1), (330, 205, -1), (430, 205, -1)):
        s.append(g.prism("w", g.arrow_pts(cx, cy, d), z0, z1))
    # pictogramme PMR simplifié (fauteuil)
    cx = (PLACES[0][1] + PLACES[0][2]) / 2
    wheel = g.cyl("w", cx - 3, 258, z0, z1, 22)
    g.boolean(wheel, [g.cyl("i", cx - 3, 258, z0 - 1, z1 + 1, 17)], "DIFFERENCE")
    s += [wheel, g.cyl("w", cx - 1, 288, z0, z1, 7),
          g.box("w", cx - 5, 263, z0, cx - 1, 282, z1), g.box("w", cx - 5, 263, z0, cx + 12, 267, z1),
          g.box("w", cx + 9, 252, z0, cx + 13, 267, z1)]
    return s


def blue_shape(z0, z1, white_cut):
    _, x0, x1 = PLACES[0]
    b = g.box("bleu", x0 + 2, PLACES_Y[0] + 2, z0, x1 - 2, PLACES_Y[1] - 2, z1)
    return g.boolean(b, white_cut, "DIFFERENCE")


def union_all(name, objs):
    base = objs[0]
    base.name = name
    return g.boolean(base, objs[1:], "UNION")


def build_inlays(C):
    """Renvoie {couleur: objet global} pour les incrustations (z H-INLAY -> H)."""
    z0, z1 = H - INLAY, H
    white = union_all("marquage_blanc", white_shapes(z0, z1))
    blue = blue_shape(z0, z1, [g.copy(white, "c")])
    grey = g.box("marquage_gris_clair", 0, 0, z0, L, W, z1)
    g.boolean(grey, road_boxes(z0 - 1, z1 + 1) + [g.copy(white, "c"), g.copy(blue, "c")], "DIFFERENCE")
    return {"blanc": white, "bleu": blue, "gris_clair": grey}


# ---------------------------------------------------------------- modules
def segments(lo, hi, cuts):
    pts = [lo] + sorted(c for c in cuts if lo < c < hi) + [hi]
    return list(zip(pts[:-1], pts[1:]))


def key_positions():
    """(x, y, axe_long_selon_x) de chaque clé papillon."""
    k = [(SEAM_X, y, True) for y in KEYS_ON_SEAM_X] + [(SEAM_X, SEAM_Y + y, True) for y in KEYS_ON_SEAM_X]
    k += [(x, SEAM_Y, False) for x in KEYS_ON_SEAM_Y]
    return k


def screw_positions():
    pos = []
    for a, b in CURBS_BACK:
        pos += [(x, W - CURB_W / 2) for x in piece_screws(a, b, SEAM_X)]
    for a, b in CURBS_RIGHT:
        pos += [(L - CURB_W / 2, y) for y in piece_screws(a, b, SEAM_Y)]
    return pos


def piece_screws(a, b, seam):
    p = []
    if a < seam < b:
        p += [seam - 12, seam + 12]
    for e in (a + 10, b - 10):
        if all(abs(e - q) >= 15 for q in p):
            p.append(e)
    return sorted(p)


def build_tile(name, inlay_cutter, C):
    x0, x1, y0, y1 = TILES[name]
    zt = H - DECK
    tile = g.box(f"Module_{name}", x0, y0, zt, x1, y1, H)
    adds = []
    # parois périphériques
    adds += [g.box("p", x0, y0, 0, x1, y0 + WALL, zt + 0.01), g.box("p", x0, y1 - WALL, 0, x1, y1, zt + 0.01),
             g.box("p", x0, y0, 0, x0 + WALL, y1, zt + 0.01), g.box("p", x1 - WALL, y0, 0, x1, y1, zt + 0.01)]
    rx, ry = RIBS_X[name], RIBS_Y[name]
    for x in rx:
        adds.append(g.box("n", x - RIB / 2, y0, 0, x + RIB / 2, y1, zt + 0.01))
    for y in ry:
        adds.append(g.box("n", x0, y - RIB / 2, 0, x1, y + RIB / 2, zt + 0.01))
    # bossages des clés
    keys = [k for k in key_positions() if x0 <= k[0] <= x1 and y0 <= k[1] <= y1]
    for kx, ky, ax in keys:
        if ax:
            bx0, bx1 = (kx - BOSS_D, kx) if kx == x1 else (kx, kx + BOSS_D)
            adds.append(g.box("k", bx0, ky - BOSS_W / 2, 0, bx1, ky + BOSS_W / 2, zt + 0.01))
        else:
            by0, by1 = (ky - BOSS_D, ky) if ky == y1 else (ky, ky + BOSS_D)
            adds.append(g.box("k", kx - BOSS_W / 2, by0, 0, kx + BOSS_W / 2, by1, zt + 0.01))
    # bossages des vis de bordure
    screws = [s for s in screw_positions() if x0 < s[0] < x1 and y0 < s[1] < y1]
    for sx, sy in screws:
        adds.append(g.cyl("v", sx, sy, 0, zt + 0.01, M3_BOSS, 24))
    g.boolean(tile, adds, "UNION")

    cuts = []
    # passages de câbles dans les nervures internes et les parois de jonction
    def arches_along_x(y, xa, xb, cross):
        for a, b in segments(xa, xb, cross):
            m = (a + b) / 2
            if b - a > ARCH_W + 6 and not any(abs(m - k[0]) < BOSS_W and abs(y - k[1]) < 12 for k in keys):
                cuts.append(g.box("a", m - ARCH_W / 2, y - 3, -1, m + ARCH_W / 2, y + 3, ARCH_H))

    def arches_along_y(x, ya, yb, cross):
        for a, b in segments(ya, yb, cross):
            m = (a + b) / 2
            if b - a > ARCH_W + 6 and not any(abs(m - k[1]) < BOSS_W and abs(x - k[0]) < 12 for k in keys):
                cuts.append(g.box("a", x - 3, m - ARCH_W / 2, -1, x + 3, m + ARCH_W / 2, ARCH_H))

    for y in ry:
        arches_along_x(y, x0, x1, rx)
    for x in rx:
        arches_along_y(x, y0, y1, ry)
    if x1 == SEAM_X:
        arches_along_y(x1 - WALL / 2, y0, y1, ry)
    if x0 == SEAM_X:
        arches_along_y(x0 + WALL / 2, y0, y1, ry)
    if y1 == SEAM_Y:
        arches_along_x(y1 - WALL / 2, x0, x1, rx)
    if y0 == SEAM_Y:
        arches_along_x(y0 + WALL / 2, x0, x1, rx)
    # poches des clés papillon (depuis le dessous)
    for kx, ky, ax in keys:
        cuts.append(g.prism("q", g.bowtie_pts(kx, ky, ax, CLR_SLIDE), -1, KEY_DEPTH))
    # trous de câbles, trappe, vis, ergots des butées
    for _, hx, hy, d in HOLES:
        if x0 <= hx <= x1 and y0 <= hy <= y1:
            cuts.append(g.cyl("t", hx, hy, -1, H + 1, d))
    tx0, tx1, ty0, ty1 = TRAPPE
    if x0 <= tx0 and tx1 <= x1 and y0 <= ty0 and ty1 <= y1:
        cuts.append(g.box("t", tx0, ty0, -1, tx1, ty1, H + 1))
    for sx, sy in screws:
        cuts.append(g.cyl("s", sx, sy, 4, H + 1, M3_PILOT, 24))
    for px, py in peg_positions():
        if x0 < px < x1 and y0 < py < y1:
            cuts.append(g.cyl("e", px, py, zt - 1, H + 1, PEG_HOLE, 20))
    g.boolean(tile, cuts, "DIFFERENCE")
    # poches des incrustations dans une passe séparée, avec contrôle du volume retiré
    v0 = volume(tile)
    clip = g.copy(inlay_cutter, "c")
    g.boolean(clip, [g.box("clip", x0, y0, -5, x1, y1, H + 5)], "INTERSECT")
    probe = g.copy(clip, "probe")
    g.boolean(probe, [g.copy(tile, "t")], "INTERSECT")
    expected = volume(probe)
    g.delete([probe])
    g.boolean(tile, [clip], "DIFFERENCE")
    removed = v0 - volume(tile)
    if abs(removed - expected) > 0.02 * expected + 1:
        raise RuntimeError(f"Module_{name} : poche d'incrustation incorrecte ({removed:.0f} mm3 au lieu de {expected:.0f})")
    set_mat(tile, "asphalte")
    tile["imprimable"] = True
    tile["orientation"] = "plateau contre le plateau texturé (retourner de 180° autour de X)"
    g.move_to(tile, C["02_Modules"])
    return tile


def volume(ob):
    import bmesh
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    v = bm.calc_volume(signed=True)
    bm.free()
    return v


def peg_positions():
    out = []
    for name, a, b in PLACES:
        half = stop_len(name) / 2 - 6
        cx = (a + b) / 2
        out += [(cx - half, STOP_Y), (cx + half, STOP_Y)]
    return out


def stop_len(name):
    return 55.0 if name == "PMR" else 35.0


# ---------------------------------------------------------------- pièces séparées
def build_keys(C):
    out = []
    for i, (kx, ky, ax) in enumerate(key_positions(), 1):
        k = g.prism(f"Cle_papillon_{i:02d}", g.bowtie_pts(kx, ky, ax, 0.0), 0, KEY_H, C["02_Modules"])
        set_mat(k, "cle")
        k["imprimable"] = True
        out.append(k)
    return out


def build_curbs(C):
    out = []
    pieces = [("fond", a, b, True) for a, b in CURBS_BACK] + [("droite", a, b, False) for a, b in CURBS_RIGHT]
    for i, (side, a, b, along_x) in enumerate(pieces, 1):
        if along_x:
            c = g.box(f"Bordure_{side}_{i:02d}", a, W - CURB_W, H, b, W, H + CURB_H)
            holes = [(x, W - CURB_W / 2) for x in piece_screws(a, b, SEAM_X)]
        else:
            c = g.box(f"Bordure_{side}_{i:02d}", L - CURB_W, a, H, L, b, H + CURB_H)
            holes = [(L - CURB_W / 2, y) for y in piece_screws(a, b, SEAM_Y)]
        cut = []
        for hx, hy in holes:
            cut.append(g.cyl("h", hx, hy, H - 1, H + CURB_H + 1, M3_CLEAR, 24))
            cut.append(g.cyl("f", hx, hy, H + CURB_H - 2.5, H + CURB_H + 1, 6.0, 24))  # fraisure tête
        g.boolean(c, cut, "DIFFERENCE")
        set_mat(c, "bordure")
        c["imprimable"] = True
        g.move_to(c, C["11_Deco"])
        out.append(c)
    return out


def build_stops(C):
    out = []
    for name, a, b in PLACES:
        cx, ln = (a + b) / 2, stop_len(name)
        s = g.box(f"Butee_roue_{name}", cx - ln / 2, STOP_Y - STOP_D / 2, H, cx + ln / 2, STOP_Y + STOP_D / 2, H + STOP_H)
        half = ln / 2 - 6
        pegs = [g.cyl("e", cx + d, STOP_Y, H - PEG_L, H + 0.01, PEG_D, 20) for d in (-half, half)]
        g.boolean(s, pegs, "UNION")
        set_mat(s, "bordure")
        s["imprimable"] = True
        g.move_to(s, C["03_Places"])
        out.append(s)
    return out


def provisional(C):
    """Volumes d'encombrement : cotes NON mesurées, jamais exportés comme pièces définitives."""
    P = []

    def add(name, coll, *a):
        o = g.box(name + "_PROVISOIRE", *a, coll=C[coll])
        set_mat(o, "provisoire")
        o["imprimable"] = False
        P.append(o)
        return o

    add("Boitier_servo_entree", "05_Barrieres", 97, 62, H, 123, 88, PIVOT_Z + 8)
    add("Boitier_servo_sortie", "05_Barrieres", 97, 237, H, 123, 263, PIVOT_Z + 8)
    s = ARM_SEC / 2
    a1 = add("Bras_barriere_entree", "05_Barrieres", BARRIER_X - s, 88.5, PIVOT_Z - s, BARRIER_X + s, 88.5 + ARM_LEN, PIVOT_Z + s)
    a2 = add("Bras_barriere_sortie", "05_Barrieres", BARRIER_X - s, 236.5 - ARM_LEN, PIVOT_Z - s, BARRIER_X + s, 236.5, PIVOT_Z + s)
    a1["pivot"] = (BARRIER_X, 88.5, PIVOT_Z)
    a2["pivot"] = (BARRIER_X, 236.5, PIVOT_Z)
    a1["sens"], a2["sens"] = 1, -1
    add("Support_LDR_entree", "06_Supports_capteurs", 124, 70, H, 136, 82, H + 24)
    add("Support_laser_entree", "06_Supports_capteurs", 124, 153, H, 136, 161, H + 24)
    add("Support_LDR_sortie", "06_Supports_capteurs", 128, 163, H, 140, 171, H + 24)
    add("Support_laser_sortie", "06_Supports_capteurs", 128, 243, H, 140, 255, H + 24)
    add("Support_ultrason_PMR", "06_Supports_capteurs", 192, 334, H, 232, 342, H + 22)
    add("Borne_entree", "07_Supports_electronique", BORNE[0], BORNE[2], H, BORNE[1], BORNE[3], H + BORNE_H)
    add("Local_technique", "09_Local_technique", LOCAL[0], LOCAL[2], H, LOCAL[1], LOCAL[3], H + LOCAL_H)
    return P


def vehicles(C):
    out = []
    cw, cl, ch = CAR
    spots = [((a + b) / 2, CAR_FRONT_Y - cl / 2, n) for n, a, b in PLACES]
    spots += [(55, sum(LANE_IN) / 2, "voie_entree"), (60, sum(LANE_OUT) / 2, "voie_sortie")]
    for cx, cy, n in spots:
        if n.startswith("voie"):
            o = g.box(f"Vehicule_ref_{n}", cx - cl / 2, cy - cw / 2, H + CAR_GROUND, cx + cl / 2, cy + cw / 2, H + ch, C["10_Vehicules_reference"])
        else:
            o = g.box(f"Vehicule_ref_{n}", cx - cw / 2, cy - cl / 2, H + CAR_GROUND, cx + cw / 2, cy + cl / 2, H + ch, C["10_Vehicules_reference"])
        set_mat(o, "vehicule")
        o["imprimable"] = False
        out.append(o)
    return out


def tile_inlays(inlays, C):
    out = []
    for tn, (x0, x1, y0, y1) in TILES.items():
        for color, ob in inlays.items():
            part = g.copy(ob, f"Module_{tn}_marquage_{color}", C["04_Marquages"])
            g.boolean(part, [g.box("clip", x0, y0, -5, x1, y1, H + 5)], "INTERSECT")
            holes = []
            for _, hx, hy, d in HOLES:
                holes.append(g.cyl("t", hx, hy, -1, H + 1, d))
            for sx, sy in screw_positions():
                holes.append(g.cyl("s", sx, sy, 4, H + 1, M3_PILOT, 24))
            for px, py in peg_positions():
                holes.append(g.cyl("e", px, py, H - 5, H + 1, PEG_HOLE, 20))
            g.boolean(part, holes, "DIFFERENCE")
            if len(part.data.polygons) == 0:
                g.delete([part])
                continue
            set_mat(part, color)
            part["imprimable"] = True
            part["module"] = tn
            out.append(part)
    return out


# ---------------------------------------------------------------- pièces de test
def test_pieces(C):
    T = C["12_Pieces_test"]
    ox, oy = 0, -120            # posées devant la maquette dans la scène
    out = []
    # 1. peigne de tolérances : plaque à 5 trous carrés de 6 mm + jeu, et un tenon de 6 mm
    plate = g.box("Test_peigne_plaque", ox, oy, 0, ox + 70, oy + 20, 4, T)
    cuts = []
    for i, c in enumerate((0.10, 0.15, 0.20, 0.25, 0.30)):
        cx = ox + 8 + i * 13.5
        cuts.append(g.box("h", cx - 3 - c, oy + 7 - 3 - c, -1, cx + 3 + c, oy + 7 + 3 + c, 5))
        # repère gravé : 1 à 5 encoches selon le jeu
        for j in range(i + 1):
            cuts.append(g.box("m", cx - 4 + j * 2, oy + 15, 3.4, cx - 3.2 + j * 2, oy + 18.5, 5))
    g.boolean(plate, cuts, "DIFFERENCE")
    tenon = g.box("Test_peigne_tenon", ox + 80, oy, 0, ox + 86, oy + 6, 12, T)
    g.boolean(tenon, [g.box("b", ox + 78, oy - 2, 0, ox + 92, oy + 12, 2) ], "DIFFERENCE")
    g.boolean(tenon, [g.box("base", ox + 76, oy - 4, 0, ox + 90, oy + 10, 2)], "UNION")
    out += [plate, tenon]
    # 2. mini-jonction : deux demi-blocs (paroi + bossage + plateau) et une clé
    for side, sx in (("gauche", -1), ("droite", 1)):
        x0 = ox + 110 + (0 if sx < 0 else 30)
        b = g.box(f"Test_jonction_{side}", x0, oy, H - DECK, x0 + 30, oy + 40, H, T)
        jx = ox + 140
        g.boolean(b, [g.box("w", x0, oy, 0, x0 + 30, oy + WALL, H - DECK + .01),
                      g.box("w", x0, oy + 40 - WALL, 0, x0 + 30, oy + 40, H - DECK + .01),
                      g.box("k", jx - BOSS_D if sx < 0 else jx, oy + 10, 0, jx if sx < 0 else jx + BOSS_D, oy + 30, H - DECK + .01),
                      g.box("w", jx - WALL if sx < 0 else jx, oy, 0, jx if sx < 0 else jx + WALL, oy + 40, H - DECK + .01)], "UNION")
        g.boolean(b, [g.prism("q", g.bowtie_pts(jx, oy + 20, True, CLR_SLIDE), -1, KEY_DEPTH)], "DIFFERENCE")
        out.append(b)
    k = g.prism("Test_jonction_cle", g.bowtie_pts(ox + 140, oy - 15, True, 0.0), 0, KEY_H, T)
    out.append(k)
    # 4. bloc d'essai de vissage direct : 3 bossages Ø8 avec avant-trous Ø2,4 / 2,5 / 2,6
    vb = g.box("Test_vissage_bloc", ox + 260, oy, 0, ox + 300, oy + 14, 3, T)
    g.boolean(vb, [g.cyl("b", ox + 267 + i * 13, oy + 7, 0, 17, M3_BOSS, 32) for i in range(3)], "UNION")
    cuts = [g.cyl("p", ox + 267 + i * 13, oy + 7, 4, 18, d, 32) for i, d in enumerate(PILOT_TESTS)]
    for i in range(3):   # repère : 1 à 3 encoches sur le bord avant
        for j in range(i + 1):
            cuts.append(g.box("m", ox + 264 + i * 13 + j * 2, oy - 1, 2.2, ox + 264.8 + i * 13 + j * 2, oy + 1.5, 4))
    g.boolean(vb, cuts, "DIFFERENCE")
    out.append(vb)
    # 3. échantillon de marquage AMS : plaque 60 x 40 avec ligne et flèche incrustées
    s0 = g.box("Test_marquage_plaque", ox + 190, oy, 0, ox + 250, oy + 40, DECK, T)
    w = [g.box("w", ox + 192, oy + 4, 0, ox + 248, oy + 6, INLAY), g.prism("w", g.arrow_pts(ox + 220, oy + 22, 1), 0, INLAY)]
    white = union_all("Test_marquage_blanc", w)
    g.move_to(white, T)
    cut = g.copy(white, "c")
    cut.location.z = -1   # la poche traverse la face du dessous (face visible, posée sur le plateau)
    cut.scale.z = 1 + 1 / INLAY
    bpy.context.view_layer.update()
    g.boolean(s0, [cut], "DIFFERENCE")
    out += [s0, white]
    for o in out:
        set_mat(o, "cle" if "cle" in o.name else ("blanc" if "blanc" in o.name else "asphalte"))
        o["imprimable"] = True
        o["piece_test"] = True
    return out


def next_version():
    n = 1
    while os.path.exists(os.path.join(ROOT, "blend", f"maquette_v{n:02d}.blend")):
        n += 1
    return n


def main():
    t = time.time()
    reset_scene()
    C = collections()
    inlays = build_inlays(C)
    cutter = g.copy(inlays["blanc"], "inlay_cut")
    g.boolean(cutter, [g.copy(inlays["bleu"], "c"), g.copy(inlays["gris_clair"], "c")], "UNION")
    cutter.scale.z = 1.0     # la poche s'étend au-dessus du plateau pour un booléen net
    for v in cutter.data.vertices:
        if v.co.z > H - 0.01:
            v.co.z = H + 1
    tiles = [build_tile(n, cutter, C) for n in TILES]
    g.delete([cutter])
    parts = tile_inlays(inlays, C)
    g.delete(list(inlays.values()))
    build_keys(C)
    build_curbs(C)
    build_stops(C)
    provisional(C)
    vehicles(C)
    test_pieces(C)
    # contour du socle, pour repère visuel uniquement
    ref = g.box("Socle_contour_reference", 0, 0, -0.5, L, W, 0, C["01_Base"])
    ref.display_type = "WIRE"
    ref.hide_render = True
    ref["imprimable"] = False
    v = next_version()
    path = os.path.join(ROOT, "blend", f"maquette_v{v:02d}.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path)
    print(f"OK {path} ({len(tiles)} modules, {len(parts)} incrustations) en {time.time() - t:.0f} s")


if __name__ == "__main__":
    main()
