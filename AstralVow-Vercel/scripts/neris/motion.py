"""Archery poses in torso space, with two-link IK for both wrists."""
from math import sin, cos, radians, degrees, pi
from mathutils import Euler, Vector


def animate(clip):
    def curve(t, rows):
        for a,b in zip(rows,rows[1:]):
            if t <= b[0]:
                q = (t-a[0])/(b[0]-a[0])
                q = q*q*(3-2*q)
                return [x+(y-x)*q for x,y in zip(a[1:],b[1:])]

    def sequence(name, duration):
        tracks, previous = {}, {}
        count = round(duration*animation_fps)
        def angles(key,matrix):
            e = matrix.to_euler('XYZ',previous.get(key,Euler()))
            previous[key] = e
            return tuple(map(degrees,e))
        for frame in range(count+1):
            t = frame/count
            wave = sin(2*pi*t)
            breath = (1-cos(2*pi*t))*.5
            a = {}
            lean, twist, lift, knee = 4,-9,0,9
            fold, sweep, hair = 36,23,3
            aim = draw = recoil = blink = charge = 0
            if name=='Idle':
                lift = breath*.024
                lean -= breath*3
                twist += wave*4
                fold += wave*6
                sweep += breath*5
                hair += 4*wave
                blink = max(0,1-abs(t-.63)/.042)
            elif name=='Run':
                lean,twist,knee = 24,-13+7*wave,14
                lift = .117+.062*sin(2*pi*t)
                fold,sweep,hair = 3+35*wave,39,22+10*wave
            elif name in ('Shoot','Stormseeker'):
                storm = name=='Stormseeker'
                aim,draw,recoil,charge = curve(t,[
                    (0,0,0,0,0),(.09,.25,0,0,0),(.22,.75,.14,0,.15),
                    (.39,1,1,0,1),(.51,1,1,0,1),(.54,1,.02,.3,.005),
                    (.61,1,0,1,0),(.72,.83,0,.52,0),(.91,.22,0,0,0),(1,0,0,0,0)])
                lean = 4-6*aim-6*recoil
                twist = -9-41*aim-5*recoil
                knee = 9+8*sin(pi*t)**2
                rise,fan = curve(t,[(0,0,0),(.12,-.06,.5),(.32,.22,1),
                                   (.49,.3,.73),(.63,.25,.18),(.84,-.01,.62),(1,0,0)])
                fold -= fan*(66 if storm else 34)
                sweep -= fan*17
                lift = rise if storm else 0
                hair += 13*recoil+aim*4
            elif name=='Hurt':
                h=sin(pi*t)
                lean-=22*h
                twist+=22*h
                fold+=24*h
                knee+=10*h
                blink=h
            elif name=='Fall':
                tilt,rise = curve(t,[(0,0,0),(.27,-12,.075),(.78,-82,.29),(1,-86,.23)])
                a['Root']=((tilt,0,0),(0,.13*t,rise))
                blink=min(1,4*t)
                fold-=24*t
                sweep-=24*t
            bend = radians(knee)
            drop = .752*(1-cos(bend))+.072*sin(bend)
            a.update(Hips=((0,0,0),(0,0,lift-drop)), Spine=(lean,0,twist),
                     Head=(-lean*.8,-4*aim,-twist*.83), Hair=(hair,0,twist*.18),
                     Cape=(16+hair+6*wave,0,0),Tabard=(-knee*.8,0,0),
                     Eyes=((0,0,0),(0,0,0),(1,1,1-.95*blink)))
            for side,k in [('L',1),('R',-1)]:
                a['Wing'+side]=(0,k*fold,k*sweep)
                thigh,shin,ankle = -knee+4*k,2*knee,-knee-4*k
                if name=='Run':
                    thigh,shin,ankle = 5+k*26*wave,44-k*21*wave,-17
                elif name=='Stormseeker':
                    thigh+=lift*(k*67-29)
                    shin+=lift*96
                a['Thigh'+side]=(thigh,-k*4,0)
                a['Shin'+side]=(shin,0,0)
                a['Foot'+side]=(ankle,k*4,k*9)

            # The recurve starts at the hip. At full draw the torso turns
            # sideways while the arrow points forward just past the cheek.
            spine = Euler(tuple(map(radians,a['Spine']))).to_matrix()
            pivot = Vector((0,0,.98))
            bow = Vector((.35,-.333,.944+.024*wave))
            target = pivot+spine.transposed() @ (Vector((.127,-.651,1.34))-pivot)
            bow = bow.lerp(target,aim)
            rot = Euler((0,radians(21-20*aim),radians(22+51*aim))).to_matrix()
            a['Bow']=(angles('Bow',rot),tuple(bow-Vector((.32,-.295,.85))))
            a['Nock']=((0,0,0),(0,.36*draw,0))
            a['Arrow']=((0,0,0),(0,0,0),(max(.0001,charge),)*3)
            nock = bow+rot @ Vector((0,.14+.36*draw,.06))
            right = Vector((-.312,-.276,.967+.03*wave))
            if t > .51 and name in ("Shoot","Stormseeker"):
                # Release the string while the fingers follow through past the cheek.
                anchor = bow+rot @ Vector((0,.5,.06))
                right = right.lerp(anchor,min(1,aim**2))
            else:
                right = right.lerp(nock,min(1,aim*1.38))
            right += Vector((-.26,.15,.036))*recoil

            for side,k,point in [('R',-1,right),('L',1,bow)]:
                shoulder = Vector((k*.184,0,1.28))
                hand = rot if k==1 else Euler((0,0,radians(40*aim))).to_matrix()
                arm = point+hand @ Vector((0,.035,.04))-shoulder
                upper = Vector((k*.11,-.025,-.275))
                lower = Vector((k*.026,-.235,-.115))
                axis = arm.normalized()
                pole = Vector((k*.84,.36,-.95+.83*aim))
                pole = (pole-axis*pole.dot(axis)).normalized()
                length = min(arm.length,upper.length+lower.length-.002)
                along = (upper.length_squared-lower.length_squared+length**2)/(2*length)
                elbow = axis*along+pole*max(0,upper.length_squared-along**2)**.5
                up = upper.rotation_difference(elbow).to_matrix()
                low = lower.rotation_difference(axis*length-elbow).to_matrix()
                for label,matrix in [('UpperArm',up),('Forearm',up.transposed()@low),
                                     ('Hand',low.transposed()@hand)]:
                    key = label+side
                    a[key]=angles(key,matrix)
            for bone,value in a.items():
                channels = value if isinstance(value[0],tuple) else (value,)
                tracks.setdefault(bone,[]).append((frame/animation_fps,*channels))
        clip(name,duration,tracks)

    for name,duration in [('Idle',2.6),('Run',.72),('Shoot',.73),
                          ('Stormseeker',1.05),('Hurt',.23),('Fall',.47)]:
        sequence(name,duration)
