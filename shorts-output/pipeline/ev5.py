import json,numpy as np,soundfile as sf
F='/tmp/claude-0/s/129730652041/scratchpad/studio/ep5/timeline_beat.json'
T=json.load(open(F));SC={s['id']:s for s in T['scenes']}
C=lambda sc,k:SC[sc]['start']+(SC[sc]['cut'][k] if k else 0)
ph=lambda sc,i:SC[sc]['phr'][i]
pe=ph('knock',1)[1]
ev={"knocks":[pe-.1,pe+.22,pe+.54],"lock":SC['open']['start']+.4,"open":C('open',1)+.25,
 "dlock":C('flash',4)+.2,"sw":C('flash',5)+.55,"k87":C('flash',6)+.4,"ins":C('saw',1)+.05,
 "porch":C('choice',1)-.5,"close":C('choice',1)+.45,"clock":SC['end']['start']+1.6,"card":ph('end',2)[1]+1.0}
p=[x for x in T['phrases'] if x['scene']=='whole' and x['i']==4][0]
a,sr=sf.read(p['file']);fr=int(.01*sr);rms=np.array([np.sqrt(np.mean(a[i:i+fr]**2)) for i in range(0,len(a)-fr,fr)]);v=rms>rms.max()*.08
ons=[i/100 for i in range(1,len(v)) if v[i] and not v[i-1:max(0,i-15):-1].any()]
if v[0]:ons=[0]+ons
print('count onsets',ons)
ons=ons[:3] if len(ons)>=3 else [0,p['dur']*.35,p['dur']*.7]
ev['count']=[p['start']+o+.05 for o in ons]
T['ev5']=ev;json.dump(T,open(F,'w'),indent=1);print(json.dumps(ev,indent=0))
