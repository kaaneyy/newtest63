"""Gold sun dial, jewelled polearm and expandable solar corona."""
def regalia():
    gold,shadow,edge = '#f7ae34','#985021','#ffe491'
    white,flame,blue = '#fffbd3','#ff8016','#123689'

    def dial(x,y,z,r,a):
        return (x+r*sin(a), y, z+r*cos(a))

    def wheel(bone,x,y,z,r,thickness,color,n):
        tube(bone,color,[dial(x,y,z,r,2*pi*i/n) for i in range(n+1)],thickness,6)

    def point(bone,x,y,z,a,base,width,length,c1,c2):
        axis = Vector((sin(a),0,cos(a)))
        cross = Vector((cos(a),0,-sin(a)))
        root = Vector((x,y,z))+axis*base
        center = root+axis*length*.24
        pts = [root,center+cross*width,root+axis*length,center-cross*width,
               center+Vector((0,-width*.77,0)),center+Vector((0,width*.77,0))]
        for j,c in enumerate([c1,c2,c1,c2]):
            k = (j+1)%4
            mesh(bone,c,pts,[(4,j,k),(5,k,j)],False)

    for depth,r,w,tone in [(.145,.324,.025,shadow),(.128,.324,.019,gold),
                           (.12,.314,.006,edge),(.139,.275,.009,gold)]:
        wheel('Halo',0,depth,1.645,r,w,tone,48)
    for i in range(24):
        a = i*pi/12
        point('Halo',0,.148,1.645,a,.318,.039 if i%2==0 else .024,
              .163 if i%2==0 else .104,edge,gold)
        if not i%3:
            point('Halo',0,.104,1.645,a,.265,.024,.112,gold,shadow)
            ball('Halo',blue,dial(0,.083,1.645,.313,a),(.013,.012,.016),n=6,rings=4)

    def shaft(color,sections):
        tube('Spear',color,[(x,-.295,.85) for x,_ in sections],[w for _,w in sections],10)

    shaft(shadow,[(-.78,.013),(.68,.018)])
    shaft(gold,[(-.72,.017),(.67,.019)])
    for x in [-.32,.32]:
        shaft(blue,[(x-.10,.021),(x+.10,.021)])
        for j in range(-3,4):
            shaft(edge,[(x+j*.03-.004,.022),(x+j*.03+.004,.022)])
    for x in [-.71,-.46,-.18,.18,.46,.59]:
        shaft(shadow,[(x-.028,.019),(x,.034),(x+.028,.019)])
        shaft(edge,[(x-.012,.031),(x+.006,.036)])
    point('Spear',0,-.295,.85,-pi/2,.661,.057,.245,gold,edge)
    point('Spear',0,-.295,.85,pi/2,.553,.064,.642,edge,gold)
    point('Spear',0,-.323,.85,pi/2,.75,.036,.406,white,shadow)
    for k in [-1,1]:
        pts = [(x,-.295,.85+k*z) for x,z in
               [(.469,.002),(.62,.046),(.757,.126),(.88,.148),(1.02,.112)]]
        tube('Spear',gold,pts,[.002,.024,.021,.017,.001],7)
        tube('Spear',edge,[(x,y-.015,z) for x,y,z in pts],[.001,.007,.007,.004,.001],5)
    for i in range(8):
        a = i*pi/4
        point('Spear',.827,-.295,.85,a,.038,.043,.145 if i%2 else .177,shadow,edge)
    wheel('Spear',.827,-.295,.85,.093,.018,gold,20)
    for side in (-1,1):
        ball('Spear',flame,(.827,-.295+side*.028,.85),(.091,.051,.091))
        ball('Spear',white,(.827,-.295+side*.055,.85),(.065,.04,.065))
    # Inactive rays nest inside the spear's gold bezel.
    for i in range(12):
        point('Corona',.827,-.295,.85,i*pi/6,.085,.018,.18 if i%2 else .27,white,flame)
    wheel('Corona',.827,-.295,.85,.18,.004,white,28)

regalia()
