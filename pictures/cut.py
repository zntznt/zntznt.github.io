# find who's in the picture: take away one, two or three ground colours from the edges in, don't leak through one-square gaps, drop loose bits
import itertools,collections,json
import map as M
near=[M.near(i) for i in range(1024)]
EDGE=[i for i in range(1024) if i<32 or i%32 in(0,31)]
def flood(ok,seed):
    s=set(); q=[i for i in seed if i in ok]
    while q:
        i=q.pop()
        if i in s: continue
        s.add(i); q+=[j for j in near[i] if j in ok and j not in s]
    return s
def bits(s):
    left=set(s); out=[]
    while left:
        b=flood(left,[next(iter(left))]); left-=b; out.append(b)
    return sorted(out,key=len,reverse=True)
def opened(ok):      # only where a 2x2 block fits, so it can't squeeze through a gap in the outline
    s=set()
    for i in ok:
        if i%32<31 and i<992 and i+1 in ok and i+32 in ok and i+33 in ok: s|={i,i+1,i+32,i+33}
    return s
def cand(t):
    d=t['d']; cnt=collections.Counter(d[i] for i in EDGE); out=[]; corner=collections.Counter(d[y*32+x] for y in range(3) for x in(0,1,2,29,30,31))
    for k in(1,2):
        for cs in itertools.combinations(sorted(cnt),k):
            if k==2 and min(cnt[c] for c in cs)<5: continue
            ok={i for i in range(1024) if d[i] in cs}
            for how in(0,1):
                g=flood(opened(ok) if how else ok,EDGE)
                raw=g
                if how: g|={j for i in g for j in near[i] if j in ok}
                fig=set(range(1024))-g
                if not fig: continue
                b=bits(fig); main=set().union(*[x for x in b if len(x)>=max(12,.10*len(b[0]))]); lost=len(fig)-len(main); g=set(range(1024))-main
                # fill anything that's now shut in
                a=len(main)
                if a<150: continue
                rim=sum(any(j in g for j in near[i]) for i in main); top=sum(i in main for i in range(32)); L=sum(i in main for i in range(0,1024,32)); R=sum(i in main for i in range(31,1024,32)); B=sum(i in main for i in range(992,1024)); parts=sum(len(x)>=max(12,.10*len(b[0])) for x in b)
                # rim against what a smooth shape that size would have
                rough=rim/(a**.5); bare=1-a/1024
                if not .05<bare<.85: continue
                # ground pixels should be mostly the flood, and the edge between them should have contrast
                mixed=1
                if k==2:
                    gg=[i for i in range(1024) if i in raw]; adj=sum(1 for i in gg for j in near[i] if j in raw and d[i]!=d[j])/max(1,4*min(sum(d[i]==c for i in gg) for c in cs)); band=min(max(sum(d[i]==c for i in e) for e in(range(0,32),range(0,1024,32),range(31,1024,32))) for c in cs)/32; tb=min(sum(d[i]==c for i in range(0,1024,32))/32+sum(d[i]==c for i in range(31,1024,32))/32 for c in cs); mixed=min(adj,1)*.6+(.35 if tb>.7 else 0)
                cols=len({d[i] for i in main}); 
                s=rough+.5*(parts-1)+top/32*1+max(0,L-10)/32*2+max(0,R-10)/32*2+lost/1024*7+(k-1)*(.6+3.5*(1-min(1,mixed/.35)))+how*.15+(0 if cols>1 else 1.5)+1.6*sum(1-min(1,corner[c]/4) for c in cs)+max(0,.15-bare)*6
                out.append((s,cs,how,frozenset(main),dict(bare=round(bare,2),rough=round(rough,2),top=top,L=L,R=R,B=B,parts=parts,lost=lost,k=k,how=how)))
    return sorted(out,key=lambda x:x[0])
# looked at every one next to the original. these lost some hair or a hat, or they're framed, or they're a place and not a who
NO=set(map(int,'''39 54 57 173 204 518 529 797 917 1029 1078 1121 1398 1444 1709 1720 1737 1891 1989 2050
1783 776 566 996 2153 1350 361 1468 1748 924 1264 1944 2001 1836 1835 1255 2056 374 1391 2280 1569 1963 1496 1209 2093 1739 277 330 135 140 1440 1042 938 953 1995 1799 653 157 1279 628 339
298 1652 793 1562 1336 1557 2136 1942 2134 1135 104 1970 1159 354 501 1148 1190 244 658 1839 2040 530 1732 1344 1181 1877 1269 250 1180 1554 1950 1856 861 1708 590 966 197 1082
230 314 1003 2027 936 1154 332 2197 1769 409 906 2303 1742 178 1141 62 1613 1587 23 45 1912 585 885 1481 335 1534 19 2079 1681 431 2025 875 2142 1330 1650 1274 286 681 851 610 315 1503 2183 400 1935 2046 1754 1052 460 1201 649 1244 1899
1397 109 1360 495 187 313 1828 755 1423 345 672 1368 1625 463 118 2064 141 1894 515 1214 1596 1920 1962 360 2229 346 429 1978 1296 138 2018 413 415 453 2076 1332 1381 765 1865 163 54 949 1046 547 619 1682 1001 1307 531 246 381 589 1283 1484 1460 791 1095 2129 2008 1186 20 818 362 1955 768 858 1444 511 1827 1492 445
1023 1973 1747 736 857 1189 2182 2092 488 399 1471 2265 1377 1009 707 1634 2242 2143 1517 407 1502 136 1063 972 125 1285 88 1022 1750 1121 846 71 1924 1586 1364 887 2104
19 100 154 160 180 182 326 346 433 451 470 471 478 499 541 582 671 681 704 731 790 810 828 945 950 1015 1025 1042 1047 1109 1113 1116 1157 1172 1174 1214 1245 1251 1264 1310 1374 1394 1442 1455 1463 1465 1513 1529 1544 1573 1578 1598 1661 1662 1673 1677 1688 1697 1704 1711 1724 1725 1736 1750 1788 1801 1813 1827 1857 1901 1902 1918 1922 1937 1938 1952 1971 2015 2020 2064 2077 2100 2102 2112 2117 2125 2154 2190 2229'''.split()))
WORDS={1427,34,1850,760,2167,1672,1919,1943,1358,1904,29,1865,1890,1949,1799,455,471,1859,793,2235,505,1977,1929}      # writing on them, so they can't be turned round
def everyone():
    out={}; hand={int(n):{i for i in range(1024) if int(h,16)>>i&1} for n,h in json.load(open(M.HERE+'byhand.json')).items()}      # it got these wrong, so the cut was picked by eye out of a few
    for n in range(1,2305):
        if n in M.OUT or n in M.LOGO or(n in NO and n not in hand): continue
        t=M.look(n)
        if not 2<=t['colours']<=4: continue
        d=t['d']
        if n in hand: who=hand[n]; cs=(); i=dict(top=sum(j<32 for j in who),L=sum(j%32==0 for j in who),R=sum(j%32==31 for j in who),k=0)
        else:
            c=cand(t)
            if not c or c[0][0]>=8: continue
            _,cs,_,who,i=c[0]; who=set(who)
        for b in bits({j for j in who if d[j] in cs}):      # slivers of the ground, shut in against the edge
            if len(b)<=12 and any(j<32 or j%32 in(0,31) for j in b): who-=b
        if n not in hand: who=set().union(*[b for b in bits(who) if len(b)>=12])
        turned=i['L']>12 and i['R']<i['L']-6 and n not in WORDS and str(n) not in M.OLD
        if turned: d=[d[j//32*32+31-j%32] for j in range(1024)]; who={j//32*32+31-j%32 for j in who}
        out[n]=dict(c=t['c'],d=d,who=sorted(who),left=i['R'] if turned else i['L'],top=i['top'],clear=not any(j%32<9 and j//32<9 for j in who) and len(bits(who))==1,right=i['L'] if turned else i['R'],specks=sum(1 for s in M.patches(d,who) if s<=2),turned=turned,plain=i['k']==1)
    return out
