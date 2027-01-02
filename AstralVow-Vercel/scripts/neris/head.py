"""Neris • storm-blue swept curls, gold lightning undercut and ivory ear crests."""
def neris_portrait():
    head, eyes, hair = "Head", "Eyes", "Hair"
    skin, rose, ink = "#b66a49", "#ffb776", "#1a0f1c"
    dark, mid, pale, shine = "#12184c", "#1332a6", "#204fea", "#5da4ff"
    gold, butter, copper = "#e6a349", "#ffeb98", "#995027"
    ruby, garnet, glint = "#ffb015", "#af4609", "#fff79e"
    # Oval temples, softly flattened cheeks, narrow jaw.
    profile = [
        (1.39,.009,-.135,.015), (1.406,.054,-.113,.054),
        (1.435,.109,-.079,.105), (1.473,.151,-.043,.161),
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
        draw(eyes,"#ffe5cb",.004,[(.02,1.56),(.056,1.592),(.094,1.61),
             (.123,1.606),(.148,1.601),(.133,1.576),(.096,1.554),(.055,1.553)])
        x = .085*side
        dot(ink,x,1.581,.034,.03,.007)
        dot(garnet,x,1.582,.031,.028,.009)
        dot(ruby,x,1.571,.026,.016,.011)
        dot(ink,x,1.583,.012,.021,.013)
        dot(glint,x,1.561,.011,.004,.015)
        dot("#ffffff",x-.012,1.593,.009,.009,.017)
        dot("#fff5ff",x+.014,1.574,.005,.005,.016)
        draw(eyes,ink,.019,[(.019,1.558),(.036,1.585),(.065,1.607),(.097,1.619),
            (.13,1.62),(.17,1.637),(.144,1.59),(.126,1.6),(.087,1.602),(.049,1.582)])
        draw(eyes,ink,.02,[(.132,1.603),(.172,1.614),(.129,1.576)])
        draw(eyes,ink,.02,[(.125,1.582),(.156,1.592),(.117,1.568)])
        draw(eyes,ink,.01,[(.077,1.552),(.104,1.557),(.138,1.583),(.111,1.551)])
        draw(head,dark,.005,[(.025,1.622),(.078,1.656),(.12,1.668),(.153,1.66),
             (.108,1.652),(.062,1.63),(.033,1.618)])
        # Layered ear feathers with a crease and a gold filigree spine.
        for i in range(6):
            y = -.03-i*.007
            start = Vector((side*.196,y,1.55-i*.004))
            ray = Vector((side*(.188-.012*i),.009, .222-.049*i))
            wide = Vector((side*ray.z,0,-abs(ray.x))).normalized()
            row = []
            for t,w in [(0,.016),(.31,.041),(.66,.031),(.9,.013),(1,.0005)]:
                center = start + ray*t + Vector((0,0,-.025*sin(pi*t)))
                center.y -= .015*sin(pi*t)
                spine = Vector((0,.49*w,0))
                row.append([center+wide*w,center-spine,center-wide*w,center+spine])
            for j,tint in enumerate(("#eee7ff","#fff9f6","#a9a4d9","#bfb9e1")):
                pts = [r[k] for r in row for k in (j,(j+1)%4)]
                mesh(head,tint,pts,[(k,k+1,k+3,k+2) for k in range(0,8,2)],False)
            tube(head,"#c5bce2",[r[1] for r in row],[.002,.003,.002,.001,.0001],4)
        ball(head,gold,(side*.204,-.062,1.55),(.036,.038,.056),n=10,rings=6)
        tube(head,gold,[(side*.195,-.083,1.526),(side*.227,-.104,1.555),
                        (side*.269,-.095,1.595),(side*.306,-.084,1.654)],
                        [.012,.021,.013,.0005],n=6)
        tube(head,butter,[(side*.226,-.116,1.557),(side*.26,-.108,1.598),
                          (side*.284,-.095,1.644)],[.008,.005,.0005],5)
        tube(head,gold,[(side*.197,-.083,1.542),(side*.21,-.125,1.5),
                        (side*.221,-.14,1.452)],.004,n=5)
        for z in (1.505,1.473):
            ball(head,butter,(side*.214,-.135,z),(.011,.011,.011),n=7,rings=4)
        x,y,z,r = side*.221,-.142,1.41,.059
        for k in (-1,1):
            tube(head,butter,[(x,y,z+r),(x+k*r*.61,y,z),(x,y,z-r)],.004,n=5)
        colors = ["#004692","#5befff","#049cf5","#53dfff","#174cea","#00acd8"]
        for i, col in enumerate(colors):
            verts=[(x,y,z-r),(x,y,z+r)] + [
                (x+r*.61*cos(j*pi/3),y+r*.5*sin(j*pi/3),z) for j in (i,i+1)]
            mesh(head,col,verts,[(0,2,3),(1,3,2)],False)
    mesh(head,skin,[(-.016,-.211,1.506),(.014,-.211,1.506),(0,-.215,1.56),
                    (0,-.235,1.514)],[(0,3,2),(2,3,1),(0,1,3)],False)
    patch(head,"#8d332a",[(-.056,1.461),(-.016,1.478),(.004,1.477),(.019,1.48),
                           (.043,1.475),(.063,1.481),(.027,1.456),(-.01,1.451)],.006)
    patch(head,ink,[(-.053,1.462),(-.009,1.47),(.061,1.478),(.015,1.465),(-.012,1.463)],.009)
    patch(head,rose,[(-.011,1.458),(.008,1.46),(.016,1.456),(-.006,1.455)],.01)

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
        tube(group,shine if col==pale else "#3978fa",streak,[max(.0002,k.w*.08) for k in knots],n=4)

    # Tapered buzz-cut follows the temple behind the rolled quiff.
    cap = (.229,.221,.239)
    ball(head,dark,(0,.032,1.671),cap,n=24,rings=15)
    ball(head,mid,(-.078,.073,1.777),(.208,.205,.179),n=22,rings=13)
    ball(head,dark,(0,.124,1.58),(.208,.138,.195),n=18,rings=9)
    # The temple edge follows the surface instead of exposing a circular cap.
    rows=[(.198,.207,1.545),(.184,.21,1.61),(.165,.206,1.66),
          (.117,.198,1.685),(.058,.19,1.71),(.056,.167,1.74),(.061,.126,1.78)]
    points=[]
    for left,right,z in rows:
        for i in range(9):
            x=left+(right-left)*i/8
            points.append((x,face_y(x,z)-.005,z))
    mesh(head,dark,points,[(i,i+1,i+10,i+9) for i in range(54) if i%9<8])
    for i in range(2):
        coords=[]
        for theta,h in [(-.86,.018),(-.74,-.006),(-.66,.005),(-.41,-.018),
                        (-.32,.002),(-.11,-.026),(.08,-.007),(.27,-.041)]:
            z=1.74-.054*i+h
            d=math.sqrt(1-((z-1.671)/cap[2])**2)
            coords.append((.235*d*cos(theta),.032+.23*d*sin(theta),z))
        tube(head,gold,coords,[.001,.006,.006,.008,.006,.008,.006,.001],6)

    # Curled nape falls to the right shoulder (viewer's left).
    for i in range(7):
        t=i/6
        a=-.14+.286*t
        y=.156+.092*sin(pi*t)
        lock(hair, [mid,dark,pale,mid][i%4],[
            (a,.11,1.789,.038),(a,y,1.667,.092),
            (a-.036,y+.04,1.531,.083),(a-.122,y+.026,1.429,.073),
            (a-.083,y+.03,1.344,.069),(a-.152,y,1.263+.02*t,.043),
            (a-.163,y-.01,1.317,.001)])
    for i in range(3):
        lock(hair,[mid,pale,mid][i],[
            (-.16,.079+i*.049,1.689,.056),(-.216,.04+i*.048,1.61,.09),
            (-.264,.028+i*.063,1.48,.069),(-.231,.01+i*.083,1.414,.065),
            (-.295,-.031+i*.068,1.336,.044),(-.336,.011+i*.053,1.392,.001)])
    # Overlapping barrel curls sweeping the crown diagonally over one brow.
    for i in range(6):
        y=.158-.053*i
        z=1.79+.05*sin(i*pi/5)
        lock(head,[mid,pale,mid,pale,dark,mid][i],[
            (.198,y+.019,1.721,.024),(.146,y+.016,z,.07),
            (.046,y-.005,z+.091,.092),(-.078,y-.029,z+.082,.106),
            (-.204,y-.035,z+.008,.081),(-.263,y-.01,z+.037,.047),
            (-.218,y-.018,z+.061,.001)])
    lock(head,pale,[
        (.16,-.087,1.753,.012),(.105,-.152,1.85,.073),
        (.002,-.168,1.871,.079),(-.06,-.214,1.781,.06),
        (-.025,-.242,1.694,.033),(-.036,-.246,1.64,.019),(-.07,-.231,1.621,.001)])
    lock(head,mid,[
        (.147,-.096,1.753,.009),(.105,-.183,1.805,.022),
        (.018,-.194,1.79,.04),(-.018,-.223,1.743,.036),
        (.04,-.24,1.682,.01),(.032,-.233,1.643,.001)])
    lock(head,pale,[
        (-.021,-.177,1.845,.025),(-.127,-.192,1.77,.068),
        (-.202,-.18,1.736,.06),(-.239,-.156,1.669,.049),(-.217,-.14,1.645,.018),
        (-.199,-.155,1.683,.001)])
    lock(head,mid,[
        (-.074,-.214,1.783,.042),(-.092,-.214,1.711,.056),
        (-.159,-.176,1.656,.046),(-.188,-.166,1.583,.042),
        (-.149,-.193,1.533,.024),(-.107,-.202,1.56,.001)])
    lock(head,pale,[
        (-.145,-.198,1.751,.011),(-.105,-.23,1.687,.022),
        (-.147,-.211,1.649,.022),(-.143,-.19,1.612,.008),(-.127,-.204,1.621,.001)])
    lock(head,mid,[
        (.106,-.12,1.836,.022),(.203,-.063,1.821,.046),
        (.206,-.072,1.762,.028),(.18,-.108,1.751,.001)])

neris_portrait()
