"""Moon elf portrait. Executed by the Lyra build script."""
def lyra_portrait():
    head, eyes, hat, hair = "Head", "Eyes", "Hat", "Hair"
    skin, rose, ink = "#ffcfb3", "#e89690", "#271632"
    dark, mid, pale, shine = "#514075", "#9280bf", "#c7b6ef", "#fbeaff"
    gold, butter, copper = "#e6a349", "#ffeb98", "#995027"
    purple, violet, crystal = "#281549", "#522484", "#ce85ff"
    # Oval temples, softly flattened cheeks, narrow jaw.
    profile = [
        (1.39,.009,-.135,.015), (1.406,.061,-.113,.054),
        (1.435,.111,-.079,.105), (1.473,.158,-.043,.161),
        (1.52,.19,-.014,.2), (1.58,.204,0,.216),
        (1.65,.213,.003,.218), (1.724,.2,.01,.197),
        (1.788,.143,.01,.129), (1.835,.02,.01,.02)]
    loft(head,skin,[(0,y,z,r,d) for z,r,y,d in profile],n=36)

    def face_y(x,z):
        for a,b in zip(profile,profile[1:]):
            if z<=b[0]:
                f = (z-a[0])/(b[0]-a[0])
                r,y,d = [p+(q-p)*f for p,q in zip(a[1:],b[1:])]
                return y-d*math.sqrt(max(0,1-(x/r)**2))
        return 0

    def patch(group,color,points,dist):
        # Fan mesh around the center, fitting decals to the cheek curvature.
        center = tuple(sum(v)/len(v) for v in zip(*points))
        verts = [(x,face_y(x,z)-dist,z) for x,z in [center]+points]
        faces = [(0,i+1,(i+1)%len(points)+1) for i in range(len(points))]
        mesh(group,color,verts,faces,False)

    def dot(color,x,z,w,h,d):
        patch(eyes,color,[(x+w*cos(i*pi/10),z+h*sin(i*pi/10)) for i in range(20)],d)

    for side in (-1,1):
        def draw(group,col,d,points):
            patch(group,col,[(side*x,z) for x,z in points],d)
        draw(eyes,"#fff5fc",.004,[(.029,1.572),(.045,1.599),(.082,1.617),
             (.119,1.614),(.149,1.603),(.139,1.572),(.112,1.548),(.081,1.545),(.047,1.553)])
        x = .088*side
        dot(ink,x,1.582,.038,.038,.007)
        dot("#7324b9",x,1.582,.032,.034,.009)
        dot("#c459fa",x,1.57,.029,.02,.011)
        dot("#421463",x,1.586,.018,.027,.013)
        dot("#ffbdff",x,1.556,.011,.005,.015)
        dot("#ffffff",x-.013,1.599,.012,.011,.017)
        dot("#fff5ff",x+.016,1.571,.005,.005,.016)
        draw(eyes,ink,.019,[(.027,1.57),(.037,1.598),(.058,1.619),
            (.09,1.628),(.13,1.625),(.167,1.635),(.145,1.59),
            (.13,1.607),(.087,1.614),(.052,1.601)])
        draw(eyes,ink,.02,[(.133,1.6),(.168,1.61),(.137,1.58)])
        draw(eyes,ink,.01,[(.073,1.543),(.114,1.548),(.14,1.576),(.114,1.543)])
        draw(head,"#69395e",.005,[(.033,1.648),(.073,1.667),(.12,1.673),(.151,1.662),
             (.107,1.665),(.072,1.658)])
        for j in range(3):
            x0=.102+j*.012
            draw(head,rose,.005,[(x0,1.518),(x0+.009,1.534),(x0+.003,1.519)])
        # Pointed leaf-shaped ears with rose insets.
        def ear(col, pts):
            mesh(head,col,[(side*x,y,z) for x,y,z in pts],[(0,i,i+1) for i in range(1,len(pts)-1)])
        ear(skin,[(.172,-.05,1.546),(.188,-.073,1.57),(.322,-.014,1.618),
                   (.24,-.019,1.518),(.191,-.063,1.495),(.168,-.06,1.506)])
        ear(rose,[(.193,-.071,1.55),(.297,-.032,1.6),(.222,-.069,1.528),(.208,-.072,1.51)])
        tube(head,gold,[(side*.218,-.075,1.52),(side*.22,-.093,1.4)],.004)
        for z in (1.511,1.465):
            ball(head,butter,(side*.218,-.091,z),(.013,.013,.013),n=8,rings=5)
        loft(head,crystal,[(side*.22,-.093,z,r,r) for z,r in [(1.36,.001),(1.412,.022),(1.449,.001)]],n=5)

    mesh(head,skin,[(-.016,-.211,1.506),(.014,-.211,1.506),(0,-.215,1.56),
                    (0,-.235,1.514)],[(0,3,2),(2,3,1),(0,1,3)],False)
    patch(head,rose,[(-.046,1.468),(.006,1.466),(.048,1.476),(.024,1.458),(-.016,1.455)],.004)
    patch(head,"#863752",[(-.046,1.468),(.008,1.466),(.054,1.478),(.03,1.465),(-.006,1.462)],.007)

    def lock(group, col, coords, side=1):
        # Catmull-Rom through explicit locks, with a raised satin streak.
        pts = [Vector((x*side,y,z,w)) for x,y,z,w in coords]
        knots = []
        for i in range(len(pts)-1):
            a,b,c,d = pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
            for t in (0,.333,.667):
                knots.append(b+0.5*t*(c-a+t*((2*a-5*b+4*c-d)+t*(3*b-a-3*c+d))))
        knots.append(pts[-1])
        verts, streak = [], []
        for i,k in enumerate(knots):
            center = k.xyz
            tangent = knots[min(len(knots)-1,i+1)].xyz-knots[max(0,i-1)].xyz
            axis = Vector((-tangent.z,0,tangent.x)).normalized()
            depth = tangent.cross(axis).normalized()
            w=max(k.w,.0003)
            for j in range(8):
                ang = j*pi/4
                verts.append(center+axis*(w*cos(ang))+depth*(.62*w*sin(ang)))
            streak.append(center-axis*(w*.31)+depth*(w*.575))
        faces = [(i*8+j,i*8+(j+1)%8,(i+1)*8+(j+1)%8,(i+1)*8+j)
                 for i in range(len(knots)-1) for j in range(8)]
        mesh(group,col,verts,faces)
        tube(group,shine if col==pale else pale,streak,[max(.0002,k.w*.068) for k in knots],n=4)

    ball(head,mid,(0,.025,1.676),(.244,.226,.203),n=24,rings=12)
    for s in (-1,1):
        for j in range(4):
            x=.038+.053*j
            y=.25-.047*j
            lock(hair,[dark,mid,pale,mid][j],[
                (x,y*.65,1.741,.055),(x,y,1.56,.095),(x+.038,y+.03,1.393,.091),
                (x+.157,y+.084,1.219,.084),(x+.117,y+.113,1.053,.08),
                (x+.24,y+.14,.86+.019*j,.069),(x+.23,y+.17,.71+.043*j,.047),
                (x+.128,y+.18,.67+.061*j,.03),(x+.093,y+.19,.723+.062*j,.001)],s)
        lock(head,pale,[(.072,-.133,1.8,.091),(.185,-.128,1.708,.057),
             (.212,-.107,1.596,.038),(.172,-.133,1.493,.023),
             (.198,-.145,1.416,.023),(.17,-.141,1.388,.001)],s)
        lock(head,mid,[(.208,-.006,1.539,.037),(.243,-.023,1.431,.041),
             (.178,-.135,1.318,.052),(.21,-.139,1.206,.036),(.285,-.139,1.16,.025),
             (.269,-.145,1.088,.019),(.22,-.166,1.081,.001)],s)
        lock(head,pale,[(.227,-.005,1.53,.015),(.212,-.065,1.43,.021),
             (.272,-.115,1.34,.036),(.226,-.158,1.26,.027),(.16,-.172,1.205,.017),
             (.181,-.183,1.167,.001)],s)
        lock(head,mid,[(.022,-.127,1.807,.065),(.101,-.198,1.743,.059),
             (.163,-.167,1.661,.036),(.226,-.135,1.59,.001)],s)
    lock(head,pale,[(.053,-.147,1.801,.046),(.012,-.228,1.714,.045),
         (.009,-.244,1.641,.029),(-.026,-.246,1.566,.014),(-.067,-.251,1.535,.001)])
    lock(head,pale,[(.025,-.154,1.799,.04),(-.058,-.206,1.732,.04),
         (-.123,-.191,1.658,.031),(-.20,-.156,1.587,.016),(-.264,-.147,1.616,.001)])

    # Soft velvet crown with a bent tip and asymmetric wire-edged brim.
    def brim(r,z,a):
        return (r*.52*cos(a),r*.44*sin(a),z+r*r*(.055*cos(3*a)+.041*cos(a)-.079*sin(a)))
    def loop(r,z): return [brim(r,z,i*pi/24) for i in range(48)]
    rows = [(0.47,1.754),(.7,1.745),(.91,1.724),(1,1.744),
            (.99,1.765),(.89,1.756),(.67,1.775),(.47,1.798)]
    mesh(hat,purple,[v for r,z in rows for v in loop(r,z)],
        [(i*48+j,(i+1)*48+j,(i+1)*48+(j+1)%48,i*48+(j+1)%48)
         for i in range(len(rows)-1) for j in range(48)])
    for r,z,col,w in [(1,1.754,gold,.011),(.943,1.765,butter,.003),(.725,1.782,violet,.006)]:
        p=loop(r,z)
        tube(hat,col,p+[p[0]],w,n=6)
    loft(hat,purple,[(x,y,z,r,r*.92) for x,y,z,r in [
         (0,0,1.732,.285),(0,0,1.866,.27),(-.009,0,1.94,.234),
         (-.037,.01,1.983,.24),(-.083,.039,2.04,.179),(-.164,.05,2.111,.128),
         (-.236,.058,2.173,.053),(-.319,.068,2.157,.01)]],n=24)
    loft(hat,violet,[(0,0,1.782,.29,.272),(0,0,1.916,.254,.241)],n=24)
    for z,r in [(1.842,.282),(1.919,.262)]:
        p=[(r*cos(a*pi/24),.945*r*sin(a*pi/24),z) for a in range(49)]
        tube(hat,gold,p,.007,n=6)
    p=[(.283*cos(a*pi/24),.266*sin(a*pi/24),1.88+.037*(-1)**a) for a in range(49)]
    tube(hat,butter,p,.004,n=5)

    # Faceted compass rose with lavender crystal core.
    ball(hat,copper,(.137,-.232,1.921),(.078,.091,.076),n=12,rings=6)
    for count,col,r,y in [(8,gold,.155,-.303),(4,butter,.116,-.32),(6,crystal,.079,-.343)]:
        pts=[(.148,y-.05,1.921)]
        for i in range(count*2):
            a=i*pi/count
            w=r*(1 if i%2==0 else .34 if count!=6 else .71)
            pts.append((.148+w*cos(a),y+.011*(i%2)+.34*w*cos(a)+.32*w*sin(a),1.921+w*sin(a)))
        for j,c in enumerate((col,copper if count==8 else purple if count==6 else gold)):
            mesh(hat,c,pts,[(0,i+1,(i+1)%(count*2)+1) for i in range(j,count*2,2)],False)
    for side in [-1,1]:
        x,y,z = brim(.98,1.757,pi*1.12 if side<0 else -pi*.12)
        tube(hat,gold,[(x,y,z),(x,y,z-.2)],.003,n=5)
        for dz in (.071,.19):
            loft(hat,crystal,[(x,y,z-dz+d,r,r) for d,r in [(-.055,.001),(0,.022),(.045,.001)]],n=5)

lyra_portrait()
