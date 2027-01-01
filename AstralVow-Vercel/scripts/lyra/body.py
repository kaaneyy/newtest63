"""Lyra's regalia, designed around her idle and audience portraits.
All dimensions in Blender world coordinates, front toward negative Y.
"""

def lyra_regalia():
    skin = "#ffcfb3"
    gold, edge, brass = "#edaf56", "#ffe2a0", "#a66136"
    night, plum, iris, orchid = "#25183f", "#482465", "#7646af", "#bc79fa"
    leather, tights = "#301d35", "#604358"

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
        badge(group, (x, y, z), size, 8)
        badge(group, (x, y-size*.34, z), size*.59, tint=edge)
        badge(group, (x, y-size*.5, z), size*.44, tint="#ca63f3")

    def bodice(group, color, rows):
        loft(group, color, [(0,y,z,w,d) for z,w,d,y in rows], 24)

    bodice("Hips", night, [
        (.762,.122,.087,0), (.809,.175,.107,.005),
        (.878,.178,.116,.004), (.98,.116,.084,0), (1.01,.105,.08,0)])
    bodice("Spine", plum, [
        (.926,.124,.093,0), (.978,.116,.094,0), (1.025,.119,.093,0),
        (1.108,.146,.108,-.006), (1.158,.168,.127,-.014),
        (1.208,.172,.123,-.014), (1.253,.157,.091,0)])
    bodice("Spine", skin, [
        (1.2,.151,.099,0), (1.253,.176,.102,0), (1.28,.181,.086,.001),
        (1.31,.108,.068,.001), (1.336,.063,.061,0), (1.48,.061,.057,0)])
    bodice("Spine", night, [
        (1.252,.14,.104,0), (1.28,.168,.095,0), (1.32,.089,.084,0),
        (1.37,.073,.073,0)])
    bodice("Spine", gold, [(1.356,.079,.077,0), (1.37,.076,.076,0)])
    bodice("Spine", night, [
        (.935,.131,.107,0), (.975,.126,.099,0), (1.055,.134,.108,-.003),
        (1.1,.149,.117,-.005)])
    for z,w,d in [(.951,.135,.109), (1.012,.134,.106), (1.084,.15,.121)]:
        bodice("Spine", gold, [(z,w,d,-.004), (z+.01,w,d,-.004)])
    for k in [-1,1]:
        for h in [0,.014]:
            tube("Spine", edge if h else gold, [
                (0,-.15,1.144+h),(.067*k,-.143,1.203+h),
                (.122*k,-.11,1.223+h),(.163*k,-.06,1.231+h)],
                [.006,.005,.005,.004], 6)
        tube("Spine",gold,[(0,-.117,1.279),(.095*k,-.088,1.284),
                           (.184*k,-.069,1.26)],.007,6)
        tube("Spine",brass,[(.067*k,-.1,.959),(.061*k,-.099,1.035),
                            (.09*k,-.1,1.111)],.005,6)
    jewel("Spine",0,-.121,1.274,.051)
    badge("Spine",(0,-.156,1.148),.049,6,edge)
    jewel("Spine",0,-.123,.989,.064)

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

    panel("Hips",[(.37,.405,.405,.117,.046),(.47,.363,.36,.088,.026),
                  (.694,.266,.244,.032,.015),(.847,.201,.154,0,.006),
                  (.945,.13,.104,0,0)],iris,9,54,4.62,.073)
    panel("Hips",[(.617,.345,.321,.047,.037),(.69,.287,.263,.04,.022),
                  (.82,.218,.193,0,.007),(.942,.14,.118,0,0)],plum,8,48,4.91,.087)
    panel("Hips",[(.799,.249,.207,0,.028),(.854,.2,.177,0,.009),
                  (.956,.146,.114,0,0)],night,8,48,5.49,.061)
    panel("Cape",[(.487,.391,.453,.137,.034),(.724,.331,.338,.081,.032),
                  (.952,.253,.221,.035,.012),(1.223,.226,.151,.017,0),
                  (1.28,.189,.087,0,0)],night,6,36,2.47,.08)

    # Inlaid front tabard, weighted with a large golden compass rose.
    bib = [(.461,.104,-.239),(.562,.086,-.23),(.72,.066,-.196),
           (.87,.081,-.163),(.95,.055,-.119)]
    for low,high,tint in [(-1,1,iris),(-1,-.89,edge),(.89,1,edge),(-.3,.3,orchid)]:
        mesh("Tabard",tint,[(w*s,y-(0 if tint==iris else .002),z)
             for z,w,y in bib for s in [low,high]],
             [(i,i+1,i+3,i+2) for i in range(0,8,2)])
    badge("Tabard",(0,-.244,.513),.108)
    badge("Tabard",(0,-.222,.688),.047,4,edge)
    badge("Tabard",(0,-.193,.814),.035)

    for k,suffix in [(-1,"R"),(1,"L")]:
        arm, sleeve, hand = [g+suffix for g in ("UpperArm","Forearm","Hand")]
        thigh, shin, foot = [g+suffix for g in ("Thigh","Shin","Foot")]
        def limb(group,tint,rows,n=14):
            loft(group,tint,[(k*x,y,z,w,d) for x,y,z,w,d in rows],n)
        limb(thigh,tights,[
            (.108,-.036,.44,.05,.053),(.108,-.036,.5,.06,.066),
            (.104,-.026,.58,.068,.072),(.099,-.012,.731,.082,.086),
            (.092,0,.851,.084,.095)])
        limb(thigh,night,[(.102,-.024,.634,.078,.081),(.101,-.02,.704,.084,.087)])
        limb(thigh,gold,[(.102,-.024,.631,.079,.083),(.102,-.024,.649,.08,.084)])
        badge(thigh,(k*.111,-.11,.648),.042,6)
        ball(shin,tights,(.108*k,-.036,.469),(.056,.059,.057))
        limb(shin,tights,[(.123,0,.092,.04,.046),(.117,-.009,.297,.057,.067),
                          (.114,-.018,.372,.061,.07),(.108,-.036,.473,.054,.055)])
        limb(shin,leather,[(.124,0,.07,.061,.071),(.124,0,.153,.051,.058),
                           (.117,-.008,.298,.062,.074),(.116,-.013,.339,.074,.081)])
        limb(shin,gold,[(.117,-.011,.305,.067,.076),(.116,-.013,.327,.075,.083)])
        tube(shin,brass,[(k*.124,-.067,.09),(k*.124,-.06,.156),
                         (k*.116,-.098,.327)],.006,6)
        jewel(shin,k*.116,-.099,.313,.053)
        limb(foot,leather,[(.124,-.053,.021,.066,.123),(.124,-.053,.054,.064,.119),
                          (.124,-.023,.088,.061,.086),(.124,0,.132,.053,.061)])
        limb(foot,night,[(.124,-.054,.004,.067,.125),(.124,-.054,.03,.068,.124)])
        limb(foot,gold,[(.124,-.054,.025,.069,.126),(.124,-.054,.036,.069,.125)])
        badge(foot,(k*.124,-.113,.077),.032)

        ball(arm,skin,(k*.184,0,1.269),(.072,.071,.066))
        limb(arm,skin,[(.254,-.016,1.108,.05,.051),(.218,-.01,1.196,.059,.056),
                       (.184,0,1.28,.068,.063)])
        limb(arm,plum,[(.294,-.025,.991,.054,.049),(.272,-.019,1.071,.052,.053),
                       (.221,-.009,1.193,.08,.073)])
        limb(arm,night,[(.244,-.016,1.134,.069,.069),(.218,-.009,1.196,.082,.079)])
        for x,z in [(.244,1.129),(.219,1.187)]:
            limb(arm,gold,[(x,-.01,z,.079,.078),(x-.004,-.009,z+.012,.082,.077)])
        jewel(arm,k*.248,-.095,1.157,.051)

        # A bent bell sleeve with a flared, downward-hanging cuff.
        ball(sleeve,plum,(.294*k,-.025,1.006),(.056,.059,.056))
        sections = [(-.025,1.005,.052,.05),(-.105,.948,.081,.078),
                    (-.168,.878,.105,.12),(-.214,.823,.119,.158)]
        def bell(spec,tint):
            n = 18
            pts = []
            for y,z,w,h in spec:
                for j in range(n):
                    a = 2*pi*j/n
                    pts.append((.31*k+w*sin(a),y+.036*cos(a),z-h*cos(a)))
            mesh(sleeve,tint,pts,[(p,q,q+n,p+n) for i in range(len(spec)-1)
                 for j in range(n) for p,q in [(i*n+j,i*n+(j+1)%n)]])
        bell(sections,plum)
        bell([(-.203,.835,.121,.155),(-.218,.82,.121,.16)],gold)
        tube(sleeve,night,[(k*.312,-.105,.961),(k*.32,-.262,.89)],[.051,.034],10)
        tube(sleeve,gold,[(k*.318,-.225,.909),(k*.32,-.249,.896)],.041,10)
        # Luminous piping, with a stitched star hanging from the inner rim.
        for j in range(6):
            a = 2*pi*j/6
            tube(sleeve,iris,[(.31*k+(w+.001)*sin(a),y+.036*cos(a),
                               z-(h+.001)*cos(a)) for y,z,w,h in sections],.004,5)
        tube(sleeve,edge,[(k*.31,-.181,.673),(k*.31,-.203,.7),
                          (k*.31,-.207,.734)],.004,5)
        badge(sleeve,(k*.31,-.207,.723),.041,6,edge)

        # Individually curved fingers wrap the staff. The other hand opens
        # outward so its silhouette stays readable when channeling a spell.
        ball(hand,skin,(k*.32,-.282,.865),(.036,.034,.046))
        for j in range(4):
            z = .88-.015*j
            if k < 0:
                points = [(-.342,-.289,z),(-.342,-.316,z),(-.322,-.326,z-.003),
                          (-.306,-.318,z-.007)]
            else:
                x = .292+j*.016
                length = [.067,.074,.067,.056][j]
                points = [(x,-.298,.849),(x+(j-1)*.004,-.323,.821),
                          (x+(j-1)*.012,-.345,.849-length)]
            tube(hand,skin,points,[.011]+[.009]*(len(points)-2)+[.006],7)
        tube(hand,skin,[(.297*k,-.275,.877),(.279*k,-.299,.873),
                        ((.302 if k<0 else .265)*k,-.313,.851)],[.017,.014,.009],8)

lyra_regalia()
