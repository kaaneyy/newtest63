"""Zahra's portrait with sunstone circlet, pearl curls and sapphire drops."""
def zahra_portrait():
    head, eyes, hair = "Head", "Eyes", "Hair"
    skin, rose, ink = "#ad654c", "#ed917c", "#2c1015"
    dark, mid, pale, shine = "#94839c", "#cdbed2", "#fff3f4", "#ffffff"
    gold, butter, copper = "#edac44", "#fff2ac", "#a95921"
    blue, azure = "#213d94", "#63d9ff"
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
        draw(eyes,"#fff0e9",.005,[(.026,1.564),(.055,1.592),(.088,1.605),
            (.129,1.608),(.152,1.605),(.136,1.578),(.095,1.553),(.05,1.551)])
        x=.085*side
        dot(ink,x,1.581,.034,.031,.007)
        dot("#a6500f",x,1.582,.03,.027,.009)
        dot("#ffbb21",x,1.571,.027,.017,.011)
        dot("#531809",x,1.583,.012,.021,.013)
        dot(butter,x,1.56,.012,.004,.015)
        dot(shine,x-.013,1.591,.009,.009,.017)
        dot(shine,x+.014,1.576,.005,.006,.017)
        draw(eyes,ink,.018,[(.026,1.566),(.038,1.59),(.077,1.612),(.117,1.621),
            (.146,1.622),(.172,1.634),(.149,1.59),(.125,1.603),(.081,1.6),(.052,1.585)])
        draw(eyes,ink,.02,[(.13,1.595),(.175,1.615),(.132,1.578)])
        draw(eyes,ink,.015,[(.08,1.55),(.117,1.563),(.135,1.581),(.112,1.555)])
        draw(head,"#503039",.005,[(.032,1.633),(.086,1.665),(.124,1.668),(.151,1.66),
             (.11,1.656),(.085,1.655)])
        ball(head,skin,(side*.199,-.033,1.533),(.03,.025,.05),n=8,rings=5)
        # Beaded hoops with individually cut sapphires.
        def drop(x,y,z,w,h):
            for c,scale,offset in [(gold,1,0),(blue,.68,-.006),(azure,.37,-.012)]:
                mesh(head,c,[(x,y+offset-.007,z),(x+w*scale,y+offset,z),
                    (x,y+offset,z+h*scale),(x-w*scale,y+offset,z),(x,y+offset,z-h*scale)],
                    [(0,1,2),(0,2,3),(0,3,4),(0,4,1)],False)
        x=side*.219
        tube(head,gold,[(side*.202,-.059,1.519),(x,-.133,1.496),(x,-.153,1.457)],.005,6)
        ball(head,butter,(x,-.135,1.497),(.012,.012,.012),n=7,rings=5)
        tube(head,gold,[(x+.033*cos(i*pi/9),-.152,1.432+.054*sin(i*pi/9))
                         for i in range(19)],.006,6)
        drop(x,-.157,1.433,.018,.038)
        for k in range(-1,2):
            z=1.383+.012*abs(k)
            tube(head,butter,[(x+.019*k,-.152,z),(x+.019*k,-.152,z-.038)],
                 [.006,.001],5)
    mesh(head,skin,[(-.016,-.211,1.506),(.014,-.211,1.506),(0,-.215,1.56),
                    (0,-.235,1.514)],[(0,3,2),(2,3,1),(0,1,3)],False)
    patch(head,"#822930",[(-.05,1.464),(-.015,1.476),(.003,1.473),(.02,1.475),
        (.053,1.466),(.009,1.448),(-.014,1.451)],.005)
    patch(head,ink,[(-.05,1.465),(.004,1.468),(.051,1.467),(.01,1.461),(-.016,1.462)],.009)
    patch(head,rose,[(-.015,1.457),(.002,1.46),(.02,1.456),(.001,1.453)],.009)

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

    ball(head,mid,(0,.036,1.681),(.246,.231,.203),n=22,rings=12)
    # Fan the falling curls behind her shoulders. Alternate the phase
    # and depth so each curl separates visually when the hair swings.
    lock(hair,dark,[(0,.135,1.683,.099),(0,.246,1.47,.14),(-.025,.309,1.27,.153),
        (.062,.368,1.064,.137),(.037,.403,.876,.109),(-.029,.421,.703,.098),
        (.086,.431,.598,.034),(.119,.435,.636,.001)])
    for s in (-1,1):
        for j in range(5):
            x=.022+.045*j
            y=.269-.035*j
            a=.042*(j%3)
            h=.506+.055*j
            lock(hair,[mid,dark,mid,pale,mid][j],[
                (x,y*.57,1.769,.064),(x,y,1.53,.108),
                (x+.094+a,y+.092,1.352+a,.105),
                (x+.038,y+.127,1.149,.099),
                (x+.181-a,y+.161,.946+a,.088),
                (x+.135,y+.178,h+.103,.068),
                (x+.231,y+.2,h,.056),(x+.274,y+.215,h+.04,.023),
                (x+.24,y+.217,h+.08,.001)],s)
        lock(hair,pale,[(.125,.063,1.766,.08),(.227,.077,1.561,.068),
            (.32,.097,1.369,.082),(.238,.157,1.168,.073),(.395,.22,.999,.057),
            (.442,.22,.87,.036),(.37,.246,.831,.013),(.367,.244,.877,.001)],s)
        lock(head,mid,[(.091,-.063,1.807,.111),(.194,-.089,1.708,.087),
            (.228,-.041,1.556,.055),(.288,-.022,1.439,.053),
            (.293,.054,1.343,.029),(.239,.032,1.341,.001)],s)
        lock(head,pale,[(.134,-.153,1.73,.041),(.195,-.138,1.627,.033),
            (.164,-.157,1.516,.017),(.195,-.18,1.446,.016),
            (.166,-.167,1.422,.001)],s)
        # Crown sweeps toward the ears in two matching gold rails.
        brow=[(0,-.225,1.724),(.094,-.267,1.769),(.167,-.214,1.73),
              (.237,-.126,1.714),(.252,-.056,1.638)]
        for dz,r,col in [(0,.012,gold),(.023,.005,butter)]:
            tube(head,col,[(x*s,y,z+dz) for x,y,z in brow],r,6)
        drop(.224*s,-.158,1.695,.045,.061)
        for k in range(3):
            x=.225*s+.032*s*k
            tube(head,gold,[(.225*s,-.154,1.686),(x,-.156,1.668-.019*k),
                            (x+.021*s,-.145,1.608-.019*k)],[.01,.008,.001],5)
        lock(head,pale,[(.033,-.132,1.855,.08),(.132,-.175,1.781,.065),
            (.186,-.184,1.699,.046),(.275,-.106,1.652,.033),
            (.285,-.066,1.597,.018),(.257,-.09,1.584,.001)],s)

    # Side part with a single loose silver tendril.
    lock(head,pale,[(.061,.104,1.833,.072),(.066,-.083,1.863,.064),
        (.025,-.212,1.798,.05),(-.089,-.222,1.733,.039),(-.156,-.172,1.68,.007)])
    lock(head,pale,[(.02,-.183,1.827,.056),(.072,-.248,1.737,.037),
        (.158,-.19,1.67,.025),(.248,-.151,1.628,.016),(.284,-.131,1.567,.001)])
    lock(head,shine,[(.017,-.266,1.756,.01),(.024,-.253,1.676,.008),
        (.092,-.24,1.654,.005),(.169,-.173,1.611,.004),(.163,-.167,1.566,.001)])

    # Faceted sunburst, nested blue enamel and a suspended gold drop.
    ball(head,copper,(0,-.26,1.74),(.051,.062,.05),n=10,rings=6)
    for col,r,y,ratio in [(copper,.102,-.271,.54),(gold,.092,-.28,.46),
                          (butter,.058,-.289,.69),(blue,.043,-.298,.75)]:
        pts=[(0,y-.017,1.74)]
        for j in range(16):
            a=j*pi/8
            w=r*(ratio if j%2 else 1)
            pts.append((w*cos(a),y,1.74+w*sin(a)))
        mesh(head,col,pts,[(0,i+1,(i+1)%16+1) for i in range(16)],False)
    drop(0,-.319,1.74,.026,.037)
    tube(head,butter,[(0,-.276,1.672),(0,-.245,1.624)],[.009,.001],6)

zahra_portrait()
