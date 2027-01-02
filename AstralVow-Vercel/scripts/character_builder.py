"""Blender 4.3 character builder. Run via the appropriate character build.py."""
import math
from math import sin, cos, pi
from pathlib import Path
from collections import defaultdict

import bpy
from mathutils import Vector, Euler

folder = Path(__file__).resolve().parent
slug = character.lower()
dest = folder.parents[1] / 'public/assets/characters' / slug
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.fps = globals().get("animation_fps", 30)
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


# World-aligned rest bones make clip rotations independent of Blender bone roll.
bones = {
    'Root':(None,(0,0,0)), 'Hips':('Root',(0,0,.85)), 'Spine':('Hips',(0,0,.98)),
    'Tabard':('Hips',(0,-.114,.95)),
    'Head':('Spine',(0,0,1.395)), 'Hair':('Head',(0,.13,1.62)),
    'Eyes':('Head',(0,-.2,1.58)), 'Cape':('Spine',(0,.1,1.25)),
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
bones.update(accessories)
arm = bpy.data.armatures.new(skill)
rig = bpy.data.objects.new(character,arm)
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


def two_handed_pose(channels, previous, bone, height, reach, tilt, sweep, offset=0):
    """Place the weapon in spine space, then solve both wrists from its grip points."""
    from math import radians, degrees
    rotation = Euler((0, radians(tilt), radians(sweep))).to_matrix()
    center = Vector((offset, -reach, height))
    arms = []
    for side,k in [('R',-1), ('L',1)]:
        shoulder = Vector((k*.184,0,1.28))
        upper = Vector((k*.11,-.025,-.275))
        lower = Vector((k*.026,-.235,-.115))
        wrist = rotation @ Vector((k*.32,.035,.04))
        arms.append((side,k,shoulder,upper,lower,wrist))
    for _ in range(4):
        for side,k,shoulder,upper,lower,wrist in arms:
            v = center + wrist - shoulder
            excess = v.length - (upper.length+lower.length-.008)
            if excess > 0:
                center -= v.normalized()*excess

    def angles(key, matrix):
        euler = matrix.to_euler('XYZ',previous.get(key,Euler()))
        previous[key] = euler
        return tuple(map(degrees,euler))

    channels[bone] = (angles(bone,rotation),tuple(center-Vector((0,-.295,.85))))
    for side,k,shoulder,upper,lower,wrist in arms:
        arm = center + wrist - shoulder
        axis = arm.normalized()
        pole = Vector((k*.56, .42, -.75))
        pole = (pole-axis*pole.dot(axis)).normalized()
        along = (upper.length_squared-lower.length_squared+arm.length_squared)/(2*arm.length)
        elbow = axis*along + pole*max(0,upper.length_squared-along**2)**.5
        bicep = upper.rotation_difference(elbow).to_matrix()
        forearm = lower.rotation_difference(arm-elbow).to_matrix()
        for label,transform in [('UpperArm',bicep),
                                ('Forearm',bicep.transposed() @ forearm),
                                ('Hand',forearm.transposed() @ rotation)]:
            key = label+side
            channels[key] = angles(key,transform)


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


load('weapon')
load('body')
load('head')
geo = bpy.data.meshes.new(costume)
geo.from_pydata(vertices,[],faces)
geo.polygons.foreach_set('use_smooth',smoothing)
geo.validate()
geo.update()
paint = geo.color_attributes.new(name='Pigment',type='BYTE_COLOR',domain='POINT')
paint.data.foreach_set('color_srgb',[c for rgba in colors for c in rgba])
obj = bpy.data.objects.new(costume,geo)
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
bpy.ops.wm.save_as_mainfile(filepath=str(folder/(character+'.blend')),compress=True)
bpy.ops.export_scene.gltf(filepath=str(dest/(slug+'.glb')), export_format='GLB',
    export_animation_mode='ACTIONS',export_frame_range=False,export_force_sampling=True,
    export_vertex_color='ACTIVE',export_anim_single_armature=True,export_optimize_animation_size=True)
print(len(vertices),'vertices',sum(len(f)-2 for f in faces),'triangles')
