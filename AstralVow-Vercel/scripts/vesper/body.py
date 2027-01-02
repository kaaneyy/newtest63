"""Vesper's regalia, a garnet court gown adapted for two-blade combat.
All dimensions in Blender world coordinates, front toward negative Y.
"""

def vesper_regalia():
    skin = "#ffcfbf"
    gold, edge, brass = "#edaf56", "#ffe2a0", "#a66136"
    night, velvet, rose, blood = "#190f1d", "#660d2b", "#dc2b47", "#970b2a"
    leather, tights = "#2d1424", "#4c303d"

    def badge(group, center, size, rays=4, tint=gold):
        # Faceted brooch, elongated along the vertical axis.
        x, y, z = center
        pts = [(x, y - size * .41, z)]
        faces = []
        for j in range(2*rays):
            a = pi*j/rays
            r = size*(.39 if j % 2 else 1)
            pts.append((x+.83*r*sin(a), y, z+r*cos(a)))
            faces.append((0, 1+(j+1)%(2*rays), 1+j))
        mesh(group, tint, pts, faces, False)

    def jewel(group, x, y, z, size):
        # Garnets have a dark bezel, pear-cut facets and a bright heart.
        def cut(d,w,h,tint):
            pts = [(x,y-d,z+h),(x+w,y-d,z+.21*h),
                   (x,y-d,z-1.28*h),(x-w,y-d,z+.21*h),
                   (x,y-d-.24*h,z+.16*h)]
            for i,c in enumerate(tint):
                mesh(group,c,[pts[i],pts[4],pts[(i+1)%4]],[(0,1,2)],False)
        cut(0,.59*size,size,(edge,gold,brass,gold))
        cut(.12*size,.45*size,.78*size,(rose,blood,velvet,"#fa4858"))
        badge(group,(x-.14*size,y-.32*size,z+.29*size),size*.2,4,"#ffd7cc")
        for k in [-1,1]:
            tube(group,gold,[(x,y,z-.99*size),
                 (x+k*.82*size,y,z+.28*size),
                 (x+k*.59*size,y,z+.66*size),
                 (x+k*.36*size,y,z+.58*size)],size*.057,5)

    def bodice(group, color, rows):
        loft(group, color, [(0,y,z,w,d) for z,w,d,y in rows], 24)

    bodice("Hips", night, [
        (.762,.122,.087,0), (.809,.175,.107,.005),
        (.878,.178,.116,.004), (.98,.116,.084,0), (1.01,.105,.08,0)])
    bodice("Spine", velvet, [
        (.926,.124,.093,0), (.978,.116,.094,0), (1.025,.119,.093,0),
        (1.108,.146,.108,-.006), (1.158,.168,.127,-.014),
        (1.208,.172,.123,-.014), (1.253,.157,.091,0)])
    bodice("Spine", skin, [
        (1.2,.151,.099,0), (1.253,.176,.102,0), (1.28,.181,.086,.001),
        (1.31,.108,.068,.001), (1.336,.063,.061,0), (1.48,.061,.057,0)])
    # Black lace choker with a scalloped top and hanging ruby.
    bodice("Spine",night,[(1.297,.13,.094,0),(1.33,.076,.073,0),
                         (1.357,.069,.068,0)])
    def lace(group,cx,cy,z,rx,ry,count,height):
        for i in range(count):
            pts = []
            for j in range(7):
                a = (i+j/6)*2*pi/count
                pts.append((cx+rx*sin(a), cy-ry*cos(a),z+height*sin(j*pi/6)))
            tube(group,night,pts,.004,5)
            tube(group,night,[pts[1],(cx,cy,z-.008),pts[-2]],.002,4)
    lace("Spine",0,0,1.35,.074,.074,14,.025)
    for k in [-1,1]:
        tube("Spine",gold,[(0,-.109,1.303),(.054*k,-.072,1.317),
                           (.075*k,-.012,1.332)],.004,6)
        # Embroidered scallops run from the pendant to each shoulder.
        trim = [(0,-.15,1.164),(.048*k,-.143,1.2),
                (.097*k,-.13,1.226),(.141*k,-.105,1.231),(.17*k,-.04,1.224)]
        tube("Spine",night,trim,.012,8)
        for a,b in zip(trim,trim[1:]):
            arc = [tuple(a[i]*(1-j/6)+b[i]*j/6 + (.018*sin(j*pi/6) if i==2 else 0)
                         for i in range(3)) for j in range(7)]
            tube("Spine",night,arc,.004,5)
        tube("Spine",blood,[(.022*k,-.15,1.145),(.093*k,-.128,1.196),
                             (.14*k,-.094,1.2)],.004,5)
    jewel("Spine",0,-.11,1.285,.044)
    jewel("Spine",0,-.153,1.142,.037)

    # A dark leather corselet with arched stays and crisscrossed gold cords.
    bodice("Spine",leather,[(.934,.14,.107,0),(.99,.126,.105,0),
                             (1.047,.134,.108,-.003),(1.11,.154,.123,-.005)])
    for k in [-1,1]:
        tube("Spine",brass,[(.136*k,-.038,.945),(.085*k,-.091,1.012),
                              (.095*k,-.109,1.11)],.006,5)
        tube("Spine",gold,[(.01*k,-.126,1.101),(.056*k,-.126,1.084),
                             (.117*k,-.09,1.099),(.145*k,-.052,1.123)],.005,5)
        tube("Spine",night,[(.034*k,-.109,.966),(.034*k,-.111,1.039),
                             (.034*k,-.129,1.104)],.016,7)
        for i in range(4):
            y = -.129-.014*(i/4)**2
            z = .968+i*.029
            tube("Spine",edge,[(.037*k,y,z),(-.037*k,y-.005,z+.028)],.003,5)

    # Two separate bat-wing train panels. The central cut leaves the
    # backs of both knees free when lunging.
    for k in [-1,1]:
        for layer in [0,1]:
            def cloth(u,v):
                width = .105+.28*v
                fold = cos(u*pi*8)
                drop = (.674 if layer==0 else .41)*v
                return (k*(.103+.14*v+width*(u-.5)),
                        .109+.59*v-.37*u*v+.042*fold*v-.053*layer,
                        .95-drop+.11*u*v+.065*v*v*cos(7*pi*u))
            n = 36
            rows = [0,.14,.36,.68,.93,1]
            for a,b,tint in [(0,1,velvet if not layer else night),
                             (.935,1,blood if not layer else velvet)]:
                vs = rows if not a else [a,b]
                pts = [(x,y-(.005 if a else 0),z)
                       for v in vs for i in range(n+1)
                       for x,y,z in [cloth(i/n,v)]]
                faces = []
                for j in range(len(vs)-1):
                    for i in range(n):
                        p=j*(n+1)+i
                        face=(p,p+1,p+n+2,p+n+1)
                        faces.append(face if k<0 else face[::-1])
                mesh("Cape",tint,pts,faces)
            tube("Cape",gold,[cloth(i/n,1) for i in range(n+1)],.0045,5)
            for i in [0,1]:
                tube("Cape",gold,[cloth(i,v) for v in rows],.005,5)

    def panel(group, rows, color, folds, detail, span, flute, sign=1):
        # Sweep fluted cloth through expanding arcs. Narrower overlays expose
        # a contrasting lining and keep the legs readable during a stride.
        def point(u, row):
            z,w,d,y,amp = row
            a = pi+(u-.5)*span
            wave = cos(2*pi*folds*u)
            f = 1+flute*wave
            return (w*f*sin(a)*sign, y-d*f*cos(a), z+amp*wave)

        def surface(rs,c):
            pts = [point(i/detail,r) for r in rs for i in range(detail+1)]
            faces = []
            for j in range(len(rs)-1):
                for i in range(detail):
                    p = j*(detail+1)+i
                    face = (p,p+1,p+detail+2,p+detail+1)
                    faces.append(face if sign>0 else face[::-1])
            mesh(group,c,pts,faces)
        surface(rows,color)
        rim = rows[0]
        z,w,d,y,amp = rim
        surface([(z-.002,w+.001,d+.001,y,amp),
                 (z+.019,w+.003,d+.003,y,amp)],gold)
        for u in (0,1):
            tube(group,edge,[point(u,r) for r in rows],.005,5)

    panel("Hips",[(.68,.32,.29,.062,.051),(.74,.27,.243,.04,.018),
                  (.843,.213,.15,0,.018),(.94,.153,.123,0,0)],blood,9,54,4.63,.093)
    panel("Hips",[(.763,.27,.234,0,.04),(.825,.23,.192,0,.012),
                  (.942,.153,.122,0,0)],velvet,9,54,5.12,.076)
    panel("Hips",[(.849,.219,.187,0,.023),(.903,.179,.141,0,.008),
                  (.96,.151,.123,0,0)],night,12,48,5.57,.065)
    for k in [-1,1]:
        tube("Hips",gold,[(0,-.139,.94),(.078*k,-.151,.885),
                          (.14*k,-.132,.88),(.189*k,-.084,.911)],.004,6)
        jewel("Hips",.108*k,-.15,.855,.028)
    jewel("Hips",0,-.147,.946,.058)
    # Short, pointed front placket, released from the waist on a separate pivot.
    bib = [(.633,.002,-.229),(.724,.068,-.196),(.815,.08,-.18),
           (.89,.056,-.155),(.947,.055,-.126)]
    for lo,hi,tint in [(-1,1,night),(-1,-.9,gold),(.9,1,gold),(-.7,.7,blood)]:
        mesh("Tabard",tint,[(w*s,y-(0 if tint==night else .003),z)
             for z,w,y in bib for s in [lo,hi]],
             [(i,i+1,i+3,i+2) for i in range(0,8,2)])
    jewel("Tabard",0,-.214,.736,.041)

    for k,suffix in [(-1,"R"),(1,"L")]:
        arm, sleeve, hand = [g+suffix for g in ("UpperArm","Forearm","Hand")]
        thigh, shin, foot = [g+suffix for g in ("Thigh","Shin","Foot")]
        def limb(group,tint,rows,n=14):
            loft(group,tint,[(k*x,y,z,w,d) for x,y,z,w,d in rows],n)
        limb(thigh,tights,[
            (.108,-.036,.44,.05,.053),(.108,-.036,.5,.06,.066),
            (.104,-.026,.58,.068,.072),(.099,-.012,.731,.082,.086),
            (.092,0,.851,.084,.095)])
        limb(thigh,velvet,[(.108,-.036,.462,.056,.058),(.104,-.026,.59,.073,.08),
                           (.102,-.018,.679,.085,.086)])
        limb(thigh,night,[(.102,-.024,.609,.078,.085),(.101,-.02,.681,.088,.091)])
        lace(thigh,k*.101,-.02,.677,.086,.092,13,.027)
        jewel(thigh,k*.109,-.116,.65,.039)
        ball(shin,leather,(.108*k,-.036,.469),(.058,.062,.06))
        limb(shin,leather,[(.124,0,.07,.061,.071),(.124,0,.153,.045,.056),
                           (.117,-.008,.297,.067,.078),(.114,-.022,.376,.064,.075),
                           (.108,-.036,.476,.06,.065)])
        limb(shin,night,[(.11,-.03,.421,.064,.07),(.108,-.036,.482,.063,.068)])
        for m in [-1,1]:
            tube(shin,gold,[(k*.124+m*.03,-.048,.112),(k*.116+m*.037,-.077,.319),
                            (k*.108+m*.052,-.077,.423),(k*.108,-.108,.458)],.005,5)
            for i in range(5):
                z=.158+i*.029
                y=-.058-i*.007
                tube(shin,blood,[(k*.124+m*.027,y,z),(k*.124-m*.027,y-.008,z+.028)],.005,6)
        jewel(shin,k*.108,-.107,.465,.055)
        jewel(shin,k*.12,-.087,.314,.039)
        limb(foot,leather,[(.124,-.053,.021,.066,.123),(.124,-.053,.054,.064,.119),
                          (.124,-.023,.088,.061,.086),(.124,0,.132,.053,.061)])
        limb(foot,night,[(.124,-.054,.004,.067,.125),(.124,-.054,.03,.068,.124)])
        limb(foot,gold,[(.124,-.054,.025,.069,.126),(.124,-.054,.036,.069,.125)])
        badge(foot,(k*.124,-.113,.077),.032)

        ball(arm,skin,(k*.184,0,1.269),(.072,.071,.066))
        limb(arm,skin,[(.254,-.016,1.108,.05,.051),(.218,-.01,1.196,.059,.056),
                       (.184,0,1.28,.068,.063)])
        limb(arm,night,[(.294,-.025,.991,.054,.049),(.272,-.019,1.071,.052,.053),
                       (.221,-.009,1.193,.08,.073)])
        lace(arm,k*.218,-.009,1.19,.079,.078,14,.025)
        # Gathered, petal-shaped sleeve caps with a second underskirt.
        for i in range(2):
            n = 56
            pts = []
            for h,w in [(0,.113),(.049,.099),(.092,.077)]:
                for j in range(n):
                    a = j*2*pi/n
                    r = w+.012*cos(8*a)
                    pts.append((k*(.258-h*.38+r*sin(a)),r*cos(a)-.015,
                                1.067+h+.022*i+.018*cos(a*8)))
            mesh(arm,night if i==0 else blood,pts,[(j+n,q+n,q,j)
                 for m in range(2) for v in range(n) for j,q in [(v+m*n,(v+1)%n+m*n)]])
        jewel(arm,k*.248,-.13,1.153,.044)
        ball(sleeve,night,(.294*k,-.025,1.006),(.056,.059,.056))
        tube(sleeve,night,[(.294*k,-.025,1.005),(.31*k,-.105,.966),
                           (.317*k,-.199,.916),(.32*k,-.265,.893)],[.05,.059,.039,.032],12)
        tube(sleeve,velvet,[(.307*k,-.077,.977),(.312*k,-.127,.952),
                            (.318*k,-.237,.897)],[.071,.061,.041],12)
        for y,z,w in [(-.077,.977,.073),(-.229,.906,.048),(-.24,.899,.046)]:
            tube(sleeve,gold,[(.314*k,y,z),(.314*k,y-.008,z-.004)],w,12)
        tube(sleeve,gold,[(.312*k,-.109,1.035),(.312*k,-.17,.992),
                           (.317*k,-.25,.935)],.005,6)
        # Both gloved hands wrap the blade grips.
        ball(hand,night,(k*.32,-.282,.865),(.036,.034,.046))
        for j in range(4):
            z = .88-.015*j
            points = [(k*.342,-.289,z),(k*.342,-.316,z),(k*.322,-.326,z-.003),
                      (k*.306,-.318,z-.007)]
            tube(hand,leather if j!=1 else gold,points,[.011,.009,.009,.006],7)
        tube(hand,night,[(.297*k,-.275,.877),(.279*k,-.299,.873),
                        (.302*k,-.313,.851)],[.017,.014,.009],8)

vesper_regalia()
