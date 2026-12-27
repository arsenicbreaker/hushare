"""Turns the scenes from render.mjs into glossy toys with Blender: python gloss.py [--draft] [scene ...]  -> out/<scene>.png"""
import json, math, os, sys, time
import bpy

HERE = os.path.dirname(os.path.abspath(__file__)) + "/out/"

def linear(hexa):
    f = lambda c: c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return [f(int(hexa[i:i + 2], 16) / 255) for i in (0, 2, 4)] + [1]

def finish(material):
    kind, color = material.name.split(".")[0].split("#")
    material.use_nodes = True
    tree = material.node_tree; tree.nodes.clear()
    new, link = tree.nodes.new, tree.links.new
    out = new("ShaderNodeOutputMaterial")
    if kind == "flat":
        e = new("ShaderNodeEmission"); e.inputs["Color"].default_value = linear(color); link(e.outputs[0], out.inputs[0]); return kind
    p = new("ShaderNodeBsdfPrincipled")
    p.inputs["Base Color"].default_value = linear(color)
    p.inputs["Roughness"].default_value = 0.16; p.inputs["Coat Weight"].default_value = 1; p.inputs["Coat Roughness"].default_value = 0.02; p.inputs["Coat IOR"].default_value = 1.6
    if kind == "gloss": link(p.outputs[0], out.inputs[0]); return kind
    p.inputs["Subsurface Weight"].default_value = 0.25; p.inputs["Subsurface Radius"].default_value = (0.2, 0.16, 0.2); p.inputs["Subsurface Scale"].default_value = 0.4
    # Light gathers at the edges, as in a drop of coloured glass.
    edge = new("ShaderNodeLayerWeight"); edge.inputs["Blend"].default_value = 0.32
    curve = new("ShaderNodeMath"); curve.operation = "POWER"; link(edge.outputs["Facing"], curve.inputs[0]); curve.inputs[1].default_value = 2.2
    much = new("ShaderNodeMath"); much.operation = "MULTIPLY"; link(curve.outputs[0], much.inputs[0]); much.inputs[1].default_value = 0.55
    glow = new("ShaderNodeEmission")
    tint = new("ShaderNodeHueSaturation"); tint.inputs["Color"].default_value = linear(color); tint.inputs["Value"].default_value = 1.9; link(tint.outputs[0], glow.inputs["Color"])
    mix = new("ShaderNodeMixShader"); link(much.outputs[0], mix.inputs[0]); link(p.outputs[0], mix.inputs[1]); link(glow.outputs[0], mix.inputs[2]); link(mix.outputs[0], out.inputs[0])
    return kind

def light(where, size, power, color=(1, 1, 1)):
    d = bpy.data.lights.new("l", "AREA"); d.size = size; d.energy = power; d.color = color
    o = bpy.data.objects.new("l", d); o.location = where; bpy.context.scene.collection.objects.link(o)
    t = o.constraints.new("TRACK_TO"); t.target = AIM; t.track_axis = "TRACK_NEGATIVE_Z"; t.up_axis = "UP_Y"

def shoot(name, draft):
    global AIM
    v = json.load(open(HERE + name + ".json"))
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    bpy.ops.import_scene.gltf(filepath=HERE + name + ".glb")
    for m in bpy.data.materials:
        if "#" in m.name: finish(m)
    AIM = bpy.data.objects.new("aim", None); AIM.location = (v["x"], 0, v["y"]); s.collection.objects.link(AIM)
    k = max(v["w"], v["h"]) / 5; x, y = v["x"], v["y"]
    light((x - 5 * k, -6 * k, y + 7 * k), 4.5 * k, 620 * k * k, (1, 0.965, 0.92))
    light((x + 7 * k, -5 * k, y + 1.5 * k), 5 * k, 190 * k * k, (0.9, 0.92, 1))
    light((x + 2 * k, 6 * k, y + 6 * k), 3 * k, 380 * k * k)
    world = bpy.data.worlds.new("w"); s.world = world; world.use_nodes = True
    world.node_tree.nodes["Background"].inputs[0].default_value = (0.93, 0.91, 1, 1); world.node_tree.nodes["Background"].inputs[1].default_value = 0.55
    if v["ground"]:
        bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0)); bpy.context.object.is_shadow_catcher = True
    cam = bpy.data.cameras.new("c"); c = bpy.data.objects.new("c", cam); s.collection.objects.link(c); s.camera = c
    far = 24; a = v["tiltDown"]
    c.location = (x, -math.cos(a) * far, y + math.sin(a) * far); t = c.constraints.new("TRACK_TO"); t.target = AIM; t.track_axis = "TRACK_NEGATIVE_Z"; t.up_axis = "UP_Y"
    cam.sensor_fit = "VERTICAL"; cam.angle = 2 * math.atan(v["h"] / 2 / far)
    s.render.engine = "CYCLES"; s.cycles.samples = 24 if draft else 20 if name.startswith("live-") else 72; s.cycles.use_denoising = True; s.cycles.max_bounces = 6; s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = 0.03
    s.render.film_transparent = True; s.view_settings.view_transform = "Standard"; s.view_settings.look = "None"
    s.render.resolution_x = v["px"]; s.render.resolution_y = round(v["px"] * v["h"] / v["w"]); s.render.resolution_percentage = 60 if draft else 100
    s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.filepath = HERE + name + ".png"
    bpy.ops.render.render(write_still=True)

args = sys.argv[1:]
draft = "--draft" in args
for n in [a for a in args if a != "--draft"] or sorted(f[:-5] for f in os.listdir(HERE) if f.endswith(".json")):
    t = time.time(); shoot(n, draft); print("rendered", n, round(time.time() - t), "s", flush=True)
