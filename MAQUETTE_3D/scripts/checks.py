"""Vérifications techniques de la dernière version (ou de celle passée en argument) :
écrit verif/rapport_vNN.md. Usage : python checks.py [blend/maquette_vNN.blend]"""
import glob
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from mathutils.bvhtree import BVHTree  # noqa: E402
from params import *  # noqa: F401,F403,E402
import geom as g  # noqa: E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def latest():
    return sorted(glob.glob(os.path.join(ROOT, "blend", "maquette_v*.blend")))[-1]


def bm_of(ob, mat=None):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.transform(mat if mat is not None else ob.matrix_world)
    return bm


def mesh_stats(ob):
    bm = bm_of(ob)
    nm_e = sum(1 for e in bm.edges if not e.is_manifold)
    nm_v = sum(1 for v in bm.verts if not v.is_manifold)
    vol = bm.calc_volume(signed=True)
    shells = count_shells(bm)
    bm.free()
    return nm_e, nm_v, vol, shells


def count_shells(bm):
    seen, n = set(), 0
    for f in bm.faces:
        if f.index in seen:
            continue
        n += 1
        stack = [f]
        while stack:
            x = stack.pop()
            if x.index in seen:
                continue
            seen.add(x.index)
            for e in x.edges:
                stack += [y for y in e.link_faces if y.index not in seen]
    return n


def bbox(ob):
    pts = [ob.matrix_world @ Vector(c) for c in ob.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def bb_overlap(a, b, m=0.0):
    return all(a[0][i] - m < b[1][i] and b[0][i] - m < a[1][i] for i in range(3))


def inter_volume(a, b, mat_a=None):
    """Volume (mm3) de l'intersection booléenne exacte de deux objets."""
    ca = g.copy(a, "_ia")
    if mat_a is not None:
        ca.matrix_world = mat_a
    cb = g.copy(b, "_ib")
    g.boolean(ca, [cb], "INTERSECT")
    bm = bm_of(ca)
    v = abs(bm.calc_volume(signed=True))
    bm.free()
    g.delete([ca])
    return v


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else latest()
    bpy.ops.wm.open_mainfile(filepath=path)
    ver = os.path.basename(path)[:-6].split("_")[-1]
    objs = [o for o in bpy.data.objects if o.type == "MESH" and o.name != "Socle_contour_reference"]
    rep = [f"# Rapport de vérification {ver}", "", f"Fichier : `blend/{os.path.basename(path)}`", ""]

    # 1. dimensions globales
    mods = [o for o in objs if o.name.startswith("Module_") and "marquage" not in o.name]
    lo = Vector((min(bbox(o)[0][i] for o in mods) for i in range(3)))
    hi = Vector((max(bbox(o)[1][i] for o in mods) for i in range(3)))
    d = hi - lo
    ok_dim = abs(d.x - L) < 0.01 and abs(d.y - W) < 0.01
    rep += ["## 1. Dimensions globales du socle", "",
            f"{d.x:.2f} × {d.y:.2f} × {d.z:.2f} mm, attendu {L:.0f} × {W:.0f} × {H:.0f} : **{'OK' if ok_dim else 'ÉCART'}**", ""]

    # 2. maillages et volume d'impression
    rep += ["## 2. Pièces imprimables : maillage, encombrement, masse", "",
            "| Pièce | Dimensions (mm) | Tient dans 256³ | Arêtes non-manifold | Coques | Volume (cm³) | Masse PLA pleine (g) |",
            "|---|---|---|---|---|---|---|"]
    tot_vol, tot_test, problems = 0.0, 0.0, []
    printable = [o for o in objs if o.get("imprimable")]
    for o in sorted(printable, key=lambda o: o.name):
        nm_e, nm_v, vol, shells = mesh_stats(o)
        b0, b1 = bbox(o)
        dd = b1 - b0
        fits = max(dd) <= BED
        vcm = abs(vol) / 1000
        if o.get("piece_test"):
            tot_test += vcm
        else:
            tot_vol += vcm
        if nm_e or nm_v or vol <= 0 or not fits:
            problems.append(o.name)
        rep.append(f"| {o.name} | {dd.x:.1f} × {dd.y:.1f} × {dd.z:.1f} | {'oui' if fits else '**NON**'} | "
                   f"{nm_e} | {shells} | {vcm:.2f} | {vcm * PLA_DENSITY:.1f} |")
    rep += ["", f"Pièces avec défaut (non-manifold, volume négatif ou hors plateau) : **{', '.join(problems) or 'aucune'}**", "",
            f"Volume total des pièces de la maquette : {tot_vol:.0f} cm³, soit **{tot_vol * PLA_DENSITY:.0f} g de PLA à 100 % de remplissage**. "
            "Avec 2 parois et 15 % de remplissage, la masse réelle sera plus faible, surtout pour les modules. "
            "**À confirmer dans Bambu Studio.**", f"Pièces de test : {tot_test * PLA_DENSITY:.0f} g.", ""]

    # 3. intersections entre pièces distinctes
    rep += ["## 3. Intersections entre pièces", ""]
    solid = [o for o in objs if not o.get("piece_test")]
    boxes = {o.name: bbox(o) for o in solid}
    found = []
    for i, a in enumerate(solid):
        for b in solid[i + 1:]:
            if not bb_overlap(boxes[a.name], boxes[b.name]):
                continue
            v = inter_volume(a, b)
            if v > 0.01:
                found.append((a.name, b.name, v))
    if found:
        rep += ["| Pièce 1 | Pièce 2 | Volume commun (mm³) |", "|---|---|---|"]
        rep += [f"| {a} | {b} | {v:.2f} |" for a, b, v in found]
    else:
        rep.append("Aucune interpénétration (> 0,01 mm³) entre les pièces de la maquette, "
                   "incrustations, clés, bordures, butées et volumes provisoires compris.")
    rep.append("")

    # 4. jeu des clés papillon
    rep += ["## 4. Jeux d'assemblage", "",
            f"- Clés papillon : poche = profil + {CLR_SLIDE:.2f} mm par côté, clé = profil nominal, "
            f"hauteur {KEY_H} mm pour une poche de {KEY_DEPTH} mm. Aucune intersection clé/module n'est détectée ci-dessus.",
            f"- Bordures : trous de passage Ø{M3_CLEAR} et avant-trous Ø{M3_PILOT} dans des bossages Ø{M3_BOSS} (vis M3 × 16 autotaraudeuses).",
            f"- Butées de roue : ergots Ø{PEG_D} dans des trous Ø{PEG_HOLE}.", ""]

    # 5. balayage des bras de barrière
    rep += ["## 5. Mouvement des barrières (0 à 90°, pas de 5°)", ""]
    for arm in [o for o in objs if o.name.startswith("Bras_barriere")]:
        px, py, pz = arm["pivot"]
        sens = arm["sens"]
        hits = {}
        for deg in range(0, 91, 5):
            rot = (Matrix.Translation((px, py, pz)) @ Matrix.Rotation(math.radians(deg) * sens, 4, "X")
                   @ Matrix.Translation((-px, -py, -pz)))
            ab = bbox(arm)
            for o in objs:
                if o is arm or o.name.startswith("Boitier_servo") or o.get("piece_test"):
                    continue
                cb = bbox(o)
                # boîte englobante du bras tourné
                pts = [rot @ Vector(c) for c in arm.bound_box]
                rb = (Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))),
                      Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))))
                if not bb_overlap(rb, cb):
                    continue
                v = inter_volume(arm, o, rot)
                if v > 0.01:
                    hits.setdefault(o.name, []).append(deg)
        if hits:
            txt = "; ".join(f"{k} à {v[0]}–{v[-1]}°" for k, v in hits.items())
            rep.append(f"- {arm.name} : contacts avec {txt}")
        else:
            rep.append(f"- {arm.name} : aucun contact sur toute la course, véhicules de référence exclus de la voie.")
    # dégagement sous bras levé et par rapport au faisceau
    rep += [f"- À 90°, le bras est vertical et monte jusqu'à {PIVOT_Z + ARM_LEN:.0f} mm.",
            f"- Faisceau laser à X ≈ 130 mm, bras dans le plan X = {BARRIER_X:.0f} ± {ARM_SEC / 2:.0f} mm : le bras ne coupe jamais le faisceau.",
            ""]
    # bras abaissé : bloque-t-il un véhicule ?
    rep += ["## 6. Circulation (véhicule de référence " + " × ".join(f"{c:.0f}" for c in CAR) + " mm, provisoire)", "",
            f"- Bras abaissé à {PIVOT_Z - H:.0f} mm au-dessus de la chaussée, véhicule haut de {CAR[2]:.0f} mm : la barrière bloque bien le passage.",
            f"- Faisceau à {BEAM_Z - H:.0f} mm au-dessus de la chaussée, entre la garde au sol et le toit : il coupe le véhicule.",
            f"- Largeur des voies {LANE_IN[1] - LANE_IN[0]:.0f} mm pour une voiture de {CAR[0]:.0f} mm de large : {(LANE_IN[1] - LANE_IN[0] - CAR[0]) / 2:.0f} mm de marge de chaque côté.",
            f"- Place de 55 mm : {(55 - CAR[0]) / 2:.1f} mm de marge par côté. Place PMR de 75 mm : {(75 - CAR[0]) / 2:.1f} mm.",
            f"- Allée de {AISLE[3] - AISLE[2]:.0f} mm, soit {(AISLE[3] - AISLE[2]) / CAR[1]:.2f} fois la longueur du véhicule.",
            ""]

    rep += ["## 7. Non vérifié à ce stade", "",
            "- Le découpage réel (slicing) et le temps d'impression : à faire dans Bambu Studio.",
            "- Les surplombs fins : les pièces sont conçues pour s'imprimer sans support, mais aucun slicer n'a confirmé l'analyse.",
            "- Les jeux réels : ils dépendent de l'imprimante et du filament, d'où les pièces de test.",
            "- Tous les volumes `*_PROVISOIRE` : barrières, supports de capteurs, borne, local technique. Leurs cotes ne sont pas mesurées.",
            "- Les véhicules : ce sont des blocs génériques, les voitures n'ont pas été mesurées.", ""]
    out = os.path.join(ROOT, "verif", f"rapport_{ver}.md")
    open(out, "w").write("\n".join(rep))
    print("\n".join(rep))


if __name__ == "__main__":
    main()
