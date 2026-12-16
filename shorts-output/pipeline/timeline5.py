import json,sys
W=sys.argv[1];P=json.load(open(f"{W}/phrases.json"))
special={"knock_1":0.7,"clues_0":2.0,"clues_4":0.35,"open_0":0.6,"open_3":0.9,"twin_0":0.7,"twin_2":0.4,"flash_0":0.8,"flash_4":0.55,"flash_5":0.5,
 "saw_0":0.9,"saw_1":0.5,"whole_4":0.45,"whole_5":0.45,"choice_0":1.0,"choice_1":0.5,"choice_2":0.7,"choice_3":0.5,"morning_0":1.4,"end_0":1.2,"end_1":0.6,"end_2":1.0}
t=0.15;prev=None
for p in P:
    k=f"{p['scene']}_{p['i']}"
    if prev is not None:t+=special.get(k,0.27 if p["scene"]==prev else 0.45)
    p['start']=round(t,3);t+=p['dur'];p['end']=round(t,3);prev=p['scene']
total=round(t+5.0,3)
scenes=[]
for p in P:
    if p['i']==0:scenes.append({"id":p['scene'],"phr":[]})
    scenes[-1]["phr"].append([p['start'],p['end']])
for i,s in enumerate(scenes):s['start']=0 if i==0 else round((scenes[i-1]['phr'][-1][1]+s['phr'][0][0])/2,3)
for i,s in enumerate(scenes):s['end']=scenes[i+1]['start'] if i+1<len(scenes) else total
json.dump({"total":total,"fps":30,"phrases":P,"scenes":scenes},open(f"{W}/timeline.json","w"),indent=1)
for s in scenes:print(f"{s['id']:8s} {s['start']:6.2f}-{s['end']:6.2f}")
print("TOTAL",total)
