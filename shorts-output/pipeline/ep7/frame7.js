// ---- auto framing + occlusion check
const RC=new THREE.Raycaster();let OCC=null;
function occluders(){if(OCC)return OCC;OCC=[];const skip=new Set([grassMain,grassFar,flowers,stems,ground,snowGround,sky,rain,snow]);
 sc.traverse(o=>{if(o.isMesh&&!skip.has(o)&&!(o.material&&o.material.isMeshBasicMaterial&&o.material.transparent))OCC.push(o)});return OCC}
function subPts(P){if(P.isVector3)return[P];if(P.face){const s=P.g.scale.x;const h=wp(P.head);return[wp(P.g).add(V(0,.2,0)),h.clone().add(V(0,.9*s,0)),wp(P.torso)]}
 if(P.jaw){return[wp(P.body),wp(P.head).add(V(0,.4*P.g.scale.x,0)),wp(P.legs[0])]}return[wp(P)]}
const isIn=(o,P)=>{while(o){if(P&&(o===P.g||o===P))return true;o=o.parent}return false};
window.OCCLOG=[];
function frameCam(T,{subs,yaw,pitch=.12,fov=38,fill=.75,up=0,ap=.8,shake=1,minD=0,own:ow=[boy,B]}){
 const pts=[];const own=[...ow];for(const s of subs){const p=subPts(s);pts.push(...p);own.push(s)}
 const bb=new THREE.Box3().setFromPoints(pts);const c=bb.getCenter(new THREE.Vector3());c.y+=up;
 yaw+=window.YAWOFF||0;const fw=V(-Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));const rt=new THREE.Vector3().crossVectors(fw,V(0,1,0)).normalize();const uu=new THREE.Vector3().crossVectors(rt,fw);
 const vf=fov/2*Math.PI/180,hf=Math.atan(Math.tan(vf)*W/H);let d=minD;
 for(const p of pts){const q=p.clone().sub(c);const x=Math.abs(q.dot(rt))+.5,y=Math.abs(q.dot(uu))+.5,z=q.dot(fw);d=Math.max(d,x/Math.tan(hf)/fill-z,y/Math.tan(vf)/fill-z)}
 const pos=orb(c,yaw,pitch,d);if(pos.x>200)SIDEW.forEach(w=>w.visible=Math.abs(pos.x-BX)<12.2);camSet({pos,look:c,fov,ap,T,shake});
 if(window.CHECK){const occ=occluders();let bad=[];for(const p of pts){const dir=p.clone().sub(pos);const L=dir.length();RC.set(pos,dir.normalize());RC.far=L-.3;
  const h=RC.intersectObjects(occ,false).find(h=>!own.some(P=>isIn(h.object,P)));if(h){const w=h.point;bad.push(h.object.geometry.type.replace('Geometry','')+'@'+[w.x,w.y,w.z].map(v=>v.toFixed(1)).join(','))}}
  window.OCCLOG.push({d:+d.toFixed(1),pos:pos.toArray().map(x=>+x.toFixed(1)),bad})}
 return pos}
