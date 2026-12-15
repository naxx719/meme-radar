# Original "In This Town" style theme: music box melody + soft piano chords + plucked bass + light shaker, 96 bpm, A minor
import numpy as np
from scipy.signal import butter,sosfilt
SR=48000
def note(f,dur,kind):
    d=np.arange(int(dur*SR))/SR
    if kind=='box':return (np.sin(2*np.pi*f*d)+.45*np.sin(2*np.pi*f*2.76*d)+.2*np.sin(2*np.pi*f*5.4*d))*np.exp(-d*3.5)
    if kind=='piano':return (np.sin(2*np.pi*f*d)+.5*np.sin(2*np.pi*f*2*d)*np.exp(-d*3)+.25*np.sin(2*np.pi*f*3*d)*np.exp(-d*5))*np.exp(-d*1.4)*np.clip(d*200,0,1)
    if kind=='bass':return (np.sin(2*np.pi*f*d)+.3*np.sin(2*np.pi*f*2*d))*np.exp(-d*6)*np.clip(d*300,0,1)
def hz(m):return 440*2**((m-69)/12)
def theme(total,bpm=96,seed=1):
    rs=np.random.default_rng(seed);n=int(total*SR)+SR;out=np.zeros(n);b=60/bpm
    # chords per bar (4 beats): Am, F, C, E  | Am, Dm, F, E
    prog=[(57,60,64),(53,57,60),(48,52,55),(52,56,59),(57,60,64),(50,53,57),(53,57,60),(52,56,59)]
    bassn=[45,41,36,40,45,38,41,40]
    # melody (beats offset, midi, length in beats) per 2 bars, 4 variations
    mel=[[(0,76,1),(1,72,.5),(1.5,74,.5),(2,76,1),(3,79,1),(4,77,1),(5,76,.5),(5.5,74,.5),(6,72,2)],
         [(0,72,1),(1,71,.5),(1.5,72,.5),(2,76,1),(3,72,1),(4,79,1.5),(5.5,77,.5),(6,76,2)],
         [(0,76,.5),(.5,77,.5),(1,79,1),(2,81,1),(3,79,1),(4,77,1),(5,76,1),(6,74,1),(7,76,1)],
         [(0,72,1),(1,74,1),(2,76,.5),(2.5,74,.5),(3,72,1),(4,71,1),(5,68,1),(6,69,2)]]
    bar=4*b;t=0;k=0
    def put(x,at,g):
        i=int(at*SR);j=min(n,i+len(x))
        if i<n:out[i:j]+=x[:j-i]*g
    while t<total:
        ch=prog[k%8]
        for beat in range(4):
            put(note(hz(bassn[k%8]),b*.9,'bass'),t+beat*b,.35 if beat%2==0 else .2)
            for m in ch:put(note(hz(m),b*1.8,'piano'),t+beat*b+.01*rs.random(),.07 if beat in(0,2) else .04)
            for h in range(2):  # soft shaker 8ths
                d=np.arange(int(.06*SR))/SR;x=rs.standard_normal(len(d))*np.exp(-d*70)
                put(sosfilt(butter(2,6000,btype='high',fs=SR,output='sos'),x),t+beat*b+h*b/2,.05 if h else .03)
        if k%2==0:
            for (o,m,l) in mel[(k//2)%4]:put(note(hz(m),l*b+1.0,'box'),t+o*b,.16)
        t+=bar;k+=1
    return out[:int(total*SR)]
