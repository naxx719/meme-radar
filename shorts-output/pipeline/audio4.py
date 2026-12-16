import json,sys,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
E=sys.argv[1];T=json.load(open(f"{E}/timeline_beat.json"));SR=48000;D=T['total'];n=int(D*SR)+SR;t=np.arange(n)/SR
rs=np.random.default_rng(4);EV=T['ev'];SC={s['id']:s for s in T['scenes']}
CUT=lambda sc,k:SC[sc]['start']+(SC[sc]['cut'][k] if k else 0)
lowp=lambda x,f:sosfilt(butter(2,f,btype='low',fs=SR,output='sos'),x)
highp=lambda x,f:sosfilt(butter(2,f,btype='high',fs=SR,output='sos'),x)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],btype='band',fs=SR,output='sos'),x)
def put(buf,x,at,g=1.):
    i=int(at*SR);j=min(len(buf),i+len(x))
    if 0<=i<len(buf):buf[i:j]+=x[:j-i]*g
seg=lambda d:np.arange(int(d*SR))/SR
# narration
nar=np.zeros(n)
for p in T['phrases']:
    a,sr=sf.read(p['file']);a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a)
    if p.get('dale'):a=a*1.1
    put(nar,a,p['start'])
sfx=np.zeros(n)
def click(at,g=.5):
    d=seg(.35);x=highp(rs.standard_normal(len(d)),1500)*np.exp(-d*90)*.7+np.sin(2*np.pi*90*d)*np.exp(-d*25)+lowp(rs.standard_normal(len(d)),300)*np.exp(-d*14)*.6;put(sfx,x,at,g)
def buzz(at,dur,g=.3):
    d=seg(dur);x=(np.sign(np.sin(2*np.pi*120*d))*.5+np.sin(2*np.pi*240*d))*np.exp(-d*1.5)*(rs.random(len(d))>.15);put(sfx,lowp(x,2500),at,g)
def creak(at,dur=1.0,g=.35):
    d=seg(dur);f=180+120*np.sin(2*np.pi*.8*d)+40*rs.standard_normal(len(d)).cumsum()/SR*20
    ph=2*np.pi*np.cumsum(f)/SR;x=np.sign(np.sin(ph))*(np.abs(np.sin(2*np.pi*14*d))**3)*np.sin(np.pi*d/dur);put(sfx,bp(x,300,2500),at,g)
def rustle(at,dur=.6,g=.3):
    d=seg(dur);x=bp(rs.standard_normal(len(d)),1500,7000)*(np.abs(np.sin(2*np.pi*7*d))**2)*np.sin(np.pi*d/dur);put(sfx,x,at,g)
def whoosh(at,dur=.8,g=.3,lo=300,hi=3000):
    d=seg(dur);x=bp(rs.standard_normal(len(d)),lo,hi)*np.sin(np.pi*d/dur)**2;put(sfx,x,at-dur/2,g)
def boom(at,g=.6):
    d=seg(2.2);x=np.sin(2*np.pi*(38+30*np.exp(-d*5))*d)*np.exp(-d*1.8)+lowp(rs.standard_normal(len(d)),180)*np.exp(-d*3)*.5;put(sfx,x,at,g)
def swell(at,dur,g=.25):
    d=seg(dur);f=220*2**(d/dur*1.5);x=sum(np.sin(2*np.pi*f*k*np.cumsum(np.ones(len(d)))/SR)/k for k in(1,2,3))*(d/dur)**2;put(sfx,x*np.exp(-np.maximum(0,d-dur+.15)*30),at,g)
def thud(at,g=.5):
    d=seg(.4);x=np.sin(2*np.pi*(70*np.exp(-d*8)+45)*d)*np.exp(-d*12)+lowp(rs.standard_normal(len(d)),400)*np.exp(-d*25)*.5;put(sfx,x,at,g)
def step(at,g):d=seg(.12);put(sfx,lowp(rs.standard_normal(len(d)),900)*np.exp(-d*45)+np.sin(2*np.pi*70*d)*np.exp(-d*40)*.6,at,g)
# --- events
put(sfx,bp(rs.standard_normal(int(.7*SR)),800,4000)*(np.abs(np.sin(2*np.pi*9*seg(.7)))**6)*np.exp(-seg(.7)*2),.25,.6)  # door rattle recap
b=CUT('dark',2)+.35
for k,on in enumerate([0,1,0,0,1,0,1,1,0,1]):
    if on and (k==0 or not [0,1,0,0,1,0,1,1,0,1][k-1]):click(b+k/11,.22);buzz(b+k/11,.12,.18)
buzz(b+.9,1.6,.12)
creak(SC['dale']['start']+.45,1.1,.4)
rustle(CUT('inside',3)-.05,.6,.35)
click(CUT('truth',1)+1.1,.6)
whoosh(EV['face'],.9,.45,200,2500)
swell(CUT('truth',4),1.6,.18)
click(CUT('stare',4)-.55,.75)
thud(EV['mine'],.9);boom(EV['mine'],.35)
rustle(CUT('stare',2)-.05,.6,.35)
rustle(CUT('twist',4)-.05,.6,.35)
tt=CUT('twist',3)
while tt<CUT('twist',4)-.1:d=seg(.09);put(sfx,bp(rs.standard_normal(len(d)),2000,6000)*np.sin(np.pi*d/.09),tt,.12);tt+=.13+.05*rs.random()
e0=SC['end']['start'];thud(e0+.5,.8);creak(e0+.1,.5,.3)
for k in range(5):step(e0+.55+k*.2,.3)
swell(CUT('end',1)+.2,CUT('end',2)-CUT('end',1)-.2,.28)
click(CUT('end',4)+.2,.6);buzz(CUT('end',4)+.25,1.2,.12)
flash_t=CUT('end',5)+(SC['end']['end']-CUT('end',5))-1.0
boom(flash_t,.9);whoosh(flash_t,.5,.35,1000,6000)
for sc in T['scenes'][1:]:
    d=seg(.5);put(sfx,np.sin(2*np.pi*(45*np.exp(-d*6)+38)*d)*np.exp(-d*9),sc['start'],.3)
# --- ambience: night crickets/wind until end scene; dawn birds after
dawn0=SC['end']['start']
nightE=np.interp(t,[0,dawn0-.05,dawn0+.3,D],[1,1,0,0]);dayE=1-nightE
cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>.3)*(np.sin(2*np.pi*.9*t+np.sin(t))>.2)*.02
wind=bp(rs.standard_normal(n),120,600)*(.6+.4*np.sin(2*np.pi*t/6))*.05
amb=(cr+wind)*nightE
birds=np.zeros(n);tt=dawn0+.6
while tt<D-2.5:
    d=seg(.18);f=2600+900*np.sin(2*np.pi*9*d)+rs.random()*600;x=np.sin(2*np.pi*np.cumsum(np.full(len(d),1.0))*f/SR)*np.sin(np.pi*d/.18);put(birds,x,tt,.03);tt+=.35+rs.random()*.9
amb+=birds+wind*dayE*.5
# room scenes: quieter crickets (inside)
for sid in('inside','twist'):
    s=SC[sid];m=(t>=s['start'])&(t<s['end']);amb[m]*=.35
# --- music
nn=lambda x,pk:x/np.max(np.abs(x))*pk
nar=nn(nar,.9);env=lowp(np.abs(nar),6);env/=env.max()
song,ssr=sf.read('/tmp/claude-0/s/129730652041/scratchpad/ref3/song_ext.wav')
song=np.stack([np.interp(np.arange(int(len(song)*ssr/ssr*SR/ssr))*ssr/SR,np.arange(len(song)),song[:,c]) for c in range(2)],1) if ssr!=SR else song
o=int(T['song_offset']*SR);song=song[o:o+n];song=np.pad(song,((0,max(0,n-len(song))),(0,0)));song/=np.sqrt(np.mean(song[:int(D*SR)]**2))
dip=np.ones(n)
for at,dd in((EV['mine'],1.2),(flash_t,1.4)):
    dip=np.minimum(dip,np.interp(t,[0,at-.05,at,at+dd*.6,at+dd,D+9],[1,1,.3,.3,1,1]))
fade=np.interp(t,[0,D-1.6,D],[1,1,0])
duck=1-.5*np.clip(env*3,0,1)
bg=song*(duck*dip*fade*.085)[:,None]
dry=nar+nn(sfx,.85)*.6+amb
mix=(dry[:,None]+bg)[:int(D*SR)];sf.write(f"{E}/mix_raw.wav",mix.astype(np.float32),SR);print('ok',D)
