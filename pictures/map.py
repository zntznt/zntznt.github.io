# every picture in images/bg: what it's of, how it's built, and which DUALITY sticker it'd suit -> index.html, all.png
# what they're of was tagged by eye off thumbnails. if one's wrong, fix the lists and run this again. needs Pillow
import os,json,collections
from PIL import Image
HERE=os.path.dirname(os.path.abspath(__file__))+'/'; R=HERE+'../images/bg/'
# --- by eye ---
OUT=set(map(int,'''8 96 115 139 151 164 170 217 301 401 412 662 660 685 688 695 708 773 792 796 823 824 830 841 881 893 934 978 991 992 1087 1126 1187 1188 1213 1219 1223 1229 1238 1243 1248 1268 1272 1342 1404 1445 1447 1470 1497 1538 1568 1593 1601 1670 1680 1683 1698 1753 1767 1794 1831 1847 1873 1875 1889 2021 2037 2047 2049 2069 2087 2111 2209 2239 2258 2273 2282 2289'''.split()))      # looks like somebody real, or it's not for a sticker
LOGO=set(map(int,'69 117 207 235 265 281 282 284 297 551 630 803 819 832 883 884 1153 1204 1254 1309 1328 1464 1489 1640 1656 1672 2213 2225'.split()))
ANIMAL=set(map(int,'''28 70 94 108 118 120 124 128 137 153 167 181 188 200 202 214 229 237 250 256 258 261 268 334 352 377 378 380 407 431 439 442 476 478 492 493 501 505 516 535 546 549 560 561 568 609 615 625 626 658 664 680 686 694 707 710 726 727 742 757 766 815 850 852 860 908 916 924 948 949 951 954 1000 1009 1026 1027 1028 1044 1050 1069 1071 1072 1073 1085 1086 1089 1096 1105 1152 1160 1161 1164 1185 1199 1205 1207 1209 1217 1250 1258 1265 1273 1312 1353 1443 1452 1469 1473 1482 1487 1503 1521 1570 1577 1588 1594 1597 1606 1615 1619 1620 1629 1632 1660 1695 1703 1708 1752 1757 1789 1793 1796 1799 1803 1806 1811 1845 1851 1872 1874 1880 1884 1896 1916 1921 1928 1940 1944 1957 1979 1993 2013 2026 2027 2043 2060 2099 2116 2128 2160 2170 2178 2195 2211 2214 2221 2228 2250 2296 2297'''.split()))
THING=set(map(int,'''78 85 109 112 119 141 186 198 201 208 234 245 248 298 313 314 329 331 333 362 381 397 399 400 413 443 460 471 477 480 490 495 507 533 547 566 567 579 610 613 641 642 650 770 775 776 793 795 799 804 818 826 846 871 880 885 888 912 915 936 946 966 976 1012 1019 1048 1052 1094 1119 1129 1154 1159 1167 1210 1224 1263 1283 1284 1289 1303 1341 1348 1349 1351 1358 1379 1380 1397 1398 1427 1428 1459 1460 1461 1493 1494 1505 1508 1515 1558 1563 1565 1567 1574 1590 1599 1602 1603 1614 1616 1625 1650 1719 1727 1800 1819 1821 1832 1839 1861 1864 1866 1869 1870 1871 1877 1904 1905 1946 1959 1973 1974 1994 2008 2023 2029 2033 2074 2085 2166 2182 2216 2240 2242 2257'''.split()))
OUT-={139,1268,2282}; LOGO-={1672}; THING|={1672}; ANIMAL-={120,908,951,954,1258,1273,1312,1353,1577,1789}; THING-={507,799,826,912,915,1048,1129,1289,1303,1341,1574,2216}      # second look
OF={'CATS':[493,516,1050,1469,1793,727,766,1026,1071,1152,1594,1708,1752,1872,1957],'THE KIT-CAT CLOCK':[1152,766],'MECHANICAL KEYBOARDS':[547],'COMPUTERS':[314,793,1614,547,1870],'THE EARLY DAYS OF THE INTERNET':[793,314],'VIDEOGAME SOUNDTRACKS':[1672,400],'PIXEL ART':[775,1861],'TONKOTSU RAMEN':[946],'TRAINS':[1567],'JAPANESE TRAIN STATIONS':[1567],'THE YAMANOTE LINE':[1567],'SOFUBI':[1086,1161,1021],'RETRO GAMING':[1094,1832,775],'HANDHELD GAME CONSOLES':[1832],'OLD GADGETS':[1832,2240,1672],'CHIPTUNES':[1832,1094,400],'SENTO/ONSEN':[1974],'FRIED CHICKEN':[268,615],'KFC':[268,615],'SCIENCE FICTION':[873,1012,85],'FANTASY':[707,1570,229,1505],'ROLE-PLAYING GAMES':[1505,1167],'TABLETOP ROLE-PLAYING GAMES':[1505,1167],'SUPERNATURAL HORROR':[1119,1009,1096,791],'DEATH METAL':[1119,1606,871,936,1590],'POSITIVE NIHILISM':[1616],'A PEACEFUL LIFE':[1660,710,2195,694],'KUSHIKATSU':[245],'COMPARATIVE THEOLOGY':[533],'OVERCAST DAYS':[1460,1625],'AIRPLANES':[1460,1625],'TRAVELING':[1460,1567],'CAMPING':[1351],'THE COUNTRYSIDE':[976,1620,2099,642],'DIGITAL AUDIO EQUIPMENT':[477,2240],'FIELD RECORDINGS':[477,2240],'THE DOUJIN SCENE':[365,44,288],'DRESSING IN BLACK':[1804,2131],'THE MAKER MOVEMENT':[1461,1614,1380],'WARHAMMER 40K LORE':[1012,53],'STEAM':[1974],'MASKS':[186,1379,1615],'MODULARITY':[2074],'PLASTIC MODEL KITS':[613,1349,1602,1871],'INTRICATE URBAN ENVIRONMENTS':[610],'THE KOWLOON WALLED CITY':[610],'GASHAPON':[1019,888],'CULTURED AND FERMENTED BEVERAGES':[208],'MY WIFE':[493,694,976]}
RAGGED={127,181,188,191,314,343,357,375,380,448,461,503,538,591,650,827,838,843,868,917,953,1003,1096,1110,1209,1343,1360,1364,1392,1401,1443,1494,1541,1555,1854,1894,1915,1929,1970,1975,1991,2036,2128,2179,2183,2255}      # looked at: these don't come off their ground cleanly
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
    import colorsys; hs=[colorsys.rgb_to_hsv(*[v/255 for v in k]) for k in c]; hs=[h for h,sa,v in hs if sa>.2 and v>.2]; blue=bool(hs) and all(.45<h<.70 for h in hs)
    return dict(hues=int(blue),n=n,colours=len(c),plain=plain,ground='#%02x%02x%02x'%c[g],dark=max(c[g])<40,pale=min(c[g])>225,bare=round(len(bare)/1024,2),whole=round(bits[0]/max(1,len(fig)),2),ragged=round(rim/max(1,len(fig)),2),specks=specks,contrast=round(max(map(lum,range(len(c))))-min(map(lum,range(len(c))))),d=d,c=c)
def cards(t):
    if t['kind'] in('out','logo') or not 3<=t['colours']<=4: return []
    cut=.18<t['bare']<.82 and t['whole']>.85 and t['ragged']<.42 and t['n'] not in RAGGED; calm=t['specks']<=26; bold=t['specks']<=12; r=[]
    if 'left' in t['plain'] and not t['dark']: r.append('SILVER CLOTH')
    if cut and 'left' in t['plain']: r+=['GRAINED FOIL','PRISM','HOLOGRAM','GOLD LEAF']      # it has to stand on something shiny with nothing round it
    if cut and calm: r+=['EMBROIDERED','small sticker']                    # thread can't do single dots, and nor can a knife
    if bold: r.append('CLOISONNÉ')                                         # every colour needs a wall round it
    if cut and bold: r+=['PUFFY','FUZZY','BLIND EMBOSSED','METAL','SEAL']  # it's all outline
    if t['dark'] and t['bare']>.2: r.append('GLOW')                        # light on black
    if t['contrast']>150: r.append('PIXEL')                                # every square's its own bit of foil, so anything goes
    if t['contrast']>150 and t['specks']<=45: r.append('SCRATCH')          # you've got to know what it is with half of it still covered
    if t['hues']==1 and t['contrast']>110: r.append('DECODER')             # printed in one pale blue, so the red film can find it
    if t.get('twin'): r.append('LENTICULAR')                               # there's another one nearly the same, to flip to
    return r
if __name__=='__main__':
    T=[]
    for n in range(1,2305):
        t=look(n); t['kind']='out' if n in OUT else 'logo' if n in LOGO else 'animal' if n in ANIMAL else 'thing' if n in THING else 'character'; t['words']=[w for w,v in OF.items() if n in v]; T.append(t)
    # twins: the lines land in the same places
    L=[(t,sum(1<<i for i,k in enumerate(t['d']) if sum(t['c'][k])<200)) for t in T if t['kind'] not in('out','logo') and 3<=t['colours']<=4 and t['contrast']>150 and not t['dark']]; L=[(t,m,m.bit_count()) for t,m in L if 90<m.bit_count()<420]
    for t,m,k in L:
        best=max(((m&o).bit_count()/(m|o).bit_count(),u['n']) for u,o,j in L if u is not t and .6<k/j<1.7)
        if best[0]>.56: t['twin']=best[1]
    for t in T: t['cards']=cards(t)
    print(collections.Counter(t['kind'] for t in T)); C=collections.Counter(c for t in T for c in t['cards']); print(C); print('usable somewhere',sum(bool(t['cards']) for t in T)); print('words',len(OF)); assert not (ANIMAL|THING)&(OUT|LOGO),(ANIMAL|THING)&(OUT|LOGO); words=open(HERE+'../files/like.js').read(); assert all("'"+w+"'" in words for w in OF),[w for w in OF if "'"+w+"'" not in words]
    o=Image.new('RGB',(48*32,48*32))
    for t in T:
        im=Image.new('RGB',(32,32)); im.putdata([t['c'][k] for k in t['d']]); o.paste(im,((t['n']-1)%48*32,(t['n']-1)//48*32))
    o.quantize(256,dither=0).save(HERE+'all.png',optimize=True); names=[c for c,_ in C.most_common()]
    page=open(HERE+'page.html').read().replace('/*DATA*/','const T='+json.dumps([[t['n'],t['kind'],t['cards'],t['words'],t.get('twin',0),int('top' in t['plain'])] for t in T],ensure_ascii=False,separators=(',',':'))+', LIVE=["SILVER CLOTH","GRAINED FOIL"];'); open(HERE+'index.html','w').write(page)
