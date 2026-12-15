import re
h=open('web/ep2b.html').read()
n0=len(re.findall(r's\.P\[(\d)\]\[0\]-\.1\d?(?!\d)',h))
h=re.sub(r's\.P\[(\d)\]\[0\]-\.1\d?(?!\d)',r's.C[\1]',h)
h=h.replace("tdoes=EV.hook_does-T0, t1=s.P[1][0];","tdoes=EV.hook_does-T0, t1=s.C[1];")
h=h.replace("const a=s.P[1][0];const q=t<a-.1;","const a=s.C[1]+.1;const q=t<a-.1;")
old=" const s={start:sc.start,d:sc.end-sc.start,P:sc.phr.map(p=>[p[0]-sc.start,p[1]-sc.start])};"
assert old in h
h=h.replace(old,old[:-2]+",C:sc.phr.map((p,k)=>(sc.cut&&sc.cut[k]!=null)?sc.cut[k]:p[0]-sc.start-.12)};")
# beat punch: brief zoom-in on every cut (scene start + intra cuts), decays in ~0.25 s
old2="composers[w].c.render();"
cutsAbs="const cutsAbs=[sc.start,...sc.phr.map((p,k)=>k&&sc.cut&&sc.cut[k]!=null?sc.start+sc.cut[k]:null).filter(x=>x!=null)];const dt=Math.min(...cutsAbs.map(c=>T>=c?T-c:99));const pk=dt<.4?Math.exp(-dt/.09):0;if(pk>.01&&sc.id!=='cta'){const f0=camera.fov;camera.fov=f0/(1+.07*pk);camera.updateProjectionMatrix();composers[w].c.render();camera.fov=f0;camera.updateProjectionMatrix()}else "
h=h.replace(old2,cutsAbs+old2,1)
open('web/ep2c.html','w').write(h);print('replaced',n0)
