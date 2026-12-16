import json,sys,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
E=sys.argv[1];T=json.load(open(f"{E}/timeline_beat.json"));SR=48000;D=T['total'];n=int(D*SR)+SR;t=np.arange(n)/SR
rs=np.random.default_rng(5);EV=T['ev5'];SC={s['id']:s for s in T['scenes']}
CUT=lambda sc,k:SC[sc]['start']+(SC[sc]['cut'][k] if k else 0)
PH=lambda sc,i:SC[sc]['phr'][i]
lowp=lambda x,f:sosfilt(butter(2,f,btype='low',fs=SR,output='sos'),x)
highp=lambda x,f:sosfilt(butter(2,f,btype='high',fs=SR,output='sos'),x)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],btype='band',fs=SR,output='sos'),x)
def put(buf,x,at,g=1.):
    i=int(at*SR);j=min(len(buf),i+len(x))
    if 0<=i<len(buf):buf[i:j]+=x[:j-i]*g
seg=lambda d:np.arange(int(d*SR))/SR
nar=np.zeros(n)
for p in T['phrases']:
    a,sr=sf.read(p['file']);a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a)
    if p.get('voice')=='d':a=a*1.1
    put(nar,a,p['start'])
sfx=np.zeros(n)
def click(at,g=.5):
    d=seg(.35);x=highp(rs.standard_normal(len(d)),1500)*np.exp(-d*90)*.7+np.sin(2*np.pi*90*d)*np.exp(-d*25)+lowp(rs.standard_normal(len(d)),300)*np.exp(-d*14)*.6;put(sfx,x,at,g)
def lock(at,g=.6):
    for k,dt in enumerate((0,.07,.13)):
        d=seg(.08);x=bp(rs.standard_normal(len(d)),1200,6000)*np.exp(-d*120)+np.sin(2*np.pi*(1800-400*k)*d)*np.exp(-d*80)*.5;put(sfx,x,at+dt,g*(1 if k!=1 else .6))
def knock(at,g=.9):
    d=seg(.35);x=np.sin(2*np.pi*(150*np.exp(-d*30)+95)*d)*np.exp(-d*22)+lowp(rs.standard_normal(len(d)),900)*np.exp(-d*60)*.8
    x=x+np.concatenate([np.zeros(int(.03*SR)),x[:-int(.03*SR)]])*.25;put(sfx,x,at,g)
def creak(at,dur=1.0,g=.35):
    d=seg(dur);f=180+120*np.sin(2*np.pi*.8*d)+40*rs.standard_normal(len(d)).cumsum()/SR*20
    ph=2*np.pi*np.cumsum(f)/SR;x=np.sign(np.sin(ph))*(np.abs(np.sin(2*np.pi*14*d))**3)*np.sin(np.pi*d/dur);put(sfx,bp(x,300,2500),at,g)
def whoosh(at,dur=.8,g=.3,lo=300,hi=3000):
    d=seg(dur);x=bp(rs.standard_normal(len(d)),lo,hi)*np.sin(np.pi*d/dur)**2;put(sfx,x,at-dur/2,g)
def thud(at,g=.5):
    d=seg(.4);x=np.sin(2*np.pi*(70*np.exp(-d*8)+45)*d)*np.exp(-d*12)+lowp(rs.standard_normal(len(d)),400)*np.exp(-d*25)*.5;put(sfx,x,at,g)
def heart(at,g=.5):
    for dt,gg in((0,1),(.2,.7)):
        d=seg(.25);put(sfx,np.sin(2*np.pi*(55*np.exp(-d*10)+38)*d)*np.exp(-d*16),at+dt,g*gg)
def crackle(a,b,g=.25):
    tt=a
    while tt<b:d=seg(.03);put(sfx,highp(rs.standard_normal(len(d)),3000)*np.exp(-d*200),tt,g*(.4+rs.random()));tt+=.02+rs.random()*.09
def piano(at,f=1318.5,g=.35,dur=3.0):
    d=seg(dur);x=sum(np.sin(2*np.pi*f*k*d)*np.exp(-d*(1.2+k))/k**1.5 for k in(1,2,3,4));put(sfx,x*np.minimum(1,d*200),at,g)
def tick(at,g=.25):d=seg(.05);put(sfx,highp(rs.standard_normal(len(d)),2500)*np.exp(-d*150),at,g)
def drone(a,b,g=.12):
    i,j=int(a*SR),int(b*SR);d=np.arange(j-i)/SR;L=b-a;x=(np.sin(2*np.pi*55*d)+.6*np.sin(2*np.pi*82.4*d+np.sin(d))+.4*np.sin(2*np.pi*110.3*d))*np.minimum(1,d/2)*np.minimum(1,(L-d)/1.0)
    sfx[i:j]+=x*g
# ---- events
put(sfx,bp(rs.standard_normal(int(.7*SR)),800,4000)*(np.abs(np.sin(2*np.pi*9*seg(.7)))**6)*np.exp(-seg(.7)*2),.25,.6) # handle rattle
click(SC['recap']['end']-.45,.6)
for k in EV['knocks']:knock(k,1.0)
crackle(CUT('clues',1),CUT('clues',2),.22)
creak(CUT('clues',2)+.2,1.2,.18)
drone(CUT('clues',1),CUT('open',3),.10)
whoosh(CUT('clues',4),.6,.2,200,1500)
lock(EV['lock'],.7);creak(EV['open'],1.4,.45)
tt=CUT('open',3)
while tt<SC['saw']['end']-.3:heart(tt,.5 if tt<SC['flash']['start'] or tt>SC['saw']['start'] else .0);tt+=.95
whoosh(CUT('twin',2),.5,.45,800,5000);thud(CUT('twin',2),.35)
whoosh(CUT('flash',1),1.2,.5,300,4000);put(sfx,np.ones(1),0,0)
f0,f1=CUT('flash',1),SC['flash']['end']
wind=bp(rs.standard_normal(n),200,1400)*(.6+.4*np.sin(2*np.pi*t/3.3))
howl=np.interp(t,[0,f0-.2,f0+.4,f1-.3,f1+.2,D],[0,0,1,1,0,0]);sfx+=wind*howl*.09
b0=CUT('flash',2)+(CUT('flash',3)-CUT('flash',2))*.48
d=seg(2.6);eng=lowp(np.sign(np.sin(2*np.pi*(38+10*d)*d))*.5+rs.standard_normal(len(d))*.3,500)*np.exp(-d*.9);put(sfx,eng,b0,.25)
lock(EV['dlock'],.7);click(EV['sw'],.7);knock(EV['k87'],.9)
piano(EV['ins'],1318.5,.4);piano(EV['ins'],1975.5,.15)
# whole: lamps dying behind the runner (clicks on beats), clock, count
P,B0=T['beat'][1],T['beat'][0];o=T['song_offset']
for k in range(40):
    bt=B0+k*P-o
    if SC['whole']['start']+.1<bt<CUT('whole',3)-.1:click(bt,.28)
for c in EV['count']:click(c+.05,.6)
for k in range(4):put(sfx,bp(rs.standard_normal(int(.06*SR)),2000,6000)*np.exp(-seg(.06)*60),CUT('whole',5)+.3+k*.6,.15)
click(EV['porch'],.7);thud(EV['close']+.7,.7);creak(EV['close'],.7,.3)
for k in range(int((CUT('end',1)-SC['end']['start'])/1.0)):tick(SC['end']['start']+.3+k*1.0,.22)
for sc in ('clues','open','flash','saw','whole','choice','morning','end'):
    d=seg(.5);put(sfx,np.sin(2*np.pi*(45*np.exp(-d*6)+38)*d)*np.exp(-d*9),SC[sc]['start'],.25)
# ---- ambience
m0=SC['morning']['start'];m1=SC['end']['start']
nightE=np.interp(t,[0,m0-.05,m0+.3,m1-.3,m1+.1,D],[1,1,0,0,1,1]);dayE=1-nightE
cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>.3)*(np.sin(2*np.pi*.9*t+np.sin(t))>.2)*.018
nw=bp(rs.standard_normal(n),120,600)*(.6+.4*np.sin(2*np.pi*t/6))*.05
amb=(cr+nw)*nightE
birds=np.zeros(n);tt=m0+.8
while tt<m1-.5:
    d=seg(.18);f=2600+900*np.sin(2*np.pi*9*d)+rs.random()*600;x=np.sin(2*np.pi*np.cumsum(np.full(len(d),1.0))*f/SR)*np.sin(np.pi*d/.18);put(birds,x,tt,.025);tt+=.4+rs.random()*1.0
amb+=birds+nw*dayE*.8
# ---- music: on/off by story beat
nn=lambda x,pk:x/np.max(np.abs(x))*pk
nar=nn(nar,.9);env=lowp(np.abs(nar),6);env/=env.max()
song,ssr=sf.read('/tmp/claude-0/s/129730652041/scratchpad/ref3/song_ext2.wav')
oo=int(o*SR);song=song[oo:oo+n];song=np.pad(song,((0,max(0,n-len(song))),(0,0)));song/=np.sqrt(np.mean(song[:int(D*SR)]**2))
k1=CUT('knock',1);c0=SC['clues']['start'];oc=CUT('open',3);fl=SC['flash']['start'];fe=SC['flash']['end'];w0=SC['whole']['start'];mo=SC['morning']['start'];e0=SC['end']['start']
pts=[(0,1),(k1-.1,1),(k1+.3,0),(c0+1.0,0),(c0+2.5,.75),(oc-.2,.75),(oc+.1,0),(fl+.3,0),(fl+1.5,.45),(fe-.6,.45),(fe,0),(w0-.2,0),(w0+.4,.85),(SC['choice']['start'],1),(mo-.3,1),(mo+.3,0),(e0-.2,0),(e0+.8,1),(D-2.2,1),(D,0)]
gain=np.interp(t,[p[0] for p in pts],[p[1] for p in pts])
duck=1-.5*np.clip(env*3,0,1)
bg=song*(duck*gain*.085)[:,None]
dry=nar+nn(sfx,.85)*.6+amb
mix=(dry[:,None]+bg)[:int(D*SR)];sf.write(f"{E}/mix_raw.wav",mix.astype(np.float32),SR);print('ok',D)
