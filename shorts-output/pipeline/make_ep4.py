import re
S='/tmp/claude-0/s/129730652041/scratchpad/studio'
h=open(f'{S}/web/ep2d.html').read()
def R(a,b):
    global h
    assert h.count(a)==1,(h.count(a),a[:80]);h=h.replace(a,b)
# fonts + overlays
R("html,body{margin:0;","@font-face{font-family:PM;src:url(node_modules/@fontsource/permanent-marker/files/permanent-marker-latin-400-normal.woff2)}\nhtml,body{margin:0;")
R("#flash{position:absolute;inset:0;background:#fff;opacity:0}",
  "#flash{position:absolute;inset:0;background:#fff;opacity:0}\n"
  "#note{position:absolute;left:120px;right:120px;top:560px;padding:70px 56px;background:#efe4c6;background-image:repeating-linear-gradient(180deg,rgba(0,0,0,0) 0 62px,rgba(60,90,150,.25) 62px 64px);"
  "color:#1d1a16;font-family:PM;font-size:80px;line-height:1.25;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.8);opacity:0;border-radius:6px}\n"
  "#note b{color:#b3201a;font-weight:400}\n"
  "#dawn{position:absolute;inset:0;background:linear-gradient(180deg,#ff9a3c 0%,#ffb36b 45%,#7a3b2a 100%);mix-blend-mode:soft-light;opacity:0}\n"
  "#tag{position:absolute;left:0;right:0;top:250px;text-align:center;font-family:M;font-weight:800;color:#fff;text-shadow:0 4px 18px #000;opacity:0}")
R('<div id="hud"></div><div id="cta"></div><div id="flash"></div><div id="black"></div>',
  '<div id="dawn"></div><div id="hud"></div><div id="note"></div><div id="cta"></div><div id="flash"></div><div id="black"></div><div id="tag"></div>')
# dress function from hero outfit block
blk=re.search(r" \{// hero outfit.*?\n \}\n",h,re.S).group(0)
dress=blk.replace(" {// hero outfit: green zip-up sweater, grey pants, black shoes, green spiky hair\n  const H=ep.hero,"," function dress(H){const ")
a=h.index("// ================= SCENES =================");b=h.index("window.renderFrame=")
scenes=r'''
// ================= EP4 (PART 2) ASSETS =================
const DX=10.46,DZ=33.0;
const P2={};
{
 const std=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.8,...o});
'''+dress+r'''
 P2.hero2=tm.person(true,0,{shirt:0x2f8f3e,hair:0x3fbf4a,pants:0x5d646e,bag:0xe24a33});dress(P2.hero2);P2.hero2.g.visible=false;
 P2.kidB=tm.person(true,5,{shirt:0xb33a3a,hair:0x6b4423,pants:0x22324d,bag:0x2d7dd2});P2.kidB.g.visible=false;
 // hand + body glow on hero
 const gT=glowTex('rgba(255,250,225,1)','rgba(255,215,140,.5)');
 const gs=()=>new THREE.Sprite(new THREE.SpriteMaterial({map:gT,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));
 P2.hg=[gs(),gs()];P2.hg.forEach((s,i)=>{s.position.set(0,-1.05,0);s.scale.set(1.4,1.4,1);ep.hero.limbs[i].add(s)});
 P2.bg=gs();P2.bg.position.set(0,1.7,0);P2.bg.scale.set(5,5,1);ep.hero.g.add(P2.bg);
 // Dale's doorway (right side, faces -x)
 const fr=new THREE.Mesh(new THREE.BoxGeometry(.25,2.9,1.8),std(0xe8e2d4));fr.position.set(DX-.02,1.6,DZ);town.add(fr);
 P2.dGlowM=new THREE.MeshBasicMaterial({color:0x000000});const dg=new THREE.Mesh(new THREE.PlaneGeometry(1.3,2.5),P2.dGlowM);dg.position.set(DX-.15,1.5,DZ);dg.rotation.y=-Math.PI/2;town.add(dg);
 P2.dHinge=new THREE.Group();P2.dHinge.position.set(DX-.22,1.5,DZ+.65);town.add(P2.dHinge);
 const dp=new THREE.Mesh(new THREE.BoxGeometry(.12,2.5,1.3),std(0x5a2c22,{roughness:.6}));dp.position.set(0,0,-.65);P2.dHinge.add(dp);
 const kn=new THREE.Mesh(new THREE.SphereGeometry(.07,12,8),std(0xd4af37,{metalness:.9,roughness:.25}));kn.position.set(-.08,-.1,-1.1);P2.dHinge.add(kn);
 const st=new THREE.Mesh(new THREE.BoxGeometry(.9,.18,2.0),std(0x8d8a83));st.position.set(DX-.45,.34,DZ);town.add(st);
 P2.dScM=new THREE.MeshBasicMaterial({color:0x222222});const sc=new THREE.Mesh(new THREE.BoxGeometry(.2,.35,.2),P2.dScM);sc.position.set(DX-.16,2.6,DZ+1.15);town.add(sc);
 P2.dPorch=new THREE.PointLight(0xffc27a,0,10,1.5);P2.dPorch.position.set(DX-.8,2.6,DZ+.9);town.add(P2.dPorch);
 P2.dPGlow=gs();P2.dPGlow.material.color.set(0xffd9a0);P2.dPGlow.scale.set(1.3,1.3,1);P2.dPGlow.position.copy(sc.position);town.add(P2.dPGlow);
 P2.dIn=new THREE.PointLight(0xffb060,0,6,1.6);P2.dIn.position.set(DX+.3,2.2,DZ);town.add(P2.dIn);
 // my doorway (open)
 P2.myDoorM=new THREE.MeshBasicMaterial({color:0x0b0806});const md=new THREE.Mesh(new THREE.PlaneGeometry(1.3,2.5),P2.myDoorM);md.position.set(DOORX+.15,1.5,DOORZ);md.rotation.y=Math.PI/2;town.add(md);P2.myDoor=md;md.visible=false;
 // window frame seen from inside Dale's house
 P2.wf=new THREE.Group();const wm=std(0x2a1d14),wall=std(0x1a1512);
 const box=(w,hh,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);o.position.set(x,y,z);P2.wf.add(o)};
 const WZ=30.2;box(.1,8,4.6,DX+.2,2.5,WZ-3.7,wall);box(.1,8,4.6,DX+.2,2.5,WZ+3.7,wall);box(.1,2.6,2.9,DX+.2,4.9,WZ,wall);box(.1,1.9,2.9,DX+.2,-.15,WZ,wall);
 box(.16,2.9,.14,DX+.15,2.2,WZ-1.4,wm);box(.16,2.9,.14,DX+.15,2.2,WZ+1.4,wm);box(.16,.14,2.9,DX+.15,3.6,WZ,wm);box(.16,.14,2.9,DX+.15,.8,WZ,wm);box(.12,2.8,.07,DX+.15,2.2,WZ,wm);box(.12,.07,2.8,DX+.15,2.2,WZ,wm);
 town.add(P2.wf);P2.wf.visible=false;P2.WZ=WZ;P2.inL=new THREE.PointLight(0xaabbe0,0,8,1.2);P2.inL.position.set(DX+3.2,3.2,WZ-2.2);town.add(P2.inL);
 // shadow people (lamp people)
 const eyeTex=canvasTex(64,64,(c)=>{c.fillStyle='#050505';c.fillRect(0,0,64,64);c.fillStyle='#fffbe6';c.fillRect(15,24,9,7);c.fillRect(40,24,9,7)});
 const blackM=std(0x070708,{roughness:1});
 P2.shadows=[];const spots=[[-5.7,40,1],[5.7,31,-1],[-5.7,22,1],[5.7,13,-1],[-5.7,4,1],[5.7,-5,-1],[-5.7,-14,1],[5.7,-23,-1]];
 spots.forEach(([x,z,s],i)=>{const p=tm.person(false,i);p.g.traverse(o=>{if(o.isMesh)o.material=blackM});const hd=p.headPivot.children[0];
  const fM=new THREE.MeshBasicMaterial({map:eyeTex});hd.material=[blackM,blackM,blackM,blackM,fM,blackM];p.fM=fM;p.hd=hd;
  for(const ex of[-.14,.14]){const e2=new THREE.Sprite(new THREE.SpriteMaterial({map:gT,color:0xfff6d8,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending}));e2.scale.set(.32,.32,1);e2.position.set(ex,.05,.36);hd.add(e2)}
  p.g.position.set(x,.25,z);p.g.rotation.y=s*Math.PI/2;p.g.visible=false;P2.shadows.push(p)});
 P2.skin=std(0xf2c79f);P2.eyeTex=eyeTex;P2.blackM=blackM;
 // lamp with a person inside (silhouette sprite)
 const silTex=canvasTex(256,256,(c)=>{const g=c.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,'rgba(255,248,220,1)');g.addColorStop(.35,'rgba(255,214,150,.75)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,256,256);
  c.fillStyle='rgba(30,20,10,.85)';c.fillRect(110,92,36,32);for(let i=0;i<5;i++){c.beginPath();c.moveTo(110+i*8,94);c.lineTo(114+i*8,78);c.lineTo(118+i*8,94);c.fill()}c.fillRect(102,126,52,56);c.fillRect(92,128,10,44);c.fillRect(154,128,10,44);c.fillRect(106,182,18,36);c.fillRect(132,182,18,36)});
 P2.sil=new THREE.Sprite(new THREE.SpriteMaterial({map:silTex,transparent:true,opacity:0,depthWrite:false}));P2.sil.renderOrder=5;P2.sil.scale.set(3.2,3.2,1);P2.sil.position.set(-5.2,6.2,40.05);town.add(P2.sil);
 P2.myLamp=tm.lamps.find(L=>L.s===-1&&L.z===40);
 // ---------- Dale's room (away from town)
 const RX=300,RZ=0;P2.RX=RX;P2.RZ=RZ;const room=new THREE.Group();town.add(room);P2.room=room;room.visible=false;
 const wood=canvasTex(512,512,(c)=>{const r=rng(4);for(let i=0;i<16;i++){c.fillStyle=`hsl(25,${35+r()*10}%,${18+r()*8}%)`;c.fillRect(0,i*32,512,31)}for(let i=0;i<900;i++){c.fillStyle=`rgba(0,0,0,${r()*.15})`;c.fillRect(r()*512,r()*512,30*r(),1)}});
 wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.repeat.set(3,3);
 const fl=new THREE.Mesh(new THREE.PlaneGeometry(10,10),new THREE.MeshStandardMaterial({map:wood,roughness:.7}));fl.rotation.x=-Math.PI/2;fl.position.set(RX,.01,RZ);room.add(fl);
 const wallM=std(0x2d3a2c);
 const wp=(w,hh,x,y,z,ry,m=wallM)=>{const o=new THREE.Mesh(new THREE.PlaneGeometry(w,hh),m);o.position.set(x,y,z);o.rotation.y=ry;room.add(o);return o};
 wp(10,5,RX,2.5,RZ-4.5,0);wp(10,5,RX-4.5,2.5,RZ,Math.PI/2);wp(10,5,RX+4.5,2.5,RZ,-Math.PI/2);wp(10,5,RX,2.5,RZ+4.5,Math.PI);
 const ce=new THREE.Mesh(new THREE.PlaneGeometry(10,10),std(0x151412));ce.rotation.x=Math.PI/2;ce.position.set(RX,5,RZ);room.add(ce);
 // drawings wall texture
 const names=['R. COLE','E. MARSH','J. PRICE','T. DALE','M. ORTIZ','L. KIM','S. BAKER','A. REED','N. VOSS','K. HALE','D. PARK','B. FINCH','C. WARD','O. LANE','P. MOSS','H. GRAY','I. SHAW','G. ROSS','F. WEST','V. HART','W. CROSS','Y. STONE','Z. BELL','Q. FOX'];
 const drawWall=(seed,W2,H2)=>canvasTex(W2,H2,(c)=>{const r=rng(seed);c.fillStyle='#24301f';c.fillRect(0,0,W2,H2);
  for(let i=0;i<4000;i++){c.fillStyle=`rgba(0,0,0,${r()*.15})`;c.fillRect(r()*W2,r()*H2,4,4)}
  let k=0;for(let y=30;y<H2-150;y+=175)for(let x=20;x<W2-120;x+=138){const xx=x+(r()-.5)*20,yy=y+(r()-.5)*20;c.save();c.translate(xx+60,yy+78);c.rotate((r()-.5)*.14);
   c.fillStyle=`hsl(45,${30+r()*20}%,${78+r()*10}%)`;c.fillRect(-60,-78,120,156);c.strokeStyle='rgba(40,35,30,.85)';c.lineWidth=3;
   c.beginPath();c.moveTo(-20,48);c.lineTo(-20,-50);c.lineTo(18,-50);c.stroke();c.fillStyle='rgba(40,35,30,.85)';c.fillRect(10,-52,22,8);
   c.fillStyle='rgba(240,190,60,.55)';c.beginPath();c.moveTo(14,-44);c.lineTo(30,-44);c.lineTo(44,30);c.lineTo(0,30);c.fill();
   if(r()<.7){c.fillStyle='rgba(30,25,20,.8)';c.fillRect(14,0,10,10);c.fillRect(12,10,14,16);c.fillRect(13,26,5,10);c.fillRect(20,26,5,10)}
   c.fillStyle='#2a2420';c.font='16px PM';c.textAlign='center';const nm=names[(k*7+seed)%names.length];const yr=1952+Math.floor(r()*73);
   c.fillText(nm,0,58);c.fillStyle='#8a1d16';c.fillText(nm==='T. DALE'?'1987':String(yr),0,74);
   c.fillStyle='#b3201a';c.beginPath();c.arc(0,-70,5,0,7);c.fill();c.restore();k++}});
 const wallBack=new THREE.MeshStandardMaterial({map:drawWall(3,2048,1024),roughness:.9});const wallLeft=new THREE.MeshStandardMaterial({map:drawWall(11,2048,1024),roughness:.9});
 wp(9,4.5,RX,2.45,RZ-4.48,0,wallBack);wp(9,4.5,RX-4.48,2.45,RZ,Math.PI/2,wallLeft);
 // newest drawing (on back wall)
 const newTex=canvasTex(512,640,(c)=>{c.fillStyle='#f1e6c8';c.fillRect(0,0,512,640);const r=rng(9);for(let i=0;i<1500;i++){c.fillStyle=`rgba(90,70,40,${r()*.08})`;c.fillRect(r()*512,r()*640,3,3)}
  c.strokeStyle='#2d2722';c.lineWidth=9;c.beginPath();c.moveTo(150,560);c.lineTo(150,120);c.lineTo(300,120);c.stroke();c.fillStyle='#2d2722';c.fillRect(270,110,70,26);
  c.fillStyle='rgba(255,200,60,.6)';c.beginPath();c.moveTo(285,140);c.lineTo(325,140);c.lineTo(400,540);c.lineTo(200,540);c.fill();
  c.fillStyle='#6b4f3a';c.fillRect(400,330,90,210);c.fillStyle='#2d2722';c.font='34px PM';c.fillText('11',425,320);
  // green spiky-haired kid
  const kx=268,ky=400;c.fillStyle='#e8b98c';c.fillRect(kx,ky,56,52);c.fillStyle='#2fa84a';for(let i=0;i<6;i++){c.beginPath();c.moveTo(kx-4+i*11,ky+6);c.lineTo(kx+2+i*11,ky-22);c.lineTo(kx+10+i*11,ky+6);c.fill()}c.fillRect(kx-4,ky-2,64,12);
  c.fillStyle='#222';c.fillRect(kx+12,ky+20,7,9);c.fillRect(kx+36,ky+20,7,9);c.fillRect(kx+18,ky+38,20,4);
  c.fillStyle='#2f8f3e';c.fillRect(kx-6,ky+54,68,70);c.fillStyle='#ddd';c.fillRect(kx+26,ky+56,4,66);c.fillStyle='#5d646e';c.fillRect(kx+2,ky+124,22,44);c.fillRect(kx+32,ky+124,22,44);
  c.fillStyle='#b3201a';c.font='64px PM';c.textAlign='center';c.fillText('1987',256,622);c.fillStyle='#b3201a';c.beginPath();c.arc(256,30,12,0,7);c.fill()});
 P2.newM=new THREE.MeshStandardMaterial({map:newTex,roughness:.9,emissive:0xffffff,emissiveMap:newTex,emissiveIntensity:.12});
 P2.newD=new THREE.Mesh(new THREE.PlaneGeometry(1.0,1.25),P2.newM);P2.newD.position.set(RX+.9,2.1,RZ-4.44);room.add(P2.newD);
 // desk, lamp, chair, paper stacks
 const desk=std(0x3b2a1c);const bx=(w,hh,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,hh,d),m);o.position.set(RX+x,y,RZ+z);o.castShadow=o.receiveShadow=true;room.add(o);return o};
 bx(2.4,.12,1.2,2.4,1.05,-3.4,desk);for(const[x,z]of[[1.3,-3.9],[3.5,-3.9],[1.3,-2.9],[3.5,-2.9]])bx(.1,1.0,.1,x,.5,z,desk);
 for(let i=0;i<5;i++)bx(.5,.04,.65,1.6+i*.05,1.13+i*.04,-3.3,std(0xe9dfc4));
 bx(.25,.05,.25,3.2,1.13,-3.6,std(0x222222));bx(.04,.5,.04,3.2,1.4,-3.6,std(0x222222));bx(.36,.18,.3,3.12,1.66,-3.55,std(0x1d4a2a));
 P2.deskLight=new THREE.PointLight(0xffb868,26,14,1.5);P2.deskLight.position.set(RX+3.0,1.55,RZ-3.3);room.add(P2.deskLight);
 const lg=gs();lg.material.opacity=.8;lg.scale.set(1.2,1.2,1);lg.position.set(RX+3.05,1.55,RZ-3.4);room.add(lg);
 P2.fill=new THREE.PointLight(0xc9d6ff,5,16,1.2);P2.key=new THREE.PointLight(0xffd6a8,9,9,1.4);P2.key.position.set(RX-.6,2.6,RZ+3.2);room.add(P2.key);P2.fill.position.set(RX-1,4.2,RZ+1);room.add(P2.fill);
 bx(.8,.08,.8,1.2,.75,-2.4,desk);bx(.8,.9,.08,1.2,1.2,-2.0,desk);
 // room window (right wall) with night/dawn sky
 const skyT=(a,b2,c3)=>canvasTex(256,256,(c)=>{const g=c.createLinearGradient(0,0,0,256);g.addColorStop(0,a);g.addColorStop(.7,b2);g.addColorStop(1,c3);c.fillStyle=g;c.fillRect(0,0,256,256);
  c.fillStyle='#0b0b10';c.fillRect(0,200,256,56);for(let i=0;i<8;i++)c.fillRect(i*34,170-((i*37)%40),26,90)});
 P2.winN=new THREE.MeshBasicMaterial({map:skyT('#03050c','#0c1430','#1a1f3a')});P2.winD=new THREE.MeshBasicMaterial({map:skyT('#4b5f9a','#ff9a4a','#ffd08a'),transparent:true,opacity:0});
 const w1=new THREE.Mesh(new THREE.PlaneGeometry(1.8,2.0),P2.winN);w1.position.set(RX+4.47,2.5,RZ-.5);w1.rotation.y=-Math.PI/2;room.add(w1);
 const w2=new THREE.Mesh(new THREE.PlaneGeometry(1.8,2.0),P2.winD);w2.position.set(RX+4.46,2.5,RZ-.5);w2.rotation.y=-Math.PI/2;room.add(w2);
 for(const [w,hh,y,z] of [[.12,2.2,2.5,-1.45],[.12,2.2,2.5,.45],[.12,.12,3.55,-.5],[.12,.12,1.45,-.5],[.08,2.0,2.5,-.5],[.08,.08,2.5,-.5]]){const o=new THREE.Mesh(new THREE.BoxGeometry(.14,hh,w===.12&&hh===.12?2.0:w),std(0x2a1d14));o.position.set(RX+4.42,y,RZ+z);if(hh<.2)o.scale.set(1,1,1);room.add(o)}
 P2.dawnL=new THREE.PointLight(0xff9a50,0,14,1.2);P2.dawnL.position.set(RX+3.6,2.6,RZ-.5);room.add(P2.dawnL);
}
window.P2=P2;window.dbg={ep,tm,camera,town,render:()=>composers.town.c.render(),THREE};const note=document.getElementById('note'),dawn=document.getElementById('dawn'),tag=document.getElementById('tag');
function showNote(html,t,t0,t1){note.innerHTML=html;const o=ss(t0,t0+.25,t)*(1-ss(t1-.15,t1,t));note.style.opacity=o;note.style.transform=`rotate(-2.5deg) scale(${(.92+.08*ss(t0,t0+.35,t)).toFixed(3)})`}
function ep4reset(){P2.inL.intensity=0;P2.hero2.g.visible=false;P2.kidB.g.visible=false;P2.room.visible=false;P2.wf.visible=false;P2.sil.material.opacity=0;
 P2.shadows.forEach(p=>{p.g.visible=false;p.hd.material[4]=p.fM;for(let i of[0,1,2,3,5])p.hd.material[i]=P2.blackM});
 P2.hg.forEach(s=>s.material.opacity=0);P2.bg.material.opacity=0;note.style.opacity=0;dawn.style.opacity=0;tag.style.opacity=0;
 P2.dHinge.rotation.y=0;P2.dGlowM.color.set(0x000000);P2.dIn.intensity=0;dPorch(0);P2.myDoor.visible=false;ep.door.visible=true;ep.knob.visible=true;
 ep.dale.g.visible=false;ep.hero.g.visible=false;P2.myLamp.bulbM.color.setScalar(.15);
 tm.sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(28),THREE.MathUtils.degToRad(195));}
function dPorch(on){P2.dPorch.intensity=on*16;P2.dPGlow.material.opacity=on*.95;P2.dScM.color.setScalar(lerp(.15,4,on)).multiply(new THREE.Color(1,.85,.6))}
function dalePose(o){const D=ep.dale;D.g.visible=true;D.g.position.set(o.x,.25,o.z);D.g.rotation.y=o.ry??0;
 const sw=o.walk?Math.sin(o.t*6)*.5:0;D.limbs[0].rotation.set(sw,0,0);D.limbs[1].rotation.set(-sw,0,0);D.limbs[2].rotation.set(-sw,0,0);D.limbs[3].rotation.set(sw,0,0);
 if(o.wave)D.limbs[1].rotation.set(-.2,0,2.5+Math.sin(o.t*7)*.35);
 if(o.point)D.limbs[1].rotation.set(-1.55,0,.05);
 if(o.give)D.limbs[1].rotation.set(-1.25,0,.1);
 if(o.write)D.limbs[1].rotation.set(-1.0+Math.sin(o.t*9)*.08,0,.2+Math.sin(o.t*5.3)*.1);
 if(o.push){D.limbs[0].rotation.set(-1.5*o.push,0,0);D.limbs[1].rotation.set(-1.5*o.push,0,0)}
 if(o.hug){D.limbs[0].rotation.set(-1.25,0,-.45);D.limbs[1].rotation.set(-1.25,0,.45)}
 D.headPivot.rotation.set(o.lookUp?-o.lookUp*.6:0,o.lookBack??0,o.tilt??0);D.faceM.map=tm.faces[o.face??'blank']}
function h2Pose(o){const H=P2.hero2;H.g.visible=true;H.g.position.set(o.x,.25,o.z);H.g.rotation.y=o.ry??0;const sw=o.walk?Math.sin(o.t*6)*.55:0;
 H.limbs[0].rotation.set(sw,0,0);H.limbs[1].rotation.set(-sw,0,0);H.limbs[2].rotation.set(-sw,0,0);H.limbs[3].rotation.set(sw,0,0);
 if(o.hug){H.limbs[0].rotation.set(-1.2,0,-.5);H.limbs[1].rotation.set(-1.2,0,.5)}
 H.headPivot.rotation.set(o.lookUp?-o.lookUp*.6:0,o.lookBack??0,0);H.faceM.map=tm.faces[o.face??'calm']}
const EV4=TL.ev||{};
const roomOn=()=>{P2.room.visible=true;Nt({t:0,lamps:0,windows:0,crowd:false});town.fog.near=30;town.fog.far=200};
const RV=(x,y,z)=>V(P2.RX+x,y,P2.RZ+z);
const flick=(t,t0)=>{const k=t-t0;if(k<0)return 0;if(k>.9)return 1;return [0,1,0,0,1,0,1,1,0,1][Math.floor(k*11)%10]};
const DAWN={day:.42,crowd:false,windows:0,sunGone:false};
function dawnSet(o={}){Nt({t:o.t??0,lamps:o.lamps??0,...DAWN});town.fog.color.set(0xd59a6a);town.fog.near=40;town.fog.far=320;tm.sunDir.setFromSphericalCoords(1,THREE.MathUtils.degToRad(82),THREE.MathUtils.degToRad(265));tm.sky.material.uniforms.sunPosition.value.copy(tm.sunDir);dawn.style.opacity=o.d??.85}
// ================= SCENES =================
const S={};
S.recap=(t,s,f)=>{const a=s.C[1];porch(1);sep.style.opacity=.9;Nt({t,lamps:lampFront(31.5),windows:.65});
 tag.innerHTML='<div style="font-size:46px;letter-spacing:10px;opacity:.85">THE LAST STREETLIGHT</div><div style="font-size:150px;color:#ffd23c;line-height:1">PART 2</div>';tag.style.opacity=t<a?ss(0,.25,t)*(1-ss(a-.4,a-.1,t)):0;
 if(t<a){heroPose({x:-9.55,z:DOORZ-.25,t,ry:-Math.PI/2,face:'scared',reach:true,lookBack:.6});const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);camLook(V(hp.x+.35,hp.y,hp.z+2.1+t*.1),V(hp.x,hp.y+.15,hp.z),42);shake(f,.05);setHud('',0)}
 else{const lt=t-a;ep.winM.map=ep.winM.emissiveMap=ep.winTex[1];ep.winM.emissiveIntensity=1.1;ep.winM.needsUpdate=true;heroPose({x:-9.55,z:DOORZ-.25,t,ry:-Math.PI/2,face:'scared'});
  camLook(V(-7.4,2.0,DOORZ+2.15),V(-10.4,2.0,DOORZ+2.15),lerp(34,24,lt/(s.d-a)));setHud('',0)}
 return 'town'};
S.dark=(t,s,f)=>{const a=s.C[1],b=s.C[2];porch(0);ep.winM.emissiveIntensity=0;Nt({t,lamps:0,windows:0,amb:1.5});
 if(t<a){heroPose({x:-9.0,z:DOORZ-.3,t,ry:Math.PI/2,face:'scared'});camLook(V(-2,1.7,DOORZ+3),V(-6,1.5,-60),50);setHud('',0)}
 else if(t<b){const lt=t-a;Nt({t,lamps:0,windows:0,amb:4.5});heroPose({x:-9.0,z:DOORZ-.3,t,ry:Math.PI/2,face:'scared'});ep.hero.limbs[0].rotation.set(-1.25,0,-.1);ep.hero.limbs[1].rotation.set(-1.25,0,.1);
  const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);camLook(V(hp.x+1.9,hp.y+.05,hp.z+.35),V(hp.x,hp.y-.05,hp.z),42)}
 else{const lt=t-b;const on=flick(t,b+.35);dPorch(on);heroPose({x:-9.0,z:DOORZ-.3,t,ry:Math.PI/2,face:'scared'});camLook(V(-11.2,2.3,DOORZ+1.4),V(DX,1.8,DZ),lerp(40,32,ss(b,s.d,t)))}
 return 'town'};
S.dale=(t,s,f)=>{const a=s.C[1],b=s.C[2];porch(0);Nt({t,lamps:0,windows:0,amb:.6});dPorch(1);
 const op=ss(.5,1.4,t);P2.dHinge.rotation.y=-1.45*op;P2.dGlowM.color.setRGB(1.1*op,.7*op,.32*op);P2.dIn.intensity=7*op;
 if(t<a){heroPose({x:-7.5,z:DOORZ-.6,t,ry:Math.PI/2,face:'scared'});dalePose({x:DX-.25,z:DZ,ry:-Math.PI/2,t,face:'blank'});ep.dale.g.visible=t>.9;camLook(V(-3,1.9,DZ+3.5),V(DX,1.9,DZ),34)}
 else if(t<b){dalePose({x:DX-.45,z:DZ,ry:-Math.PI/2,t,wave:1,face:'blank'});heroPose({x:-7.5,z:DOORZ-.6,t,ry:Math.PI/2,face:'scared'});camLook(V(4.5,2.3,DZ+.6),V(DX-.4,2.4,DZ),40)}
 else{const lt=t-b;dalePose({x:DX-.45,z:DZ,ry:-Math.PI/2,t,face:'blank'});const hp=new THREE.Vector3();ep.dale.headPivot.getWorldPosition(hp);camLook(V(hp.x-2.4+lt*.18,hp.y+.05,hp.z+.25),V(hp.x,hp.y+.3,hp.z),34);
  setHud(`<div class="k">HASN'T SPOKEN SINCE</div><div class="big">1987</div>`,ss(0,.3,lt))}
 return 'town'};
S.inside=(t,s,f)=>{const a=s.C[1],b=s.C[2],c=s.C[3];roomOn();
 heroPose({x:P2.RX-1.0,z:P2.RZ+.8,t,ry:Math.PI*.85,face:'scared',lookUp:t<a?.25:0});dalePose({x:P2.RX+1.4,z:P2.RZ-1.0,ry:-Math.PI*.7,t,face:'blank',give:t>=b&&t<c});
 if(t<a){camLook(RV(-2.2,2.1,3.6-t*.25),RV(.2,2.4,-4.5),56)}
 else if(t<b){const lt=t-a;camLook(RV(-2.6+lt*.45,2.3,-2.2),RV(-2.6+lt*.45,2.4,-4.5),44)}
 else if(t<c){camLook(RV(-2.1,2.3,2.5),RV(1.4,1.9,-1.0),44)}
 else{camLook(RV(-2.1,2.3,2.5),RV(1.4,1.9,-1.0),44);black.style.opacity=.45;showNote('The lights don’t go out.<br><b>They leave.</b>',t,c,s.d)}
 return 'town'};
S.truth=(t,s,f)=>{const a=s.C[1],b=s.C[2],c=s.C[3],d=s.C[4];
 if(t<a){Nt({t,lamps:(seed,L)=>L===P2.myLamp?1:0,windows:0});P2.sil.material.opacity=ss(.4,1.6,t)*.85;camLook(V(-3.2,1.2,44),V(-5.2,lerp(5.2,6.4,ss(0,a,t)),40),lerp(44,30,t/a))}
 else if(t<b){const lt=t-a;sep.style.opacity=.95;const out=lt>1.1;Nt({t,lamps:(seed,L)=>(L===P2.myLamp&&!out)?1:0,windows:out?.1:.5});
  const K=P2.kidB;K.g.visible=true;K.g.position.set(-5.9,.25,40.5);K.g.rotation.y=Math.PI/2;K.faceM.map=tm.faces.scared;K.headPivot.rotation.set(-.35,0,0);
  camLook(V(-2.6,1.3,43.4),V(-5.6,2.9,40),46);setHud(`<div class="mid">1987</div>`,1);if(out&&lt<1.25)shake(f,.12)}
 else if(t<c){const lt=t-b;Nt({t,lamps:0,windows:.12,amb:4});const XS=[-2.4,1.9,-.7,3.0,-3.3,.8,3.5,-1.6];P2.shadows.forEach((p,i)=>{p.g.visible=true;const z=31-i*5.5+lt*.9;p.g.position.set(XS[i],.25,z);p.g.rotation.y=0;const sw=Math.sin(lt*4+i)*.35;p.limbs[2].rotation.x=-sw;p.limbs[3].rotation.x=sw;p.limbs[0].rotation.x=sw*.6;p.limbs[1].rotation.x=-sw*.6;p.headPivot.rotation.set(0,Math.sin(t*1.3+i)*.35,0)});
  camLook(V(0,1.8,41-lt*.6),V(0,1.9,8),46)}
 else if(t<d){const lt=t-c;Nt({t,lamps:0,windows:.12,amb:4});const p=P2.shadows[0];p.g.visible=true;p.g.position.set(-5.7,.25,40);p.g.rotation.y=Math.PI/2;p.limbs.forEach(l=>l.rotation.set(0,0,0));p.headPivot.rotation.set(0,0,0);
  const sw=EV4.face?EV4.face-s.start:(c+d)/2;if(t>=sw){p.hd.material=[P2.skin,P2.skin,P2.skin,P2.skin,ep.hero.faceM,P2.skin];ep.hero.faceM.map=tm.faces.blank}
  const hp=new THREE.Vector3();p.headPivot.getWorldPosition(hp);camLook(V(hp.x+2.0-lt*.08,hp.y+.25,hp.z+.2),V(hp.x,hp.y+.3,hp.z),30);if(t>=sw&&t<sw+.15){flash.style.opacity=.5*(1-(t-sw)/.15)}}
 else{const lt=t-d;dawnSet({t,d:.6,lamps:(seed,L)=>L===P2.myLamp?1:0});P2.sil.material.opacity=.95;camLook(V(-4.6,4.5,43.5),V(-5.2,6.5,40),lerp(36,26,lt/(s.d-d)))}
 return 'town'};
S.stare=(t,s,f)=>{const a=s.C[1],b=s.C[2],c=s.C[3],d=s.C[4],e=s.C[5];
 if(t<a){sep.style.opacity=.9;Nt({t,lamps:lampFront(5)});const D=dalePose({x:8.2,z:16,ry:-Math.PI/2,t,face:'blank',lookUp:.55});camLook(V(10.6,2.1,18.8),V(0,6.5,8),50)}
 else if(t<b){Nt({t,lamps:0,windows:.25,amb:1.8});P2.wf.visible=true;P2.inL.intensity=5;dalePose({x:DX+.95,z:P2.WZ-.25,ry:-Math.PI/2-.35,t,point:1,face:'blank'});camLook(V(DX+3.6,2.7,P2.WZ-2.9),V(DX-.3,2.3,P2.WZ+.4),46)}
 else if(t<c){Nt({t,lamps:0,windows:.25,amb:1.8});P2.wf.visible=true;camLook(V(DX+2.2,2.4,P2.WZ),V(-5.2,5.2,40),30);black.style.opacity=.4;showNote('That one is my brother.<br><b>1987</b>',t,b,c)}
 else if(t<d){const lt=t-c;const off=lt>(d-c)-.55;Nt({t,lamps:(seed,L)=>(L===P2.myLamp&&!off)?1:0,windows:.4,amb:1.5});P2.sil.material.opacity=off?0:.8;P2.wf.visible=true;
  camLook(V(DX+2.6,2.3,P2.WZ-.6),V(-5.2,4.8,40),34);setHud(clockHud(off?'11:11':'11:10',off),1);if(off&&lt<(d-c)-.4)shake(f,.1)}
 else if(t<e){const lt=t-d;Nt({t,lamps:0,windows:0,amb:.7});porch(0);ep.winM.map=ep.winM.emissiveMap=ep.winTex[1];ep.winM.emissiveIntensity=1.2;ep.winM.needsUpdate=true;camLook(V(-2.5,2.1,DOORZ+2.1),V(-10.4,2.0,DOORZ+2.15),lerp(30,20,lt/(e-d)))}
 else{const lt=t-e;roomOn();heroPose({x:P2.RX-1.0,z:P2.RZ+.8,t,ry:Math.PI*.15,face:'scared'});const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);camLook(V(hp.x+.4,hp.y+.05,hp.z+1.6-lt*.2),V(hp.x,hp.y+.2,hp.z),38);
  setHud('<div class="big red">MINE.</div>',ss(0,.15,lt));if(lt<.3)shake(f,.12)}
 return 'town'};
S.twist=(t,s,f)=>{const a=s.C[1],b=s.C[2],c=s.C[3],d=s.C[4],e=s.C[5],g=s.C[6];roomOn();
 const sky=ss(e,g,t);P2.winD.opacity=sky;P2.dawnL.intensity=sky*22;
 heroPose({x:P2.RX-.4,z:P2.RZ-.6,t,ry:Math.PI,face:'scared'});dalePose({x:P2.RX+2.4,z:P2.RZ-2.5,ry:Math.PI,t,face:'blank',write:t>=c&&t<d});
 const nd=P2.newD.position;P2.newM.emissiveIntensity=.12+.3*ss(0,a,t);
 if(t<a){camLook(V(nd.x-.6,2.2,nd.z+lerp(4.2,2.4,ss(0,a,t))),V(nd.x,2.1,nd.z),46)}
 else if(t<b){const lt=t-a;camLook(V(nd.x,2.15,nd.z+1.9-lt*.08),V(nd.x,2.12,nd.z),36)}
 else if(t<c){const lt=t-b;camLook(V(nd.x,1.6,nd.z+.75-lt*.05),V(nd.x,1.53,nd.z),30)}
 else if(t<d){camLook(RV(-.2,2.5,.6),RV(2.4,1.5,-3.0),44)}
 else if(t<e){camLook(RV(-.2,2.5,.6),RV(2.4,1.5,-3.0),44);black.style.opacity=.45;showNote('If you knock again before sunrise,<br><b>it has to let you back in.</b>',t,d,e)}
 else if(t<g){heroPose({x:P2.RX+2.4,z:P2.RZ+.2,t,ry:Math.PI/2,face:'scared'});camLook(RV(.4,2.3,1.6),RV(4.4,2.4,-.5),44)}
 else{const lt=t-g;dalePose({x:P2.RX+1.4,z:P2.RZ-1.0,ry:-Math.PI*.7,t,face:lt>.45?'calm':'blank',tilt:-.08});const hp=new THREE.Vector3();ep.dale.headPivot.getWorldPosition(hp);
  camLook(V(hp.x-1.35+lt*.04,hp.y+.08,hp.z-.98+lt*.03),V(hp.x,hp.y+.3,hp.z),30)}
 return 'town'};
S.end=(t,s,f)=>{const a=s.C[1],b=s.C[2],c=s.C[3],d=s.C[4],e=s.C[5];
 const T=s.start+t;dawnSet({t});P2.dHinge.rotation.y=-1.45;P2.dGlowM.color.setRGB(.25,.15,.08);
 const glowAmt=ss(a+.2,b,t);
 if(t<a){const k=ss(.2,1.3,t);heroPose({x:lerp(DX-.6,5.2,k),z:DZ,t,ry:-Math.PI/2+ (k<1?.3*Math.sin(k*9):0),run:k<1?.8:0,face:'scared',lookBack:k*.8});
  dalePose({x:DX-.5,z:DZ,ry:-Math.PI/2,t,push:1-ss(.4,1.2,t),face:'blank'});camLook(V(-1.5,2.0,DZ+5.5),V(7,1.6,DZ),42)}
 else if(t<b){const lt=t-a;heroPose({x:5.2,z:DZ,t,ry:-Math.PI/2,face:'scared',lookUp:.25});ep.hero.limbs[0].rotation.set(-1.2,0,-.15);ep.hero.limbs[1].rotation.set(-1.2,0,.15);
  P2.hg.forEach(s2=>s2.material.opacity=glowAmt);P2.bg.material.opacity=glowAmt*.55;const hp=new THREE.Vector3();ep.hero.headPivot.getWorldPosition(hp);camLook(V(hp.x-1.9,hp.y+.1,hp.z-.6),V(hp.x,hp.y-.25,hp.z),44);
  if(t>b-.3)flash.style.opacity=ss(b-.3,b,t)*.6}
 else if(t<c){const lt=t-b;heroPose({x:5.2,z:DZ,t,ry:-Math.PI/2,face:'scared'});P2.hg.forEach(s2=>s2.material.opacity=1);P2.bg.material.opacity=.7;
  ep.door.visible=false;ep.knob.visible=false;P2.myDoor.visible=true;const k=ss(.2,(c-b)-.6,lt);
  h2Pose({x:lerp(-9.6,-4.2,k),z:lerp(DOORZ,35.0,k),ry:Math.PI/2,t,walk:k<1,hug:k>=.98,face:'calm'});dalePose({x:lerp(1.5,-3.35,ss(0,.85,k)),z:35.0,ry:-Math.PI/2,t,walk:k<.85,hug:k>.85,face:'calm'});camLook(V(2.0,2.0,30.0),V(-6.5,1.5,36.5),40)}
 else if(t<d){const lt=t-c;h2Pose({x:-4.05,z:35.0,ry:Math.PI/2,t,hug:1,face:'calm'});dalePose({x:-3.35,z:35.0,ry:-Math.PI/2,t,hug:1,face:'calm',tilt:.1});ep.door.visible=false;ep.knob.visible=false;P2.myDoor.visible=true;
  const hp=new THREE.Vector3();ep.dale.headPivot.getWorldPosition(hp);camLook(V(hp.x-2.2,hp.y-.1,hp.z+1.6-lt*.1),V(hp.x,hp.y+.15,hp.z),32)}
 else if(t<e){const lt=t-d;dawnSet({t,lamps:(seed,L)=>L===P2.myLamp?1:0});P2.sil.material.opacity=.95*ss(.3,1.0,lt);P2.myLamp.spr.material.opacity=.9*ss(.2,.8,lt);
  camLook(V(-3.6,1.4,44.5),V(-5.2,6.4,40),lerp(40,30,lt/(e-d)));if(lt>.2&&lt<.4)shake(f,.08)}
 else{const lt=t-e;dawnSet({t,lamps:(seed,L)=>L===P2.myLamp?1:0});P2.sil.material.opacity=.95;h2Pose({x:-5.0,z:38.2,ry:0,t,face:lt>.7?'calm':'blank',lookUp:.9});
  const hp=new THREE.Vector3();P2.hero2.headPivot.getWorldPosition(hp);camLook(V(-5.0,5.4,40.6),V(hp.x,hp.y+.15,hp.z),lerp(34,22,ss(0,s.d-e,lt)));if(lt>s.d-e-1.0)P2.hero2.faceM.map=P2.eyeTex;
  if(lt>s.d-e-.35)black.style.opacity=ss(s.d-e-.35,s.d-e,lt)}
 return 'town'};
S.cta=(t,s,f)=>{porch(0);Nt({t,lamps:0,windows:0});black.style.opacity=1;setHud('',0);
 cta.style.zIndex=10;const a=s.C[1]+.1;const q=t<a-.1;cta.style.top=q?'860px':'700px';cta.style.opacity=q?ss(s.P[0][0]-.1,s.P[0][0]+.3,t):ss(a-.1,a+.25,t);
 const pop=1+.06*Math.max(0,Math.sin((t-a)*4))*(t>a?1:0);
 cta.innerHTML=q?'Would YOU have knocked?':`<div style="transform:scale(${pop.toFixed(3)})"><span style="color:#ff4a3d">&#10084;</span> LIKE<br>&#128172; COMMENT<br><span style="background:#ff2a2a;padding:4px 26px;border-radius:14px">SUBSCRIBE</span><br><span style="color:#ffd23c;font-size:96px">for PART 3!</span></div>`;return 'town'};
'''
h=h[:a]+scenes+h[b:]
# reset hook in renderFrame
R("flash.style.opacity=0;black.style.opacity=0;cta.style.opacity=0;","ep4reset();flash.style.opacity=0;black.style.opacity=0;cta.style.opacity=0;setHud('',0);")
# wait for marker font before textures drawn: load fonts at start
R("const WIDTH=1080,HEIGHT=1920;","const WIDTH=1080,HEIGHT=1920;await document.fonts.load('40px PM');")
open(f'{S}/web/ep4.html','w').write(h)
print('ok',len(h))
