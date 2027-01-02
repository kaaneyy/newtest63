"""High demon portrait, earrings, swept locks and fluted horns."""
def vesper_portrait():
    head, eyes, hair = "Head", "Eyes", "Hair"
    skin, rose, ink = "#ffcfbf", "#e89690", "#1c091a"
    dark, mid, pale, shine = "#100d19", "#281b2c", "#63132e", "#e02548"
    gold, butter, copper = "#e6a349", "#ffeb98", "#995027"
    ruby, garnet, glint = "#e71d40", "#810f27", "#ff8995"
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
        draw(eyes,"#fff4ee",.004,[(.02,1.56),(.056,1.592),(.094,1.61),
             (.123,1.606),(.148,1.601),(.133,1.576),(.096,1.554),(.055,1.553)])
        x = .085*side
        dot(ink,x,1.581,.034,.03,.007)
        dot(garnet,x,1.582,.031,.028,.009)
        dot(ruby,x,1.571,.026,.016,.011)
        dot(ink,x,1.583,.009,.024,.013)
        dot(glint,x,1.561,.011,.004,.015)
        dot("#ffffff",x-.012,1.593,.009,.009,.017)
        dot("#fff5ff",x+.014,1.574,.005,.005,.016)
        draw(eyes,ink,.019,[(.019,1.558),(.036,1.585),(.065,1.607),(.097,1.619),
            (.13,1.62),(.17,1.637),(.144,1.59),(.126,1.6),(.087,1.602),(.049,1.582)])
        draw(eyes,ink,.02,[(.132,1.603),(.172,1.614),(.129,1.576)])
        draw(eyes,ink,.02,[(.125,1.582),(.156,1.592),(.117,1.568)])
        draw(eyes,ink,.01,[(.077,1.552),(.104,1.557),(.138,1.583),(.111,1.551)])
        draw(head,ink,.005,[(.025,1.623),(.083,1.658),(.12,1.664),(.154,1.654),
             (.106,1.655),(.073,1.644)])
        # The chained garnet pendants hang just behind the jawline.
        ball(head,skin,(side*.193,-.04,1.528),(.034,.037,.046))
        tube(head,gold,[(side*.21,-.076,1.51),(side*.22,-.128,1.468),
                        (side*.22,-.128,1.365)],.004,n=5)
        for z in (1.51,1.462,1.383):
            ball(head,butter,(side*.22,-.128 if z<1.5 else -.076,z),(.011,.011,.011),n=7,rings=4)
        def jewel(x,y,z,r):
            for k in (-1,1):
                tube(head,butter,[(x,y,z+r),(x+k*r*.61,y,z),(x,y,z-r)],.004,n=5)
            loft(head,ruby,[(x,y,z+d*r,w*r,w*r) for d,w in [(-.89,.01),(0,.55),(.89,.01)]],n=5)
        jewel(side*.22,-.128,1.423,.038)
        jewel(side*.22,-.128,1.36,.019)
    mesh(head,skin,[(-.016,-.211,1.506),(.014,-.211,1.506),(0,-.215,1.56),
                    (0,-.235,1.514)],[(0,3,2),(2,3,1),(0,1,3)],False)
    patch(head,"#8f0d26",[(-.056,1.461),(-.016,1.478),(.004,1.477),(.019,1.48),
                           (.043,1.475),(.063,1.481),(.027,1.456),(-.01,1.451)],.006)
    patch(head,ink,[(-.053,1.462),(-.009,1.47),(.061,1.478),(.015,1.465),(-.012,1.463)],.009)
    patch(head,glint,[(-.011,1.458),(.008,1.46),(.016,1.456),(-.006,1.455)],.01)
    patch(head,ink,[(.071,1.479),(.075,1.482),(.078,1.478),(.074,1.475)],.007)
    def lock(group, col, coords, side=1):
        # Catmull-Rom through explicit locks, with a raised satin streak.
        pts = [Vector((x*side,y,z,w)) for x,y,z,w in coords]
        knots = []
        for i in range(len(pts)-1):
            a,b,c,d = pts[max(i-1,0)],pts[i],pts[i+1],pts[min(i+2,len(pts)-1)]
            for t in (0,.5):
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
        tube(group,shine if col==pale else "#5d3b4b",streak,[max(.0002,k.w*.08) for k in knots],n=4)

    ball(head,mid,(0,.025,1.681),(.246,.237,.207),n=24,rings=11)
    for side in (-1,1):
        for i in range(4):
            x=.033+.054*i
            y=.24-.049*i
            lock(hair,[dark,mid,dark,mid][i],[
                (x*.84,y*.55,1.795,.07),(x,y,1.575,.098),(x+.038,y+.025,1.397,.097),
                (x+.143,y+.068,1.208,.108),(x+.089,y+.131,1.019,.079),
                (x+.235,y+.12,.824+.024*i,.08),(x+.179,y+.152,.66+.045*i,.05),
                (x+.194,y+.23,.514+.03*i,.035),(x+.291,y+.24,.53+.033*i,.001)],side)
        lock(hair,pale,[(.157,.05,1.67,.016),(.235,.093,1.399,.023),
             (.399,.143,1.214,.037),(.342,.247,1.042,.038),(.443,.247,.904,.021),
             (.421,.286,.741,.011),(.468,.321,.662,.001)],side)
        lock(head,mid,[(.234,.005,1.623,.043),(.252,-.047,1.478,.051),
             (.29,-.063,1.368,.046),(.233,-.099,1.251,.044),(.245,-.124,1.134,.026),
             (.325,-.126,1.046,.001)],side)
        lock(head,mid,[(.065,-.091,1.816,.086),(.149,-.144,1.723,.056),
             (.189,-.108,1.598,.036),(.157,-.131,1.519,.026),(.166,-.134,1.455,.019),
             (.145,-.157,1.406,.001)],side)
        lock(head,mid,[(.072,-.133,1.817,.062),(.147,-.177,1.719,.046),
             (.211,-.156,1.658,.031),(.305,-.127,1.648,.001)],side)
        lock(head,dark,[(.126,-.119,1.764,.024),(.172,-.155,1.664,.032),
             (.219,-.111,1.601,.03),(.3,-.097,1.577,.013),(.344,-.092,1.54,.001)],side)

        # Spiral toward the temples. Each ridge cuts into the preceding ring
        # while the overall radius and cross section taper toward a sharp tip.
        def horn(t):
            angle = 2.52-5.09*t
            radius = .155-.083*t
            return Vector((side*(.316+radius*cos(angle)),.012-.089*t,
                           1.727+radius*sin(angle)))
        n=10
        horn_vertices=[]
        for i in range(49):
            t=i/48
            center=horn(t)
            tangent=(horn(t+.001)-horn(t-.001)).normalized()
            x_axis=tangent.cross(Vector((0,-1,0))).normalized()
            y_axis=tangent.cross(x_axis)
            r=(.093*(1-t)**.67+.001)*[.82,1,.995,.963][i%4]
            for j in range(n):
                a=j*2*pi/n
                horn_vertices.append(center+r*(x_axis*cos(a)+y_axis*sin(a)))
        tones = ["#430f23","#9b2540","#87162e","#671027"]
        for i in range(48):
            ring_faces = [(j,(j+1)%n,(j+1)%n+n,j+n) for j in range(n)]
            mesh(head,tones[i%4],horn_vertices[i*n:(i+2)*n],ring_faces)
        # Fine chains running along the undercurve of each horn.
        for drop in (.055,.092):
            tube(head,gold,[(side*(.32+.101*t),-.048,1.66-drop*sin(pi*t))
                            for t in [j/10 for j in range(11)]],.003,n=4)
        for x,z in [(.351,1.541),(.407,1.58)]:
            tube(head,gold,[(side*x,-.048,1.634),(side*x,-.048,z)],.003,n=4)
            jewel(side*x,-.048,z,.019)

    # Asymmetric wave over the left shoulder and single hooked forelock.
    lock(head,mid,[(-.23,-.014,1.544,.039),(-.25,-.096,1.398,.042),
        (-.137,-.181,1.304,.046),(-.107,-.193,1.195,.043),(-.17,-.187,1.091,.022),
        (-.131,-.17,1.048,.001)])
    lock(head,pale,[(-.253,-.075,1.435,.014),(-.195,-.171,1.337,.019),
        (-.107,-.201,1.246,.025),(-.147,-.198,1.128,.026),(-.13,-.186,1.044,.022),
        (-.081,-.166,.98,.001)])
    lock(head,mid,[(.077,-.125,1.786,.048),(-.022,-.157,1.856,.049),
        (-.081,-.201,1.778,.057),(-.027,-.239,1.649,.027),
        (.002,-.243,1.577,.022),(-.038,-.241,1.524,.012),(-.096,-.208,1.505,.001)])
    lock(head,mid,[(.007,-.105,1.817,.064),(-.083,-.173,1.767,.055),
        (-.145,-.166,1.674,.047),(-.212,-.161,1.608,.019),(-.28,-.144,1.624,.001)])
    lock(head,dark,[(-.087,-.199,1.7,.008),(-.03,-.217,1.648,.012),
        (.001,-.231,1.588,.01),(-.042,-.22,1.543,.007),(-.079,-.214,1.534,.001)])

vesper_portrait()
