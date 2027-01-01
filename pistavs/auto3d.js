// El auto en 3D: carrocería, vidrios, luces y ruedas que giran, doblan y suben con la suspensión.
import * as T from 'three';
import M from './auto-malla.js';
import {ESC} from './fisica.js';
const dec=(s,C)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new C(u.buffer)};
const geos={};for(const k in M.partes){const q=M.partes[k],p=dec(q.p,Int16Array),n=dec(q.n,Int8Array),g=new T.BufferGeometry(),f=new Float32Array(p.length),h=new Float32Array(n.length);for(let i=0;i<p.length;i++){f[i]=p[i]/8000;h[i]=n[i]/127}g.setAttribute('position',new T.BufferAttribute(f,3));g.setAttribute('normal',new T.BufferAttribute(h,3));g.setIndex(new T.BufferAttribute(dec(q.i,q.g?Uint32Array:Uint16Array),1));geos[k]=g}
const m=o=>new T.MeshStandardMaterial(o),C={vidrio:m({color:0x0c1012,transparent:true,opacity:.62,roughness:.05,metalness:.3,envMapIntensity:1.6}),negro:m({color:0x16171a,roughness:.6}),tapizado:m({color:0x6d1a1a,roughness:.8}),giro:m({color:0xc4530f,roughness:.3}),faro:m({color:0xffffff,emissive:0xfff1d6,emissiveIntensity:1.6,roughness:.2}),cromo:m({color:0xc8cbd0,metalness:1,roughness:.2}),llanta:m({color:0x9aa0a6,metalness:.95,roughness:.28}),goma:m({color:0x17171a,roughness:.88})};
export class Auto3D{
  constructor(d){this.g=new T.Group();this.g.scale.setScalar(1/ESC);this.c=new T.Group();this.c.position.y=-.322;this.c.rotation.y=Math.PI;this.g.add(this.c);this.p1=m({metalness:.55,roughness:.26,envMapIntensity:1.25});this.p2=m({metalness:.4,roughness:.34});this.fr=m({color:0x5a0709,emissive:0xff1a10,emissiveIntensity:.15,roughness:.3});
    for(const k in geos){if(k.startsWith('R_'))continue;const o=new T.Mesh(geos[k],k==='pintura'?this.p1:k==='pintura2'?this.p2:k==='freno'?this.fr:C[k]);o.castShadow=k!=='vidrio';o.receiveShadow=k.startsWith('pintura');if(k==='vidrio')o.renderOrder=3;this.c.add(o)}
    this.r=[['WheelFrontR',1],['WheelFrontL',0],['WheelRearR',1],['WheelRearL',0]].map(([n,inv])=>{const P=new T.Group(),q=M.ruedas[n],s=new T.Group();P.position.set(...q);this.c.add(P);P.add(s);if(inv)s.scale.x=-1;const e=new T.Group();s.add(e);for(const k in geos)if(k.startsWith('R_')){const o=new T.Mesh(geos[k],inv?doble(C[k.slice(2)]):C[k.slice(2)]);o.castShadow=k==='R_goma';e.add(o)}return{P,e,y:q[1]}});this.pintar(d)}
  pintar(d){this.p1.color.set(d.col);this.p2.color.set(d.col2)}
  poner(a){this.g.position.set(a.p.x/ESC,a.p.y/ESC,a.p.z/ESC);this.g.quaternion.set(a.q.x,a.q.y,a.q.z,a.q.w);for(let i=0;i<4;i++){const r=this.r[i],w=a.r[i];r.P.position.y=.322+Math.min(.16,w.toca?w.c:0);r.P.rotation.y=i<2?a.dirR||0:0;r.e.rotation.x=w.giro%6.28318}this.fr.emissiveIntensity=a.freno>.1?3.2:.15}
}
const dm=new Map();function doble(x){if(!dm.has(x)){const k=x.clone();k.side=T.DoubleSide;dm.set(x,k)}return dm.get(x)}
