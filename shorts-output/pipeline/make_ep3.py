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
function hideActors(){ep.hero.g.visible=false;ep.dale.g.visible=false;ep.bus.visible=false;if(tm.moonDisc){tm.moonDisc.visible=tm.moonGlow.visible=false}if(tm.jdot)tm.jdot.visible=false;tm.breath.forEach(s=>s.material.opacity=0);porch(0);ep.winM.map=ep.winM.emissiveMap=ep.winTex[0];ep.winM.emissiveIntensity=1}
const DAY=(o)=>townState({day:1,t:o.t,steam:1,lamps:0,windows:0,crowd:true,...o});
const DARK=(o)=>townState({day:0,sunGone:true,crowd:false,windows:.4,amb:2.4,fogFar:110,lamps:0,...o});
function dalePose(o){const D=ep.dale;D.g.visible=true;D.g.position.set(o.x,o.sit?-.42:.25,o.z);D.g.rotation.y=o.ry??0;
 for(const k of[2,3])D.limbs[k].rotation.x=o.sit?-1.5:0;for(const k of[0,1])D.limbs[k].rotation.x=o.sit?-.5:0;
 D.faceM.map=tm.faces[o.face??'blank'];D.headPivot.rotation.set(o.lookUp?-o.lookUp*.5:0,0,0)}
const DALE={x:-9.35,z:DOORZ+1.1,ry:Math.PI/2,sit:1};
function ensureSky(){if(!tm.moonDisc){tm.moonDisc=new THREE.Mesh(new THREE.SphereGeometry(55,64,32),new THREE.MeshBasicMaterial({map:sm.moon.material.map,fog:false}));town.add(tm.moonDisc);
 tm.moonGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex('rgba(220,230,255,.9)','rgba(160,180,255,.2)'),transparent:true,fog:false,blending:THREE.AdditiveBlending,depthWrite:false}));tm.moonGlow.scale.set(200,200,1);town.add(tm.moonGlow);
 tm.jdot=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex('rgba(255,250,235,1)','rgba(255,220,170,.3)'),transparent:true,fog:false,blending:THREE.AdditiveBlending,depthWrite:false}));town.add(tm.jdot);tm.moonDisc.visible=tm.moonGlow.visible=tm.jdot.visible=false}}
const SUNCAM=(t,d)=>camLook(V(-3,1.0,6),V(lerp(.5,1,t/d),lerp(22,30,t/d),-30),lerp(62,56,t/d));
function clk(h,m,red,sub){return clockHud(`${h}:${String(m).padStart(2,'0')}`,red,sub)}
S.hook=(t,s,f)=>{hideActors();const a=s.P[1][0]-.12,b=s.P[2][0]-.12;
 if(t<a){DAY({t});SUNCAM(t,a);setHud(clk(12,'00',false,'EXACTLY')+'<div class="k">PM</div>',1);return 'town'}
 if(t<b){const lt=t-a;DAY({t:t+3});camLook(V(-2,1.8,lerp(18,15,lt/(b-a))),V(-1,2.5,-30),50);setHud(`<div class="k">THE SUN IS ALREADY GONE</div><div class="mid">NOBODY NOTICES</div>`,1);return 'town'}
 spaceReset();const lt=t-b,d=s.d-b;sm.earth.visible=true;sm.earth.position.set(46,0,0);sm.earth.scale.setScalar(2.2);sm.sunLight.position.set(-100,0,0);sm.sunLight.target.position.set(46,0,0);
 sm.shell.visible=true;sm.shell.scale.setScalar(lerp(14,30,lt/d));sm.shell.material.uniforms.uI.value=1.3;camLook(V(lerp(18,24,lt/d),14,90),V(26,0,0),50);
 setHud(`<div class="k">LAST SUNLIGHT ARRIVES IN</div><div class="big gold">${mmss(lerp(470,420,lt/d))}</div>`,1);return 'space'};
S.noon=(t,s,f)=>{hideActors();const a=s.P[1][0]-.12,b=s.P[2][0]-.12,bo=EV.blackout-s.start;
 if(t<a){DAY({t:t+4});const kid=tm.people[2].g.position;camLook(V(-4.6,1.5,kid.z-7+t*.1),V(-7.4,1.6,kid.z+1),45);setHud('',0);return 'town'}
 const dark=t>=bo;
 if(dark)DARK({t,walk:0,walkT:bo+20,lookUp:ss(bo+.2,bo+1.2,t),scared:true,crowd:true});else DAY({t:t+20});
 camLook(V(2.5,2.2,14-(t-a)*.4),V(-2,3.2,-20),50);if(dark&&t<bo+.25)shake(f,.25);black.style.opacity=dark&&t<bo+.05?1:0;
 const m=t<a+.9?7:8;setHud(dark?'':clk(12,'0'+m,m===8),dark?0:1);return 'town'};
S.dark=(t,s,f)=>{hideActors();ensureSky();const a=s.P[1][0]-.12,b=s.P[2][0]-.12,c=s.P[3][0]-.12;
 if(t<a){DARK({t,walk:0,walkT:EV.blackout+20,lookUp:1,scared:true,crowd:true});camLook(V(0,3.5+t*.1,28-t*1.2),V(0,4,-30),55);setHud('',0)}
 else if(t<b){DARK({t});const bz=tm.birds[3].position;camLook(V(-6.2,6.4,bz.z+2+(t-a)*.2),V(-8.7,8.6,bz.z-1),38);setHud(`<div class="k">THE BIRDS</div><div class="mid">STOPPED SINGING</div>`,1)}
 else if(t<c){DARK({t,lookUp:1});const off=EV.moon_off-s.start;const k=1-ss(off,off+.35,t);tm.moonDisc.visible=tm.moonGlow.visible=true;const mp=V(-60,520,-700);tm.moonDisc.position.copy(mp);tm.moonGlow.position.copy(mp);
  tm.moonDisc.material.color.setScalar(lerp(.04,1.6,k));tm.moonGlow.material.opacity=k*.8;tm.moonDisc.rotation.y=2.1;camLook(V(2,1.6,10),V(-60,lerp(380,470,(t-b)/(c-b)),-700),35);setHud('',0)}
 else{DARK({t});tm.jdot.visible=true;tm.jdot.position.set(120,600,-800);tm.jdot.scale.setScalar(26);const k=ease(clamp((t-c)/2.2));camLook(V(0,1.7,12),V(36,180,-240),lerp(55,9,k));
  setHud(`<div class="mid gold">JUPITER</div><div class="k">STILL SHINING · ~1 MORE HOUR</div>`,ss(c+1,c+1.4,t))}
 return 'town'};
S.lights=(t,s,f)=>{hideActors();const a=s.P[1][0]-.12,b=s.P[2][0]-.12,on=EV.lamps_on-s.start;
 const lampOn=(seed,L)=>ss(on+seed*.9,on+seed*.9+.06,t)*(L.z<=LASTZ?1:1);
 if(t<a){DARK({t,lamps:lampOn,windows:.4});camLook(V(1.5,2.4,46-t*.5),V(-1,3.6,-60),50);setHud('',0)}
 else if(t<b){const lt=t-a;DARK({t,lamps:1,crowd:true,walk:1,walkT:30+lt*2.4,windows:lerp(.4,.9,lt/(b-a)),scared:true});camLook(V(-2,2.0,20-lt*.4),V(-8,2.2,-10),50);setHud(`<div class="mid">EVERYONE<br>LOCKED THEIR DOORS</div>`,1)}
 else{const lt=t-b,d=s.d-b;DARK({t,lamps:1,windows:.9});porch(1);dalePose({...DALE,face:'blank'});camLook(V(-5.6,1.8,DOORZ+lerp(7,5.5,lt/d)),V(-9.4,1.4,DOORZ+1.1),45);
  const n=Math.max(1,Math.floor(lt*1.4)+1);setHud(`<div class="k">MR. DALE COUNTS</div><div class="big">${n}</div>`,ss(1.0,1.3,lt))}
 return 'town'};
S.frost=(t,s,f)=>{hideActors();const a=s.P[1][0]-.12,b=s.P[2][0]-.12;const fr=ss(0,s.d*.7,t)*.9+.1;
 DARK({t,lamps:1,windows:.6,frost:fr,iceOn:.95,amb:2.2,fogFar:90,leafDead:.6});
 if(t<a){const car=tm.cars[2].position;camLook(V(car.x-4.5+t*.12,.9,car.z+5),V(car.x,.8,car.z-2),45);setHud(`<div class="k">MIDNIGHT</div><div class="big ice">${Math.round(lerp(18,-2,t/a))}°C</div>`,1)}
 else if(t<b){camLook(V(0,2.2,30-(t-a)),V(0,4,-100),50);setHud(`<div class="k">TODAY'S DATE</div><div class="mid">JULY 14</div>`,1)}
 else{const lt=t-b;heroPose({x:-7.4,z:5,t,ry:0,face:'scared'});const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);
  camLook(V(hp.x+.45,hp.y+.1,hp.z+1.9),V(hp.x,hp.y+.25,hp.z),40);
  tm.breath.slice(0,3).forEach((sp,i)=>{const ph=((lt*.7+i*.33)%1);sp.material.opacity=Math.sin(ph*Math.PI)*.6;sp.position.set(hp.x,hp.y+.2+ph*.25,hp.z+.5+ph*.7);sp.scale.setScalar(.25+ph*.6)});setHud('',0)}
 return 'town'};
S.morning=(t,s,f)=>{hideActors();const a=s.P[1][0]-.12,b=s.P[2][0]-.12,c=s.P[3][0]-.12,back=EV.sun_back-s.start;const lit=t>=back;
 if(!lit)DARK({t,lamps:1,windows:.6,frost:.9,amb:2.0});else DAY({t:t+40,crowd:false,frost:.9*(1-ss(back,back+6,t))+.25});
 if(t<a){camLook(V(0,2.4,30-t*.4),V(0,4,-100),50);setHud(`<div class="k">DARKNESS FOR</div><div class="big">24 HRS</div>`,1)}
 else if(t<c){SUNCAM(t-a,c-a);setHud(lit?'':clk(12,'00',false,'NEXT DAY'),lit?0:1);flash.style.opacity=lit?Math.max(0,.85-(t-back)/.5):0}
 else{SUNCAM(t-a,s.d-a);setHud(`<div class="k">EXACTLY WHERE</div><div class="mid gold">IT LEFT</div>`,1)}
 return 'town'};
S.twist=(t,s,f)=>{hideActors();const P_=s.P.map(p=>p[0]-.12);const [a,b,c,d,e]=P_.slice(1);
 if(t<a){DAY({t:t+50,walk:1,lookUp:.6,frost:.2});camLook(V(-2,1.9,16-t*.4),V(-1,2.6,-30),50);setHud('',0);return 'town'}
 if(t<c){DAY({t:t+50,crowd:false,frost:.2});dalePose({...DALE,face:'blank'});const lt=t-a;
  if(t<b)camLook(V(-5.8,1.8,DOORZ+6.5-lt*.3),V(-9.4,1.4,DOORZ+1.1),45);else camLook(V(-7.2,2.15,DOORZ+1.5),V(-9.35,2.15,DOORZ+1.1),lerp(42,32,(t-b)/(c-b)));
  const sec=478+Math.floor(lt);setHud(`<div class="k">STILL COUNTING</div><div class="big">${Math.floor(sec/60)}:${String(sec%60).padStart(2,'0')}</div>`,1);return 'town'}
 if(t<d){spaceReset();const lt=t-c;sm.sun.visible=true;sm.earth.visible=true;sm.earth.position.set(70,0,0);sm.earth.scale.setScalar(2.2);sm.sunLight.position.set(-100,0,0);sm.sunLight.target.position.set(70,0,0);
  sm.stream.visible=true;sm.stream.material.opacity=.9;const arr=sm.stream.geometry.attributes.position.array,bb=sm.streamBase;
  for(let i=0;i<arr.length;i+=3){const u=(bb[i]+lt*.12)%1;arr[i]=lerp(10,63,u);arr[i+1]=bb[i+1]*lerp(6,4,u);arr[i+2]=bb[i+2]*lerp(6,4,u)}sm.stream.geometry.attributes.position.needsUpdate=true;
  camLook(V(35,24,95),V(35,0,0),48);setHud(`<div class="k">SUNLIGHT TAKES</div><div class="big gold">8:20</div><div class="k">TO REACH US</div>`,1);return 'space'}
 DAY({t:t+60,crowd:false,frost:.15});SUNCAM(t-d,s.d-d);const g=EV.gone-s.start;const flick=t>g&&t<g+.18;if(flick)townState({day:1,t,sunGone:true,crowd:false,lamps:0,windows:0});
 setHud(t>g?`<div class="k">THE SUN, RIGHT NOW</div><div class="mid red">GONE?</div>`:'',t>g?1:0);return 'town'};
S.cta=(t,s,f)=>{hideActors();const end=s.d;DAY({t:t+70,crowd:false});SUNCAM(t+3,end+3);if(t>end-.3)townState({day:0,sunGone:true,t,crowd:false,lamps:0,windows:0});
 setHud('',0);cta.style.opacity=ss(s.P[0][1]-.1,s.P[0][1]+.3,t);cta.innerHTML='Would YOU go outside?<br><span style="color:#ffd23c">Tell me in the comments ↓</span>';black.style.opacity=t>end-.08?1:0;return 'town'};
'''
s=s[:a]+scenes+s[b:]
R("flash.style.opacity=0;black.style.opacity=0;cta.style.opacity=0;","flash.style.opacity=0;black.style.opacity=0;cta.style.opacity=0;if(cssF)cssF.style.filter='';if(typeof sep!==\"undefined\")sep.style.opacity=0;")
open(f'{S}/web/ep3.html','w').write(s)
