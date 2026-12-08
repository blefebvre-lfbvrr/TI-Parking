"""Rendus Cycles (CPU) de la dernière version : vue de dessus, perspective, vue éclatée,
dessous d'un module. Usage : python render.py [blend/maquette_vNN.blend] [échantillons]"""
import glob
import math
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy  # noqa: E402
from mathutils import Vector  # noqa: E402
from params import *  # noqa: F401,F403,E402

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def setup(samples):
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    s.cycles.device = "CPU"
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = 1800, 1250
    s.render.film_transparent = False
    w = bpy.data.worlds.new("monde")
    w.use_nodes = True
    w.node_tree.nodes["Background"].inputs[0].default_value = (0.92, 0.93, 0.95, 1)
    w.node_tree.nodes["Background"].inputs[1].default_value = 0.6
    s.world = w
    sun = bpy.data.objects.new("soleil", bpy.data.lights.new("soleil", "SUN"))
    sun.data.energy = 3.5
    sun.data.angle = math.radians(8)
    sun.rotation_euler = (math.radians(40), math.radians(15), math.radians(30))
    s.collection.objects.link(sun)
    for o in bpy.data.objects:
        if o.get("piece_test") or o.name == "Socle_contour_reference":
            o.hide_render = True


def camera(name, loc, target, ortho=None, lens=50):
    cam = bpy.data.objects.new(name, bpy.data.cameras.new(name))
    bpy.context.scene.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    cam.data.clip_end = 10000
    if ortho:
        cam.data.type = "ORTHO"
        cam.data.ortho_scale = ortho
    else:
        cam.data.lens = lens
    return cam


def shot(cam, path):
    s = bpy.context.scene
    s.camera = cam
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print("rendu", path)


def explode():
    for o in bpy.data.objects:
        n = o.name
        if n.startswith("Module_") and "marquage" not in n:
            dx = 40 if o.name[7] in "BD" else -40
            dy = 40 if o.name[7] in "CD" else -40
            o.location += Vector((dx, dy, 0))
        elif "marquage" in n:
            t = n[7]
            o.location += Vector((40 if t in "BD" else -40, 40 if t in "CD" else -40, 25))
        elif n.startswith("Cle_papillon"):
            o.location.z -= 45
        elif n.startswith("Bordure"):
            o.location += Vector((30 if "droite" in n else 0, 70 if "fond" in n else 0, 60))
        elif n.startswith("Butee"):
            o.location += Vector((0, 40, 55))
        elif "PROVISOIRE" in n:
            o.location.z += 90
        elif n.startswith("Vehicule"):
            o.hide_render = True


def main():
    args = [a for a in sys.argv[1:]]
    path = args[0] if args and args[0].endswith(".blend") else sorted(glob.glob(os.path.join(ROOT, "blend", "maquette_v*.blend")))[-1]
    samples = int(args[-1]) if args and args[-1].isdigit() else 48
    ver = os.path.basename(path)[:-6].split("_")[-1]
    out = os.path.join(ROOT, "rendus")
    bpy.ops.wm.open_mainfile(filepath=path)
    setup(samples)
    c = (L / 2, W / 2, 0)
    top = camera("cam_dessus", (L / 2, W / 2, 1500), c, ortho=540)
    shot(top, os.path.join(out, f"{ver}_vue_dessus.png"))
    persp = camera("cam_persp", (L / 2 - 260, -420, 520), (L / 2, W / 2 - 20, 0), lens=42)
    shot(persp, os.path.join(out, f"{ver}_perspective.png"))
    # dessous : on retourne la caméra
    under = camera("cam_dessous", (L / 2 + 150, W / 2 - 520, -380), (L / 2, W / 2, 10), lens=40)
    for o in bpy.data.objects:
        if o.name.startswith("Vehicule") or "PROVISOIRE" in o.name:
            o.hide_render = True
    shot(under, os.path.join(out, f"{ver}_dessous_nervures.png"))
    for o in bpy.data.objects:
        if "PROVISOIRE" in o.name:
            o.hide_render = False
    explode()
    ex = camera("cam_eclate", (L / 2 - 380, -620, 700), (L / 2, W / 2, 20), lens=38)
    shot(ex, os.path.join(out, f"{ver}_vue_eclatee.png"))


if __name__ == "__main__":
    main()
