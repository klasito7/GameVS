// El recorrido: de la mesa a la lámpara. Cada plataforma: lo que se ve + lo que se pisa.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {caja,cil,formas} from './fisica.js';
import {lienzo} from './mundo.js';
export const banderas=[],META={x:2.2,y:45.2,z:1.4};
export const ruta=[]; // formas en orden, para probar que todo se alcanza

export function torre({bloque}){ // bloques salidos de la torre, en espiral
  const TX=.5,TZ=-9,o=3.95,a=1.84,S=[[a,o],[-a,o],[-o,a],[-o,-a],[-a,-o],[a,-o],[o,-a],[o,a]],sin=new Set();
  let k=0;for(let c=0;c<17;c++){if(sin.has(c)){k++;continue}const[x,z]=S[k++%8],lat=Math.abs(x)>Math.abs(z);bloque(TX+x*(lat?.72:1),c*1.1,TZ+z*(lat?1:.72),lat?0:Math.PI/2);ruta.push(caja(TX+x,TZ+z,lat?2.35:1.85,lat?1.85:2.35,c*1.1,(c+1)*1.1))}
}
export function colgados(E){
  const mt=(o)=>new T.MeshStandardMaterial(o),hilo=new T.MeshBasicMaterial({color:0xe9dfcc,transparent:true,opacity:.55});
  const pino=lienzo(256,128,(g,w,h)=>{g.fillStyle='#e0bf88';g.fillRect(0,0,w,h);for(let i=0;i<34;i++){g.strokeStyle=`rgba(140,90,40,${.1+Math.random()*.25})`;g.lineWidth=1+Math.random()*4;g.beginPath();const y=Math.random()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y+6,w*.6,y-6,w,y+3);g.stroke()}});
  const M={pino:mt({map:pino,roughness:.7}),lapiz:mt({color:0xb3261e,roughness:.4}),punta:mt({color:0xe2c79a,roughness:.7}),mina:mt({color:0x222222}),acero:mt({color:0xd0d3d6,metalness:1,roughness:.22}),corcho:mt({color:0xb98a5c,roughness:.95}),mate:mt({color:0x5a3320,roughness:.45}),yerba:mt({color:0x6f7a35,roughness:1}),verde:mt({color:0x1f8f43,roughness:.35}),lata:mt({color:0xe7e3da,metalness:.4,roughness:.3}),rojo:mt({color:0xb5121b,roughness:.35}),regla:mt({color:0xd9cdb0,roughness:.5,map:lienzo(1024,128,(g,w,h)=>{g.fillStyle='#d8c398';g.fillRect(0,0,w,h);g.fillStyle='#33231a';g.font='700 34px Arial';for(let i=0;i<=60;i++){g.fillRect(12+i*16.6,0,2,i%5?22:44);if(i%5===0)g.fillText(i/5,18+i*16.6,80)}})})};
  const pl=(x,y,z,giro,ver,forma,mov,hilos)=>{const G=new T.Group();E.add(G);ver(G);G.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}});
    for(const[a,b]of hilos){const h=new T.Mesh(new T.CylinderGeometry(.025,.025,150-y,4),hilo);h.position.set(a,(150-y)/2,b);G.add(h)}
    const f=forma();f.ver=q=>{G.position.set(q.x,q.y1,q.z);G.rotation.y=q.giro};f.ver(f);if(mov)f.mov=t=>mov(t);ruta.push(f);return f};
  const me=(G,g,m,x=0,y=0,z=0,rx=0,rz=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);G.add(o);return o};
  const bloque=(x,y,z,g,mov,l=5.5)=>pl(x,y,z,g,G=>me(G,new RoundedBoxGeometry(l,1.1,1.85,1,.05),M.pino,0,-.55),()=>caja(x,z,l,1.85,y-1.1,y,g),mov,[[-l/2+.3,0],[l/2-.3,0]]);
  const disco=(x,y,z,r,h,ver,mov)=>pl(x,y,z,0,ver,()=>cil(x,z,r,y-h,y),mov,[[r*.9,0],[-r*.45,r*.78],[-r*.45,-r*.78]]);
  const lapiz=(x,y,z,g,l)=>pl(x,y,z,g,G=>{const c=me(G,new T.CylinderGeometry(.36,.36,l-1.4,6),M.lapiz,-.7,-.33,0,0,Math.PI/2);c.rotation.x=Math.PI/6;me(G,new T.ConeGeometry(.36,1.2,6),M.punta,l/2-.8,-.33,0,0,-Math.PI/2);me(G,new T.ConeGeometry(.11,.36,6),M.mina,l/2-.36,-.33,0,0,-Math.PI/2)},()=>caja(x,z,l,.66,y-.66,y,g),null,[[-l/2+.5,0],[l/2-1.6,0]]);
  const cuchara=(x,y,z,g,mov)=>pl(x,y,z,g,G=>{me(G,new RoundedBoxGeometry(5.4,.16,.72,2,.07),M.acero,-1.2,-.09);const s=new T.SphereGeometry(1.5,24,12,0,6.3,Math.PI/2,Math.PI/2);s.scale(1.15,.35,.85);me(G,s,M.acero,2.5,-.02);const d=new T.CircleGeometry(1.5,24);d.scale(1.15,.85,1);me(G,d,M.acero,2.5,-.03,0,-Math.PI/2)},()=>caja(x,z,7.9,1.25,y-.3,y,g),mov,[[-3.7,0],[2.5,1.1],[2.5,-1.1]]);
  const corcho=(x,y,z,mov)=>disco(x,y,z,1.05,1.9,G=>me(G,new T.CylinderGeometry(1.05,.98,1.9,24),M.corcho,0,-.95),mov);
  const tapa=(x,y,z,r,mov)=>disco(x,y,z,r,.6,G=>{me(G,new T.CylinderGeometry(r,r,.6,36),M.verde,0,-.3);me(G,new T.TorusGeometry(r-.1,.06,6,36),M.lata,0,0,0,Math.PI/2)},mov);
  const lata=(x,y,z)=>disco(x,y,z,2.4,5,G=>{me(G,new T.CylinderGeometry(2.4,2.4,4.2,36),M.lata,0,-2.6);me(G,new T.CylinderGeometry(2.43,2.43,1.5,36,1,true),M.rojo,0,-2.6);me(G,new T.CylinderGeometry(2.15,2.4,.5,36),M.acero,0,-.25);me(G,new T.CylinderGeometry(2.4,2,.4,36),M.acero,0,-4.8)});
  const bandera=(x,y,z,n)=>{const G=new T.Group(),p=me(G,new T.CylinderGeometry(.05,.05,2.6,8),M.acero,0,1.3),t=me(G,new T.PlaneGeometry(1.15,.7),new T.MeshStandardMaterial({color:0x8f8a80,side:2,roughness:.8}),.6,2.2);G.position.set(x,y,z);G.traverse(o=>o.castShadow=true);E.add(G);banderas.push({x,y,z,n,tela:t,p})};
  const sen=(t,T_,f=0)=>Math.sin(t/T_*6.28318+f);
  bandera(6.4,0,-3.4,'Mesa');
  // de la torre al termo
  bandera(-1.4,19.8,-10.8,'Torre');
  bloque(2.6,20.3,-3.4,.25);lapiz(5.5,20.9,.4,-1.107,6.4);
  bandera(10.8,20.8,9,'Termo');ruta.push(formas.find(f=>f.t==='c'&&f.y1===20.8));
  tapa(5.6,21.5,11.9,1.7,t=>({x:5.6+sen(t,6)*1.1,y:21.5,z:11.9-sen(t,6)*1.1}));cuchara(1.6,22,14.7,.35);
  ruta.push(formas.find(f=>f.t==='c'&&f.y1===20.6));
  // subida por la izquierda
  bloque(-4.1,22.4,16.9,.2);lata(-9.4,23.5,14.9);
  tapa(-13.2,25.5,11.2,1.9,t=>({x:-13.2,y:26.2+sen(t,9)*2.4,z:11.2}));
  disco(-13.4,29,6.1,2.5,4.4,G=>{const s=new T.SphereGeometry(2.7,32,20,0,6.3,.55,2.1);s.scale(1,.95,1);me(G,s,M.mate,0,-2.35);me(G,new T.CylinderGeometry(2.5,2.5,.25,32),M.yerba,0,-.14);me(G,new T.TorusGeometry(2.5,.14,8,36),M.acero,0,-.06,0,Math.PI/2);const b=me(G,new T.CylinderGeometry(.11,.11,4.4,10),M.acero,1.5,1.5,-1.3);b.rotation.set(-.25,0,-.3)});bandera(-15,29,6.9,'Mate');
  // regla que gira
  pl(-13,29.9,-1.2,0,G=>{me(G,new T.BoxGeometry(10.5,.22,1.5),M.regla,0,-.11);me(G,new T.CylinderGeometry(.3,.3,.5,16),M.acero,0,-.05)},()=>caja(-13,-1.2,10.5,1.5,29.6,29.9,1.57),t=>({x:-13,y:29.9,z:-1.2,g:1.57+t*.42}),[[0,0]]);
  bloque(-12.4,30.9,-8.9,.15);bloque(-7.2,32,-11.3,-.35);bloque(-2.3,33.1,-10.3,.5,null,3.6);
  cuchara(2.6,34,-8,-.45,t=>({x:2.6,y:34+sen(t,5)*.5,z:-8+sen(t,7)*.9}));
  lata(7.4,35.2,-4.9);bandera(8.9,35.2,-5.8,'Lata');
  // los cruces de arriba
  bloque(10.2,36.2,-.2,.3,t=>({x:10.2+sen(t,5.5)*1.5,y:36.2,z:-.2}),3.6);bloque(10.4,37.3,4.3,-.2,t=>({x:10.4-sen(t,5.5)*1.5,y:37.3,z:4.3}),3.6);
  tapa(7.3,38.3,8.1,1.8);lapiz(2.6,39,10.3,.45,7);corcho(-1.9,40,9.3);corcho(-4.9,41.2,6.5,t=>({x:-4.9,y:41.2+sen(t,4)*.45,z:6.5}));corcho(-5.9,42.5,2.5);corcho(-3.6,43.7,-.4,t=>({x:-3.6+sen(t,4.6)*.8,y:43.7,z:-.4}));
  // la lámpara
  disco(META.x,META.y,META.z,3.9,1.2,G=>{const p=new T.LatheGeometry([[.1,0],[3.9,0],[3.95,-.25],[3.6,-.5],[6.4,-4.6],[6.25,-4.6],[3.3,-.55],[0,-.5]].map(a=>new T.Vector2(...a)),48);me(G,p,mt({color:0x7d1216,roughness:.45,metalness:.3,side:2}));const f=me(G,new T.SphereGeometry(1.7,24,16),new T.MeshBasicMaterial({color:0xffe7b8}),0,-3);f.castShadow=false;
    const c=new T.LatheGeometry([[0,0],[.9,0],[.9,.15],[.25,.35],[.2,1.1],[.75,1.5],[1,2.5],[.92,2.5],[.66,1.6],[0,1.3]].map(a=>new T.Vector2(...a)),28);me(G,c,mt({color:0xd8a640,metalness:1,roughness:.25}),0,.0)});
}
