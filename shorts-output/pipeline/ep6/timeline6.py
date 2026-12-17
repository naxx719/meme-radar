import json,sys,numpy as np
W=sys.argv[1];P=json.load(open(f"{W}/phrases.json"))
special={"rule_0":.5,"gift_0":.6,"gift_1":.9,"gift_2":.4,"seven_0":.7,"seven_1":.5,"clues_0":.6,"clues_1":.9,"clues_2":.4,
 "grow_0":.7,"grow_1":.9,"grow_2":.6,"day_0":.7,"day_1":.9,"twist_0":1.4,"truth_0":1.3,"truth_1":.5,"one_0":.9,"one_1":.8,"years_0":1.0,"years_1":.6,
 "last_0":1.1,"last_1":.9,"end_0":1.4,"end_1":1.0}
t=0.12;prev=None
for p in P:
    k=f"{p['scene']}_{p['i']}"
    if prev is not None:t+=special.get(k,.25 if p['scene']==prev else .45)
    p['start']=round(t,3);t+=p['dur'];p['end']=round(t,3);prev=p['scene']
total=round(t+4.2,3)
sc=[]
for p in P:
    if p['i']==0:sc.append({"id":p['scene'],"phr":[]})
    sc[-1]['phr'].append([p['start'],p['end']])
for i,s in enumerate(sc):s['start']=0 if i==0 else round((sc[i-1]['phr'][-1][1]+s['phr'][0][0])/2,3)
for i,s in enumerate(sc):s['end']=sc[i+1]['start'] if i+1<len(sc) else total
# beat grid of our own score: 76 bpm, beat 0 at 0.0 ; snap scene starts & phrase cuts
B=60/76;grid=np.arange(0,400)*B/2   # half-beats allowed
def snap(x,lo,hi):
    c=grid[(grid>=lo)&(grid<=hi)]
    return float(c[np.argmin(abs(c-x))]) if len(c) else x
for i,s in enumerate(sc):
    if i>0:
        lo=sc[i-1]['phr'][-1][1]+.03;hi=s['phr'][0][0]-.03;v=snap(s['start'],lo,hi);s['start']=v;sc[i-1]['end']=v
for s in sc:
    s['cut']=[None]
    for j in range(1,len(s['phr'])):
        pe=s['phr'][j-1][1];ps=s['phr'][j][0];s['cut'].append(round(snap(ps-.12,pe-.05,ps+.12)-s['start'],3))
json.dump({"total":total,"fps":30,"bpm":76,"phrases":P,"scenes":sc},open(f"{W}/timeline.json","w"),indent=1)
for s in sc:print(f"{s['id']:7s} {s['start']:6.2f} {s['end']-s['start']:5.2f}",s['cut'])
print('TOTAL',total)
