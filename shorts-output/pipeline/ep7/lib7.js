// ===== Cozy-cinematic 3D toolkit (characters, sets, look) =====
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const RB=(w,h,d,r=.12,s=4)=>new RoundedBoxGeometry(w,h,d,s,Math.min(r,w/2-.001,h/2-.001,d/2-.001));
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t;
export const ss=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)};
export const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export const M=(c,o={})=>new THREE.MeshPhysicalMaterial({color:c,roughness:.42,clearcoat:.45,clearcoatRoughness:.35,envMapIntensity:.55,...o});
export const S=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.85,envMapIntensity:.35,...o});
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t}
export function mesh(g,m,p,par,cast=true){const o=new THREE.Mesh(g,m);o.position.set(...p);o.castShadow=cast;o.receiveShadow=true;par.add(o);return o}

// ---------- faces (canvas, cached per eye/mouth combination)
const faceCache={};
export function faceTex(eyes,mouth,opt={}){const key=eyes+'|'+mouth+'|'+(opt.lash?1:0)+'|'+(opt.lip||'');if(faceCache[key])return faceCache[key];
 const t=canvasTex(512,512,(x)=>{x.clearRect(0,0,512,512);x.fillStyle='#141414';x.strokeStyle='#141414';x.lineCap='round';x.lineJoin='round';
  const E=[180,332];
  const brow=(inner)=>{x.lineWidth=13;for(const[i,ex]of E.entries()){const s=i?1:-1;x.beginPath();x.moveTo(ex-s*30,150+inner*(-1));x.lineTo(ex+s*30,150+inner);x.stroke()}};
  if(eyes==='open'||eyes==='sad'||eyes==='cry'||eyes==='wide'){const rx=eyes==='wide'?27:22,ry=eyes==='wide'?47:eyes==='sad'||eyes==='cry'?34:40;
   for(const ex of E){x.fillStyle='#141414';x.beginPath();x.ellipse(ex,215,rx,ry,0,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(ex+7,200-(ry-34)*.5,6.5,0,7);x.fill()}
   if(eyes==='sad'||eyes==='cry'){x.strokeStyle='#141414';x.lineWidth=12;x.beginPath();x.moveTo(148,170);x.lineTo(200,152);x.moveTo(364,170);x.lineTo(312,152);x.stroke()}
   if(eyes==='cry'){x.fillStyle='rgba(120,190,255,.85)';for(const ex of E){x.beginPath();x.moveTo(ex-6,255);x.quadraticCurveTo(ex-14,300,ex-4,330);x.quadraticCurveTo(ex+8,300,ex+4,255);x.fill()}}
   if(opt.lash){x.strokeStyle='#141414';x.lineWidth=7;for(const[i,ex]of E.entries()){const s=i?1:-1;x.beginPath();x.moveTo(ex+s*18,182);x.lineTo(ex+s*34,170);x.stroke()}}}
  else if(eyes==='closed'){x.lineWidth=12;for(const ex of E){x.beginPath();x.moveTo(ex-24,222);x.quadraticCurveTo(ex,232,ex+24,222);x.stroke()}}
  else if(eyes==='happy'){x.lineWidth=14;for(const ex of E){x.beginPath();x.arc(ex,238,26,Math.PI*1.1,Math.PI*1.9);x.stroke()}}
  x.strokeStyle='#141414';x.fillStyle='#3b1414';
  const lip=opt.lip;
  if(mouth==='smile'){x.lineWidth=20;x.beginPath();x.arc(256,250,105,.22*Math.PI,.78*Math.PI);x.stroke()}
  else if(mouth==='small'){x.lineWidth=17;x.beginPath();x.arc(256,290,62,.25*Math.PI,.75*Math.PI);x.stroke()}
  else if(mouth==='flat'){x.lineWidth=16;x.beginPath();x.moveTo(222,345);x.lineTo(290,345);x.stroke()}
  else if(mouth==='frown'){x.lineWidth=17;x.beginPath();x.arc(256,412,62,1.25*Math.PI,1.75*Math.PI);x.stroke()}
  else if(mouth==='grin'||mouth.startsWith('t')){const k=mouth==='grin'?1:+mouth.slice(1)/10;const w=mouth==='grin'?92:50+k*25,h=mouth==='grin'?78:8+k*58;
   x.beginPath();if(mouth==='grin'){x.moveTo(256-w,318);x.quadraticCurveTo(256,318+h*2,256+w,318);x.closePath()}else x.ellipse(256,340,w,h/2,0,0,7);x.fill();
   x.save();x.clip();x.fillStyle='#e46a78';x.beginPath();x.ellipse(256,340+h*.55,w*.6,h*.4,0,0,7);x.fill();x.restore();x.lineWidth=9;x.stroke()}
  else if(mouth==='o'){x.beginPath();x.ellipse(256,345,26,36,0,0,7);x.fill();x.lineWidth=9;x.stroke()}
  if(lip){x.globalCompositeOperation='source-atop';x.fillStyle=lip;x.fillRect(150,290,212,140);x.globalCompositeOperation='source-over'}
 });faceCache[key]=t;return t}

// ---------- characters
function human(o){
 const g=new THREE.Group();const skin=M(0xf2c79f,{roughness:.5,clearcoat:.25});
 const shirt=M(o.shirt),rib=M(o.rib??o.shirt),pant=M(o.pants),shoe=M(o.shoes??0x161616,{roughness:.35,clearcoat:.7});
 const root=new THREE.Group();g.add(root);
 const torso=new THREE.Group();torso.position.y=2.4;root.add(torso);
 const body=new THREE.Group();torso.add(body);mesh(RB(2,2,1,.14),shirt,[0,0,0],body);
 if(o.zip){mesh(RB(1.2,.28,1.06,.1),rib,[0,1.0,0],body);mesh(RB(2.04,.26,1.04,.1),rib,[0,-.92,0],body);
  const zipM=M(0xc8ccd0,{roughness:.3,metalness:.4});mesh(new THREE.BoxGeometry(.09,1.75,.04),zipM,[0,-.05,.52],body);mesh(RB(.16,.26,.07,.03),zipM,[0,.68,.56],body)}
 if(o.collar)mesh(RB(1.3,.22,1.06,.1),rib,[0,1.0,0],body);
 const legs=[];for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.5,-1.0,0);torso.add(p);mesh(RB(1,1.2,1,.12),pant,[0,-.6,0],p);mesh(RB(1.02,.3,1.16,.13),shoe,[0,-1.25,.07],p);legs.push(p)}
 const headP=new THREE.Group();headP.position.set(0,1.05,0);torso.add(headP);const head=new THREE.Group();head.position.y=.62;headP.add(head);
 mesh(RB(1.18,1.18,1.18,.2),skin,[0,0,0],head);
 const faceM=new THREE.MeshBasicMaterial({map:faceTex('open','smile',o),transparent:true,depthWrite:false});const face=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.0),faceM);face.position.set(0,-.05,.595);head.add(face);
 o.hair(head);
 const arms=[];for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*1.5,.75,0);torso.add(p);mesh(RB(1,1.75,1,.13),shirt,[0,-.75,0],p);if(o.zip)mesh(RB(1.04,.24,1.04,.1),rib,[0,-1.55,0],p);mesh(RB(.9,.62,.9,.2),skin,[0,-1.95,0],p);arms.push(p)}
 g.traverse(m=>{if(m.isMesh)m.castShadow=true});
 return{g,root,torso,body,headP,head,face,faceM,legs,arms,opt:o,eyes:'open',mouth:'smile',scale:1}}
export function makeBoy(){return human({shirt:0x2f8f3e,rib:0x24722f,pants:0x5d646e,shoes:0x141414,zip:true,hair:(head)=>{
 const hairM=M(0x3fbf4a,{roughness:.32,clearcoat:.8}),hairD=M(0x2f9e3a,{roughness:.35,clearcoat:.8});
 mesh(RB(1.28,.42,1.28,.18),hairM,[0,.5,-.02],head);
 const spike=(p,rot,len,w,m)=>{const g=new THREE.ConeGeometry(w,len,4);g.translate(0,len/2,0);g.scale(1,1,.55);const o=new THREE.Mesh(g,m);o.position.set(...p);o.rotation.set(...rot);o.castShadow=true;head.add(o)};
 const HS=[[-.35,.25,-.15,.35,.8,.26],[0,.3,-.2,.05,.9,.27],[.35,.25,-.15,-.3,.85,.26],[-.42,-.1,-.4,.5,.85,.27],[-.1,-.05,-.45,.15,1.0,.28],[.25,-.05,-.4,-.25,.95,.28],[.5,-.1,-.35,-.6,.8,.26],
  [-.3,-.4,-.8,.35,.8,.27],[.05,-.42,-.85,0,.85,.27],[.38,-.4,-.8,-.35,.8,.27],[-.42,.52,.95,.35,.55,.2],[-.14,.55,1.05,.1,.6,.2],[.14,.55,1.05,-.1,.58,.2],[.42,.52,.95,-.35,.55,.2],
  [-.6,.2,0,1.15,.55,.2],[-.6,-.25,-.3,1.1,.55,.2],[.6,.2,0,-1.15,.55,.2],[.6,-.25,-.3,-1.1,.55,.2]];
 HS.forEach(([px,pz,tx,tz,len,w],i)=>spike([px,.55,pz],[tx,.2*(i%3-1),tz],len,w,i%2?hairM:hairD))}})}
export function makeMom(){return human({shirt:0xe8826a,pants:0x3d5a80,shoes:0xf2efe8,collar:true,lash:true,lip:'#b5384a',hair:(head)=>{
 const h=M(0x6b3e26,{roughness:.4,clearcoat:.6}),h2=M(0x5a321e,{roughness:.4,clearcoat:.6});
 mesh(RB(1.34,.5,1.34,.22),h,[0,.5,-.02],head);mesh(RB(1.38,1.9,.55,.22),h2,[0,-.35,-.48],head);
 mesh(RB(.3,1.5,1.0,.14),h,[-.66,-.2,-.05],head);mesh(RB(.3,1.5,1.0,.14),h,[.66,-.2,-.05],head);
 const bang=new THREE.Mesh(RB(1.25,.3,.3,.12),h);bang.position.set(.05,.47,.5);bang.rotation.z=-.12;head.add(bang)}})}
export function makeDog(o={}){
 const g=new THREE.Group();const fur=M(o.fur??0xd9a35f,{roughness:.55,clearcoat:.3}),cream=M(0xf3dfb8,{roughness:.55,clearcoat:.3}),spotM=M(0x7a4a24,{roughness:.55,clearcoat:.3});
 const black=M(0x0b0b0b,{roughness:.12,clearcoat:1}),pink=M(0xe97a88,{roughness:.4}),dark=M(0x401414,{roughness:.8});
 const root=new THREE.Group();g.add(root);const body=new THREE.Group();body.position.y=1.9;root.add(body);
 mesh(RB(1.55,1.45,2.7,.42),fur,[0,0,0],body);mesh(RB(1.2,.5,1.9,.2),cream,[0,-.55,.15],body);
 const legs=[];for(const[x,z]of[[-.48,.92],[.48,.92],[-.48,-.92],[.48,-.92]]){const p=new THREE.Group();p.position.set(x,-.45,z);body.add(p);mesh(RB(.5,1.15,.52,.2),fur,[0,-.5,0],p);mesh(RB(.58,.26,.7,.12),cream,[0,-1.1,.08],p);legs.push(p)}
 const tail=[];let par=body;for(let i=0;i<3;i++){const p=new THREE.Group();p.position.set(0,i?0:.5,i?-.32:-1.3);par.add(p);mesh(RB(.26-i*.04,.26-i*.04,.42,.1),i==2?cream:fur,[0,0,-.18],p);p.rotation.x=i?-.25:.7;tail.push(p);par=p}
 const neck=new THREE.Group();neck.position.set(0,.45,1.15);body.add(neck);const head=new THREE.Group();neck.add(head);
 mesh(RB(1.35,1.2,1.25,.4),fur,[0,.5,.25],head);
 const snoutM=o.old?M(0xd8d0c4,{roughness:.6}):cream;
 const snout=mesh(RB(.82,.4,.72,.17),snoutM,[0,.25,.98],head);
 const jaw=new THREE.Group();jaw.position.set(0,.1,.66);head.add(jaw);mesh(RB(.72,.2,.64,.09),snoutM,[0,-.08,.32],jaw);mesh(new THREE.BoxGeometry(.56,.05,.5),dark,[0,.03,.3],jaw,false);
 const tongue=mesh(RB(.34,.07,.42,.03),pink,[0,.04,.36],jaw,false);
 mesh(new THREE.SphereGeometry(.16,20,14),black,[0,.45,1.35],head).scale.set(1.25,.8,.9);
 const eyes=[];const lids=[];for(const s of[-1,1]){const e=mesh(new THREE.SphereGeometry(.14,20,14),black,[s*.32,.72,.83],head,false);eyes.push(e);
  const hl=new THREE.Mesh(new THREE.SphereGeometry(.035,8,6),new THREE.MeshBasicMaterial({color:0xffffff}));hl.position.set(.04,.05,.12);e.add(hl);
  const lid=new THREE.Mesh(new THREE.SphereGeometry(.155,20,10,0,Math.PI*2,0,Math.PI/2),o.old?M(0xcfc6b8):fur);lid.position.set(s*.32,.72,.83);lid.rotation.x=-.2;lid.scale.y=.05;head.add(lid);lids.push(lid);
  const br=mesh(RB(.24,.06,.08,.03),o.old?M(0xcfc6b8):spotM,[s*.32,.98,.84],head,false);br.rotation.z=-s*.12}
 if(o.old){mesh(RB(1.0,.5,.4,.18),M(0xd8d0c4,{roughness:.6}),[0,.32,.72],head)}
 const ears=[];for(const s of[-1,1]){const p=new THREE.Group();p.position.set(s*.66,.95,.2);head.add(p);const spot=(o.spot===s);
  mesh(RB(.22,.95,.62,.1),spot?spotM:fur,[s*.08,-.4,0],p);p.rotation.z=s*.28;ears.push(p)}
 const collar=mesh(RB(1.12,.26,1.12,.12),M(o.collar??0xc0262d,{roughness:.35,clearcoat:.8}),[0,-.05,.15],neck);
 const tag=mesh(new THREE.CylinderGeometry(.13,.13,.04,20),M(0xe7c24a,{metalness:.9,roughness:.2}),[0,-.26,.72],neck);tag.rotation.x=Math.PI/2;
 g.traverse(m=>{if(m.isMesh&&m.castShadow!==false)m.castShadow=true});
 return{g,root,body,legs,tail,neck,head,jaw,tongue,eyes,lids,ears,collar,opt:o}}
export function makeCat(){const g=new THREE.Group();const f=M(0xe89a4a,{roughness:.55}),w=M(0xfff1de,{roughness:.55});
 const body=new THREE.Group();g.add(body);mesh(RB(1.1,.9,1.8,.4),f,[0,.55,0],body);
 const head=new THREE.Group();head.position.set(0,1.05,.85);body.add(head);mesh(RB(1.0,.85,.85,.33),f,[0,0,0],head);mesh(RB(.5,.28,.2,.1),w,[0,-.18,.42],head);
 for(const s of[-1,1]){const e=new THREE.Mesh(new THREE.ConeGeometry(.2,.38,4),f);e.position.set(s*.3,.5,0);e.rotation.set(0,Math.PI/4,-s*.15);head.add(e)}
 const eyeM=M(0x2b7a3a,{roughness:.1,clearcoat:1});const eyes=[];for(const s of[-1,1]){const e=mesh(new THREE.SphereGeometry(.1,16,10),eyeM,[s*.22,.08,.4],head,false);e.scale.set(1,1,.5);eyes.push(e)}
 const tail=new THREE.Group();tail.position.set(0,.6,-.85);body.add(tail);mesh(RB(.2,.2,1.2,.09),f,[0,0,-.5],tail);tail.rotation.x=-.9;
 g.traverse(m=>{if(m.isMesh)m.castShadow=true});return{g,body,head,eyes,tail}}

// ---------- posing helpers
export function setFace(P,eyes,mouth){if(P.eyes!==eyes||P.mouth!==mouth){P.eyes=eyes;P.mouth=mouth;P.faceM.map=faceTex(eyes,mouth,P.opt);P.faceM.needsUpdate=true}}
export function blinkAt(t,seed=0){const ph=(t+seed*1.7)%3.4;return ph<.12}
export function poseHuman(P,o){const t=o.t??0;P.g.visible=true;P.g.position.set(o.x??0,o.y??0,o.z??0);P.g.rotation.set(0,o.ry??0,0);P.g.scale.setScalar(o.scale??1);
 P.root.position.set(0,0,0);P.root.rotation.set(0,0,0);P.torso.position.y=2.4;P.torso.rotation.set(0,0,0);P.body.scale.set(1,1,1);
 for(const l of P.legs)l.rotation.set(0,0,0);for(const a of P.arms)a.rotation.set(0,0,.06*(a===P.arms[0]?-1:1));P.headP.rotation.set(0,0,0);
 const br=Math.sin(t*2.1+(o.seed??0))*.012;P.body.scale.set(1+br*.5,1+br,1+br*.5);P.headP.position.y=1.05+br*1.2;
 const amp=o.run?.95:o.walk?.55:0;if(amp){const ph=t*(o.run?11:7)+(o.seed??0);const s=Math.sin(ph);P.legs[0].rotation.x=s*amp;P.legs[1].rotation.x=-s*amp;P.arms[0].rotation.x=-s*amp*.9;P.arms[1].rotation.x=s*amp*.9;
  P.torso.position.y=2.4+Math.abs(Math.cos(ph))*(o.run?.22:.1);P.torso.rotation.x=o.run?.16:.03;P.torso.rotation.y=s*.05}
 if(o.kneel){P.torso.position.y=1.5;P.legs[0].rotation.x=1.45;P.legs[1].rotation.x=1.45;P.torso.rotation.x=o.lean??.1}
 if(o.sit){P.torso.position.y=1.5+(o.sitH??0);P.legs[0].rotation.x=-1.5;P.legs[1].rotation.x=-1.5}
 if(o.sitK!=null){const k=o.sitK;P.torso.position.y=lerp(2.4,1.5+(o.sitH??0),k);P.legs[0].rotation.x=P.legs[1].rotation.x=-1.5*k}
 if(o.bike){P.torso.position.y=2.9;const ph=t*7;P.legs[0].rotation.x=-.9+Math.sin(ph)*.5;P.legs[1].rotation.x=-.9-Math.sin(ph)*.5;P.arms[0].rotation.x=-1.1;P.arms[1].rotation.x=-1.1;P.torso.rotation.x=.2}
 if(o.hug){const k=o.hug;P.arms[0].rotation.set(-1.35*k,0,.5*k);P.arms[1].rotation.set(-1.35*k,0,-.5*k);P.torso.rotation.x+=.25*k}
 if(o.five){P.arms[1].rotation.set(-2.9*o.five,0,-.15*o.five)}
 if(o.cover){P.arms[1].rotation.set(-2.5*o.cover,0,.55*o.cover);P.arms[0].rotation.set(-2.2*o.cover,0,-.3*o.cover)}
 if(o.reach){P.arms[1].rotation.set(-1.25*o.reach,0,-.1)}
 if(o.hold){P.arms[0].rotation.set(-1.0,0,.45);P.arms[1].rotation.set(-1.0,0,-.45)}
 if(o.clap){const c=Math.abs(Math.sin(t*9));P.arms[0].rotation.set(-1.25,0,.25+.25*c);P.arms[1].rotation.set(-1.25,0,-.25-.25*c)}
 if(o.jump){P.root.position.y=Math.abs(Math.sin(t*6))*.6*o.jump;P.arms[0].rotation.set(-2.6*o.jump,0,.2);P.arms[1].rotation.set(-2.6*o.jump,0,-.2)}
 P.headP.rotation.set(o.lookUp?-o.lookUp*.5:(o.lookDown??0)*.5,o.look??0,o.tilt??0);
 let eyes=o.eyes??'open',mouth=o.mouth??'smile';if(o.talk!=null){const k=Math.round(clamp(o.talk)*10);mouth=k<1?(o.rest??'flat'):'t'+Math.max(2,k)}
 if(o.blink!==false&&(eyes==='open'||eyes==='sad'||eyes==='wide')&&blinkAt(t,o.seed??0))eyes='closed';setFace(P,eyes,mouth)}
export function poseDog(D,o){const t=o.t??0;D.g.visible=true;D.g.position.set(o.x??0,o.y??0,o.z??0);D.g.rotation.set(0,o.ry??0,0);D.g.scale.setScalar(o.scale??.75);
 D.body.position.set(0,1.9,0);D.body.rotation.set(0,0,0);D.legs.forEach(l=>l.rotation.set(0,0,0));D.neck.rotation.set(0,0,0);D.head.rotation.set(0,0,0);D.jaw.rotation.set(0,0,0);D.tongue.visible=false;
 const br=Math.sin(t*(o.pant?7:2.2))*(o.pant?.025:.015);D.body.scale.set(1+br,1+br,1);
 const amp=o.run?.9:o.walk?.5:0;if(amp){const ph=t*(o.run?12:7);const s=Math.sin(ph);D.legs[0].rotation.x=s*amp;D.legs[3].rotation.x=s*amp;D.legs[1].rotation.x=-s*amp;D.legs[2].rotation.x=-s*amp;D.body.position.y=1.9+Math.abs(Math.cos(ph))*(o.run?.18:.06);D.neck.rotation.x=Math.sin(ph*2)*.05}
 if(o.sit){D.body.rotation.x=-.5;D.body.position.y=1.55;D.body.position.z=-.35;D.legs[2].rotation.x=1.1;D.legs[3].rotation.x=1.1;D.legs[0].rotation.x=.5;D.legs[1].rotation.x=.5;D.neck.rotation.x=.45}
 if(o.lie){D.body.position.y=.92;D.legs[0].rotation.x=-1.4;D.legs[1].rotation.x=-1.4;D.legs[2].rotation.x=1.35;D.legs[3].rotation.x=1.35;D.neck.rotation.x=(o.headDown??.3);D.neck.position.y=.45-(o.headDown??0)*.3}
 if(o.lieK!=null){const k=o.lieK;D.body.position.y=lerp(1.9,.92,k);D.legs[0].rotation.x=D.legs[1].rotation.x=-1.4*k;D.legs[2].rotation.x=D.legs[3].rotation.x=1.35*k;D.neck.rotation.x=(o.headDown??.3)*k}
 if(o.cower){D.body.position.y=1.15;D.body.rotation.x=.12;D.legs.forEach((l,i)=>l.rotation.x=i<2?-.75:.85);D.neck.rotation.x=.6;D.body.rotation.z=Math.sin(t*38)*.03}
 if(o.paw){D.legs[1].rotation.x=-1.4*o.paw}
 D.head.rotation.set(o.lookUp?-o.lookUp*.5:0,o.look??0,o.tilt??0);
 const wag=o.wag??0;D.tail[0].rotation.y=Math.sin(t*14)*.6*wag;D.tail[1].rotation.y=Math.sin(t*14-.6)*.4*wag;D.tail[0].rotation.x=o.tailDown?1.6:.7-(o.lie?.9:0);
 D.ears.forEach((e,i)=>{const s=i?1:-1;e.rotation.z=s*(.28+(o.earsBack?.45:0))+Math.sin(t*3+i)*.03;e.rotation.x=o.earsBack?-.4:0});
 const ja=o.talk!=null?clamp(o.talk)*.5:(o.mouth??0);D.jaw.rotation.x=ja;D.tongue.visible=ja>.12||!!o.pant;if(o.pant){D.jaw.rotation.x=Math.max(ja,.28+Math.sin(t*7)*.06);D.tongue.position.z=.42}
 let lid=o.lid??.05;if(o.blink!==false&&blinkAt(t,(o.seed??0)+.5))lid=1;D.lids.forEach(l=>l.visible=false);D.eyes.forEach(e=>e.scale.y=Math.max(.1,1-lid*.92))}

// ---------- look: sky, lights, environment presets
export const PRESETS={
 morning:{el:16,az:-35,sun:0xffd2a0,sunI:3.0,sky:0xcfe3ff,gnd:0x5c7a3c,hemiI:.65,top:'#6fb0f5',hor:'#ffe4bd',fog:0xe9dcc4,exp:1.0},
 day:{el:42,az:-30,sun:0xfff1dc,sunI:3.6,sky:0xcfe6ff,gnd:0x587a36,hemiI:.62,top:'#4f9df0',hor:'#d7ecff',fog:0xd2e3ef,exp:1.0},
 golden:{el:11,az:40,sun:0xffa35c,sunI:3.0,sky:0xffd9b5,gnd:0x6a5a30,hemiI:.55,top:'#6f97d6',hor:'#ffbd7a',fog:0xf0c49a,exp:1.02},
 dusk:{el:4,az:55,sun:0xff7a45,sunI:2.0,sky:0xb896c8,gnd:0x403a30,hemiI:.55,top:'#3e5294',hor:'#ff9a62',fog:0xc9887a,exp:1.05},
 rain:{el:45,az:-20,sun:0xc6d2de,sunI:.4,sky:0x9aa8ba,gnd:0x3e4a3a,hemiI:.75,top:'#5d6876',hor:'#8d97a3',fog:0x7d8894,exp:.9},
 snow:{el:28,az:-30,sun:0xeaf2ff,sunI:1.8,sky:0xdce8f6,gnd:0xdfe6ee,hemiI:1.2,top:'#9fb8d6',hor:'#eef3f8',fog:0xdfe7f0,exp:1.0},
 autumn:{el:20,az:30,sun:0xffbe7a,sunI:2.8,sky:0xf2dcc0,gnd:0x6b5a30,hemiI:.55,top:'#7aa3d8',hor:'#f6d2a4',fog:0xe8cfa8,exp:1.0},
 night:{el:35,az:-50,sun:0x8fa6ff,sunI:.35,sky:0x2a3a70,gnd:0x0e1420,hemiI:.35,top:'#050a1e',hor:'#1c2a55',fog:0x0b1226,exp:1.0}};
export function makeSky(){const u={top:{value:new THREE.Color()},hor:{value:new THREE.Color()},sunDir:{value:new THREE.Vector3(0,1,0)},sunCol:{value:new THREE.Color()},night:{value:0}};
 const m=new THREE.ShaderMaterial({uniforms:u,side:THREE.BackSide,depthWrite:false,fog:false,
  vertexShader:`varying vec3 vD;void main(){vD=normalize(position);vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_Position.z=gl_Position.w;}`,
  fragmentShader:`uniform vec3 top,hor,sunDir,sunCol;uniform float night;varying vec3 vD;
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
   void main(){float y=max(vD.y,0.);vec3 c=mix(hor,top,pow(y,.55));float s=max(dot(vD,normalize(sunDir)),0.);c+=sunCol*(pow(s,600.)*3.+pow(s,18.)*.35+pow(s,3.)*.12)*(1.-night);
    if(night>.5){vec2 q=floor(vD.xz/(vD.y+.2)*300.);float st=step(.997,h(q));c+=vec3(st)*smoothstep(.05,.3,vD.y)*.9;}
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`});
 const sky=new THREE.Mesh(new THREE.SphereGeometry(800,32,16),m);sky.frustumCulled=false;sky.renderOrder=-1;return{sky,u}}
