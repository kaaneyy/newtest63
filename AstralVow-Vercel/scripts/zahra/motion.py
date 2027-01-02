"""The sun dial turns as Zahra raises her spear. Both casts release at 54%."""
from math import sin, cos, pi, radians


def animate(clip):
    # Arm height, reach, shaft tilt and yaw, spine pitch and yaw, bend, lift,
    # follow-through of the cape, corona radius and lateral shaft movement.
    rest = (1.123,.326,-38,2,4,-14,10,0,0,.13,0)
    windup = [
        (0,*rest),
        (.15,1.056,.317,-20,14,9,6,21,0,7,.21,-.05),
        (.33,1.197,.36,-31,18,-4,17,14,0,-3,.39,-.074),
    ]
    thrust = windup + [
        (.44,1.25,.4,-20,-4,6,-13,12,.02,9,.71,0),
        (.54,1.305,.397,-7,-22,22,-49,13,.077,34,1,.132),
        (.64,1.283,.401,-3,-20,24,-44,15,.057,47,.18,.094),
        (.82,1.12,.349,-20,-6,8,-17,19,0,23,.13,.025),
        (1,*rest)]
    flare = [
        (0,*rest),
        (.14,1.063,.33,-23,8,8,5,24,0,8,.23,-.037),
        (.31,1.31,.393,-52,0,-7,9,14,.095,20,.62,0),
        (.445,1.356,.385,-54,-12,-6,-8,9,.216,34,1,.084),
        (.54,1.321,.416,-22,-22,7,-39,7,.23,46,1.24,.123),
        (.64,1.261,.417,-12,-18,14,-35,8,.165,51,.78,.098),
        (.81,1.127,.353,-26,-3,12,-22,22,0,23,.18,0),
        (1,*rest)]

    def sample(t,keys):
        for a,b in zip(keys,keys[1:]):
            if t<=b[0]:
                f=(t-a[0])/(b[0]-a[0])
                f=f*f*(3-2*f)
                return [x+(y-x)*f for x,y in zip(a[1:],b[1:])]

    def sequence(name,duration):
        tracks,prev={},{}
        frames=round(duration*animation_fps)
        for i in range(frames+1):
            t=i/frames
            wave,breath=sin(2*pi*t),(1-cos(2*pi*t))*.5
            pose={}
            blink=turn=0
            h,r,tilt,yaw,lean,twist,bend,lift,flow,charge,offset=rest
            if name=='Idle':
                h+=.017*breath
                tilt+=3*wave
                twist+=4*wave
                lean-=2*breath
                flow=4*wave
                turn=5*wave
                blink=max(0,1-abs(t-.69)/.034)
            elif name=='Run':
                lean=19
                twist=-21+9*wave
                bend=13
                flow=30+6*wave
                tilt=-24+5*wave
                lift=.068+.036*sin(4*pi*t)
            elif name in ('SunLance','SolarFlare'):
                special=name=='SolarFlare'
                h,r,tilt,yaw,lean,twist,bend,lift,flow,charge,offset=sample(t,flare if special else thrust)
                turn=120*min(1,t/.78)**2 if special else 12*breath
            elif name=='Hurt':
                j=sin(pi*t)
                lean-=22*j
                twist+=19*j
                h+=.096*j
                tilt+=17*j
                bend+=13*j
                flow=14*j
                blink=j
            elif name=='Fall':
                angle,rise=sample(t,[(0,0,0),(.24,-10,.04),(.78,-80,.34),(1,-82,.27)])
                pose['Root']=((angle,0,0),(0,.17*t,rise))
                tilt+=34*t
                blink=min(1,4*t)
            drop=.752*(1-cos(radians(bend)))+.072*sin(radians(bend))
            pose.update(Hips=((0,0,0),(0,0,lift-drop)),Spine=(lean,0,twist),
                        Head=(-lean*.75,-twist*.08,-twist*.78),
                        Hair=(8+.71*flow,-flow*.19,twist*.38),
                        Tabard=(-bend*.7,0,0),Cape=(10+flow,0,twist*.45),
                        Eyes=((0,0,0),(0,0,0),(1,1,1-.92*blink)),
                        Halo=((0,turn,0),(0,0,0),(1+charge*.126,)*3),
                        Corona=((turn*2,0,0),(0,0,0),(charge,)*3))
            for side,k in [('L',1),('R',-1)]:
                thigh,shin=-bend-6*k,2*bend
                if name=='Run':
                    shin=30+23*k*wave
                    thigh=-.58*shin+31*k*cos(2*pi*t)
                    pose['Tabard']=(-21-7*abs(wave),0,0)
                elif name=='SolarFlare':
                    thigh+=lift*(-88*k-17)
                    shin+=lift*114
                    pose['Tabard']=(-bend*.7-lift*51,0,0)
                pose['Thigh'+side]=(thigh,-4*k,0)
                pose['Shin'+side]=(shin,0,0)
                pose['Foot'+side]=(-thigh-shin+lift*51,4*k,5*k)
            two_handed_pose(pose,prev,'Spear',h,r,tilt,yaw,offset)
            for bone,value in pose.items():
                data=value if isinstance(value[0],tuple) else (value,)
                tracks.setdefault(bone,[]).append((i/animation_fps,*data))
        clip(name,duration,tracks)

    for name,duration in [('Idle',2.6),('Run',.67),('SunLance',.73),
                          ('SolarFlare',1.05),('Hurt',.23),('Fall',.47)]:
        sequence(name,duration)
