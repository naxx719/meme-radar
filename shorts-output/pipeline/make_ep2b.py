S='/tmp/claude-0/s/129730652041/scratchpad/studio'
s=open(f'{S}/web/index.html').read()
def R(a,b):
    global s; assert s.count(a)==1,(s.count(a),a[:70]); s=s.replace(a,b)
R("const TL=await (await fetch('../timeline.json')).json();","const TL=await (await fetch(new URLSearchParams(location.search).get('tl')||'../timeline.json')).json();")
R("tm.lamps.push({bulbM,spr,light,seed:R()})","tm.lamps.push({bulbM,spr,light,seed:R(),z:zz,s})")
R("const on=typeof o.lamps==='function'?o.lamps(L.seed):(o.lamps??0);","const on=typeof o.lamps==='function'?o.lamps(L.seed,L):(o.lamps??0);")
R("else{c.fillRect(17,24,6,8);c.fillRect(41,24,6,8);c.fillRect(22,44,20,3);c.fillRect(20,42,3,3);c.fillRect(41,42,3,3)}});",
  "else if(mood==='blank'){c.fillRect(18,25,6,6);c.fillRect(40,25,6,6);c.fillRect(24,45,16,3)}else{c.fillRect(17,24,6,8);c.fillRect(41,24,6,8);c.fillRect(22,44,20,3);c.fillRect(20,42,3,3);c.fillRect(41,42,3,3)}});")
R("const faces=tm.faces={calm:faceTex('calm'),scared:faceTex('scared')};","const faces=tm.faces={calm:faceTex('calm'),scared:faceTex('scared'),blank:faceTex('blank')};")
R("function person(kid,i){","function person(kid,i,opt={}){")
R("std([0x2b1a10,0x6b4423,0x111111,0xc9a35b][i%4]));hair.position.y=.3;","std(opt.hair??[0x2b1a10,0x6b4423,0x111111,0xc9a35b][i%4]));hair.position.y=.3;")
R("const tm2=std(shirt[i%shirt.length]);","const tm2=std(opt.shirt??shirt[i%shirt.length]);")
R("std(pants[i%4]),.42],[.22,1.25,1.25,std(pants[i%4]),.42]]){","std(opt.pants??pants[i%4]),.42],[.22,1.25,1.25,std(opt.pants??pants[i%4]),.42]]){")
R("bp=new THREE.Mesh(new THREE.BoxGeometry(.75,.85,.35),std([0xe24a33,0x2d7dd2,0xf2b134][i%3]));","bp=new THREE.Mesh(new THREE.BoxGeometry(.75,.85,.35),std(opt.bag??[0xe24a33,0x2d7dd2,0xf2b134][i%3]));")
R("g.scale.setScalar(s);town.add(g);return{g,headPivot,limbs,faceM}}","g.scale.setScalar(s);town.add(g);return{g,headPivot,limbs,faceM}}\n tm.person=person;")
R("c.fillText('CAFÉ',256,95)","c.fillText('BAKERY',256,95)")
R("for(const p of tm.people){const walk","for(const p of tm.people){p.g.visible=o.crowd!==false;const walk")
R("tm.breath.forEach((s,i)=>{","if(o.breath)tm.breath.forEach((s,i)=>{")
a=s.index("// ================= SCENES =================");b=s.index("window.renderFrame=")
scenes=r'''
// ================= EP2 ASSETS =================
const DOORZ=37.2, DOORX=-10.46, LASTZ=41;
const ep={};
{
 const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
 // hero + Mr Dale
 ep.hero=tm.person(true,0,{shirt:0x1f8f8a,hair:0x2b1a10,pants:0x1d2b3a,bag:0xe24a33});
 ep.dale=tm.person(false,3,{shirt:0x6b4a32,hair:0xcfcfcf,pants:0x3a3a3a});ep.dale.g.visible=false;
 // door
 const fr=new THREE.Mesh(new THREE.BoxGeometry(.25,2.9,1.8),std(0xe8e2d4));fr.position.set(DOORX+.02,1.6,DOORZ);town.add(fr);
 ep.doorM=std(0x1e4d3b,{roughness:.6});const dp=new THREE.Mesh(new THREE.BoxGeometry(.12,2.5,1.3),ep.doorM);dp.position.set(DOORX+.12,1.5,DOORZ);town.add(dp);ep.door=dp;
 for(let i=0;i<2;i++){const pn=new THREE.Mesh(new THREE.BoxGeometry(.04,.8,.9),std(0x173d2f));pn.position.set(DOORX+.19,1.0+i*1.05,DOORZ);town.add(pn)}
 ep.knob=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),std(0xd4af37,{metalness:.9,roughness:.25}));ep.knob.position.set(DOORX+.24,1.4,DOORZ-.45);town.add(ep.knob);
 const st=new THREE.Mesh(new THREE.BoxGeometry(.9,.18,2.0),std(0x8d8a83));st.position.set(DOORX+.45,.34,DOORZ);town.add(st);
 const plate=canvasTex(128,64,(c)=>{c.fillStyle='#1b1b1b';c.fillRect(0,0,128,64);c.fillStyle='#e9d9a8';c.font='bold 44px Georgia';c.textAlign='center';c.fillText('11',64,48)});
 const pl=new THREE.Mesh(new THREE.PlaneGeometry(.45,.22),new THREE.MeshStandardMaterial({map:plate}));pl.position.set(DOORX+.02,3.25,DOORZ);pl.rotation.y=Math.PI/2;town.add(pl);
 // porch sconce + light
 ep.sconceM=new THREE.MeshBasicMaterial({color:0x222222});const sc=new THREE.Mesh(new THREE.BoxGeometry(.2,.35,.2),ep.sconceM);sc.position.set(DOORX+.16,2.6,DOORZ-1.15);town.add(sc);
 ep.porch=new THREE.PointLight(0xffc27a,0,9,1.5);ep.porch.position.set(DOORX+.7,2.6,DOORZ-.9);town.add(ep.porch);
 ep.porchGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex('rgba(255,235,190,1)','rgba(255,180,90,.35)'),color:0xffd9a0,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));ep.porchGlow.scale.set(2.2,2.2,1);ep.porchGlow.position.copy(sc.position);town.add(ep.porchGlow);
 // window with silhouette
 const win=(sil)=>canvasTex(256,288,(c)=>{const g=c.createRadialGradient(128,150,10,128,150,200);g.addColorStop(0,'#ffd99a');g.addColorStop(1,'#b8742e');c.fillStyle=g;c.fillRect(0,0,256,288);
   if(sil){c.fillStyle='#120a05';c.fillRect(96,70,64,62);c.fillRect(80,136,96,110);c.fillRect(62,140,20,90);c.fillRect(174,140,20,90);c.fillRect(92,246,32,42);c.fillRect(132,246,32,42);c.fillRect(170,138,26,80)}
   c.strokeStyle='#efe9dc';c.lineWidth=14;c.strokeRect(0,0,256,288);c.beginPath();c.moveTo(128,0);c.lineTo(128,288);c.moveTo(0,144);c.lineTo(256,144);c.lineWidth=8;c.stroke()});
 ep.winTex=[win(false),win(true)];ep.winM=new THREE.MeshStandardMaterial({map:ep.winTex[0],emissiveMap:ep.winTex[0],emissive:0xffffff,emissiveIntensity:1});
 ep.win=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.8),ep.winM);ep.win.position.set(DOORX+.04,2.0,DOORZ+2.15);ep.win.rotation.y=Math.PI/2;town.add(ep.win);
 // bus stop
 const bs=new THREE.Group();const pm=std(0x2b2d31,{metalness:.5});
 for(const z of [-1.4,1.4]){const p=new THREE.Mesh(new THREE.BoxGeometry(.1,2.6,.1),pm);p.position.set(0,1.3,z);bs.add(p)}
 const rf=new THREE.Mesh(new THREE.BoxGeometry(1.4,.1,3.2),pm);rf.position.set(-.3,2.6,0);bs.add(rf);
 const bench=new THREE.Mesh(new THREE.BoxGeometry(.45,.1,2.4),std(0x6b4a32));bench.position.set(-.4,.55,0);bs.add(bench);
 const sg=canvasTex(128,128,(c)=>{c.fillStyle='#1d5fa8';c.fillRect(0,0,128,128);c.fillStyle='#fff';c.font='bold 46px Arial';c.textAlign='center';c.fillText('BUS',64,82)});
 const sgn=new THREE.Mesh(new THREE.BoxGeometry(.05,.6,.6),new THREE.MeshStandardMaterial({map:sg,emissiveMap:sg,emissive:0xffffff,emissiveIntensity:.5}));sgn.position.set(.3,2.2,1.4);bs.add(sgn);
 bs.position.set(-7.6,.25,-66);town.add(bs);ep.busStop=bs;
 // bus
 const bus=new THREE.Group();const bm=std(0xf2c230,{metalness:.3,roughness:.5});
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.6,2.9,11),bm);body.position.y=1.9;body.castShadow=true;bus.add(body);
 const wb=new THREE.Mesh(new THREE.BoxGeometry(2.64,.9,9.6),new THREE.MeshStandardMaterial({color:0x332211,emissive:0xffd38a,emissiveIntensity:1.2}));wb.position.set(0,2.5,.2);bus.add(wb);
 for(const x of [-.9,.9]){const tl=new THREE.Mesh(new THREE.BoxGeometry(.4,.3,.05),new THREE.MeshBasicMaterial({color:new THREE.Color(4,.2,.1)}));tl.position.set(x,1.0,-5.53);bus.add(tl)}
 for(const x of [-1.3,1.3])for(const z of [-3.6,3.4]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,.4,14),std(0x111111));w.rotation.z=Math.PI/2;w.position.set(x,.55,z);bus.add(w)}
 ep.busLight=new THREE.PointLight(0xff3020,0,14,1.5);ep.busLight.position.set(0,1.2,-6.5);bus.add(ep.busLight);
 bus.position.set(-2.6,0,-60);town.add(bus);ep.bus=bus;bus.visible=false;
}
// hero animation
function heroPose(o){const h=ep.hero;h.g.visible=true;h.g.position.set(o.x,.25+(o.run?Math.abs(Math.cos(o.t*o.run*7))*.1*Math.min(1,o.run):0),o.z);h.g.rotation.y=o.ry??0;
 const amp=o.run?Math.min(1.1,.5+o.run*.4):(o.walk?.55:0);const ph=o.t*(o.run?11:6);const sw=Math.sin(ph)*amp;
 h.limbs[0].rotation.x=sw;h.limbs[1].rotation.x=-sw;h.limbs[2].rotation.x=-sw;h.limbs[3].rotation.x=sw;
 if(o.reach){h.limbs[1].rotation.x=-1.35;h.limbs[1].rotation.z=.15}else h.limbs[1].rotation.z=0;
 h.headPivot.rotation.set(o.lookUp?-o.lookUp*.6:0,o.lookBack??0,0);h.faceM.map=tm.faces[o.face??'calm']}
function lampFront(front,extra){return(seed,L)=>(L.z>=front&&L.z<=LASTZ&&!(extra&&extra(L)))?1:0}
function porch(on){ep.porch.intensity=on*14;ep.porchGlow.material.opacity=on*.9;ep.sconceM.color.setScalar(lerp(.15,4,on)).multiply(new THREE.Color(1,.85,.6))}
const EV=TL.ev;
const NIGHT={day:0,sunGone:true,crowd:false,windows:.65,amb:1.7,fogFar:130};
const Nt=(o)=>townState({...NIGHT,...o});
function clockHud(txt,red,sub){return `<div class="k">${sub??''}</div><div class="big ${red?'red':''}">${txt}</div>`}
const cssF=document.getElementById('c');const sep=document.createElement('div');sep.style.cssText='position:absolute;inset:0;background:#7a5230;mix-blend-mode:color;opacity:0;pointer-events:none';document.getElementById('vig').before(sep);
// ================= SCENES =================
const S={};
S.hook=(t,s,f)=>{const T0=s.start;ep.dale.g.visible=false;ep.bus.visible=false;porch(1);
 const tdoes=EV.hook_does-T0, t1=s.P[1][0];
 const front=t<t1?-300:lerp(-200,60,ss(t1,tdoes+.05,t)*0+clamp((t-t1)/(tdoes-t1)));
 Nt({t,lamps:lampFront(front)});if(t>tdoes){porch(0)}
 heroPose({x:-7.6,z:30,t,ry:Math.PI,lookBack:0,face:'scared'});ep.hero.g.visible=false;
 camLook(V(1.5,2.2,lerp(50,46,t/s.d)),V(-1,3.8,-60),50);
 setHud(clockHud('11:11',t>t1,'EVERY NIGHT AT'),1);if(t>tdoes+.05){black.style.opacity=ss(tdoes+.05,tdoes+.35,t)}return 'town'};
S.rule=(t,s,f)=>{const a=s.P[1][0]-.12,b=s.P[2][0]-.12;porch(1);black.style.opacity=Math.max(0,1-t/.4);
 if(t<a){Nt({t,lamps:lampFront(lerp(-210,-150,t/a))});ep.hero.g.visible=false;camLook(V(4,lerp(26,24,t/a),48),V(-1,0,-120),48);setHud(`<div class="k">IT STARTS AT</div><div class="mid">THE FAR END OF MAIN STREET</div>`,ss(.2,.5,t))}
 else if(t<b){const ck=EV.rule_clicks.map(x=>x-s.start);const n=ck.filter(x=>t>=x).length;const targets=[-23,-14,-5];
  Nt({t,lamps:(seed,L)=>(L.z>(n?targets[n-1]:-24)&&L.z<=LASTZ)?1:0});ep.hero.g.visible=false;camLook(V(2.5,6.6,10),V(-1,6.2,-30),46);
  setHud(`<div class="k">ONE LIGHT</div><div class="mid">THEN THE NEXT</div>`,1)}
 else{const lt=t-b;Nt({t,lamps:lampFront(-4),crowd:true,walkT:t*1.8+30,lookUp:0});camLook(V(-2,2.0,20-lt*.4),V(-8,2.2,-10),50);ep.hero.g.visible=false;
  setHud(`<div class="k">THE RULE</div><div class="mid">BE HOME BEFORE<br>THE LAST LIGHT</div>`,1)}
 return 'town'};
S.dale=(t,s,f)=>{const a=s.P[1][0]-.12,b=s.P[2][0]-.12,c=s.P[3][0]-.12;porch(1);ep.hero.g.visible=false;cssF.style.filter='';
 const D=ep.dale;D.g.visible=true;
 if(t<a){D.g.visible=false;Nt({t,lamps:lampFront(5),fogFar:60});camLook(V(0,1.8,lerp(14,6,t/a)),V(0,2.2,-40),50);setHud('',0)}
 else if(t<b){const lt=t-a;Nt({t,lamps:lampFront(-30),windows:.3});D.g.position.set(1.5,.25,-20);D.g.rotation.y=Math.PI;D.faceM.map=tm.faces.scared;D.headPivot.rotation.set(0,0,0);
  camLook(V(3.2,2.2,-24.5-lt*.15),V(1.5,2.3,-20),40);sep.style.opacity=1;setHud(`<div class="mid">1987</div>`,1)}
 else if(t<c){const lt=t-b;Nt({t,lamps:lampFront(5)});D.g.position.set(8.2,.25,16);D.g.rotation.y=-Math.PI/2;D.faceM.map=tm.faces.blank;D.headPivot.rotation.set(0,0,0);
  camLook(V(4.4,2.45,16.6-lt*.08),V(8.2,2.45,16),36);setHud(`<div class="k">MR. DALE</div><div class="mid">HASN'T SPOKEN SINCE</div>`,1)}
 else{const lt=t-c;Nt({t,lamps:lampFront(5)});D.g.position.set(8.2,.25,16);D.g.rotation.y=-Math.PI/2;D.faceM.map=tm.faces.blank;D.headPivot.rotation.set(-.5,.4,0);
  camLook(V(9.6,1.6,18.5),V(0,7,8),50);setHud('',0)}
 return 'town'};
S.bus=(t,s,f)=>{const a=s.P[1][0]-.12,b=s.P[2][0]-.12,c=s.P[3][0]-.12;porch(1);ep.dale.g.visible=false;cssF.style.filter='';Nt({t,lamps:lampFront(-120)});
 if(t<a){ep.bus.visible=true;ep.bus.position.set(-2.6,0,-64-ss(0,a,t)*18-t*2);heroPose({x:-7.4,z:lerp(-58,-61,ss(0,1.2,t)),t,ry:Math.PI,run:t<1.2?1:0,face:'scared'});ep.busLight.intensity=30;
  camLook(V(-4.5,1.6,-50),V(-4,1.6,-75),48);setHud('',0)}
 else if(t<b){ep.bus.visible=false;heroPose({x:-7.4,z:-61,t,ry:0,face:'scared',lookUp:0});const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);
  camLook(V(hp.x+.4,hp.y+.15,hp.z+1.7),V(hp.x,hp.y+.25,hp.z),40);setHud(clockHud('11:09',false,"IT'S"),1)}
 else if(t<c){ep.bus.visible=false;heroPose({x:-7.4,z:-61,t,ry:0});camLook(V(0,30,-75),V(-3,0,DOORZ-30),55);setHud(`<div class="k">HOME IS</div><div class="mid">6 BLOCKS AWAY</div>`,1)}
 else{const lt=t-c;ep.bus.visible=false;const z=-61+lt*2.6;heroPose({x:-7.4,z,t,ry:0,walk:1});camLook(V(-5.2,1.7,z+6.5),V(-7.4,1.7,z),45);setHud(clockHud('2:00',false,'MINUTES LEFT'),ss(0,.3,lt))}
 return 'town'};
S.start=(t,s,f)=>{const a=s.P[1][0]-.12,b=s.P[2][0]-.12;porch(1);ep.bus.visible=false;const z0=-61+(s.start-EV.bus_3)*2.6+t*2.6;
 const ck=EV.start_clicks.map(x=>x-s.start);const nck=ck.filter(x=>t>=x).length;const clickZ=[-77,-68,-59];
 let front;if(t<a)front=-300;else if(t<b)front=lerp(-200,-86,clamp((t-a)/(b-a)));else front=nck?clickZ[nck-1]+.5:-86;
 Nt({t,lamps:lampFront(front)});
 if(t<a){heroPose({x:-7.4,z:z0,t,ry:0,walk:1,face:'scared'});const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);camLook(V(hp.x+.5,hp.y+.1,hp.z+1.9),V(hp.x,hp.y+.25,hp.z),40);setHud(clockHud('11:11',true),1)}
 else if(t<b){heroPose({x:-7.4,z:z0,t,ry:0,walk:1,face:'scared',lookBack:.9});camLook(V(-2.0,2.8,z0+6),V(-5,3.2,z0-60),46);setHud('',0)}
 else{heroPose({x:-7.4,z:z0,t,ry:0,walk:0,face:'scared',lookBack:1.2});camLook(V(-1.5,2.4,z0+2),V(-3,4.8,-75),44);if(nck&&t-ck[nck-1]<.12)shake(f,.15);setHud(`<div class="mid red">CLICK.</div>`,nck?1:0)}
 return 'town'};
S.run=(t,s,f)=>{const T=s.start+t;porch(1);
 // front & hero keyframes (absolute times)
 const K=[[EV.run_0,-55,-44],[EV.run_1,-50,-36],[EV.run_2,13.6,16],[EV.run_3,22.6,25.5],[EV.run_4,24,28],[EV.run_5,31.5,36.2],[s.start+s.d,31.5,36.4]];
 const kt=K.map(k=>k[0]);const front=T<kt[0]?-55:np(T,kt,K.map(k=>k[1]));const hz=T<kt[0]?-44:np(T,kt,K.map(k=>k[2]));
 Nt({t,lamps:lampFront(front)});const vel=1;const atDoor=T>EV.run_5-.3;
 heroPose({x:atDoor?lerp(-7.4,-9.5,ss(EV.run_5-.3,EV.run_5+.6,T)):-7.4,z:hz,t:T,ry:atDoor?-Math.PI/2*ss(EV.run_5-.3,EV.run_5+.5,T):0,run:atDoor?0:1.4,face:'scared'});
 const a=s.P[1][0]-.12,b=s.P[2][0]-.12,c=s.P[3][0]-.12,d=s.P[4][0]-.12,e=s.P[5][0]-.12;
 const left=(T<EV.run_2)?'':(T<EV.run_3?'3':(T<EV.run_5?'2':'1'));
 if(t<a){camLook(V(-5.5,1.0,hz+5),V(-7.4,1.5,hz-2),52);setHud('',0)}
 else if(t<b){camLook(V(-3.0,1.7,hz+3.2),V(-7.4,1.5,hz-.3),50);setHud('',0)}
 else if(t<d){camLook(V(1,9,hz-14),V(-6,1,hz+6),50);setHud(`<div class="big red">${left}</div><div class="k">LIGHT${left==='1'?'':'S'} LEFT</div>`,1)}
 else if(t<e){camLook(V(-6.2,1.7,hz-3.5),V(-9.8,2.4,DOORZ),45);setHud('',0)}
 else{camLook(V(-4.8,2.0,DOORZ+5),V(-9.6,2.2,DOORZ-.5),46);setHud(`<div class="big red">1</div><div class="k">LIGHT LEFT</div>`,1)}
 return 'town'};
function np(x,xs,ys){if(x<=xs[0])return ys[0];for(let i=1;i<xs.length;i++)if(x<=xs[i]){const k=(x-xs[i-1])/(xs[i]-xs[i-1]);return lerp(ys[i-1],ys[i],ss(0,1,k)*.0+k)}return ys[ys.length-1]}
S.door=(t,s,f)=>{const a=s.P[1][0]-.1;porch(1);Nt({t,lamps:lampFront(31.5)});
 const locked=t>=a;const rattle=locked&&t<a+.7?Math.sin(t*60)*.03:0;
 heroPose({x:-9.55,z:DOORZ-.25,t,ry:-Math.PI/2,reach:!locked||t<a+.6,face:locked?'scared':'blank',lookBack:locked?1.5*ss(a+.12,a+.4,t):0});ep.knob.position.z=DOORZ-.45+rattle;ep.door.position.z=DOORZ+rattle*.3;
 if(!locked){camLook(V(-8.0,1.9,DOORZ+1.5),V(-10.2,1.45,DOORZ-.4),40)}else{const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);camLook(V(hp.x+.25,hp.y+.05,hp.z+1.9),V(hp.x,hp.y+.25,hp.z),40);if(t<a+.4)shake(f,.08)}
 setHud(locked?`<div class="mid red">LOCKED.</div>`:'',locked?1:0);return 'town'};
S.voice=(t,s,f)=>{const a=s.P[1][0]-.1,b=s.P[2][0]-.1;const out=s.P[2][1]+.25;const on=t<out?1:0;porch(on);
 Nt({t,lamps:(seed,L)=>(on&&L.z>=31.5&&L.z<=LASTZ)?1:0,windows:on?.65:.0});ep.winM.map=ep.winM.emissiveMap=ep.winTex[t>=a?1:0];ep.winM.emissiveIntensity=on?1.1:0;ep.winM.needsUpdate=true;
 heroPose({x:-9.55,z:DOORZ-.25,t,ry:-Math.PI/2,face:'scared',lookBack:t>a?-.5:0});
 if(t<a){camLook(V(-7.2,2.1,DOORZ+.6),V(-10.4,2.0,DOORZ+2.15),lerp(48,40,t/a));setHud('',0)}
 else if(t<b){const lt=t-a;camLook(V(-7.0,2.0,DOORZ+2.15),V(-10.4,2.0,DOORZ+2.15),lerp(46,34,ss(0,b-a,lt)));setHud('',0)}
 else{const lt=t-b;camLook(V(-7.6,2.0,DOORZ+2.15),V(-10.4,2.0,DOORZ+2.15),lerp(30,24,lt/(s.d-b)));setHud(on?`<div class="k">INSIDE MY HOUSE</div>`:'',on?ss(0,.4,lt):0)}
 if(!on)black.style.opacity=ss(out,out+.15,t);return 'town'};
S.cta=(t,s,f)=>{porch(0);Nt({t,lamps:0,windows:0});ep.winM.emissiveIntensity=0;black.style.opacity=1;setHud('',0);
 cta.style.zIndex=10;const a=s.P[1][0];const q=t<a-.1;cta.style.top=q?'860px':'700px';cta.style.opacity=q?ss(s.P[0][0]-.1,s.P[0][0]+.3,t):ss(a-.1,a+.25,t);
 const pop=1+.06*Math.max(0,Math.sin((t-a)*4))*(t>a?1:0);
 cta.innerHTML=q?'Would YOU knock again?':`<div style="transform:scale(${pop.toFixed(3)})"><span style="color:#ff4a3d">&#10084;</span> LIKE<br>&#128172; COMMENT<br><span style="background:#ff2a2a;padding:4px 26px;border-radius:14px">SUBSCRIBE</span><br><span style="color:#ffd23c;font-size:96px">for PART 2!</span></div>`;return 'town'};
'''
s=s[:a]+scenes+s[b:]
R("flash.style.opacity=0;black.style.opacity=0;cta.style.opacity=0;","flash.style.opacity=0;black.style.opacity=0;cta.style.opacity=0;if(cssF)cssF.style.filter='';if(typeof sep!==\"undefined\")sep.style.opacity=0;")
open(f'{S}/web/ep2b.html','w').write(s)
