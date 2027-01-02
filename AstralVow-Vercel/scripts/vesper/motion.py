"""Vesper's paired blades. Blender +Z is up, -Y faces the target."""
from math import sin, cos, pi, radians, degrees
from mathutils import Euler


def animate(clip):
    def rotation(angles):
        return Euler(tuple(map(radians,angles))).to_matrix()

    def sequence(name, duration, frames):
        tracks, previous = {}, {}
        for phase, pose in frames:
            # Author the blades in body space to keep their cutting arcs clear
            # of the face as the shoulders turn. Solve the wrist-local rotation.
            for side in ('R', 'L'):
                key = 'Blade' + side
                heading, elevation = pose[key]
                arm = rotation(pose['Spine'])
                for bone in ['UpperArm', 'Forearm', 'Hand']:
                    arm = arm @ rotation(pose[bone + side])
                target = rotation((90-elevation,0,heading))
                local = arm.transposed() @ target
                previous[key] = local.to_euler('XYZ',previous.get(key,Euler()))
                pose[key] = tuple(map(degrees,previous[key]))
            for bone, value in pose.items():
                channels = value if isinstance(value[0], tuple) else (value,)
                tracks.setdefault(bone, []).append((duration*phase, *channels))
        clip(name,duration,tracks)

    def stance(bend=14, weight=0, forward=0, blink=0):
        # Symmetric knee flexion, right toe leading. The ankles counter-rotate.
        angle = radians(bend)
        drop = .752*(1-cos(angle)) + .072*sin(angle)
        return {
            'Hips': ((0,0,0),(weight,-forward,-drop)),
            'ThighR': (-bend-5,3,0), 'ShinR': (2*bend,0,0), 'FootR': (-bend+5,-3,0),
            'ThighL': (-bend+5,-3,0), 'ShinL': (2*bend,0,0), 'FootL': (-bend-5,3,0),
            'UpperArmR': (-20,9,0), 'ForearmR': (-4,0,0), 'HandR': (24,-7,0),
            'UpperArmL': (16,-10,0), 'ForearmL': (11,0,0), 'HandL': (20,7,0),
            'BladeR': (-24,32), 'BladeL': (94,-21),
            'Spine': (11,0,13), 'Head': (-9,0,-11),
            'Eyes': ((0,0,0),(0,0,0),(1,1,1-.94*blink)),
            'Hair': (12,0,0), 'Cape': (14,0,0),
            'Tabard': (-bend*.65,0,0),
        }

    def idle(t):
        a = t*2*pi
        wave = sin(a)
        breath = 1-cos(a)
        p = stance(14+1.5*breath, .018*wave, blink=max(0,1-abs(t-.65)/.035))
        p.update(Spine=(11-2*breath, 2*wave,13+4*wave),
                 Head=(-9+breath,-3*wave,-11-3*wave),
                 UpperArmR=(-20-5*breath,9,4*wave), ForearmL=(11+7*wave,0,0),
                 BladeR=(-24+7*wave,32+6*breath), BladeL=(94-7*wave,-21-5*wave),
                 Hair=(12+4*wave,6*sin(a-.5),0), Cape=(14+7*wave,0,5*wave))
        return p

    sequence('Idle',2.15,[(t,idle(t)) for t in sorted({i/16 for i in range(17)}|{.61,.65,.69})])

    gait = [(-31,17,-2),(-17,28,-11),(3,21,-18),(23,11,2),
            (27,29,-7),(6,68,-21),(-26,73,-33),(-39,46,-11)]

    def run(i):
        a = i*pi/4
        swing = cos(a)
        height = (-.021,-.037,-.022,.04)[i%4]
        p = stance()
        p.update(Hips=((0,0,0),(.018*sin(a),0,height)),
                 Spine=(29+2*sin(2*a),-4*swing,-14*swing),
                 Head=(-26,3*swing,12*swing), Hair=(45+8*sin(2*a-.4),10*swing,0),
                 Cape=(42+8*sin(2*a-1),0,-11*swing))
        for side,k in [('R',-1),('L',1)]:
            thigh, shin, ankle = gait[(i+(4 if k==1 else 0))%8]
            p['Thigh'+side] = (thigh,0,0)
            p['Shin'+side] = (shin,0,0)
            p['Foot'+side] = (ankle,0,0)
            p['UpperArm'+side] = (12-17*k*swing,-9*k,0)
            p['Forearm'+side] = (16-8*k*swing,0,0)
            p['Hand'+side] = (29,k*13,0)
            p['Blade'+side] = (k*151,-15+13*k*swing)
        p['Tabard'] = (.64*min(p['ThighL'][0],p['ThighR'][0]),0,0)
        return p

    sequence('Run',.48,[(i/8,run(i)) for i in range(9)])

    # Translation through the leap belongs to the game. Tuck, hang and absorb
    # the landing here, leaving the root at ground level.
    def leap(t, tuck, spread, bend):
        p = stance(bend)
        if t in (0,1):
            return p
        p.update(Spine=(13+19*tuck, -8*tuck, 13-36*tuck),
                 Head=(-10-20*tuck,4*tuck,-11+32*tuck),
                 UpperArmR=(-20+47*spread,9+40*spread,0),
                 UpperArmL=(16-46*spread,-10-49*spread,0),
                 BladeR=(-24-119*spread,32-21*spread),
                 BladeL=(94+18*spread,-21+30*spread),
                 Hair=(12+38*spread,18*tuck,0), Cape=(14+51*spread,0,18*tuck))
        if tuck:
            p.update(ThighR=(-bend-5-66*tuck,9,0), ShinR=(2*bend+51*tuck,0,0),
                     FootR=(21*tuck,0,0), ThighL=(-bend+5+21*tuck,-7,0),
                     ShinL=(2*bend+39*tuck,0,0), FootL=(-16*tuck,0,0),
                     Tabard=(-bend*.65-32*tuck,0,0))
        return p

    sequence('Leap',.69,[(t,leap(t,*args)) for t,*args in [
        (0,0,0,14),(.08,0,.18,28),(.19,.3,.56,6),(.35,.89,.95,8),
        (.48,1,1,10),(.62,.85,.97,9),(.78,.26,.8,8),(.87,0,.54,18),
        (.94,0,.32,29),(1,0,0,14)]])

    # Two diagonal cuts. The off hand chambers outside the first arc, then
    # sweeps up on the reversal. Each beat stores the two blade directions.
    prep = [
        # phase, twist, bend, right reach, left reach, right heading/elevation, left heading/elevation
        (0,13,14,0,0,-24,32,94,-21),
        (.14,-9,20,-.23,.14,-53,51,60,1),
        (.29,-36,27,-.64,.23,-115,42,39,8),
        (.38,-42,25,-.71,.18,-131,36,51,3),
        (.46,-9,18,.27,-.1,-68,25,92,-18),
        (.54,31,16,1,-.43,8,4,132,-31),
    ]
    slash = [
        (.62,48,19,.81,-.53,72,-28,144,-21),
        (.72,39,23,.42,-.31,56,-44,123,-14),
        (.84,21,18,.21,-.11,4,-26,103,-12),
        (.94,13,14,0,0,-29,19,92,-24),
    ]
    reap = [
        (.60,48,19,.72,-.67,62,-34,145,-32),
        (.65,31,26,.12,-.31,12,-61,104,-39),
        (.70,1,19,-.31,.42,-69,-39,56,-25),
        (.74,-32,16,-.47,1,-125,-18,-8,8),
        (.82,-44,20,-.58,.78,-144,-24,-65,46),
        (.91,-13,17,-.23,.18,-68,-3,18,33),
    ]

    def cut(t,twist,bend,right,left,az,el,bz,bl):
        active = max(right,left)
        p = stance(bend,.001*(13-twist),.16*active)
        p.update(Spine=(11+13*active,.19*(twist-13),twist),
                 Head=(-9-12*active,-.14*(twist-13),-.8*twist-.6),
                 UpperArmR=(-20-59*right,9-19*min(0,right),8*right),
                 ForearmR=(-4+31*right,0,7*right),
                 UpperArmL=(16-96*left,-10+22*min(0,left),-8*left),
                 ForearmL=(11+17*left,0,-7*left),
                 BladeR=(az,el),BladeL=(bz,bl),
                 Hair=(12+24*active,.32*(13-twist),0),
                 Cape=(14+33*active,0,.52*(13-twist)))
        return p

    for name,duration,tail in [('Slash',.73,slash), ('Reap',1.05,reap)]:
        beats = prep + tail + [(1,*prep[0][1:])]
        sequence(name,duration,[(t,cut(t,*args)) for t,*args in beats])

    def hurt(hit,lag):
        p = stance(14+8*hit,0,-.07*hit,hit)
        p.update(Spine=(11-31*hit,8*hit,13-25*hit), Head=(-9-9*lag,5*hit,-11+22*hit),
                 UpperArmR=(-20+28*hit,9+11*hit,0), UpperArmL=(16-18*hit,-10-17*hit,0),
                 BladeR=(-24-42*hit,32-56*hit), BladeL=(94-24*hit,-21+32*hit),
                 Hair=(12+21*lag,-12*hit,0), Cape=(14+17*lag,0,0))
        return p

    sequence('Hurt',.23,[(t,hurt(h,l)) for t,h,l in
             [(0,0,0),(.22,1,.33),(.43,.73,1),(.72,.19,.27),(1,0,0)]])

    def fall(t,angle,height):
        p = hurt(sin(pi*t),sin(pi*t))
        p.update(Root=((angle,0,-18*t),(0,.19*t,height)),
                 BladeR=(-24-64*t,32-21*t),BladeL=(94-5*t,-21+16*t),
                 Eyes=((0,0,0),(0,0,0),(1,1,max(.07,1-4*t))))
        return p

    sequence('Fall',.47,[(t,fall(t,a,z)) for t,a,z in [
        (0,0,0),(.19,-8,.06),(.46,-38,.17),(.68,-71,.25),
        (.8,-89,.24),(.9,-83,.29),(1,-87,.24)]])
