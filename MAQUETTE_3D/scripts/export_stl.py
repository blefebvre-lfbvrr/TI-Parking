"""Exporte un STL binaire par pièce imprimable, dans son orientation d'impression.
- Modules et incrustations : retournés (face asphalte sur le plateau texturé). Un module et ses
  marquages partagent EXACTEMENT la même transformation, pour les recharger ensemble en
  « un objet, plusieurs pièces » dans Bambu Studio.
- Butées de roue : retournées (ergots vers le haut).
- Les objets *_PROVISOIRE et les véhicules ne sont jamais exportés.
Usage : python export_stl.py [blend/maquette_vNN.blend]"""
import glob
import os
import struct
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
import bmesh  # noqa: E402
from mathutils import Matrix, Vector  # noqa: E402
from params import *  # noqa: F401,F403,E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TILES = {"A": (0, SEAM_X, 0, SEAM_Y), "B": (SEAM_X, L, 0, SEAM_Y),
         "C": (0, SEAM_X, SEAM_Y, W), "D": (SEAM_X, L, SEAM_Y, W)}
FLIP = Matrix.Rotation(3.14159265358979, 4, "X")


def write_stl(ob, mat, path):
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    bm.transform(mat @ ob.matrix_world)
    bmesh.ops.triangulate(bm, faces=bm.faces[:])
    bm.normal_update()
    with open(path, "wb") as f:
        f.write(ob.name.encode()[:80].ljust(80, b" "))
        f.write(struct.pack("<I", len(bm.faces)))
        for t in bm.faces:
            f.write(struct.pack("<3f", *t.normal))
            for v in t.verts:
                f.write(struct.pack("<3f", *v.co))
            f.write(b"\0\0")
    bm.free()


def to_origin(lo):
    return Matrix.Translation(-Vector(lo))


def world_bounds(ob, mat=Matrix()):
    pts = [mat @ ob.matrix_world @ Vector(c) for c in ob.bound_box]
    return [min(p[i] for p in pts) for i in range(3)]


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else sorted(glob.glob(os.path.join(ROOT, "blend", "maquette_v*.blend")))[-1]
    bpy.ops.wm.open_mainfile(filepath=path)
    ver = os.path.basename(path)[:-6].split("_")[-1]
    base = os.path.join(ROOT, "stl", ver)
    dirs = {k: os.path.join(base, k) for k in ("1_modules", "2_assemblage", "3_finitions", "0_pieces_test")}
    for d in dirs.values():
        os.makedirs(d, exist_ok=True)
    n = 0
    for ob in bpy.data.objects:
        if ob.type != "MESH" or not ob.get("imprimable") or "PROVISOIRE" in ob.name:
            continue
        name = ob.name
        if name.startswith("Module_"):
            t = name[7]
            x0, x1, y0, y1 = TILES[t]
            # retournement autour du centre du module, puis dessous du plateau à z = 0
            c = Vector(((x0 + x1) / 2, (y0 + y1) / 2, H / 2))
            m = Matrix.Translation(c) @ FLIP @ Matrix.Translation(-c)
            m = Matrix.Translation((-x0, -y0, -0.0)) @ m
            # le plateau (z = H) devient z = 0 après retournement autour de H/2
            write_stl(ob, m, os.path.join(dirs["1_modules"], name + ".stl"))
        elif name.startswith("Cle_papillon") or name.startswith("Bordure"):
            write_stl(ob, to_origin(world_bounds(ob)), os.path.join(dirs["2_assemblage"], name + ".stl"))
        elif name.startswith("Butee"):
            lo = world_bounds(ob, FLIP)
            write_stl(ob, to_origin(lo) @ FLIP, os.path.join(dirs["3_finitions"], name + ".stl"))
        elif ob.get("piece_test"):
            if name.startswith("Test_jonction_") and not name.endswith("cle"):   # comme les modules
                lo = world_bounds(ob, FLIP)
                write_stl(ob, to_origin(lo) @ FLIP, os.path.join(dirs["0_pieces_test"], name + ".stl"))
            elif name.startswith("Test_marquage"):   # plaque et incrustation : même repère
                write_stl(ob, Matrix.Translation((-190, 120, 0)), os.path.join(dirs["0_pieces_test"], name + ".stl"))
            else:
                write_stl(ob, to_origin(world_bounds(ob)), os.path.join(dirs["0_pieces_test"], name + ".stl"))
        else:
            continue
        n += 1
    print(f"{n} fichiers STL dans {base}")


if __name__ == "__main__":
    main()
