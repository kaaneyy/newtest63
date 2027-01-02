"""Flight feathers and a courier's quiver, in the rest pose with wings spread."""


def plumage(side, sign):
    group = "Wing" + side

    def xyz(x, depth, z):
        return (sign*x, .116+.19*(x-.135)+depth, z)

    def plume(start, end, width, depth, tone, tip, arch=.018):
        # A convex keel separates the vanes. Warp the centerline to give
        # overlapping feathers a curled tip and a scalloped silhouette.
        x, z = start
        dx, dz = end[0]-x, end[1]-z
        size = math.hypot(dx,dz)
        nx, nz = -dz/size, dx/size
        rings = []
        for t, span in ((0,.18),(.27,.82),(.51,1),(.73,.77),(.89,.37),(1,.009)):
            bend = sin(pi*t)*arch
            px, pz = x + t*dx + nx*bend, z + t*dz + nz*bend
            y = depth + .032*t*t - .019*sin(pi*t)
            w = width*span
            row = [xyz(px+nx*w, y, pz+nz*w),
                   xyz(px, y-.36*w, pz),
                   xyz(px-nx*w*.89, y, pz-nz*w*.89),
                   xyz(px, y+.36*w, pz)]
            rings.append(row if sign>0 else row[::-1])
        strip(group,tone,rings[:4])
        strip(group,tip,rings[3:])

    ink, midnight, cobalt = '#131c49','#233373','#344c9b'
    sky, blue, ice = '#9fa9fa','#6676da','#d5daff'
    pearl, snow = '#e8eaff','#fffbff'
    # A rounded leading edge carries the primaries out from the shoulder.
    tube(group,ink,[xyz(x,0,z) for x,z in [(.11,1.23),(.33,1.37),
        (.53,1.43),(.74,1.44),(.95,1.397)]],[.056,.096,.072,.044,.009],9)
    primaries = [
        (.55,1.38,1.12,1.36),(.52,1.36,1.09,1.229),(.47,1.345,1.048,1.091),
        (.44,1.33,.988,.958),(.403,1.316,.89,.846),(.355,1.288,.784,.768),
        (.30,1.266,.664,.723),(.24,1.256,.539,.724),(.19,1.244,.417,.753),
        (.15,1.233,.303,.815)]
    for i,(x,z,u,v) in enumerate(primaries):
        plume((x,z),(u,v),.094 if i else .081,.049-.009*i,
              (cobalt,blue,blue)[i%3],(sky,sky,ice)[i%3],.045)
    # Both faces have a white flight bar, visible even when banking away.
    for face in (-1,1):
        for i,(x,z,u,v) in enumerate(primaries):
            t = .715+.06*sin(i*1.1)
            plume((x-.038,z+.025),(x+(u-x)*t,z+(v-z)*t+.019),
                  .079,.049-.009*i+face*.042,ice if i%2 else pearl,snow,.031)
        for i,(x,z,u,v) in enumerate(primaries):
            t = .485+.03*cos(i*1.24)
            plume((x-.047,z+.026),(x+(u-x)*t,z+(v-z)*t+.041),
                  .073,.049-.009*i+face*.079,midnight, cobalt if i%2 else blue,.025)
        for i in range(7):
            t = i/6
            x = .142+.474*t
            z = 1.235+.188*sin(1.52*t)
            plume((x,z),(x+.136+.086*t,z-.134+.155*t),
                  .055,face*.089+.042*t,ink,midnight,.019)


def quiver():
    dark, leather, gold, sun = '#101634','#392037','#c98539','#ffe496'
    # Offset toward Neris' drawing shoulder, away from the roots of the wings.
    def p(h, x=0, y=0):
        return (.11-.58*h+.815*x,.284+y,.796+.815*h+.58*x)

    def ring(h,r,tint,length=.021):
        tube('Spine',tint,[p(h),p(h+length)],r,12)

    tube('Spine',leather,[p(0),p(.108),p(.606)],[.065,.081,.106],12)
    ring(.006,.074,gold,.051)
    ring(.049,.081,sun,.01)
    ring(.308,.097,gold)
    ring(.481,.107,gold,.012)
    ring(.51,.108,sun,.014)
    ring(.561,.115,gold,.063)
    ring(.615,.117,sun,.018)
    ring(.631,.095,dark,.006)
    for i in range(10):
        a = i*pi/5
        tube('Spine',gold,[p(h,r*cos(a),r*sin(a)) for h,r in
            ((.064,.077),(.28,.09),(.57,.105))],.005,4)
    for i,(x,y,h) in enumerate([(-.054,0,.928),(.054,.006,.885),(0,-.052,.91),(0,.049,.941)]):
        tube('Spine',sun,[p(.61,x,y),p(h,x,y)],.009,6)
        for j in range(3):
            a = j*2*pi/3+i*.54
            dx,dy = cos(a),sin(a)
            verts = [p(h+dz,x+dx*r,y+dy*r) for dz,r in
                     [(-.171,0),(-.099,.037),(.014,.037),(-.022,0),(-.048,.018)]]
            mesh('Spine','#1979ca',verts,[(0,1,4),(0,4,3)],False)
            mesh('Spine','#4de8ff',verts,[(1,2,4),(2,3,4)],False)


plumage("L",1)
plumage("R",-1)
quiver()
