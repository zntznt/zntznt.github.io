# how each one would come out as a real sticker: a border round it, one outline, no holes, no corner tighter than the knife can turn.
# taken as 25 mm across, so a square's .8 mm. the border's 2 squares: sticker mule won't go under 1.59 mm, moo puts 2. corners: stickergiant won't go under about 1 mm
W=44; O=6; ALL={(x,y) for x in range(W) for y in range(W)}
disc=lambda r:[(x,y) for x in range(-int(r),int(r)+1) for y in range(-int(r),int(r)+1) if x*x+y*y<=r*r]
grow=lambda s,r:{(x+a,y+b) for x,y in s for a,b in disc(r)}&ALL
shrink=lambda s,r:{p for p in s if all((p[0]+a,p[1]+b) in s for a,b in disc(r))}
def sea(s,at):      # everything you can get to from there without crossing s
    seen=set(); q=[at]
    while q:
        p=q.pop()
        if p in seen or p in s or p not in ALL: continue
        seen.add(p); x,y=p; q+=[(x+1,y),(x-1,y),(x,y+1),(x,y-1)]
    return seen
def line(w):        # where the knife goes
    b=ALL-sea(grow({(i%32+O,i//32+O) for i in w},2),(0,0)); return shrink(grow(b,2.3),2.3)|b
def shape(w,square=False):      # is it all there, and if not, where's it sliced off. square: it really is that shape, nobody cropped it
    X=[i%32 for i in w]; Y=[i//32 for i in w]; a,b,c,e=min(X),max(X),min(Y),max(Y)
    def cut(n,edge,long): return n if edge or not square and n>.45*long else 0      # a straight side counts even if it stops short of the edge: there's a border drawn round it
    l,r,t=cut(X.count(a),a==0,e-c+1),cut(X.count(b),b==31,e-c+1),cut(Y.count(c),c==0,b-a+1); f=Y.count(e) if e==31 else 0
    if max(l,r,t,f)<=3: return 'clean'
    if t>14 or min(l,r)>6: return 'frame'
    return 'bottom' if max(l,r)<=6 else 'side'
if __name__=='__main__':
    box=lambda x0,y0,x1,y1:{y*32+x for y in range(y0,y1) for x in range(x0,x1)}; dot=lambda r:{i for i in range(1024) if (i%32-15.5)**2+(i//32-15.5)**2<r*r}
    assert shape(dot(12))=='clean' and shape(dot(12)|box(8,20,24,32))=='bottom' and shape(box(0,0,32,32))=='frame' and shape(box(4,4,28,28))=='frame' and shape(box(4,4,28,28),True)=='clean' and shape(dot(12)|box(16,10,32,30))=='side'
    k=line(dot(12)); assert len(ALL-k-sea(k,(0,0)))==0 and len(k)>3.14*13.5**2; print('ok')
