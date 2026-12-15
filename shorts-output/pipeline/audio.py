import json,sys,numpy as np,soundfile as sf
W=sys.argv[1];T=json.load(open(f"{W}/timeline.json"));SR=48000;D=T['total'];n=int(D*SR)+SR
rs=np.random.default_rng(5)
P={f"{p['scene']}_{p['i']}":p for p in T['phrases']};SC={s['id']:s for s in T['scenes']}
t=np.arange(n)/SR
def env(a,d,s_len,r):  # simple ADSR-ish
    x=np.concatenate([np.linspace(0,1,int(a*SR)+1),np.exp(-np.arange(int(d*SR))/SR/max(d,1e-3)*3)*0+np.linspace(1,.7,int(d*SR)),np.full(int(s_len*SR),.7),np.linspace(.7,0,int(r*SR)+1)]);return x
def put(buf,x,at,g=1.):
    i=int(at*SR);j=min(len(buf),i+len(x));
    if i<len(buf): buf[i:j]+=x[:j-i]*g
def lp(x,a): # one-pole lowpass
    y=np.empty_like(x);acc=0.
    from scipy.signal import lfilter
    return lfilter([1-a],[1,-a],x)
try:
    import scipy
except: import subprocess;subprocess.run([sys.executable,'-m','pip','install','-q','scipy'])
from scipy.signal import lfilter,butter,sosfilt
def bp(x,lo,hi,o=2): return sosfilt(butter(o,[lo,hi],btype='band',fs=SR,output='sos'),x)
def lowp(x,f,o=2): return sosfilt(butter(o,f,btype='low',fs=SR,output='sos'),x)
def highp(x,f,o=2): return sosfilt(butter(o,f,btype='high',fs=SR,output='sos'),x)
# ---------------- NARRATION
nar=np.zeros(n)
for p in T['phrases']:
    a,sr=sf.read(p['file']);
    a=np.interp(np.arange(int(len(a)*SR/sr))*sr/SR,np.arange(len(a)),a)
    put(nar,a,p['start'])
# ---------------- MUSIC (D minor)
mus=np.zeros(n)
blackout=T.get('blackout',P['black_1']['start']+.62)
turn=SC['turn']['start'];twist=SC['twist']['start'];cta=SC['cta']['start']
def intensity(tt):  # tension curve 0..1
    k=np.interp(tt,[0,1.1,1.3,4,10,15,blackout,blackout+.1,27,36,46,52,58,63,turn+.3,twist,70,75,D-.3,D],
                   [.5,.8,.35,.4,.45,.6,.8,.5,.55,.65,.75,.7,.8,.85,.15,.35,.55,.7,.75,0])
    return k
I=intensity(t)
def saw(f,ph=0):return 2*((t*f+ph)%1)-1
# drone: D1/D2 + fifth, detuned saws lowpassed
dr=sum(saw(f*(1+d))for f in (36.71,73.42,110.0)for d in(-.003,0,.004))/9
dr=lowp(dr,260)*(.55+.45*np.sin(2*np.pi*t/9))
mus+=dr*.9*(.4+.6*I)
# pad chords cycling Dm - Bb - Gm - A (every 4.8s)
ch=[(146.83,174.61,220.0),(116.54,146.83,174.61),(98.0,116.54,146.83),(110.0,138.59,164.81)]
pad=np.zeros(n);L=4.8
for k in range(int(D/L)+1):
    seg=(t>=k*L)&(t<(k+1)*L+.6);x=np.zeros(n)
    for f in ch[k%4]:
        for d in (-.004,.004): x+=np.sin(2*np.pi*f*(1+d)*t+np.sin(2*np.pi*.3*t)*.4)
    e=np.clip((t-k*L)/1.2,0,1)*np.clip(((k+1)*L+.6-t)/1.2,0,1);pad+=x*e*seg
mus+=lowp(pad,1400)*.07*(.3+.7*I)
# pulse ostinato (8ths at 100bpm) on D3/F3 only in tension regions
bpm=100;st=60/bpm/2;pul=np.zeros(n)
notes=[146.83,146.83,174.61,146.83,220.0,146.83,174.61,130.81]
for k in range(int(D/st)):
    tt=k*st
    if not((4.2<tt<blackout-.2) or (blackout+3<tt<turn-.2) or (twist+4<tt<D-.5)):continue
    m=int(.22*SR);tn=np.arange(m)/SR;f=notes[k%8]
    x=(np.sign(np.sin(2*np.pi*f*tn))*.5+np.sin(2*np.pi*f*2*tn)*.3)*np.exp(-tn*14)
    put(pul,lowp(x,1800+1500*float(intensity(tt))),tt,.18*float(intensity(tt))**1.5)
mus+=pul
# heartbeat-like kick at tension sections
for k in range(int(D/(60/72))):
    tt=k*60/72+.3
    if not((SC['frost']['start']<tt<turn-.3) or (SC['black']['start']<tt<blackout-.1)):continue
    for o,g in((0,1),(.22,.6)):
        m=int(.35*SR);tn=np.arange(m)/SR;x=np.sin(2*np.pi*(55*np.exp(-tn*9)+38)*tn)*np.exp(-tn*9);put(mus,x,tt+o,.5*g)
# twist: high piano-ish notes (bell tones)
mel=[(0,587.33),(1.2,523.25),(2.4,440.0),(3.6,392.0),(5.2,440.0),(6.4,349.23),(7.6,293.66)]
for o,f in mel:
    m=int(2.5*SR);tn=np.arange(m)/SR;x=(np.sin(2*np.pi*f*tn)+.35*np.sin(2*np.pi*f*2.01*tn)+.12*np.sin(2*np.pi*f*3.02*tn))*np.exp(-tn*2.2)
    put(mus,x,twist+.2+o,.09)
# ---------------- SFX
sfx=np.zeros(n)
def impact(at,g=1.,long=2.5):
    m=int(long*SR);tn=np.arange(m)/SR
    sub=np.sin(2*np.pi*(80*np.exp(-tn*5)+28)*tn)*np.exp(-tn*1.6)
    nz=lowp(rs.standard_normal(m),900)*np.exp(-tn*5)*.8
    crack=highp(rs.standard_normal(m),2000)*np.exp(-tn*30)*.25
    put(sfx,(sub+nz+crack),at,g)
def whoosh(at,dur=.7,g=.35,up=True):
    m=int(dur*SR);tn=np.arange(m)/SR;x=rs.standard_normal(m);e=np.sin(np.pi*tn/dur)**2
    # sweep via mixing two bands crossfaded
    lo=bp(x,300,1200);hi=bp(x,1500,6000);k=tn/dur if up else 1-tn/dur
    put(sfx,(lo*(1-k)+hi*k)*e,at-dur*.6,g)
def riser(at,dur,g=.25):
    m=int(dur*SR);tn=np.arange(m)/SR;x=rs.standard_normal(m);out=np.zeros(m);nb=24
    for b in range(nb):
        s0,s1=b*m//nb,(b+1)*m//nb;f=300*2**(b/nb*4);out[s0:s1]=bp(x,f,min(f*1.6,20000))[s0:s1]
    put(sfx,out*(tn/dur)**2,at-dur,g)
def tick(at,g=.25,f=2600):
    m=int(.05*SR);tn=np.arange(m)/SR;put(sfx,np.sin(2*np.pi*f*tn)*np.exp(-tn*120)+highp(rs.standard_normal(m),3000)*np.exp(-tn*200)*.5,at,g)
# hook
riser(1.15,1.0,.15);impact(1.15,1.0,3.0)
for k in range(3):tick(P['hook_1']['start']-.1+k*1.0,.18)
# scene whooshes
for s in T['scenes'][1:]:
    if s['id'] in('turn',):continue
    whoosh(s['start'],.6,.22)
# intra-scene cuts
for key in['town_1','town_2','light_1','planets_1','planets_2','power_1','power_2','frost_1','frost_2','twist_1','twist_2','orbit_1']:
    whoosh(P[key]['start']-.1,.5,.14)
# countdown ticks + blackout
for k in range(1,9):
    tt=blackout-k*.5
    if tt>SC['black']['start']:tick(tt,.12+.05*(k<4),2400 if k%2 else 2000)
riser(blackout,2.2,.22);impact(blackout,1.15,3.5)
# lamp buzz flicker after blackout
m=int(2.5*SR);tn=np.arange(m)/SR;bz=(np.sign(np.sin(2*np.pi*120*tn))*.3+np.sin(2*np.pi*240*tn)*.2)*np.clip(tn*4,0,1)*np.exp(-tn*1.2)
bz*= (np.floor(tn*18)%3!=0)|(tn>1.0);put(sfx,lowp(bz,2500),blackout+.35,.05)
# moon fade shimmer down
mo=P['moon_0']['start']+1.05;m=int(1.2*SR);tn=np.arange(m)/SR;put(sfx,np.sin(2*np.pi*(900*np.exp(-tn*2))*tn)*np.exp(-tn*2.5),mo,.06)
# earth departure
whoosh(P['orbit_1']['start']+.55,1.3,.3)
# gravity ripple pulses
for k in range(4):
    m=int(.8*SR);tn=np.arange(m)/SR;put(sfx,np.sin(2*np.pi*48*tn)*np.exp(-tn*4),SC['orbit']['start']+k*1.0+.3,.25)
# power-down tone
pd=SC['power']['start']+.15;m=int(1.4*SR);tn=np.arange(m)/SR;f=np.maximum(30,420*np.exp(-tn*2.2));put(sfx,lowp(np.sign(np.sin(2*np.pi*np.cumsum(f)/SR)),1500)*np.exp(-tn*1.5),pd,.06)
# ambience: birds + city in day scenes; wind in night scenes
amb=np.zeros(n)
city=lowp(rs.standard_normal(n),500)*.05
dayMask=np.zeros(n)
for a,b in[(SC['town']['start'],SC['town']['end']),(SC['black']['start'],blackout),(twist,P['twist_1']['start']-.1),(P['twist_2']['start']-.08,D-.3)]:
    dayMask[int(a*SR):int(b*SR)]=1
dayMask=lowp(dayMask,8,1)
amb+=city*dayMask
for a,b in[(SC['town']['start'],SC['town']['end']),(SC['black']['start'],blackout-.2),(P['twist_2']['start'],D-1)]:
    tt=a+.2
    while tt<b-.4:
        m=int(.12*SR);tn=np.arange(m)/SR;f0=3200+rs.random()*1500
        for c in range(rs.integers(2,5)):
            put(amb,np.sin(2*np.pi*(f0+1200*np.sin(np.pi*tn/.12))*tn)*np.sin(np.pi*tn/.12)**2,tt+c*.14,.05)
        tt+=.6+rs.random()*1.1
wind=bp(rs.standard_normal(n),150,900)*(.6+.4*np.sin(2*np.pi*t/5.3))*.12
wm=np.zeros(n);wm[int(SC['frost']['start']*SR):int(SC['week']['end']*SR)]=1;wm=lowp(wm,2,1)
amb+=wind*wm
# final sun-out hit
impact(D-.3,.9,.3)
# ---------------- MIX
def norm(x,peak):return x/np.max(np.abs(x))*peak
nar=norm(nar,.9)
# duck music by narration envelope
envn=lowp(np.abs(nar),6,1);envn=envn/envn.max()
duck=1-.45*np.clip(envn*3,0,1)
music=norm(mus,.5)*duck
# hard cut music at the end / turn silence-ish
music*=np.interp(t,[0,turn-.05,turn+.1,twist,D-.32,D-.3,D],[1,1,.35,1,1,0,0])
mix=nar+music*.55+norm(sfx,.8)*.55+amb*.8
mix=mix[:int(D*SR)]
sf.write(f"{W}/mix_raw.wav",np.stack([mix,mix],1).astype(np.float32),SR)
sf.write(f"{W}/narration.wav",nar[:int(D*SR)].astype(np.float32),SR)
print("ok",D,"blackout",blackout)
