import numpy as np,soundfile as sf
P,B0=0.7986327383317593,0.9707345161282163
y,sr=sf.read('ref3/song.wav');m=y.mean(1)
best=None
for kc in range(int((60-B0)/P),int((74-B0)/P)):
    tc=B0+kc*P
    for n in (16,32,48):
        tb=tc-n*P;w=int(1.0*sr);a=m[int(tc*sr):int(tc*sr)+w];b=m[int(tb*sr):int(tb*sr)+w]
        c=np.dot(a,b)/(np.linalg.norm(a)*np.linalg.norm(b)+1e-9)
        if best is None or c>best[0]:best=(c,tc,tb,n)
c,tc,tb,n=best;print('loop corr',round(c,3),'cut',round(tc,2),'back',round(tb,2),'beats',n)
xf=int(.25*sr);i0=int(tc*sr);j0=int(tb*sr)
out=y[:i0].copy();tail=y[j0:i0+int(5*sr)]
fade=np.linspace(0,1,xf)[:,None]
# crossfade around the cut point
out[-xf:]=out[-xf:]*(1-fade)+y[j0-xf:j0]*fade
out=np.concatenate([out,y[j0:int(75*sr)]])
sf.write('ref3/song_ext.wav',out,sr);print('len',len(out)/sr)
