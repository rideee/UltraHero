"""Ultra Hero – build a standalone Blender study or attach live parameter updates."""
import json
import math
import sys
import traceback
from pathlib import Path

import bpy
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[2]
STYLE = Path(__file__).with_name("style.json")
OUT = ROOT / "local/gems"
OUT.mkdir(parents=True, exist_ok=True)
FILE = OUT / "UltraHero.blend"
NOTE_SCALE = 1.075  # diameter 0.430 on a lane of width 0.5
FRET_SCALE = .93    # diameter 0.42966, keep vertical travel unchanged
SMALL_SCALE = .90
scene = bpy.context.scene


def settings():
    p = json.loads(STYLE.read_text(encoding="utf-8-sig"))
    for key, low, high in [('pearl_radius', .065, .116), ('note_height', .7, 1.4),
                           ('rim_width', .6, 1.4), ('travel', .001, .034)]:
        if not low <= p[key] <= high:
            raise ValueError(key)
    if len(p['green']) != 3 or not all(0 <= c <= 1 for c in p['green']):
        raise ValueError('green')
    return p


def material(name, color, metal, rough, glow=0):
    m = bpy.data.materials.new(name)
    shader = m.node_tree.nodes.get('Principled BSDF').inputs
    for prop, value in [('Base Color', (*color, 1)), ('Metallic', metal),
                        ('Roughness', rough), ('Emission Color', (*color, 1)),
                        ('Emission Strength', glow), ('Coat Weight', .28 if rough < .4 else 0)]:
        shader[prop].default_value = value
    m.diffuse_color = (*color, 1)
    return m


def link(name, data, group):
    ob = bpy.data.objects.new(name, data)
    group.objects.link(ob)
    return ob


def collection(name):
    group = bpy.data.collections.new(name)
    scene.collection.children.link(group)
    return group


def lathe(group, name, profile, mat, parent, segments=80, arc=360, start=0):
    # Close near-axis profiles with solid caps instead of leaving a central pinhole.
    verts, faces = [], []
    closed = arc == 360
    for i in range(segments + (not closed)):
        a = math.radians(start + i * arc / segments)
        for r, h in profile:
            verts.append((r * math.cos(a), r * math.sin(a), h))
    k = len(profile)
    for i in range(segments):
        j = (i + 1) % (segments if closed else segments + 1)
        for n in range(k):
            m = (n + 1) % k
            faces.append((i*k+n, j*k+n, j*k+m, i*k+m))
    if not closed:
        faces.extend([tuple(range(k)), tuple(range(len(verts)-1, len(verts)-k-1, -1))])
    if closed and profile[0][0] <= .001 and profile[-1][0] <= .001:
        faces = [face for idx,face in enumerate(faces) if idx % k != k-1]
        faces.extend([tuple(reversed(range(0,len(verts),k))),tuple(range(k-1,len(verts),k))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    mesh.set_sharp_from_angle(angle=math.radians(42))
    for face in mesh.polygons:
        face.use_smooth = True
    obj = link(name, mesh, group)
    obj.parent = parent
    mesh.materials.append(mat)
    return obj


def band(group, parent, name, mat, r, inner, z, height, bevel, **kwargs):
    b, top = bevel, z + height
    profile = [(inner,z), (r-b,z), (r,z+b), (r,top-b), (r-b,top)]
    profile.extend([(inner,top)] if inner <= .001 else [(inner+b,top), (inner,top-b)])
    return lathe(group, name, profile, mat, parent, **kwargs)


def camera(name, pos, target, group, lens=62):
    cam = link(name, bpy.data.cameras.new(name), group)
    cam.data.lens = lens
    cam.data.clip_start = .01
    cam.location = pos
    cam.rotation_euler = (Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
    return cam


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    scene.name = 'Ultra Hero | STRUM'
    note, fret, studio, road = map(collection, ['01 STRUM', '02 FRET', '03 Studio', '04 Highway'])
    dark = material('Graphite', (.019,.024,.036), .68, .25)
    rubber = material('Rubber', (.004,.006,.009), .04, .46)
    silver = material('Chrome', (.69,.75,.84), .94, .17)
    green = material('Candy', settings()['green'], .38, .3)
    light = material('LED', (.04,.46,.1), .22, .31, .3)
    pearl = material('Porcelain', (.76,.78,.81), .12, .32, .06)
    satin = material('Satin silver',(.59,.62,.65),.53,.32)
    black = material('Black steel',(.022,.023,.026),.50,.36)
    ground = material('Slate', (.012,.016,.027), .16, .41)

    n = link('STRUM', None, note)
    n.scale = (NOTE_SCALE,)*3
    n['size'] = NOTE_SCALE
    n.location.x = -.26
    band(note,n,'Rim',satin,.196,.001,0,.034,.004)
    band(note,n,'Seam',rubber,.2,.096,.033,.016,.004)
    lathe(note,'Shell',[(.082,.047),(.196,.047),(.198,.051),(.195,.058),
          (.121,.101),(.11,.104),(.082,.104)],green,n)
    band(note,n,'Collar',dark,.116,.001,.1,.019,.004)
    lathe(note,'Pearl',[(.0001,.115),(.075,.115),(.079,.119),(.079,.132),
          (.076,.137),(.064,.14),(.0001,.141)],pearl,n)

    f = link('FRET',None,fret)
    f.scale.xy = (FRET_SCALE, FRET_SCALE)
    f.location.x = .26
    band(fret,f,'Foot',rubber,.228,.001,0,.008,.002)
    band(fret,f,'Surround',green,.231,.192,.005,.021,.004)
    band(fret,f,'Divider',rubber,.201,.194,.009,.02,.002)
    lathe(fret,'Bowl',[(.14,.008),(.195,.008),(.195,.028),(.19,.032),
          (.183,.032),(.148,.018),(.14,.014)],satin,f)
    guide = link('Travel',None,fret)
    guide.parent = f
    push = link('Press',None,fret)
    push.parent = guide
    lathe(fret,'Plunger',[(.001,.027),(.138,.027),(.138,.033),(.121,.052),
          (.001,.052)],green,push)
    lathe(fret,'Key',[(.001,.049),(.118,.049),(.123,.052),(.122,.058),
          (.114,.062),(.082,.066),(.001,.068)],black,push)
    scene.frame_start, scene.frame_end = 1, 60
    scene.render.fps = 30
    for frame, value in [(1,0),(16,0),(19,-1),(34,-1),(38,0),(60,0)]:
        push.location.z = value
        push.keyframe_insert(data_path='location',index=2,frame=frame)
    scene.frame_set(1)

    def plane(name, x, y, w, length, z, mat, group):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([(x+i*w/2,y+j*length/2,z) for i,j in
                         [(-1,-1),(1,-1),(1,1),(-1,1)]],[],[(0,1,2,3)])
        mesh.materials.append(mat)
        link(name,mesh,group)
    plane('Studio',0,0,12,12,-.001,ground,studio)
    plane('Backdrop',12,12,95,60,-.1,rubber,road)
    plane('Horizon',12,0,50,24,0,rubber,road)
    scene.objects['Horizon'].rotation_euler.x = math.pi / 2
    scene.objects['Horizon'].location.y = 14
    scene.camera = camera('01 Studio',(0,-1.69,1.055),(0,0,.05),studio)
    camera('02 Detail',(-.48,-.78,.44),(-.26,0,.05),studio,65)
    # Offset a second set by 12 m. Three.js (x,y,z) maps to Blender (x,-z,y).
    cam = camera('03 Highway',(12,-3,1.8),(12,3.5,0),road)
    cam.data.lens = 36 / (2 * math.tan(math.pi/8) * 16/9)
    plane('Track',12,4,2.5,12,-.001,ground,road)
    for i in range(6):
        plane('Rail',10.75+i*.5,4,.008,12,0,silver,road)
    for i in range(11):
        plane('Beat',12,i,2.5,.012,0,dark,road)
    for group, y, x in [(fret,0,.26)]+[(note,y,-.26) for y in (.63,1.5,3,5,8)]:
        inst = link('Lane 1',None,road)
        inst.instance_type = 'COLLECTION'
        inst.instance_collection = group
        inst.location = (11-x,y,0)
    world = scene.world = bpy.data.worlds.new('Studio HDR')
    nodes = world.node_tree.nodes
    env = nodes.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(bpy.context.preferences.studio_lights['studio.exr'].path)
    env.image.pack()
    world.node_tree.links.new(env.outputs[0],nodes.get('Background').inputs[0])
    nodes.get('Background').inputs[1].default_value = .52
    for pos, power, size, color in [((-1,-.8,1.8),52,1.3,(1,.97,.91)),
                                    ((1.5,.4,.85),26,.8,(.62,.8,1))]:
        data = bpy.data.lights.new('Softbox','AREA')
        data.energy, data.shape, data.size, data.size_y, data.color = power,'RECTANGLE',size,.28,color
        ob = link('Softbox',data,studio)
        ob.location = pos
        ob.rotation_euler = (-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1120,630
    scene.render.resolution_percentage = 100
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.overlay.show_overlays = False
            space.region_3d.view_distance = 1.4
            space.region_3d.view_location = (0,0,.05)
            space.region_3d.view_perspective = 'CAMERA'
            space.region_3d.view_camera_zoom = 16
            space.shading.type = 'MATERIAL'
            space.shading.use_scene_world = True
            space.shading.use_scene_lights = True


def comparison():
    scene.name = 'Ultra Hero | Five lanes'
    for obj in list(bpy.data.collections['04 Highway'].objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    studio = bpy.data.collections['03 Studio']
    cam = camera('04 Comparison',(0,-4,2.45),(0,0,.05),studio)
    cam.data.type = 'ORTHO'
    cam.data.ortho_scale = 2.8
    scene.camera = cam
    scene.render.resolution_x, scene.render.resolution_y = 1440,810
    for obj in list(studio.objects):
        if obj.type == 'LIGHT':
            obj.location *= 2.5
            obj.data.energy *= 6.25
            obj.data.size *= 2.5
            obj.data.size_y *= 2.5
        elif obj.type == 'CAMERA' and obj != cam:
            bpy.data.objects.remove(obj, do_unlink=True)
    mats = bpy.data.materials
    white = material('HOPO light',(.9,.97,1),.08,.32,1.65)
    tint = mats['Black steel']
    palette = settings()
    colors = [('Green',None)]+[(k.title(),palette[k]) for k in ('red','yellow','blue','orange')]
    for i,(name,rgb) in enumerate(colors):
        candy, led = mats['Candy'], mats['LED']
        if rgb:
            candy = material(name,rgb,.38,.3)
            led = material(name+' LED',tuple(.04+1.4*c for c in rgb),.22,.31,.3)
        for kind,y in [('STRUM',.93),('HOPO',.31),('TAP',-.31),('FRET',-.93)]:
            source = bpy.data.collections['02 FRET' if kind=='FRET' else '01 STRUM']
            root = source.objects['FRET' if kind=='FRET' else 'STRUM']
            if not i and kind in ('STRUM','FRET'):
                root.location = (-1,y,0)
                continue
            group = collection(name+' '+kind)
            copies = {ob:ob.copy() for ob in source.objects}
            replace = {'Candy':candy,'LED':led}
            if kind=='HOPO':
                replace.update(Graphite=white,Porcelain=white)
            if kind=='TAP':
                replace.update(Porcelain=tint,Graphite=led)
            for old,new in copies.items():
                group.objects.link(new)
                new.name = group.name+' '+old.name
                new.parent = copies.get(old.parent)
                for slot in new.material_slots:
                    mat = replace.get(slot.material.name)
                    if mat:
                        slot.link = 'OBJECT'
                        slot.material = mat
            copies[root].location = (i*.5-1,y,0)
            if kind in ('HOPO','TAP'):
                copies[root].scale *= SMALL_SCALE
    for obj in scene.objects:
        if obj.name.endswith('STRUM'):
            obj['size'] = obj.scale.x
    scene.frame_set(1)


def plate(group, root, name, outline, bottom, top, bevel, mat):
    """Bevel a solid extrusion of a counterclockwise polygon."""
    count = len(outline)
    verts = [(x,y,z) for z in (bottom,top) for x,y in outline]
    faces = [tuple(reversed(range(count))),tuple(range(count,2*count))]
    for i in range(count):
        j = (i+1)%count
        faces.append((i,j,j+count,i+count))
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    obj = link(name,mesh,group)
    obj.parent = root
    mesh.materials.append(mat)
    mod = obj.modifiers.new('Polished edge','BEVEL')
    mod.width, mod.segments = bevel, 4
    mod.harden_normals = True
    return obj


def star(radius):
    points = []
    for i in range(10):
        a = math.pi/2 + i*math.pi/5
        r = radius * (.53 if i%2 else 1)
        points.append((r*math.cos(a),r*math.sin(a)*1.17))
    return points


def capsule(half, r):
    return [(s*(half-r+r*math.cos(a)),s*r*math.sin(a))
            for s in (1,-1) for a in [math.pi*(i/16-.5) for i in range(17)]]


def specials():
    comparison()
    scene.name = 'Ultra Hero | Ultra + Open'
    scene.camera.name = '05 Ultra'
    scene.camera.data.ortho_scale = 2.76
    scene.render.resolution_x, scene.render.resolution_y = 1200,1160
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            area.spaces.active.region_3d.view_camera_zoom = -5
    mats = bpy.data.materials
    metal, ink = mats['Chrome'], mats['Graphite']
    violet = material('Violet',(.32,.016,.51),.32,.3,.04)
    lilac = material('Lilac',(.58,.12,.87),.25,.3,.14)
    ice = material('Ultra',(.08,.75,1),.18,.21,2.1)
    # Keep only studio lighting and the camera from the comparison scene.
    for group in list(scene.collection.children):
        if group.name != '03 Studio':
            for obj in list(group.objects):
                bpy.data.objects.remove(obj,do_unlink=True)
            bpy.data.collections.remove(group)
    for row,kind in enumerate(('STRUM','HOPO','TAP')):
        group = collection('Stars '+kind)
        center = mats[('Porcelain','HOPO light','Black steel')[row]]
        for i,col in enumerate(('Candy','Red','Yellow','Blue','Orange')):
            root = link(col+' Ultra '+kind,None,group)
            root.location = (i*.5-1,2.04-row*.67,0)
            root['size'] = 1 if not row else SMALL_SCALE
            root.scale = (root['size'],)*3
            plate(group,root,'Sole',star(.249),0,.033,.009,ink)
            plate(group,root,'Silver',star(.252),.016,.047,.01,metal)
            plate(group,root,'Glow',star(.231),.044,.056,.004,ice)
            plate(group,root,'Enamel',star(.218),.051,.092,.014,mats[col])
            edge = (ink,center,mats['LED' if not i else col+' LED'])[row]
            band(group,root,'Bead',edge,.094,.001,.087,.019,.005)
            lathe(group,'Lens',[(.0001,.101),(.068,.101),(.073,.107),
                  (.069,.114),(.05,.119),(.0001,.122)],center,root)
        for ultra in (False,True):
            name = ('Ultra Open ' if ultra else 'Open ')+kind
            group = collection(name)
            root = link(name,None,group)
            root.location.y = .07-row*.424-int(ultra)*1.42
            root['size'] = 1
            plate(group,root,'Base',capsule(1.188,.093),0,.018,.005,mats['Satin silver'])
            plate(group,root,'Edge',capsule(1.182,.088),.016,.036,.007,ink)
            plate(group,root,'Resin',capsule(1.155,.067),.034,.058,.011,violet)
            plate(group,root,'Core',capsule(1.125,.031),.055,.062,.003,
                  (lilac,center,center)[row])
            if ultra:
                for side in (-1,1):
                    obj = plate(group,root,'Badge',star(.055),.062,.07,.002,ice)
                    obj.location.x = side*1.07
    assert sum('size' in obj for obj in scene.objects)==21


def apply(p):
    objects = scene.objects
    for obj in objects:
        part = obj.name.split()[-1]
        if part == 'STRUM' or 'size' in obj:
            obj.scale.z = obj.get('size',1)*p['note_height']
        elif part == 'Lens':
            obj.scale.xy = [p['pearl_radius']/.097]*2
        elif part == 'Pearl':
            obj.scale.xy = [p['pearl_radius']/.079]*2
        elif part == 'Rim':
            obj.scale.z = p['rim_width']
        elif part == 'Travel':
            obj.scale.z = p['travel']
        elif part == 'Press':
            obj.scale.z = 1/p['travel']
    m = bpy.data.materials['Candy']
    inputs = m.node_tree.nodes.get('Principled BSDF').inputs
    for key in ('Base Color','Emission Color'):
        inputs[key].default_value = (*p['green'],1)
    m.diffuse_color = (*p['green'],1)


def watch():
    previous = STYLE.stat().st_mtime_ns if scene.get('style') == STYLE.read_text() else None
    def refresh():
        nonlocal previous
        try:
            stamp = STYLE.stat().st_mtime_ns
            if stamp != previous and bpy.context.mode == 'OBJECT':
                p = settings()
                apply(p)
                previous = stamp
                (OUT/'live.log').write_text(f'{stamp} {p}',encoding='utf8')
        except Exception:
            (OUT/'live.log').write_text(traceback.format_exc(),encoding='utf8')
        return .5
    bpy.app.timers.register(refresh, first_interval=.5)


def export_models():
    # One green template per shape. Runtime palettes replace Candy and LED.
    for special in (False, True):
        build()
        if special:
            specials()
        else:
            comparison()
        apply(settings())
        scene.frame_set(1)
        bpy.ops.object.select_all(action='DESELECT')
        roots = {}
        for obj in scene.objects:
            if obj.parent or obj.type != 'EMPTY':
                continue
            name = obj.name
            if special and (name.startswith('Candy Ultra ') or 'Open ' in name):
                roots[name.replace('Candy ','').replace(' ','_')] = obj
            elif not special and name in ('STRUM','FRET','Green HOPO STRUM','Green TAP STRUM'):
                roots[name.split()[1] if name.startswith('Green') else name] = obj
        assert len(roots) == (9 if special else 4), roots
        for key,root in roots.items():
            root.name = 'UH_'+key
            root.location = (0,0,0)
            for obj in [root,*root.children_recursive]:
                obj.select_set(True)
        path = STYLE.parent / ('special.glb' if special else 'standard.glb')
        bpy.context.view_layer.update()
        result = bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',
            use_selection=True,export_apply=True,export_animations=False,export_texcoords=False,
            export_cameras=False,export_lights=False,export_yup=True)
        assert 'FINISHED' in result


def fret_preview():
    build()
    apply(settings())
    scene.objects['STRUM'].hide_render = True
    for child in scene.objects['STRUM'].children_recursive:
        child.hide_render = True
    source = bpy.data.collections['02 FRET']
    group = collection('Pressed')
    copies = {ob:ob.copy() for ob in source.objects}
    for ob,copy in copies.items():
        group.objects.link(copy)
        copy.parent = copies.get(ob.parent)
        copy.animation_data_clear()
    scene.objects['FRET'].location.x = -.26
    copies[scene.objects['Press']].location.z = -1
    scene.frame_set(1)
    for name in ('Key','Bowl','Surround'):
        obj = scene.objects[name]
        shift = obj.matrix_world.translation.z-copies[obj].matrix_world.translation.z
        assert abs(shift-(settings()['travel'] if name=='Key' else 0)) < 1e-5
    scene.render.filepath = str(OUT/'frets.png')
    bpy.ops.render.render(write_still=True)


if '--sheet' in sys.argv:
    build()
    comparison()
    apply(settings())
    scene.frame_set(1)
    scene.render.filepath = str(OUT/'classic.png')
    bpy.ops.render.render(write_still=True)
elif '--frets' in sys.argv:
    fret_preview()
elif '--export' in sys.argv:
    export_models()
elif '--live' in sys.argv:
    watch()
else:
    build()
    compare = '--compare' in sys.argv
    special = '--specials' in sys.argv
    if special:
        specials()
        FILE = OUT / 'UltraOpen.blend'
    elif compare:
        comparison()
        FILE = OUT / 'Comparison.blend'
    apply(settings())
    scene['style'] = STYLE.read_text()
    for frame, expected in ([] if special else [(19,-settings()['travel']),(1,0)]):
        scene.frame_set(frame)
        keys = [o for o in scene.objects if o.name.split()[-1]=='Key']
        assert len(keys) == (5 if compare else 1)
        assert all(abs(o.matrix_world.translation.z - expected) < .00001 for o in keys)
    bpy.ops.wm.save_as_mainfile(filepath=str(FILE))
    for name in (['05 Ultra'] if special else ['04 Comparison'] if compare else ['01 Studio','03 Highway']):
        scene.camera = scene.objects[name]
        scene.render.filepath = str(OUT/(name+'.png'))
        bpy.ops.render.render(write_still=True)
