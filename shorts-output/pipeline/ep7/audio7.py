import json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve
E='/tmp/claude-0/s/129730652041/scratchpad/studio/ep7'
T=json.load(open(f"{E}/timeline.json"));SR=48000;D=T['total'];n=int(D*SR)+SR;t=np.arange(n)/SR
rs=np.random.default_rng(7);SC={s['id']:s for s in T['scenes']};BEAT=60/72;BAR=4*BEAT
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
    a,sr=sf.read(E+'/'+p['file'][2:])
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
def bar_arp(s,ch,vel=.4,mode='arp',bass=True):
    c=CH[ch]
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
def mel(s,notes,vel=.5):
    tt=s
    for m,l in notes:
        if m:P(tt,m,l*BEAT*1.2,vel,.1)
        tt+=l*BEAT
# score: times in seconds, each chord one bar (3.33s)
st=lambda k:SC[k]['start']
CH['Em']=[40,47,52,55,59,64]
sc=[(0,'Am',.30,'sparse'),(3.33,'F',.32,'sparse'),           # hook: sparse, mysterious
 (6.26,'C',.36,'slow'),(9.6,'G',.38,'slow'),                  # home: warm
 (12.9,'Am',.42,'arp'),(16.2,'F',.43,'arp'),(19.5,'C',.36,'slow'),(22.8,'G',.38,'slow'), # montage
 (26.8,'Am',.33,'slow'),(30.1,'F',.32,'sparse'),(33.4,'C',.32,'sparse'), # desk
 (36.9,'Em',.28,'sparse'),(40.2,'F',.26,'sparse'),             # the day, thinning
 (49.6,'Am',.22,'sparse'),(52.9,'F',.24,'sparse'),(56.2,'C',.27,'sparse'), # talk: barely there
 (58.5,'G',.33,'slow'),(61.8,'Am',.38,'slow'),                 # swell at "You'll miss me"
 (65.75,'F',.46,'arp'),(69.0,'C',.44,'arp'),                    # rest: climax
 (72.3,'G',.40,'arp'),(75.6,'Am',.38,'slow'),                   # years later, hopeful
 (78.9,'F',.36,'slow'),(82.2,'C',.36,'slow'),(85.5,'G',.30,'sparse')]
for at,ch,v,m in sc:bar_arp(at,ch,v,m)
P(0.0,81,3,.3,.2);P(0.0,33,4,.35,-.2)
mel(12.9,[(76,1),(74,1),(72,1),(74,1)],.36);mel(16.2,[(72,1),(69,1),(65,2)],.34)
mel(58.5,[(None,1),(74,1),(71,2)],.26);mel(61.8,[(72,1),(71,1),(69,2)],.3)
mel(65.75,[(77,1),(76,1),(72,2)],.4);mel(69.0,[(76,1),(79,1),(84,2)],.4)
mel(72.3,[(79,1),(74,1),(71,2)],.34);mel(78.9,[(72,2),(69,2)],.3);mel(82.2,[(67,1),(72,1),(76,2)],.3)
P(43.6,64,3,.18,.2);P(43.6,45,3.5,.2,-.2)
P(87.6,48,6,.34,-.2);P(87.6,55,6,.26);P(87.6,64,6,.24,.2);P(87.6+BEAT,72,5,.24,.3);P(87.6+2*BEAT,76,4.5,.2,.3)
# reverb
ir_d=seg(2.8);ir=rs.standard_normal(len(ir_d))*np.exp(-ir_d*2.2);ir=lowp(ir,5000);ir/=np.sqrt(np.sum(ir**2))
wl=fftconvolve(pl,ir)[:n];wr=fftconvolve(pr,np.roll(ir,97))[:n]
mus=np.stack([pl*.72+wl*.5,pr*.72+wr*.5],1);mus/=np.max(np.abs(mus))
# string pad that builds (detuned saws, lowpassed)
def pad(a,b,notes,g):
    d=seg(b-a);x=np.zeros(len(d))
    for m in notes:
        f=440*2**((m-69)/12)
        for dt in(-.15,.15):x+=((2*((f*(1+dt/100)*d)%1)-1))
    x=lowp(x,1400)*np.minimum(1,np.minimum(d,(b-a)-d)/1.2)
    put(pads,x,a,g)
pads=np.zeros(n)
for a,b,ch,g in[(12.9,19.5,'Am',.010),(19.5,26.8,'C',.008),(58.5,65.75,'G',.012),(65.75,72.3,'F',.02),(72.3,78.9,'G',.016),(78.9,90.15,'C',.014)]:pad(a,b,CH[ch][1:4],g)
mus+=np.stack([pads,np.roll(pads,240)],1)

# ---------------- sfx
sfx=np.zeros(n)
def whoosh(at,dur=.8,g=.3,lo=300,hi=3000):d=seg(dur);put(sfx,bp(rs.standard_normal(len(d)),lo,hi)*np.sin(np.pi*d/dur)**2,at-dur/2,g)
def boom(at,g=.6):d=seg(2.5);put(sfx,np.sin(2*np.pi*(45*np.exp(-d*1.5)+32)*d)*np.exp(-d*1.6),at,g)
def yip(at,g=.3,f0=900):d=seg(.16);f=f0+700*np.sin(np.pi*d/.16);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*d/.16)**.5;x+=.3*np.sin(2*np.pi*np.cumsum(f*2)/SR)*np.sin(np.pi*d/.16);put(sfx,bp(x,500,5000),at,g)
def step(at,g=.15,lo=150,hi=2500):d=seg(.09);put(sfx,bp(rs.standard_normal(len(d)),lo,hi)*np.exp(-d*60),at,g)
def steps(a,b,dt,g=.13,lo=150,hi=2500):
    x=a
    while x<b:step(x,g*(.75+.25*rs.random()),lo,hi);x+=dt*(.94+.12*rs.random())
def paws(a,b,dt=.16,g=.06):steps(a,b,dt,g,800,5000)
def creak(at,dur=.6,g=.2):
    d=seg(dur);f=260+90*np.sin(2*np.pi*1.3*d);ph=2*np.pi*np.cumsum(f)/SR;x=np.sign(np.sin(ph))*(np.abs(np.sin(2*np.pi*18*d))**3)*np.sin(np.pi*d/dur);put(sfx,bp(x,300,2500),at,g)
def latch(at,g=.3):d=seg(.08);put(sfx,bp(rs.standard_normal(len(d)),1500,7000)*np.exp(-d*120)+np.sin(2*np.pi*2200*d)*np.exp(-d*90)*.4,at,g)
def thump(at,g=.3):d=seg(.3);put(sfx,np.sin(2*np.pi*(80*np.exp(-d*10)+50)*d)*np.exp(-d*14)+lowp(rs.standard_normal(len(d)),500)*np.exp(-d*30)*.4,at,g)
def bounce(at,g=.25):d=seg(.12);put(sfx,np.sin(2*np.pi*(180*np.exp(-d*20)+90)*d)*np.exp(-d*35),at,g)
def heart(at,g=.35):
    for dt,gg in((0,1),(.22,.65)):d=seg(.25);put(sfx,np.sin(2*np.pi*(55*np.exp(-d*10)+38)*d)*np.exp(-d*16),at+dt,g*gg)
def jingle(at,g=.1):
    for k in range(5):d=seg(.3);put(sfx,np.sin(2*np.pi*(3000+rs.random()*1200)*d)*np.exp(-d*20),at+k*.06+rs.random()*.03,g*(1-k*.15))
def scribble(a,b,g=.05):
    x=a
    while x<b:d=seg(.11);put(sfx,bp(rs.standard_normal(len(d)),2000,8000)*np.sin(np.pi*d/.11),x,g*(.6+.4*rs.random()));x+=.09+rs.random()*.06
def pant(a,b,g=.03):
    x=a
    while x<b:d=seg(.16);put(sfx,bp(rs.standard_normal(len(d)),700,3000)*np.sin(np.pi*d/.16),x,g);x+=.28
def breath(at,g=.05):d=seg(1.4);put(sfx,bp(rs.standard_normal(len(d)),300,1500)*np.sin(np.pi*d/1.4)**2,at,g)
def rustle(at,dur=.8,g=.06):d=seg(dur);put(sfx,bp(rs.standard_normal(len(d)),1500,7000)*np.sin(np.pi*d/dur)*(.6+.4*np.sin(2*np.pi*13*d)),at,g)
# hook
boom(0.0,.5);whoosh(.15,.6,.25,200,2500)
steps(3.7,6.2,.3,.12);paws(3.75,6.2,.15,.05)
# home
h=st('home');yip(h+.5,.28);yip(h+1.0,.24,1050);thump(h+1.25,.12);paws(h+1.3,h+2.4,.11,.05);yip(h+2.5,.3,1000);yip(h+3.9,.22,1100);pant(h+3.3,h+5.2,.025)
# fetch
g=st('grow');whoosh(g+.8,.5,.25,400,4000);bounce(g+1.7,.25);bounce(g+1.95,.16);bounce(g+2.1,.08);paws(g+.9,g+2.2,.1,.06);paws(g+2.3,g+3.8,.1,.06);yip(g+2.25,.22)
# walk (autumn)
steps(g+3.8,g+7.3,.45,.12,200,3000);paws(g+3.8,g+7.3,.22,.04);rustle(g+5,1.2,.05)
# sleep
for k in range(3):breath(g+7.5+k*1.2,.04)
# desk
d0=st('desk');creak(d0+.4,.6,.18);scribble(d0+1.2,d0+4.2,.05);scribble(d0+4.5,d0+7.6,.06);creak(d0+8.0,.5,.12)
# the day
y=st('day');rustle(y+.5,1.5,.05);thump(y+2.6,.1);steps(y+4.3,y+7.9,.5,.11,200,3000);rustle(y+8.0,.8,.04)
heart(y+10.6,.32);heart(y+11.5,.28)
# rest
# years later
L=st('later');steps(L+.1,L+3.2,.42,.12,200,3000);paws(L+.1,L+3.3,.12,.05);yip(L+.9,.22,1150);yip(L+2.1,.2,1200);latch(L+3.05,.28);creak(L+3.15,.7,.16)
jingle(L+4.6,.09);jingle(L+5.9,.07)
e=st('end');jingle(e+6.2,.06)
# ---------------- ambience
amb=np.zeros(n)
def env(pts):return np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
def birds(a,b,g=.02,rate=.6):
    x=a
    while x<b-.3:
        dd=seg(.16);f=2600+900*np.sin(2*np.pi*(8+rs.random()*4)*dd)+rs.random()*700;s_=np.sin(2*np.pi*np.cumsum(f)/SR)*np.sin(np.pi*dd/.16)
        put(amb,s_,x,g*(.5+rs.random()*.5));x+=rate*(.4+rs.random())
birds(.5,st('grow')+7.2,.012,.7);birds(st('later'),st('later')+3.7,.012,.6);birds(y,y+8,.008,1.1)
wind=bp(rs.standard_normal(n),150,900)*(.6+.4*np.sin(2*np.pi*t/5.1))
amb+=wind*env([(0,.4),(y,.5),(y+1,1),(st('rest')+4.6,1),(st('later'),.4),(D,.4)])*.018
cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>.3)*(np.sin(2*np.pi*.9*t+np.sin(t))>.2)
ce=env([(0,0),(g+7.3,0),(g+7.4,1),(d0,1),(d0+.05,0),(st('rest'),0),(st('rest')+1,.6),(st('later'),.6),(st('later')+.05,0),(L+3.7,0),(L+3.8,1),(D,1)])
amb+=cr*ce*.005
# ---------------- mix
mE=env([(0,.9),(y+5,.8),(y+6.5,.35),(y+9.0,0),(st('talk')+.2,0),(st('talk')+.6,.7),(st('rest'),1.1),(st('later'),1.0),(e,.95),(D-3,1.25),(D-.5,1.25),(D,0)])
ne=lowp(np.abs(nar),5);ne/=ne.max();duck=1-.42*np.clip(ne*3,0,1)
sfxn=sfx/np.max(np.abs(sfx))*.8
dry=nar+sfxn*.5+amb
mix=dry[:,None]+mus*(mE*duck*.17)[:,None]
mix=mix[:int(D*SR)]
mix[-int(.4*SR):]*=np.linspace(1,0,int(.4*SR))[:,None]
sf.write(f"{E}/mix_raw.wav",mix.astype(np.float32),SR);print('ok',D,np.max(np.abs(mix)))
