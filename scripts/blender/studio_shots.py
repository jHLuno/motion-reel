# studio_shots.py: a product film's 3D shots, each a deterministic frame sequence with the 2D track of named 3D points.
# One spec (JSON) describes the product, the studio, the colourways and every shot; frame k of a shot is rendered at
# shot time t = k / fps, and every transform, light, material and focus value is a pure function of t (set before
# each frame), so any frame re-renders alone and matches. Companion of render_product.py (one shot, one camera move);
# this one is for a whole product-hero film. Canvas side: engine/lib/styles/studio3d.js. Recipe and worked example:
# library/examples/style-studio3d (spec: its shots.json).
#
#   Blender -b --factory-startup -noaudio -P studio_shots.py -- --spec shots.json [--shot a,b] [--still 1.2]
#       [--scale 0.5] [--samples 16] [--frames 0:30] [--out blender] [--probe]
#
# --spec      the JSON below (paths inside it are relative to the spec's folder)
# --shot      render only these shots (comma list); default all
# --still t   one frame of each selected shot at shot time t (look-dev); written as still-<t>.jpg in the shot folder
# --scale     resolution scale for drafts (0.5 = 540x960 from 1080x1920); --samples overrides the spec's samples
# --frames    a:b frame range (0-based, end exclusive) of each selected shot, to re-render a part
# --probe     print every object's world bounds after import + scale + split, then exit (find point coordinates)
#
# Output per shot: <out>/<name>/0001.jpg.. (or .png with "format": "png"), render.json (timings), points.json and
# points.js (`window.STUDIO_POINTS[name] = {fps, w, h, count, pts: {point: [[x, y, depth, visible], ...]}}`; x, y in
# px of the full-size frame, depth in scene units from the camera) so the canvas can anchor callouts without fetch.
#
# Spec (all keys optional unless marked):
# {
#   "model": "assets/model/watch.gltf",   (required) glb/gltf/obj/fbx
#   "scale": 10,                          multiply the model (metres -> 1 unit = 10 cm keeps lights in a sane range)
#   "split": {"obj": {"newname": "material name"}}   move one material's faces into their own object (e.g. a crystal)
#   "rename": {"obj name": "part"},       short part names for explode / points
#   "fps": 60, "res": "1080x1920", "engine": "eevee"|"cycles", "samples": 24, "format": "jpg"|"png", "quality": 94,
#   "look": "AgX - Medium High Contrast", "exposure": 0,
#   "floor": {"z": null (= model bottom), "color": "#0b0c0e", "rough": 0.3, "spec": 0.5},   or false for none
#   "world": "#020203",                   ambient colour (keep it near black: the lights describe the form)
#   "lights": {"key": {...}, "rim": {...}, "top": {...}, "fill": {...}, "<any>": {...}}
#       each {"pos": [x,y,z], "aim": [x,y,z], "size": [w,h], "power": W, "color": "#fff", "spread": deg}
#       defaults: a warm tall key front-left, cool rim behind, overhead soft box, faint fill
#   "base": {"rough_scale": 0.75, "rough_add": 0, "metal_from": "arm.b"}   the product material's tweak (polish)
#   "colourways": {"steel": {"tint": "#d9dde2", "gain": 1.9, "rough_scale": 1.0}, ...}
#       metal areas (metallic mask) become luminance(base texture) x tint x gain: scuffs and stains lose their hue,
#       so one model gives steel, gold, black IP etc.; non-metal (dial, prints, LCD) keeps its texture
#   "crystal": {"parts": ["glass"], "rough": 0.03, "reflect": 0.06, "fresnel": 0.25}   clear glass on those parts:
#       transparent + a glossy layer weighted by fresnel (reflections of the studio and the sweep, no grey film)
#   "glow": {"uv": [u0, v0, u1, v1], "color": "#7fe8d6", "strength": 6}   an emissive patch on the base texture
#       (a backlight, an LED): emission = texture x color x level inside the UV rect
#   "shots": [ shot, ... ]                (required)
# }
# Shot:
# {
#   "name": "reveal", "dur": 3.3,         (required) seconds rendered (add 2-3 frames of handle past the cut)
#   "cam": {"target": [x,y,z], "yaw": deg, "pitch": deg (90 = straight down), "roll": deg, "dist": units,
#           "lens": mm, "arc": deg/s (yaw speed, <= 2.5), "rise": deg/s (pitch speed), "push": fraction/s
#           (0.02-0.09; dist x exp(-push t)), "truck": [dx,dy,dz] units/s, "land": s (ease the last s into a hold),
#           "shift": [x, y] (lens shift, frame fractions: put the subject off-centre without turning)}
#       every move is constant and already at speed on frame 0 (enter moving)
#   "focus": {"fstop": 2.8, "keys": [[t, "point" | [x,y,z] | distance], ...], "rack": 0.6}
#       rack focus: the focus distance follows the camera-to-key distance, moving to each new key over `rack` s
#       (smootherstep) from its time
#   "sweep": {"t0": 0.4, "dur": 1.8, "from": [x,y,z], "to": [x,y,z], "aim": [x,y,z], "size": [w,h], "power": W,
#             "color": "#fff", "shape": "sin"|"flat"}  a moving area light (the light-sweep reveal); its power rises
#       and falls with sin(pi p) over the pass (flat: constant)
#   "light_gain": {"key": 0.2, "top": 0, ...}   per-shot multipliers on the studio lights ("all" for every one)
#   "light_keys": [[t, {"key": 1}], [t2, {"key": 0.3}]]   multipliers that change over time (smootherstep 0.25 s)
#   "colourway": [[0, "steel"], [1.06, "gold"]]  switch at t (instant: cut it on a beat)
#   "glow": [[0, 0], [2.1, 1]]            backlight level steps; each step ramps over 2 frames (EL turns on fast)
#   "explode": {"at": 0.2, "back": 1.6, "parts": {"glass": [0,0,0.06], "strap_a": [0,0.04,0]}, "out": 0.9,
#               "snap": 0.32, "bounce": 0.12}   parts drift out along their offsets on a critically damped ease
#               (`out` s) from `at`, then snap home on an underdamped spring (`snap` s, `bounce`) at `back`
#   "spin": {"z0": deg, "rate": deg/s, "axis": "z"}   the product turns (6-25 deg/s reads as product, not camera)
#   "points": {"lcd": [x,y,z] | {"at": [x,y,z], "part": "glass"}}   world points at rest; a point on a part
#       follows that part's explode / spin. Exported per frame (see Output).
# }
import bpy, sys, math, os, time, json, argparse
from mathutils import Vector, Matrix, Quaternion
from bpy_extras.object_utils import world_to_camera_view

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--spec', required=True); ap.add_argument('--out', default=None); ap.add_argument('--shot')
ap.add_argument('--still', type=float); ap.add_argument('--scale', type=float, default=1.0); ap.add_argument('--samples', type=int)
ap.add_argument('--frames'); ap.add_argument('--probe', action='store_true')
A = ap.parse_args(argv)
SPEC_DIR = os.path.dirname(os.path.abspath(A.spec))
SP = json.load(open(A.spec))
rel = lambda p: p if os.path.isabs(p) else os.path.join(SPEC_DIR, p)
OUT = os.path.abspath(A.out) if A.out else rel(SP.get('out', 'blender'))

def hexrgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)
def smoother(x): x = min(1.0, max(0.0, x)); return x * x * x * (x * (x * 6 - 15) + 10)
def damped(t, dur, bounce):
    # closed-form spring progress 0 -> 1 (duration ~ settle time, bounce 0 = critically damped)
    if t <= 0: return 0.0
    w = 2 * math.pi / dur; z = max(0.0, min(0.99, 1 - bounce))
    if z >= 0.99: return 1 - (1 + w * t) * math.exp(-w * t)
    wd = w * math.sqrt(1 - z * z)
    return 1 - math.exp(-z * w * t) * (math.cos(wd * t) + z * w / wd * math.sin(wd * t))
def steps(keys, t, default=None):
    v = default
    for k in keys:
        if t >= k[0] - 1e-9: v = k[1]
    return v

# ---------- scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
W, H = (int(v) for v in SP.get('res', '1080x1920').lower().split('x'))
FPS = float(SP.get('fps', 60))
sc.render.resolution_x, sc.render.resolution_y = W, H
sc.render.resolution_percentage = int(round(100 * A.scale))
sc.render.fps = int(round(FPS)); sc.render.film_transparent = False
FMT = SP.get('format', 'jpg')
sc.render.image_settings.file_format = 'JPEG' if FMT == 'jpg' else 'PNG'
sc.render.image_settings.color_mode = 'RGB'
if FMT == 'jpg': sc.render.image_settings.quality = int(SP.get('quality', 94))
try:
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = SP.get('look', 'AgX - Medium High Contrast')
except Exception: pass
sc.view_settings.exposure = SP.get('exposure', 0)
SAMPLES = A.samples or SP.get('samples', 24)
ENGINE = SP.get('engine', 'eevee')
if ENGINE == 'eevee':
    ids = [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items]
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in ids else 'BLENDER_EEVEE_NEXT'
    ee = sc.eevee; ee.taa_render_samples = SAMPLES
    for k, v in (('use_raytracing', True), ('use_shadows', True), ('ray_tracing_method', 'SCREEN'), ('use_gtao', True),
                 ('shadow_ray_count', 2), ('shadow_step_count', 8), ('use_shadow_jitter_viewport', False)):
        if hasattr(ee, k):
            try: setattr(ee, k, v)
            except Exception: pass
    if hasattr(ee, 'ray_tracing_options'):
        for k, v in (('resolution_scale', '1'), ('use_denoise', True)):
            try: setattr(ee.ray_tracing_options, k, v)
            except Exception: pass
else:
    sc.render.engine = 'CYCLES'; cy = sc.cycles; cy.samples = SAMPLES; cy.use_denoising = True; cy.seed = 0; cy.use_animated_seed = True
    try:
        prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
        for d in prefs.devices: d.use = True
        cy.device = 'GPU'
    except Exception as e: print('studio_shots: GPU unavailable, CPU:', e)

def link(obj):
    sc.collection.objects.link(obj); return obj

# ---------- the product ----------
model = rel(SP['model']); ext = os.path.splitext(model)[1].lower(); before = set(bpy.data.objects)
if ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=model)
elif ext == '.obj': bpy.ops.wm.obj_import(filepath=model)
elif ext == '.fbx': bpy.ops.import_scene.fbx(filepath=model)
else: sys.exit(f'studio_shots: unsupported model {ext}')
new = [o for o in bpy.data.objects if o not in before]
root = link(bpy.data.objects.new('product', None))
s = SP.get('scale', 1.0)
for o in new:
    if o.parent is None: o.parent = root
root.scale = (s, s, s); bpy.context.view_layer.update()
# bake the scale into the parts so part offsets and points are in scene units
for o in new:
    if o.parent == root:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
root.scale = (1, 1, 1)
for o in new:
    if o.type == 'MESH':
        bpy.context.view_layer.objects.active = o
        for x in bpy.context.selected_objects: x.select_set(False)
        o.select_set(True); bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        o.select_set(False)

import bmesh
for oname, m in SP.get('split', {}).items():
    ob = bpy.data.objects.get(oname)
    for newname, matname in m.items():
        mi = [i for i, mm in enumerate(ob.data.materials) if mm and mm.name == matname]
        if not mi: print(f'studio_shots: split: no material {matname} on {oname}'); continue
        bm = bmesh.new(); bm.from_mesh(ob.data)
        faces = [f for f in bm.faces if f.material_index == mi[0]]
        me2 = ob.data.copy(); ob2 = link(bpy.data.objects.new(newname, me2)); ob2.matrix_world = ob.matrix_world.copy()
        bm2 = bmesh.new(); bm2.from_mesh(me2)
        bmesh.ops.delete(bm2, geom=[f for f in bm2.faces if f.material_index != mi[0]], context='FACES'); bm2.to_mesh(me2); bm2.free()
        bmesh.ops.delete(bm, geom=faces, context='FACES'); bm.to_mesh(ob.data); bm.free()
        new.append(ob2)
for old, short in SP.get('rename', {}).items():
    if bpy.data.objects.get(old): bpy.data.objects[old].name = short
PARTS = {o.name: o for o in new if o.type == 'MESH'}
for o in PARTS.values(): o.parent = root; o['home'] = list(o.location)
bpy.context.view_layer.update()

def bounds(objs):
    pts = [o.matrix_world @ Vector(c) for o in objs for c in o.bound_box]
    return Vector([min(p[i] for p in pts) for i in range(3)]), Vector([max(p[i] for p in pts) for i in range(3)])
LO, HI = bounds(PARTS.values())
if A.probe:
    for n, o in PARTS.items():
        lo, hi = bounds([o]); print(f'PROBE {n}: lo {tuple(round(x, 4) for x in lo)} hi {tuple(round(x, 4) for x in hi)}')
    print(f'PROBE all: lo {tuple(round(x, 4) for x in LO)} hi {tuple(round(x, 4) for x in HI)}'); sys.exit(0)

# ---------- crystal: a clean clear-glass replacement (a model's own glass often needs an alpha map we lack) ----------
def crystal_material(o):
    m = bpy.data.materials.new('crystal'); m.use_nodes = True; nt = m.node_tree; N = nt.nodes
    for n in list(N): N.remove(n)
    out = N.new('ShaderNodeOutputMaterial'); mix = N.new('ShaderNodeMixShader'); tr = N.new('ShaderNodeBsdfTransparent')
    gl = N.new('ShaderNodeBsdfGlossy'); gl.inputs['Roughness'].default_value = o.get('rough', 0.03)
    lw = N.new('ShaderNodeLayerWeight'); lw.inputs['Blend'].default_value = o.get('fresnel', 0.25)
    add = N.new('ShaderNodeMath'); add.operation = 'ADD'; add.use_clamp = True; add.inputs[1].default_value = o.get('reflect', 0.06)
    nt.links.new(lw.outputs['Fresnel'], add.inputs[0]); nt.links.new(add.outputs[0], mix.inputs['Fac'])
    nt.links.new(tr.outputs[0], mix.inputs[1]); nt.links.new(gl.outputs[0], mix.inputs[2]); nt.links.new(mix.outputs[0], out.inputs['Surface'])
    for k, v in (('surface_render_method', 'BLENDED'), ('blend_method', 'BLEND'), ('use_transparency_overlap', False)):
        if hasattr(m, k):
            try: setattr(m, k, v)
            except Exception: pass
    return m
CR = SP.get('crystal')
if CR:
    cm = crystal_material(CR)
    for n in CR.get('parts', []):
        o = PARTS.get(n)
        if o: o.data.materials.clear(); o.data.materials.append(cm)

# ---------- materials: polish, colourways, glow ----------
CW = SP.get('colourways', {}); BASE = SP.get('base', {}); GLOW = SP.get('glow')
MAT_CTRL = []   # (tint node, gain node, rough node, glow node) per product material

def rig_material(m):
    nt = m.node_tree; N = nt.nodes; Lk = nt.links
    b = next((n for n in N if n.type == 'BSDF_PRINCIPLED'), None)
    if not b: return
    src = lambda name: next((l.from_socket for l in nt.links if l.to_node == b and l.to_socket.name == name), None)
    base_s, metal_s, rough_s = src('Base Color'), src('Metallic'), src('Roughness')
    ctl = {}
    if rough_s is not None:
        mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY_ADD'
        Lk.new(rough_s, mul.inputs[0]); mul.inputs[1].default_value = BASE.get('rough_scale', 1.0); mul.inputs[2].default_value = BASE.get('rough_add', 0.0)
        Lk.new(mul.outputs[0], b.inputs['Roughness']); ctl['rough'] = mul
    if base_s is not None and CW and metal_s is not None:
        bw = N.new('ShaderNodeRGBToBW'); Lk.new(base_s, bw.inputs[0])
        tint = N.new('ShaderNodeRGB'); gain = N.new('ShaderNodeValue')
        mul1 = N.new('ShaderNodeVectorMath'); mul1.operation = 'MULTIPLY'; Lk.new(bw.outputs[0], mul1.inputs[0]); Lk.new(tint.outputs[0], mul1.inputs[1])
        mul2 = N.new('ShaderNodeVectorMath'); mul2.operation = 'SCALE'; Lk.new(mul1.outputs[0], mul2.inputs[0]); Lk.new(gain.outputs[0], mul2.inputs['Scale'])
        mix = N.new('ShaderNodeMix'); mix.data_type = 'RGBA'
        Lk.new(metal_s, mix.inputs['Factor']); Lk.new(base_s, mix.inputs[6]); Lk.new(mul2.outputs[0], mix.inputs[7])
        Lk.new(mix.outputs[2], b.inputs['Base Color']); ctl['tint'] = tint; ctl['gain'] = gain
    if GLOW and base_s is not None:
        uv = N.new('ShaderNodeUVMap'); sep = N.new('ShaderNodeSeparateXYZ'); Lk.new(uv.outputs[0], sep.inputs[0])
        u0, v0, u1, v1 = GLOW['uv']; acc = None
        for comp, lo, hi in ((0, u0, u1), (1, v0, v1)):
            for val, op in ((lo, 'GREATER_THAN'), (hi, 'LESS_THAN')):
                c = N.new('ShaderNodeMath'); c.operation = op; Lk.new(sep.outputs[comp], c.inputs[0]); c.inputs[1].default_value = val
                if acc is None: acc = c
                else:
                    m2 = N.new('ShaderNodeMath'); m2.operation = 'MULTIPLY'; Lk.new(acc.outputs[0], m2.inputs[0]); Lk.new(c.outputs[0], m2.inputs[1]); acc = m2
        lvl = N.new('ShaderNodeValue'); m3 = N.new('ShaderNodeMath'); m3.operation = 'MULTIPLY'
        Lk.new(acc.outputs[0], m3.inputs[0]); Lk.new(lvl.outputs[0], m3.inputs[1])
        col = N.new('ShaderNodeVectorMath'); col.operation = 'MULTIPLY'; Lk.new(base_s, col.inputs[0]); col.inputs[1].default_value = hexrgb(GLOW.get('color', '#7fe8d6'))[:3]
        Lk.new(col.outputs[0], b.inputs['Emission Color']); Lk.new(m3.outputs[0], b.inputs['Emission Strength']); ctl['glow'] = lvl
    MAT_CTRL.append(ctl)

seen = set()
for o in PARTS.values():
    for m in o.data.materials:
        if m and m.name not in seen and m.use_nodes:
            seen.add(m.name)
            if not any(k in m.name.lower() for k in ('glass', 'crystal', 'lens')): rig_material(m)

def set_colourway(name):
    c = CW.get(name)
    if not c: return
    for ctl in MAT_CTRL:
        if 'tint' in ctl: ctl['tint'].outputs[0].default_value = hexrgb(c['tint']); ctl['gain'].outputs[0].default_value = c.get('gain', 1.9)
        if 'rough' in ctl: ctl['rough'].inputs[1].default_value = BASE.get('rough_scale', 1.0) * c.get('rough_scale', 1.0)
def set_glow(level):
    for ctl in MAT_CTRL:
        if 'glow' in ctl: ctl['glow'].outputs[0].default_value = level * (GLOW or {}).get('strength', 6)

# ---------- floor and world ----------
FL = SP.get('floor', {})
if FL is not False:
    z = FL.get('z'); z = LO.z if z is None else z
    bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, z - 0.0005)); fl = bpy.context.active_object; fl.name = 'floor'
    fm = bpy.data.materials.new('floor'); fm.use_nodes = True; fb = fm.node_tree.nodes['Principled BSDF']
    fb.inputs['Base Color'].default_value = hexrgb(FL.get('color', '#0b0c0e')); fb.inputs['Roughness'].default_value = FL.get('rough', 0.3)
    if 'Specular IOR Level' in fb.inputs: fb.inputs['Specular IOR Level'].default_value = FL.get('spec', 0.5)
    fl.data.materials.append(fm)
world = bpy.data.worlds.new('world'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = hexrgb(SP.get('world', '#020203')); world.node_tree.nodes['Background'].inputs['Strength'].default_value = 1

def aim_quat(pos, target):
    z = (Vector(pos) - Vector(target)).normalized(); up = Vector((0, 0, 1)) if abs(z.z) < 0.99 else Vector((0, 1, 0))
    x = up.cross(z).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_quaternion()
C = (LO + HI) / 2; R = max(HI - LO)
DEFAULT_LIGHTS = {
    'key': {'pos': [-1.6 * R, -1.2 * R, 1.1 * R], 'size': [0.35 * R, 1.6 * R], 'power': 260 * R * R, 'color': '#fff2e0'},
    'rim': {'pos': [1.4 * R, 1.5 * R, 0.7 * R], 'size': [0.25 * R, 1.6 * R], 'power': 380 * R * R, 'color': '#dce9ff'},
    'top': {'pos': [0, 0, 1.6 * R], 'size': [1.2 * R, 1.2 * R], 'power': 140 * R * R},
    'fill': {'pos': [1.4 * R, -1.4 * R, 0.2 * R], 'size': [1.0 * R, 1.0 * R], 'power': 25 * R * R, 'color': '#e6efff'},
}
LIGHTS = {}
for name, d in {**DEFAULT_LIGHTS, **SP.get('lights', {})}.items():
    if d is None: continue
    Ld = bpy.data.lights.new(name, 'AREA'); Ld.shape = 'RECTANGLE'
    sz = d.get('size', [1, 1]); Ld.size = sz[0]; Ld.size_y = sz[1]
    Ld.color = hexrgb(d.get('color', '#ffffff'))[:3]
    if 'spread' in d: Ld.spread = math.radians(d['spread'])
    ob = link(bpy.data.objects.new(name, Ld)); ob.location = d['pos']
    ob.rotation_mode = 'QUATERNION'; ob.rotation_quaternion = aim_quat(d['pos'], d.get('aim', list(C)))
    LIGHTS[name] = (ob, d.get('power', 100))
sweep_light = bpy.data.lights.new('sweep', 'AREA'); sweep_light.shape = 'RECTANGLE'
sweep = link(bpy.data.objects.new('sweep', sweep_light)); sweep.rotation_mode = 'QUATERNION'

# ---------- camera ----------
cd = bpy.data.cameras.new('cam'); cd.sensor_width = 36; cd.sensor_fit = 'AUTO'
cam = link(bpy.data.objects.new('cam', cd)); sc.camera = cam; cam.rotation_mode = 'QUATERNION'

def move_time(t, t1, land):
    if not land or land <= 0: return t
    a = t1 - land
    if t <= a: return t
    x = min(1.0, (t - a) / land); return a + land * (x - x ** 3 + x ** 4 / 2)

def cam_pose(c, t, dur):
    s = move_time(t, dur, c.get('land', 0))
    yaw = math.radians(c.get('yaw', 0) + c.get('arc', 0) * s); pitch = math.radians(c.get('pitch', 10) + c.get('rise', 0) * s)
    dist = c.get('dist', 3.0) * math.exp(-c.get('push', 0) * s)
    tg = Vector(c.get('target', list(C))) + Vector(c.get('truck', [0, 0, 0])) * s
    pos = tg + dist * Vector((math.cos(pitch) * math.sin(yaw), -math.cos(pitch) * math.cos(yaw), math.sin(pitch)))
    f = (tg - pos).normalized(); r = Vector((math.cos(yaw), math.sin(yaw), 0)); u = r.cross(f).normalized(); r = f.cross(u).normalized()
    roll = math.radians(c.get('roll', 0))
    if roll:
        q = Quaternion(f, -roll); r = q @ r; u = q @ u
    m = Matrix((r, u, -f)).transposed()
    cam.location = pos; cam.rotation_quaternion = m.to_quaternion()
    cd.lens = c.get('lens', 70); sh = c.get('shift', [0, 0]); cd.shift_x, cd.shift_y = sh[0], sh[1]
    return pos

# ---------- per-frame state ----------
def point_world(p):
    if isinstance(p, dict):
        part = PARTS.get(p.get('part')); at = Vector(p['at'])
        if part:
            home = Matrix.Translation(Vector(part['home']))
            return part.matrix_world @ (home.inverted() @ at)
        return at
    return Vector(p)

def apply(shot, t):
    dur = shot['dur']
    # product: spin + explode
    sp = shot.get('spin')
    root.rotation_euler = (0, 0, math.radians(sp.get('z0', 0) + sp.get('rate', 0) * t) if sp else 0)
    ex = shot.get('explode')
    for n, o in PARTS.items():
        off = Vector((0, 0, 0))
        if ex and n in ex.get('parts', {}):
            pout = damped(t - ex.get('at', 0), ex.get('out', 0.9), 0)
            back = ex.get('back')
            pin = damped(t - back, ex.get('snap', 0.32), ex.get('bounce', 0.12)) if back is not None else 0
            off = Vector(ex['parts'][n]) * (pout * (1 - pin))
        o.location = Vector(o['home']) + off
    # materials
    set_colourway(steps(shot.get('colourway', []), t, next(iter(CW), None)))
    gk = shot.get('glow', [])
    if GLOW:
        lv = 0.0; prev = 0.0
        for k in gk:
            if t >= k[0]: x = min(1.0, (t - k[0]) * FPS / 2); lv = prev + (k[1] - prev) * x; prev = k[1]
        set_glow(lv)
    # lights
    gain = shot.get('light_gain', {})
    lk = shot.get('light_keys', [])
    for n, (ob, pw) in LIGHTS.items():
        g = gain.get(n, gain.get('all', 1.0)); cur = 1.0
        for k in lk:
            v = k[1].get(n, k[1].get('all'))
            if v is None: continue
            x = smoother((t - k[0]) / k[2] if len(k) > 2 else (t - k[0]) / 0.25); cur = cur + (v - cur) * x
        ob.data.energy = pw * g * cur
    sw = shot.get('sweep')
    if sw:
        p = (t - sw['t0']) / sw['dur']; inside = 0 <= p <= 1
        pc = min(1.0, max(0.0, p)); pos = Vector(sw['from']).lerp(Vector(sw['to']), pc)
        sweep.location = pos; sweep.rotation_quaternion = aim_quat(pos, sw.get('aim', list(C)))
        sweep_light.size, sweep_light.size_y = sw.get('size', [0.3, 3.0]); sweep_light.color = hexrgb(sw.get('color', '#ffffff'))[:3]
        env = 1.0 if sw.get('shape') == 'flat' else math.sin(math.pi * pc) ** 0.7
        sweep_light.energy = sw.get('power', 600) * env if inside else 0.0
    else: sweep_light.energy = 0
    bpy.context.view_layer.update()
    pos = cam_pose(shot.get('cam', {}), t, dur)
    fo = shot.get('focus')
    if fo:
        cd.dof.use_dof = True; cd.dof.aperture_fstop = fo.get('fstop', 2.8); cd.dof.aperture_blades = fo.get('blades', 0)
        def dist_of(k):
            if isinstance(k, (int, float)): return float(k)
            w = point_world(shot['points'][k]) if isinstance(k, str) else Vector(k)
            return (w - pos).length
        keys = fo.get('keys', []); d = dist_of(keys[0][1]) if keys else 3.0
        for k in keys[1:]:
            d = d + (dist_of(k[1]) - d) * smoother((t - k[0]) / fo.get('rack', 0.6))
        cd.dof.focus_distance = d
    else: cd.dof.use_dof = False
    bpy.context.view_layer.update()

# ---------- render ----------
sel = set(A.shot.split(',')) if A.shot else None
for shot in SP['shots']:
    if sel and shot['name'] not in sel: continue
    d = os.path.join(OUT, shot['name']); os.makedirs(d, exist_ok=True)
    n = int(round(shot['dur'] * FPS))
    if A.still is not None: ks = [min(n - 1, int(round(A.still * FPS)))]
    elif A.frames: a, b = (int(v) for v in A.frames.split(':')); ks = list(range(a, min(b, n)))
    else: ks = list(range(n))
    pts = {k: [] for k in shot.get('points', {})}; times = []; t_all = time.time()
    for k in ks:
        t = k / FPS; sc.frame_set(k); apply(shot, t)
        ext_ = 'jpg' if FMT == 'jpg' else 'png'
        sc.render.filepath = os.path.join(d, f'still-{A.still:.2f}.{ext_}' if A.still is not None else f'{k + 1:04d}.{ext_}')
        t0 = time.time(); bpy.ops.render.render(write_still=True); times.append(time.time() - t0)
        print(f'MR_FRAME {shot["name"]} {k + 1}/{n} t={t:.3f} {times[-1] * 1000:.0f} ms', flush=True)
    info = {'shot': shot['name'], 'frames': len(ks), 'count': n, 'fps': FPS, 'res': f'{W}x{H}', 'scale': A.scale, 'samples': SAMPLES,
            'engine': ENGINE, 'total_s': round(time.time() - t_all, 2), 'mean_ms': round(1000 * sum(times) / max(1, len(times))),
            'first_ms': round(1000 * times[0]) if times else 0, 'blender': bpy.app.version_string}
    json.dump(info, open(os.path.join(d, 'render.json'), 'w'), indent=1)
    if A.still is None and pts:
        # the 2D track of every point, for all n frames (cheap: no render), so a partial re-render keeps it whole
        for k in range(n):
            apply(shot, k / FPS)
            for name, p in shot.get('points', {}).items():
                w = point_world(p); v = world_to_camera_view(sc, cam, w)
                pts[name].append([round(v.x * W, 2), round((1 - v.y) * H, 2), round(v.z, 4), int(0 <= v.x <= 1 and 0 <= v.y <= 1 and v.z > 0)])
        P = {'fps': FPS, 'w': W, 'h': H, 'count': n, 'pts': pts}
        json.dump(P, open(os.path.join(d, 'points.json'), 'w'))
        with open(os.path.join(d, 'points.js'), 'w') as f:
            f.write('window.STUDIO_POINTS = window.STUDIO_POINTS || {};\nwindow.STUDIO_POINTS[' + json.dumps(shot['name']) + '] = ' + json.dumps(P) + ';\n')
    print('MR_DONE ' + json.dumps(info), flush=True)
