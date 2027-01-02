"""Paired hooked daggers, with a ruby spine, moon-silver cutting edge and swept guards."""
def dagger(side, k):
    group = 'Blade' + side
    gold, brass, silver = '#ffcf72', '#b06436', '#ffedf9'
    ruby, wine, garnet = '#ff214e', '#5e072d', '#a60936'

    def at(u, v, z):
        return (.32*k + k*u, -.295 + v, .85 + z)

    def wire(color, path, radius):
        tube(group, color, [at(*p) for p in path], radius, 7)

    wire('#230f2b',[(0,0,-.14),(0,0,.107)],.016)
    for i in range(7):
        z = -.128+i*.032
        wire(brass,[(0,0,z),(0,0,z+.01)],.018)
    for z in (-.14,.09):
        ball(group,gold,at(0,0,z),(.036,.028,.029),n=8,rings=5)
    ball(group,ruby,at(0,0,-.165),(.018,.018,.034),n=8,rings=5)
    # Each cross section goes from the concave spine to a brighter outer edge.
    rows = [(.09,0,.03),(.14,.004,.062),(.225,.046,.078),
            (.325,.083,.064),(.401,.088,.047),(.492,.052,.024),(.55,.007,.001)]
    for face in (-1,1):
        for start,end,color in [(-1,-.8,brass),(-.8,-.5,wine),(-.5,-.24,garnet),
                                (-.24,-.10,ruby),(-.10,.66,'#471134'),(.66,1,silver)]:
            verts = [at(x+w*f,face*.32*w*(1-abs(f)),z) for z,x,w in rows for f in (start,end)]
            quads = [(i,i+1,i+3,i+2) for i in range(0,len(verts)-2,2)]
            mesh(group,color,verts,[q if face*k<0 else q[::-1] for q in quads],False)
        wire(gold,[(0,0,.094),(.063*face,0,.103),(.108*face,0,.138),
                   (.113*face,0,.195)],[.026,.016,.013,.0005])
        wire(brass,[(0,0,.1),(.058*face,0,.06),(.084*face,0,.003)],[.018,.014,.0005])
        ball(group,ruby,at(0,.023*face,.108),(.021,.014,.038),n=7,rings=4)

for side,k in [('R',-1),('L',1)]:
    dagger(side,k)
