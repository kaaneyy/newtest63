"""Sunborn regalia. The blue mantle and front stole move independently."""
def zahra_regalia():
    skin = "#ad654c"
    blue, night, jewel = "#234694", "#132451", "#238cdd"
    pearl, linen, lilac = "#fffaf1", "#e8dcec", "#b6a9c5"
    edge, gold, ochre, bronze = "#ffedaf", "#ffc65b", "#d1852d", "#87431c"

    def diamond(g, x,y,z, w,h, c):
        mesh(g,c,[(x,y-w*.49,z),(x,y,z+h),(x-w,y,z),(x,y,z-h),(x+w,y,z)],
             [(0,j+1,(j+1)%4+1) for j in range(4)],False)

    def sapphire(g,x,y,z,r):
        diamond(g,x,y,z,r,r*1.35,gold)
        diamond(g,x,y-r*.31,z,r*.65,r*.87,night)
        diamond(g,x,y-r*.47,z,r*.48,r*.76,jewel)
        diamond(g,x-r*.08,y-r*.692,z+r*.29,.105*r,.16*r,pearl)

    def sun(g,x,y,z,r):
        for i in range(16):
            a=i*pi/8
            def v(rad,u,d=0):
                return (x+r*(rad*cos(a)-u*sin(a)),y-d*r,z+r*(rad*sin(a)+u*cos(a)))
            mesh(g,gold if i%2 else edge,[v(.37,-.094),v(.45,0,.075),
                    v(.37,.094),v(.82 if i%2 else 1,0)],[(0,3,1),(1,3,2)],False)
        ball(g,ochre,(x,y,z),(.51*r,.175*r,.51*r),n=14,rings=5)
        ball(g,gold,(x,y-r*.1,z),(.444*r,.189*r,.444*r),n=14,rings=5)
        ball(g,edge,(x-.13*r,y-.26*r,z+.15*r),(.11*r,.034*r,.08*r),n=7,rings=4)

    def form(g,c,rows):
        loft(g,c,[(0,y,z,w,d) for z,w,d,y in rows],24)

    form('Hips',night,[(.759,.12,.084,0),(.813,.177,.109,.009),
         (.887,.164,.113,.004),(.967,.127,.091,0),(.999,.111,.082,0)])
    form('Spine',skin,[(.923,.129,.092,0),(.983,.115,.088,0),(1.035,.117,.09,0),
         (1.123,.143,.1,-.007),(1.21,.156,.112,-.012),(1.259,.171,.099,0),
         (1.28,.182,.09,.002),(1.31,.113,.075,.003),(1.334,.066,.058,0),
         (1.477,.057,.052,0)])
    form('Spine',pearl,[(.996,.119,.096,0),(1.072,.14,.107,-.002),
         (1.113,.154,.116,-.008),(1.164,.178,.14,-.015),(1.208,.174,.126,-.013),
         (1.226,.168,.112,-.008)])
    form('Spine',night,[(.931,.137,.11,0),(.972,.132,.109,0),
         (1.012,.134,.108,0),(1.081,.148,.116,-.006)])
    for z,w,d,y in [(.946,.14,.114,0),(.981,.137,.113,0),
                    (1.069,.151,.121,-.005),(1.213,.178,.128,-.01)]:
        form('Spine',gold,[(z,w,d,y),(z+.013,w-.003,d-.003,y)])
    for k in (-1,1):
        for i in range(3):
            tube('Spine',linen if i else gold,[(.018*k,-.117,1.083),
                 ((.033+i*.033)*k,-.155+i*.011,1.159),
                 ((.074+i*.036)*k,-.132+i*.029,1.214)],
                 [.003,.007,.004],6)
        tube('Spine',gold,[(0,-.131,1.092),(.094*k,-.121,1.117),(.154*k,-.066,1.149),
                            (.167*k,.018,1.243),(.124*k,.034,1.289)],.011,7)
        tube('Spine',gold,[(0,-.157,1.17),(.087*k,-.119,1.248),
             (.131*k,-.069,1.295),(.159*k,-.005,1.317),(.155*k,.043,1.295)],.009,6)
        tube('Spine',gold,[(0,-.114,.928),(.097*k,-.087,.96),(.14*k,0,.99)],.011,7)
        for z,d in [(1.242,.127),(1.267,.109)]:
            tube('Spine',gold,[(0,-d,z),(.074*k,-d*.8,z+.021),(.117*k,-d*.54,1.311)],.0045,6)
    form('Spine',ochre,[(1.322,.092,.08,0),(1.373,.074,.069,0)])
    for z,w,d in [(1.322,.093,.083),(1.342,.086,.078),(1.363,.078,.072)]:
        form('Spine',gold,[(z,w,d,0),(z+.009,w-.003,d-.001,0)])
    sapphire('Spine',0,-.115,1.286,.033)
    sapphire('Spine',0,-.128,.959,.06)
    sun('Spine',0,-.156,1.15,.048)

    # Fluted layers of brocade and two gold bands around the curved hem.
    def drape(g,rows,arc,folds,colors):
        n=folds*8
        def point(row,u,extra=0,dz=0):
            z,w,d,y,sweep = row
            a=pi + arc*(u-.5)
            wave=cos(folds*2*pi*u)
            s=1+.068*wave+extra
            return (w*s*sin(a),y-d*s*cos(a),z+sweep*wave+dz)
        def cloth(rings,tone):
            pts=[point(row,i/n,f,h) for row,f,h in rings for i in range(n+1)]
            quads=[(j,j+1,j+2+n,j+1+n) for j in range(len(pts)-n-1) if j%(n+1)!=n]
            if isinstance(tone,tuple):
                for j,c in enumerate(tone):
                    mesh(g,c,pts,[q for q in quads if (q[0]%(n+1))%8 in ([0,1,6,7],[2,3,4,5])[j]])
            else:
                mesh(g,tone,pts,quads)
        cloth([(row,0,0) for row in rows],colors)
        bottom=rows[0]
        for z,t,c in [(0,.025,gold),(.037,.005,edge)]:
            cloth([(bottom,.004,z),(bottom,.004,z+t)],c)
        for u in (0,1):
            tube(g,gold,[point(r,u,.006) for r in rows],.011,6)
        for i in range(1,folds):
            tube(g,edge,[point(r,i/folds,.004) for r in rows],.0027,5)
    drape('Hips',[(.178,.425,.39,.156,.035),(.29,.386,.354,.108,.045),
         (.51,.328,.296,.066,.033),(.714,.26,.234,.032,.014),(.881,.183,.151,0,.003),
         (.946,.14,.112,0,0)],4.95,10,(pearl,linen))
    drape('Cape',[(.282,.552,.495,.263,.048),(.386,.496,.431,.24,.032),
         (.625,.376,.334,.172,.027),(.934,.212,.163,.098,.019),
         (1.152,.175,.117,.062,.012),(1.297,.164,.083,.012,0)],3.32,6,(blue,night))

    # Gold-edged central stole with applique sun and constellation studs.
    bib=[(.143,.155,-.269),(.219,.143,-.26),(.419,.114,-.223),
         (.611,.083,-.214),(.814,.076,-.182),(.944,.069,-.139)]
    for low,high,c in [(-1,1,blue),(-1,-.89,gold),(.89,1,gold),(-.85,-.82,edge),(.82,.85,edge)]:
        mesh('Tabard',c,[(w*s,y-(0 if c==blue else .003),z) for z,w,y in bib for s in (low,high)],
             [(i,i+1,i+3,i+2) for i in range(0,10,2)])
    for z,r,y in [(.151,.155,-.272),(.18,.149,-.269)]:
        tube('Tabard',gold,[(-r,y,z),(r,y,z)],.007,6)
    sun('Tabard',0,-.268,.313,.111)
    for k in [-1,1]:
        tube('Tabard',gold,[(0,-.228,.561),(.046*k,-.215,.725),(.067*k,-.157,.91)],.007,6)
    sapphire('Tabard',0,-.205,.765,.046)
    for i in range(5):
        diamond('Tabard',0,-.232,.419+i*.03,.01,.016,gold)

    for k,side in [(-1,'R'),(1,'L')]:
        arm,sleeve,hand=[g+side for g in ('UpperArm','Forearm','Hand')]
        thigh,shin,foot=[g+side for g in ('Thigh','Shin','Foot')]
        def limb(g,c,rows):
            loft(g,c,[(k*x,y,z,w,d) for x,y,z,w,d in rows],14)
        limb(thigh,skin,[(.108,-.036,.44,.055,.055),(.108,-.036,.5,.061,.066),
            (.104,-.025,.611,.075,.078),(.099,-.015,.727,.083,.086),(.092,0,.849,.079,.081)])
        limb(thigh,ochre,[(.101,-.02,.677,.083,.086),(.1,-.016,.719,.086,.089)])
        limb(thigh,gold,[(.101,-.021,.683,.084,.087),(.1,-.018,.694,.085,.089)])
        ball(shin,skin,(.108*k,-.036,.467),(.06,.061,.059))
        limb(shin,ochre,[(.124,0,.085,.047,.053),(.122,-.004,.172,.047,.051),
            (.117,-.021,.318,.072,.078),(.111,-.024,.402,.067,.072),
            (.109,-.032,.453,.083,.089)])
        limb(shin,gold,[(.124,0,.101,.056,.062),(.122,0,.192,.052,.056),
                        (.116,-.018,.331,.078,.082),(.11,-.027,.405,.069,.075)])
        limb(shin,edge,[(.111,-.027,.423,.077,.082),(.109,-.031,.446,.084,.091)])
        for s in [-1,1]:
            tube(shin,ochre,[(k*.124,-.063,.14),(k*.116+s*.043,-.088,.3),
                 (k*.112+s*.051,-.086,.369),(k*.11,-.119,.438)],.007,6)
        sapphire(shin,k*.11,-.121,.43,.061)
        limb(foot,bronze,[(.124,.026,.004,.025,.026),(.124,.026,.071,.039,.033)])
        limb(foot,night,[(.124,-.111,.005,.064,.072),(.124,-.103,.035,.067,.08),
                        (.124,-.064,.074,.063,.109)])
        limb(foot,gold,[(.124,-.112,.023,.067,.075),(.124,-.081,.054,.071,.117),
                        (.124,-.027,.089,.062,.092),(.124,0,.135,.052,.059)])
        sapphire(foot,k*.124,-.139,.074,.033)
        ball(arm,skin,(k*.184,0,1.267),(.07,.068,.067))
        limb(arm,skin,[(.294,-.025,.993,.046,.046),(.254,-.016,1.109,.047,.052),
                      (.218,-.01,1.195,.059,.056),(.184,0,1.28,.068,.063)])
        limb(arm,blue,[(.247,-.014,1.121,.058,.061),(.231,-.009,1.17,.067,.065)])
        for x,z in [(.246,1.12),(.23,1.162),(.211,1.218)]:
            limb(arm,gold,[(x,-.01,z,.067,.068),(x-.006,-.009,z+.017,.07,.069)])
        sun(arm,k*.211,-.081,1.22,.063)
        ball(sleeve,skin,(.294*k,-.025,1.006),(.05,.051,.05))
        def section(t):
            return (k*(.294+.026*t),-.025-.235*t,1.005-.115*t)
        tube(sleeve,skin,[section(0),section(.39),section(1)],[.049,.047,.035],12)
        tube(sleeve,ochre,[section(.29),section(.42),section(.96)],[.057,.054,.041],12)
        for t,r in [(.31,.06),(.51,.055),(.72,.05),(.91,.046)]:
            tube(sleeve,gold,[section(t-.04),section(t+.05)],r,12)
            tube(sleeve,edge,[section(t-.025),section(t)],r+.001,12)
        ball(hand,skin,(k*.32,-.271,.864),(.043,.036,.046))
        for j in range(4):
            x=k*(.291+j*.019)
            tube(hand,skin,[(x,-.291,.879),(x,-.315,.87),(x,-.323,.848),
                            (x,-.312,.829),(x,-.291,.823)],[.013,.012,.011,.01,.008],7)
        tube(hand,skin,[(k*.291,-.275,.87),(k*.275,-.295,.854),
                        (k*.276,-.316,.848),(k*.305,-.323,.848)],[.016,.015,.013,.01],8)

zahra_regalia()
