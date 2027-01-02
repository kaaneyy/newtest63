"""Neris's stormglass gorget, swept falcon armor, wrist guards and plated talons."""
def neris_regalia():
    skin = "#b66a49"
    gold, tip, brass = "#ecad4e", "#ffe59c", "#a46027"
    night, navy, blue, lilac = "#141632", "#232b64", "#384b9e", "#959fe4"
    snow, pearl, sapphire = "#fffbff", "#c2c9f1", "#00baff"
    spine, hips = 'Spine', 'Hips'

    def jewel(group,x,y,z,w,h):
        for r,d,colors in [(1,0,(tip,gold,brass,gold)),
                           (.74,.17,(night,navy,night,navy)),
                           (.57,.26,("#96ffff","#167bea","#0151cc",sapphire))]:
            outline = [(x+w*r*sin(i*pi/2),y-w*d,z+h*r*cos(i*pi/2)) for i in range(4)]
            for i,c in enumerate(colors):
                mesh(group,c,[outline[i],(x,y-w*(d+.24),z),outline[(i+1)%4]],[(0,1,2)],False)

    def feather(group,base,point,width,color,shade):
        # Two convex vanes and a bright keel, with a notch near the tip.
        a,b = Vector(base),Vector(point)
        v = (b-a).normalized()
        cross = Vector((0,-1,0)).cross(v).normalized()
        def vert(t,u,h=0):
            return a.lerp(b,t)+width*cross*u+Vector((0,-h*width,0))
        for k,c in [(-1,shade),(1,color)]:
            axis = [(0,0),(.28,.92),(.54,1),(.62,.56),(.61,.89),(.79,.62),(1,0)]
            verts = [vert(t,s*k) for t,s in axis]+[vert(.32,0,.5),vert(.67,0,.32)]
            faces = [(0,1,7),(7,1,2),(7,2,3),(7,3,8),(8,3,4),(8,4,5),(8,5,6)]
            mesh(group,c,verts,faces if k==1 else [f[::-1] for f in faces],False)

    def torso(group,c,rows):
        loft(group,c,[(0,y,z,w,d) for z,w,d,y in rows],20)

    # Tapered leather cuirass, beneath the azure breastplate.
    torso(hips,night,[(.739,.124,.099,0),(.817,.178,.119,0),(.914,.151,.108,0),
                       (.971,.125,.096,0),(1.023,.122,.092,0)])
    torso(spine,skin,[(1.094,.147,.116,0),(1.164,.178,.143,-.014),(1.212,.183,.135,-.013),
                      (1.262,.186,.104,-.002),(1.286,.161,.081,0),(1.338,.065,.063,0),
                      (1.47,.06,.057,0)])
    torso(spine,navy,[(.925,.135,.098,0),(.983,.124,.098,0),(1.057,.137,.107,0),
                      (1.108,.166,.131,-.013),(1.158,.189,.15,-.019),(1.214,.184,.143,-.009)])
    torso(spine,night,[(.942,.139,.104,0),(1.013,.133,.103,0),(1.076,.151,.123,-.006)])
    torso(spine,gold,[(1.053,.148,.121,-.006),(1.071,.152,.125,-.006)])
    torso(spine,gold,[(1.299,.124,.097,0),(1.333,.083,.078,0),(1.357,.078,.073,0)])
    torso(spine,night,[(1.307,.122,.097,0),(1.338,.083,.077,0),(1.348,.082,.075,0)])

    # Girdle and feather-shaped split skirt.
    torso(hips,brass,[(.88,.17,.126,0),(.942,.141,.11,0)])
    torso(hips,navy,[(.89,.171,.13,0),(.93,.151,.118,0)])
    for k,suffix in [(-1,'R'),(1,'L')]:
        arm,fore,hand = [name+suffix for name in ('UpperArm','Forearm','Hand')]
        thigh,shin,foot = [name+suffix for name in ('Thigh','Shin','Foot')]

        def trim(group,c,pts,r=.008,n=6):
            tube(group,c,[(k*x,y,z) for x,y,z in pts],r,n)
        def armor(group,c,rows,n=12):
            loft(group,c,[(k*x,y,z,rx,ry) for z,x,y,rx,ry in rows],n)
        def plume(group,start,end,w,c,shadow):
            feather(group,(k*start[0],*start[1:]),(k*end[0],*end[1:]),w,c,shadow)

        # Gold-edged falcon motif across the chest, with layered sapphire blades.
        for i in range(4):
            x = .067+.032*i
            plume(spine,(x*.68,-.161+.014*i,1.116),
                  (x+.03,-.176+.018*i,1.223+.008*i),.024,blue,navy)
        trim(spine,gold,[(.008,-.166,1.102),(.062,-.187,1.148),(.098,-.171,1.159),
                         (.148,-.136,1.171),(.19,-.071,1.205)],[.009,.014,.01,.011,.002])
        trim(spine,tip,[(.071,-.182,1.156),(.089,-.182,1.178),(.086,-.18,1.205)],
             [.004,.009,.001])
        trim(spine,gold,[(.022,-.129,1.066),(.052,-.112,1.012),(.073,-.094,.956),
                         (.127,-.066,.93)],[.012,.009,.007,.002])
        trim(spine,gold,[(.026,-.123,1.282),(.066,-.119,1.252),(.115,-.127,1.216)],
             [.014,.009,.004])
        trim(hips,gold,[(.014,-.136,.881),(.083,-.119,.918),(.154,-.054,.934)],.01)
        for i in range(4):
            plume("Cape",(.098+i*.013,.087,.881),(.131+.067*i,.321-.087*i,.426+.072*i),
                  .056,blue if i%2 else navy,night)
        for i in range(4):
            plume("Tabard",(.03+i*.03,-.113+.011*i,.89),
                  (.097+i*.05,-.174+.019*i,.695+.031*i),.043,
                  [navy,pearl,navy,blue][i],[night,lilac,night,navy][i])
        for i in range(3):
            plume("Tabard",(.02+i*.04,-.124+.006*i,.896),
                  (.104+i*.059,-.18+.013*i,.77+.027*i),.034,snow,pearl)
        trim(hips,tip,[(.026,-.149,.895),(.124,-.134,.877),(.192,-.092,.85)],
             [.007,.012,.001])

        # Bare shoulders with avian cuffs and a fitted bracer.
        ball(arm,skin,(k*.186,0,1.258),(.076,.076,.089),n=12,rings=7)
        armor(arm,skin,[(.976,.295,-.025,.049,.05),(1.076,.262,-.015,.061,.064),
                        (1.186,.22,-.006,.066,.07),(1.276,.181,0,.067,.065)])
        armor(arm,night,[(1.067,.266,-.019,.069,.07),(1.147,.237,-.009,.073,.074),
                         (1.202,.219,-.004,.079,.081)])
        for i in range(3):
            plume(arm,(.195+.015*i,-.063,1.194),(.292+.035*i,-.076,1.061+.046*i),
                  .031,snow if i==1 else blue,pearl if i==1 else navy)
        trim(arm,gold,[(.156,-.049,1.184),(.201,-.091,1.198),(.261,-.086,1.207),
                       (.284,-.049,1.236),(.303,-.041,1.25)],[.007,.01,.013,.01,.001])
        trim(arm,gold,[(.23,-.086,1.197),(.245,-.103,1.158),(.24,-.099,1.129)],
             [.003,.012,.001])
        ball(fore,navy,(k*.294,-.025,1.006),(.055,.058,.057),n=9,rings=5)
        trim(fore,navy,[(.296,-.026,1.007),(.304,-.105,.966),(.32,-.216,.91),
                        (.32,-.268,.884)],[.053,.064,.046,.041],10)
        for y,z,r in [(-.054,1,.069),(-.092,.977,.071),(-.211,.92,.055),(-.241,.899,.052)]:
            trim(fore,gold,[(.312,y,z),(.312,y-.013,z-.006)],[r,r-.002],10)
        trim(fore,gold,[(.315,-.078,1.053),(.317,-.137,1.032),
                        (.325,-.237,.945)],[.012,.019,.002])
        trim(fore,tip,[(.361,-.082,1.017),(.365,-.157,.968),(.356,-.224,.928)],
             [.009,.006,.001])
        ball(hand,night,(k*.325,-.274,.86),(.045,.046,.061),n=9,rings=6)
        for j in range(4):
            z=.884-j*.022
            trim(hand,skin,[(.35,-.289,z),(.346,-.32,z),(.317,-.331,z),
                            (.297,-.318,z),(.296,-.302,z)],[.013,.013,.012,.011,.009],7)
        trim(hand,skin,[(.305,-.265,.883),(.285,-.289,.891),(.29,-.318,.883),
                        (.312,-.323,.876)],[.017,.016,.014,.01],7)

        # Thigh straps and articulated high greaves.
        armor(thigh,skin,[(.446,.108,-.032,.056,.059),(.532,.114,-.024,.065,.072),
                          (.685,.106,-.013,.084,.092),(.773,.094,-.005,.087,.094),
                          (.85,.09,0,.078,.082)])
        armor(thigh,night,[(.558,.11,-.022,.071,.082),(.589,.11,-.022,.079,.087)])
        armor(thigh,gold,[(.579,.11,-.022,.08,.088),(.589,.11,-.022,.08,.088)])
        armor(thigh,navy,[(.437,.11,-.032,.062,.063),(.537,.11,-.026,.073,.079)])
        ball(shin,night,(.111*k,-.042,.458),(.078,.09,.092),n=10,rings=6)
        armor(shin,navy,[(.07,.124,.006,.049,.052),(.159,.127,.014,.054,.06),
                         (.327,.124,-.003,.072,.075),(.401,.116,-.02,.079,.078),
                         (.476,.108,-.033,.07,.066)])
        for d in (-1,1):
            trim(shin,gold,[(.125,-.058,.139),(.124+.038*d,-.054,.21),
                            (.12+.053*d,-.084,.369),(.11+.068*d,-.103,.438),
                            (.11+.056*d,-.106,.497),(.11,-.114,.532)],
                 [.004,.009,.007,.013,.01,.002])
        jewel(shin,k*.11,-.138,.452,.057,.067)
        trim(shin,brass,[(.126,-.063,.147),(.124,-.08,.288),(.115,-.108,.416)],.009)
        armor(shin,gold,[(.104,.124,0,.068,.065),(.141,.124,0,.072,.067)])
        plume(shin,(.16,-.051,.128),(.227,.008,.229),.028,tip,gold)

        # Three splayed segmented toes, curved dark claws and one rear spur.
        armor(foot,gold,[(.025,.124,-.026,.074,.104),(.077,.124,-.029,.086,.116),
                         (.129,.124,.001,.066,.076)],10)
        for d in [-1,0,1]:
            y=-.205+.024*abs(d)
            x=.124+.072*d
            trim(foot,brass,[(.124+.045*d,-.056,.077),(x,y+.048,.065),(x,y,.063)],
                 [.04,.036,.032],8)
            for u in (.45,.8):
                ball(foot,gold,(k*(.124+(.035+.037*u)*d),-.046+u*(y+.046),.066),
                     (.038,.043,.033),n=8,rings=5)
            trim(foot,night,[(x,y+.013,.064),(x+.006*d,y-.027,.056),(x+.012*d,y-.046,.004)],
                 [.031,.023,.001],8)
            trim(foot,lilac,[(x,y+.007,.095),(x+.006*d,y-.031,.077),(x+.012*d,y-.047,.019)],
                 [.001,.007,.001],4)
        trim(foot,brass,[(.124,.035,.092),(.124,.11,.072),(.124,.134,.026)],
             [.034,.026,.001])

    jewel(spine,0,-.119,1.292,.039,.059)
    jewel(spine,0,-.178,1.111,.037,.054)
    jewel(hips,0,-.142,.891,.043,.059)

neris_regalia()
