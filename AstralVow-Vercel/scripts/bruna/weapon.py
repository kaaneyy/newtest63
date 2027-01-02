"""The lighthouse mason's hammer, with a beveled basalt head and lava seams."""
def forge():
    dark, iron, slate = '#231b29','#433542','#68505a'
    brass, gold, light = '#9b5126','#ecab4d','#ffe398'
    fire, core = '#ff5016','#ffcf54'
    def p(x,y,z):
        return (x,-.295+y,.85+z)

    def wire(col,path,r,n=8):
        tube("Hammer",col,[p(*v) for v in path],r,n)

    wire(dark,[(-.635,0,0),(.56,0,0)],.034,12)
    for i in range(20):
        x=-.6+i*.055
        wire('#723726',[(x,0,0),(x+.012,0,0)],.036)
    for x in (-.62,-.52,-.22,.22,.444,.486):
        wire(gold,[(x-.014,0,0),(x,0,0),(x+.014,0,0)],[.04,.052,.04],10)
    wire(brass,[(-.693,0,0),(-.665,0,0),(-.626,0,0)],[.036,.076,.056],8)
    wire(light,[(-.683,0,0),(-.667,0,0)],.073)
    wire(fire,[(-.715,0,0),(-.685,0,0)],[.004,.04])

    # Octagonal courses expand toward both striking faces.
    cx = .697
    def course(z,r):
        a = r*.63
        return [p(cx+x,y,z) for x,y in [(-a,-r),(a,-r),(r,-a),(r,a),
                                          (a,r),(-a,r),(-r,a),(-r,-a)]]
    rows=[(-.314,.18,slate),(-.286,.224,iron),(-.25,.224,brass),
          (-.233,.233,gold),(-.215,.226,iron),(-.146,.204,dark),
          (-.076,.19,slate),(.076,.19,dark),(.146,.204,iron),
          (.215,.226,gold),(.233,.233,brass),(.25,.224,iron),
          (.286,.224,slate),(.314,.18,iron)]
    for j,(z,r,c) in enumerate(rows):
        ring=course(z,r)
        if j in (0,len(rows)-1):
            mesh("Hammer",dark,ring,[tuple(range(8)) if j else tuple(reversed(range(8)))],False)
        if j==len(rows)-1:
            continue
        top=course(*rows[j+1][:2])
        for i in range(8):
            k=(i+1)%8
            mesh("Hammer",c if i%2==0 else {iron:slate,gold:light,dark:iron}.get(c,c),
                 [ring[i],ring[k],top[k],top[i]],[(0,1,2,3)],False)

    for s in (-1,1):
        def inlay(color,points,depth):
            mesh("Hammer",color,[p(cx+x,s*depth,z) for x,z in points],[(0,1,2,3)],False)
        for color,r,d in [(brass,.178,.209),(light,.158,.213),(dark,.137,.216),
                          (gold,.096,.219),(fire,.073,.221),(core,.038,.224)]:
            inlay(color,[(-r,0),(0,-r),(r,0),(0,r)],d)
        for k in [-1,1]:
            wire(gold,[(cx+k*.101,s*.211,-.215),(cx+k*.078,s*.21,-.11),
                       (cx+k*.16,s*.18,0),(cx+k*.078,s*.21,.11),
                       (cx+k*.101,s*.211,.215)],.012,5)
            for v in [-1,1]:
                ball("Hammer",light,p(cx+k*.086,s*.224,v*.235),(.014,.014,.014),n=6,rings=4)
        for x,d in [(-.065,1),(.053,-1)]:
            path=[(cx+x,s*.189,0),(cx+x+.024,s*.207,d*.13),
                  (cx+x-.02,s*.225,d*.172),(cx+x+.012,s*.229,d*.21)]
            wire(fire,path,.013,5)
            wire(core,[(a,b+s*.01,z) for a,b,z in path],.005,4)
        # The crack continues across the hammer's outer cheek and striking face.
        seam=[(cx+.196,.025,0),(cx+.198,-.022,s*.09),(cx+.215,.04,s*.159),
              (cx+.232,.008,s*.216),(cx+.231,.06,s*.285),
              (cx+.177,.03,s*.317),(cx+.062,.08,s*.317),(cx-.057,-.021,s*.317)]
        wire(fire,seam,.016,6)
        wire(core,[(x+.011,y,z+s*.006) for x,y,z in seam],.006,5)
        wire(fire,[seam[2],(cx+.223,.113,s*.194),(cx+.178,.167,s*.187)],[.013,.009,.001],6)

forge()
