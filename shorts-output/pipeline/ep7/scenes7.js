const orb=(tg,yaw,pitch,dist)=>tg.clone().add(V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(dist));
const pup=L.makeDog({fur:0x9aa3ad,spot:0,collar:0x2f7fe0});sc.add(pup.g);ACT.push(pup.g,ball,oldCollar);
const B=dog1;// Biscuit: one model, always the same look
const head=P=>wp(P.head);
const ang=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z);
function path(pts,u){u=clamp(u)*(pts.length-1);const i=Math.min(Math.floor(u),pts.length-2);return lerpV(pts[i],pts[i+1],u-i)}
// @@FRAME
function room(mode){yard.visible=false;bed.visible=true;
 if(mode==='day'){preset('day',V(BX,0,0),{sunI:.3,hemiI:1.15,fillI:1.1,fogN:200,fogF:400,exp:1.0});winMesh.material.map=winDay;lamp.position.set(BX+9.6,5.2,-3.6);lamp.intensity=25}
 else{preset('night',V(BX,0,0),{sunI:.35,hemiI:.55,fillI:.25,fogN:200,fogF:400});winMesh.material.map=winNight;lamp.position.set(BX+2.9,4.4,-3.9);lamp.intensity=70;fill.color.set(0x8fa6ff)}
 winMesh.material.needsUpdate=true}
const TALL=5.3;// boy height at scale 1
// ---------------- SHOTS (scene-local times). x:true = crossfade into this shot
const SH=[
// 1 HOOK: the town, then the boy and Biscuit
{sc:'hook',a:0,b:3.6,f(st,lt,T){preset('morning',V(0,0,0),{az:70,el:22,ext:16});
  const u=clamp(st/3.6),pB=path([V(.5,0,-6),V(-2.5,0,-1.5),V(-5,0,3.5)],u),pD=path([V(-.6,0,-4.5),V(-3.8,0,0),V(-6.2,0,5.2)],u);
  L.poseHuman(boy,{t:T,x:pB.x,z:pB.z,ry:ang(V(.5,0,-6),V(-5,0,3.5)),scale:.66,run:true,eyes:'happy',mouth:'grin',seed:1});
  L.poseDog(B,{t:T,x:pD.x,z:pD.z,ry:ang(V(-.6,0,-4.5),V(-6.2,0,5.2)),scale:.6,run:true,pant:true,wag:1,seed:1});
  const e=ease(u);camSet({pos:lerpV(V(30,30,58),V(9,6.2,21),e),look:lerpV(V(-2,2,-6),V(-3.5,1.6,1.5),e),fov:36,ap:.5,T,shake:.3})}},
{sc:'hook',a:3.6,b:6.26,f(st,lt,T){preset('morning',V(-3,0,3),{az:70,el:22,ext:14});
  const x=lerp(-8,1,st/2.66);L.poseHuman(boy,{t:T,x,z:-.5,ry:Math.PI/2,scale:.66,run:true,eyes:'happy',mouth:'grin',seed:1,look:.3});
  L.poseDog(B,{t:T,x:x+1.6,z:.8,ry:Math.PI/2,scale:.6,run:true,pant:true,wag:1,seed:1,look:-.3});
  frameCam(T,{subs:[boy,B],yaw:.15,pitch:.3,fov:50,fill:.5})}},
// 2 HOME: Biscuit arrives
{sc:'home',a:0,b:3.3,x:true,f(st,lt,T){preset('day',V(0,0,0),{az:60,el:36,ext:12});
  const MP=V(1.2,0,-.8),BP=V(-1.2,0,1.6);const mry=ang(MP,BP);
  L.poseHuman(mom,{t:T,x:MP.x,z:MP.z,ry:mry,scale:1.06,kneel:true,hold:lt<1.1,reach:lt>=1.1?.4:0,eyes:'happy',mouth:'smile',seed:3});
  const k=lt<2.2?ss(1.8,2.3,lt):1;L.poseHuman(boy,{t:T,x:BP.x,z:BP.z,ry:mry+Math.PI,scale:.6,eyes:lt<1.4?'wide':'happy',mouth:lt<1.4?'o':'grin',seed:1,kneel:lt>2.2,hug:lt>2.4?.8:0,lean:.3,clap:lt>1.2&&lt<2.0});
  const fw=V(Math.sin(mry),0,Math.cos(mry));let pp,py=0,run=false;
  if(lt<1.0){pp=MP.clone().addScaledVector(fw,1.05);py=1.55}else if(lt<1.25){pp=MP.clone().addScaledVector(fw,1.15);py=lerp(1.55,0,ss(1.0,1.25,lt))}else{pp=lerpV(MP.clone().addScaledVector(fw,1.15),BP.clone().addScaledVector(fw,-.85),ss(1.25,2.4,lt));run=lt<2.4}
  L.poseDog(B,{t:T,x:pp.x,y:py,z:pp.z,ry:mry,scale:.4,run,pant:true,wag:1.2,lookUp:lt>2.4?.5:.1,seed:1});
  frameCam(T,{subs:[mom,boy,B],yaw:.2,pitch:.3,fov:50,fill:.7})}},
{sc:'home',a:3.3,b:5.37,f(st,lt,T){preset('day',V(0,0,0),{az:60,el:36,ext:12});
  const MP=V(1.2,0,-.8),BP=V(-1.2,0,1.6);const mry=ang(MP,BP);const fw=V(Math.sin(mry),0,Math.cos(mry));
  L.poseHuman(mom,{t:T,x:MP.x,z:MP.z,ry:mry,scale:1.06,kneel:true,clap:true,eyes:'happy',mouth:'grin',seed:3});
  L.poseHuman(boy,{t:T,x:BP.x,z:BP.z,ry:mry+Math.PI,scale:.6,kneel:true,hug:.8,lean:.3,eyes:'happy',mouth:'grin',seed:1,tilt:.15});
  const pp=BP.clone().addScaledVector(fw,-.85);L.poseDog(B,{t:T,x:pp.x,y:.15,z:pp.z,ry:mry,scale:.4,pant:true,wag:1.3,lookUp:.55,seed:1});
  frameCam(T,{subs:[boy,B,mom],own:[boy,B,mom],yaw:-.25,pitch:.3,fov:50,fill:lerp(.62,.68,st/2),ap:1.0})}},
// 3 GROWING UP montage
{sc:'grow',a:0,b:3.8,x:true,f(st,lt,T){preset('golden',V(0,0,1),{az:60,el:16,ext:14});const age=.66;
  const BP=V(-5,0,1);const thr=ss(.55,.75,st);L.poseHuman(boy,{t:T,x:BP.x,z:BP.z,ry:Math.PI/2+(st>2?-.2:0),scale:age,five:st<.75?ss(.2,.55,st):0,reach:st>=.75&&st<1.2?1:0,eyes:'happy',mouth:st>.8?'grin':'smile',seed:1,jump:st>2.2&&st<2.9?.5:0});
  let bp;if(st<.8){bp=V(-4.5,2.4+.9*thr*0,1)}else if(st<1.7){const u=(st-.8)/.9;bp=V(lerp(-4.5,5,u),2.4+Math.sin(u*Math.PI)*4.5-u*2.2,lerp(1,2.5,u))}else if(st<2.15){const u=(st-1.7)/.45;bp=V(lerp(5,6.4,u),.24+Math.sin(u*Math.PI)*.8,lerp(2.5,2.8,u))}else bp=null;
  let dp,dry,run=true;if(st<.85){dp=V(-3.6,0,2.4);dry=Math.PI/2;run=false}else if(st<2.2){dp=lerpV(V(-3.6,0,2.4),V(5.8,0,2.8),ss(.85,2.2,st));dry=Math.PI/2}else{dp=lerpV(V(5.8,0,2.8),V(-2.6,0,2.2),ss(2.3,3.8,st));dry=-Math.PI/2}
  L.poseDog(B,{t:T,x:dp.x,z:dp.z,ry:dry,scale:.6,run,sit:!run,pant:true,wag:1,seed:1});
  ball.visible=true;if(bp)ball.position.copy(bp);else{const m=wp(B.jaw);ball.position.copy(m).add(V(0,-.02,0))}
  frameCam(T,{subs:[V(-5.5,0,1),V(-5,5.5,1),V(6.5,0,2.8),V(6.5,3,2.8)],yaw:.3+st*.02,pitch:.28,fov:46,fill:.85,ap:.6})}},
{sc:'grow',a:3.8,b:7.3,x:true,f(st,lt,T){preset('autumn',V(-5,0,11),{az:40,el:24,ext:12});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));
  const x=lerp(-11,-3.5,st/3.5);L.poseHuman(boy,{t:T,x,z:12.3,ry:Math.PI/2,scale:.74,walk:true,eyes:'happy',mouth:'smile',seed:1,look:-.35,lookDown:.3});
  L.poseDog(B,{t:T,x:x+.4,z:11.0,ry:Math.PI/2,scale:.62,walk:true,wag:.7,lookUp:.35,look:.3,seed:1});
  LAMPS[2].visible=false;frameCam(T,{subs:[boy,B],yaw:.12,pitch:.12,fill:.55})}},
{sc:'grow',a:7.3,b:11.0,x:true,f(st,lt,T){room('night');const s=.8;
  L.poseHuman(boy,{t:T,scale:s,eyes:'closed',mouth:'small',blink:false,seed:1});boy.g.rotation.set(-Math.PI/2,0,0);boy.g.position.set(BX-1.3,2.7+.5*s,.4);
  boy.arms[0].rotation.set(0,0,.1);boy.arms[1].rotation.set(-.5,0,-.3);boy.body.scale.y=1+Math.sin(T*1.6)*.015;
  L.poseDog(B,{t:T,x:BX-3.6,y:2.68,z:-1.2,ry:.2,scale:.6,lie:true,headDown:.45,lid:1,blink:false,seed:1});B.body.scale.y=1+Math.sin(T*1.4)*.02;
  frameCam(T,{subs:[boy,B],yaw:1.57,pitch:.5,fill:lerp(.72,.8,st/3.7),shake:.4})}},
{sc:'grow',a:11.0,b:15.18,x:true,f(st,lt,T){preset('dusk',V(-12,0,-1),{az:55,el:6,ext:10,exp:1.05});
  L.poseHuman(boy,{t:T,x:-12.6,z:-.8,ry:.96,scale:.86,sit:true,eyes:'open',mouth:'smile',seed:1,look:.35,tilt:.1});
  L.poseDog(B,{t:T,x:-11.0,z:-1.7,ry:.96,scale:.64,sit:true,wag:.3,seed:1,look:-.3});
  frameCam(T,{subs:[boy,B],yaw:.7,pitch:.12,fill:lerp(.45,.52,st/4.18),up:.8,ap:.6})}},
// 4 THE QUESTION: desk
{sc:'desk',a:0,b:4.4,x:true,f(st,lt,T){room('day');
  L.poseHuman(boy,{t:T,x:BX+8,z:-2.1,ry:Math.PI,scale:1,sit:true,sitH:1.58,hold:true,eyes:'open',mouth:'small',seed:1,lookDown:.45});boy.arms[1].rotation.x+=Math.sin(T*9)*.06;
  L.poseDog(B,{t:T,x:BX+3.4,z:-.6,ry:1.25,scale:.66,lie:true,headDown:.35,lid:.5,seed:1});
  frameCam(T,{subs:[boy,B],yaw:1.35,pitch:.3,fill:lerp(.8,.88,st/4.4),ap:.7})}},
{sc:'desk',a:4.4,b:7.8,f(st,lt,T){room('day');
  L.poseHuman(boy,{t:T,x:BX+8,z:-2.1,ry:Math.PI,scale:1,sit:true,sitH:1.58,eyes:'open',mouth:'small',seed:1,lookDown:.45});
  const n=Math.floor(clamp((st+.4)/3.0)*96);const[lx,ly]=drawPage(n);const px=1.12+(lx/768-.5)*2.15,pz=(ly/1024-.5)*2.9;
  pencil.position.set(px+.04,.1+Math.abs(Math.sin(st*22))*.03,pz+.02);pencil.rotation.set(1.1,0,-.35);hand.position.set(px+.32,.32,pz+.75);hand.scale.setScalar(.5);hand.visible=pencil.visible=true;
  const nc=wp(note);boy.g.visible=false;camSet({pos:nc.clone().add(V(.35,6.2,2.6)),look:nc.clone().add(V(.35,0,.05)),fov:30,ap:1.1,T,shake:.5})}},
{sc:'desk',a:7.8,b:10.11,f(st,lt,T){room('day');const tr=ss(.1,.9,st);
  L.poseHuman(boy,{t:T,x:BX+8,z:-2.1,ry:Math.PI+tr*.55,scale:1,sit:true,sitH:1.58,eyes:'open',mouth:'small',seed:1,look:tr*.75,lookDown:.25,tilt:ss(1.2,1.8,st)*.12});
  L.poseDog(B,{t:T,x:BX+3.4,z:-.6,ry:1.25,scale:.66,lie:true,headDown:.25,lid:.45,seed:1,wag:.2});
  frameCam(T,{subs:[boy,B],yaw:1.2,pitch:.25,fill:lerp(.85,.9,st/2.3),ap:.9})}},
// 5 THE DAY: under their tree
{sc:'day',a:0,b:4.1,x:true,f(st,lt,T){preset('autumn',V(-10,0,0),{az:35,el:18,ext:14});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));
  ball.visible=true;ball.position.set(-5.2,.24,3.6);
  const u=ss(.2,3.1,st);const p=lerpV(V(-6.2,0,2.6),V(-12.8,0,-.6),u);const lk=ss(3.0,3.9,st);
  L.poseDog(B,{t:T,x:p.x,z:p.z,ry:u<.98?ang(V(-6.2,0,2.6),V(-12.8,0,-.6)):lerp(ang(V(-6.2,0,2.6),V(-12.8,0,-.6)),Math.PI/2,lk),scale:.66,walk:u<.98,lieK:u>=.98?lk:null,headDown:.35,lid:.4,tailDown:true,seed:1});
  frameCam(T,{subs:[B,V(-15,0,-3),V(-15,5,-3)],yaw:.55,pitch:.2,fill:.85,ap:.6})}},
{sc:'day',a:4.1,b:8.4,f(st,lt,T){preset('autumn',V(-10,0,0),{az:35,el:18,ext:14});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));
  ball.visible=true;ball.position.set(-5.2,.24,3.6);
  L.poseDog(B,{t:T,x:-12.8,z:-.6,ry:Math.PI/2,scale:.66,lie:true,headDown:.35,lid:.55,seed:1});
  const BS=V(-9.4,0,-.1);const u=ss(0,2.4,st);const p=lerpV(V(-4.5,0,5.2),BS,u);const k=ss(2.5,3.2,st);
  L.poseHuman(boy,{t:T,x:p.x,z:p.z,ry:u<.99?ang(V(-4.5,0,5.2),BS):lerp(ang(V(-4.5,0,5.2),BS),-1.72,ss(2.3,2.8,st)),scale:1,walk:u<.99,sitK:k>0?k:null,eyes:'sad',mouth:'flat',seed:1,lookDown:.35});
  frameCam(T,{subs:[boy,B],yaw:-.8,pitch:.2,fill:.7,ap:.7})}},
{sc:'day',a:8.4,b:10.75,f(st,lt,T){preset('autumn',V(-10,0,0),{az:35,el:18,ext:12});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));
  const up=ss(.15,.85,st);L.poseDog(B,{t:T,x:-12.8,z:-.6,ry:Math.PI/2,scale:.66,lie:true,headDown:lerp(.35,-.05,up),lid:lerp(.55,.15,up),look:-.75*up,talk:talk('d',T),seed:1});
  L.poseHuman(boy,{t:T,x:-9.4,z:-.1,ry:-1.72,scale:1,sit:true,eyes:'sad',mouth:'flat',seed:1,lookDown:.35});
  frameCam(T,{subs:[B],yaw:.35,pitch:.15,fill:lerp(.5,.56,st/2.35),ap:1.2})}},
{sc:'day',a:10.75,b:12.26,f(st,lt,T){preset('autumn',V(-10,0,0),{az:35,el:18,ext:12});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));
  L.poseDog(B,{t:T,x:-12.8,z:-.6,ry:Math.PI/2,scale:.66,lie:true,headDown:-.05,lid:.15,look:-.75,seed:1});
  L.poseHuman(boy,{t:T,x:-9.4,z:-.1,ry:-1.72,scale:1,sit:true,eyes:'wide',mouth:'o',blink:false,seed:1,lookDown:.3});
  frameCam(T,{subs:[boy,head(B)],yaw:-.95,pitch:.12,fill:lerp(.6,.66,st/1.5),ap:1.1,shake:.2})}},
// 6 THE CONVERSATION
{sc:'talk',a:0,b:1.6,f(st,lt,T){convo(T,{beyes:'sad',btalk:talk('b',T)});frameCam(T,{subs:[boy,head(B)],yaw:-1.05,pitch:.12,fill:.62,ap:1.1})}},
{sc:'talk',a:1.6,b:6.9,f(st,lt,T){convo(T,{beyes:st>3.9?'cry':'sad',dtalk:talk('d',T)});frameCam(T,{subs:[boy,B],yaw:-.4,pitch:.2,fill:lerp(.72,.8,st/5.3),ap:.9})}},
{sc:'talk',a:6.9,b:9.2,f(st,lt,T){convo(T,{beyes:'cry',btalk:talk('b',T),rest:'frown'});frameCam(T,{subs:[head(boy),wp(boy.torso)],yaw:-1.22,pitch:.05,fill:lerp(.52,.58,st/2.3),ap:1.4})}},
{sc:'talk',a:9.2,b:16.58,f(st,lt,T){convo(T,{beyes:'cry',bmouth:'frown',dtalk:talk('d',T),reach:ss(3,4.5,st)*.6});const dh=head(B),bh=head(boy);
  const u=ease(ss(3.4,7.2,st));frameCam(T,{subs:[B,boy],yaw:lerp(-.9,-.35,u),pitch:lerp(.15,.35,u),fill:lerp(.7,.45,u),ap:lerp(1.2,.7,u)})}},
// 7 REST
{sc:'rest',a:0,b:4.6,x:true,f(st,lt,T){convo(T,{beyes:'closed',bmouth:'small',dlid:1,dhead:.55,reach:.55+Math.sin(T*1.2)*.08,dark:true});
  const u=ease(st/4.6);frameCam(T,{subs:[boy,B],yaw:.1,pitch:lerp(.3,.75,u),fill:lerp(.75,.42,u),ap:.7,shake:.3});
  const G=GRADE.uniforms;G.fade.value=ss(3.5,4.6,st)*.85;G.fadeCol.value.set(1,.97,.92)}},
// 8 YEARS LATER
{sc:'later',a:0,b:3.7,x:true,f(st,lt,T){preset('day',V(-3,0,11),{az:-30,el:34,ext:12});const G=GRADE.uniforms;G.fade.value=(1-ss(0,.8,st))*.85;G.fadeCol.value.set(1,.97,.92);
  const x=lerp(-10,-1.2,ss(0,3.2,st));gate.rotation.y=-ss(3.0,3.6,st)*1.2;
  L.poseHuman(boy,{t:T,x,z:12.3,ry:st<3.2?Math.PI/2:lerp(Math.PI/2,Math.PI,ss(3.2,3.6,st)),scale:1.12,walk:st<3.2,eyes:'open',mouth:'smile',seed:1,look:-.35,lookDown:.35});
  const px=x+1.3+Math.sin(T*2)*.3;L.poseDog(pup,{t:T,x:px,z:11.2,ry:Math.PI/2+Math.sin(T*2)*.3,scale:.36,run:true,pant:true,wag:1.4,seed:6});
  frameCam(T,{subs:[boy,pup],yaw:.12,pitch:.14,fill:.5,ap:.6})}},
{sc:'later',a:3.7,b:7.44,x:true,f(st,lt,T){room('night');endRoom(T,st,'place');
  frameCam(T,{subs:[boy,pup,V(BX+2.6,2.6,-4.4)],yaw:1.2,pitch:.25,fov:42,fill:lerp(.82,.9,st/3.74),ap:.8})}},
// 9 ENDING
{sc:'end',a:0,b:6.0,x:true,f(st,lt,T){room('night');endRoom(T,7+st,'sit');
  frameCam(T,{subs:[boy,pup,V(BX+2.5,2.6,-4.0)],yaw:1.0,pitch:.3,fov:42,fill:lerp(.8,.9,st/6),ap:.9})}},
{sc:'end',a:6.0,b:12.36,f(st,lt,T){room('night');endRoom(T,13+st,'sit');const u=ease(clamp(st/6.36));
  const c=wp(oldCollar);if(st<1.6){camSet({pos:c.clone().add(V(1.8,1.1,3.0)),look:c.clone().add(V(-.4,.1,0)),fov:32,ap:1.6,T,shake:.3})}else{const u=ease(ss(1.6,6.36,st));frameCam(T,{own:[boy,pup],fov:44,subs:[boy,pup,c],yaw:lerp(1.0,.85,u),pitch:lerp(.2,.42,u),fill:lerp(1.1,.55,u),ap:lerp(1.4,.7,u),shake:.3})};
  const G=GRADE.uniforms;G.fade.value=ss(10.3,12.2,st)}},
];
function convo(T,o){preset(o.dark?'dusk':'golden',V(-11,0,0),{az:35,el:o.dark?5:10,ext:10});leafM.color.set(0xd97a2a);grassMats.forEach(m=>m.color.set(0xe0d090));
 L.poseDog(B,{t:T,x:-12.8,z:-.6,ry:Math.PI/2,scale:.66,lie:true,headDown:o.dhead??-.05,lid:o.dlid??.2,look:o.dhead?-.4:-.75,talk:o.dtalk,seed:1,blink:o.dlid?false:undefined});
 L.poseHuman(boy,{t:T,x:-9.4,z:-.1,ry:-1.72,scale:1,sit:true,eyes:o.beyes,mouth:o.bmouth??'flat',talk:o.btalk,rest:o.rest??'flat',reach:o.reach,seed:1,lookDown:.3,blink:o.beyes==='closed'?false:undefined})}
function endRoom(T,st,mode){const s=1.12;
 L.poseDog(pup,{t:T,x:BX-2.0,y:2.68,z:1.8,ry:1.2,scale:.36,lie:true,headDown:.45,lid:1,blink:false,seed:6});pup.body.scale.y=1+Math.sin(T*1.6)*.025;
 oldCollar.visible=true;const rest=V(BX+2.5,2.6,-4.0);
 if(mode==='place'){const k=ss(.9,2.2,st);L.poseHuman(boy,{t:T,x:BX+3.0,z:-1.8,ry:Math.PI-.15,scale:s,reach:lerp(.9,.55,k),eyes:'sad',mouth:'small',seed:1,lookDown:.55});
  const h=wp(boy.arms[1]).add(V(0,-1.9*s,-.9));oldCollar.position.copy(lerpV(h,rest,k));oldCollar.rotation.set(lerp(0,Math.PI/2,k),0,0)}
 else{oldCollar.position.copy(rest);oldCollar.rotation.set(Math.PI/2,0,.3);
  L.poseHuman(boy,{t:T,x:BX+2.3,z:.4,ry:Math.PI/2+.25,scale:s,sit:true,sitH:0,reach:.5+Math.sin(T*1.1)*.06,eyes:st>14?'happy':'sad',mouth:'smile',seed:1,lookDown:.4,look:st>14?.0:-.6})}}
// segments: runs of shots joined by hard cuts
const SCN7={};for(const s of TL.scenes)SCN7[s.id]=s;
for(const s of SH){s.ga=SCN7[s.sc].start+s.a;s.gb=SCN7[s.sc].start+s.b}
const SEGS=[];SH.forEach((s,i)=>{if(i===0||s.x)SEGS.push([]);SEGS[SEGS.length-1].push(i)});
window.SEGS=SEGS.map(g=>({t0:SH[g[0]].ga,t1:SH[g[g.length-1]].gb}));
window.renderFrame=(f,seg)=>{const T=f/30;const ids=seg==null?SH.map((_,i)=>i):SEGS[seg];
 let i=ids.find(i=>T>=SH[i].ga&&T<SH[i].gb);if(i==null)i=T<SH[ids[0]].ga?ids[0]:ids[ids.length-1];const s=SH[i];
 reset(T);SIDEW.forEach(w=>w.visible=true);LAMPS.forEach(l=>l.visible=true);hand.visible=pencil.visible=false;ball.visible=false;oldCollar.visible=false;
 s.f(T-s.ga,T-SCN7[s.sc].start,T);
 if(window.FC){const c=window.FC;camSet({pos:V(...c[0]),look:V(...c[1]),fov:c[2]||35,ap:c[3]??1,T,shake:0})}
 comp.render();return s.sc+(i)}
window.ready=true;
