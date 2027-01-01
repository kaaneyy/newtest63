"""Run with Blender 4.3: blender -b -t 2 --python-exit-code 1 -P scripts/lyra/build.py"""
import math
from math import sin, cos, pi
from pathlib import Path
from collections import defaultdict

import bpy
from mathutils import Vector, Euler

folder = Path(__file__).resolve().parent
dest = folder.parents[1] / 'public/assets/characters/lyra'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = 30
vertices, faces, colors, smoothing = [], [], [], []
weights = defaultdict(list)


def mesh(group, color, verts, polys, smooth=True):
    base = len(vertices)
    vertices.extend(tuple(v) for v in verts)
    weights[group].extend(range(base, len(vertices)))
    rgb = tuple(i / 255 for i in bytes.fromhex(color.lstrip('#')))
    colors.extend([(*rgb, 1.0)] * len(verts))
    for poly in polys:
        faces.append(tuple(base + i for i in poly))
        smoothing.append(smooth)


def strip(group, color, rows, caps=True):
    n = len(rows[0])
    polys = []
    for j in range(len(rows)-1):
        for i in range(n):
            a = j*n+i
            b = j*n+(i+1)%n
            polys.append((a,b,b+n,a+n))
    if caps:
        polys.extend([tuple(reversed(range(n))),tuple(range(n*(len(rows)-1),n*len(rows)))])
    mesh(group,color,[p for row in rows for p in row],polys)


def loft(group,color,rows,n=20):
    strip(group,color,[[(x+rx*cos(i*2*pi/n),y+ry*sin(i*2*pi/n),z) for i in range(n)]
                       for x,y,z,rx,ry in rows])


def ball(group,color,center,radii,rot=(0,0,0),n=12,rings=8):
    x,y,z = radii
    matrix = Euler(rot).to_matrix()
    pts = []
    for j in range(1,rings):
        a = pi*j/rings
        for i in range(n):
            b = 2*pi*i/n
            pts.append((x*sin(a)*cos(b),y*sin(a)*sin(b),-z*cos(a)))
    low = len(pts)
    pts.extend([(0,0,-z),(0,0,z)])
    polys = []
    for i in range(n):
        k = (i+1)%n
        polys.extend([(low,k,i),(low+1,low-n+i,low-n+k)])
        for j in range(rings-2):
            a,b = n*j+i,n*j+k
            polys.append((a,b,b+n,a+n))
    mesh(group,color,[Vector(center)+matrix@Vector(p) for p in pts],polys)


def tube(group,color,points,radii,n=8):
    path = list(map(Vector,points))
    if isinstance(radii,(int,float)):
        radii = [radii]*len(path)
    rows = []
    axis = None
    for i,p in enumerate(path):
        direction = (path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        if axis is None or abs(direction.dot(axis)) > .995:
            axis = direction.orthogonal()
        ortho = direction.cross(axis).normalized()
        axis = ortho.cross(direction).normalized()
        rows.append([p + radii[i]*(axis*cos(j*2*pi/n)+ortho*sin(j*2*pi/n)) for j in range(n)])
    strip(group,color,rows)


def staff():
    gold, pale, ink = '#e49b49','#fff2ab','#33144b'
    def xyz(x,y,z):
        return (x-.32,y-.295,z)
    def line(color, pts, radius, n=7):
        tube('Staff',color,[xyz(*p) for p in pts], radius,n)
    def jewel(z,r,h,color):
        for k in range(6):
            a,b = k*pi/3,(k+1)*pi/3
            verts = [xyz(0,0,z-h),xyz(r*cos(a),r*sin(a),z),
                     xyz(r*cos(b),r*sin(b),z),xyz(0,0,z+h)]
            mesh('Staff',color[k%len(color)],verts,[(0,2,1),(3,1,2)],False)
    line(ink,[(0,0,.31),(0,0,.85),(0,0,1.39)],[.009,.014,.019],10)
    for z in [.36,.75,.94,1.21,1.25,1.36]:
        line(gold,[(0,0,z-.02),(0,0,z),(0,0,z+.02)],[.015,.024,.015])
    for k in [-1,1]:
        line(gold,[(k*.017*cos(i*.41),k*.017*sin(i*.41),.96+i*.009) for i in range(29)],.0035,5)
        line(gold,[(0,0,1.3),(k*.055,0,1.4),(k*.148,0,1.485),(k*.176,0,1.59),
                   (k*.138,0,1.683),(k*.091,0,1.719)], [.01,.025,.022,.017,.01,.0005])
    for i in range(8):
        a = i*pi/4
        r = .138 if i%2==0 else .094
        line(pale if i%2 else gold,[(0,0,1.557),(.054*cos(a),0,1.557+.054*sin(a)),
              (r*cos(a),0,1.557+r*sin(a))],[.017,.025,.0005],5)
    jewel(1.557,.067,.096,['#cd8aff','#7921e6','#ffe5ff'])
    jewel(.327,.023,.06,[gold,pale])
    jewel(1.747,.024,.054,['#dcabff','#9745f7'])


# World-aligned rest bones make clip rotations independent of Blender bone roll.
bones = {
    'Root':(None,(0,0,0)), 'Hips':('Root',(0,0,.85)), 'Spine':('Hips',(0,0,.98)),
    'Tabard':('Hips',(0,-.114,.95)),
    'Head':('Spine',(0,0,1.395)), 'Hair':('Head',(0,.13,1.62)),
    'Hat':('Head',(0,0,1.76)), 'Eyes':('Head',(0,-.2,1.58)), 'Cape':('Spine',(0,.1,1.25)),
}
for side,k in [('R',-1),('L',1)]:
    bones.update({
        'UpperArm'+side:('Spine',(k*.184,0,1.28)),
        'Forearm'+side:('UpperArm'+side,(k*.294,-.025,1.005)),
        'Hand'+side:('Forearm'+side,(k*.32,-.26,.89)),
        'Thigh'+side:('Hips',(k*.092,0,.85)),
        'Shin'+side:('Thigh'+side,(k*.108,-.036,.468)),
        'Foot'+side:('Shin'+side,(k*.124,0,.098)),
    })
bones['Staff'] = ('HandR',(-.32,-.295,.85))
arm = bpy.data.armatures.new('Astral Nova')
rig = bpy.data.objects.new('Lyra',arm)
scene.collection.objects.link(rig)
bpy.context.view_layer.objects.active = rig
bpy.ops.object.mode_set(mode='EDIT')
for name,(parent,p) in bones.items():
    bone = arm.edit_bones.new(name)
    bone.head = p
    bone.tail = Vector(p)+Vector((0,.084,0))
    if parent:
        bone.parent = arm.edit_bones[parent]
bpy.ops.object.mode_set(mode='OBJECT')
arm.display_type = 'STICK'
rig.animation_data_create()


def clip(name,duration,tracks):
    action = bpy.data.actions.new(name)
    action.use_fake_user = True
    rig.animation_data.action = action
    for key in bones:
        bone = rig.pose.bones[key]
        bone.rotation_mode = 'XYZ'
        neutral = (0,0,0)
        for t,angles,*extra in tracks.get(key,[(0,neutral),(duration,neutral)]):
            frame = round(t*scene.render.fps)
            bone.rotation_euler = tuple(math.radians(v) for v in angles)
            bone.location = extra[0] if extra and extra[0] is not None else neutral
            bone.scale = extra[1] if len(extra)>1 else (1,1,1)
            for channel in ('location','rotation_euler','scale'):
                bone.keyframe_insert(channel,frame=frame,group=key)
    for fc in action.fcurves:
        for point in fc.keyframe_points:
            point.interpolation = 'LINEAR'


def load(name):
    path = folder / (name+'.py')
    scope = globals().copy()
    exec(compile(path.read_text(),str(path),'exec'),scope)
    return scope


staff()
load('body')
load('head')
geo = bpy.data.meshes.new('Moonweave')
geo.from_pydata(vertices,[],faces)
geo.polygons.foreach_set('use_smooth',smoothing)
geo.validate()
geo.update()
paint = geo.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
paint.data.foreach_set('color_srgb',[c for rgba in colors for c in rgba])
obj = bpy.data.objects.new('Moonweave',geo)
scene.collection.objects.link(obj)
obj.parent = rig
for name,indices in weights.items():
    assert name in bones,name
    obj.vertex_groups.new(name=name).add(indices,1,'REPLACE')
obj.modifiers.new('Pose','ARMATURE').object = rig
mat = bpy.data.materials.new('Starlight')
mat.use_nodes = True
attr = mat.node_tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name = paint.name
shader = mat.node_tree.nodes.get('Principled BSDF')
mat.node_tree.links.new(attr.outputs['Color'],shader.inputs['Base Color'])
geo.materials.append(mat)
load('motion')['animate'](clip)
rig.animation_data.action = bpy.data.actions['Idle']
scene.frame_start = 0
scene.frame_end = int(rig.animation_data.action.frame_range[1])
scene.frame_set(0)
for area in bpy.context.screen.areas:
    if area.type == 'VIEW_3D':
        area.spaces.active.shading.color_type = 'VERTEX'
        area.spaces.active.region_3d.view_location = (0,0,1)
        area.spaces.active.region_3d.view_distance = 3.4
        area.spaces.active.region_3d.view_rotation = Euler((1.48,0,.31)).to_quaternion()
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(folder/'Lyra.blend'),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest/'lyra.glb'), export_format='GLB',
    export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
    export_vertex_color='ACTIVE',export_anim_single_armature=True,export_optimize_animation_size=True)
print(len(vertices),'vertices',sum(len(f)-2 for f in faces),'triangles')
