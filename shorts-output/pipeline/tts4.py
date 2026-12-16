import json,sys,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
W=sys.argv[1];k=Kokoro(f"{W}/models/kokoro-v1.0.onnx",f"{W}/models/voices-v1.0.bin")
nar=k.get_voice_style('am_adam')*0.7+k.get_voice_style('am_michael')*0.3
old=k.get_voice_style('bm_george')*0.6+k.get_voice_style('am_onyx')*0.4
DALE={("end",3)}
out=[]
for s in json.load(open(f"{W}/script.json")):
    for i,t in enumerate(s["text"]):
        isd=(s["id"],i) in DALE
        a,sr=k.create(t,voice=old if isd else nar,speed=0.82 if isd else 1.0,lang="en-us");idx=np.where(np.abs(a)>0.01)[0];a=a[max(0,idx[0]-int(.03*sr)):idx[-1]+int(.06*sr)]
        raw=f"{W}/audio/{s['id']}_{i}_raw.wav";fn=f"{W}/audio/{s['id']}_{i}.wav";sf.write(raw,a,sr)
        af=f"asetrate={sr}*0.9,aresample={sr}" if isd else f"asetrate={sr}*1.3,aresample={sr}"
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",raw,"-af",af,fn],check=True)
        b,_=sf.read(fn);out.append({"scene":s["id"],"i":i,"text":t,"file":fn,"dur":len(b)/sr,"dale":isd})
json.dump(out,open(f"{W}/phrases.json","w"),indent=1);print("speech",round(sum(o['dur'] for o in out),2))
