import json,sys,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
W=sys.argv[1];k=Kokoro(f"{W}/models/kokoro-v1.0.onnx",f"{W}/models/voices-v1.0.bin")
nar=k.get_voice_style('am_adam')*0.7+k.get_voice_style('am_michael')*0.3
old=k.get_voice_style('bm_george')*0.6+k.get_voice_style('am_onyx')*0.4
out=[]
for s in json.load(open(f"{W}/script.json")):
    for i,t in enumerate(s["text"]):
        v='n'
        if t[:2] in('D:','K:'):v=t[0].lower();t=t[2:]
        sp={'d':0.82,'n':1.0,'k':0.95}[v]
        if s['id']=='end' and i==2: sp=0.85
        a,sr=k.create(t,voice=old if v=='d' else nar,speed=sp,lang="en-us");idx=np.where(np.abs(a)>0.01)[0];a=a[max(0,idx[0]-int(.03*sr)):idx[-1]+int(.06*sr)]
        raw=f"{W}/audio/{s['id']}_{i}_raw.wav";fn=f"{W}/audio/{s['id']}_{i}.wav";sf.write(raw,a,sr)
        af={'d':f"asetrate={sr}*0.9,aresample={sr}",'n':f"asetrate={sr}*1.3,aresample={sr}",
            'k':f"asetrate={sr}*1.3,aresample={sr},lowpass=f=1500,highpass=f=180,aecho=0.8:0.5:18:0.35,volume=1.6"}[v]
        if s['id']=='end' and i==2: af+=",volume=0.8"
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",raw,"-af",af,fn],check=True)
        b,_=sf.read(fn);out.append({"scene":s["id"],"i":i,"text":t,"file":fn,"dur":len(b)/sr,"voice":v,"dale":v=='d'})
json.dump(out,open(f"{W}/phrases.json","w"),indent=1);print("speech",round(sum(o['dur'] for o in out),2))
