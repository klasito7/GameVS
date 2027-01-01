// Soldado: malla con esqueleto, pasos grabados para las piernas y cinemática inversa para brazos, agacharse y apuntar.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import malla from './soldado-malla.js';
import {modelo} from './armas.js';

let base,clips,color,relieve,geoBrazos;
const V=()=>new T.Vector3(),q1=new T.Quaternion(),q2=new T.Quaternion(),m1=new T.Matrix4();
const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0);
export async function cargar(archivo){
  const s=atob(malla),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);
  const g=await new GLTFLoader().parseAsync(b.buffer,'');base=g.scene;clips={};for(const a of g.animations){a.tracks=a.tracks.filter(t=>!/Shoulder|Arm|Hand/.test(t.name));clips[a.name]=a}
  const L=new T.TextureLoader();[color,relieve]=await Promise.all([L.loadAsync(archivo('soldado-color.jpg')),L.loadAsync(archivo('soldado-relieve.jpg'))]);
  color.colorSpace=T.SRGBColorSpace;color.flipY=relieve.flipY=false;color.anisotropy=4;
  base.traverse(o=>{if(o.isSkinnedMesh&&/Mesh/.test(o.name))geoBrazos=soloBrazos(o)});
}
function soloBrazos(o){ // triángulos movidos por brazo y mano
  const ok=o.skeleton.bones.map(b=>/(Arm|Hand)/.test(b.name)),g=o.geometry,I=g.index,si=g.attributes.skinIndex,sw=g.attributes.skinWeight,r=[];
  const v=i=>{let w=0;for(let k=0;k<4;k++)if(ok[si.getComponent(i,k)])w+=sw.getComponent(i,k);return w>.6};
  for(let i=0;i<I.count;i+=3){const a=I.getX(i),b=I.getX(i+1),c=I.getX(i+2);if(v(a)&&v(b)&&v(c))r.push(a,b,c)}
  const n=g.clone();n.setIndex(r);return n;
}
const mats={};
function material(tinte){return mats[tinte]||(mats[tinte]=new T.MeshStandardMaterial({map:color,normalMap:relieve,color:tinte,roughness:.78,metalness:.05}))}

// gira un hueso con una rotación dada en el mundo
function girar(b,q){b.parent.getWorldQuaternion(q1);q2.copy(q1).invert().multiply(q).multiply(q1);b.quaternion.premultiply(q2);b.updateWorldMatrix(false,true)}
const a=V(),b=V(),c=V(),d=V(),e=V(),f=V(),n=V(),q3=new T.Quaternion();
function apuntar(h,hijo,meta){h.getWorldPosition(a);hijo.getWorldPosition(b);b.sub(a).normalize();c.copy(meta).sub(a).normalize();girar(h,q3.setFromUnitVectors(b,c))}
const codo=V();
function ik(h1,h2,h3,meta,polo,L1,L2){ // dos huesos
  h1.getWorldPosition(d);e.copy(meta).sub(d);let l=e.length();const mx=(L1+L2)*.995;if(l>mx){e.multiplyScalar(mx/l);l=mx}e.normalize();
  const x=(L1*L1-L2*L2+l*l)/(2*l),h=Math.sqrt(Math.max(0,L1*L1-x*x));f.copy(polo).addScaledVector(e,-polo.dot(e)).normalize();
  codo.copy(d).addScaledVector(e,x).addScaledVector(f,h);n.copy(d).addScaledVector(e,l);const fin=n.clone();
  apuntar(h1,h2,codo);apuntar(h2,h3,fin);
}
function orientar(h,q){h.parent.getWorldQuaternion(q1);h.quaternion.copy(q1.invert().multiply(q));h.updateWorldMatrix(false,true)}
const baseQ=(x,y,z)=>new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x.normalize(),y.normalize(),z.normalize()));
const fm=(y,x)=>{y.normalize();const z=new T.Vector3().crossVectors(x,y).normalize();x.crossVectors(y,z);return baseQ(x,y,z)};
// palma = -X del hueso, dedos = +Y
const MD=fm(new T.Vector3(-.1,-.28,-1),new T.Vector3(1,.1,0)), MI=fm(new T.Vector3(.72,.34,-.62),new T.Vector3(.35,-1,0)), MIp=fm(new T.Vector3(.5,-.15,-.85),new T.Vector3(-1,-.15,-.5));

export class Soldado{
  constructor(tinte,brazos=false){
    this.raiz=new T.Group();const o=this.cuerpo=clone(base);this.raiz.add(o);this.h={};
    o.traverse(k=>{if(k.isBone)this.h[k.name.replace(/^mixamorig:?/,'')]=k;if(k.isSkinnedMesh){k.material=material(tinte);k.frustumCulled=false;k.castShadow=!brazos;k.receiveShadow=true;if(brazos){if(/Mesh/.test(k.name))k.geometry=geoBrazos;else k.visible=false}}});
    this.mix=new T.AnimationMixer(o);this.ac={};for(const k in clips){const a=this.ac[k]=this.mix.clipAction(clips[k]);a.play();a.weight=k==='Idle'?1:0}
    this.arma=new T.Group();this.raiz.add(this.arma);this.ia=-1;this.rumbo=0;this.ag=0;this.salto=0;this.w=0;this.brazos=brazos;this.muerte=0;this.rt=0;
    for(const[l,s]of[['Left',1],['Right',1]])for(const k of['Index','Middle','Ring','Pinky'])for(let i=1;i<4;i++){const h=this.h[`${l}Hand${k}${i}`];if(h)h.quaternion.setFromAxisAngle(new T.Vector3(0,0,1),s*(l==='Right'&&k==='Index'?.35:(i===1?.95:1.05)))}
    for(const l of['Left','Right'])for(let i=1;i<4;i++){const h=this.h[`${l}HandThumb${i}`];if(h)this['t'+l+i]=h}
    this.dist={};
  }
  tinte(t){this.cuerpo.traverse(k=>{if(k.isSkinnedMesh)k.material=material(t)})}
  ponArma(i){if(this.ia===i)return;this.ia=i;this.arma.clear();this.m=modelo(i);this.arma.add(this.m);this.dat=this.m.userData}
  // s:{x,y,z,yaw,pitch,vx,vz,ag,piso,ads,rec(0..1),arma,muerto}
  poner(s,dt){
    const R=this.raiz,h=this.h;this.ponArma(s.arma);
    R.position.set(s.x,s.y,s.z);
    const vel=Math.hypot(s.vx,s.vz);this.ag+=((s.ag?1:0)-this.ag)*Math.min(1,dt*12);this.salto+=((s.piso?0:1)-this.salto)*Math.min(1,dt*10);
    // las piernas miran hacia donde camina; el torso, hacia donde apunta
    let ry=0,sig=1;if(vel>.4&&!s.muerto){ry=Math.atan2(-s.vx,-s.vz)-s.yaw;ry=Math.atan2(Math.sin(ry),Math.cos(ry));if(Math.abs(ry)>1.75){ry-=Math.sign(ry)*Math.PI;sig=-1}}
    this.rumbo+=(ry-this.rumbo)*Math.min(1,dt*11);
    const wr=T.MathUtils.clamp((vel-2.2)/2,0,1),wm=T.MathUtils.clamp(vel/1.2,0,1),k=Math.min(1,dt*10);
    this.ac.Run.weight+=(wr*wm-this.ac.Run.weight)*k;this.ac.Walk.weight+=((1-wr)*wm-this.ac.Walk.weight)*k;this.ac.Idle.weight=Math.max(0,1-this.ac.Run.weight-this.ac.Walk.weight);
    this.ac.Run.timeScale=sig*Math.max(.5,vel/4.6);this.ac.Walk.timeScale=sig*Math.max(.6,vel/1.7);
    this.mix.update(dt);
    this.muerte+=((s.muerto?1:0)-this.muerte)*(s.muerto?Math.min(1,dt*7):1);
    const mu=this.muerte;R.rotation.set(mu*1.5,s.yaw+this.rumbo*(1-mu),0,'YXZ');if(mu>.01)R.position.y+=mu*.14;
    R.updateMatrixWorld(true);
    // agacharse y salto: baja la cadera y las piernas se acomodan solas
    const pies=['Left','Right'].map(l=>h[l+'Foot'].getWorldPosition(V()));
    const baja=this.ag*.46+this.salto*.06+mu*.1;
    if(baja>.01){const w=h.Hips.getWorldPosition(V());w.y-=baja;h.Hips.parent.worldToLocal(w);h.Hips.position.copy(w);h.Hips.updateWorldMatrix(false,true);
      const ade=V().set(0,0,-1).applyQuaternion(R.quaternion);['Left','Right'].forEach((l,i)=>{const p=pies[i];p.y+=this.salto*(i?.3:.12);p.addScaledVector(ade,this.ag*(i?-.16:.14)-this.salto*(i?.2:0));const qf=h[l+'Foot'].getWorldQuaternion(new T.Quaternion());ik(h[l+'UpLeg'],h[l+'Leg'],h[l+'Foot'],p,ade.clone().setY(.15),.4336,.445);orientar(h[l+'Foot'],qf)})}
    if(mu>.3){this.brazoMuerto();return}
    // torso: deshace el rumbo y suma la mirada
    const giro=-this.rumbo-.32,der=V().set(Math.cos(s.yaw),0,-Math.sin(s.yaw));
    for(const b of['Spine','Spine1','Spine2']){girar(h[b],q3.setFromAxisAngle(Y,giro/3).clone());girar(h[b],new T.Quaternion().setFromAxisAngle(der,(s.pitch*.55-.1-this.ag*.14)/3))}
    girar(h.Neck,new T.Quaternion().setFromAxisAngle(Y,.26));girar(h.Head,new T.Quaternion().setFromAxisAngle(der,s.pitch*.35+.06));
    // arma al hombro
    const qa=new T.Quaternion().setFromEuler(new T.Euler(s.pitch,s.yaw,0,'YXZ')),cab=h.Head.getWorldPosition(V());
    const corta=this.dat.corta,r=s.rec||0,off=corta?V().set(.07,-.12-.05*r,-.44+.08*r):V().set(.12,-this.dat.mira+.055-.06*r,-.3+Math.max(0,.3-this.dat.cul)*.4+(s.atras||0)*.03);
    off.applyQuaternion(qa).add(cab);if(r)qa.multiply(new T.Quaternion().setFromEuler(new T.Euler(.45*r,.25*r,-.5*r)));
    this.brazosA(off,qa,der,r);
  }
  brazosA(pos,qa,der,r){
    const h=this.h,ar=this.arma;this.raiz.updateWorldMatrix(true,false);
    ar.position.copy(this.raiz.worldToLocal(V().copy(pos)));ar.quaternion.copy(this.raiz.getWorldQuaternion(q1).invert().multiply(qa));
    const dr=this.dat.izq,rel=(r||0),pd=V().set(.026,-.045,.09).applyQuaternion(qa).add(pos);
    const li=V().set(...dr);if(this.dat.corta)li.add(V().set(-.045,-.01,.075));else li.add(V().set(-.07,-.035,.052));
    if(rel)li.lerp(V().set(-.05,-.17,-.06),Math.min(1,rel*1.4));
    const pi=li.applyQuaternion(qa).add(pos);
    ik(h.RightArm,h.RightForeArm,h.RightHand,pd,V().copy(der).multiplyScalar(.75).add(V().set(0,-1,0)),.2316,.2407);orientar(h.RightHand,q2.copy(qa).multiply(MD).clone());
    ik(h.LeftArm,h.LeftForeArm,h.LeftHand,pi,V().copy(der).multiplyScalar(-.55).add(V().set(0,-1,0)),.2316,.2407);orientar(h.LeftHand,q2.copy(qa).multiply(this.dat.corta?MIp:MI).clone());
  }
  brazoMuerto(){const h=this.h,R=this.raiz;for(const[l,s]of[['Left',1],['Right',-1]]){const p=h[l+'Arm'].getWorldPosition(V()),t=V().set(-s*.42,.1,.1).applyQuaternion(R.quaternion).add(p);t.y=R.position.y+.02;ik(h[l+'Arm'],h[l+'ForeArm'],h[l+'Hand'],t,V().set(0,1,0),.2316,.2407)}
    this.arma.position.set(.55,.5,.12);this.arma.rotation.set(0,1,1.5)}
  // vista en primera persona: la raíz se pone para que los hombros queden debajo de la cámara
  primera(pos,qa,arma,r,dt){this.ponArma(arma);this.mix.update(0);this.raiz.position.set(0,-1.6,-.13);this.raiz.updateMatrixWorld(true);this.brazosA(pos,qa,X,r)}
  boca(out){return out.set(...this.dat.boca).applyMatrix4(this.arma.matrixWorld)}
}
