import json,sys,subprocess,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
W=sys.argv[1];k=Kokoro(f"{W}/models/kokoro-v1.0.onnx",f"{W}/models/voices-v1.0.bin")
boy=k.get_voice_style('am_adam')*0.7+k.get_voice_style('am_michael')*0.3
nar=k.get_voice_style('am_michael')*0.75+k.get_voice_style('am_onyx')*0.25
dog=k.get_voice_style('bm_fable')*0.5+k.get_voice_style('bm_lewis')*0.5
out=[]
for s in json.load(open(f"{W}/script.json")):
    for i,(gap,t) in enumerate(s["text"]):
        v='n'
        if t[:2] in('D:','B:'):v=t[0].lower();t=t[2:]
        sp={'n':0.9,'b':0.95,'d':0.82}[v]
        a,sr=k.create(t,voice={'n':nar,'b':boy,'d':dog}[v],speed=sp,lang="en-us");idx=np.where(np.abs(a)>0.01)[0];a=a[max(0,idx[0]-int(.03*sr)):idx[-1]+int(.1*sr)]
        raw=f"{W}/audio/{s['id']}_{i}_raw.wav";fn=f"{W}/audio/{s['id']}_{i}.wav";sf.write(raw,a,sr)
        af={'n':f"asetrate={sr}*1.03,aresample={sr}",'b':f"asetrate={sr}*1.26,aresample={sr}",'d':f"asetrate={sr}*0.97,aresample={sr},aecho=0.8:0.6:30:0.1"}[v]
        subprocess.run(["ffmpeg","-y","-loglevel","error","-i",raw,"-af",af,fn],check=True)
        b,_=sf.read(fn)
        fr=int(sr/30);env=[float(np.sqrt(np.mean(b[j:j+fr]**2))) for j in range(0,len(b),fr)];m=max(env)
        out.append({"scene":s["id"],"i":i,"gap":gap,"text":t,"file":fn,"dur":len(b)/sr,"voice":v,"env":[round(min(1,e/m*1.6),2) for e in env]})
json.dump(out,open(f"{W}/phrases.json","w"),indent=1);print("speech",round(sum(o['dur'] for o in out),2))
