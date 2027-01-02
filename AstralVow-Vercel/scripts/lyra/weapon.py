def staff():
    gold, pale, ink = '#e49b49','#fff2ab','#33144b'
    def xyz(x,y,z):
        return (x-.32,y-.295,z)
    def line(color, pts, radius, n=7):
        tube('Staff',color,[xyz(*p) for p in pts], radius,n)
    def jewel(z,r,h,color):
        for k in range(6):
            a,b = k*pi/3,(k+1)*pi/3
            verts = [xyz(0,0,z-h),xyz(r*cos(a),r*sin(a),z),
                     xyz(r*cos(b),r*sin(b),z),xyz(0,0,z+h)]
            mesh('Staff',color[k%len(color)],verts,[(0,2,1),(3,1,2)],False)
    line(ink,[(0,0,.31),(0,0,.85),(0,0,1.39)],[.009,.014,.019],10)
    for z in [.36,.75,.94,1.21,1.25,1.36]:
        line(gold,[(0,0,z-.02),(0,0,z),(0,0,z+.02)],[.015,.024,.015])
    for k in [-1,1]:
        line(gold,[(k*.017*cos(i*.41),k*.017*sin(i*.41),.96+i*.009) for i in range(29)],.0035,5)
        line(gold,[(0,0,1.3),(k*.055,0,1.4),(k*.148,0,1.485),(k*.176,0,1.59),
                   (k*.138,0,1.683),(k*.091,0,1.719)], [.01,.025,.022,.017,.01,.0005])
    for i in range(8):
        a = i*pi/4
        r = .138 if i%2==0 else .094
        line(pale if i%2 else gold,[(0,0,1.557),(.054*cos(a),0,1.557+.054*sin(a)),
              (r*cos(a),0,1.557+r*sin(a))],[.017,.025,.0005],5)
    jewel(1.557,.067,.096,['#cd8aff','#7921e6','#ffe5ff'])
    jewel(.327,.023,.06,[gold,pale])
    jewel(1.747,.024,.054,['#dcabff','#9745f7'])

staff()
