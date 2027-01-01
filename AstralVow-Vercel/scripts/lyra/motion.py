"""Lyra's local pose channels. Angles in degrees, positions in Blender units."""
from math import cos, pi, sin


def animate(clip):
    def sequence(name, duration, phases, poses):
        tracks = {}
        for phase in phases:
            for bone, value in poses(phase).items():
                pose = value if isinstance(value[0], tuple) else (value,)
                tracks.setdefault(bone, []).append((round(duration * phase, 6), *pose))
        clip(name, duration, tracks)

    def idle(t):
        a = 2 * pi * t
        sway, breath = sin(a), 1 - cos(a)
        return {
            'Spine': (-1.4 * breath, 1.5 * sway, -3 * sway),
            'Head': (1.1 * breath, -2 * sin(a - .5), 2.2 * sway),
            'UpperArmR': (-3 * sin(a - .3), 1 + 2 * sway, 0),
            'ForearmR': (-4 * breath, 0, 0),
            'HandR': (3 * breath, -3 * sway, 0),
            'Staff': (3 * breath + 4 * sway, 1, 0),
            'UpperArmL': (4 * sin(a - .6), -2 * breath, 1),
            'ForearmL': (4 * sway, 0, -2 * breath),
            'Hair': (5 + 3 * sin(a - .8), 3 * sin(a - 1.2), 0),
            'Cape': (7 + 5 * sin(a - 1.4), 0, -2 * sway),
            'Hat': (sin(a - .5), 0, 0),
            'Eyes': ((0, 0, 0), (0, 0, 0), (1, 1, { .56: .1, .57: .1 }.get(t,1))),
        }

    sequence('Idle', 2.8, sorted({i/16 for i in range(17)} | {.54,.56,.57,.6}), idle)

    # Heel contact, compression, push-off, flight and knee recovery. The staff
    # hand stays high and counters the hips to keep the shaft clear of the feet.
    legs = [
        (-31, 17, -2), (-17, 28, -11), (3, 21, -18), (23, 11, 2),
        (27, 29, -7), (6, 68, -21), (-26, 73, -33), (-39, 46, -11),
    ]

    def run(t):
        i = round(8*t)
        swing = cos(2*pi*t)
        lift = (-.021, -.037, -.022, .04)[i%4]
        pose = {
            'Hips': ((0, 0, 5*swing), (.023*sin(2*pi*t), 0, lift)),
            'Spine': (13 + 2*sin(4*pi*t), -4*swing, -14*swing),
            'Head': (-15, 2*swing, 7*swing),
            'UpperArmR': (-16 + 13*swing, 14, 0),
            'ForearmR': (-8 - 4*swing, 0, 0),
            'HandR': (22 - 9*swing, -10, 0),
            'UpperArmL': (-10 - 37*swing, -6, 0),
            'ForearmL': (-8 + 13*swing, 0, 7*swing),
            'Hair': (32 + 9*sin(4*pi*t - 1), 8*swing, 0),
            'Hat': (3*sin(4*pi*t), 0, 0),
            'Cape': (33 + 11*sin(4*pi*t - 1.7), 0, -10*swing),
        }
        for side, offset in [('R', 0), ('L', 4)]:
            thigh, shin, ankle = legs[(i+offset)%8]
            pose['Thigh'+side] = (thigh, 0, 0)
            pose['Shin'+side] = (shin, 0, 0)
            pose['Foot'+side] = (ankle, 0, 0)
        pose["Tabard"] = (min(0,pose["ThighL"][0],pose["ThighR"][0])*.58, 0, 0)
        return pose

    sequence('Run', .53, [i/8 for i in range(9)], run)

    # The two casts share a release at 54%. Nova lifts off before the sweep,
    # opens the free arm and lands with a second compression of the knees.
    for nova in (False, True):
        # phase, windup, thrust, crouch, elevation, trailing cloth
        beats = [
            (0, 0, 0, 0, 0, 0),
            (.12, .32, 0, .85, 0, .1),
            (.23, .85, 0, .63, .18, .15),
            (.33, 1, 0, .1, .7, .35),
            (.40, .92, .06, 0, .94, .5),
            (.47, .41, .55, 0, 1, .9),
            (.54, 0, 1, .24, .97, 1),
            (.60, 0, 1.04, .32, .84, .79),
            (.70, 0, .80, .22, .46, .37),
            (.81, 0, .41, .82 if nova else .11, 0, .06),
            (.91, 0, .12, .26 if nova else 0, 0, .16),
            (1, 0, 0, 0, 0, 0),
        ]
        by_phase = {phase: values for phase, *values in beats}

        def cast(t):
            pull, reach, bend, rise, drag = by_phase[t]
            air = rise if nova else 0
            tilt = (14 if nova else 10)*reach - 9*pull
            twist = (21 if nova else 15)*reach - (29 if nova else 16)*pull
            return {
                'Hips': ((0, 0, 0), (0, .04*pull - .068*reach, .19*air - .049*bend)),
                'ThighR': (-17*bend + 10*air, 0, 0),
                'ShinR': (34*bend + 27*air, 0, 0),
                'FootR': (-17*bend - 6*air, 0, 0),
                'Tabard': (-9*bend - 20*air - 3*reach, 0, 0),
                'ThighL': (-17*bend - 31*air - 7*reach, 0, 0),
                'ShinL': (34*bend + 33*air, 0, 0),
                'FootL': (-17*bend + 21*air + 7*reach, 0, 0),
                'Spine': (tilt, -6*pull + 4*reach, twist),
                'Head': (-tilt - 6*air, 6*pull, -.78*twist),
                'UpperArmR': (-15*pull - 69*reach, 24*pull + 9*air, -9*reach),
                'ForearmR': (-16*pull + 31*reach, 0, 0),
                'HandR': (34*pull + 48*reach, -22*pull, 0),
                'Staff': (4*pull + 25*reach, -7*reach, 0),
                'UpperArmL': (-29*pull + 24*reach, -14*pull - 48*air - 15*reach, 0),
                'ForearmL': (-7*pull + 22*reach, 0, -16*air),
                'HandL': (0, -14*air, -12*reach),
                'Hair': (7*pull + (31 if nova else 16)*drag, 14*drag, -6*reach),
                'Hat': (-6*drag, 2*reach, 0),
                'Cape': ((38 if nova else 24)*drag, 0, -twist*.6),
            }

        sequence('Nova' if nova else 'Cast', 1.05 if nova else .73, by_phase, cast)

    def hurt(t):
        hit, lag = {0:(0,0), .22:(1,.32), .4:(.83,1), .7:(.25,.29), 1:(0,0)}[t]
        return {
            'Hips': ((0,0,0), (0,.06*hit,0)),
            'Spine': (-19*hit, 5*hit, -11*hit),
            'Head': (-7*lag + 13*hit, 7*lag, 5*hit),
            'UpperArmR': (21*hit, 9*hit, 0),
            'ForearmR': (-24*hit, 0, 0),
            'HandR': (21*hit, 0, 0),
            'UpperArmL': (-24*hit, -11*hit, -30*hit),
            'Hair': (17*lag, 8*lag, 0),
            'Cape': (24*lag, 0, 0),
            'Hat': (-8*lag, 6*hit, 0),
            'Eyes': ((0,0,0), (0,0,0), (1,1,1-.92*hit)),
        }

    sequence('Hurt', .23, [0,.22,.4,.7,1], hurt)

    def fall(t):
        angle, lift, shock = {
            0:(0,0,0), .18:(-7,.042,1), .4:(-24,.126,.83), .61:(-52,.19,.67),
            .81:(-86,.24,.2), .89:(-82,.27,.25), 1:(-86,.24,0),
        }[t]
        return {
            'Root': ((angle, 0, 0), (0,.16*t,lift)),
            'Spine': (-16*shock, 0, 11*shock),
            'Head': (14*t, -16*t, 5*shock),
            'UpperArmR': (-10*shock, 41*t, 0),
            'HandR': (19*shock, -37*t, 0),
            'UpperArmL': (-21*shock, -18*t, 0),
            'ThighL': (-21*t, 0, 0),
            'ShinL': (42*t, 0, 0),
            'Hair': (-11*t, 9*shock, 0),
            'Hat': (-12*t, 0, 0),
            'Eyes': ((0,0,0), (0,0,0), (1,1,max(.08,1-4*t))),
        }

    sequence('Fall', .47, [0,.18,.4,.61,.81,.89,1], fall)
