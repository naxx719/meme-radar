import json,sys,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
E=sys.argv[1];T=json.load(open(f"{E}/timeline.json"));SR=48000;D=T['total'];n=int(D*SR)+SR;t=np.arange(n)/SR
rs=np.random.default_rng(9);R='/tmp/claude-0/s/129730652041/scratchpad/ref2';EV=T['ev'];SC={s['id']:s for s in T['scenes']};P={f"{p['scene']}_{p['i']}":p for p in T['phrases']}
lowp=lambda x,f:sosfilt(butter(2,f,btype='low',fs=SR,output='sos'),x)
highp=lambda x,f:sosfilt(butter(2,f,btype='high',fs=SR,output='sos'),x)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],btype='band',fs=SR,output='sos'),x)
def put(buf,x,at,g=1.):
    i=int(at*SR);j=min(len(buf),i+len(x))
    if 0<=i<len(buf):buf[i:j]+=x[:j-i]*g
def seg(d):return np.arange(int(d*SR))/SR
out_t=P['voice_2']['end']+.25
# ---- narration (voice_2 muffled + echo)
nar=np.zeros(n)
for p in T['phrases']:
    a,sr=sf.read(p['file']);a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a)
    if p['scene']=='voice' and p['i']==2:
        a=lowp(a,1800)*1.3;rev=np.zeros(len(a)+int(1.2*SR))
        for dly,g in[(0,1),(.09,.45),(.17,.3),(.29,.2),(.41,.12)]:rev[int(dly*SR):int(dly*SR)+len(a)]+=a*g
        a=rev
    put(nar,a,p['start'])
# ---- music
mus=np.zeros(n)
def saw(f):return 2*((t*f)%1)-1
dr=lowp(sum(saw(f*(1+d)) for f in(27.5,41.2,55.0) for d in(-.003,.004))/6,200)
tension=np.interp(t,[0,EV['hook_1'],EV['rule_0'],EV['dale_0'],EV['bus_0'],EV['start_0'],EV['run_0'],EV['run_5'],EV['door_1'],EV['voice_2'],out_t,out_t+.05,D],
                     [.4,.6,.35,.45,.4,.7,.95,1,.6,.8,.9,0,0])
mus+=dr*(.3+.7*tension)
# music box theme (C minor-ish), slower in calm parts
mb=[523.25,622.25,783.99,739.99,622.25,523.25,466.16,493.88]
k=0;tt=0.3
while tt<out_t-.3:
    calm=not(EV['start_0']-.5<tt<EV['door_0'])
    if calm:
        f=mb[k%len(mb)];d=seg(1.6);x=(np.sin(2*np.pi*f*d)+.4*np.sin(2*np.pi*f*2.76*d)+.2*np.sin(2*np.pi*f*5.4*d))*np.exp(-d*3.2)
        k+=1
    tt+=.62 if calm else .2
# pulse ostinato during chase
st=60/132/2;tt=EV['start_1']
while tt<EV['door_0']:
    d=seg(.18);f=[110.0,110.0,130.81,110.0][int(tt/st)%4];x=np.sign(np.sin(2*np.pi*f*d))*np.exp(-d*16)
    put(mus,lowp(x,1600),tt,.16);tt+=st
# heartbeat
tt=EV['run_0']
while tt<EV['voice_2']:
    for o,g in((0,1),(.2,.6)):d=seg(.3);put(mus,np.sin(2*np.pi*(52*np.exp(-d*9)+36)*d)*np.exp(-d*10),tt+o,.55*g)
    tt+=60/(140 if tt<EV['door_0'] else 95)
# ---- sfx
sfx=np.zeros(n)
def click(at,g=.5):
    d=seg(.35);x=highp(rs.standard_normal(len(d)),1500)*np.exp(-d*90)*.7+np.sin(2*np.pi*90*d)*np.exp(-d*25)+lowp(rs.standard_normal(len(d)),300)*np.exp(-d*14)*.6
    put(sfx,x,at,g)
lampsL=[40-18*k for k in range(14)];lampsR=[49-18*k for k in range(14)];LZ=sorted([z for z in lampsL+lampsR if z<=41])
# hook sweep
t1,td=P['hook_1']['start'],EV['hook_does']
for z in LZ:
    if z>=-200:click(t1+(z+200)/260*(td-t1),.12+.25*(z>0))
click(td+.05,.6)
for c in EV['rule_clicks']:click(c,.55)
for c in EV['start_clicks']:click(c,.7)
# start sweep (far, quiet)
a,b=P['start_1']['start']-.12,P['start_2']['start']-.12
for z in LZ:
    if -200<=z<-86:click(a+(z+200)/114*(b-a),.08)
# run keyframes (mirror page)
K=[[EV['run_0'],-55],[EV['run_1'],-50],[EV['run_2'],13.6],[EV['run_3'],22.6],[EV['run_4'],24],[EV['run_5'],31.5]]
ks=[k[0] for k in K];fs=[k[1] for k in K]
for z in LZ:
    if -55<z<31.5:
        tz=np.interp(z,fs,ks);click(tz,.3+.3*(z>0))
click(out_t,.9)
# bus: engine pulling away
b0=SC['bus']['start'];d=seg(4.5);eng=(lowp(saw(1)[:len(d)]*0+np.sign(np.sin(2*np.pi*(38+6*d)*d)),400)+lowp(rs.standard_normal(len(d)),250)*.6)*np.exp(-d*.7)*np.clip(d*8,0,1)
put(sfx,eng,b0+.1,.28)
# footsteps
def step(at,g):d=seg(.12);put(sfx,lowp(rs.standard_normal(len(d)),900)*np.exp(-d*45)+np.sin(2*np.pi*70*d)*np.exp(-d*40)*.6,at,g)
tt=P['bus_3']['start']-.1
while tt<P['start_2']['start']-.1:step(tt,.22);tt+=60/115
tt=EV['run_0']
while tt<EV['run_5']-.2:step(tt,.3+.03*rs.standard_normal());tt+=60/210
tt=b0+.05
while tt<b0+1.2:step(tt,.22);tt+=60/200
# door rattle
lk=P['door_1']['start']-.1;d=seg(.7);r=bp(rs.standard_normal(len(d)),800,4000)*(np.abs(np.sin(2*np.pi*9*d))**6)*np.exp(-d*2)
put(sfx,r,lk,.9);click(lk,.25)
# whoosh into 1987 and back
for at in(P['dale_1']['start']-.12,P['dale_2']['start']-.12):
    d=seg(.7);x=bp(rs.standard_normal(len(d)),400,3000)*np.sin(np.pi*d/.7)**2;put(sfx,x,at-.35,.25)
# ---- ambience: crickets + lamp hum, off after final click
amb=np.zeros(n)
cr=np.sin(2*np.pi*4300*t)*(np.sin(2*np.pi*28*t)>.3)*(np.sin(2*np.pi*.9*t+np.sin(t))>.2)*.02
hum=(np.sin(2*np.pi*120*t)*.6+np.sin(2*np.pi*240*t)*.3)*.006
wind=bp(rs.standard_normal(n),120,600)*(.6+.4*np.sin(2*np.pi*t/6))*.05
amb=(cr+hum+wind)*np.interp(t,[0,out_t,out_t+.02,D],[1,1,0,0])
# CTA sting
d=seg(2.5);sting=sum(np.sin(2*np.pi*f*d) for f in(261.63,311.13,369.99))*np.exp(-d*1.5)/3;put(mus,sting,P['cta_0']['start']-.05,.25)
# ---- mix
nn=lambda x,pk:x/np.max(np.abs(x))*pk
nar=nn(nar,.9);env=lowp(np.abs(nar),6);env/=env.max();duck=1-.4*np.clip(env*3,0,1)
def load(fn):
    a,sr=sf.read(fn);a=a.mean(1) if a.ndim>1 else a
    a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a);return a[int(.15*SR):len(a)-int(.35*SR)]
def looped(x,total,xfs=.12):
    # pick loop length whose start best matches the clip start (seamless repeat), then crossfade
    w=int(.25*SR);ref=lowp(x[:w],2000);best=None
    for L in range(len(x)-int(2.5*SR),len(x)-int(xfs*SR)-w,int(.005*SR)):
        c=np.dot(ref,lowp(x[L:L+w],2000))/(np.linalg.norm(ref)*np.linalg.norm(lowp(x[L:L+w],2000))+1e-9)
        if best is None or c>best[0]:best=(c,L)
    L=best[1];xf=int(xfs*SR);out=np.zeros(int(total*SR)+len(x));pos=0;fade=np.linspace(0,1,xf)
    while pos<len(out)-len(x):
        seg_=x[:L+xf].copy();seg_[:xf]*=fade if pos>0 else 1;seg_[-xf:]*=fade[::-1]
        out[pos:pos+len(seg_)]+=seg_;pos+=L
    return out[:int(total*SR)],best[0]
calm,c1=looped(load(R+'/r1/audio.wav'),n/SR);scary,c2=looped(load(R+'/sep/audio_(Instrumental)_UVR-MDX-NET-Inst_HQ_3.flac'),n/SR,.7)
calm=np.pad(calm,(0,max(0,n-len(calm))))[:n];scary=np.pad(scary,(0,max(0,n-len(scary))))[:n]
rms=lambda x:np.sqrt(np.mean(x**2));calm/=rms(calm);scary/=rms(scary)
sw=EV['start_0']
cenv=np.interp(t,[0,sw-.25,sw-.02,D],[1,1,0,0]);senv=np.interp(t,[0,sw-.02,sw+.12,out_t-.05,out_t,out_t+.6,out_t+1.1,D],[0,0,1,1,0,0,.8,.8])
duck2=1-.5*np.clip(env*3,0,1)
bg=(calm*cenv*1.0+scary*senv*1.15)*duck2*.085
print('loop match',round(c1,2),round(c2,2))
mix=nar+bg+nn(sfx,.85)*.6+amb*1.0
mix=mix[:int(D*SR)];sf.write(f"{E}/mix_raw.wav",np.stack([mix,mix],1).astype(np.float32),SR);print('ok',D)
