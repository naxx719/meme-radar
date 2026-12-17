const LAMPS=[];
const SIDEW=[];
// ===== ep7 world additions =====
// town: neighbours on our side, street lamps, extra trees
function nbHouse(x,z,ry,i){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=ry;yard.add(g);
 mesh(new THREE.BoxGeometry(16,9,11),S(nbCols[(i+2)%5],{roughness:.85}),[0,4.5,0],g);
 const sh=new THREE.Shape();sh.moveTo(-9,0);sh.lineTo(9,0);sh.lineTo(0,5.5);sh.lineTo(-9,0);mesh(new THREE.ExtrudeGeometry(sh,{depth:12,bevelEnabled:false}),S([0x6a3f3f,0x4f5a6a,0x7a4f3f][i%3],{roughness:.8}),[0,9,-6],g);
 for(const wx of[-4,4])mesh(new THREE.BoxGeometry(2.6,2.6,.2),S(0xfff1d0,{emissive:0xffd590,emissiveIntensity:.05}),[wx,4.8,5.55],g);
 mesh(new THREE.BoxGeometry(2.2,4.2,.2),M(0x3d5a80,{roughness:.5}),[0,2.1,5.55],g)}
[[-36,-18,0],[36,-18,1],[-60,-18,2],[60,-18,3]].forEach(([x,z,i])=>nbHouse(x,z,0,i));
for(let x=-54;x<=54;x+=18){const g=new THREE.Group();g.position.set(x+9,0,14.9);yard.add(g);LAMPS.push(g);mesh(new THREE.CylinderGeometry(.13,.16,7,10),M(0x2b2f36,{roughness:.4,metalness:.6}),[0,3.5,0],g);
 mesh(RB(.6,.35,1.2,.12),M(0x2b2f36,{roughness:.4,metalness:.6}),[0,7,-.4],g);mesh(new THREE.BoxGeometry(.45,.06,.9),S(0xfff3c4,{emissive:0xffe0a0,emissiveIntensity:.3}),[0,6.8,-.4],g,false)}
tree(-24,12.2,.6);tree(22,12.2,.55);tree(-44,-9,1.0);tree(46,-8,1.1);
// fetch ball
const ball=mesh(new THREE.SphereGeometry(.24,20,14),M(0xd8f03a,{roughness:.6,clearcoat:.1}),[0,0,0],sc);ball.visible=false;
// bedroom upgrade: desk, chair, nightstand, rug, side walls, day window
const winDay=canvasTex(256,256,(x)=>{const g=x.createLinearGradient(0,0,0,256);g.addColorStop(0,'#8ec5f5');g.addColorStop(.7,'#e3f1ff');g.addColorStop(1,'#9bcf7a');x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='rgba(70,130,60,.9)';for(let i=0;i<6;i++){x.beginPath();x.arc(20+i*48,230,40,0,7);x.fill()}});
let winMesh=null,dresser=null;bed.traverse(o=>{if(o.isMesh&&o.material.isMeshBasicMaterial&&o.geometry.type==='PlaneGeometry'&&o.position.x===BX-6)winMesh=o;if(o.isMesh&&o.geometry.parameters&&o.position.x===BX+4.5&&o.position.y===2)dresser=o});
const winNight=winMesh.material.map;if(dresser)dresser.visible=false;
bed.traverse(o=>{if(o.isMesh&&o.position.x===BX+4.5&&(o.position.y===4.8||o.position.y===5.9)){o.position.x=BX+10;o.position.z=-5.0;o.position.y-=1.35}});
{const wm=S(0xe9dcc8,{roughness:.9});for(const s of[-1,1])SIDEW.push(mesh(new THREE.BoxGeometry(.5,14,26),wm,[BX+s*12.5,6,7],bed));
 const wood=M(0x8a5a36,{roughness:.45,clearcoat:.5});
 mesh(RB(5.4,.28,2.8,.06),wood,[BX+8,3.3,-4.6],bed);for(const[dx,dz]of[[-2.5,-1.2],[2.5,-1.2],[-2.5,1.2],[2.5,1.2]])mesh(new THREE.BoxGeometry(.25,3.2,.25),wood,[BX+8+dx,1.6,-4.6+dz],bed);
 mesh(RB(1.9,.25,1.9,.08),M(0x2f5d7a,{roughness:.5}),[BX+8,1.45,-2.1],bed);mesh(RB(1.9,2.3,.25,.08),M(0x2f5d7a,{roughness:.5}),[BX+8,2.7,-1.15],bed);
 for(const[dx,dz]of[[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]])mesh(new THREE.BoxGeometry(.18,1.4,.18),M(0x333333),[BX+8+dx,.7,-2.1+dz],bed);
 mesh(RB(1.9,2.5,1.9,.1),wood,[BX+2.6,1.25,-4.4],bed);
 mesh(new THREE.CylinderGeometry(3.2,3.2,.05,40),S(0x3f8f8a,{roughness:.95}),[BX+3.6,.03,-.4],bed,false);
 for(let i=0;i<3;i++)mesh(RB(1.4,.3,1.0,.05),M([0xc0392b,0x2e86c1,0xf1c40f][i],{roughness:.6}),[BX+6.1,3.6+i*.3,-5.0],bed);
 const mug=mesh(new THREE.CylinderGeometry(.25,.22,.5,16),M(0xffffff,{roughness:.3}),[BX+9.6,3.7,-3.9],bed);
 // poster
 const pt=canvasTex(256,320,(x)=>{x.fillStyle='#ffe9b0';x.fillRect(0,0,256,320);x.fillStyle='#d9a35f';x.beginPath();x.arc(128,150,70,0,7);x.fill();x.fillStyle='#7a4a24';x.fillRect(60,90,30,70);x.fillStyle='#222';x.font='bold 34px sans-serif';x.textAlign='center';x.fillText('GOOD DOG',128,285)});
 mesh(new THREE.PlaneGeometry(2.6,3.2),S(0xffffff,{map:pt,roughness:.8}),[BX+5,8.2,-5.7],bed,false);
 const bl=mesh(new THREE.CylinderGeometry(.12,.3,.9,12),M(0xdddddd,{metalness:.5,roughness:.3}),[BX+2.9,2.95,-4.7],bed);mesh(new THREE.ConeGeometry(.6,.7,20,1,true),M(0xffe8b0,{emissive:0xffc070,emissiveIntensity:1.0,side:THREE.DoubleSide}),[BX+2.9,3.65,-4.7],bed,false)}
note.position.set(BX+8.1,3.44,-4.35);note.rotation.y=.08;note.scale.setScalar(.72);
LIST.splice(0,LIST.length,'Questions for Biscuit:','1. Are you scared?','2. What will happen','   when you\'re gone?','3. Were you happy?');
// collar prop (Biscuit's) for the ending
const oldCollar=new THREE.Group();sc.add(oldCollar);{const t=mesh(new THREE.TorusGeometry(.42,.09,12,32),M(0xc0262d,{roughness:.35,clearcoat:.8}),[0,0,0],oldCollar);t.scale.set(1,1,.6);
 const tg=mesh(new THREE.CylinderGeometry(.14,.14,.035,20),M(0xe7c24a,{metalness:.9,roughness:.2}),[0,-.52,.03],oldCollar);tg.rotation.x=Math.PI/2}
