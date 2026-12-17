import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
E='/tmp/claude-0/s/129730652041/scratchpad/studio/ep6'
T=json.load(open(f"{E}/timeline.json"));SR=48000;D=T['total'];n=int(D*SR)+SR;t=np.arange(n)/SR
rs=np.random.default_rng(6);SC={s['id']:s for s in T['scenes']};BEAT=60/T['bpm'];BAR=4*BEAT
CUT=lambda sc,k:SC[sc]['start']+(SC[sc]['cut'][k] if k else 0)
lowp=lambda x,f:sosfilt(butter(2,f,btype='low',fs=SR,output='sos'),x)
highp=lambda x,f:sosfilt(butter(2,f,btype='high',fs=SR,output='sos'),x)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],btype='band',fs=SR,output='sos'),x)
seg=lambda d:np.arange(int(d*SR))/SR
def put(buf,x,at,g=1.):
    i=int(at*SR);
    if i<0:x=x[-i:];i=0
    j=min(len(buf),i+len(x))
    if i<len(buf):buf[i:j]+=x[:j-i]*g
# ---------------- narration
nar=np.zeros(n)
for p in T['phrases']:
    a,sr=sf.read(p['file'])
    if a.ndim>1:a=a.mean(1)
    a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a)
    act=a[np.abs(a)>np.max(np.abs(a))*.05];r=np.sqrt(np.mean(act**2))
    put(nar,a,p['start'],.1/r)
nar=nar/np.max(np.abs(nar))*.9
# ---------------- piano synth
def note(m,dur=2.5,vel=.5):
    f=440*2**((m-69)/12);d=seg(dur+1.8);B=.00015*(f/261)**1.5
    x=np.zeros(len(d))
    for k in range(1,9):
        fk=f*k*np.sqrt(1+B*k*k)
        if fk>16000:break
        dec=(.9+.35*k)*(1+f/1200)
        x+=np.sin(2*np.pi*fk*d+rs.random()*6)*np.exp(-d*dec)/(k**(1.3-.5*vel))
    x+=np.sin(2*np.pi*f*1.002*d)*np.exp(-d*.7)*.35
    ham=lowp(rs.standard_normal(len(d)),2500+3000*vel)*np.exp(-d*90)*.25*vel
    rel=np.clip((dur+1.8-d)/1.8,0,1)**2;att=np.minimum(1,d*400)
    return (x+ham)*att*rel*vel
CH={'C':[48,55,60,64,67,72],'G':[43,50,55,59,62,67],'Am':[45,52,57,60,64,69],'F':[41,48,53,57,60,65],'Dm':[50,57,62,65,69,74],'E':[40,47,52,56,59,64],'Em':[40,47,52,55,59,64]}
pl=np.zeros(n);pr=np.zeros(n)
def P(at,m,dur=2.0,vel=.5,pan=0.):
    x=note(m,dur,vel);put(pl,x,at,1-pan*.5);put(pr,x,at,1+pan*.5)
def bar_arp(b,ch,vel=.4,mode='arp',bass=True):
    s=b*BAR;c=CH[ch]
    if bass:P(s,c[0]-12 if c[0]>45 else c[0],BAR*1.2,vel*.9,-.3);P(s,c[1],BAR,vel*.5,-.2)
    if mode=='arp':
        seq=[c[2],c[3],c[4],c[5],c[4],c[3],c[2],c[3]]
        for i,m in enumerate(seq):P(s+i*BEAT/2,m,BEAT*1.5,vel*(.55 if i%2 else .7),.25)
    elif mode=='slow':
        for i,m in enumerate([c[2],c[4],c[3],c[5]]):P(s+i*BEAT,m,BEAT*2.5,vel*.6,.2)
    elif mode=='sparse':
        P(s,c[3],BAR*1.5,vel*.6,.2);P(s+2*BEAT,c[4],BAR,vel*.45,.3)
    elif mode=='stacc':
        for i,m in enumerate([c[2],c[4],c[3],c[4]]):P(s+i*BEAT,m+12,BEAT*.35,vel*.55,.3)
def mel(b,notes,vel=.5):
    s=b*BAR;tt=s
    for m,l in notes:
        if m:P(tt,m,l*BEAT*1.2,vel,.1)
        tt+=l*BEAT
# score (bars of 3.158s)
bar_arp(0,'Am',.32,'sparse');P(0.0,81,3,.28,.2)
bar_arp(1,'F',.34,'slow')
bar_arp(2,'G',.36,'stacc')
for b,ch in zip(range(3,6),['C','G','Am']):bar_arp(b,ch,.42,'arp')
mel(3,[(76,1),(74,1),(72,1),(74,1)],.42);mel(4,[(74,1),(71,1),(67,2)],.4);mel(5,[(72,1),(71,1),(69,1),(72,1)],.42)
bar_arp(6,'F',.42,'arp');mel(6,[(69,1),(67,1),(65,2)],.4)
for b,ch in zip(range(7,9),['Am','Dm']):bar_arp(b,ch,.36,'slow')
bar_arp(8,'E',.36,'slow',bass=False)
for b,ch in zip(range(9,11),['C','G']):bar_arp(b,ch,.44,'arp')
mel(9,[(79,1),(76,1),(74,1),(76,1)],.4);mel(10,[(74,2),(71,2)],.38)
bar_arp(11,'Am',.3,'sparse')
P(12*BAR,53,2.5,.25,-.2);P(12*BAR+BEAT*1.0,64,2.0,.2,.2)   # thins out, stops before the dog speaks
# 13: silence (twist)
for b,ch in zip(range(14,18),['Am','F','C','E']):bar_arp(b,ch,.27,'sparse')
mel(15,[(None,2),(72,2)],.22);mel(17,[(None,2),(68,2)],.22)
bar_arp(18,'F',.36,'slow');bar_arp(19,'C',.42,'arp');mel(19,[(76,2),(79,2)],.38)
P(20*BAR,77,3,.3,.2);P(20*BAR,53,3,.28,-.2);P(20*BAR+2*BEAT,72,2.5,.22)
P(21*BAR,72,3,.28);P(21*BAR,48,3,.26,-.2);P(21*BAR+2*BEAT,76,2.5,.22)
for b,ch in zip(range(22,24),['Am','F']):bar_arp(b,ch,.3,'slow')
mel(22,[(72,1),(71,1),(69,2)],.3);mel(23,[(69,1),(67,1),(65,2)],.28)
P(24*BAR,48,6,.34,-.2);P(24*BAR,55,6,.25);P(24*BAR,64,6,.24,.2);P(24*BAR+BEAT,72,5,.26,.3);P(24*BAR+2*BEAT,76,4.5,.2,.3)
# reverb
ir_d=seg(2.6);ir=rs.standard_normal(len(ir_d))*np.exp(-ir_d*2.4);ir=lowp(ir,5000);ir/=np.sqrt(np.sum(ir**2))
wl=fftconvolve(pl,ir)[:n];wr=fftconvolve(pr,np.roll(ir,97))[:n]
mus=np.stack([pl*.75+wl*.45,pr*.75+wr*.45],1);mus/=np.max(np.abs(mus))
# ---------------- sfx
sfx=np.zeros(n)
def whoosh(at,dur=.8,g=.3,lo=300,hi=3000):d=seg(dur);put(sfx,bp(rs.standard_normal(len(d)),lo,hi)*np.sin(np.pi*d/dur)**2,at-dur/2,g)
def pop(at,g=.6):d=seg(.15);put(sfx,np.sin(2*np.pi*(400*np.exp(-d*40)+120)*d)*np.exp(-d*30)+bp(rs.standard_normal(len(d)),800,5000)*np.exp(-d*80)*.6,at,g)
def chime(at,g=.25):
    for k,m in enumerate([84,88,91,96]):d=seg(1.2);f=440*2**((m-69)/12);put(sfx,np.sin(2*np.pi*f*d)*np.exp(-d*4),at+k*.06,g)
def yip(at,g=.35,f0=900):d=seg(.16);f=f0+700*np.sin(np.pi*d/.16);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*d/.16)**.5;x+=.3*np.sin(2*np.pi*np.cumsum(f*2)/SR)*np.sin(np.pi*d/.16);put(sfx,bp(x,500,5000),at,g)
def step(at,g=.18):d=seg(.09);put(sfx,bp(rs.standard_normal(len(d)),150,2500)*np.exp(-d*60),at,g)
def creak(at,dur=.6,g=.25):
    d=seg(dur);f=260+90*np.sin(2*np.pi*1.3*d);ph=2*np.pi*np.cumsum(f)/SR;x=np.sign(np.sin(ph))*(np.abs(np.sin(2*np.pi*18*d))**3)*np.sin(np.pi*d/dur);put(sfx,bp(x,300,2500),at,g)
def latch(at,g=.35):d=seg(.08);put(sfx,bp(rs.standard_normal(len(d)),1500,7000)*np.exp(-d*120)+np.sin(2*np.pi*2200*d)*np.exp(-d*90)*.4,at,g)
def thump(at,g=.45):d=seg(.3);put(sfx,np.sin(2*np.pi*(80*np.exp(-d*10)+50)*d)*np.exp(-d*14)+lowp(rs.standard_normal(len(d)),500)*np.exp(-d*30)*.4,at,g)
def heart(at,g=.4):
    for dt,gg in((0,1),(.22,.65)):d=seg(.25);put(sfx,np.sin(2*np.pi*(55*np.exp(-d*10)+38)*d)*np.exp(-d*16),at+dt,g*gg)
def bell(at,g=.3):
    for k in range(2):d=seg(1.0);x=sum(np.sin(2*np.pi*f*d)*np.exp(-d*5)/i for i,f in enumerate((2100,2830,4100),1));put(sfx,x,at+k*.13,g)
def jingle(at,g=.12):
    for k in range(5):d=seg(.25);put(sfx,np.sin(2*np.pi*(3000+rs.random()*900)*d)*np.exp(-d*25),at+k*.07+rs.random()*.03,g*(1-k*.15))
def bloop(at,g=.25):d=seg(.12);put(sfx,np.sin(2*np.pi*np.cumsum(500+2500*d/.12)/SR)*np.sin(np.pi*d/.12),at,g)
def scribble(a,b,g=.06):
    tt=a
    while tt<b:d=seg(.11);put(sfx,bp(rs.standard_normal(len(d)),2000,8000)*np.sin(np.pi*d/.11),tt,g*(.6+.4*rs.random()));tt+=.09+rs.random()*.06
def purr(a,b,g=.07):i,j=int(a*SR),int(b*SR);d=np.arange(j-i)/SR;sfx[i:j]+=lowp(rs.standard_normal(j-i),300)*(.5+.5*np.sin(2*np.pi*24*d))*np.minimum(1,np.minimum(d,(b-a)-d)/.3)*g*8
# events
whoosh(.05,.5,.25,200,2000)
purr(SC['rule']['start']+.1,CUT('rule',1)-.1,.05)
whoosh(CUT('rule',1)+.1,.35,.35,600,6000)
for k in range(3):bloop(CUT('rule',1)+.95+k*.27,.18)
g0=SC['gift']['start'];pop(g0+.62,.6);chime(g0+.65,.18);yip(g0+.95,.35);yip(g0+1.25,.28,1050)
yip(CUT('gift',1)+.4,.25,1000)
for k in range(8):step(SC['seven']['start']+.1+k*.19,.16)
s1=CUT('seven',1);T1=SC['seven']['cut'][2]-SC['seven']['cut'][1]
latch(s1+T1*.5,.35);creak(s1+T1*.5,.6,.25);yip(s1+T1*.42,.3,850)
for k in range(5):step(s1+k*.2+T1*.08,.10)
r0=CUT('clues',1);r1=SC['clues']['end']
thump(r0+.2,.15)
g1=SC['grow']['start'];bell(g1+.1,.2)
scribble(CUT('grow',2)+.05,SC['grow']['end']-.1,.07)
tw=SC['twist']['start']
for k in range(3):heart(41.5+k*1.0,.45)
for k in range(1):pass
y0=SC['years']['start']
for k in range(5):whoosh(y0+k*BEAT,.25,.12,1000,6000)
thump(CUT('last',1)+.95,.35);thump(CUT('last',1)+1.2,.25)
jingle(CUT('end',1)+.8,.1);jingle(CUT('end',1)+3.0,.08)
# ---------------- ambience
amb=np.zeros(n)
def env(pts):return np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def birds(a,b,g=.02,rate=.6):
    tt=a
    while tt<b-.3:
        d=seg(.16);f=2600+900*np.sin(2*np.pi*(8+rs.random()*4)*d)+rs.random()*700;x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*d/.16)
        put(amb,x,tt,g*(.5+rs.random()*.5));tt+=rate*(.4+rs.random())
wind=bp(rs.standard_normal(n),150,900)*(.6+.4*np.sin(2*np.pi*t/5.1))
rainN=bp(rs.standard_normal(n),600,9000)
ya=SC['gift']['start'];
birds(SC['gift']['start'],SC['clues']['start']+2.7,.016)
birds(SC['grow']['start'],CUT('grow',2)-.1,.014)
birds(SC['day']['start'],SC['day']['end']-1.0,.012,.9)
birds(y0,y0+BEAT,.016,.3)
birds(SC['end']['start'],SC['end']['end']-1,.008,1.2)
rainE=env([(0,0),(r0-.05,0),(r0+.1,1),(r1-.05,1),(r1+.05,0),(y0+2*BEAT-.02,0),(y0+2*BEAT,1),(y0+3*BEAT-.02,1),(y0+3*BEAT,0),(D,0)])
amb+=rainN*rainE*.05
windE=env([(0,.3),(SC['truth']['start'],.3),(SC['truth']['start']+.3,.9),(SC['one']['end'],.9),(y0+3*BEAT-.02,.9),(y0+3*BEAT,1.6),(y0+4*BEAT,1.6),(y0+4*BEAT+.02,.4),(SC['end']['start'],.6),(D,.6)])
amb+=wind*windE*.02
# flashback crackle
tt=SC['truth']['start']
while tt<SC['one']['end']:
    if not (SC['one']['start']<tt<CUT('one',1)):d=seg(.02);put(amb,highp(rs.standard_normal(len(d)),3000)*np.exp(-d*250),tt,.05*(.3+rs.random()))
    tt+=.03+rs.random()*.12
# crickets golden/dusk
cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>.3)*(np.sin(2*np.pi*.9*t+np.sin(t))>.2)
amb+=cr*env([(0,0),(y0+4*BEAT,0),(y0+4*BEAT+.02,1),(SC['years']['end'],1),(SC['years']['end']+.1,0),(SC['end']['start'],0),(SC['end']['start']+.5,1),(D,1)])*.006
# ---------------- music gain by beat & duck
mE=env([(0,.9),(SC['day']['start']+3.5,.75),(39.15,.6),(39.35,0),(SC['truth']['start']-.1,0),(SC['truth']['start']+.4,.75),(SC['years']['start'],.95),(SC['years']['end'],1.0),(SC['last']['start']+.2,.7),(SC['end']['start'],.9),(D-4,1.4),(D-1,1.4),(D,0)])
ne=lowp(np.abs(nar),5);ne/=ne.max();duck=1-.45*np.clip(ne*3,0,1)
sfxn=sfx/np.max(np.abs(sfx))*.8
dry=nar+sfxn*.55+amb
mix=dry[:,None]+mus*(mE*duck*.16)[:,None]
mix=mix[:int(D*SR)]
mix[-int(.3*SR):]*=np.linspace(1,0,int(.3*SR))[:,None]
sf.write(f"{E}/mix_raw.wav",mix.astype(np.float32),SR);print('ok',D,np.max(np.abs(mix)))
