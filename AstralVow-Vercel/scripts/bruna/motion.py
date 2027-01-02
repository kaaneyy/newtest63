"""Bruna drives both wrists from the hammer, with elbows solved in spine space."""
from math import cos, sin, pi, degrees, radians
from mathutils import Euler, Vector


def animate(clip):
    def sequence(name, duration, pose):
        tracks, previous = {}, {}
        count = round(duration * animation_fps)
        for frame in range(count + 1):
            channels, height, reach, tilt, sweep = pose(frame/count)
            # Keep the lower hand above the belt as the massive head rises.
            rotation = Euler((0, radians(tilt), radians(sweep))).to_matrix()
            center = Vector((0, -reach, height))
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

            channels['Hammer'] = (angles('Hammer',rotation),tuple(center-Vector((0,-.295,.85))))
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
            for bone, value in channels.items():
                data = value if isinstance(value[0],tuple) else (value,)
                tracks.setdefault(bone,[]).append((frame/animation_fps,*data))
        clip(name,duration,tracks)

    def stance(bend=12, lean=7, twist=-9, lift=0, follow=0, blink=0):
        a = radians(bend)
        drop = .752*(1-cos(a)) + .072*sin(a)
        return {
            'Hips': ((0,0,0),(0,0,lift-drop)),
            'ThighR': (-bend-4,7,0), 'ShinR': (2*bend,0,0), 'FootR': (-bend+4,-7,-9),
            'ThighL': (-bend+4,-7,0), 'ShinL': (2*bend,0,0), 'FootL': (-bend-4,7,9),
            'Tabard': (-bend*.69,0,0),
            'Spine': (lean,0,twist),
            'Head': (-lean*.75, -twist*.08,-twist*.72),
            'Hair': (8+follow,follow*.28,twist*.55),
            'Cape': (9+follow,0,twist*.3),
            'Eyes': ((0,0,0),(0,0,0),(1,1,1-blink*.92)),
        }

    def idle(t):
        b = (1-cos(t*2*pi))/2
        blink = max(0,1-abs(t-.64)/.044)
        return (stance(12-3*b,7-3*b,-9+5*b,0,sin(t*2*pi)*4,blink),
                1.023+.024*b,.354,-16-3*b,0)
    sequence('Idle',2.5,idle)

    def run(t):
        sway, bob = cos(2*pi*t), sin(4*pi*t)
        p = stance(9,19+2*bob,-9+11*sway,.035*bob,28+10*bob)
        for s,k in [('R',1),('L',-1)]:
            knee = 32+28*sin(t*2*pi)*k
            thigh = -k*32*sway-knee*.53
            p['Thigh'+s] = (thigh,k*4,0)
            p['Shin'+s] = (knee,0,0)
            p['Foot'+s] = (-(thigh+knee)*.74,0,0)
        return p,1.11+.028*bob,.34,-15+5*sway,0
    sequence('Run',.67,run)

    def keyed(t, rows):
        for a,b in zip(rows,rows[1:]):
            if t <= b[0]:
                f = (t-a[0])/(b[0]-a[0])
                f = f*f*(3-2*f)
                return [x+(y-x)*f for x,y in zip(a[1:],b[1:])]

    # Bend, lean, twist, hip lift, braid follow, grip height, reach, tilt, sweep.
    rest = [12,7,-9,0,0,1.023,.354,-16,0]
    swing = [
        (0,*rest),(.16,25,13,12,0,9,1.1,.34,-23,3),
        (.37,9,-10,36,0,-5,1.43,.33,-58,4),
        (.54,29,30,-39,0,38,1.09,.413,25,-13),
        (.61,32,33,-43,0,54,1.10,.409,22,-10),
        (.8,19,13,-21,0,13,1.01,.373,1,-6),(1,*rest)]
    ward = [
        (0,*rest),(.17,29,18,6,0,12,1.06,.347,-9,5),
        (.37,6,-9,14,.018,-4,1.405,.399,-65,1),
        (.46,7,-6,1,.016,5,1.418,.401,-59,-4),
        (.54,25,8,-14,0,32,1.205,.408,-49,0),
        (.64,27,10,-16,0,16,1.205,.408,-49,0),
        (.8,16,3,-10,0,3,1.278,.404,-43,0),(1,*rest)]
    def heave(t, rows):
        bend,lean,twist,lift,follow,h,r,tilt,sweep = keyed(t,rows)
        return stance(bend,lean,twist,lift,follow),h,r,tilt,sweep
    sequence('Smash',.73,lambda t: heave(t,swing))
    sequence('Stonehaven',1.05,lambda t: heave(t,ward))

    def hurt(t):
        h = sin(pi*t)
        return stance(12+9*h,7-22*h,-9+21*h,0,11*h,h),1.023+.13*h,.354,-16+12*h,0
    sequence('Hurt',.23,hurt)

    def fall(t):
        angle,rise = keyed(t,[(0,0,0),(.2,-6,.034),(.77,-84,.255),(.88,-78,.29),(1,-85,.254)])
        p = stance(12+9*t,7-10*t,-9,0,4*t,min(1,t*4))
        p['Root'] = ((angle,0,0),(0,.12*t,rise))
        return p,1.023-.12*t,.354,-16+15*t,0
    sequence('Fall',.47,fall)
