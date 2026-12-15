import json,sys
W=sys.argv[1]
P=json.load(open(f"{W}/phrases.json"))
# pause BEFORE a phrase (keyed by scene_i), default inside-scene / between-scene
special={"hook_1":0.35,"town_0":0.45,"black_1":0.6,"black_2":0.55,"moon_0":0.45,"turn_0":0.75,"twist_0":0.6,"twist_2":0.65,"cta_0":0.7,"planets_1":0.3}
t=0.15; prev=None
for p in P:
    k=f"{p['scene']}_{p['i']}"
    if prev is not None:
        t+=special.get(k, 0.27 if p["scene"]==prev else 0.42)
    p['start']=round(t,3); t+=p['dur']; p['end']=round(t,3); prev=p['scene']
total=round(t+1.3,3)
# scene boundaries: midway in gap before first phrase
scenes=[]
for p in P:
    if p['i']==0: scenes.append({"id":p['scene'],"phr":[]})
    scenes[-1]["phr"].append([p['start'],p['end']])
for i,s in enumerate(scenes):
    s['start']=0 if i==0 else round((scenes[i-1]['phr'][-1][1]+s['phr'][0][0])/2,3)
for i,s in enumerate(scenes):
    s['end']=scenes[i+1]['start'] if i+1<len(scenes) else total
json.dump({"total":total,"fps":30,"phrases":P,"scenes":scenes},open(f"{W}/timeline.json","w"),indent=1)
for s in scenes: print(f"{s['id']:8s} {s['start']:6.2f}-{s['end']:6.2f}")
print("TOTAL",total)
