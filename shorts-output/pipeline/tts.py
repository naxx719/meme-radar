import json, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
W=sys.argv[1]; voice=sys.argv[2]; speed=float(sys.argv[3])
k=Kokoro(f"{W}/models/kokoro-v1.0.onnx", f"{W}/models/voices-v1.0.bin")
script=json.load(open(f"{W}/script.json"))
out=[]
for s in script:
    for i,t in enumerate(s["text"]):
        a,sr=k.create(t, voice=voice, speed=speed, lang="en-us")
        # trim silence
        e=np.abs(a)>0.01; idx=np.where(e)[0]
        a=a[max(0,idx[0]-int(.03*sr)):idx[-1]+int(.06*sr)]
        fn=f"{W}/audio/{s['id']}_{i}.wav"; sf.write(fn,a,sr)
        out.append({"scene":s["id"],"i":i,"text":t,"file":fn,"dur":len(a)/sr,"sr":sr})
        print(f"{len(a)/sr:5.2f}s {t}")
json.dump(out,open(f"{W}/phrases.json","w"),indent=1)
print("total speech", sum(o["dur"] for o in out))
