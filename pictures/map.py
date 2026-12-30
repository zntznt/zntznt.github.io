# every picture in images/bg: what it's of, how it's built, and which DUALITY sticker it'd suit -> index.html, all.png, cut.png, and what DUALITY.html loads: files/pictures.js, files/pictures/
# what they're of was tagged by eye off thumbnails. if one's wrong, fix the lists and run this again. needs Pillow
import os,json,collections,base64,colorsys
from PIL import Image
import shape
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; R=HERE+'../images/bg/'
# --- by eye ---
OUT=set(map(int,'''8 96 115 139 151 164 170 217 301 401 412 662 660 685 688 695 708 773 792 796 823 824 830 841 881 893 934 978 991 992 1087 1126 1187 1188 1213 1219 1223 1229 1238 1243 1248 1268 1272 1342 1404 1445 1447 1470 1497 1538 1568 1593 1601 1670 1680 1683 1698 1753 1767 1794 1831 1847 1873 1875 1889 2021 2037 2047 2049 2069 2087 2111 2209 2239 2258 2273 2282 2289'''.split()))      # looks like somebody real, or it's not for a sticker
LOGO=set(map(int,'69 117 207 235 265 281 282 284 297 551 630 803 819 832 883 884 1153 1204 1254 1309 1328 1464 1489 1640 1656 1672 2213 2225'.split()))
ANIMAL=set(map(int,'''28 70 94 108 118 120 124 128 137 153 167 181 188 200 202 214 229 237 250 256 258 261 268 334 352 377 378 380 407 431 439 442 476 478 492 493 501 505 516 535 546 549 560 561 568 609 615 625 626 658 664 680 686 694 707 710 726 727 742 757 766 815 850 852 860 908 916 924 948 949 951 954 1000 1009 1026 1027 1028 1044 1050 1069 1071 1072 1073 1085 1086 1089 1096 1105 1152 1160 1161 1164 1185 1199 1205 1207 1209 1217 1250 1258 1265 1273 1312 1353 1443 1452 1469 1473 1482 1487 1503 1521 1570 1577 1588 1594 1597 1606 1615 1619 1620 1629 1632 1660 1695 1703 1708 1752 1757 1789 1793 1796 1799 1803 1806 1811 1845 1851 1872 1874 1880 1884 1896 1916 1921 1928 1940 1944 1957 1979 1993 2013 2026 2027 2043 2060 2099 2116 2128 2160 2170 2178 2195 2211 2214 2221 2228 2250 2296 2297'''.split()))
THING=set(map(int,'''78 85 109 112 119 141 186 198 201 208 234 245 248 298 313 314 329 331 333 362 381 397 399 400 413 443 460 471 477 480 490 495 507 533 547 566 567 579 610 613 641 642 650 770 775 776 793 795 799 804 818 826 846 871 880 885 888 912 915 936 946 966 976 1012 1019 1048 1052 1094 1119 1129 1154 1159 1167 1210 1224 1263 1283 1284 1289 1303 1341 1348 1349 1351 1358 1379 1380 1397 1398 1427 1428 1459 1460 1461 1493 1494 1505 1508 1515 1558 1563 1565 1567 1574 1590 1599 1602 1603 1614 1616 1625 1650 1719 1727 1800 1819 1821 1832 1839 1861 1864 1866 1869 1870 1871 1877 1904 1905 1946 1959 1973 1974 1994 2008 2023 2029 2033 2074 2085 2166 2182 2216 2240 2242 2257'''.split()))
OUT-={139,1268,2282}; LOGO-={1672}; THING|={1672}; ANIMAL-={120,908,951,954,1258,1273,1312,1353,1577,1789}; THING-={507,799,826,912,915,1048,1129,1289,1303,1341,1574,2216}      # second look
OF={'CATS':[493,516,1050,1469,1793,727,766,1026,1071,1152,1594,1708,1752,1872,1957],'THE KIT-CAT CLOCK':[1152,766],'MECHANICAL KEYBOARDS':[547],'COMPUTERS':[314,793,1614,547,1870],'THE EARLY DAYS OF THE INTERNET':[793,314],'VIDEOGAME SOUNDTRACKS':[1672,400],'PIXEL ART':[775,1861],'TONKOTSU RAMEN':[946],'TRAINS':[1567],'JAPANESE TRAIN STATIONS':[1567],'THE YAMANOTE LINE':[1567],'SOFUBI':[1086,1161,1021],'RETRO GAMING':[1094,1832,775],'HANDHELD GAME CONSOLES':[1832],'OLD GADGETS':[1832,2240,1672],'CHIPTUNES':[1832,1094,400],'SENTO/ONSEN':[1974],'FRIED CHICKEN':[268,615],'KFC':[268,615],'SCIENCE FICTION':[873,1012,85],'FANTASY':[707,1570,229,1505],'ROLE-PLAYING GAMES':[1505,1167],'TABLETOP ROLE-PLAYING GAMES':[1505,1167],'SUPERNATURAL HORROR':[1119,1009,1096,791],'DEATH METAL':[1119,1606,871,936,1590],'POSITIVE NIHILISM':[1616],'A PEACEFUL LIFE':[1660,710,2195,694],'KUSHIKATSU':[245],'COMPARATIVE THEOLOGY':[533],'OVERCAST DAYS':[1460,1625],'AIRPLANES':[1460,1625],'TRAVELING':[1460,1567],'CAMPING':[1351],'THE COUNTRYSIDE':[976,1620,2099,642],'DIGITAL AUDIO EQUIPMENT':[477,2240],'FIELD RECORDINGS':[477,2240],'THE DOUJIN SCENE':[365,44,288],'DRESSING IN BLACK':[1804,2131],'THE MAKER MOVEMENT':[1461,1614,1380],'WARHAMMER 40K LORE':[1012,53],'STEAM':[1974],'MASKS':[186,1379,1615],'MODULARITY':[2074],'PLASTIC MODEL KITS':[613,1349,1602,1871],'INTRICATE URBAN ENVIRONMENTS':[610],'THE KOWLOON WALLED CITY':[610],'GASHAPON':[1019,888],'CULTURED AND FERMENTED BEVERAGES':[208],'MY WIFE':[493,694,976]}
RAGGED={127,181,188,191,314,343,357,375,380,448,461,503,538,591,650,827,838,843,868,917,953,1003,1096,1110,1209,1343,1360,1364,1392,1401,1443,1494,1541,1555,1854,1894,1915,1929,1970,1975,1991,2036,2128,2179,2183,2255}      # looked at: these don't come off their ground cleanly
NONSENSE=set(map(int,'23 63 77 94 109 118 135 173 222 224 230 231 238 345 380 404 413 468 495 531 563 566 646 671 693 757 783 828 851 885 939 972 981 1004 1046 1047 1062 1063 1095 1105 1111 1241 1283 1295 1308 1323 1349 1355 1391 1397 1402 1425 1439 1441 1492 1494 1496 1500 1541 1562 1581 1583 1630 1636 1642 1650 1652 1676 1681 1750 1828 1879 1891 1918 1955 1962 1973 2023 2028 2035 2056 2117 2119 2151 2166 2168 2182 2212 2229 2230 2243 2247'.split()))      # can't tell what it is
READS=set(map(int,'404 563 566 693 757 1004 1046 1047 1095 1349 1439 1650 1750 1828 2119 2243'.split())); LARGE=set(map(int,'94 222 224 230 345 413 495 646 671 783 828 1295 1308 1323 1402 1492 1500 1583 1642 1681 1918 2028 2056 2117 2229 2230 2247'.split())); NONSENSE-=READS|LARGE      # third look, at 7x and softened: two of us, blind, said the same thing. the second lot only when they're big
ANIMAL|={94,783,2056}; THING|={413,495,566,1046}
BIG=set(map(int,'111 206 315 320 322 333 334 346 362 364 398 426 429 469 471 504 505 511 512 610 628 639 663 668 672 706 716 759 787 791 797 811 818 821 822 827 872 877 892 926 979 1010 1036 1082 1121 1137 1159 1170 1175 1198 1201 1215 1232 1236 1244 1263 1269 1279 1286 1296 1305 1310 1313 1334 1352 1357 1358 1360 1364 1365 1370 1374 1377 1378 1386 1395 1396 1398 1409 1410 1427 1446 1471 1508 1521 1531 1546 1555 1564 1595 1600 1602 1603 1608 1634 1694 1713 1714 1719 1725 1734 1751 1764 1771 1776 1795 1799 1800 1813 1815 1817 1854 1856 1862 1865 1905 1907 1908 1913 1920 1941 1958 1978 1989 1994 1995 1998 2003 2008 2036 2040 2085 2098 2135 2136 2160 2164 2167 2186 2206 2216 2228 2248 2280'.split()))      # you can, but only when it's printed big. small it's a muddle
BIG|=LARGE
SQUARE=set(map(int,'72 137 314 331 397 477 579 1080 1209 1210 1351 1452 1469 1567 1675 1727 1816 1851 1864 1869 1870 1884 1974 1976 1979 2116 2160 2221 2240'.split()))      # it's got a flat side because that's its shape
OWN=set(map(int,'31 37 65 104 163 191 250 256 283 407 507 631 653 667 716 889 924 928 938 953 1003 1007 1010 1025 1042 1044 1158 1180 1274 1289 1508 1554 1569 1584 1586 1587 1596 1613 1625 1645 1662 1675 1789 1856 1920 1944 1950 1970 1979 2025 2040 2054 2133'.split()))      # there's already a border drawn round it
# --- by measuring ---
near=lambda i:[j for j,ok in ((i-1,i%32),(i+1,i%32<31),(i-32,i>31),(i+32,i<992)) if ok]
def patches(d,inside):
    left=set(inside); out=[]
    while left:
        q=[left.pop()]; n=1; k=d[q[0]] if d else 0
        while q:
            for j in near(q.pop()):
                if j in left and (not d or d[j]==k): left.discard(j); q.append(j); n+=1
        out.append(n)
    return out
def ground(t):      # round the outside, up to the first thing that isn't it. what DUALITY.html does with the old ones
    d=t['d']; g=collections.Counter(d[0::32]).most_common(1)[0][0]; s=set(); q=[i for i in range(1024) if (i<32 or i%32 in(0,31)) and d[i]==g]
    while q:
        k=q.pop()
        if k not in s: s.add(k); q+=[j for j in near(k) if d[j]==g and j not in s]
    return s
def look(n):
    i=Image.open(R+'%d.png'%n).convert('RGB'); p=[i.getpixel(((2*x+1)*315//64,(2*y+1)*315//64)) for y in range(32) for x in range(32)]; c=sorted(set(p)); d=[c.index(q) for q in p]
    lum=lambda k:(c[k][0]*.3+c[k][1]*.59+c[k][2]*.11); most=lambda e:collections.Counter(e).most_common(1)[0]
    side={'left':d[0::32],'top':d[:32],'right':d[31::32],'bottom':d[992:]}; plain=[s for s,e in side.items() if most(e)[1]>=31]
    g=most(side['left']+side['top']+side['right'])[0]; edge=[i for s in ('left','top','right') for i,_ in enumerate(d) if d[i]==g and (s=='left' and i%32==0 or s=='top' and i<32 or s=='right' and i%32==31)]
    bare=set(); q=edge[:]
    while q:
        k=q.pop()
        if k in bare: continue
        bare.add(k); q+=[j for j in near(k) if d[j]==g and j not in bare]
    fig=set(range(1024))-bare; bits=sorted(patches(None,fig),reverse=True) or [0]; rim=sum(any(j in bare for j in near(i)) for i in fig)
    specks=sum(1 for s in patches(d,range(1024)) if s<=2); cnt=collections.Counter(d)
    return dict(n=n,colours=len(c),plain=plain,ground='#%02x%02x%02x'%c[g],dark=max(c[g])<40,pale=min(c[g])>225,bare=round(len(bare)/1024,2),whole=round(bits[0]/max(1,len(fig)),2),ragged=round(rim/max(1,len(fig)),2),specks=specks,contrast=round(max(map(lum,range(len(c))))-min(map(lum,range(len(c))))),d=d,c=c)
OLD=json.load(open(HERE+'first.json'))      # the ones that were on the stickers before there was a cutter. they stay how they were
for n in json.load(open(HERE+'byhand.json')):
    if OLD.get(n): OLD[n]=2      # but a cut picked by hand beats the old one
SCENE=set(map(int,'413 566 1095 1650 23 141 313 362 381 399 400 445 460 610 672 775 776 793 818 851 887 924 1046 1052 1135 1154 1159 1397 1460 1471 1616 1625 1720 1783 1839 1865 1877 1973 2001 2008 2135 2143 2182 2280'.split()))      # a place, or a whole view. these go in square, everything else has to come off its ground
WRITING=set(map(int,'495 1046 128 185 201 202 252 298 302 362 381 400 505 580 817 846 1114 1121 1143 1207 1236 1279 1392 1396 1446 1471 1496 1587 1616 1623 1783 1851 1856 1861 1891 1916 1947 1974 1992 2043 2160 2165 2195 2240 2255'.split()))      # and these. no use on a stamp
def one_ink(t):      # greys, or every colour the same hue. a single ink prints it, light and dark
    h=[colorsys.rgb_to_hsv(*[x/255 for x in c]) for c in t['c']]; h=[a for a,s,v in h if s>.12 and v>.12]; return all(min(abs(a-b),1-abs(a-b))<.06 for a in h for b in h)
def round_(t):       # nothing in the corners, so it goes in a circle
    d=[t['d'][i] for i in range(1024) if (i%32-15.5)**2+(i//32-15.5)**2>15.5**2]; return collections.Counter(d).most_common(1)[0][1]>.85*len(d)
def cut_words():
    import cut; return cut.WORDS|WRITING
def cards(t):
    if t['kind'] in('out','logo','nonsense') or not 2<=t['colours']<=4: return []
    n=str(t['n']); p=t.get('cut'); clean=n in OLD and OLD[n]; cut=bool(p or clean); s=p['specks'] if p else t['specks']; calm=s<=26; bold=s<=12; r=[]
    alone=clean or p and p['left']<=12 and p['clear']       # one of them, not sliced down the side, and out of the way of I LIKE
    reads=t['n'] not in BIG; words=t['n'] in cut_words(); die=t['shape'] in('clean','bottom')
    if n in OLD or alone and reads: r.append('SILVER CLOTH')
    if alone and(reads or n in OLD): r+=['GRAINED FOIL','ANY FOIL']                 # it has to stand there with nothing round it, and the foil's what's round it
    if(reads or n in OLD) and (clean or p and p['left']<=12): r.append('DECODER')   # does it over in one blue, so the colours don't matter
    if cut and t['n']!=1835 or t['n'] in SCENE: r.append('SCRATCH')    # (1835's there twice)
    if t['contrast']>150: r.append('PIXEL')                            # every square's its own bit of foil, so anything goes
    if reads and t['contrast']>110:
        if die: r.append('SMALL STICKER')                              # all there, or flat at the bottom like they often are
        if t['shape']=='clean' and s<=30: r.append('SHAKER')           # the bits loose inside are little cut-outs, and nobody'd slice one
        if die: r.append('CLEAR')                                      # white ink behind it and nothing round it
        if not words:                                                  # a stamp's got its own words
            if t['kind'] in('animal','thing') or t['shape']=='frame' and s<=45: r.append('STAMP')
            if round_(t): r.append('ROUND STAMP')
    if reads and t['ink'] and t['contrast']>110: r.append('ONE INK')   # shifting ink, a line engraving, foil letters: they only get the one
    if cut and reads and calm: r.append('EMBROIDERED')                 # thread can't do single dots
    if reads and 3<=t['colours'] and t['specks']<=12: r.append('CLOISONNÉ')      # every colour needs a wall round it
    if cut and reads and bold and t['n'] not in(331,549,1162,1864,2043): r+=['PRESSED']      # it's all relief: cast metal, blind embossed. (two eggs with nothing on them, and three that fall to bits)
    if reads and t['contrast']>150 and t['colours']<=3 and t['specks']<=20: r.append('SEQUINS')      # two or three flat colours
    if cut and alone and reads and calm and t['contrast']>150: r.append('ROAD SIGN')      # you'd have to know it across the road, in the dark. the inks come in every colour
    if reads and t['dark'] and t['bare']>.2: r.append('GLOW')          # light on black
    if t.get('twin') and reads: r.append('LENTICULAR')                 # there's another one nearly the same, to flip to
    return r
# --- what DUALITY.html gets: the colours, the squares, does the top run out plain, is it nobody, where to cut, which stickers ---
ON={'SILVER CLOTH':1,'GRAINED FOIL':2,'DECODER':4,'SCRATCH':8}      # 16: on the cloth, but only who's in it
MORE={'PIXEL':256,'ONE INK':512,'ANY FOIL':1024,'GLOW':2048,'EMBROIDERED':4096,'SHAKER':8192,'SEQUINS':16384,'PRESSED':32768,'ROAD SIGN':65536}
def pack(T):
    import random
    b64=lambda b:base64.b64encode(bytes(b)).decode(); first={}; rest={}; own={n for v in OF.values() for n in v}
    for t in T:
        on=sum(b for c,b in ON.items() if c in t['cards']); n=t['n']; o=OLD.get(str(n)); p=t.get('cut')
        more=(32 if 'SMALL STICKER' in t['cards'] and (o==1 or p) else 0)+(64 if 'STAMP' in t['cards'] else 0)+(128 if 'ROUND STAMP' in t['cards'] else 0)+sum(b for c,b in MORE.items() if c in t['cards'])      # and the little things that go on top
        if not on|more: continue
        if o==1: p=None; how=1                              # already came out clean
        elif p: w=set(p['who']); how=b64(sum((k+j in w)<<j for j in range(8)) for k in range(0,1024,8))
        else: how=0                                         # whoever it is won't come off, so everything behind them comes too
        if on&1 and o is None: on+=15
        on+=more
        d=p['d'] if p else t['d']; v=[''.join('%02x%02x%02x'%k for k in t['c']),b64(sum(d[k+j]<<(j*2) for j in range(4)) for k in range(0,1024,4)),int(p['top']<=6 if p and o is None else 'top' in t['plain']),int(t['kind'] in('animal','thing')),how,on]
        (first if o is not None or n in own or not how else rest)[n]=v
    line=lambda P:',\n'.join('"%d":%s'%(n,json.dumps(v,separators=(',',':'))) for n,v in P.items()); names=sorted(rest); random.Random(7).shuffle(names); N=-(-len(names)//100); F=os.path.dirname(OUTFILE)+'/'; os.makedirs(F+'pictures',exist_ok=True)
    for i in range(N): open(F+'pictures/%d.js'%i,'w').write('/* more of files/pictures.js. DUALITY.html gets one of these at a time */\nObject.assign(pictures, {'+line({n:rest[n] for n in names[i::N]})+'});\n')
    known={w:[n for n in v if n in first] for w,v in OF.items()}; J=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
    open(OUTFILE,'w').write('/* exported pictures, packs, pictured, faceless */  /* consumed by DUALITY.html. pictures/map.py makes this, change it there. for each one: the colours, the squares, does the top run out plain, is it nobody, where to cut (1: round the outside), and which stickers: 1 cloth 2 grained foil 4 decoder 8 scratch-off 16 cloth, cut out 32 a little one 64 a stamp 128 a round stamp 256 pixel 512 shifting ink 1024 in front of a foil 2048 glow 4096 embroidered 8192 shaker 16384 sequins 32768 pressed: embossed paper, cast metal, seal. the little ones go on clear film too, the foil ones on metal and puffy, the embroidered ones on fuzzy */\nvar pictures = {'+line(first)+'};\nvar packs = %d;\nvar pictured = '%N+J({w:v for w,v in known.items() if v})+';\nvar faceless = '+J(NAMES)+';\n')
    print(len(first),'to start with,',len(rest),'more in',N,'packs')
NAMES=['AIDA MAKOTO','ZDZISLAW BEKSINSKI','FRANK ZAPPA','DAVE CHAPPELLE','OSAMU DAZAI','INGMAR BERGMAN','MY WIFE','PEOPLE AND THEIR STORIES','THE KIT-CAT CLOCK']      # these don't get somebody else's face
OUTFILE=os.environ.get('OUTFILE',HERE+'../files/pictures.js')
if __name__=='__main__':
    import cut; C=cut.everyone(); T=[]
    for n in range(1,2305):
        t=look(n); t['kind']='out' if n in OUT else 'logo' if n in LOGO else 'nonsense' if n in NONSENSE else 'animal' if n in ANIMAL else 'thing' if n in THING else 'character'; t['words']=[w for w,v in OF.items() if n in v]; t['cut']=C.get(n); T.append(t)
    # twins: the lines land in the same places
    L=[(t,sum(1<<i for i,k in enumerate(t['d']) if sum(t['c'][k])<200)) for t in T if t['kind'] not in('out','logo','nonsense') and 3<=t['colours']<=4 and t['contrast']>150 and not t['dark']]; L=[(t,m,m.bit_count()) for t,m in L if 90<m.bit_count()<420]
    for t,m,k in L:
        best=max(((m&o).bit_count()/(m|o).bit_count(),u['n']) for u,o,j in L if u is not t and .6<k/j<1.7)
        if best[0]>.56: t['twin']=best[1]
    for t in T:
        p=t['cut']; n=str(t['n']); w=set(p['who']) if p else set(range(1024))-ground(t) if OLD.get(n) else None
        if p and p['turned']: w={j//32*32+31-j%32 for j in w}
        t['who']=w; t['shape']=shape.shape(w,t['n'] in SQUARE) if w else 'frame'; t['ink']=one_ink(t); t['cards']=cards(t)
    print(collections.Counter(t['kind'] for t in T)); C=collections.Counter(c for t in T for c in t['cards']); print(C); print('usable somewhere',sum(bool(t['cards']) for t in T)); print('words',len(OF)); assert not (ANIMAL|THING)&(OUT|LOGO),(ANIMAL|THING)&(OUT|LOGO); words=open(HERE+'../files/like.js').read(); assert all("'"+w+"'" in words for w in OF),[w for w in OF if "'"+w+"'" not in words]
    o=Image.new('RGB',(48*32,48*32))
    for t in T:
        im=Image.new('RGB',(32,32)); im.putdata([t['c'][k] for k in t['d']]); o.paste(im,((t['n']-1)%48*32,(t['n']-1)//48*32))
    o.quantize(256,dither=0).save(HERE+'all.png',optimize=True)
    m=Image.new('P',(48*32,48*32)); m.putpalette([0,0,0,255,255,255]); hole=Image.new('P',(32,32)); hole.putpalette([0,0,0,255,255,255])
    for t in T:
        p=t['cut']; clean=OLD.get(str(t['n'])); w=set(range(1024))
        if p: w={j//32*32+31-j%32 for j in p['who']} if p['turned'] else set(p['who'])
        elif clean: w=set(range(1024))-ground(t)
        hole.putdata([int(j in w) for j in range(1024)]); m.paste(hole,((t['n']-1)%48*32,(t['n']-1)//48*32))
    m.save(HERE+'cut.png',optimize=True,bits=1,transparency=0)
    m=Image.new('P',(48*44,48*44)); m.putpalette([0,0,0,255,255,255]); hole=Image.new('P',(44,44)); hole.putpalette([0,0,0,255,255,255])      # and the white bit round it
    for t in T:
        if t['who'] and t['shape']!='frame': k=shape.line(t['who']); hole.putdata([int((x,y) in k) for y in range(44) for x in range(44)]); m.paste(hole,((t['n']-1)%48*44,(t['n']-1)//48*44))
    m.save(HERE+'die.png',optimize=True,bits=1,transparency=0); print(collections.Counter(t['shape'] for t in T if t['kind'] not in('out','logo','nonsense'))); pack(T); names=[c for c,_ in C.most_common()]
    page=open(HERE+'page.html').read().replace('/*DATA*/','const T='+json.dumps([[t['n'],t['kind'],t['cards'],t['words'],t.get('twin',0),int('top' in t['plain']),int(bool(t['cut'] or OLD.get(str(t['n'])))),t['shape'],int(t['n'] in BIG),int(t['n'] in OWN),int(t['ink']),int(round_(t))] for t in T],ensure_ascii=False,separators=(',',':'))+', LIVE=["SILVER CLOTH","GRAINED FOIL","DECODER","SCRATCH"];'); open(HERE+'index.html','w').write(page)
