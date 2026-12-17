import json,sys
W=sys.argv[1];P=json.load(open(f"{W}/phrases.json"));S=json.load(open(f"{W}/script.json"))
t=0;sc=[];ph=[]
for s in S:
    st=t;pp=[p for p in P if p['scene']==s['id']]
    for p in pp:
        t+=p['gap'];p['start']=round(t,3);t+=p['dur'];p['end']=round(t,3);ph.append(p)
    t+=s['tail'];sc.append({"id":s['id'],"start":round(st,3),"end":round(t,3),"phr":[[p['start']-st,p['end']-st] for p in pp]})
json.dump({"total":round(t,3),"fps":30,"phrases":ph,"scenes":sc},open(f"{W}/timeline.json","w"),indent=1)
for s in sc:print(f"{s['id']:6s} {s['start']:6.2f} {s['end']-s['start']:5.2f}",[[round(a,2),round(b,2)] for a,b in s['phr']])
print('TOTAL',round(t,2))
