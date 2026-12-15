import json,sys,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
W=sys.argv[1];k=Kokoro(f"{W}/models/kokoro-v1.0.onnx",f"{W}/models/voices-v1.0.bin")
voice=k.get_voice_style('am_adam')*0.7+k.get_voice_style('am_michael')*0.3
out=[]
for s in json.load(open(f"{W}/script.json")):
    for i,t in enumerate(s["text"]):
        a,sr=k.create(t,voice=voice,speed=1.0,lang="en-us");idx=np.where(np.abs(a)>0.01)[0];a=a[max(0,idx[0]-int(.03*sr)):idx[-1]+int(.06*sr)]
        fn=f"{W}/audio/{s['id']}_{i}.wav";sf.write(fn,a,sr);out.append({"scene":s["id"],"i":i,"text":t,"file":fn,"dur":len(a)/sr})
json.dump(out,open(f"{W}/phrases.json","w"),indent=1);print("speech",round(sum(o['dur'] for o in out),2))
