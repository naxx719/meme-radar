const orb=(tg,yaw,pitch,dist)=>tg.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist));
const DOGPORCH={x:4.3,y:.97,z:-10.6,ry:.35};// old dog on blanket, facing yard
function porchDay(T,o={}){preset(o.preset??'morning',V(3,0,-9),{az:o.az??-35,el:o.el??14,ext:10,exp:o.exp});
 L.poseDog(dogOld,{t:T,...DOGPORCH,scale:.78,lie:true,headDown:o.headDown??.1,lid:o.lid??.55,talk:o.talk,wag:o.wag??0,look:o.dlook??0,tilt:o.dtilt??0,seed:2,blink:o.dblink});
 if(!o.noBoy)L.poseHuman(boy,{t:T,x:o.bx??2.0,y:.9,z:o.bz??-9.3,ry:o.bry??1.25,kneel:true,lean:o.lean??.18,lookDown:o.blookDown??.35,look:o.blook??0,eyes:o.beyes??'sad',mouth:o.bmouth??'flat',talk:o.btalk,hug:o.hug,reach:o.reach,seed:1,tilt:o.btilt??0,blink:o.bblink})}
const dogFace=()=>wp(dogOld.head).add(V(0,.25,0));
const GATEDOG={x:.3,z:5.2,ry:0};
function gateWait(T,D,o={}){L.poseDog(D,{t:T,...GATEDOG,scale:o.scale??.64,sit:true,wag:o.wag??0,lookUp:.05,look:o.look??-.2,seed:4,lid:o.lid??.05,earsBack:o.earsBack,pant:o.pant})}
function rainLook(){const G=GRADE.uniforms;G.tint.value.set(.88,.94,1.04);G.sat.value=.85;G.vig.value=1.3}
function sepia(st,dur){const G=GRADE.uniforms;G.sepia.value=.72;G.vig.value=1.5;G.grain.value=.06;G.sat.value=.8;bloom.strength=.3;G.fade.value=Math.max(0,1-st/.3);G.fadeCol.value.set(1,.95,.85)}

const SC={
hook(lt,k,st,s,T){
 if(k===0){porchDay(T,{lid:lerp(1,.2,ss(.15,.9,lt)),headDown:.0,beyes:'sad'});const f=dogFace();
  camSet({pos:orb(f,.35+.25,.05,lerp(6.2,5.4,st/2)),look:f,fov:26,ap:2.4,T,shake:.5})}
 else{porchDay(T,{lid:.2,headDown:.0,beyes:'sad',blookDown:.4});const f=dogFace(),bh=wp(boy.head);const mid=f.clone().lerp(bh,.5);const t=ease(clamp(st/1.97));
  camSet({pos:orb(mid,1.0,lerp(.06,.14,t),lerp(7.5,12,t)),look:mid.add(V(0,-.1,0)),fov:40,ap:1.4,T})}
},
rule(lt,k,st,s,T){yard.visible=false;gma.visible=true;preset('day',V(GX,3,-4),{az:180,el:28,ext:10,sunI:3.4,hemiI:.7,fogN:200,fogF:400,fillI:1.4});fill.color.set(0xffd8b0);
 if(k===0){const ct=st;cat.eyes.forEach(e=>e.scale.y=lerp(1,.12,ss(.7,1.4,ct)));cat.head.rotation.set(-.1,Math.sin(ct*.8)*.06,lerp(0,.18,ss(.3,1.3,ct)));cat.tail.rotation.y=Math.sin(ct*2)*.3;
  const t=st/2;camSet({pos:V(GX+lerp(2.4,1.9,t),lerp(4.7,4.6,t),lerp(2.2,1.3,t)),look:V(GX-.45,4.55,-3.2),fov:30,ap:1.6,T})}
 else{const pan=ease(clamp(st/.3));const t=st;fish.rotation.y=Math.sin(t*1.5)*.25-.1;fish.position.y=4.5+Math.sin(t*2)*.05;const mo=fish.userData.mouth;const op=ss(.9,1.0,t)-ss(1.5,1.7,t);mo.scale.setScalar(1+op*1.2);
  bubbles.forEach((b,i)=>{const bt=(t*1.2+i*.27)%1;b.position.set(FX+Math.sin(i*2)*.15,4.7+bt*.9,-.9);b.visible=t>.9});
  const look=lerpV(V(FX-8,4.5,-3),V(FX,4.5,-1.3),pan);camSet({pos:V(FX+lerp(-4,0,pan),4.8,lerp(3.2,2.9,t/2)),look,fov:30,ap:2,blur:1+(1-pan)*5,T,shake:.6})}
},
gift(lt,k,st,s,T){preset('day',V(0,0,3),{az:-40,el:38,ext:12});party.visible=true;box.position.set(-1.2,0,3.2);box.rotation.y=.3;
 const pop=ss(.55,.85,lt);lid.position.set(-pop*1.2,1.9+pop*1.6-ss(.85,1.3,lt)*1.9,0);lid.rotation.set(0,0,pop*1.2+ss(.85,1.3,lt)*.6);
 L.poseHuman(mom,{t:T,x:-4.2,z:-.2,ry:.7,scale:1.06,clap:k===0,eyes:'happy',mouth:'grin',seed:3});
 if(k===0){const up=ss(.6,1.05,lt);L.poseDog(dog1,{t:T,x:-1.2,y:lerp(-.7,.85,up)+Math.sin(clamp((lt-.6)/.45)*Math.PI)*.4,z:3.2,ry:.5,scale:.4,pant:true,wag:1,lookUp:.3,seed:1});
  L.poseHuman(boy,{t:T,x:1.7,z:4.4,ry:-1.75,scale:.6,eyes:lt<.7?'wide':'happy',mouth:lt<.7?'o':'grin',jump:ss(.9,1.2,lt),seed:1});
  const t=st/2.76;camSet({pos:V(lerp(2.8,2.5,t),1.45,lerp(8.4,8.0,t)),look:V(-.6,2.0,3.4),fov:40,ap:1.3,T})}
 else{lid.position.set(-1.2,.2,0);lid.rotation.set(0,0,1.8);const B=V(2.2,0,5.0),ry=-2.5;const fw=V(Math.sin(ry),0,Math.cos(ry));
  if(k===1){L.poseHuman(boy,{t:T,x:B.x,z:B.z,ry,scale:.6,kneel:true,hug:.8,lean:.3,eyes:'happy',mouth:'grin',seed:1,tilt:.15});
   const pp=B.clone().addScaledVector(fw,1.05);L.poseDog(dog1,{t:T,x:pp.x,z:pp.z,ry:ry+Math.PI,scale:.4,pant:true,wag:1,lookUp:.5,seed:1,tilt:.2});
   const bh=wp(boy.head);const mid=bh.clone().lerp(wp(dog1.head),.5);const t=st/2.37;camSet({pos:orb(mid,ry-.9,.1,lerp(5.0,4.4,t)),look:mid,fov:32,ap:1.8,T})}
  else{L.poseHuman(boy,{t:T,x:B.x,z:B.z,ry,scale:.6,sit:true,eyes:'open',mouth:'small',seed:1,tilt:lerp(0,.25,ss(.2,.9,st)),lookDown:.3});
   const pp=B.clone().addScaledVector(fw,1.5);L.poseDog(dog1,{t:T,x:pp.x,z:pp.z,ry:ry+Math.PI,scale:.4,sit:true,wag:.4,tilt:lerp(0,-.35,ss(.5,1.1,st)),lookUp:.45,seed:1});
   const bh=wp(boy.head);const t=st/1.58;camSet({pos:orb(bh,ry+.38,-.12,lerp(3.0,2.6,t)),look:bh.clone().add(V(0,-.15,0)),fov:30,ap:2,T})}}
},
seven(lt,k,st,s,T){preset('day',V(0,0,9),{az:-50,el:34,ext:12});const age=.66;
 if(k===0){const z=12,x=lerp(-14,-7,lt/1.58);L.poseHuman(boy,{t:T,x,z,ry:Math.PI/2,scale:age,run:true,talk:talk('b',T),rest:'grin',eyes:'happy',seed:1});
  const bh=wp(boy.head);camSet({pos:orb(bh,Math.PI/2+.35,-.06,4.6),look:bh.clone().add(V(0,-.35,0)),fov:32,ap:1.2,T,shake:1.3})}
 else if(k===1){const t=clamp(st/3.16);gate.rotation.y=-ss(.5,.68,t)*1.3;
  let bx,bz,ry;if(t<.5){bx=lerp(-7,-.6,t/.5);bz=12;ry=Math.PI/2}else{const u=ss(.5,.8,t);bx=lerp(-.6,.1,u);bz=lerp(12,7.0,u);ry=Math.PI+.2*(1-u)}
  L.poseHuman(boy,{t:T,x:bx,z:bz,ry,scale:age,run:t<.8,eyes:'happy',mouth:'grin',seed:1,kneel:t>.82,hug:t>.82?.75:0,lean:.3});
  const up=t>.5;L.poseDog(dog2,{t:T,x:GATEDOG.x,z:lerp(5.2,5.6,ss(.6,.8,t)),ry:t<.5?-.5+t*.8:0,scale:.64,sit:!up,wag:t<.35?.5:1.3,pant:t>.35,lookUp:.1,seed:4,look:t<.5?-.4+.3*t:0,run:false});
  camSet({pos:V(lerp(2.2,1.9,t),1.9,lerp(1.4,2.2,t)),look:V(-.3,1.9,9.5),fov:34,ap:.9,T,focus:6.5})}
 else{gateWait(T,dog2,{wag:1.1,pant:true,look:-.1});const dh=wp(dog2.head);const t=st/1.18;
  camSet({pos:orb(dh.clone().add(V(0,.1,0)),-.75,.03,lerp(3.4,3.0,t)),look:dh.clone().add(V(0,.1,0)),fov:40,ap:2.2,T})}
},
clues(lt,k,st,s,T){const age=.69;
 if(k===0){preset('day',V(-6,0,0),{az:-60,el:30,ext:10});const t=clamp(st/2.76);
  L.poseHuman(boy,{t:T,x:-6.4,z:1.2,ry:.95,scale:age,kneel:true,five:ss(.05,.25,t),eyes:t<.55?'happy':'open',mouth:t<.55?'grin':t<.8?'small':'flat',seed:1,lookDown:.15});
  L.poseDog(dog2,{t:T,x:-4.4,z:2.35,ry:-2.1,scale:.62,sit:true,wag:t<.45?.6:.1,tilt:lerp(0,.4,ss(.35,.6,t)),lookUp:.25,seed:4});
  camSet({pos:V(lerp(-6.2,-6.0,t),1.7,lerp(7.2,6.6,t)),look:V(-5.35,1.85,1.7),fov:34,ap:1.3,T})}
 else{preset('rain',V(0,0,-8),{ext:10,fogN:8,fogF:70});rain.visible=true;rainLook();ground.material.color.set(0x8f9a8a);ground.material.roughness=.35;grassMats.forEach(m=>m.color.set(0xb0b8a8));
  if(k===1){L.poseDog(dog2,{t:T,x:-1.6,y:.9,z:-11.1,ry:.3,scale:.62,cower:true,earsBack:true,tailDown:true,lookUp:.15,look:Math.sin(T*3)*.25,seed:4});const dh=wp(dog2.head);
   updRain(T,V(0,0,-6.9),6,.9);const t=st/2.76;camSet({pos:orb(dh,.3,.08,lerp(5.6,4.8,t)),look:dh.clone().add(V(0,-.25,0)),fov:32,ap:1.6,T})}
  else{const t=clamp(st/1.97);L.poseHuman(mom,{t:T,x:-2.6,y:.9,z:-9.9,ry:.35,scale:1.06,eyes:t<.45?'open':'sad',mouth:'small',look:lerp(.45,-.5,ss(.3,.6,t)),lookDown:ss(.4,.8,t)*.3,seed:3});
   const mh=wp(mom.head);updRain(T,V(-1,0,-7.0),6,.8);camSet({pos:orb(mh,.35+.25,-.05,lerp(5.6,5.0,t)),look:mh.clone().add(V(0,-.1,0)),fov:30,ap:1.8,T})}}
},
grow(lt,k,st,s,T){
 if(k===0){preset('autumn',V(0,0,12),{ext:14});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));const age=.74;const x=lerp(-12,-3,st/1.97);
  bike.visible=true;bike.position.set(x,0,12);bike.rotation.y=Math.PI/2;bike.scale.setScalar(.82);bike.userData.wheels.forEach(w=>w.rotation.x=-st*7);
  L.poseHuman(boy,{t:T,x:x-.12,y:.18,z:12,ry:Math.PI/2,scale:age,bike:true,talk:talk('b',T),rest:'grin',eyes:'happy',seed:1});
  L.poseDog(dog2,{t:T,x:x+.4,z:10.3,ry:Math.PI/2,scale:.66,run:true,pant:true,wag:.8,seed:4});
  camSet({pos:V(x+2.4,2.6,18.2),look:V(x+.6,2.3,11.4),fov:38,ap:.9,T,shake:1.4})}
 else if(k===1){preset('golden',V(0,0,-6),{ext:10,az:60});const age=.86;
  L.poseHuman(boy,{t:T,x:-.9,y:0,z:-6.6,ry:.12,scale:age,sit:true,sitH:.12,talk:talk('b',T),rest:'small',eyes:'open',seed:1,look:.3});
  L.poseDog(dogOld,{t:T,x:1.25,z:-6.0,ry:-.4,scale:.72,lie:true,headDown:.2,lid:.35,wag:.2,seed:2});
  const t=st/1.18;camSet({pos:V(lerp(.9,.6,t),2.5,lerp(.6,-.2,t)),look:V(-.1,2.3,-6.4),fov:32,ap:1.4,T})}
 else{yard.visible=false;bed.visible=true;preset('night',V(BX,0,0),{sunI:.25,hemiI:.35,fogN:200,fogF:400});lamp.position.set(BX+3.2,6.2,-2.5);lamp.intensity=60;
  const n=Math.floor(clamp((st+.15)/2.2)*96);const [lx,ly]=drawPage(n);
  const px=1.12+(lx/768-.5)*2.15,pz=(ly/1024-.5)*2.9;pencil.position.set(px+.04,.1+Math.abs(Math.sin(st*22))*.03,pz+.02);pencil.rotation.set(1.1,0,-.35);hand.position.set(px+.5,.72,pz+1.45);hand.scale.setScalar(.8);hand.rotation.set(-.3,-.3,0);
  L.poseDog(dogOld,{t:T,x:BX-3.8,y:2.6,z:2.3,ry:2.4,scale:.5,lie:true,headDown:.4,lid:1,seed:2});
  const t=st/2.37;const nc=wp(note);camSet({pos:nc.clone().add(V(lerp(1.0,1.15,t),lerp(4.6,4.1,t),lerp(1.9,1.7,t))),look:nc.clone().add(V(1.05,0,-.15)),fov:30,ap:1.4,T,shake:.5})}
},
day(lt,k,st,s,T){
 if(k===0){porchDay(T,{lid:.6,headDown:.05,beyes:'sad',reach:.55,lean:.25});L.poseHuman(mom,{t:T,x:-.4,y:.9,z:-11.4,ry:.7,scale:1.06,eyes:'sad',mouth:'flat',seed:3,lookDown:.2});
  const f=dogFace(),bh=wp(boy.head);const mid=f.clone().lerp(bh,.5);const t=ease(clamp(st/3.16));camSet({pos:orb(mid,1.0,lerp(.22,.14,t),lerp(16,12.5,t)),look:mid,fov:40,ap:1.0,T})}
 else{const open=ss(2.75,3.1,st);porchDay(T,{lid:lerp(.55,.25,ss(1.2,2.2,st)),headDown:.0,beyes:'sad',reach:.55,lean:.25});dogOld.jaw.rotation.x=open*.22;dogOld.tongue.visible=false;
  const f=dogFace();const t=ease(clamp(st/3.16));camSet({pos:orb(f,.5,.05,lerp(6.5,3.2,t)),look:f,fov:28,ap:2,T,shake:.6})}
},
twist(lt,k,st,s,T){shk=.4;
 if(lt<2.368){porchDay(T,{lid:.22,headDown:.0,talk:talk('d',T),beyes:'sad',reach:.55,lean:.25,dlook:-.15});const f=dogFace();
  camSet({pos:orb(f,.5,.03,lerp(5.6,5.0,lt/2.37)),look:f,fov:26,ap:2.4,T})}
 else{porchDay(T,{lid:.22,beyes:'wide',bmouth:'o',reach:.0,lean:.1,blookDown:.12,bblink:false});const bh=wp(boy.head);
  camSet({pos:orb(bh,1.25,-.1,5.0),look:bh.clone().add(V(0,-.1,0)),fov:28,ap:2.2,T,shake:.3})}
},
truth(lt,k,st,s,T){sepia(lt,0);preset('golden',V(0,0,6),{ext:10,az:40,el:16});const MP=V(.4,0,7.3),mry=Math.PI-.15;
 if(k===0){L.poseHuman(mom,{t:T,x:MP.x,z:MP.z,ry:mry,scale:1.06,kneel:true,hold:true,eyes:'cry',mouth:'frown',lookDown:.6,seed:3});momCollar.visible=true;
  momCollar.position.copy(wp(mom.body)).add(V(Math.sin(mry)*1.3,-.5,Math.cos(mry)*1.3));momCollar.rotation.set(.3,mry,0);
  const mh=wp(mom.head);const t=st/4.34;camSet({pos:orb(mh.clone().add(V(0,-.6,0)),mry+.35,.05,lerp(6.2,5.0,t)),look:mh.clone().add(V(0,-1.0,0)),fov:32,ap:1.3,T})}
 else{L.poseHuman(mom,{t:T,x:MP.x,z:MP.z,ry:mry,scale:1.06,kneel:true,reach:ss(.4,1.4,st)*.8,eyes:'sad',mouth:'small',lookDown:.7,seed:3});
  const pp=V(MP.x+Math.sin(mry)*1.9,0,MP.z+Math.cos(mry)*1.9);L.poseDog(dog2,{t:T,x:pp.x,z:pp.z,ry:mry+Math.PI,scale:.36,sit:true,lookUp:.8,wag:ss(1.5,2.5,st)*.6,seed:5});
  const mh=wp(mom.head),ph=wp(dog2.head);const t=st/3.16;const lk=ph.clone().lerp(mh,.55);const cp=V(pp.x-.35,.8,pp.z-lerp(3.6,3.2,t));camSet({pos:cp,look:lk,fov:36,ap:1.4,T,focus:cp.distanceTo(ph)})}
 GRADE.uniforms.fade.value=Math.max(GRADE.uniforms.fade.value,ss(s.end-s.start-.2,s.end-s.start,lt)*.9);
},
one(lt,k,st,s,T){
 if(k===0){porchDay(T,{lid:.3,headDown:0,talk:talk('d',T),beyes:'cry',bmouth:'frown',reach:.4,lean:.22,dlook:-.2});const f=dogFace(),bh=wp(boy.head);
  const t=st/3.55;const cp=orb(f.clone().lerp(bh,.25),.8,.07,lerp(6.4,5.8,t));camSet({pos:cp,look:f.clone().lerp(bh,.25),fov:30,ap:2.0,T,focus:cp.distanceTo(f)})}
 else{sepia(st);preset('golden',V(0,0,7),{ext:10,az:40,el:14});const t=clamp(st/3.95);
  const walk=ss(.15,.6,t);const a=V(-3.6,0,3.6),b=V(.3,0,7.4);const p=lerpV(a,b,walk);L.poseDog(dog2,{t:T,x:p.x,z:p.z,ry:walk<.97?Math.atan2(b.x-a.x,b.z-a.z):0,scale:.38,walk:walk<.97,sit:walk>=.97,lookUp:.1,wag:0,seed:5});
  camSet({pos:V(1.3,1.25,lerp(4.0,4.6,t)),look:V(-.1,1.0,8.4),fov:34,ap:1.0,T,focus:3.6})}
},
years(lt,k,st,s,T){const seg=Math.floor(lt/BEAT);
 if(k===0){const list=['day','autumn','rain','snow','golden'];const n=list[Math.min(seg,4)];preset(n,V(0,0,8),{ext:10,fogN:n==='rain'||n==='snow'?20:70,fogF:n==='rain'||n==='snow'?120:300});
  if(n==='autumn'){leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090))}
  if(n==='rain'){rain.visible=true;rainLook();updRain(T,V(0,0,6.5),7,3);ground.material.color.set(0x8f9a8a);grassMats.forEach(m=>m.color.set(0xb0b8a8))}
  if(n==='snow'){snow.visible=true;updSnow(T,V(0,0,6));snowGround.visible=true;snowCaps.visible=true;grassMain.visible=grassFar.visible=flowers.visible=stems.visible=false;leafM.color.set(0xdfe8e8)}
  gateWait(T,seg>=3?dogOld:dog2,{scale:seg>=3?.7:.64,lid:seg>=3?.3:.05,earsBack:n==='rain',look:-.15});
  camSet({pos:V(1.9,2.2,.8),look:V(.1,1.7,9.0),fov:32,ap:.9,T,shake:.2})}
 else{preset('dusk',V(0,0,8),{ext:10});gateWait(T,dogOld,{scale:.7,lid:.35,look:-.3});const dh=wp(dogOld.head).add(V(0,.15,0));
  const t=st/1.58;camSet({pos:orb(dh,-1.0,.03,lerp(3.5,3.1,t)),look:dh,fov:40,ap:2.2,T})}
},
last(lt,k,st,s,T){
 if(k===0){porchDay(T,{preset:'golden',az:60,el:12,lid:.4,headDown:0,talk:talk('d',T),beyes:'cry',bmouth:'frown',reach:.4,lean:.22,dlook:-.25,dtilt:.1});const f=dogFace(),bh=wp(boy.head);
  const mid=f.clone().lerp(bh,.5);const t=st/3.55;camSet({pos:orb(mid,1.0,.08,lerp(9,8,t)),look:mid,fov:36,ap:1.6,T})}
 else{const tt=st;porchDay(T,{preset:'golden',az:60,el:12,lid:lerp(.45,.9,ss(.6,1.5,tt)),headDown:0,beyes:'cry',btalk:talk('b',T),rest:'frown',hug:.9,lean:.5,bx:2.9,bz:-9.6,bry:1.3,wag:tt>.9&&tt<1.3?1.4:0,dlook:-.2});
  const f=dogFace(),bh=wp(boy.head);const mid=f.clone().lerp(bh,.5);camSet({pos:orb(mid,1.05,.1,lerp(7.6,7.0,tt/1.58)),look:mid,fov:34,ap:1.6,T})}
},
end(lt,k,st,s,T){const G=GRADE.uniforms;
 if(k===0){preset('dusk',V(0,0,10),{ext:12});const t=clamp(st/4.34);const x=lerp(-9,-.4,ss(0,.72,t));L.poseHuman(boy,{t:T,x,z:12.2,ry:t<.72?Math.PI/2:lerp(Math.PI/2,Math.PI,ss(.72,.88,t)),scale:1,walk:t<.72,eyes:'open',mouth:'small',seed:1,look:t>.8?-.15:0});
  camSet({pos:V(x-7,6.2,20.5),look:V(lerp(x+3,.3,ss(.45,.9,t)),2.3,lerp(10.5,8.4,ss(.45,.9,t))),fov:38,ap:.9,T,focus:t<.6?7.5:9.5})}
 else{preset('dusk',V(0,0,9),{ext:10});postCollar.visible=true;postCollar.rotation.z=Math.sin(T*1.2)*.05;const t=ease(clamp(st/6.17));
  camSet({pos:V(lerp(3.6,2.45,t),lerp(2.6,2.3,t),lerp(17,12.2,t)),look:lerpV(V(.4,1.5,8.5),V(2.05,1.85,9.3),t),fov:34,ap:lerp(.8,1.8,t),T,shake:.3});
  G.fade.value=ss(s.end-s.start-.7,s.end-s.start,lt)}
}};

