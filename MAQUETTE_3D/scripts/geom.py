"""Petites briques géométriques bpy/bmesh, toutes en coordonnées globales (mm)."""
import math
import bpy
import bmesh


def _obj(name, bm, coll=None):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    ob = bpy.data.objects.new(name, me)
    (coll or bpy.context.scene.collection).objects.link(ob)
    return ob


def prism(name, pts, z0, z1, coll=None):
    """Extrusion verticale d'un polygone 2D (liste de (x, y))."""
    bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in pts]
    f = bm.faces.new(vs)
    res = bmesh.ops.extrude_face_region(bm, geom=[f])
    top = [e for e in res["geom"] if isinstance(e, bmesh.types.BMVert)]
    bmesh.ops.translate(bm, verts=top, vec=(0, 0, z1 - z0))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    return _obj(name, bm, coll)


def box(name, x0, y0, z0, x1, y1, z1, coll=None):
    return prism(name, [(x0, y0), (x1, y0), (x1, y1), (x0, y1)], z0, z1, coll)


def circle_pts(cx, cy, r, n=40):
    return [(cx + r * math.cos(2 * math.pi * i / n), cy + r * math.sin(2 * math.pi * i / n)) for i in range(n)]


def cyl(name, cx, cy, z0, z1, d, n=40, coll=None):
    return prism(name, circle_pts(cx, cy, d / 2, n), z0, z1, coll)


def bowtie_pts(cx, cy, along_x, c=0.0):
    """Double queue d'aronde centrée sur (cx, cy). along_x : axe long selon X. c : jeu par côté."""
    from params import KEY_LEN, KEY_END, KEY_NECK
    a, e, n = KEY_LEN + c, KEY_END + c, KEY_NECK + c
    loc = [(-a, -e), (0, -n), (a, -e), (a, e), (0, n), (-a, e)]
    if along_x:
        return [(cx + u, cy + v) for u, v in loc]
    return [(cx + v, cy + u) for u, v in reversed(loc)]


def arrow_pts(cx, cy, direction, length=30, shaft=5, head_w=13, head_l=11):
    """Flèche centrée, direction +1 (vers +X) ou -1 (vers -X)."""
    h = length / 2
    pts = [(-h, -shaft / 2), (h - head_l, -shaft / 2), (h - head_l, -head_w / 2), (h, 0),
           (h - head_l, head_w / 2), (h - head_l, shaft / 2), (-h, shaft / 2)]
    if direction < 0:
        pts = [(-x, y) for x, y in reversed(pts)]
    return [(cx + x, cy + y) for x, y in pts]


def boolean(target, operands, op, keep=False, solver="EXACT"):
    """Applique un booléen (UNION / DIFFERENCE / INTERSECT) de target avec une liste d'objets."""
    if not operands:
        return target
    coll = bpy.data.collections.new("_tmp_bool")
    bpy.context.scene.collection.children.link(coll)
    for o in operands:
        coll.objects.link(o)
    mod = target.modifiers.new("b", "BOOLEAN")
    mod.operation = op
    mod.solver = solver
    mod.operand_type = "COLLECTION"
    mod.collection = coll
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(target.evaluated_get(dg))
    target.modifiers.remove(mod)
    old = target.data
    target.data = me
    me.name = target.name
    bpy.data.meshes.remove(old)
    for o in operands:
        coll.objects.unlink(o)
    bpy.data.collections.remove(coll)
    if not keep:
        delete(operands)
    return target


def delete(objs):
    for o in objs:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        if me is not None and me.users == 0:
            bpy.data.meshes.remove(me)


def copy(ob, name, coll=None):
    c = ob.copy()
    c.data = ob.data.copy()
    c.name = name
    (coll or bpy.context.scene.collection).objects.link(c)
    return c


def move_to(ob, coll):
    for c in list(ob.users_collection):
        c.objects.unlink(ob)
    coll.objects.link(ob)
