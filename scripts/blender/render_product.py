# render_product.py: a headless Blender product shot as a deterministic PNG sequence (RGBA, alpha background).
# Frame k is rendered at t = k / fps; every transform is a pure function of t (set before each frame), so any frame
# can be re-rendered alone and matches. Run through blender.mjs, or directly:
#
#   Blender -b --factory-startup -P render_product.py -- --primitive phone --out frames/ --fps 30 --dur 6 \
#       --cam turntable --hdri studio --res 1080x1920 --samples 64 --engine eevee
#
# --model x.glb|x.gltf|x.obj|x.fbx   or --primitive phone|icon|card|box|puck  (the product, centred and scaled to ~1.6 units)
#   phone: --screen ui.png (the UI on the display, emissive under a glossy coat; corners masked by the PNG alpha or
#          rounded here), --screen-strength 1.6; side buttons, camera plateau with lenses and flash
#   icon:  a ceramic squircle with --glyph (a letter or two) extruded in --accent metal on its face
#   card:  a payment-style card in --color metal, gold chip with contacts, embossed --label (number line)
#   box:   a packaging box with a lid seam, a --accent band and --label printed on the front
#   --font path/to/font.ttf for glyph and label text (default: Blender's built-in sans)
# --cam turntable (object spins --spin deg/s) | push (camera dollies in --push %/s) | orbit (camera arcs --arc deg/s)
#       all moves are constant and already moving on frame 0 (enter moving); --land 0.8 eases the last 0.8 s to a hold
# --hdri studio (built-in soft-box rig, no file) | path/to/env.hdr|.exr  (--hdri-strength 1)
# --engine eevee (default, fast) | cycles (--device metal|cpu; Metal GPU on Apple silicon)
# --res 1080x1920  --samples 64  --fps 30  --dur 6  --frames 0:10 (a part)  --color '#9d978d' (primitive metal)
# --lens 70 (mm)  --dof 0 (f-stop; 0 = off)  --floor (a shadow-catcher floor, Cycles only)  --opaque (no alpha)
# --still 2.5 (one frame at that time, for look-dev)
# Output: <out>/0001.png ... (1-based, like ffmpeg, so Footage.add(..., { pattern: '%04d.png' }) reads it) and
# <out>/render.json with timings.
import bpy, sys, math, os, time, json, argparse
from mathutils import Vector, Euler, Matrix

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
ap = argparse.ArgumentParser()
ap.add_argument('--model'); ap.add_argument('--primitive', default='phone')
ap.add_argument('--out', default='frames'); ap.add_argument('--fps', type=float, default=30); ap.add_argument('--dur', type=float, default=6)
ap.add_argument('--cam', default='turntable', choices=['turntable', 'push', 'orbit'])
ap.add_argument('--spin', type=float, default=14); ap.add_argument('--push', type=float, default=0.04); ap.add_argument('--arc', type=float, default=2.5)
ap.add_argument('--land', type=float, default=0)
ap.add_argument('--hdri', default='studio'); ap.add_argument('--hdri-strength', type=float, default=1)
ap.add_argument('--res', default='1080x1920'); ap.add_argument('--samples', type=int, default=64)
ap.add_argument('--engine', default='eevee', choices=['eevee', 'cycles']); ap.add_argument('--device', default='metal')
ap.add_argument('--frames'); ap.add_argument('--still', type=float)
ap.add_argument('--color', default='#9d978d'); ap.add_argument('--lens', type=float, default=70); ap.add_argument('--dof', type=float, default=0)
ap.add_argument('--floor', action='store_true'); ap.add_argument('--opaque', action='store_true')
ap.add_argument('--screen'); ap.add_argument('--screen-strength', type=float, default=1.6)
ap.add_argument('--glyph', default='M'); ap.add_argument('--label', default=''); ap.add_argument('--accent', default='#ff5a1f'); ap.add_argument('--font')
A = ap.parse_args(argv)

def hexrgb(h):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c) + (1,)

# ---------- empty scene ----------
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
W, H = (int(v) for v in A.res.lower().split('x'))
sc.render.resolution_x, sc.render.resolution_y, sc.render.resolution_percentage = W, H, 100
sc.render.fps = int(round(A.fps)); sc.render.fps_base = sc.render.fps / A.fps
sc.render.film_transparent = not A.opaque
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB' if A.opaque else 'RGBA'
sc.render.image_settings.color_depth = '8'
try:
    sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
except Exception:
    try: sc.view_settings.view_transform = 'Filmic'
    except Exception: pass

if A.engine == 'eevee':
    sc.render.engine = 'BLENDER_EEVEE' if 'BLENDER_EEVEE' in [e.identifier for e in bpy.types.RenderSettings.bl_rna.properties['engine'].enum_items] else 'BLENDER_EEVEE_NEXT'
    ee = sc.eevee; ee.taa_render_samples = A.samples
    for k, v in (('use_raytracing', True), ('use_shadows', True), ('ray_tracing_method', 'SCREEN'), ('use_gtao', True), ('use_bloom', False)):
        if hasattr(ee, k):
            try: setattr(ee, k, v)
            except Exception: pass
    if hasattr(ee, 'ray_tracing_options'):
        try: ee.ray_tracing_options.resolution_scale = '1'
        except Exception: pass
else:
    sc.render.engine = 'CYCLES'
    cy = sc.cycles; cy.samples = A.samples; cy.use_denoising = True; cy.seed = 0; cy.use_animated_seed = True   # noise is a function of the frame
    if A.device != 'cpu':
        prefs = bpy.context.preferences.addons['cycles'].preferences
        try:
            prefs.compute_device_type = A.device.upper(); prefs.get_devices()
            for d in prefs.devices: d.use = True
            cy.device = 'GPU'
        except Exception as e:
            print('render_product: GPU unavailable, using CPU:', e)

# ---------- materials ----------
def principled(name, color, metal=0.0, rough=0.4, coat=0.0, trans=0.0, ior=1.5, emit=None, emit_strength=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = hexrgb(color) if isinstance(color, str) else color
    b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    for key, val in (('Coat Weight', coat), ('Transmission Weight', trans), ('IOR', ior)):
        if key in b.inputs: b.inputs[key].default_value = val
    if coat and 'Coat Roughness' in b.inputs: b.inputs['Coat Roughness'].default_value = 0.03
    if emit and 'Emission Color' in b.inputs:
        b.inputs['Emission Color'].default_value = hexrgb(emit); b.inputs['Emission Strength'].default_value = emit_strength
    return m

def aim(pos, target=Vector((0, 0, 0))):
    # rotation whose -Z looks at target with local Y as close to world up as possible (local X stays horizontal)
    z = (pos - target).normalized(); up = Vector((0, 0, 1)) if abs(z.z) < 0.99 else Vector((0, 1, 0))
    x = up.cross(z).normalized(); y = z.cross(x)
    return Matrix((x, y, z)).transposed().to_quaternion()

def link(obj, parent=None):
    bpy.context.scene.collection.objects.link(obj)
    if parent: obj.parent = parent
    return obj

def rounded_slab(name, w, h, d, r, soft, mat, parent):
    import bmesh
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(w, h, d), verts=bm.verts)
    edges = [e for e in bm.edges if abs((e.verts[0].co - e.verts[1].co).normalized().z) > 0.99]
    bmesh.ops.bevel(bm, geom=edges, offset=min(r, w / 2 - 1e-3, h / 2 - 1e-3), segments=18, profile=0.5, affect='EDGES')
    bm.to_mesh(me); bm.free()
    ob = link(bpy.data.objects.new(name, me), parent); ob.data.materials.append(mat)
    for p in ob.data.polygons: p.use_smooth = True
    if soft > 0:
        bv = ob.modifiers.new('soft', 'BEVEL'); bv.width = soft; bv.segments = 4; bv.limit_method = 'ANGLE'; bv.angle_limit = math.radians(40)
        bv.harden_normals = False
    if hasattr(ob.data, 'set_sharp_from_angle'):
        try: ob.data.set_sharp_from_angle(angle=math.radians(35))
        except Exception: pass
    return ob

def cylinder(name, r, depth, mat, parent, loc, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=64, radius=r, depth=depth, location=loc)
    ob = bpy.context.active_object; ob.data.materials.append(mat); ob.parent = parent
    for p in ob.data.polygons: p.use_smooth = smooth and abs(p.normal.z) < 0.5   # caps stay flat: a smoothed cap reads as a dome
    return ob

def box(name, sx, sy, sz, mat, parent, loc, bevel=0.004):
    bpy.ops.mesh.primitive_cube_add(size=1, location=loc); ob = bpy.context.active_object; ob.scale = (sx, sy, sz)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    ob.data.materials.append(mat); ob.parent = parent
    if bevel > 0:
        bv = ob.modifiers.new('soft', 'BEVEL'); bv.width = bevel; bv.segments = 4
    for p in ob.data.polygons: p.use_smooth = True
    return ob

FONT = bpy.data.fonts.load(os.path.abspath(A.font)) if A.font else None
def text(name, body, size, mat, parent, loc, extrude=0.004, bevel=0.0012, align='CENTER', spacing=1.0):
    # text standing in the XZ plane, facing -y (toward the camera), extruded toward the viewer
    cu = bpy.data.curves.new(name, 'FONT'); cu.body = body; cu.size = size; cu.extrude = extrude; cu.bevel_depth = bevel; cu.bevel_resolution = 3
    cu.align_x = align; cu.align_y = 'CENTER'; cu.space_character = spacing
    if FONT: cu.font = FONT
    ob = link(bpy.data.objects.new(name, cu), parent); ob.data.materials.append(mat)
    ob.location = loc; ob.rotation_euler = (math.radians(90), 0, 0)
    return ob

def screen_material(path, strength):
    m = bpy.data.materials.new('screen_ui'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = (0, 0, 0, 1); b.inputs['Roughness'].default_value = 0.05
    if 'Coat Weight' in b.inputs: b.inputs['Coat Weight'].default_value = 0.3; b.inputs['Coat Roughness'].default_value = 0.22   # a soft sheen, not a mirror over the UI
    img = nt.nodes.new('ShaderNodeTexImage'); img.image = bpy.data.images.load(os.path.abspath(path)); img.interpolation = 'Cubic'
    nt.links.new(img.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = strength
    # outside the PNG's alpha the display is black glass, not a hole
    mix = nt.nodes.new('ShaderNodeMixRGB'); mix.inputs['Color1'].default_value = (0, 0, 0, 1)
    nt.links.new(img.outputs['Alpha'], mix.inputs['Fac']); nt.links.new(img.outputs['Color'], mix.inputs['Color2']); nt.links.new(mix.outputs['Color'], b.inputs['Emission Color'])
    return m

# ---------- the product ----------
root = link(bpy.data.objects.new('product', None))
metal = principled('metal', A.color, metal=1.0, rough=0.24, coat=0.3)
if A.model:
    ext = os.path.splitext(A.model)[1].lower()
    before = set(bpy.data.objects)
    if ext in ('.glb', '.gltf'): bpy.ops.import_scene.gltf(filepath=os.path.abspath(A.model))
    elif ext == '.obj': bpy.ops.wm.obj_import(filepath=os.path.abspath(A.model))
    elif ext == '.fbx': bpy.ops.import_scene.fbx(filepath=os.path.abspath(A.model))
    else: sys.exit(f'render_product: unsupported model {ext}')
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        if o.parent is None: o.parent = root
    bpy.context.view_layer.update()
    pts = [o.matrix_world @ Vector(c) for o in new if o.type == 'MESH' for c in o.bound_box]
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts))); hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    s = 1.6 / max(hi - lo); ctr = (lo + hi) / 2
    for o in new:
        if o.parent == root: o.location = (o.location - ctr) * s; o.scale = o.scale * s
elif A.primitive == 'phone':
    # Blender is z-up: the phone stands on its long side along z, screen facing -y (toward the camera)
    w, h, d, r = 0.74, 1.54, 0.082, 0.12
    band = principled('band', A.color, metal=1.0, rough=0.22, coat=0.4)
    body = rounded_slab('body', w, h, d, r, 0.012, band, root); body.rotation_euler = (math.radians(90), 0, 0)
    back = principled('back', '#25292e', rough=0.26, coat=1.0)
    screen = principled('screen', '#020203', rough=0.04, coat=1.0, emit='#ffb27a', emit_strength=0.0)
    bk = rounded_slab('back', w - 0.02, h - 0.02, 0.006, r - 0.01, 0.002, back, root); bk.rotation_euler = (math.radians(90), 0, 0); bk.location = (0, d / 2 + 0.001, 0)
    fr = rounded_slab('front', w - 0.02, h - 0.02, 0.006, r - 0.01, 0.002, screen, root); fr.rotation_euler = (math.radians(90), 0, 0); fr.location = (0, -d / 2 - 0.001, 0)
    glassy = principled('plate', '#d6d8dc', rough=0.12, coat=1.0, trans=0.6)
    pw = w * 0.44
    pl = rounded_slab('camera', pw, pw, 0.014, pw * 0.24, 0.003, glassy, root); pl.rotation_euler = (math.radians(90), 0, 0)
    pl.location = (-w / 2 + pw / 2 + 0.05, d / 2 + 0.008, h / 2 - pw / 2 - 0.05)
    lens = principled('lens', '#020203', rough=0.03, coat=1.0); ring = principled('ring', A.color, metal=1.0, rough=0.16)
    for u, v in ((-0.25, 0.25), (-0.25, -0.25), (0.25, 0)):
        x, z = pl.location.x + u * pw, pl.location.z + v * pw
        c1 = cylinder('ring', pw * 0.17, 0.02, ring, root, (x, d / 2 + 0.016, z)); c1.rotation_euler = (math.radians(90), 0, 0)
        c2 = cylinder('lens', pw * 0.13, 0.022, lens, root, (x, d / 2 + 0.018, z)); c2.rotation_euler = (math.radians(90), 0, 0)
    fl = cylinder('flash', pw * 0.05, 0.016, principled('flashm', '#f6efe0', rough=0.3, coat=1.0), root, (pl.location.x + 0.25 * pw, d / 2 + 0.014, pl.location.z + 0.3 * pw)); fl.rotation_euler = (math.radians(90), 0, 0)
    # side buttons: power on the right, two volume keys and an action key on the left
    for sx, bz, bh in ((1, 0.22, 0.2), (-1, 0.38, 0.06), (-1, 0.24, 0.13), (-1, 0.07, 0.13)):
        box('button', 0.012, 0.032, bh, band, root, (sx * (w / 2 + 0.003), 0, bz), bevel=0.005)
    if A.screen:
        # the display: a paper-thin rounded slab (same corner as the glass) with UVs projected from position
        sw, sh = w - 0.034, h - 0.034
        sp = rounded_slab('display', sw, sh, 0.0004, r - 0.017, 0, screen_material(A.screen, A.screen_strength), root)
        uvl = sp.data.uv_layers.new(name='uv')
        for lp in sp.data.loops:
            co = sp.data.vertices[lp.vertex_index].co; uvl.data[lp.index].uv = (co.x / sw + 0.5, co.y / sh + 0.5)
        sp.rotation_euler = (math.radians(90), 0, 0); sp.location = (0, -d / 2 - 0.0045, 0)
elif A.primitive == 'icon':
    ceramic = principled('ceramic', '#ece8e1', rough=0.32, coat=1.0)
    ic = rounded_slab('icon', 1.2, 1.2, 0.22, 0.27, 0.06, ceramic, root); ic.rotation_euler = (math.radians(90), 0, 0)
    glyph = principled('glyph', A.accent, metal=1.0, rough=0.18, coat=0.5)
    text('glyph', A.glyph, 0.78 / max(1, len(A.glyph) ** 0.6), glyph, root, (0, -0.11, -0.02), extrude=0.03, bevel=0.008)
elif A.primitive == 'card':
    cw, chh, cd_ = 1.6, 1.0, 0.024
    body = principled('cardm', A.color, metal=1.0, rough=0.32, coat=0.6)
    cb = rounded_slab('card', cw, chh, cd_, 0.09, 0.004, body, root); cb.rotation_euler = (math.radians(90), 0, 0)
    gold = principled('chip', '#d6b15e', metal=1.0, rough=0.22)
    cx0, cz0 = -cw / 2 + 0.3, 0.08
    ch_ = rounded_slab('chip', 0.24, 0.18, 0.006, 0.03, 0.001, gold, root); ch_.rotation_euler = (math.radians(90), 0, 0); ch_.location = (cx0, -cd_ / 2 - 0.002, cz0)
    groove = principled('groove', '#5a4320', metal=1.0, rough=0.5)
    for gx in (-0.04, 0.04): box('groove', 0.004, 0.003, 0.18, groove, root, (cx0 + gx, -cd_ / 2 - 0.005, cz0), bevel=0)
    for gz in (-0.03, 0.03): box('groove', 0.24, 0.003, 0.004, groove, root, (cx0, -cd_ / 2 - 0.005, cz0 + gz), bevel=0)
    ink = principled('emboss', A.color, metal=1.0, rough=0.25, coat=0.6)
    text('number', A.label or '4421  0098  7730  1205', 0.1, ink, root, (-cw / 2 + 0.14, -cd_ / 2 - 0.004, -0.17), extrude=0.003, bevel=0.0012, align='LEFT', spacing=1.15)
    text('mark', 'VALID 12/29', 0.05, ink, root, (-cw / 2 + 0.14, -cd_ / 2 - 0.003, -0.33), extrude=0.002, bevel=0.0008, align='LEFT')
    acc = principled('accent', A.accent, rough=0.3, coat=1.0)
    for k, off in enumerate((-0.07, 0.07)): ring = cylinder('logo', 0.11, 0.004, acc if k else principled('acc2', '#ffb000', rough=0.3, coat=1.0), root, (cw / 2 - 0.3 + off, -cd_ / 2 - 0.002, -0.3)); ring.rotation_euler = (math.radians(90), 0, 0)
elif A.primitive == 'box':
    bw, bh, bd = 1.0, 1.3, 0.62
    paper = principled('paper', A.color if A.color != '#9d978d' else '#ece7dc', rough=0.62)
    box('body', bw, bd, bh * 0.82, paper, root, (0, 0, -bh * 0.09), bevel=0.01)
    box('lid', bw + 0.012, bd + 0.012, bh * 0.2, paper, root, (0, 0, bh * 0.4 - 0.004), bevel=0.012)
    band = principled('band', A.accent, rough=0.45)
    box('band', bw + 0.004, bd + 0.004, 0.09, band, root, (0, 0, -bh * 0.2), bevel=0.004)
    ink = principled('ink', '#1b1b1f', rough=0.5)
    text('label', A.label or 'MOTION', 0.17, ink, root, (0, -bd / 2 - 0.004, bh * 0.1), extrude=0.0008, bevel=0, spacing=1.2)
    text('sub', 'NO. 01  ·  500 G', 0.05, ink, root, (0, -bd / 2 - 0.004, bh * 0.0), extrude=0.0006, bevel=0, spacing=1.3)
elif A.primitive == 'puck':
    body = principled('puck', '#1d1e21', rough=0.5, coat=0.6)
    p = cylinder('puck', 0.75, 0.32, body, root, (0, 0, 0))
    bv = p.modifiers.new('soft', 'BEVEL'); bv.width = 0.08; bv.segments = 8; bv.limit_method = 'ANGLE'
    cylinder('top', 0.6, 0.02, metal, root, (0, 0, 0.165))
    root.rotation_euler = (math.radians(70), 0, 0)
else:
    sys.exit(f'render_product: unknown primitive {A.primitive}')

# ---------- light: a soft-box studio, or an HDRI ----------
world = bpy.data.worlds.new('world'); sc.world = world; world.use_nodes = True
nt = world.node_tree; bg = nt.nodes['Background']
if A.hdri == 'studio':
    bg.inputs['Color'].default_value = (0.008, 0.008, 0.009, 1); bg.inputs['Strength'].default_value = 1
    def area(name, size, power, loc, color=(1, 1, 1), shape='RECTANGLE', size_y=None):
        L = bpy.data.lights.new(name, 'AREA'); L.energy = power; L.color = color; L.shape = shape; L.size = size
        if size_y: L.size_y = size_y
        ob = link(bpy.data.objects.new(name, L)); ob.location = loc
        ob.rotation_euler = aim(Vector(loc)).to_euler()   # size along local x (horizontal), size_y along local y (vertical)
        return ob
    area('key', 1.2, 900, (-3.2, -3.0, 2.0), (1, 0.95, 0.88), size_y=4.5)      # tall warm strip, front left
    area('rim', 0.8, 1400, (3.0, 3.2, 1.4), (0.85, 0.92, 1), size_y=4.5)        # cool edge from behind right
    area('top', 4.0, 500, (0, 0, 4.5), shape='SQUARE')                           # overhead soft box
    area('fill', 3.0, 120, (3.5, -3.5, -0.5), (0.9, 0.95, 1), shape='SQUARE')                     # a hint of fill
else:
    env = nt.nodes.new('ShaderNodeTexEnvironment'); env.image = bpy.data.images.load(os.path.abspath(A.hdri))
    nt.links.new(env.outputs['Color'], bg.inputs['Color']); bg.inputs['Strength'].default_value = A.hdri_strength

if A.floor:
    bpy.ops.mesh.primitive_plane_add(size=40, location=(0, 0, -0.85)); fl = bpy.context.active_object
    fl.data.materials.append(principled('floor', '#0b0c0e', rough=0.35))
    if A.engine == 'cycles': fl.is_shadow_catcher = True

# ---------- camera ----------
cd = bpy.data.cameras.new('cam'); cd.lens = A.lens; cd.sensor_width = 36
cam = link(bpy.data.objects.new('cam', cd)); sc.camera = cam
# sensor fit AUTO: the 36 mm sensor spans the longer side of the frame
fov_v = 2 * math.atan((36 if H >= W else 36 * H / W) / 2 / cd.lens)
D0 = 1.15 / math.tan(fov_v / 2)                 # distance at which the ~1.6-unit product fills ~70 % of the frame height
if A.dof > 0:
    cd.dof.use_dof = True; cd.dof.aperture_fstop = A.dof; cd.dof.focus_distance = D0

def move_time(t, t1, land):
    # a constant move already at speed at t = 0, optionally easing to a hold over the last `land` s (closed form)
    if land <= 0: return t
    a = t1 - land
    if t <= a: return t
    x = min(1.0, (t - a) / land); return a + land * (x - x ** 3 + x ** 4 / 2)

def pose(t):
    s = move_time(t, A.dur, A.land)
    yaw0, pitch = math.radians(-24), math.radians(6)
    root.rotation_euler.z = 0; dist = D0; yaw = yaw0
    if A.cam == 'turntable': root.rotation_euler.z = math.radians(A.spin * s)
    elif A.cam == 'push': dist = D0 * 1.12 * math.exp(-A.push * s)
    elif A.cam == 'orbit': yaw = yaw0 + math.radians(A.arc * s)
    cam.location = (dist * math.sin(yaw) * math.cos(pitch), -dist * math.cos(yaw) * math.cos(pitch), dist * math.sin(pitch))
    cam.rotation_euler = aim(Vector(cam.location)).to_euler()
    if A.dof > 0: cd.dof.focus_distance = dist

# ---------- render ----------
os.makedirs(A.out, exist_ok=True)
n = int(round(A.dur * A.fps))
if A.still is not None: ks = [int(round(A.still * A.fps))]
elif A.frames: a, b = (int(v) for v in A.frames.split(':')); ks = list(range(a, min(b, n)))
else: ks = list(range(n))
times = []; t_all = time.time()
for k in ks:
    t = k / A.fps; sc.frame_set(k); pose(t); bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(os.path.abspath(A.out), f'{k + 1:04d}.png')
    t0 = time.time(); bpy.ops.render.render(write_still=True); times.append(time.time() - t0)
    print(f'MR_FRAME {k + 1}/{n} t={t:.3f} {times[-1] * 1000:.0f} ms', flush=True)
info = {'frames': len(ks), 'total_s': round(time.time() - t_all, 2), 'mean_ms': round(1000 * sum(times) / max(1, len(times))),
        'first_ms': round(1000 * times[0]) if times else 0, 'engine': A.engine, 'samples': A.samples, 'res': A.res, 'fps': A.fps, 'cam': A.cam,
        'blender': bpy.app.version_string}
with open(os.path.join(A.out, 'render.json'), 'w') as f: json.dump(info, f, indent=1)
print('MR_DONE ' + json.dumps(info), flush=True)
