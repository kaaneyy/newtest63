"""Bruna • basalt portrait, volcanic horns and a three-strand forge braid."""
def bruna_portrait():
    head, eyes, hair = "Head", "Eyes", "Hair"
    skin, rose, ink = "#785761", "#bb8277", "#1a0f1c"
    dark, mid, pale, shine = "#641422", "#ad2317", "#df3920", "#ff8840"
    gold, butter, copper = "#e6a349", "#ffeb98", "#995027"
    ruby, garnet, glint = "#ffaa16", "#c74607", "#fff79e"
    # Oval temples, softly flattened cheeks, narrow jaw.
    profile = [
        (1.39,.009,-.135,.015), (1.406,.069,-.113,.054),
        (1.435,.119,-.079,.105), (1.473,.162,-.043,.161),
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
        dot(ink,x,1.583,.009,.024,.013)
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
        # The hammered brass pendants hang just behind the jawline.
        ball(head,skin,(side*.193,-.04,1.528),(.034,.037,.046))
        tube(head,gold,[(side*.21,-.076,1.51),(side*.22,-.128,1.468),
                        (side*.22,-.128,1.365)],.004,n=5)
        for z in (1.51,1.462,1.383):
            ball(head,butter,(side*.22,-.128 if z<1.5 else -.076,z),(.011,.011,.011),n=7,rings=4)
        def jewel(x,y,z,r):
            for k in (-1,1):
                tube(head,butter,[(x,y,z+r),(x+k*r*.61,y,z),(x,y,z-r)],.004,n=5)
            loft(head,copper,[(x,y,z+d*r,w*r,w*r) for d,w in [(-.89,.01),(0,.55),(.89,.01)]],n=5)
        jewel(side*.22,-.133,1.429,.057)
        jewel(side*.22,-.128,1.36,.019)
    mesh(head,skin,[(-.016,-.211,1.506),(.014,-.211,1.506),(0,-.215,1.56),
                    (0,-.235,1.514)],[(0,3,2),(2,3,1),(0,1,3)],False)
    patch(head,"#51262e",[(-.056,1.461),(-.016,1.478),(.004,1.477),(.019,1.48),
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
        tube(group,shine if col==pale else "#ff6432",streak,[max(.0002,k.w*.08) for k in knots],n=4)

    # Branched surface fissures follow the profile of the cheeks.
    def fault(points):
        coords = [(x,face_y(x,z)-.004,z) for x,z,w in points]
        tube(head, ruby, coords, [w for x,z,w in points], 5)

    fault([(.044,1.764,.001),(.006,1.72,.004),(-.005,1.686,.003),
           (-.034,1.664,.007),(-.036,1.646,.003),(-.051,1.63,.001)])
    fault([(-.034,1.664,.005),(-.059,1.678,.002),(-.074,1.677,.001)])
    fault([(.061,1.65,.001),(.081,1.682,.005),(.114,1.702,.001)])
    for side in (-1,1):
        h = .008 if side>0 else -.006
        fault([(side*x,z+h,w) for x,z,w in [
            (.092,1.552,.001),(.125,1.531,.003),(.14,1.505,.005),
            (.128,1.473,.002),(.117,1.46,.003),(.09,1.429,.0003)]])
        fault([(side*.14,1.505+h,.004),(side*.165,1.522+h,.002),
               (side*.184,1.517+h,.0006)])

    # Crown, widow's peak and swept locks of the fringe.
    ball(head,dark,(0,.049,1.705),(.248,.233,.201),n=24,rings=11)
    ball(head,dark,(0,.114,1.589),(.204,.16,.17),n=18,rings=9)
    for side in (-1,1):
        lock(head,mid,[(.005,-.175,1.769,.006),(.038,-.15,1.829,.05),
              (.061,-.076,1.871,.068),(.043,.041,1.91,.052),
              (.014,.147,1.879,.018)],side)
        lock(head,pale,[(.01,-.193,1.76,.002),(.059,-.198,1.8,.035),
             (.11,-.186,1.749,.042),(.147,-.163,1.672,.039),
             (.196,-.145,1.598,.029),(.281,-.128,1.53,.018),
             (.337,-.11,1.455,.009),(.318,-.114,1.399,.001)],side)
        lock(head,mid,[(.143,-.14,1.689,.032),(.199,-.113,1.581,.052),
             (.262,-.031,1.474,.055),(.243,.031,1.403,.027),
             (.217,.068,1.38,.001)],side)
        lock(head,dark,[(.166,.04,1.73,.07),(.194,.077,1.527,.065),
             (.219,.111,1.396,.052),(.259,.18,1.263,.037),
             (.246,.238,1.165,.001)],side)
        # Volcanic horns. Successive arcs lean outward, then hook up.
        stations = [
            (.152,.012,1.717,.097),(.221,-.004,1.742,.104),
            (.271,-.003,1.783,.086),(.302,.012,1.848,.072),
            (.291,.021,1.889,.054),(.254,.025,1.958,.025),
            (.25,.024,2.036,.001)]
        rows=[]
        for x,y,z,r in stations:
            rows.append([(side*(x+r*cos(j*pi/6)),y+r*sin(j*pi/6),
                          z-.22*r*cos(j*pi/6)) for j in range(12)])
        for j in range(12):
            tone = ["#211a29","#342839","#28232f","#3f3344"][j%4]
            verts=[row[i%12] for row in rows for i in (j,j+1)]
            mesh(head,tone,verts,[(i,i+1,i+3,i+2) for i in range(0,len(verts)-2,2)],False)
        # Follow the angled facets around the horn rather than floating the
        # magma in front. Each node picks a longitudinal ring and facet.
        def seam(nodes):
            path=[]
            for i,j,w in nodes:
                p=Vector(rows[i][j%12])
                v=Vector((side*cos(j*pi/6),sin(j*pi/6),0))
                path.append(p+.001*v)
            tube(head,ruby,path,[w for i,j,w in nodes],5)
        seam([(0,9,.002),(1,9,.008),(2,8,.004),(3,9,.006),
              (4,9,.003),(5,10,.0006)])
        seam([(1,9,.006),(2,10,.004),(2,11,.004),(3,0,.001)])
        seam([(1,6,.001),(1,7,.003),(2,8,.004)])
        seam([(3,9,.005),(3,10,.003),(4,11,.001)])
        seam([(3,9,.004),(4,8,.002),(4,7,.0003)])

    lock(head,pale,[(-.213,-.101,1.584,.025),(-.26,-.124,1.472,.038),
        (-.248,-.185,1.365,.038),(-.183,-.217,1.283,.036),
        (-.125,-.223,1.211,.025),(-.131,-.25,1.13,.016),(-.206,-.249,1.069,.001)])
    lock(head,mid,[(-.236,-.136,1.504,.03),(-.262,-.161,1.412,.036),
        (-.211,-.216,1.294,.028),(-.16,-.236,1.225,.021),(-.179,-.243,1.151,.001)])

    # Interlaced strands weave over and under one another on the curved
    # path from the high tie down the back. A separate band binds each end.
    def plait(t):
        return Vector((-.265*sin(t*pi*.93),
                       .106+.427*(1-(1-t)**4)+.045*sin(t*pi*2),
                       1.926+.116*sin(2*pi*t)-1.148*t**1.4))

    for i,tone in enumerate((mid,pale,"#ce3219")):
        path, shine_line, widths = [],[],[]
        for j in range(65):
            t=j/64
            center=plait(t)
            tangent=(plait(t+.001)-plait(max(0,t-.001))).normalized()
            v=tangent.cross(Vector((1,0,0))).normalized()
            u=v.cross(tangent)
            a=t*4.4*pi+2*pi*i/3
            r=.111-.034*t
            p=center+r*cos(a)*u+.52*r*sin(a*2)*v
            path.append(p)
            widths.append(r*.74)
            shine_line.append(p + r*.705*(u*cos(a)+v*sin(a)))
        tube(hair,tone,path,widths,10)
        tube(hair,shine,shine_line,.004,4)
    for t,r in [(0,.116),(1,.116)]:
        center=plait(t)
        axis=(plait(t+.001)-plait(max(0,t-.001))).normalized()
        tube(hair,gold,[center+axis*x for x in (-.047,-.04,-.03,.03,.04,.047)],
             [r,r*1.1,r,r,r*1.1,r],14)
    x,y,z=plait(1)
    for k in (-1,0,1):
        lock(hair,mid if k else pale,[(x+k*.036,y,z,.056),
             (x+.02+k*.055,y+.013,z-.10,.073),
             (x+.093+k*.07,y+.04,z-.226,.045),
             (x+.06+k*.078,y+.027,z-.325+.028*k,.018),
             (x+.007+k*.059,y+.02,z-.347+.04*k,.0008)])

bruna_portrait()
