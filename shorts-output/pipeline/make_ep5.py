S='/tmp/claude-0/s/129730652041/scratchpad/studio'
h=open(f'{S}/web/ep4.html').read()
def R(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]);h=h.replace(a,b)
R("import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';",
  "import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';\nimport {Reflector} from 'three/addons/objects/Reflector.js';")
R("#flash{position:absolute;inset:0;background:#fff;opacity:0}",
  "#flash{position:absolute;inset:0;background:#fff;opacity:0}\n"
  "#photo{position:absolute;left:200px;top:190px;width:600px;padding:40px 40px 0;background:#f4ecd8;box-shadow:0 30px 90px rgba(0,0,0,.85);opacity:0;transform-origin:50% 55%}\n"
  "#photo canvas{position:static!important;width:600px!important;height:738px!important;display:block;inset:auto!important}#photo .cap{font-family:PM;font-size:66px;color:#2a2420;text-align:center;padding:18px 0 30px}\n"
  "#endc{position:absolute;left:0;right:0;top:720px;text-align:center;color:#fff;font-family:M;font-weight:800;opacity:0;z-index:12}\n"
  "#endc .a{font-size:52px;letter-spacing:12px;opacity:.85}#endc .b{font-family:O;font-size:230px;line-height:1.1;color:#ffd23c;letter-spacing:8px}")
R('<div id="tag"></div>','<div id="tag"></div><div id="photo"><canvas id="phc" width="520" height="640"></canvas><div class="cap">ELI &amp; DANNY · 1986</div></div><div id="endc"><div class="a">THE LAST STREETLIGHT</div><div class="b">THE END</div></div>')

a=h.index("// ================= SCENES =================");b=h.index("window.renderFrame=")
JS=r'''
// ================= EP5 (FINAL PART 2) ASSETS =================
const P5={};const EV5=TL.ev5||{};const photo=document.getElementById('photo'),endc=document.getElementById('endc');
const headP=(P)=>{const v=new THREE.Vector3();P.headPivot.getWorldPosition(v);return v};
const onStep=(P)=>{P.g.position.y+=.18};
function sit(P,s,knees=0){P.g.position.y=.45-1.25*s;P.limbs[2].rotation.set(-Math.PI/2-knees,0,0);P.limbs[3].rotation.set(-Math.PI/2-knees,0,0)}
{
 const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
 const fc=(draw)=>canvasTex(64,64,(c)=>{c.fillStyle='#f2c79f';c.fillRect(0,0,64,64);c.fillStyle='#1a1a1a';draw(c)});
 tm.faces.sad=fc(c=>{c.fillRect(19,27,6,6);c.fillRect(39,27,6,6);c.save();c.translate(22,20);c.rotate(-.35);c.fillRect(-7,-1,14,3);c.restore();c.save();c.translate(42,20);c.rotate(.35);c.fillRect(-7,-1,14,3);c.restore();c.fillRect(24,46,16,3);c.fillRect(21,48,4,3);c.fillRect(39,48,4,3)});
 tm.faces.peace=fc(c=>{c.fillRect(16,28,10,3);c.fillRect(38,28,10,3);c.fillRect(22,44,20,3);c.fillRect(20,42,3,3);c.fillRect(41,42,3,3)});
 // Danny = identical twin in a red sweater (same green spiky hair), no backpack
 const D2=P2.hero2;D2.g.children[6].visible=false;
 D2.g.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;let p=o;while(p){if(p===D2.headPivot)return;p=p.parent}
  const hsl={};o.material.color.getHSL(hsl);if(hsl.h>.25&&hsl.h<.45&&hsl.s>.3){o.material=o.material.clone();o.material.color.setHSL(0,.55,hsl.l*.95)}});
 const ICE=new THREE.Color(0xdcecff);
 P5.frost=(P,k)=>{P.g.traverse(o=>{if(!o.isMesh)return;const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){if(!m.color)continue;if(!m.userData.b0)m.userData.b0=m.color.clone();m.color.copy(m.userData.b0).lerp(ICE,k)}})};
 // ---- house 11 front door on a hinge (opens inward into the house)
 P5.oldDoor=[ep.door,ep.knob];town.children.forEach(o=>{const g=o.geometry&&o.geometry.parameters;if(o.isMesh&&g&&g.width===.04&&g.height===.8&&Math.abs(o.position.x-(DOORX+.19))<.01&&Math.abs(o.position.z-DOORZ)<.01)P5.oldDoor.push(o)});
 P5.hinge=new THREE.Group();P5.hinge.position.set(DOORX+.12,1.5,DOORZ+.65);town.add(P5.hinge);
 const dm=new THREE.Mesh(new THREE.BoxGeometry(.12,2.5,1.3),ep.doorM);dm.position.set(0,0,-.65);P5.hinge.add(dm);
 for(let i=0;i<2;i++){const pn=new THREE.Mesh(new THREE.BoxGeometry(.04,.8,.9),std(0x173d2f));pn.position.set(.07,-.5+i*1.05,-.65);P5.hinge.add(pn)}
 const brass=std(0xd4af37,{metalness:.9,roughness:.25});
 const kn=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),brass);kn.position.set(.12,-.1,-1.1);P5.hinge.add(kn);
 const db=new THREE.Mesh(new THREE.BoxGeometry(.04,.18,.14),brass);db.position.set(.08,.3,-1.1);P5.hinge.add(db);
 P5.keyhole=new THREE.Mesh(new THREE.BoxGeometry(.012,.08,.018),std(0x111111));P5.keyhole.position.set(.102,.3,-1.1);P5.hinge.add(P5.keyhole);
 const frostDraw=(c,W,H,prints)=>{const r=rng(31);c.clearRect(0,0,W,H);
  const g=c.createRadialGradient(W/2,H/2,W*.15,W/2,H/2,W*.8);g.addColorStop(0,'rgba(220,235,255,.10)');g.addColorStop(1,'rgba(230,242,255,.62)');c.fillStyle=g;c.fillRect(0,0,W,H);
  for(let i=0;i<3200;i++){const x=r()*W,y=r()*H;const e=Math.min(x,W-x,y,H-y)/(W*.5);if(r()<e*.75)continue;c.strokeStyle=`rgba(240,248,255,${.3+r()*.5})`;c.lineWidth=.8+r()*1.6;c.beginPath();let px=x,py=y,an=r()*6.28;c.moveTo(px,py);for(let k=0;k<5;k++){an+=(r()-.5)*1.3;px+=Math.cos(an)*(5+r()*13);py+=Math.sin(an)*(5+r()*13);c.lineTo(px,py)}c.stroke()}
  if(prints){c.globalCompositeOperation='destination-out';const hand=(x,y,s)=>{c.fillStyle='rgba(0,0,0,.93)';c.beginPath();c.ellipse(x,y,25*s,30*s,0,0,7);c.fill();
    for(const[fx,fy,ra,w,l]of[[-21,-36,-.3,8,32],[-8,-50,-.1,7.5,36],[6,-52,.06,7.5,38],[19,-44,.22,7,31],[31,-8,.95,8,26]]){c.save();c.translate(x+fx*s,y+fy*s);c.rotate(ra);c.beginPath();c.ellipse(0,0,w*s,l*s*.62,0,0,7);c.fill();c.restore()}};
   hand(W*.6,H*.36,1.45);hand(W*.38,H*.5,.92);c.globalCompositeOperation='source-over'}};
 P5.frostA=new THREE.MeshBasicMaterial({map:canvasTex(260,500,(c,W,H)=>frostDraw(c,W,H,false)),transparent:true,opacity:0,depthWrite:false});
 P5.frostB=new THREE.MeshBasicMaterial({map:canvasTex(260,500,(c,W,H)=>frostDraw(c,W,H,true)),transparent:true,opacity:0,depthWrite:false});
 P5.fp=new THREE.Mesh(new THREE.PlaneGeometry(1.28,2.48),P5.frostA);P5.fp.position.set(.1,0,-.65);P5.fp.rotation.y=Math.PI/2;P5.hinge.add(P5.fp);
 P5.dwM=new THREE.MeshBasicMaterial({color:0x000000});const dw=new THREE.Mesh(new THREE.PlaneGeometry(1.3,2.5),P5.dwM);dw.position.set(DOORX+.065,1.5,DOORZ);dw.rotation.y=Math.PI/2;town.add(dw);
 P5.inL=new THREE.PointLight(0xffb060,0,7,1.6);P5.inL.position.set(DOORX+.2,2.7,DOORZ);town.add(P5.inL);
 P5.moon=new THREE.DirectionalLight(0xa8bcff,0);P5.moon.position.set(DOORX+30,22,DOORZ+12);P5.moon.target.position.set(DOORX,0,DOORZ);town.add(P5.moon);town.add(P5.moon.target);
 // breath puff
 P5.br=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex('rgba(235,242,255,.8)','rgba(235,242,255,.15)'),transparent:true,opacity:0,depthWrite:false}));town.add(P5.br);
 // ---- old bus-stop sign across the street
 const bsT=canvasTex(256,320,(c)=>{const r=rng(5);c.fillStyle='#6a4a2e';c.fillRect(0,0,256,320);c.fillStyle='#1d4f8a';c.fillRect(10,10,236,300);
  for(let i=0;i<700;i++){c.fillStyle=`rgba(${120+r()*60},${60+r()*30},20,${r()*.55})`;const s2=2+r()*12;c.fillRect(r()*256,r()*320,s2,s2*.7)}
  c.fillStyle='#f3efe4';c.textAlign='center';c.font='bold 36px Arial';c.fillText('BUS STOP',128,58);c.font='bold 64px Arial';c.fillText('ROUTE 11',128,134);c.fillStyle='#e8d26a';c.fillRect(24,160,208,4);
  c.fillStyle='#f3efe4';c.font='bold 31px Arial';c.fillText('SERVICE ENDED',128,208);c.font='bold 50px Arial';c.fillStyle='#ffdf7a';c.fillText('JAN. 1987',128,272);
  for(let i=0;i<450;i++){c.fillStyle=`rgba(${110+r()*50},${55+r()*25},15,${r()*.5})`;c.fillRect(r()*256,r()*320,1+r()*4,1+r()*4)}});
 const pole=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,3.3,8),std(0x5a5550,{metalness:.5}));pole.position.set(7.32,1.65,35.6);town.add(pole);
 const sgM=new THREE.MeshStandardMaterial({map:bsT,emissiveMap:bsT,emissive:0xffffff,emissiveIntensity:.5,roughness:.8});
 const sg=new THREE.Mesh(new THREE.PlaneGeometry(.8,1.0),sgM);sg.position.set(7.26,2.65,35.6);sg.rotation.y=-Math.PI/2;town.add(sg);
 const sgb=new THREE.Mesh(new THREE.BoxGeometry(.03,1.0,.8),std(0x4a3a2a));sgb.position.set(7.29,2.65,35.6);town.add(sgb);
 // ---- window reflection (shows the street, never the boy)
 P5.refl=new Reflector(new THREE.PlaneGeometry(1.5,1.7),{textureWidth:540,textureHeight:612,color:0x8f9aa8,clipBias:.003});P5.refl.position.set(DOORX+.07,2.0,DOORZ+2.15);P5.refl.rotation.y=Math.PI/2;town.add(P5.refl);P5.refl.visible=false;
 {const ob=P5.refl.onBeforeRender;P5.refl.onBeforeRender=function(...q){const hv=ep.hero.g.visible;ep.hero.g.visible=false;ob.apply(this,q);ep.hero.g.visible=hv}}
 P5.mull=new THREE.Group();const mm=std(0xefe9dc);for(const[w,hh,d,y,z]of[[.03,1.72,.07,2.0,DOORZ+2.15],[.03,.07,1.52,2.0,DOORZ+2.15]]){const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),mm);o.position.set(DOORX+.09,y,z);P5.mull.add(o)}town.add(P5.mull);P5.mull.visible=false;
 // ---- twins photo art (used on the wall and full-screen)
 const drawTwins=(c,W,H)=>{const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,'#bcd7e8');g.addColorStop(.6,'#e9e2c8');g.addColorStop(.61,'#7aa35a');g.addColorStop(1,'#5d8a44');c.fillStyle=g;c.fillRect(0,0,W,H);
  c.fillStyle='#c9b48e';c.fillRect(W*.04,H*.2,W*.92,H*.41);c.fillStyle='#1e4d3b';c.fillRect(W*.43,H*.33,W*.14,H*.28);c.fillStyle='#1b1b1b';c.fillRect(W*.45,H*.25,W*.1,H*.05);c.fillStyle='#e9d9a8';c.font=`bold ${Math.round(W*.045)}px Georgia`;c.textAlign='center';c.fillText('11',W*.5,H*.29);
  const u=W/620,y0=H*.3;
  const kid=(cx,shirt,rib)=>{c.fillStyle='#5d646e';c.fillRect(cx-46*u,y0+300*u,40*u,118*u);c.fillRect(cx+6*u,y0+300*u,40*u,118*u);c.fillStyle='#111';c.fillRect(cx-50*u,y0+414*u,46*u,18*u);c.fillRect(cx+4*u,y0+414*u,46*u,18*u);
   c.fillStyle=shirt;c.fillRect(cx-60*u,y0+140*u,120*u,165*u);c.fillStyle=rib;c.fillRect(cx-60*u,y0+290*u,120*u,14*u);c.fillRect(cx-40*u,y0+138*u,80*u,14*u);c.fillStyle='#ddd';c.fillRect(cx-3*u,y0+152*u,6*u,138*u);
   c.fillStyle='#f2c79f';c.fillRect(cx-52*u,y0+30*u,104*u,104*u);c.fillStyle='#3fbf4a';c.fillRect(cx-56*u,y0+22*u,112*u,24*u);for(let i=0;i<7;i++){c.beginPath();c.moveTo(cx-58*u+i*17*u,y0+30*u);c.lineTo(cx-50*u+i*17*u,y0-16*u);c.lineTo(cx-40*u+i*17*u,y0+30*u);c.fill()}
   c.fillStyle='#1a1a1a';c.fillRect(cx-28*u,y0+70*u,11*u,15*u);c.fillRect(cx+17*u,y0+70*u,11*u,15*u);c.fillRect(cx-22*u,y0+104*u,44*u,6*u);c.fillRect(cx-26*u,y0+98*u,6*u,6*u);c.fillRect(cx+20*u,y0+98*u,6*u,6*u)};
  const L=W*.31,Rr=W*.69;kid(L,'#2f8f3e','#24722f');kid(Rr,'#b33a3a','#8a2626');
  c.fillStyle='#2f8f3e';c.fillRect(L+55*u,y0+150*u,(Rr-L)/2-40*u,26*u);c.fillStyle='#b33a3a';c.fillRect((L+Rr)/2-10*u,y0+166*u,(Rr-L)/2-45*u,26*u);
  c.fillStyle='#2f8f3e';c.fillRect(L-88*u,y0+150*u,28*u,140*u);c.fillStyle='#b33a3a';c.fillRect(Rr+60*u,y0+150*u,28*u,140*u);
  c.fillStyle='rgba(150,110,60,.3)';c.fillRect(0,0,W,H);const r=rng(12);for(let i=0;i<W*H/260;i++){c.fillStyle=`rgba(80,60,30,${r()*.13})`;c.fillRect(r()*W,r()*H,2,2)}
  const vg=c.createRadialGradient(W/2,H/2,W*.3,W/2,H/2,W*.85);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(60,40,20,.45)');c.fillStyle=vg;c.fillRect(0,0,W,H)};
 drawTwins(document.getElementById('phc').getContext('2d'),520,640);
 // ---- inside house 11 (hallway set, far from town)
 const HX=400,HZ=0;P5.HX=HX;P5.HZ=HZ;const hall=new THREE.Group();town.add(hall);hall.visible=false;P5.hall=hall;
 const wallT=canvasTex(256,256,(c)=>{c.fillStyle='#8c7a5a';c.fillRect(0,0,256,256);c.fillStyle='rgba(60,40,20,.16)';for(let x=0;x<256;x+=32)c.fillRect(x,0,9,256);c.fillStyle='rgba(255,240,200,.06)';for(let x=16;x<256;x+=32)c.fillRect(x,0,3,256)});wallT.wrapS=wallT.wrapT=THREE.RepeatWrapping;wallT.repeat.set(3,2);
 const wallM=new THREE.MeshStandardMaterial({map:wallT,roughness:.9});
 const pl=(w,hh,x,y,z,ry,m=wallM)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,hh),m);o.position.set(HX+x,y,HZ+z);o.rotation.y=ry;hall.add(o);return o};
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(8,8),std(0x5a3a22,{roughness:.6}));fl.rotation.x=-Math.PI/2;fl.position.set(HX,0,HZ);hall.add(fl);
 const ce=new THREE.Mesh(new THREE.PlaneGeometry(8,8),std(0x2a241c));ce.rotation.x=Math.PI/2;ce.position.set(HX,3.6,HZ);hall.add(ce);
 pl(8,3.6,0,1.8,-3,0);pl(8,3.6,-3,1.8,0,Math.PI/2);pl(8,3.6,0,1.8,3,Math.PI);
 pl(4.4,3.6,3,1.8,1.8,-Math.PI/2);pl(1.6,3.6,3,1.8,-3.2,-Math.PI/2);pl(.6,3.6,3,1.8,-.7,-Math.PI/2);pl(1.4,1.0,3,3.1,-1.7,-Math.PI/2);pl(1.4,1.0,3,.5,-1.7,-Math.PI/2);
 const trim=std(0xe8e2d4);const bx=(w,hh,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);o.position.set(HX+x,y,HZ+z);hall.add(o);return o};
 for(const[w,hh,d,y,z]of[[.12,1.7,.1,1.8,-2.42],[.12,1.7,.1,1.8,-.98],[.12,.1,1.54,2.62,-1.7],[.12,.1,1.54,.98,-1.7],[.08,1.6,.05,1.8,-1.7],[.08,.05,1.4,1.8,-1.7]])bx(w,hh,d,2.97,y,z,trim);
 bx(.1,2.5,1.3,2.95,1.25,0,ep.doorM);for(let i=0;i<2;i++)bx(.04,.8,.9,2.88,.75+i*1.05,0,std(0x173d2f));bx(.14,2.7,.12,2.95,1.35,-.71,trim);bx(.14,2.7,.12,2.95,1.35,.71,trim);bx(.14,.12,1.54,2.95,2.66,0,trim);
 bx(.06,.14,.14,2.88,1.15,-.45,brass);bx(.04,.2,.12,2.89,1.65,-.45,brass);P5.thumb=bx(.03,.11,.03,2.86,1.65,-.45,std(0xb8962e,{metalness:.9,roughness:.3}));
 bx(.02,.2,.13,2.94,1.45,.95,std(0xf2efe6));P5.tog=bx(.04,.07,.03,2.92,1.45,.95,std(0xdedad0));
 const night=canvasTex(512,340,(c)=>{const g=c.createLinearGradient(0,0,0,340);g.addColorStop(0,'#03060f');g.addColorStop(.7,'#0b1430');g.addColorStop(.71,'#5d6c86');g.addColorStop(1,'#8796ad');c.fillStyle=g;c.fillRect(0,0,512,340);
  c.fillStyle='#05070c';for(let i=0;i<6;i++){c.fillRect(i*90+10,150-(i%3)*18,70,92+(i%3)*18);c.beginPath();c.moveTo(i*90+5,152-(i%3)*18);c.lineTo(i*90+45,110-(i%3)*18);c.lineTo(i*90+85,152-(i%3)*18);c.fill()}});
 const bd=new THREE.Mesh(new THREE.PlaneGeometry(8,4.5),new THREE.MeshBasicMaterial({map:night}));bd.position.set(HX+5.6,2.0,HZ-1.7);bd.rotation.y=-Math.PI/2;hall.add(bd);
 const gT2=glowTex('rgba(255,236,190,1)','rgba(255,190,100,.4)');P5.wl=[];for(const[y,z,s2]of[[2.5,-2.25,.5],[2.2,-1.75,.8],[1.95,-1.2,1.25]]){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:gT2,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));sp.position.set(HX+5.3,y,HZ+z);sp.scale.set(s2,s2,1);hall.add(sp);P5.wl.push(sp)}
 P5.wL=new THREE.PointLight(0xffc27a,0,6,1.4);P5.wL.position.set(HX+3.6,2.6,HZ-1.7);hall.add(P5.wL);
 P5.hf=new THREE.PointLight(0xffd2a0,7,7,1.3);P5.hf.position.set(HX+2.2,2.9,HZ+1.6);hall.add(P5.hf);
 P5.hk=new THREE.PointLight(0xffd8b0,9,9,1.3);P5.hk.position.set(HX-1.6,2.6,HZ+.6);hall.add(P5.hk);
 P5.hl=new THREE.PointLight(0xffc68a,14,12,1.3);P5.hl.position.set(HX,3.1,HZ);hall.add(P5.hl);const shade=new THREE.Mesh(new THREE.CylinderGeometry(.25,.4,.3,16,1,true),new THREE.MeshBasicMaterial({color:0xffe2b0,side:THREE.DoubleSide}));shade.position.set(HX,3.35,HZ);hall.add(shade);
 const phT=canvasTex(520,640,drawTwins);const fr2=bx(.72,.9,.05,.4,2.0,-2.97,std(0x3a2414));fr2.rotation.y=0;fr2.geometry=new THREE.BoxGeometry(.72,.9,.05);
 P5.photo=new THREE.Mesh(new THREE.PlaneGeometry(.58,.71),new THREE.MeshStandardMaterial({map:phT,roughness:.6}));P5.photo.position.set(HX+.4,2.0,HZ-2.94);hall.add(P5.photo);
 for(const[x,y,w,hh]of[[-.6,2.2,.4,.5],[1.3,1.85,.5,.4],[-1.5,1.9,.45,.55]]){bx(w+.08,hh+.08,.04,x,y,-2.97,std(0x2a1a10));const pp=new THREE.Mesh(new THREE.PlaneGeometry(w,hh),std(0x9c8a6a));pp.position.set(HX+x,y,HZ-2.94);hall.add(pp)}
 const sm=bx(1.2,.9,.45,-1.6,.45,-2.7,std(0x4a2f1c));
}
const HV=(x,y,z)=>V(P5.HX+x,y,P5.HZ+z);
function hallOn(){P5.hall.visible=true;Nt({t:0,lamps:0,windows:0,crowd:false});town.fog.near=30;town.fog.far=200}
function doorOpen(k){P5.hinge.rotation.y=1.45*k;P5.dwM.color.setRGB(1.1*k,.7*k,.32*k);P5.inL.intensity=9*k}
function winSet(k,sil){const tx=ep.winTex[sil?1:0];if(ep.winM.map!==tx){ep.winM.map=ep.winM.emissiveMap=tx;ep.winM.needsUpdate=true}ep.winM.emissiveIntensity=k}
function breath(P,t,on){const hp=headP(P);const ry=P.g.rotation.y;const fx=Math.sin(ry),fz=Math.cos(ry);const ph=(t*.75)%1;const d=.4+ph*.55;P5.br.position.set(hp.x+fx*d,hp.y+.22+ph*.25,hp.z+fz*d);P5.br.scale.setScalar(.35+ph*.8);P5.br.material.opacity=on*Math.sin(ph*Math.PI)*.5}
function F87(t,o={}){sep.style.opacity=.85;Nt({t,lamps:1,windows:.35,frost:1,iceOn:1,amb:2.2,...o})}
const MOON=(t,o={})=>{Nt({t,lamps:0,windows:.12,amb:4.5,...o});P5.moon.intensity=o.moon??1.5};
function holdHands(k){ep.hero.limbs[0].rotation.set(-.15*k,0,-.27*k);ep.dale.limbs[1].rotation.set(-.15*k,0,.21*k)}
function ep5reset(){P5.oldDoor.forEach(o=>o.visible=false);doorOpen(0);P5.keyhole.rotation.x=0;P5.thumb.rotation.x=0;P5.tog.rotation.x=-.5;P5.frostA.opacity=0;P5.frostB.opacity=0;P5.fp.material=P5.frostA;
 P5.refl.visible=false;P5.mull.visible=false;P5.hall.visible=false;photo.style.opacity=0;endc.style.opacity=0;P5.br.material.opacity=0;P5.wl.forEach(w=>w.material.opacity=0);P5.wL.intensity=0;
 for(const P of[ep.hero,ep.dale,P2.hero2]){P.limbs.forEach(l=>l.rotation.set(0,0,0));P.headPivot.rotation.set(0,0,0);P5.frost(P,0)}
 P5.moon.intensity=0;P5.moon.color.set(0xa8bcff);ep.bus.visible=false;ep.bus.rotation.y=0;ep.busLight.intensity=0;porch(0);winSet(0,false)}
// ================= SCENES =================
const S={};
S.recap=(t,s,f)=>{const a=s.C[1];sep.style.opacity=.9;MOON(t,{amb:3});
 tag.innerHTML='<div style="font-size:46px;letter-spacing:10px;opacity:.85">THE LAST STREETLIGHT</div><div style="font-size:150px;color:#ffd23c;line-height:1">PART 2</div><div style="font-size:60px;letter-spacing:10px;color:#ff4a3d">THE ENDING</div>';tag.style.opacity=t<a?ss(0,.25,t)*(1-ss(a-.4,a-.1,t)):0;
 if(t<a){porch(1);heroPose({x:-9.55,z:DOORZ-.25,t,ry:-Math.PI/2,face:'scared',reach:true,lookBack:.6});ep.hero.limbs[1].rotation.x=-1.35+Math.sin(t*30)*.08;const hp=headP(ep.hero);camLook(V(hp.x+.35,hp.y,hp.z+2.1+t*.1),V(hp.x,hp.y+.15,hp.z),42);shake(f,.05)}
 else{const lt=t-a;porch(t>s.d-.45?0:1);winSet(1.1,true);heroPose({x:-9.55,z:DOORZ-.25,t,ry:-Math.PI/2,face:'scared'});camLook(V(-7.4,2.0,DOORZ+2.15),V(-10.4,2.0,DOORZ+2.15),lerp(34,24,lt/(s.d-a)))}
 return 'town'};
S.knock=(t,s,f)=>{const a=s.C[1];MOON(t);const K=(EV5.knocks||[]).map(x=>x-s.start);
 const arm=()=>{let v=0;for(const k of K){const d=t-k+.1;v+=Math.max(0,1-Math.abs(d)/.1)}return -1.5+.45*v};
 heroPose({x:-9.6,z:DOORZ-.2,t,ry:-Math.PI/2,face:'scared',lookUp:t<a?.15:0});onStep(ep.hero);
 if(t<a){ep.hero.limbs[1].rotation.x=-.2-1.3*ss(a-1.2,a,t);const hp=headP(ep.hero);camLook(V(-8.0,.65,DOORZ+1.5-t*.05),V(hp.x,hp.y+.1,hp.z),50)}
 else{ep.hero.limbs[1].rotation.x=arm();camLook(V(-9.0,1.85,DOORZ+1.55),V(-10.25,1.6,DOORZ-.3),40)}
 return 'town'};
S.clues=(t,s,f)=>{const[_,a,b,c,d]=s.C;MOON(t);
 const sitE=()=>{heroPose({x:-9.97,z:DOORZ-.2,t,ry:Math.PI/2,face:'sad'});sit(ep.hero,.68,.4);ep.hero.limbs[0].rotation.x=ep.hero.limbs[1].rotation.x=-1.15};
 if(t<a){sitE();camLook(V(-5.2+t*.15,2.1,DOORZ+3.4-t*.1),V(-9.9,1.1,DOORZ-.1),lerp(38,32,t/a))}
 else if(t<b){const lt=t-a;sitE();ep.hero.headPivot.rotation.set(-.1,-.5,0);P5.frostA.opacity=ss(0,1.8,lt)*.95;camLook(V(-8.5,1.5,DOORZ-1.7),V(-10.2,1.3,DOORZ-.15),44)}
 else if(t<c){const lt=t-b;P5.frostA.opacity=.95;sitE();camLook(V(4.7,2.6,35.65+lt*.04),V(7.26,2.62,35.6),lerp(30,21,lt/(c-b)))}
 else{const lt=t-c;P5.frostA.opacity=.95;P5.refl.visible=true;P5.mull.visible=true;heroPose({x:-9.3,z:DOORZ+2.0,t,ry:-Math.PI/2,face:'sad'});
  if(t<d)camLook(V(-5.6,2.6,DOORZ+.4-lt*.04),V(-10.4,1.95,DOORZ+2.15),lerp(36,32,lt/(d-c)));
  else{const l2=t-d;ep.hero.faceM.map=tm.faces.scared;camLook(V(-7.5,2.5,DOORZ+.95),V(-10.4,1.98,DOORZ+2.15),lerp(30,25,ss(0,s.d-d,l2)))}}
 return 'town'};
S.open=(t,s,f)=>{const[_,a,b,c]=s.C;MOON(t);P5.frostA.opacity=.95;
 const tl=(EV5.lock??s.start+.4)-s.start;P5.keyhole.rotation.x=Math.PI/2*ss(tl,tl+.15,t);
 const to=(EV5.open??s.start+a+.25)-s.start;doorOpen(ss(to,to+1.1,t));
 if(t>to+.35){dalePose({x:DOORX+.42,z:DOORZ,ry:Math.PI/2,t,face:t>=c?'sad':'blank',lookUp:-.35});onStep(ep.dale)}
 heroPose({x:-8.75,z:DOORZ-.1,t,ry:-Math.PI/2,face:'scared',lookUp:.45});
 if(t<a){camLook(V(-9.25,1.85,DOORZ+.45),V(-10.26,1.75,DOORZ-.45),34)}
 else if(t<b){camLook(V(-1.8,2.3,DOORZ-4.6),V(-9.6,1.9,DOORZ),36)}
 else if(t<c){const lt=t-b;const hp=headP(ep.hero);camLook(V(hp.x+.2,hp.y+.02,hp.z+.06),V(DOORX+.42,2.85,DOORZ),lerp(54,42,lt/(c-b)))}
 else{const lt=t-c;const dp=headP(ep.dale);camLook(V(dp.x+1.6-lt*.05,dp.y+.02,dp.z+.12),V(dp.x,dp.y+.28,dp.z),26);shake(f,.012);breath(ep.dale,t,1)}
 return 'town'};
const porchScene=(t,heroFace)=>{MOON(t);P5.frostA.opacity=.95;doorOpen(1);dalePose({x:DOORX+.42,z:DOORZ,ry:Math.PI/2,t,face:'sad',lookUp:-.35});onStep(ep.dale);heroPose({x:-8.75,z:DOORZ-.1,t,ry:-Math.PI/2,face:heroFace,lookUp:.45})};
S.twin=(t,s,f)=>{const[_,a,b,c]=s.C;
 if(t<a){porchScene(t,'scared');const dp=headP(ep.dale);camLook(V(dp.x+1.9,dp.y-.1,dp.z-.7),V(dp.x,dp.y+.2,dp.z),30);breath(ep.dale,t,1)}
 else if(t<b){hallOn();const lt=t-a,k=ss(0,b-a,lt);const ph=P5.photo.position;camLook(HV(lerp(-1.4,.25,k),2.05,lerp(1.6,-1.6,k)),V(ph.x,ph.y,ph.z),lerp(50,34,k))}
 else if(t<c){hallOn();black.style.opacity=.85;const lt=t-b;photo.style.opacity=ss(0,.1,lt);photo.style.transform=`rotate(-2deg) scale(${(1.22-.22*ss(0,.22,lt)+.035*lt).toFixed(3)})`}
 else{porchScene(t,'sad');const lt=t-c;const hp=headP(ep.hero);camLook(V(hp.x-1.05,hp.y+.2,hp.z+.75-lt*.05),V(hp.x,hp.y+.1,hp.z),30)}
 return 'town'};
S.flash=(t,s,f)=>{const[_,a,b,c,d,e,g]=s.C;
 if(t<a){porchScene(t,'sad');const hp=headP(ep.hero);camLook(V(hp.x-1.05,hp.y+.15,hp.z+.75-t*.1),V(hp.x,hp.y+.1,hp.z),lerp(30,22,t/a));flash.style.opacity=ss(a-.4,a,t)*.9}
 else if(t<b){const lt=t-a;F87(t);porch(1);camLook(V(1.5,3.2,DOORZ+9-lt*.4),V(-8,1.6,DOORZ-6),40);setHud('<div class="mid">JANUARY</div><div class="big">1987</div>',ss(.1,.4,lt));flash.style.opacity=.9*(1-ss(0,.35,lt))}
 else if(t<c){const lt=t-b,m=(c-b)*.48;
  if(lt<m){hallOn();sep.style.opacity=.85;heroPose({x:P5.HX+.2,z:P5.HZ+.55,t,ry:Math.PI,face:'scared'});h2Pose({x:P5.HX+.2,z:P5.HZ-.35,ry:0,t,face:'blank'});
   const pu=ss(m*.3,m*.5,lt)*(1-.6*ss(m*.7,m,lt));P2.hero2.limbs[0].rotation.x=P2.hero2.limbs[1].rotation.x=-1.5*pu;ep.hero.g.position.z+=.3*ss(m*.42,m*.62,lt);camLook(HV(-2.3,1.45,.3),HV(.2,1.15,.3),60)}
  else{const l2=lt-m;F87(t);ep.bus.visible=true;ep.bus.rotation.y=Math.PI;ep.busLight.intensity=8;ep.bus.position.set(-2.6,0,-60-l2*7);heroPose({x:-7.2,z:-41-l2*3.4,t,ry:Math.PI,run:1,face:'scared'});camLook(V(-5.4,2.2,-33-l2*3.4),V(-5.6,1.7,-62),46)}}
 else if(t<d){F87(t);porch(1);camLook(V(3.5,3.4,DOORZ-3.5+(t-c)*.3),V(-10,2.0,DOORZ+.6),40)}
 else if(t<e){hallOn();sep.style.opacity=.85;const tl=(EV5.dlock??s.start+d+.25)-s.start;P5.thumb.rotation.x=Math.PI/2*ss(tl,tl+.12,t);
  h2Pose({x:P5.HX+2.2,z:P5.HZ-.12,ry:Math.PI/2,t,face:'blank'});P2.hero2.limbs[1].rotation.set(-1.8,0,.1);P2.hero2.headPivot.rotation.set(.08,-.75,.05);camLook(HV(2.8,1.85,1.65),HV(2.2,1.75,-.1),38)}
 else if(t<g){hallOn();sep.style.opacity=.85;P5.thumb.rotation.x=Math.PI/2;const tw=(EV5.sw??s.start+e+.55)-s.start;P5.tog.rotation.x=t>tw?.5:-.5;
  h2Pose({x:P5.HX+2.25,z:P5.HZ+.56,ry:Math.PI/2,t,face:'blank'});P2.hero2.limbs[0].rotation.set(-1.6,0,-.05);camLook(HV(2.3,1.6,1.85),HV(2.93,1.45,.95),36)}
 else{F87(t,{amb:1.4,windows:.15});porch(0);const tk=(EV5.k87??s.start+g+.4)-s.start;const ck=tk+.7;
  if(t<ck){heroPose({x:-9.6,z:DOORZ-.2,t,ry:-Math.PI/2,face:'sad'});onStep(ep.hero);const v=Math.max(0,1-Math.abs(t-tk+.1)/.1);ep.hero.limbs[1].rotation.x=-1.5+.45*v;camLook(V(-9.0,1.85,DOORZ+1.55),V(-10.25,1.6,DOORZ-.3),40)}
  else{const k=t-ck;heroPose({x:-9.97,z:DOORZ-.2,t,ry:Math.PI/2,face:'sad'});sit(ep.hero,.68,.5);ep.hero.limbs[0].rotation.x=ep.hero.limbs[1].rotation.x=-1.25;ep.hero.headPivot.rotation.x=.25;camLook(V(-3.6-k*.2,2.5,DOORZ+3.0),V(-9.9,.9,DOORZ-.2),lerp(34,27,ss(0,3,k)))}}
 return 'town'};
const seated=(t,o={})=>{heroPose({x:-9.97,z:DOORZ-.75,t,ry:Math.PI/2,face:o.hf??'sad'});sit(ep.hero,.68,0);ep.hero.headPivot.rotation.y=o.hl??-.45;
 dalePose({x:-9.92,z:DOORZ+.6,ry:Math.PI/2,t,face:o.df??'sad',tilt:.04});sit(ep.dale,1,0);ep.dale.headPivot.rotation.y=o.dl??.4};
S.saw=(t,s,f)=>{const a=s.C[1];MOON(t);P5.frostA.opacity=.95;doorOpen(1);
 const ins=(EV5.ins??s.start+a)-s.start;
 if(t>=ins&&t<ins+.85){dawnSet({t,d:.25});sep.style.opacity=.5;flash.style.opacity=.3*(1-ss(ins,ins+.85,t));porch(0);
  heroPose({x:-9.75,z:DOORZ-.15,t,ry:-Math.PI/2,face:'blank'});ep.hero.g.position.y=.43-.55;ep.hero.limbs[2].rotation.set(1.3,0,0);ep.hero.limbs[3].rotation.set(1.3,0,0);ep.hero.limbs[1].rotation.set(-2.5,0,.1);P5.frost(ep.hero,.85);
  camLook(V(-8.4,2.7,DOORZ+.95),V(-9.95,1.0,DOORZ-.25),40);shake(f,.03);return 'town'}
 const k=ss(0,1.3,t);heroPose({x:-9.97,z:DOORZ-.75,t,ry:Math.PI/2,face:'sad'});sit(ep.hero,.68,0);ep.hero.headPivot.rotation.y=-.45*k;
 dalePose({x:lerp(DOORX+.42,-9.92,k),z:lerp(DOORZ,DOORZ+.6,k),ry:Math.PI/2,t,face:'sad'});ep.dale.g.position.y=lerp(.43,.45-1.25,k);ep.dale.limbs[2].rotation.x=ep.dale.limbs[3].rotation.x=-Math.PI/2*k;ep.dale.headPivot.rotation.y=.4*k;
 if(t<a){camLook(V(-6.6,1.55,DOORZ-.1+t*.05),V(-9.95,1.25,DOORZ-.05),lerp(42,36,t/a))}
 else{const lt=t-a;const dp=headP(ep.dale);camLook(V(dp.x+1.5,dp.y,dp.z-.75),V(dp.x,dp.y+.2,dp.z),28);breath(ep.dale,t,1)}
 return 'town'};
S.whole=(t,s,f)=>{const[_,a,b,c,d,e]=s.C;
 if(t<a){const z=lerp(-32,6,t/a);Nt({t,lamps:lampFront(z+1.2),windows:.3,amb:2.5});heroPose({x:-7.6,z,t,ry:0,run:1,face:'scared'});camLook(V(-6.6,24,z-8),V(-6.6,0,z+5),40)}
 else if(t<b){const lt=t-a;const z=lerp(-8,24,lt/(b-a));Nt({t,lamps:lampFront(z+1.2),windows:.55*(1-ss(.2,(b-a)*.85,lt)),amb:2.5});heroPose({x:-7.6,z,t,ry:0,run:1,face:'scared'});camLook(V(-4.2,1.9,z+6.5),V(-8.2,2.6,z-4),44);setHud(clockHud('11:11',true),ss(0,.3,lt)*.9)}
 else if(t<c){const lt=t-b;const z=lerp(12,23,lt/(c-b));Nt({t,lamps:lampFront(z+1.2),windows:0,amb:2.2});heroPose({x:-7.6,z,t,ry:0,run:.8,face:'sad'});camLook(V(-6.5,1.15,z+7.5),V(-7.6,1.6,z-6),42)}
 else if(t<d){hallOn();const lt=t-c;dalePose({x:P5.HX+2.25,z:P5.HZ-1.7,ry:Math.PI/2,t,face:'blank'});P5.wl.forEach(w=>w.material.opacity=.95);P5.wL.intensity=10;camLook(HV(.9+lt*.06,2.85,.35),HV(3.6,2.1,-2.0),46)}
 else if(t<e){hallOn();const cs=(EV5.count||[]).map(x=>x-s.start);const n=cs.filter(x=>t>=x).length;P5.wl.forEach((w,i)=>w.material.opacity=i>=n?.95:0);P5.wL.intensity=[10,6.5,3.5,.5][n];
  dalePose({x:P5.HX+2.25,z:P5.HZ-1.7,ry:Math.PI/2,t,face:'sad'});const dp=headP(ep.dale);camLook(V(dp.x+1.45,dp.y+.05,dp.z+.18),V(dp.x,dp.y+.25,dp.z),26);setHud(`<div class="big">${['','3','2','1'][n]}</div>`,n>0?.9:0)}
 else{hallOn();const lt=t-e,L=s.d-e;dalePose({x:P5.HX+2.28,z:P5.HZ+.05,ry:Math.PI/2,t,face:'sad'});const rel=ss(L-.75,L-.3,lt);ep.dale.limbs[1].rotation.set(lerp(-.66+Math.sin(t*38)*.025,-.05,rel),0,lerp(.1,0,rel));camLook(HV(.1,2.35,-2.5),HV(2.55,1.75,-.25),50)}
 return 'town'};
S.choice=(t,s,f)=>{const[_,a,b,c]=s.C;MOON(t);P5.frostA.opacity=.95;
 const tOn=(EV5.porch??s.start+a-.5)-s.start,tc=(EV5.close??s.start+a+.45)-s.start;porch(t>=tOn?1:0);doorOpen(1-ss(tc,tc+.7,t));
 seated(t,{hf:t>=c?'calm':'sad',hl:-.45,dl:t>=b?.45:.2});const hk=ss(b+.4,b+1.4,t);holdHands(hk);
 const reach=Math.max(ss(tOn-.7,tOn-.15,t)*(1-ss(tOn+.1,tOn+.5,t)),ss(tc-.5,tc,t)*(1-ss(tc+.6,tc+1.0,t)));ep.dale.limbs[0].rotation.set(2.6*reach,0,-.2*reach);
 if(t>=c)P5.frost(ep.dale,.45*ss(c,s.d,t));
 if(t<a){const dp=headP(ep.dale);camLook(V(dp.x+1.45,dp.y+.05,dp.z-.55),V(dp.x,dp.y+.15,dp.z),28);breath(ep.dale,t,1)}
 else if(t<b){camLook(V(-6.6,1.35,DOORZ+.1),V(-10,1.25,DOORZ),40)}
 else if(t<c){const lt=t-b,L=c-b;if(lt<L*.62)camLook(V(lerp(-1.5,-4,ss(0,L*.62,lt)),lerp(2.8,2.0,lt/L),DOORZ+.2),V(-10,1.1,DOORZ),36);else camLook(V(-6.9,1.05,DOORZ-.1+(lt-L*.62)*.04),V(-10,1.15,DOORZ-.1),lerp(46,40,ss(L*.62,L,lt)))}
 else{const lt=t-c,L=s.d-c;if(lt<L*.55){const hp=headP(ep.hero);camLook(V(hp.x+1.1,hp.y+.05,hp.z-.35),V(hp.x,hp.y+.1,hp.z),28)}else{camLook(V(-6.9,1.3,DOORZ-.1),V(-10,1.15,DOORZ-.05),lerp(40,34,ss(L*.55,L,lt)));breath(ep.dale,t,1)}}
 return 'town'};
S.morning=(t,s,f)=>{const[_,a,b]=s.C;Nt({t,day:.85,sunGone:false,lamps:0,windows:0,frost:1});tm.sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(66),THREE.MathUtils.degToRad(100));tm.sky.material.uniforms.sunPosition.value.copy(tm.sunDir);town.fog.color.set(0xb9c7d8);town.fog.near=40;town.fog.far=300;
 P5.fp.material=P5.frostB;P5.frostB.opacity=.97;P5.moon.color.set(0xffffff);P5.moon.intensity=1.6;
 dalePose({x:-9.92,z:DOORZ+.6,ry:Math.PI/2,t,face:'peace',tilt:.12});sit(ep.dale,1,0);ep.dale.headPivot.rotation.x=.18;ep.dale.limbs[1].rotation.set(-.15,0,.21);P5.frost(ep.dale,.8);
 [[6,-8.7,34.3],[7,-7.7,33.5],[8,-8.3,40.1],[9,-7.3,40.8]].forEach(([i,x,z],k)=>{const p=tm.people[i];p.g.visible=true;p.g.position.set(x,.25,z);p.g.rotation.y=Math.atan2(-9.9-x,DOORZ+.3-z);p.limbs.forEach(l=>l.rotation.set(0,0,0));p.headPivot.rotation.set(.15,0,0);p.faceM.map=tm.faces.scared;if(k%2==0)p.limbs[k==0?1:0].rotation.set(-2.7,0,0)});
 if(t<a){const k=ease(ss(0,a,t));camLook(V(lerp(-1.6,-2.6,k),lerp(3.6,2.4,k),lerp(DOORZ-6.2,DOORZ-5.2,k)),V(-9.9,lerp(.6,1.1,k),DOORZ+.3),lerp(38,30,k))}
 else if(t<b){const dp=headP(ep.dale);camLook(V(dp.x+2.1,dp.y,dp.z-.45),V(dp.x,dp.y,dp.z),30)}
 else{const lt=t-b,L=s.d-b,k=ease(ss(L*.25,L*.75,lt));camLook(V(-8.2,1.35,DOORZ-1.25),V(-10.0,lerp(.6,1.75,k),lerp(DOORZ-.05,DOORZ,k)),lerp(40,44,k))}
 return 'town'};
S.end=(t,s,f)=>{const[_,a,b]=s.C;const tk=(EV5.clock??s.start+1.6)-s.start;Nt({t,lamps:1,windows:.6,amb:1.7});porch(1);
 if(t<a){camLook(V(-4.5,3.0,47-t*.25),V(-1,2.2,-40),46);setHud(clockHud(t<tk?'11:10':'11:11',false),ss(.2,.5,t)*(1-ss(a-.4,a-.1,t)))}
 else if(t<b){const lt=t-a;camLook(V(-7.4,1.7,DOORZ-2.8+lt*.12),V(-10.1,.95,DOORZ+.2),36)}
 else{const lt=t-b;const ec=(EV5.card??s.start+b+2.5)-s.start;const k=ss(0,Math.max(.5,ec-b),lt);camLook(V(lerp(-4,-1,k),lerp(3,32,ease(k)),lerp(45,36,k)),V(-1.5,0,lerp(30,-15,k)),lerp(44,52,k));
  if(t>=ec-.7){black.style.opacity=ss(ec-.7,ec,t)*.94;endc.style.opacity=ss(ec-.25,ec+.4,t);endc.style.transform=`scale(${(1+.03*Math.max(0,t-ec)).toFixed(3)})`}}
 return 'town'};
'''
h=h[:a]+JS+h[b:]
R("ep4reset();flash.style.opacity=0;","ep4reset();ep5reset();flash.style.opacity=0;")
open(f'{S}/web/ep5.html','w').write(h);print('ok',len(h))
