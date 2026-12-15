import json,sys,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt
E=sys.argv[1];T=json.load(open(f"{E}/timeline.json"));SR=48000;D=T['total'];n=int(D*SR)+SR;t=np.arange(n)/SR
rs=np.random.default_rng(13);EV=T['ev'];SC={s['id']:s for s in T['scenes']};P={f"{p['scene']}_{p['i']}":p for p in T['phrases']}
lowp=lambda x,f:sosfilt(butter(2,f,btype='low',fs=SR,output='sos'),x)
highp=lambda x,f:sosfilt(butter(2,f,btype='high',fs=SR,output='sos'),x)
bp=lambda x,a,b:sosfilt(butter(2,[a,b],btype='band',fs=SR,output='sos'),x)
def put(buf,x,at,g=1.):
    i=int(at*SR);j=min(len(buf),i+len(x))
    if 0<=i<len(buf):buf[i:j]+=x[:j-i]*g
seg=lambda d:np.arange(int(d*SR))/SR
nar=np.zeros(n)
for p in T['phrases']:
    a,sr=sf.read(p['file']);a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a);put(nar,a,p['start'])
BO,SB,G=EV['blackout'],EV['sun_back'],EV['gone']
# music
mus=np.zeros(n);saw=lambda f:2*((t*f)%1)-1
I=np.interp(t,[0,BO-.2,BO,BO+.3,EV['lights_0'],EV['frost_0'],SB-.5,SB,SB+3,EV['twist_1'],EV['twist_3'],G,D-.3,D],[.5,.7,.9,.45,.5,.6,.85,1,.6,.55,.7,.9,.8,0])
dr=lowp(sum(saw(f*(1+d)) for f in(27.5,41.2,55.0) for d in(-.003,.004))/6,240);mus+=dr*(.3+.7*I)
ch=[(146.83,174.61,220.0),(116.54,146.83,174.61),(98.0,116.54,146.83),(110.0,138.59,164.81)];L=4.2;pad=np.zeros(n)
for k in range(int(D/L)+1):
    m=(t>=k*L)&(t<(k+1)*L+.6);x=sum(np.sin(2*np.pi*f*(1+d)*t) for f in ch[k%4] for d in(-.004,.004))
    e=np.clip((t-k*L)/1.2,0,1)*np.clip(((k+1)*L+.6-t)/1.2,0,1);pad+=x*e*m
pass
# music box in the calm day / morning-after
mb=[587.33,698.46,880.0,830.61,698.46,587.33,523.25,554.37];k=0;tt=.3
while tt<D-.5:
    if tt<BO-.3 or EV['twist_0']<tt<EV['twist_3']:
        k+=1
    tt+=.6
# ostinato in tension
st=60/108/2;tt=0
while tt<D-.4:
    if (BO+3<tt<SB-.3) or (EV['twist_3']<tt<D-.4):
        d=seg(.2);f=[110.0,110.0,130.81,110.0,164.81,110.0,130.81,98.0][int(tt/st)%8];put(mus,lowp(np.sign(np.sin(2*np.pi*f*d))*np.exp(-d*15),1600),tt,.12)
    tt+=st
# sfx
sfx=np.zeros(n)
def impact(at,g=1.,dur=3.):
    d=seg(dur);x=np.sin(2*np.pi*(80*np.exp(-d*5)+28)*d)*np.exp(-d*1.6)+lowp(rs.standard_normal(len(d)),900)*np.exp(-d*5)*.8;put(sfx,x,at,g)
def riser(at,dur,g):
    d=seg(dur);x=rs.standard_normal(len(d));o=np.zeros(len(d));nb=24
    for b in range(nb):s0,s1=b*len(d)//nb,(b+1)*len(d)//nb;f=300*2**(b/nb*4);o[s0:s1]=bp(x,f,min(f*1.6,20000))[s0:s1]
    put(sfx,o*(d/dur)**2,at-dur,g)
def tick(at,g=.2,f=2400):d=seg(.05);put(sfx,np.sin(2*np.pi*f*d)*np.exp(-d*120),at,g)
def whoosh(at,dur=.6,g=.2):d=seg(dur);x=bp(rs.standard_normal(len(d)),400,4000)*np.sin(np.pi*d/dur)**2;put(sfx,x,at-dur*.6,g)
def click(at,g=.4):d=seg(.3);put(sfx,highp(rs.standard_normal(len(d)),1500)*np.exp(-d*90)*.7+np.sin(2*np.pi*90*d)*np.exp(-d*25),at,g)
for s in T['scenes'][1:]:whoosh(s['start'],.6,.18)
for k in range(5):tick(P['noon_1']['start']-.5+k*.5,.12)
riser(BO,2.0,.2);impact(BO,1.1,3.5)
put(sfx,np.sin(2*np.pi*(900*np.exp(-seg(1.2)*2))*seg(1.2))*np.exp(-seg(1.2)*2.5),EV['moon_off'],.06)
lo=EV['lamps_on']
for k in range(14):click(lo+k*.065,.12+.1*rs.random())
for k in range(4):d=seg(.4);put(sfx,lowp(rs.standard_normal(len(d)),600)*np.exp(-d*18)+np.sin(2*np.pi*60*d)*np.exp(-d*15),P['lights_1']['start']+.3+k*.55+rs.random()*.2,.35)
ds=P['lights_2']['start']-.12
for k in range(int((SC['lights']['end']-ds)*1.4)):tick(ds+1.0+k/1.4,.1,1800)
tw=P['twist_1']['start']-.12
for k in range(int(P['twist_3']['start']-tw)):tick(tw+k,.12,1800)
riser(SB,2.5,.25);impact(SB,.9,3.0)
whoosh(P['twist_3']['start'],1.0,.25);impact(G,.7,2.0);impact(D-.3,.9,.3)
# ambience
amb=np.zeros(n)
day=np.interp(t,[0,BO-.01,BO,SB,SB+.01,D-.3,D-.29,D],[1,1,0,0,1,1,0,0])
amb+=lowp(rs.standard_normal(n),500)*.04*day
for a,b in[(.2,BO-.3),(EV['twist_0'],EV['twist_3'])]:
    tt=a
    while tt<b-.3:
        d=seg(.12);f0=3200+rs.random()*1500
        for c in range(rs.integers(2,5)):put(amb,np.sin(2*np.pi*(f0+1200*np.sin(np.pi*d/.12))*d)*np.sin(np.pi*d/.12)**2,tt+c*.14,.05)
        tt+=.6+rs.random()*1.1
wind=bp(rs.standard_normal(n),150,800)*(.6+.4*np.sin(2*np.pi*t/5.3))*.1*np.interp(t,[0,SC['frost']['start'],SC['frost']['start']+1,SB,SB+1,D],[0,0,1,1,0,0])
amb+=wind+(np.sin(2*np.pi*120*t)*.006)*np.interp(t,[0,lo,lo+.5,SB,SB+.01,D],[0,0,1,1,0,0])
nn=lambda x,pk:x/np.max(np.abs(x))*pk
nar=nn(nar,.9);env=lowp(np.abs(nar),6);env/=env.max();duck=1-.42*np.clip(env*3,0,1)
import sys as _s;_s.path.insert(0,'/tmp/claude-0/s/129730652041/scratchpad/studio');from theme import theme
th=theme(n/SR)[:n];th=np.pad(th,(0,n-len(th)))
thenv=np.interp(t,[0,BO-.05,BO,BO+2,BO+3,SB-.3,SB,EV['twist_3']-.2,EV['twist_3'],G-.05,G,G+.6,D-.32,D-.3,D],[1,1,0,0,.35,.35,1,1,.4,.4,0,.6,.6,0,0])
duck2=1-.55*np.clip(env*3,0,1)
mix=nar+nn(th,.5)*thenv*duck2*.5+nn(mus,.5)*duck*.6+nn(sfx,.85)*.55+amb
mix=mix[:int(D*SR)];sf.write(f"{E}/mix_raw.wav",np.stack([mix,mix],1).astype(np.float32),SR);print('ok',D)
