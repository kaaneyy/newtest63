"""Stormseeker's paired recurve limbs and an animated nocking point."""
load('wings')


def stormbow():
    navy,azure,cyan = '#121c57','#127de3','#73faff'
    gold,brass,white = '#ffca58','#a7622b','#faffff'

    def p(x,y,z):
        return (.32+x,-.295+y,.85+z)

    def wire(tint,path,r,n=7,group='Bow'):
        tube(group,tint,[p(*pt) for pt in path],r,n)

    wire(navy,[(0,0,-.17),(0,0,.17)],.023)
    for i in range(-3,4):
        wire(gold,[(0,0,i*.036),(0,0,i*.036+.012)],.026)
    for s in [-1,1]:
        # Broad gold bevels around a lacquered blue core.
        rows = [(.1,.0,.024),(.18,-.058,.061),(.23,-.044,.045),
                (.34,-.013,.035),(.475,.095,.047),(.54,.144,.022),(.63,.126,.001)]
        for k in [-1,1]:
            for u,v,tone in [(-1,-.65,gold),(-.65,-.29,navy),(-.29,-.14,cyan),
                             (-.14,.45,azure),(.45,.65,navy),(.65,1,gold)]:
                verts = [p(k*(1-abs(a)*.71)*r,y+a*r,z*s) for z,y,r in rows for a in [u,v]]
                mesh('Bow',tone,verts,[(i,i+1,i+3,i+2) for i in range(0,len(verts)-2,2)],False)
            for z,y,r in [(.18,-.06,.054),(.477,.093,.038)]:
                ball('Bow',brass,p(k*r,y,s*z),(.019,r*.86,r*1.15),n=6,rings=4)
                ball('Bow',cyan,p(k*(r+.01),y,s*z),(.018,r*.55,r*.84),n=5,rings=4)
        for z,y in [(.18,-.082),(.47,.075)]:
            wire(gold,[(0,y,s*z),(0,y-.065,s*(z+.018)),(0,y-.137,s*(z-.027))],
                 [.042,.019,.001],6)
        wire(cyan,[(0,0,s*.117),(0,-.096,s*.24),(0,-.065,s*.279),
                   (0,-.11,s*.355),(0,.046,s*.422),(0,.075,s*.48)],.009,5)
        # The tip ring stays attached to Bow, while the center follows Nock.
        wire(white,[(0,.14,s*.548),(0,.14,.06)],.004,6)
        weights['Nock'].extend(weights['Bow'][-6:])
        del weights['Bow'][-6:]
    wire(cyan,[(0,.14,.06),(0,-.59,.06)],.012,6,'Arrow')
    wire(white,[(0,-.53,.06),(0,-.58,.06),(0,-.717,.06)],[.02,.04,.001],6,'Arrow')
    for s in [-1,1]:
        wire(azure,[(0,-.47,.06+s*.092),(0,-.565,.06+s*.055),(0,-.67,.06)],
             [.003,.025,.01],6,'Arrow')
        wire(gold,[(0,.118,.06),(0,.04,.06+s*.038),(0,-.036,.06)],
             [.007,.018,.005],5,'Arrow')

stormbow()
