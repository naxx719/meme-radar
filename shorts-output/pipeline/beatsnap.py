import json,re,numpy as np,librosa
y,sr=librosa.load('ref3/song.wav',sr=22050,mono=True,duration=76)
oe=librosa.onset.onset_strength(y=y,sr=sr)
_,b=librosa.beat.beat_track(onset_envelope=oe,sr=sr,start_bpm=76,units='time',tightness=400)
k=np.arange(len(b));P,B0=np.polyfit(k,b,1)
print('period',P,'b0',B0,'resid ms',np.abs(b-(B0+k*P)).max()*1000)
TL=json.load(open('studio/ep2b/timeline.json'));sc=TL['scenes']
# collect desired cuts: (kind, scene idx, k, target, lo, hi)
cuts=[]
for i,s in enumerate(sc):
  if i>0:
    pe=sc[i-1]['phr'][-1][1];ns=s['phr'][0][0];cuts.append(('S',i,0,s['start'],pe+.04,ns-.04))
  for j in range(1,len(s['phr'])):
    pe=s['phr'][j-1][1];ps=s['phr'][j][0];cuts.append(('C',i,j,ps-.12,pe-.05,ps+.15))
def snap(o,grid):
  out=[];hit=0
  for c in cuts:
    g=grid-o;cand=g[(g>=c[4])&(g<=c[5])]
    if len(cand):hit+=1;out.append(float(cand[np.argmin(abs(cand-c[3]))]))
    else:out.append(c[3])
  return hit,out
beats=B0+np.arange(-2,120)*P
best=max(((snap(o,beats)[0],-o,o) for o in np.arange(0,4.4,.005)));o=best[2]
hit,cb=snap(o,beats)
half=B0+np.arange(-4,240)*P/2
# fall back to half beats (eighth notes) for misses
_,ch=snap(o,half)
final=[cb[i] if any(abs((cb[i]+o)-beats)<1e-6) else ch[i] for i in range(len(cuts))]
print('offset',o,'on-beat',hit,'/',len(cuts))
for c,f in zip(cuts,final):
  ph=((f+o-B0)/P)%1;print(c[0],sc[c[1]]['id'],c[2],round(c[3],3),'->',round(f,3),'phase',round(ph,2))
for c,f in zip(cuts,final):
  if c[0]=='S':sc[c[1]]['start']=f;sc[c[1]-1]['end']=f
for s in sc:s['cut']=[None]*len(s['phr'])
for c,f in zip(cuts,final):
  if c[0]=='C':sc[c[1]]['cut'][c[2]]=f-sc[c[1]]['start']
TL['song_offset']=o;TL['beat']=[B0,P]
json.dump(TL,open('studio/ep2b/timeline_v3.json','w'),indent=1)
