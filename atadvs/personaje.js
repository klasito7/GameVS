// Soldado sin arma: corre, salta, hace fuerza, cuelga de la cadena.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import malla from './soldado-malla.js';
let base,clips={},color,relieve;const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),q1=new T.Quaternion(),q2=new T.Quaternion(),q3=new T.Quaternion();
export async function cargar(archivo){const s=atob(malla),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);const g=await new GLTFLoader().parseAsync(b.buffer,'');base=g.scene;for(const a of g.animations)clips[a.name]=a;
  const L=new T.TextureLoader();[color,relieve]=await Promise.all([L.loadAsync(archivo('soldado-color.jpg')),L.loadAsync(archivo('soldado-relieve.jpg'))]);color.colorSpace=T.SRGBColorSpace;color.flipY=relieve.flipY=false}
function girar(b,q){b.parent.getWorldQuaternion(q1);q2.copy(q1).invert().multiply(q).multiply(q1);b.quaternion.premultiply(q2);b.updateWorldMatrix(false,true)}
const a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),n=V();
function apuntar(h,k,m){h.getWorldPosition(a);k.getWorldPosition(b);b.sub(a).normalize();c.copy(m).sub(a).normalize();girar(h,q3.setFromUnitVectors(b,c))}
function ik(h1,h2,h3,meta,polo,L1,L2){h1.getWorldPosition(d);e.copy(meta).sub(d);let l=e.length();const mx=(L1+L2)*.995;if(l>mx)l=mx;e.normalize();const x=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(0,L1*L1-x*x));f.copy(polo).addScaledVector(e,-polo.dot(e)).normalize();const co=d.clone().addScaledVector(e,x).addScaledVector(f,h),fi=d.clone().addScaledVector(e,l);apuntar(h1,h2,co);apuntar(h2,h3,fi)}
export class Persona{
  constructor(tinte){this.raiz=new T.Group();const o=clone(base);this.raiz.add(o);this.h={};const m=new T.MeshStandardMaterial({map:color,normalMap:relieve,color:tinte,roughness:.78});o.traverse(k=>{if(k.isBone)this.h[k.name.replace(/^mixamorig:?/,'')]=k;if(k.isSkinnedMesh){k.material=m;k.frustumCulled=false;k.castShadow=k.receiveShadow=true}});
    this.mix=new T.AnimationMixer(o);this.ac={};for(const k in clips){const x=this.ac[k]=this.mix.clipAction(clips[k]);x.play();x.weight=k==='Idle'?1:0}this.ag=this.ai=this.cu=0;this.yaw=0;this.q=new T.Quaternion()}
  // s:{x,y,z,yaw,vx,vy,vz,piso,fuerza,cuelga,trepa} bola: punto de la cadena al que se agarra
  poner(s,bola,dt){const h=this.h,R=this.raiz,k=Math.min(1,dt*10);const vel=s.piso?Math.hypot(s.vx,s.vz):0;
    this.ag+=((s.fuerza&&s.piso?1:0)-this.ag)*k;this.ai+=((!s.piso&&!s.cuelga?1:0)-this.ai)*k;this.cu+=((s.cuelga?1:0)-this.cu)*k;this.yaw+=Math.atan2(Math.sin(s.yaw-this.yaw),Math.cos(s.yaw-this.yaw))*Math.min(1,dt*13);
    const wr=T.MathUtils.clamp((vel-2)/2,0,1),wm=T.MathUtils.clamp(vel/1,0,1);this.ac.Run.weight+=(wr*wm-this.ac.Run.weight)*k;this.ac.Walk.weight+=((1-wr)*wm-this.ac.Walk.weight)*k;this.ac.Idle.weight=Math.max(0,1-this.ac.Run.weight-this.ac.Walk.weight);this.ac.Run.timeScale=Math.max(.5,vel/4.6);this.ac.Walk.timeScale=Math.max(.6,vel/1.7);this.mix.update(dt);
    R.position.set(s.x,s.y,s.z);const qy=q1.setFromAxisAngle(V(0,1,0),this.yaw).clone();
    if(this.cu>.02&&bola){const w=V(bola.x-s.x,bola.y-s.y-1,bola.z-s.z).normalize(),t=new T.Quaternion().setFromUnitVectors(V(0,1,0),w.y>-.2?w:V(0,1,0));qy.premultiply(new T.Quaternion().slerp(t,this.cu*.85));R.position.add(V(0,1,0).sub(V(0,1,0).applyQuaternion(qy)))}
    R.quaternion.copy(qy);R.updateMatrixWorld(true);const ade=V(0,0,-1).applyQuaternion(R.quaternion),der=V(1,0,0).applyQuaternion(R.quaternion);
    // piernas: agachado para hacer fuerza, recogidas en el aire
    const baja=this.ag*.42+this.ai*.05,pies=['Left','Right'].map(l=>h[l+'Foot'].getWorldPosition(V()));
    if(baja+this.cu>.02){const w=h.Hips.getWorldPosition(V());w.y-=baja;w.addScaledVector(ade,-this.ag*.2);h.Hips.parent.worldToLocal(w);h.Hips.position.copy(w);h.Hips.updateWorldMatrix(false,true);const t=performance.now()/260;['Left','Right'].forEach((l,i)=>{const p=pies[i],sg=i?1:-1;p.y+=this.ai*(i?.42:.16)+this.cu*(.16+.1*Math.sin(t+i*3));p.addScaledVector(ade,this.ag*(i?.34:.12)+this.ai*(i?.26:-.24)+this.cu*(-.12+.16*Math.sin(t+i*3.1)));ik(h[l+'UpLeg'],h[l+'Leg'],h[l+'Foot'],p,ade.clone().setY(.2),.4336,.445)})}
    if(this.ag>.05){girar(h.Spine,new T.Quaternion().setFromAxisAngle(der,this.ag*.38))}
    // manos a la cadena
    const ma=Math.max(this.ag,this.cu);if(ma>.05&&bola){const pe=h.Spine2.getWorldPosition(V()),dir=V(bola.x,bola.y,bola.z).sub(pe).normalize();const tr=s.trepa?Math.sin(performance.now()/130)*.1:0;[['Left',-1],['Right',1]].forEach(([l,sg])=>{const ac=h[l+'Hand'].getWorldPosition(V()),m=pe.clone().addScaledVector(dir,(this.cu>.5?.48:.4)+sg*(.07+tr)).addScaledVector(der,sg*.035);if(this.cu<=.5)m.y-=.12;ik(h[l+'Arm'],h[l+'ForeArm'],h[l+'Hand'],ac.lerp(m,ma),der.clone().multiplyScalar(sg).add(V(0,-.9,0)),.2316,.2407)})}
    else if(this.ai>.05)[['Left',-1],['Right',1]].forEach(([l,sg])=>{const w=h[l+'Hand'].getWorldPosition(V()),p=h[l+'Arm'].getWorldPosition(V()),m=p.clone().addScaledVector(der,sg*.36).addScaledVector(ade,.14);m.y+=s.vy<-7?.3+.1*Math.sin(performance.now()/70+sg):.08;ik(h[l+'Arm'],h[l+'ForeArm'],h[l+'Hand'],w.lerp(m,this.ai),V(0,-1,0).addScaledVector(ade,-.5),.2316,.2407)})
  }}
