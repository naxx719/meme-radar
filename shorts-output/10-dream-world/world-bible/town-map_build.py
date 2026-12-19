# Wakeford town map generator -> SVG (world metres: x east, z south; origin = clock tower)
import math
X0,X1,Z0,Z1=-780,840,-860,600
S=1.1; PAD=60; HEAD=110
W=int((X1-X0)*S)+2*PAD; H=int((Z1-Z0)*S)+2*PAD+HEAD+70
def P(x,z): return ((x-X0)*S+PAD, (z-Z0)*S+PAD+HEAD)
def pts(l): return " ".join("%.1f,%.1f"%P(x,z) for x,z in l)
o=[]
a=o.append
a(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">')
a('''<defs>
<pattern id="trees" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="#3f5a3f"/><circle cx="5" cy="5" r="4.2" fill="#2f4a33"/><circle cx="13" cy="12" r="4.6" fill="#35503a"/></pattern>
<pattern id="ruin" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="14" height="14" fill="#8d8478"/><line x1="0" y1="0" x2="0" y2="14" stroke="#6f675d" stroke-width="5"/></pattern>
<pattern id="dream" width="30" height="30" patternUnits="userSpaceOnUse"><rect width="30" height="30" fill="#b9a6e6"/><circle cx="8" cy="9" r="2" fill="#e9e0ff"/><circle cx="22" cy="21" r="1.4" fill="#f6efff"/></pattern>
<filter id="sh"><feDropShadow dx="1.5" dy="2" stdDeviation="1.5" flood-opacity=".35"/></filter>
<style>
text{font-family:Montserrat,Oswald,sans-serif;fill:#1f2a44}
.d{font-family:Oswald,sans-serif;font-size:26px;letter-spacing:3px;font-weight:700;fill:#1f2a44;opacity:.85}
.dl{font-family:Oswald,sans-serif;font-size:22px;letter-spacing:3px;font-weight:700;fill:#f4efe6}
.s{font-size:12.5px;font-weight:700;fill:#3a3a3a;font-family:Oswald,sans-serif;letter-spacing:.5px}
.l{font-size:14px;font-weight:800;font-family:Montserrat,sans-serif}
.n{font-size:12px;font-family:'Courier Prime',monospace;fill:#333}
</style></defs>''')
a(f'<rect width="{W}" height="{H}" fill="#efe6d2"/>')
# land base
a(f'<rect x="{PAD}" y="{PAD+HEAD}" width="{(X1-X0)*S}" height="{(Z1-Z0)*S}" fill="#cfd6b4" stroke="#1f2a44" stroke-width="3"/>')
# bay (south-east)
bay=[(-170,330),(-60,300),(120,318),(300,330),(500,325),(700,300),(840,290),(840,600),(-170,600)]
a(f'<polygon points="{pts(bay)}" fill="#6f9fb8"/>')
a(f'<polygon points="{pts([(-780,470),(-560,520),(-420,560),(-300,540),(-170,520),(-170,600),(-780,600)])}" fill="#6f9fb8"/>')
# forest wrapping north
forest=[(-780,-860),(840,-860),(840,-250),(640,-230),(560,-300),(300,-330),(120,-290),(0,-300),(-150,-320),(-230,-300),(-780,-320)]
a(f'<polygon points="{pts(forest)}" fill="url(#trees)" opacity=".95"/>')
# lake
lake=[(520,-620),(560,-700),(650,-730),(760,-690),(790,-600),(740,-510),(640,-480),(560,-520)]
a(f'<polygon points="{pts(lake)}" fill="#5c8aa3" stroke="#3d6378" stroke-width="2"/>')
# dream district
dd=[(-220,-260),(-700,-280),(-740,60),(-690,260),(-220,250)]
a(f'<polygon points="{pts(dd)}" fill="url(#dream)" stroke="#8a6fd1" stroke-width="3" stroke-dasharray="8 5"/>')
# old pell
op=[(-560,330),(-330,330),(-300,500),(-560,500)]
a(f'<polygon points="{pts(op)}" fill="url(#ruin)" stroke="#b0302a" stroke-width="3" stroke-dasharray="6 6"/>')
# lantern hill
lh=[(180,-200),(620,-200),(620,260),(180,260)]
a(f'<polygon points="{pts(lh)}" fill="#bdc9a2" opacity=".8"/>')
# river (N-S at x~-170) into bay
riv=[(-190,-860),(-160,-600),(-185,-400),(-165,-150),(-175,100),(-160,300),(-170,520)]
a(f'<polyline points="{pts(riv)}" fill="none" stroke="#6f9fb8" stroke-width="{24*S}" stroke-linejoin="round" stroke-linecap="round"/>')
# stillwater outflow brook
a(f'<polyline points="{pts([(560,-520),(520,-420),(460,-330)])}" fill="none" stroke="#6f9fb8" stroke-width="6"/>')
# downtown block fill
a(f'<polygon points="{pts([(-140,-140),(160,-140),(160,140),(-140,140)])}" fill="#d9c7a7" opacity=".7"/>')
def road(l,w=10,c="#fbf8f1",edge="#8b8170"):
    a(f'<polyline points="{pts(l)}" fill="none" stroke="{edge}" stroke-width="{w*S+3}" stroke-linejoin="round" stroke-linecap="round"/>')
    a(f'<polyline points="{pts(l)}" fill="none" stroke="{c}" stroke-width="{w*S}" stroke-linejoin="round" stroke-linecap="round"/>')
# main roads
road([(0,-560),(0,-45)],14); road([(0,45),(0,300)],14)       # Main St
road([(-45,0),(-700,0)],14); road([(45,0),(650,0)],14)       # Lantern Ave
# square ring
road([(-45,-45),(45,-45),(45,45),(-45,45),(-45,-45)],10)
# downtown grid
for z in (-100,100): road([(-140,z),(160,z)],8)
for x in (-100,100): road([(x,-140),(x,140)],8)
road([(45,10),(70,20),(110,-20),(180,-60),(260,-110)],8)   # Ferrow St
road([(0,-170),(-120,-170)],7)            # Registry Way (wing)
road([(0,300),(-160,320),(-150,330)],8)   # Harbor road west
road([(0,300),(650,300)],10)              # Harbor Row / boardwalk road
road([(0,140),(-60,200),(-130,250)],7)    # Quay Lane
# Lantern hill curves
road([(180,0),(260,-40),(340,-20),(410,40),(480,90),(560,80),(620,40)],8)    # Maple Lane
road([(260,-40),(300,-120),(400,-160),(520,-140),(600,-90)],8)                 # Juniper Way
road([(340,-20),(380,-90),(470,-60),(520,0),(480,90)],7)                       # Orchard Close loop
road([(410,40),(380,150),(300,220),(220,260),(150,300)],8)                     # Hill Road down to harbor
road([(560,80),(580,200),(600,300)],7)
# Greywood road to lake
road([(600,-90),(620,-250),(580,-420),(560,-520)],7,"#e8dfc9")
road([(560,-520),(520,-640),(560,-760),(650,-770)],6,"#e8dfc9")  # lake shore track to church
# Dream district roads
road([(-260,0),(-400,-120),(-560,-160)],8,"#efe7ff","#8a6fd1")
road([(-400,0),(-480,140),(-620,180)],8,"#efe7ff","#8a6fd1")
road([(-560,-160),(-650,-40),(-620,180)],6,"#efe7ff","#8a6fd1")
# old road to Pell (closed) + rail
a(f'<polyline points="{pts([(-150,120),(-300,260),(-420,380)])}" fill="none" stroke="#8b8170" stroke-width="6" stroke-dasharray="10 8"/>')
a(f'<polyline points="{pts([(-50,50),(-120,110),(-260,240),(-440,420)])}" fill="none" stroke="#5a3a33" stroke-width="2.5" stroke-dasharray="3 4"/>')
a(f'<polyline points="{pts([(-50,50),(-30,-60),(-10,-165)])}" fill="none" stroke="#b0302a" stroke-width="2" stroke-dasharray="2 5"/>')
# Dreamgate bridge
x1,y1=P(-195,0);x2,y2=P(-145,0)
a(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#8a6fd1" stroke-width="{18*S}"/>')
x1,y1=P(-195,320);x2,y2=P(-145,320)
a(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="#8b8170" stroke-width="{12*S}"/>')
# parks
def rect(x,z,w,h,f,st="none",sw=0,extra=""):
    px,py=P(x,z); a(f'<rect x="{px}" y="{py}" width="{w*S}" height="{h*S}" fill="{f}" stroke="{st}" stroke-width="{sw}" {extra}/>')
rect(-30,-30,60,60,"#e7d9b9","#8b8170",1.5)   # plaza
rect(-130,-130,80,70,"#9fbf86")               # Mercy Park
rect(370,-10,60,40,"#9fbf86")                 # Hill Green (4 playgrounds/fountain)
rect(60,160,90,70,"#9fbf86")                  # Wicket Park
rect(-120,-260,110,60,"#9fbf86")             # Registry Gardens
# buildings (blocks)
for (x,z,w,h) in [(-90,-90,40,35),(55,-95,40,40),(55,55,40,40),(-95,55,40,35),(-138,-30,35,25),(110,-30,40,25),(110,20,40,25),(-138,10,30,25),(55,-138,40,30),(-95,105,40,30),(110,105,40,30),(10,105,30,30),(-40,-138,30,30)]:
    rect(x,z,w,h,"#c4a27e","#7b6047",1)
# registry
rect(-35,-200,70,40,"#f1ece0","#1f2a44",2.5,'filter="url(#sh)"')
# station
rect(-70,40,40,28,"#d6b98c","#1f2a44",2)
# harbor row houses
for i in range(10):
    rect(40+i*55,312,22,16,"#a8766b","#5a3a33",1)
a(f'<polyline points="{pts([(30,330),(600,330)])}" stroke="#7a5b3a" stroke-width="5"/>')
# lantern hill houses (dots)
import random
random.seed(7)
for path in ([(180,0),(260,-40),(340,-20),(410,40),(480,90),(560,80),(620,40)],[(260,-40),(300,-120),(400,-160),(520,-140),(600,-90)],[(340,-20),(380,-90),(470,-60),(520,0),(480,90)]):
    for (ax,az),(bx,bz) in zip(path,path[1:]):
        L=math.hypot(bx-ax,bz-az); n=int(L/28)
        for k in range(n):
            t=(k+.5)/n; x=ax+(bx-ax)*t; z=az+(bz-az)*t
            nx,nz=-(bz-az)/L,(bx-ax)/L
            for sgn in (1,-1):
                hx,hz=x+nx*14*sgn,z+nz*14*sgn
                col=random.choice(["#a9b89a","#c9806a","#e1c873","#9aa5ad","#9c5a44","#d7d0c0"])
                rect(hx-5,hz-5,10,10,col,"#5d5d5d",.8)
# 14 maple lane highlight
px,py=P(410,40)
a(f'<rect x="{px-8}" y="{py-8}" width="16" height="16" fill="#a9b89a" stroke="#b0302a" stroke-width="3"/>')
# church
px,py=P(650,-770); a(f'<rect x="{px-9}" y="{py-12}" width="18" height="24" fill="#6b6b6b" stroke="#222" stroke-width="1.5"/><line x1="{px}" y1="{py-24}" x2="{px}" y2="{py-12}" stroke="#222" stroke-width="2"/><line x1="{px-5}" y1="{py-19}" x2="{px+5}" y2="{py-19}" stroke="#222" stroke-width="2"/>')
# water tower
px,py=P(300,-190); a(f'<circle cx="{px}" cy="{py}" r="9" fill="#9aa5ad" stroke="#333" stroke-width="1.5"/>')
# pier + ferris
px,py=P(-40,330); a(f'<rect x="{px-4}" y="{py}" width="8" height="{70*S}" fill="#7a5b3a"/>')
px,py=P(-40,400); a(f'<circle cx="{px}" cy="{py}" r="13" fill="none" stroke="#b0302a" stroke-width="3"/><circle cx="{px}" cy="{py}" r="2.5" fill="#b0302a"/>')
# CLOCK TOWER
px,py=P(0,0)
a(f'<circle cx="{px}" cy="{py}" r="17" fill="#d9cbb0" stroke="#1f2a44" stroke-width="3" filter="url(#sh)"/><circle cx="{px}" cy="{py}" r="10" fill="#f4efe6" stroke="#c9a24a" stroke-width="2"/><line x1="{px}" y1="{py}" x2="{px}" y2="{py-8}" stroke="#1f2a44" stroke-width="2"/><line x1="{px}" y1="{py}" x2="{px+6}" y2="{py}" stroke="#1f2a44" stroke-width="2"/>')
# bell audible ring
a(f'<clipPath id="mc"><rect x="{PAD}" y="{PAD+HEAD}" width="{(X1-X0)*S}" height="{(Z1-Z0)*S}"/></clipPath>');a(f'<circle clip-path="url(#mc)" cx="{px}" cy="{py}" r="{760*S}" fill="none" stroke="#b0302a" stroke-width="1.5" stroke-dasharray="4 10" opacity=".55"/>')
# Dream district landmarks
for (x,z) in [(-380,-60),(-520,-200),(-600,90),(-450,160)]:
    qx,qy=P(x,z); a(f'<circle cx="{qx}" cy="{qy}" r="10" fill="#f6f2ff" stroke="#8a6fd1" stroke-width="2.5"/>')
# underground hint markers
for (x,z) in [(-50,50),(0,-170),(-440,420),(-30,-60)]:
    qx,qy=P(x,z); a(f'<circle cx="{qx}" cy="{qy}" r="5" fill="#b0302a"/>')
# numbered landmark labels
labels=[
 (1,0,0,"Clock Tower & Midnight Bell"),(2,0,-180,"Dream Registry"),(3,-50,54,"Central Station (sealed 1979)"),
 (4,49,17,"Candy house (Ferrow St lot)"),(5,-90,-95,"Mercy Park"),(6,410,40,"14 Maple Lane (Marsh home)"),
 (7,400,10,"Hill Green & fountain"),(8,300,-190,"Water tower"),(9,-170,0,"Dreamgate Bridge"),
 (10,-380,-60,"Mirror Pavilion"),(11,-520,-200,"Lantern Gardens"),(12,-600,90,"Floating Gazebo"),
 (13,-450,160,"Dream Museum & gift row"),(14,-440,420,"Old Pell (closed 1987)"),(15,650,-770,"Stillwater Chapel (ruin)"),
 (16,650,-600,"Stillwater Lake"),(17,300,320,"Harbor Row boardwalk"),(18,-40,400,"Pier & Wheel"),
 (19,100,190,"Wicket Park & school"),(20,-65,-230,"Registry Gardens"),(21,-170,320,"Quay Bridge")]
for n,x,z,t in labels:
    qx,qy=P(x,z); a(f'<g transform="translate({qx+12},{qy-12})"><circle r="9" fill="#1f2a44"/><text text-anchor="middle" y="4" style="font-size:10.5px;font-weight:800;fill:#f4efe6">{n}</text></g>')
# street names
def st(t,x,z,rot=0,cls="s"):
    qx,qy=P(x,z); a(f'<text class="{cls}" x="{qx}" y="{qy}" transform="rotate({rot} {qx} {qy})" text-anchor="middle">{t}</text>')
st("MAIN STREET",-9,-380,-90); st("MAIN STREET",-9,230,-90)
st("LANTERN AVENUE",-110,-6); st("LANTERN AVENUE",260,10)
st("LANTERN AVENUE",-300,-6)
st("FERROW ST",120,-30,-35); st("MAPLE LANE",470,108,20); st("JUNIPER WAY",420,-172,0)
st("ORCHARD CLOSE",450,-50,10); st("HILL ROAD",300,236,-35); st("HARBOR ROW",420,294)
st("GREYWOOD ROAD",640,-330,-80); st("QUAY LANE",-90,215,-40)
st("BELLSIDE",0,-50); st("MARKET ROW",0,58); st("COPPER ROW",57,4,90); st("STATION ROW",-57,4,-90)
st("REGISTRY WAY",-65,-176)
st("old Pell road (closed)",-300,300,-45)
# district labels
st("CLOCKTOWER SQUARE",10,-120,0,"d")
st("LANTERN HILL",420,-240,0,"d"); st("DREAM DISTRICT",-470,-10,0,"d")
st("GREYWOOD FOREST",100,-560,0,"dl"); st("GREYWOOD",-470,-560,0,"dl")
st("OLD PELL",-440,470,0,"d"); st("WAKEFORD BAY",130,520,0,"dl"); st("HOLLOW RIVER",-200,-470,-85,"d")
st("STILLWATER LAKE",650,-590,0,"dl")
# title
a(f'<rect x="0" y="0" width="{W}" height="{HEAD+20}" fill="#1f2a44"/>')
a(f'<text x="{PAD}" y="70" style="font-family:Oswald;font-size:54px;font-weight:700;fill:#c9a24a;letter-spacing:6px">TOWN OF WAKEFORD</text>')
a(f'<text x="{PAD}" y="104" style="font-family:Montserrat;font-size:17px;font-weight:800;fill:#f4efe6;letter-spacing:3px">EST. 1871 · "WHAT IS DREAMED IS KEPT" · OFFICIAL TOWN PLAN, 2026 EDITION</text>')
# seal
cx,cy=W-PAD-50,62
a(f'<circle cx="{cx}" cy="{cy}" r="44" fill="#1f2a44" stroke="#c9a24a" stroke-width="3"/><circle cx="{cx}" cy="{cy}" r="22" fill="none" stroke="#c9a24a" stroke-width="2"/><path d="M{cx-30},{cy-6} A30,30 0 1,0 {cx+6},{cy-30} A24,24 0 1,1 {cx-30},{cy-6}Z" fill="#c9a24a"/><ellipse cx="{cx}" cy="{cy}" rx="11" ry="6" fill="#f4efe6"/><circle cx="{cx}" cy="{cy}" r="4" fill="#1f2a44"/>')
# compass
cx,cy=W-PAD-70,PAD+HEAD+90
a(f'<g transform="translate({cx},{cy})"><circle r="48" fill="#efe6d2" stroke="#1f2a44" stroke-width="2"/><polygon points="0,-42 9,0 0,8 -9,0" fill="#1f2a44"/><polygon points="0,42 9,0 0,-8 -9,0" fill="#c9a24a"/><text y="-50" text-anchor="middle" style="font-family:Oswald;font-size:20px;font-weight:700">N</text></g>')
# scale bar
sx,sy=PAD+30,H-50
a(f'<g><rect x="{sx}" y="{sy}" width="{100*S}" height="10" fill="#1f2a44"/><rect x="{sx+100*S}" y="{sy}" width="{100*S}" height="10" fill="#f4efe6" stroke="#1f2a44"/><rect x="{sx+200*S}" y="{sy}" width="{100*S}" height="10" fill="#1f2a44"/><text class="n" x="{sx}" y="{sy-6}">0</text><text class="n" x="{sx+100*S-10}" y="{sy-6}">100</text><text class="n" x="{sx+200*S-10}" y="{sy-6}">200</text><text class="n" x="{sx+300*S-10}" y="{sy-6}">300 m</text></g>')
# legend
lx=sx+380
leg=[("#fbf8f1","Road"),("#8a6fd1","Dream District boundary"),("#b0302a","Fenced / forbidden"),("#b0302a","Rumoured tunnel"),("#6f9fb8","Water"),("#3f5a3f","Greywood Forest")]
for i,(c,t) in enumerate(leg):
    x=lx+i*240
    a(f'<rect x="{x}" y="{sy-4}" width="18" height="14" fill="{c}" stroke="#333" stroke-width=".8"/><text class="n" x="{x+24}" y="{sy+8}">{t}</text>')
a(f'<text class="n" x="{sx}" y="{H-16}">Dotted red ring: Midnight Bell audible radius (~760 m). Dotted brown: disused rail line, Central Station → Old Pell. Origin (0,0) = foot of the clock tower; x = east, z = south.</text>')
# numbered key panel (bottom right of map area, on water)
kx,ky=P(330,345)
a(f'<rect x="{kx}" y="{ky}" width="{500*S}" height="{235*S}" fill="#efe6d2" stroke="#1f2a44" stroke-width="2" opacity=".96"/>')
a(f'<text x="{kx+12}" y="{ky+22}" style="font-family:Oswald;font-size:17px;font-weight:700;letter-spacing:2px">KEY</text>')
for i,(n,x,z,t) in enumerate(labels):
    col=i//11; row=i%11
    a(f'<text class="n" x="{kx+12+col*275}" y="{ky+44+row*20}">{n:>2}  {t}</text>')
a('</svg>')
open(__import__('sys').argv[1],'w').write("\n".join(o))
print(W,H)
