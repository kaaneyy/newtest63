"""Bruna's basalt plate, gold masonry inlays and split lighthouse banner."""
def bruna_armour():
    skin, magma, hot = "#785761", "#ff6115", "#ffcf4e"
    iron, steel, slate = "#241e2d", "#403448", "#675266"
    gold, sun, bronze = "#e4a34b", "#ffdf8e", "#955329"
    silk, red = "#680e25", "#b72a36"

    def sigil(bone,x,y,z,w,h):
        # A faceted, gilt diamond with a molten center.
        for r,dy,shades in [(1,0,(sun,gold,bronze,gold)),(.64,.22,(steel,iron,steel,iron)),
                            (.39,.35,(hot,magma,red,magma))]:
            ring = [(x+w*r*sin(i*pi/2),y-w*dy,z+h*r*cos(i*pi/2)) for i in range(4)]
            for i,c in enumerate(shades):
                mesh(bone,c,[ring[i],(x,y-w*(dy+.27),z),ring[(i+1)%4]],[(0,1,2)],False)

    def fault(bone,points):
        tube(bone,magma,points,[.001]+[.006]*(len(points)-2)+[.001],5)
        x,y,z = points[len(points)//2]
        ball(bone,hot,(x,y-.004,z),(.007,.004,.008),n=6,rings=4)

    def core(bone,c,rows):
        loft(bone,c,[(0,y,z,w,d) for z,w,d,y in rows],20)

    core("Hips",iron,[(.747,.148,.108,0),(.824,.196,.129,0),(.918,.17,.122,0),
                      (1.022,.139,.112,0)])
    core("Spine",skin,[(1.094,.175,.133,0),(1.181,.211,.155,-.015),(1.238,.208,.141,-.01),
                       (1.277,.193,.106,0),(1.33,.094,.082,0),(1.363,.076,.071,0),
                       (1.465,.07,.069,0)])
    # A tapered cuirass built of overlapping iron lames.
    core("Spine",iron,[(.927,.146,.114,0),(.986,.144,.119,0),(1.087,.183,.141,-.01),
                       (1.178,.207,.166,-.015),(1.202,.199,.153,-.015)])
    for i in range(3):
        z = .938+i*.064
        w = .157+i*.015
        r = .126+i*.017
        core("Spine",steel,[(z,w-.012,r-.013,-.006),(z+.057,w+.008,r+.007,-.006),
                             (z+.08,w,r,-.006)])
        core("Spine",gold,[(z+.048,w+.008,r+.006,-.006),(z+.062,w+.009,r+.009,-.006)])
    core("Hips",bronze,[(.88,.192,.148,0),(.947,.174,.138,0)])
    core("Hips",iron,[(.891,.195,.151,0),(.935,.183,.143,0)])
    sigil("Hips",0,-.161,.918,.072,.067)
    sigil("Spine",0,-.185,1.12,.05,.067)
    fault("Spine",[(-.042,-.074,1.36),(-.027,-.078,1.331),(.028,-.103,1.303),
                   (.004,-.124,1.263),(.041,-.149,1.243),(.036,-.161,1.208)])
    for k in (-1,1):
        tube("Spine",gold,[(.01*k,-.174,1.104),(.07*k,-.189,1.16),
                           (.125*k,-.158,1.19),(.188*k,-.102,1.191),(.216*k,0,1.177)],.013,7)
        tube("Spine",sun,[(.068*k,-.164,1.128),(.083*k,-.182,1.167)],.008,6)
        fault("Spine",[(.019*k,-.127,1.271),(.051*k,-.126,1.259),(.072*k,-.149,1.231),
                       (.11*k,-.127,1.237),(.133*k,-.107,1.216),(.173*k,-.076,1.206)])
        tube("Hips",gold,[(.048*k,-.145,.915),(.126*k,-.123,.915),(.179*k,-.071,.909)],.008,5)

    # Both independently draped rear panels are released from the belt.
    for k in [-1,1]:
        def tail(u,t):
            return (k*(.092+.08*u+t*(.052+.26*u)),
                    .107-.087*u+t*(.447-.395*u+.036*cos(pi*u*4)),
                    .914-t*(.622-.132*u+.036*cos(pi*u*4)))
        n = 20
        axis = [0,.21,.49,.72,.97,1]
        points = [tail(i/n,v) for v in axis for i in range(n+1)]
        mesh("Cape",silk,points,[(q,q+1,q+n+2,q+n+1)
             for j in range(len(axis)-1) for i in range(n) for q in [j*(n+1)+i]])
        for u in [0,.94,1]:
            tube("Cape",gold,[tail(u,v) for v in axis],.006,5)
        tube("Cape",gold,[tail(i/n,1) for i in range(n+1)],.007,5)

    # Split point and inlaid knot motif on the crimson front banner.
    rows = [(.33,-.244,.119),(.52,-.237,.093),(.706,-.205,.072),(.897,-.151,.057)]
    def banner(u,j,d=0):
        z,y,w = rows[j]
        return (w*u,y-.009*cos(2*pi*u)-d,z+(.072*(1-abs(u)) if j==0 else 0))
    for i in range(16):
        col = gold if i in (0,15) else silk if i%5==1 else red
        mesh("Tabard",col,[banner(u/8-1,j) for j in range(4) for u in (i,i+1)],
             [(p,p+1,p+3,p+2) for p in range(0,6,2)])
    tube("Tabard",gold,[banner(i/8-1,0) for i in range(17)],.008,5)
    for k in (-1,1):
        tube("Tabard",gold,[(0,-.222,.724),(.042*k,-.236,.629),(-.045*k,-.25,.5),
                             (.074*k,-.249,.393)],.005,5)
    sigil("Tabard",0,-.254,.549,.023,.048)

    for k,s in [(-1,'R'),(1,'L')]:
        thigh,shin,foot = [name+s for name in ('Thigh','Shin','Foot')]
        arm,fore,hand = [name+s for name in ('UpperArm','Forearm','Hand')]
        def plate(bone,c,levels,n=12):
            loft(bone,c,[(k*x,y,z,w,d) for z,x,y,w,d in levels],n)
        def trim(bone,c,points,r=.009):
            tube(bone,c,[(k*x,y,z) for x,y,z in points],r,6)

        # Broad cuisses and peaked knee guards.
        plate(thigh,skin,[(.436,.111,-.035,.074,.077),(.562,.117,-.028,.102,.104),
                          (.755,.108,-.011,.111,.126),(.863,.095,0,.096,.105)])
        plate(thigh,iron,[(.707,.11,-.01,.113,.132),(.82,.103,-.008,.121,.127),
                          (.863,.1,0,.115,.123)])
        plate(thigh,gold,[(.7,.11,-.01,.114,.131),(.72,.11,-.01,.116,.135)])
        fault(thigh,[(.123*k,-.145,.718),(.149*k,-.13,.691),(.125*k,-.13,.633),
                     (.154*k,-.126,.601),(.168*k,-.12,.585)])
        ball(shin,steel,(k*.118,-.067,.471),(.111,.115,.124),n=10,rings=6)
        sigil(shin,.12*k,-.182,.478,.083,.107)
        for m in [-1,1]:
            trim(shin,gold,[(.12,-.168,.576),(.12+m*.084,-.15,.54),(.12+m*.107,-.084,.487),
                            (.12+m*.091,-.132,.419),(.12,-.151,.393)],.012)
        plate(shin,iron,[(.077,.129,0,.08,.087),(.249,.132,-.01,.095,.106),
                         (.364,.122,-.024,.112,.115),(.463,.114,-.03,.094,.091)])
        for z,y,w in [(.137,-.002,.092),(.33,-.021,.114),(.379,-.028,.112)]:
            plate(shin,gold,[(z,.126,y,w,w+.003),(z+.02,.126,y,w+.004,w+.006)])
        trim(shin,steel,[(.131,-.088,.14),(.133,-.115,.26),(.126,-.137,.353)],[.02,.035,.024])
        fault(shin,[(.161*k,-.089,.15),(.163*k,-.107,.211),(.183*k,-.103,.245),
                    (.178*k,-.117,.29),(.201*k,-.103,.319)])
        plate(foot,iron,[(.002,.129,-.059,.109,.176),(.041,.129,-.059,.111,.18),
                         (.093,.129,-.06,.106,.171),(.137,.128,-.012,.088,.107),
                         (.184,.128,-.003,.082,.084)])
        plate(foot,gold,[(.021,.129,-.059,.112,.18),(.038,.129,-.059,.114,.183)])
        for m in [-1,1]:
            trim(foot,gold,[(.129,-.126,.138),(.129+.071*m,-.119,.111),
                            (.129+.099*m,-.113,.052)],.012)
            trim(foot,slate,[(.129+.036*m,-.231,.04),(.129+.031*m,-.213,.099),
                             (.129+.026*m,-.137,.122)],.007)

        # Three swept pauldron tiers, each with a peaked gilt rim.
        plate(arm,iron,[(.978,.296,-.025,.077,.078),(1.1,.267,-.012,.098,.097),
                        (1.285,.184,0,.098,.103)])
        for layer in range(3):
            n=16
            level=1.083+.073*layer
            size=.124+.02*layer
            def rim(i,t,r=1):
                a=2*pi*i/n
                x=.264-.018*layer-.035*t+size*r*cos(a)
                y=-.012+size*r*sin(a)
                z=level+.089*t+.017*layer*t+.024*cos(4*a)+.043*max(0,cos(a))**4
                return (x*k,y,z)
            pts=[rim(i,t,r) for t,r in [(0,1),(.57,.9),(1,.55),(1.05,.095)] for i in range(n)]
            mesh(arm,steel if layer!=1 else iron,pts,
                 [(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i)
                  for j in range(3) for i in range(n)] + [tuple(range(3*n,4*n))],False)
            tube(arm,gold,[rim(i,0) for i in range(n+1)],.012,6)
            tube(arm,bronze,[rim(i,.17,.98) for i in range(n+1)],.007,5)
        trim(arm,gold,[(.095,-.073,1.258),(.15,-.117,1.339),(.225,-.131,1.366),
                       (.307,-.106,1.343),(.393,-.011,1.302)],.014)
        sigil(arm,k*.246,-.173,1.282,.049,.069)
        ball(fore,iron,(k*.294,-.025,1.005),(.085,.083,.084),n=10,rings=6)
        trim(fore,steel,[(.295,-.034,1),(.309,-.095,.976),(.317,-.202,.918),
                         (.32,-.266,.884)],[.081,.098,.069,.058])
        for y,z,r in [(-.064,.991,.105),(-.105,.967,.099),(-.212,.912,.076),(-.246,.899,.072)]:
            trim(fore,gold,[(.315,y,z),(.315,y-.016,z-.008)],[r,r-.002])
        for m in [-1,1]:
            trim(fore,bronze,[(.311+m*.049,-.128,1.042),(.316+m*.037,-.176,1),
                              (.32+m*.034,-.244,.967)],.009)
        # Individual armored fingers wrapped over the horizontal handle.
        ball(hand,iron,(k*.32,-.263,.863),(.078,.059,.067),n=10,rings=6)
        for j in range(4):
            x=.32+.033*(j-1.5)
            trim(hand,steel,[(x,-.277,.891),(x,-.326,.893),(x,-.342,.853),
                             (x,-.326,.812),(x,-.295,.804)],[.019,.019,.018,.016,.013])
            trim(hand,slate,[(x,-.338,.877),(x,-.346,.85)],.015)
        trim(hand,iron,[(.278,-.262,.88),(.251,-.298,.891),(.258,-.327,.866)],
             [.026,.023,.019])

bruna_armour()
