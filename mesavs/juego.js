// Mesavs: bucle principal, controles, disparos, bots, partida online e interfaz.
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {armarMundo,lienzo} from './mundo.js';
import {mover,rayo,rayoCapsula,seVen,piso,camino,puntoLibre,cercano,formas,LIM} from './fisica.js';
import {cargar,Soldado} from './soldado.js';
import {ARMAS,PRINCIPALES,granada3D} from './armas.js';
import * as red from './red.js';
import * as son from './sonido.js';

const $=s=>document.querySelector(s),archivo=n=>new URL(n,import.meta.url).href;
const lim=T.MathUtils.clamp,azar=(a=1)=>(Math.random()-.5)*2*a,ahora=()=>performance.now()/1000;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const avance=(p,t)=>{$('#cargaB').style.width=p+'%';if(t)$('#cargaT').textContent=t;return new Promise(r=>setTimeout(r,20))};

// ---------- ajustes guardados en este teléfono
const AJ={nombre:'',arma:0,sens:1,vol:.8,cal:1,ayuda:1,bots:3,dif:1,meta:15,modo:0,tercera:0,zurdo:0};
try{Object.assign(AJ,JSON.parse(localStorage.getItem('mesavs')||'{}'))}catch{}
const guardar=()=>{try{localStorage.setItem('mesavs',JSON.stringify(AJ))}catch{}};
son.vol.v=AJ.vol;

// ---------- render
const R=new T.WebGLRenderer({canvas:$('#vista'),antialias:true,powerPreference:'high-performance'});
R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.autoClear=false;R.shadowMap.autoUpdate=false;
const E=new T.Scene();E.fog=new T.Fog(0x8a6a50,45,330);E.background=new T.Color(0x3a261b);
const cam=new T.PerspectiveCamera(62,2,.05,500);cam.rotation.order='YXZ';
const EV=new T.Scene(),camV=new T.PerspectiveCamera(50,2,.01,6);
const sol=new T.DirectionalLight(0xffdcae,2.5);sol.position.set(-26,62,24);sol.castShadow=true;sol.shadow.normalBias=.035;sol.shadow.bias=-.0004;Object.assign(sol.shadow.camera,{left:-38,right:38,top:34,bottom:-34,near:5,far:120});sol.shadow.camera.updateProjectionMatrix();
E.add(sol,new T.HemisphereLight(0xffe7cc,0x5b3b28,.85));
const solV=new T.DirectionalLight(0xffdcae,2.3);solV.position.set(-1,2,1.4);EV.add(solV,new T.HemisphereLight(0xffe7cc,0x5b3b28,1));
const fogon=new T.PointLight(0xffb35c,0,14,1.6);E.add(fogon);const fogonV=new T.PointLight(0xffb35c,0,3,1.5);EV.add(fogonV);

let aW=800,aH=400,gira=false,pr=1,mundo;
const CAL=[{px:.8,s:1024,n:false},{px:1.25,s:2048,n:true},{px:2,s:4096,n:true}];
function calidad(){const q=CAL[AJ.cal];pr=Math.min(q.px,devicePixelRatio||1);sol.shadow.mapSize.set(q.s,q.s);sol.shadow.map?.dispose();sol.shadow.map=null;if(mundo)mundo.nylon.visible=q.n;medir(1)}
function medir(f){
  const W=innerWidth,H=innerHeight;if(!f&&document.activeElement?.tagName==='INPUT'&&document.activeElement.type==='text')return;
  gira=H>W;aW=gira?H:W;aH=gira?W:H;const s=$('#esc').style;s.width=aW+'px';s.height=aH+'px';s.transform=gira?`translateX(${W}px) rotate(90deg)`:'none';
  R.setPixelRatio(pr);R.setSize(aW,aH,false);cam.aspect=camV.aspect=aW/aH;cam.updateProjectionMatrix();camV.updateProjectionMatrix();ponerBotones();
}
addEventListener('resize',()=>medir());
const punto=e=>gira?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];

// ---------- efectos
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),v1=V(),v2=V(),v3=V();
const humoT=lienzo(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,32);q.addColorStop(0,'rgba(255,255,255,.9)');q.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=q;g.fillRect(0,0,64,64)});
const llamaT=lienzo(128,128,g=>{g.translate(64,64);for(let i=0;i<9;i++){g.rotate(.7+Math.random()*.2);const l=30+Math.random()*32,q=g.createLinearGradient(0,0,l,0);q.addColorStop(0,'rgba(255,246,214,1)');q.addColorStop(.5,'rgba(255,160,50,.8)');q.addColorStop(1,'rgba(255,90,10,0)');g.fillStyle=q;g.beginPath();g.moveTo(0,-8);g.lineTo(l,0);g.lineTo(0,8);g.fill()}const q=g.createRadialGradient(0,0,1,0,0,24);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,200,90,0)');g.fillStyle=q;g.fillRect(-30,-30,60,60)});
const NP=260,pp=new Float32Array(NP*3).fill(-999),pc=new Float32Array(NP*3),pv=Array.from({length:NP},()=>({x:0,y:0,z:0,t:0}));let pi=0;
const pg=new T.BufferGeometry();pg.setAttribute('position',new T.BufferAttribute(pp,3));pg.setAttribute('color',new T.BufferAttribute(pc,3));
const pts=new T.Points(pg,new T.PointsMaterial({size:.055,vertexColors:true}));pts.frustumCulled=false;E.add(pts);
const COL={madera:[.75,.55,.3],tela:[.8,.7,.5],metal:[1,.75,.35],vidrio:[.85,.95,.9],plastico:[.25,.25,.27],ceniza:[.5,.5,.48],carton:[.7,.5,.3],bolsa:[.9,.4,.15],carne:[.45,.02,.03]};
function chispas(p,n,m,k=9,f=2.6){const c=COL[m]||COL.madera;for(let i=0;i<k;i++){const j=pi=(pi+1)%NP,q=pv[j];pp.set([p.x,p.y,p.z],j*3);const b=.6+Math.random()*.6;pc.set([c[0]*b,c[1]*b,c[2]*b],j*3);q.x=n.x*f*Math.random()+azar(1.3);q.y=n.y*f*Math.random()+azar(1)+1;q.z=n.z*f*Math.random()+azar(1.3);q.t=.35+Math.random()*.4}}
const sprites=Array.from({length:42},()=>{const s=new T.Sprite(new T.SpriteMaterial({map:humoT,transparent:true,depthWrite:false}));s.visible=false;s.d={t:0};E.add(s);return s});let si=0;
function bocanada(p,r0,r1,dur,col,op,vy=.5,mapa=humoT,ad=false){const s=sprites[si=(si+1)%sprites.length];s.material.map=mapa;s.material.color.set(col);s.material.blending=ad?T.AdditiveBlending:T.NormalBlending;s.material.rotation=Math.random()*6;s.position.copy(p);s.visible=true;s.d={t:dur,dur,r0,r1,op,vy}}
const trazos=Array.from({length:26},()=>{const m=new T.Mesh(new T.BoxGeometry(.014,.014,1),new T.MeshBasicMaterial({color:0xffd9a0,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));m.visible=false;m.t=0;m.frustumCulled=false;E.add(m);return m});let ti=0;
function trazo(a,b){const m=trazos[ti=(ti+1)%trazos.length],l=a.distanceTo(b);if(l<1)return;m.a=a.clone();m.b=b.clone();m.l=l;m.t=0;m.visible=true;m.lookAt(b)}
const ND=110,hoyos=new T.InstancedMesh(new T.PlaneGeometry(.11,.11),new T.MeshBasicMaterial({map:lienzo(64,64,g=>{const q=g.createRadialGradient(32,32,2,32,32,30);q.addColorStop(0,'rgba(8,5,3,1)');q.addColorStop(.35,'rgba(20,12,8,.95)');q.addColorStop(.5,'rgba(60,40,25,.5)');q.addColorStop(1,'rgba(60,40,25,0)');g.fillStyle=q;g.fillRect(0,0,64,64)}),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4}),ND);hoyos.frustumCulled=false;hoyos.count=0;E.add(hoyos);let hi=0;
const m4=new T.Matrix4(),qz=new T.Quaternion(),ZZ=V(0,0,1);
function hoyo(p,n,s=1){qz.setFromUnitVectors(ZZ,n);m4.compose(v3.copy(p).addScaledVector(n,.008),qz,v2.set(s,s,s));hoyos.setMatrixAt(hi,m4);hi=(hi+1)%ND;hoyos.count=Math.max(hoyos.count,hi||ND);hoyos.instanceMatrix.needsUpdate=true}
let temblor=0;
function efectos(dt){
  for(let i=0;i<NP;i++){const q=pv[i];if(q.t<=0)continue;q.t-=dt;if(q.t<=0){pp[i*3+1]=-999;continue}q.y-=9*dt;pp[i*3]+=q.x*dt;pp[i*3+1]=Math.max(.05,pp[i*3+1]+q.y*dt);pp[i*3+2]+=q.z*dt}pg.attributes.position.needsUpdate=pg.attributes.color.needsUpdate=true;
  for(const s of sprites)if(s.visible){const d=s.d;d.t-=dt;if(d.t<=0){s.visible=false;continue}const k=1-d.t/d.dur;s.scale.setScalar(d.r0+(d.r1-d.r0)*Math.sqrt(k));s.material.opacity=d.op*(1-k);s.position.y+=d.vy*dt}
  for(const m of trazos)if(m.visible){m.t+=dt*150;const c=Math.min(m.t,m.l),l=Math.min(3.5,c);if(m.t>m.l+2){m.visible=false;continue}m.scale.z=l;m.position.copy(m.a).lerp(m.b,(c-l/2)/m.l)}
  fogon.intensity*=Math.exp(-dt*26);fogonV.intensity*=Math.exp(-dt*26);temblor*=Math.exp(-dt*5);
}

// ---------- soldados en juego
const actores=new Map();let yo,conex=null,anfi=true,partida=null,jugando=false,pausa=false;
const TINTES=[0xffffff,0xc06a4c,0x9a9ea6,0xd0a878,0x8c5f72],NOM=['Corcho','Miga','Tuerca','Fósforo','Ceniza','Yerba'];
const hash=s=>{let h=0;for(const c of s)h=h*31+c.charCodeAt(0)|0;return Math.abs(h)};
function crear(id,n,o={}){const a={id,n,bot:false,eq:0,mio:false,x:0,y:0,z:0,v:{x:0,y:0,z:0},yaw:0,pitch:0,ag:0,piso:1,ads:0,arma:0,hp:100,muerto:false,tm:0,rec:0,sc:0,kb:{},d:0,buf:[],prot:0,pasos:0,visto:0,...o};
  a.s=new Soldado(tinteDe(a));E.add(a.s.raiz);actores.set(id,a);return a}
const tinteDe=a=>a===yo||a.id===miId?0xa4b383:partida?.md===1?(a.bot?0xc06a4c:0xa4b383):TINTES[hash(a.id)%TINTES.length];
function quitar(id){const a=actores.get(id);if(!a)return;E.remove(a.s.raiz);a.s.mix.stopAllAction();actores.delete(id)}
const miId=Math.random().toString(36).slice(2,7).padEnd(5,'x');
const rival=(a,b)=>a!==b&&(partida?.md!==1||a.bot!==b.bot);
const bajas=a=>{let n=0;for(const q of actores.values())n+=q.kb[a.id]|0;return n};
const ojo=(a,o=V())=>o.set(a.x,a.y+(a.ag?1.14:1.6),a.z);
const dirDe=(yaw,pitch,o=V())=>o.set(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));

function aparecer(a){
  let m,mp=-1e9;for(let i=0;i<16;i++){const p=puntoLibre();let s=Math.random()*6;for(const q of actores.values())if(q!==a&&!q.muerto&&rival(a,q)){const d=Math.hypot(q.x-p.x,q.z-p.z);s+=Math.min(d,26)/2-(d<10?30:0);if(seVen({x:p.x,y:1.5,z:p.z},ojo(q,v1)))s-=14}if(s>mp){mp=s;m=p}}
  Object.assign(a,{x:m.x,z:m.z,y:piso(m.x,m.z,1),hp:100,muerto:false,ag:0,ads:0,rec:0,prot:ahora()+1.6,tCura:0,v:{x:0,y:0,z:0},yaw:Math.atan2(m.x-0,m.z-1),pitch:0,buf:[]});
  a.inv={};for(let i=0;i<ARMAS.length;i++)a.inv[i]={c:ARMAS[i].car,r:ARMAS[i].res};a.gr=2;a.prox=ahora()+.35;a.recHasta=0;
  if(a===yo){a.pri=AJ.arma;a.arma=a.pri;mira.yaw=a.yaw;mira.pitch=0;mira.rx=mira.ry=0;ent.ads=ent.ag=false;ultArma=-1}else if(a.bot){a.pri=a.arma=PRINCIPALES[Math.random()*4|0];a.ia={t:0,cam:[],ve:null,tv:0}}
}
// daño a alguien que controla este teléfono
function herir(a,q,dmg,cab,arma,dx,dz){
  if(a.muerto||ahora()<a.prot||partida.st!=='j')return;a.hp-=dmg;a.tCura=ahora()+5;
  if(a===yo){son.dolor();dano=Math.min(1,dano+dmg/45);if(dx||dz){dirG=Math.atan2(-dx,-dz);dirT=1}mira.rx+=azar(.012);mira.ry+=.01}
  else if(a.bot&&q&&!a.ia.ve){a.ia.ve=null;a.ia.ult={x:q.x,z:q.z,t:ahora()};a.ia.cam=[]}
  if(a.hp<=0){a.hp=0;a.muerto=true;a.tm=ahora();a.d++;if(q&&q!==a)a.kb[q.id]=(a.kb[q.id]|0)+1;emitir('k',q?q.id:a.id,a.id,arma,cab?1:0);murio(q||a,a,arma,cab);if(a===yo){matador=q;ent.fuego=false}}
}
function pegar(q,a,dmg,cab,arma,dx=0,dz=0){dmg=Math.round(dmg);if(dmg<1)return;if(q===yo&&a!==yo){golpe(cab);son.marca(cab)}if(a.mio)herir(a,q,dmg,cab,arma,dx,dz);else emitir('h',a.id,dmg,cab?1:0,arma,q.id,+dx.toFixed(2),+dz.toFixed(2))}
function murio(q,a,arma,cab){const d=el('div');d.append(q===a?'':q.n,el('i','',q===a?'voló solo':(arma<0?'granada':ARMAS[arma]?.n||'')+(cab?' · cabeza':'')),a.n);$('#notas').append(d);setTimeout(()=>d.remove(),5000);while($('#notas').children.length>4)$('#notas').firstChild.remove();if(q===yo&&a!==yo){son.baja();aviso('Bajaste a '+a.n,cab?'En la cabeza':'',1.6)}}

// eventos que viajan con el estado; se repiten unos segundos por si se pierde alguno
let evs=[],ne=1;const emitir=(...d)=>{if(conex){evs.push([ne++,...d,ahora()]);}};
const nn=(x,a=-999,b=999)=>Number.isFinite(x)?lim(x,a,b):0;
const empaca=a=>[a.id,+a.x.toFixed(2),+a.y.toFixed(2),+a.z.toFixed(2),+a.yaw.toFixed(3),+a.pitch.toFixed(3),+a.v.x.toFixed(1),+a.v.z.toFixed(1),(a.ag?1:0)|(a.piso?2:0)|(a.ads?4:0)|(a.rec>0?8:0)|(a.muerto?16:0)|(ahora()<a.prot?32:0),a.arma,Math.ceil(a.hp),a.sc,a.d,a.kb,a.n];
function publicar(){if(!conex)return;const t=ahora();evs=evs.filter(e=>t-e[e.length-1]<1.5).slice(-26);const e={i:miId,a:[empaca(yo)],e:evs.map(x=>x.slice(0,-1))};if(anfi){for(const a of actores.values())if(a.bot)e.a.push(empaca(a));e.m={...partida,t:Math.ceil(partida.t)}}conex.publicar(e)}
const pares=new Map();
function recibir(e){
  if(!jugando||typeof e.i!=='string'||e.i===miId||!Array.isArray(e.a))return;
  let p=pares.get(e.i);const nuevo=!p;if(nuevo)pares.set(e.i,p={u:0});p.t=ahora();if(e.m)p.an=true;
  if(e.m&&!anfi&&typeof e.m==='object'){const m=e.m,r=partida.r,md=partida.md;partida={st:m.st==='f'?'f':'j',r:m.r|0,t:nn(m.t,0,9999),md:m.md?1:0,lim:nn(m.lim,1,99),nb:m.nb|0,dif:m.dif|0};if(md!==partida.md)for(const a of actores.values())a.s.tinte(tinteDe(a));if(r!==partida.r)ronda()}
  for(const q of e.a.slice(0,9)){if(!Array.isArray(q)||typeof q[0]!=='string')continue;const bot=/^b\d$/.test(q[0]);if(bot?!e.m:q[0]!==e.i)continue;
    let a=actores.get(q[0]);if(!a){if(actores.size>14)continue;a=crear(q[0],String(q[14]||'?').slice(0,14),{bot,par:e.i,sc:q[11]|0});if(!bot){aviso(a.n+' entró a la mesa','',2.5)}}if(a.mio)continue;
    a.buf.push([ahora(),nn(q[1]),nn(q[2]),nn(q[3]),nn(q[4]),nn(q[5],-1.6,1.6),nn(q[6],-30,30),nn(q[7],-30,30)]);if(a.buf.length>20)a.buf.shift();
    const f=q[8]|0;a.ag=f&1;a.piso=f&2?1:0;a.ads=f&4?1:0;a.rec=f&8?.5:0;const mu=!!(f&16);if(a.muerto&&!mu)a.buf=a.buf.slice(-1);a.muerto=mu;a.prot=f&32?ahora()+.2:0;a.arma=lim(q[9]|0,0,ARMAS.length-1);a.hp=nn(q[10],0,100);a.d=q[12]|0;a.kb=q[13]&&typeof q[13]==='object'?q[13]:{};
    const s=q[11]|0;let n=Math.min(3,s-a.sc);a.sc=s;for(let i=0;i<n;i++)setTimeout(()=>actores.has(a.id)&&disparoAjeno(a),i*55)}
  for(const v of Array.isArray(e.e)?e.e:[]){if(!Array.isArray(v)||v[0]<=p.u)continue;p.u=v[0];if(nuevo)continue;
    if(v[1]==='h'){const a=actores.get(v[2]),q=actores.get(v[6])||actores.get(e.i);if(a?.mio&&q)herir(a,q,nn(v[3],0,250),!!v[4],v[5]|0,nn(v[7]),nn(v[8]))}
    else if(v[1]==='g')lanzar(actores.get(e.i)||yo,V(nn(v[2]),nn(v[3]),nn(v[4])),V(nn(v[5],-40,40),nn(v[6],-40,40),nn(v[7],-40,40)),false);
    else if(v[1]==='k'){const q=actores.get(v[2]),a=actores.get(v[3]);if(q&&a)murio(q,a,v[4]|0,!!v[5])}}
}
function seFue(id){const a=actores.get(id);if(a)aviso(a.n+' se fue','',2.5);for(const q of[...actores.values()])if(q.par===id)quitar(q.id);pares.delete(id)}

// ---------- disparos
const cA=[0,0,0],cB=[0,0,0];
function tocaActor(o,d,max,q){ // devuelve {a,t,cab}
  let r=null;for(const a of actores.values()){if(!rival(q,a)||a.muerto)continue;if(Math.hypot(a.x-o.x,a.z-o.z)>max+2)continue;const h=a.s.h;
    h.Head.getWorldPosition(v1);cA[0]=v1.x;cA[1]=v1.y+.02;cA[2]=v1.z;cB[0]=v1.x;cB[1]=v1.y+.13;cB[2]=v1.z;let t=rayoCapsula(o,d,r?r.t:max,cA,cB,.135);if(t)r={a,t:t.t,cab:true};
    h.Neck.getWorldPosition(v1);h.Hips.getWorldPosition(v2);t=rayoCapsula(o,d,r?r.t:max,[v1.x,v1.y-.12,v1.z],[v2.x,v2.y,v2.z],.23);if(t)r={a,t:t.t,cab:false};
    t=rayoCapsula(o,d,r?r.t:max,[v2.x,v2.y,v2.z],[a.x,a.y+.15,a.z],.2);if(t)r={a,t:t.t,cab:false,pie:true}}
  return r}
function bala(q,o,d,A,desde,dano){ // un proyectil
  const w=rayo(o,d,160);let t=w?w.t:160;const n=w?V(w.nx,w.ny,w.nz):null,m=w?.m,h=dano?tocaActor(o,d,t,q):null;if(h)t=h.t;const p=o.clone().addScaledVector(d,t);
  if(Math.random()<.75)trazo(desde,p);
  if(h){chispas(p,d.clone().negate(),'carne',8,1.8);const[c0,c1,mn]=A.cae,k=t<c0?1:t>c1?mn:1-(1-mn)*(t-c0)/(c1-c0);return{a:h.a,cab:h.cab,dmg:A.d*k*(h.cab?(A.post?1.5:2.3):h.pie?.8:1)}}
  if(n){chispas(p,n,m,A.post?4:9);hoyo(p,n,A.mira?1.7:1);if(Math.random()<(A.post?.25:.8)){bocanada(p.clone().addScaledVector(n,.06),.08,.4,.5,m==='metal'?0xffcf8a:0xcbb79a,.4);son.impacto(m,p)}}
  return null}
function disparar(q,o,d,disp){
  const A=ARMAS[q.arma];q.sc++;q.visto=ahora();const desde=q===yo&&!AJ.tercera?bocaPrimera():q.s.boca(V());const suma=new Map();
  for(let i=0;i<(A.post||1);i++){const r=Math.sqrt(Math.random())*disp,g=Math.random()*6.283,der=V(-d.z,0,d.x).normalize(),arr=V().crossVectors(der,d);const e=d.clone().addScaledVector(der,Math.cos(g)*r).addScaledVector(arr,Math.sin(g)*r).normalize(),h=bala(q,o,e,A,desde,true);if(h){const s=suma.get(h.a)||{dmg:0,cab:false};s.dmg+=h.dmg;s.cab=s.cab||h.cab;suma.set(h.a,s)}}
  for(const[a,s]of suma)pegar(q,a,s.dmg*(q.bot?[.4,.62,.95][partida.dif]:1),s.cab,q.arma,d.x,d.z);
  fogonazo(q,desde);son.tiro(A.son,q===yo?null:desde);
}
function fogonazo(q,p){if(q===yo&&!AJ.tercera){fogonV.intensity=2.2;llama.visible=true;llama.t=.04;llama.material.rotation=Math.random()*6}else bocanada(p,.3,.5,.06,0xffffff,1,0,llamaT,true);if(q===yo||Math.hypot(p.x-yo.x,p.z-yo.z)<22){fogon.position.copy(p);fogon.intensity=9}}
function disparoAjeno(a){const A=ARMAS[a.arma],o=a.s.boca(V()),d=dirDe(a.yaw,a.pitch);a.visto=ahora();for(let i=0;i<Math.min(4,A.post||1);i++){const k=A.post?.05:.012;bala(a,ojo(a),d.clone().add(V(azar(k),azar(k),azar(k))).normalize(),A,o,false)}fogonazo(a,o);son.tiro(A.son,o)}

// ---------- granadas
const gran=[];
function lanzar(q,p,v,mia){const o=granada3D();o.scale.setScalar(1.25);o.position.copy(p);E.add(o);gran.push({q,o,p,v,t:2.1,mia})}
function granadas(dt){for(let i=gran.length-1;i>=0;i--){const g=gran[i];g.t-=dt;const n=3;for(let k=0;k<n;k++){g.v.y-=15*dt/n;const l=g.v.length()*dt/n;if(l>1e-4){v1.copy(g.v).normalize();const w=rayo(g.p,v1,l+.06);if(w){v2.set(w.nx,w.ny,w.nz);const c=g.v.dot(v2);g.v.addScaledVector(v2,-1.42*c).multiplyScalar(.72);if(Math.abs(c)>1.5)son.impacto('metal',g.p)}else g.p.addScaledVector(g.v,dt/n)}}g.o.position.copy(g.p);g.o.rotation.x+=g.v.length()*dt*2;g.o.rotation.z+=dt*3;
    if(g.t<=0){E.remove(g.o);gran.splice(i,1);estallar(g)}}}
function estallar(g){const p=g.p.clone();p.y+=.1;son.explosion(p);bocanada(p,.6,5,.28,0xffc070,1,0,llamaT,true);for(let i=0;i<7;i++)bocanada(p.clone().add(V(azar(.7),Math.random(),azar(.7))),.8,3.4,1+Math.random()*.8,i<3?0xff8a3a:0x4b423c,.75,1);chispas(p,V(0,1,0),'metal',40,8);hoyo(V(p.x,piso(p.x,p.z,p.y),p.z),V(0,1,0),16);fogon.position.copy(p).y+=1;fogon.intensity=90;
  const dy=Math.hypot(p.x-yo.x,p.y-yo.y,p.z-yo.z);temblor=Math.max(temblor,lim(1.4-dy/16,0,1));
  if(!g.mia)return;for(const a of actores.values()){if(a.muerto||(a!==g.q&&!rival(g.q,a)))continue;const c=V(a.x,a.y+.9,a.z),d=c.distanceTo(p);if(d<6.2&&(seVen(p,c)||seVen(p,ojo(a)))){const k=130*(1-Math.pow(d/6.2,1.3));pegar(g.q,a,k,false,-1,c.x-p.x,c.z-p.z)}}}

// ---------- cajas de munición y vida
const cajas=[];
function armarCajas(){const t=(c,s)=>lienzo(128,128,g=>{g.fillStyle=c;g.fillRect(0,0,128,128);g.strokeStyle='rgba(0,0,0,.45)';g.lineWidth=8;g.strokeRect(4,4,120,120);g.fillStyle='#f4ebdc';if(s){g.fillRect(52,26,24,76);g.fillRect(26,52,76,24)}else for(let i=0;i<3;i++){g.fillRect(30+i*25,48,16,52);g.beginPath();g.arc(38+i*25,48,8,0,7);g.fill()}});
  const ma=[new T.MeshStandardMaterial({map:t('#4c5532',0),roughness:.6}),new T.MeshStandardMaterial({map:t('#a3161f',1),roughness:.5})],g=new T.BoxGeometry(.62,.42,.62);
  for(const[x,z,k]of[[-20,-9,0],[14,-3,0],[-15,12,1],[3,-16,1],[13,20,0],[20,9.5,1]]){const p=cercano(x,z),m=new T.Mesh(g,ma[k]);m.position.set(p.x,.3,p.z);m.castShadow=true;E.add(m);cajas.push({m,k,x:p.x,z:p.z,t:0})}}
function agarrarCajas(t){for(const c of cajas){c.m.visible=t>c.t;if(!c.m.visible)continue;c.m.position.y=.34+Math.sin(t*2.4+c.x)*.05+piso(c.x,c.z,1);c.m.rotation.y=t*.9;if(yo.muerto||Math.hypot(yo.x-c.x,yo.z-c.z)>.9||yo.y>1)continue;
  if(c.k){if(yo.hp>=100)continue;yo.hp=100;aviso('Vida completa','',1.2)}else{for(let i=0;i<ARMAS.length;i++)yo.inv[i].r=ARMAS[i].res;yo.gr=2;aviso('Munición y granadas','',1.2)}son.agarra();c.t=t+20}}

// ---------- bots (los mueve el teléfono que creó la partida)
function pensar(b,dt,t){
  const I=b.ia,D=partida.dif;
  if((I.t-=dt)<=0){I.t=.2+Math.random()*.12;let m=null,md=1e9;ojo(b,v2);
    for(const a of actores.values()){if(!rival(b,a)||a.muerto)continue;const d=Math.hypot(a.x-b.x,a.z-b.z);let an=Math.atan2(-(a.x-b.x),-(a.z-b.z))-b.yaw;an=Math.abs(Math.atan2(Math.sin(an),Math.cos(an)));if(d>48||(an>1.25&&d>4&&a!==I.ve))continue;if(d<md&&(seVen(v2,ojo(a,v1))||seVen(v2,v1.set(a.x,a.y+.8,a.z)))){md=d;m=a}}
    if(m){if(I.ve!==m){I.ve=m;I.tv=t;I.ex=azar(1);I.ey=azar(1)}I.ult={x:m.x,z:m.z,t}}else if(I.ve){I.ve=null;I.cam=[]}
    if(Math.random()<.16)I.lado=azar(1);if(m&&Math.random()<.03*(D+1)&&b.gr>0&&md>7&&md<22){b.gr--;const d=V(m.x-b.x,0,m.z-b.z).normalize();const v=d.multiplyScalar(Math.min(15,md*.95)).add(V(0,5,0));tirarGranada(b,ojo(b),v)}
    if(!m&&!I.cam.length){let g;if(I.ult&&t-I.ult.t<7)g=I.ult;else{const q=[...actores.values()].filter(a=>rival(b,a)&&!a.muerto);g=q.length&&Math.random()<.55?q[Math.random()*q.length|0]:puntoLibre();if(g.n)g={x:g.x+azar(7),z:g.z+azar(7)}}I.ult=null;I.cam=camino(b.x,b.z,lim(g.x,LIM.x0,LIM.x1),lim(g.z,LIM.z0,LIM.z1))}}
  let mx=0,mz=0,vel=4.1,ty,tp=0;const A=ARMAS[b.arma];
  if(I.ve&&!I.ve.muerto){const a=I.ve,ds=Math.hypot(a.x-b.x,a.z-b.z)||1,tv=t-I.tv,er=[.085,.05,.026][D]*(.35+1.3*Math.exp(-tv*.9));I.ex+=azar(2.2)*dt*4-I.ex*dt*2;I.ey+=azar(2.2)*dt*4-I.ey*dt*2;
    ty=Math.atan2(-(a.x-b.x),-(a.z-b.z))+I.ex*er;tp=Math.atan2(a.y+(a.ag?.85:1.2)-b.y-1.55,ds)+I.ey*er*.7;
    const ux=(a.x-b.x)/ds,uz=(a.z-b.z)/ds,l=I.lado||0,ide=A.post?6:A.mira?26:13,ac=ds>ide+4?.8:ds<ide-5?-.6:0;mx=ux*ac-uz*l;mz=uz*ac+ux*l;vel=3.1;b.ads=ds>12?1:0;
    const ya=Math.abs(Math.atan2(Math.sin(ty-b.yaw),Math.cos(ty-b.yaw)));
    if(tv>[.95,.6,.32][D]&&ya<.14&&t>=b.prox&&!b.rec&&ds<(A.post?16:60)){const c=b.inv[b.arma];if(c.c<=0){b.recHasta=t+A.rec}else{c.c--;I.raf=(I.raf||0)+1;b.prox=t+Math.max(A.cad,A.auto?0:.3);if(A.auto&&I.raf>3+Math.random()*6){I.raf=0;b.prox=t+.3+Math.random()*.5}disparar(b,ojo(b),dirDe(b.yaw,b.pitch),A.disp*.5)}}
  }else{b.ads=0;const c=I.cam[0];if(c){mx=c.x-b.x;mz=c.z-b.z;const l=Math.hypot(mx,mz)||1;mx/=l;mz/=l;if(l<.55)I.cam.shift();const s=I.cam[Math.min(3,I.cam.length-1)]||c;ty=Math.atan2(-(s.x-b.x),-(s.z-b.z));I.quieto=Math.hypot(b.v.x,b.v.z)<.7?(I.quieto||0)+dt:0;if(I.quieto>.8){I.cam=[];I.quieto=0;if(b.piso)b.v.y=6.5}}else ty=b.yaw+Math.sin(t+b.x)*.02;if(b.inv[b.arma].c<A.car*.4&&!b.rec)b.recHasta=t+A.rec}
  if(b.recHasta){b.rec=lim(1-(b.recHasta-t)/A.rec,.01,1);if(t>=b.recHasta){b.recHasta=0;b.rec=0;b.inv[b.arma].c=A.car}}
  const dy=Math.atan2(Math.sin(ty-b.yaw),Math.cos(ty-b.yaw));b.yaw+=dy*Math.min(1,dt*(6+D*3));b.pitch+=(tp-b.pitch)*Math.min(1,dt*9);
  const k=Math.min(1,dt*9);b.v.x+=(mx*vel-b.v.x)*k;b.v.z+=(mz*vel-b.v.z)*k;b.piso=mover(b,b.v,dt,1.8)?1:0;
}
function tirarGranada(q,o,v){const d=v.clone().normalize();o=o.addScaledVector(d,.35);lanzar(q,o,v.clone(),true);emitir('g',...[o.x,o.y,o.z,v.x,v.y,v.z].map(x=>+x.toFixed(2)))}

// ---------- controles
const ent={mx:0,my:0,lx:0,ly:0,fuego:false,ads:false,ag:false,salta:false},mira={yaw:0,pitch:0,rx:0,ry:0};
const IC={fuego:'<circle cx="12" cy="12" r="7"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/>',salta:'<path d="M12 20V5M5 12l7-7 7 7"/>',ag:'<path d="M12 4v15M5 12l7 7 7-7M5 21h14"/>',ads:'<circle cx="11" cy="11" r="7"/><path d="M16 16l5 5M11 8v6M8 11h6"/>',rec:'<path d="M20 12a8 8 0 1 1-2.5-5.8M20 3v5h-5"/>',gra:'<path d="M12 8a6 6.5 0 1 0 .01 0M10 8V4h5l3 4"/>',arma:'<path d="M3 8h14l4 3M7 16l-4-3 4-3M3 13h15"/>',fuego2:'<circle cx="12" cy="12" r="6"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/>'};
const BT=[['fuego',124,112,94],['salta',46,58,68],['ag',122,34,54],['ads',44,146,64],['rec',200,42,54],['gra',212,112,56],['arma',128,190,52],['fuego2',-58,212,58]],bt={};
for(const[id,,,s]of BT){const e=el('div','b');e.innerHTML=`<svg viewBox="0 0 24 24">${IC[id]}</svg>`;e.style.width=e.style.height=s+'px';$('#bots').append(e);bt[id]={e,s}}
function ponerBotones(){const k=lim(aH/390,.82,1.25);for(const[id,r,b,s]of BT){const o=bt[id];o.x=(r<0?-r*k:aW-r*k);o.y=aH-b*k;o.s=s*k;o.e.style.cssText=`width:${o.s}px;height:${o.s}px;left:${o.x-o.s/2}px;top:${o.y-o.s/2}px`}$('#balas').style.right=250*k+'px';paloIni()}
const palo={x:0,y:0,id:null};function paloIni(){palo.x=110;palo.y=aH-100;pintaPalo(0,0)}
function pintaPalo(a,b){const p=$('#palo');p.style.left=palo.x+'px';p.style.top=palo.y+'px';p.firstChild.style.transform=`translate(${a*42}px,${b*42}px)`}
const dedos=new Map();let tactil=matchMedia('(pointer:coarse)').matches,ayudaOn=tactil;const capa=$('#toque');
function usarTactil(v){tactil=ayudaOn=v;$('#bots').hidden=$('#palo').hidden=!v}
function accion(id,on){if(!yo)return;if(id==='fuego'||id==='fuego2'){ent.fuego=on;if(on)ent.gat=true}else if(on){if(id==='salta')ent.salta=true;else if(id==='ag')ent.ag=!ent.ag;else if(id==='ads')ent.ads=!ent.ads;else if(id==='rec')recargar();else if(id==='gra')granada();else if(id==='arma')cambiar()}}
capa.addEventListener('pointerdown',e=>{e.preventDefault();son.despertar();if(e.pointerType==='mouse'){usarTactil(false);if(document.pointerLockElement!==capa){try{capa.requestPointerLock()?.catch?.(()=>{})}catch{}}if(e.button===0){ent.fuego=ent.gat=true}if(e.button===2)ent.ads=true;dedos.set(e.pointerId,{r:'raton',p:punto(e)});return}
  if(!tactil)usarTactil(true);try{capa.setPointerCapture(e.pointerId)}catch{}const[x,y]=punto(e);let b=null,bd=1;for(const k in bt){const o=bt[k],d=Math.hypot(x-o.x,y-o.y)/(o.s*.58);if(d<bd){bd=d;b=k}}
  if(b){bt[b].e.classList.add('on');accion(b,true);dedos.set(e.pointerId,{r:b,p:[x,y]})}
  else if(x<aW*.42&&palo.id==null){palo.id=e.pointerId;palo.x=lim(x,66,aW);palo.y=lim(y,66,aH-50);pintaPalo(0,0);dedos.set(e.pointerId,{r:'palo',p:[x,y]})}
  else dedos.set(e.pointerId,{r:'ver',p:[x,y]})});
capa.addEventListener('pointermove',e=>{const d=dedos.get(e.pointerId);if(!d)return;const[x,y]=punto(e);if(d.r==='palo'){let a=(x-palo.x)/42,b=(y-palo.y)/42;const l=Math.hypot(a,b);if(l>1){a/=l;b/=l;if(l>1.9){palo.x=x-a*80;palo.y=y-b*80}}const m=Math.hypot(a,b);if(m<.14)a=b=0;ent.mx=a;ent.my=b;pintaPalo(a,b)}else if(d.r!=='raton'||document.pointerLockElement!==capa){const k=e.pointerType==='mouse'?.0035:.0056;ent.lx+=(x-d.p[0])*k;ent.ly+=(y-d.p[1])*k;d.p=[x,y]}});
const suelta=e=>{const d=dedos.get(e.pointerId);if(e.pointerType==='mouse'){if(e.button===0||e.type!=='pointerup')ent.fuego=false;if(e.button===2||e.type!=='pointerup')ent.ads=false}if(!d)return;dedos.delete(e.pointerId);if(d.r==='palo'){palo.id=null;ent.mx=ent.my=0;paloIni()}else if(bt[d.r]){bt[d.r].e.classList.remove('on');if(d.r.startsWith('fuego')&&![...dedos.values()].some(q=>q.r.startsWith('fuego')))ent.fuego=false}};
for(const k of['pointerup','pointercancel','lostpointercapture'])capa.addEventListener(k,suelta);
addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('mousemove',e=>{if(document.pointerLockElement===capa){ent.lx+=e.movementX*.0023;ent.ly+=e.movementY*.0023}});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&jugando&&!tactil&&!pausa&&partida.st==='j')abrirPausa()});
const tec={};addEventListener('keydown',e=>{if(!jugando||e.target.tagName==='INPUT')return;if(e.code==='Escape'){pausa?cerrarPausa():abrirPausa();return}if(pausa||e.repeat)return;tec[e.code]=1;const k={Space:'salta',KeyR:'rec',KeyG:'gra',KeyQ:'arma',KeyC:'ag',ControlLeft:'ag'}[e.code];if(k){accion(k,true);e.preventDefault()}if(e.code==='KeyV')camara();if(e.code==='Digit1')cambiar(yo.pri);if(e.code==='Digit2')cambiar(4)});addEventListener('keyup',e=>{delete tec[e.code]});addEventListener('blur',()=>{for(const k in tec)delete tec[k];ent.fuego=false});
// mando físico
const ga={};function mando(dt){let g;try{g=[...navigator.getGamepads?.()||[]].find(x=>x&&x.connected)}catch{return null}if(!g)return null;const z=v=>Math.abs(v)<.15?0:(v-Math.sign(v)*.15)/.85,b=i=>!!g.buttons[i]?.pressed||(g.buttons[i]?.value||0)>.4,[a0,a1,a2,a3]=[0,1,2,3].map(i=>z(g.axes[i]||0));
  const toca=(i,fn)=>{const p=b(i);if(p&&!ga[i])fn();ga[i]=p};if(!ga.on&&(a0||a1||a2||a3||g.buttons.some(x=>x.pressed))){ga.on=true;usarTactil(false);ayudaOn=true;son.despertar()}
  if(!jugando||pausa)return null;ent.lx+=a2*Math.abs(a2)*3.1*dt;ent.ly+=a3*Math.abs(a3)*2.1*dt;const f=b(7);if(f&&!ga.f)ent.gat=true;if(f!==ga.f)ent.fuego=f;ga.f=f;const ad=b(6);if(ad!==ga.a)ent.ads=ad;ga.a=ad;
  toca(0,()=>ent.salta=true);toca(1,()=>accion('ag',1));toca(2,recargar);toca(3,()=>cambiar());toca(5,granada);toca(4,granada);toca(11,camara);toca(9,abrirPausa);return[a0,a1]}

function recargar(){const a=yo,i=a.inv[a.arma],A=ARMAS[a.arma];if(a.muerto||a.recHasta||i.c>=A.car||i.r<=0)return;a.recHasta=ahora()+A.rec;ent.ads=false;son.recarga(A.rec)}
function cambiar(i){if(yo.muerto)return;yo.arma=i??(yo.arma===yo.pri?4:yo.pri);yo.recHasta=0;yo.rec=0;yo.prox=ahora()+.4;subida=1;ent.ads=false;son.clic(1400,.25)}
function granada(){if(yo.muerto||yo.gr<=0||ahora()<yo.prox-.2||partida.st!=='j')return;yo.gr--;yo.prox=ahora()+.55;subida=1;const d=dirDe(mira.yaw,mira.pitch);tirarGranada(yo,ojo(yo),d.multiplyScalar(17).add(V(yo.v.x*.5,3.2,yo.v.z*.5)));son.clic(900,.3)}
function camara(){AJ.tercera=AJ.tercera?0:1;guardar()}

// ---------- brazos en primera persona
let brazos,llama,ultArma=-1,subida=0,retro=0,balx=0,baly=0,zum=0,andar=0;
const posV=V(),qV=new T.Quaternion(),eV=new T.Euler();
const bocaPrimera=()=>{brazos.boca(v1);return v1.clone().setZ(v1.z*.8).applyQuaternion(cam.quaternion).add(cam.position)};
function verBrazos(dt){
  const A=ARMAS[yo.arma],D=brazos.dat;if(ultArma!==yo.arma){ultArma=yo.arma;subida=1;brazos.ponArma(yo.arma)}subida=Math.max(0,subida-dt*3.4);retro*=Math.exp(-dt*13);
  const vel=Math.hypot(yo.v.x,yo.v.z),z=zum,m=brazos.dat.mira,co=brazos.dat.corta;andar+=vel*dt*1.75;const bx=Math.sin(andar)*.011*Math.min(1,vel/5)*(1-z*.85),by=-Math.abs(Math.cos(andar))*.013*Math.min(1,vel/5)*(1-z*.85);
  balx+=(lim(-ent.sx*.5,-.05,.05)-balx)*Math.min(1,dt*9);baly+=(lim(ent.sy*.5,-.05,.05)-baly)*Math.min(1,dt*9);
  posV.set(.1*(1-z)+bx+balx*.5*(1-z),(co?-.135:-.15)*(1-z)-m*z+by+baly*.4*(1-z)-subida*.22-(yo.piso?0:.012),(co?-.38:-.31)+(co?-.02:.05)*z+retro*.055);const r=yo.rec,k=Math.sin(Math.min(1,r)*Math.PI);if(r)posV.y-=.05*k;
  eV.set(retro*.07*(1-z*.6)+baly-subida*.5+.42*k,balx+.03*(1-z)+.3*k,-balx*1.5-.45*k,'YXZ');brazos.primera(posV,qV.setFromEuler(eV),yo.arma,r?k:0,dt);
  brazos.boca(llama.position);fogonV.position.copy(llama.position);if(llama.t>0)llama.t-=dt;else llama.visible=false}

// ---------- jugador local
let dano=0,dirG=0,dirT=0,matador=null,expo=0;
function jugador(dt,t){
  const a=yo,A=ARMAS[a.arma],m=mando(dt);let mx=ent.mx,my=ent.my;if(m&&(m[0]||m[1]))[mx,my]=m;if(tec.KeyA||tec.ArrowLeft)mx=-1;if(tec.KeyD||tec.ArrowRight)mx=1;if(tec.KeyW||tec.ArrowUp)my=-1;if(tec.KeyS||tec.ArrowDown)my=1;{const l=Math.hypot(mx,my);if(l>1){mx/=l;my/=l}}
  const ads=ent.ads&&!a.muerto&&!a.recHasta;zum+=((ads?1:0)-zum)*Math.min(1,dt*13);
  let fr=1;if(ayudaOn&&AJ.ayuda){ // el apuntado táctil se frena un poco y acompaña cuando hay un rival en la mira
    const o=ojo(a,v1);let mejor=null,ma=.085;const d=dirDe(mira.yaw,mira.pitch,v3);for(const q of actores.values()){if(!rival(a,q)||q.muerto)continue;v2.set(q.x-o.x,q.y+(q.ag?.8:1.15)-o.y,q.z-o.z);const l=v2.length();if(l>45)continue;const an=Math.acos(lim(v2.dot(d)/l,-1,1));if(an<Math.max(ma,.5/l)&&an<(mejor?.an??9)){mejor={q,an,l,x:v2.x,y:v2.y,z:v2.z}}}
    if(mejor&&seVen(o,{x:o.x+mejor.x,y:o.y+mejor.y,z:o.z+mejor.z})){fr=.58;const ty=Math.atan2(-mejor.x,-mejor.z),tp=Math.asin(mejor.y/mejor.l);let dy=Math.atan2(Math.sin(ty-mira.yaw),Math.cos(ty-mira.yaw));if(mx||my||ent.lx||ent.ly||ent.fuego){const k=Math.min(1,dt*2.2);mira.yaw+=dy*k;mira.pitch+=(tp-mira.pitch)*k*.7}}}
  const se=AJ.sens*fr/(1+(A.zoom-1)*zum*.8);ent.sx=ent.lx;ent.sy=ent.ly;if(!a.muerto){mira.yaw-=ent.lx*se;mira.pitch=lim(mira.pitch-ent.ly*se,-1.45,1.45)}ent.lx=ent.ly=0;
  const dr=Math.exp(-dt*6);mira.rx*=dr;mira.ry*=dr;a.yaw=mira.yaw+mira.rx;a.pitch=lim(mira.pitch+mira.ry,-1.5,1.5);a.ads=ads?1:0;
  if(a.muerto){a.v.x*=.9;a.v.z*=.9;mover(a,a.v,dt,.6);if(t-a.tm>3.2&&partida.st==='j')aparecer(a);ent.gat=false;return}
  a.ag=ent.ag?1:0;const vel=5.5*A.vel*(a.ag?.48:1)*(1-.42*zum),c=Math.cos(mira.yaw),s=Math.sin(mira.yaw),tx=(mx*c+my*s)*vel,tz=(-mx*s+my*c)*vel,k=Math.min(1,dt*(a.piso?12:2.6));a.v.x+=(tx-a.v.x)*k;a.v.z+=(tz-a.v.z)*k;
  if(ent.salta){ent.salta=false;if(a.ag)ent.ag=false;else if(a.piso){a.v.y=7.1;a.piso=0;son.paso(null,.12)}}
  const vy=a.v.y,ap=mover(a,a.v,dt,a.ag?1.3:1.8);if(ap&&!a.piso&&vy<-4){son.paso(null,.3);subida=Math.max(subida,.16)}a.piso=ap?1:0;
  if(a.recHasta){a.rec=lim(1-(a.recHasta-t)/A.rec,.01,1);if(t>=a.recHasta){const i=a.inv[a.arma],n=Math.min(A.car-i.c,i.r);i.c+=n;i.r-=n;a.recHasta=0;a.rec=0}}
  expo=Math.max(0,expo-dt*.11);const mv=Math.hypot(a.v.x,a.v.z)/5.5;a.disp=(A.disp*(1-zum)+A.ads*zum)*(1+mv*.9*(1-zum*.5))*(a.ag?.7:1)*(a.piso?1:2.2)+expo*(1-zum*.6);
  if(t>a.tCura&&a.hp<100)a.hp=Math.min(100,a.hp+16*dt);
  if((A.auto?ent.fuego:ent.gat)&&t>=a.prox&&!a.recHasta&&partida.st==='j'){const i=a.inv[a.arma];if(i.c<=0){ent.gat=false;if(i.r>0)recargar();else{son.clic(2600,.3);a.prox=t+.3}}
    else{i.c--;a.prox=t+A.cad;ent.gat=false;a.prot=0;const o=ojo(a);let d=dirDe(a.yaw,a.pitch);if(AJ.tercera&&!(A.mira&&zum>.5)){const w=rayo(cam.position,d,160),h=tocaActor(cam.position,d,w?w.t:160,a),l=h?h.t:w?w.t:90;if(l>3.2)d=V().copy(cam.position).addScaledVector(d,l).sub(o).normalize()}
      disparar(a,o,d,a.disp);retro=1;expo=Math.min(.035,expo+A.pat*.35);const q=1-zum*.35;mira.ry+=A.pat*q;mira.pitch=Math.min(1.45,mira.pitch+A.pat*.35*q);mira.rx+=azar(A.pat*.45*q);if(A.mira)setTimeout(()=>son.clic(1500,.3),450);if(A.id==='escopeta')setTimeout(()=>son.clic(900,.4),380)}}
  if(!ent.fuego)ent.gat=false;
}
function camaraJuego(dt){
  const a=yo,A=ARMAS[a.arma],o=ojo(a);a.altOjo=(a.altOjo??o.y)+(o.y-(a.altOjo??o.y))*Math.min(1,dt*18);o.y=a.altOjo;const tb=temblor*.05;
  const visor=A.mira&&zum>.72&&!a.muerto;$('#visor').hidden=!visor;const fov=62/(1+(A.zoom-1)*zum);if(Math.abs(cam.fov-fov)>.01){cam.fov=fov;cam.updateProjectionMatrix()}
  cam.rotation.set(a.pitch+azar(tb),a.yaw+azar(tb),azar(tb)*.6);
  if(a.muerto){const q=matador&&matador!==a?matador:null;v1.set(a.x,a.y+1,a.z);const g=(q?Math.atan2(-(q.x-a.x),-(q.z-a.z)):a.yaw);v2.set(a.x+Math.sin(g)*3.2,a.y+2.4,a.z+Math.cos(g)*3.2);const d=v2.clone().sub(v1),l=d.length();d.normalize();const w=rayo(v1,d,l);cam.position.copy(v1).addScaledVector(d,w?w.t-.2:l);cam.lookAt(q?v3.set((q.x+a.x)/2,q.y+.9,(q.z+a.z)/2):v3.set(a.x,a.y+.4,a.z));a.s.raiz.visible=true;return false}
  if(AJ.tercera&&!visor){const d=dirDe(a.yaw,a.pitch),der=v2.set(Math.cos(a.yaw),0,-Math.sin(a.yaw)),piv=o.clone().add(V(0,.16,0));let w=rayo(piv,der,.75);piv.addScaledVector(der,w?w.t-.15:.6);const at=d.clone().negate(),L=2.7-zum*1.2;w=rayo(piv,at,L+.2);cam.position.copy(piv).addScaledVector(at,w?Math.max(.15,w.t-.2):L);a.s.raiz.visible=true;return false}
  cam.position.copy(o);a.s.raiz.visible=false;return!visor}

// ---------- partida
function ronda(){for(const a of actores.values())if(a.mio){a.kb={};a.d=0;aparecer(a)}$('#fin').hidden=true;matador=null;if(partida.st==='j')aviso(partida.md?'Ustedes contra los bots':'Todos contra todos','Gana el primero que llega a '+partida.lim+' bajas',3)}
function arbitro(dt){if(!anfi)return;partida.t-=dt;if(partida.st==='j'){let fin=partida.t<=0;if(partida.md){let h=0,b=0;for(const a of actores.values())a.bot?b+=bajas(a):h+=bajas(a);if(h>=partida.lim||b>=partida.lim)fin=true}else for(const a of actores.values())if(bajas(a)>=partida.lim)fin=true;if(fin){partida.st='f';partida.t=10}}else if(partida.t<=0){partida.st='j';partida.t=480;partida.r++;ronda()}}
function empezar(o){limpiar();partida={st:'j',r:1,t:480,md:o.md,lim:o.lim,nb:o.nb,dif:o.dif};anfi=o.anfi;jugando=true;pausa=false;
  yo=crear(miId,AJ.nombre||'Jugador',{mio:true});if(anfi)for(let i=0;i<o.nb;i++)crear('b'+i,NOM[i],{bot:true,mio:true});
  for(const a of actores.values())if(a.mio)aparecer(a);if(yo.s)yo.s.tinte(tinteDe(yo));$('#menu').hidden=$('#caja').hidden=$('#fin').hidden=true;$('#hud').hidden=false;usarTactil(tactil);son.despertar();pantalla(true);ultFin='';
  if(o.cod)aviso('Sala '+o.cod,anfi?'Pasale este código al otro jugador':'Estás adentro',5);else ronda()}
function limpiar(){for(const id of[...actores.keys()])quitar(id);for(const g of gran)E.remove(g.o);gran.length=0;pares.clear();evs=[];yo=null;hoyos.count=hi=0;dano=0}
function salir(msg){conex?.salir();conex=null;jugando=false;pausa=false;limpiar();$('#hud').hidden=$('#caja').hidden=$('#fin').hidden=true;try{document.exitPointerLock?.()}catch{}menu(msg)}
async function pantalla(s){if(!tactil)return;try{if(!document.fullscreenElement&&s)await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch{}}
$('#bFull').onclick=async()=>{if(document.fullscreenElement)document.exitFullscreen();else try{await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch{}};$('#bCam').onclick=camara;$('#bPausa').onclick=abrirPausa;

// ---------- interfaz en juego
let avT=0;function aviso(a,b='',s=2){const e=$('#aviso');e.textContent=a;if(b)e.append(el('small','',b));avT=ahora()+s}
let goT=0;function golpe(c){const g=$('#golpe');g.className=c?'c':'';goT=1}
const mi=[...$('#mira').children];let hudT=0,ultFin='';
function hud(dt,t){
  goT=Math.max(0,goT-dt*5);$('#golpe').style.opacity=goT;dano=Math.max(0,dano-dt*.9);$('#dano').style.opacity=Math.max(dano,yo.muerto?0:lim((45-yo.hp)/60,0,.6));dirT=Math.max(0,dirT-dt*.8);$('#dir').style.opacity=dirT;if(dirT)$('#dir').style.transform=`rotate(${mira.yaw-dirG}rad)`;
  const A=ARMAS[yo.arma],g=Math.max(3,(yo.disp||0)*aH/2/Math.tan(cam.fov*Math.PI/360)),ver=!yo.muerto&&!(A.mira&&zum>.72),so=zum>.6&&!AJ.tercera;$('#mira').style.display=ver?'':'none';[[-g-10,-1,10,2],[g,-1,10,2],[-1,-g-10,2,10],[-1,g,2,10],[-1.5,-1.5,3,3]].forEach(([x,y,w,h],i)=>{const s=mi[i].style;s.left=x+'px';s.top=y+'px';s.width=w+'px';s.height=h+'px';s.opacity=i===4?1:so?0:.9;if(i===4)s.background=so?'#ff3b3b':''});
  if(t>avT&&!yo.muerto)$('#aviso').textContent='';
  if((hudT-=dt)>0)return;hudT=.1;
  const hp=Math.ceil(yo.hp);$('#vida span').textContent=hp;$('#barra i').style.width=hp+'%';$('#barra').className=hp<35?'mal':'';const i=yo.inv[yo.arma],b=$('#balas');b.textContent='';b.append(el('b','',yo.recHasta?'··':i.c),' / '+i.r,el('small','',A.n+' · '+yo.gr+(yo.gr===1?' granada':' granadas')));
  if(yo.muerto)aviso(matador&&matador!==yo?'Te bajó '+matador.n:'Volaste por el aire','Volvés en '+Math.max(0,Math.ceil(3.2-(t-yo.tm))),.2);
  bt.ads.e.classList.toggle('on',ent.ads);bt.ag.e.classList.toggle('on',ent.ag);
  const s=Math.max(0,partida.t|0),T_=$('#tabla');T_.textContent='';const rel=(s/60|0)+':'+String(s%60).padStart(2,'0');
  if(partida.md){let h=0,q=0;for(const a of actores.values())a.bot?q+=bajas(a):h+=bajas(a);T_.append('Ustedes ',el('b','',h),el('span','',rel),el('b','r',q),' Bots')}
  else{const o=[...actores.values()].filter(a=>a!==yo).sort((a,b)=>bajas(b)-bajas(a))[0];T_.append('Vos ',el('b','',bajas(yo)),el('span','',rel));if(o)T_.append(el('b','r',bajas(o)),' '+o.n)}
  if(conex&&actores.size-partida.nb<2&&t>avT)aviso('Sala '+conex.cod,'Esperando al otro jugador',.4);
  radar(t);if(partida.st==='f'){const k=partida.r+':'+Math.ceil(partida.t);if(k!==ultFin){ultFin=k;tablaFinal()}}else if(!$('#fin').hidden)$('#fin').hidden=true}
function tablaFinal(){const d=$('#fin').firstElementChild;d.textContent='';const L=[...actores.values()].sort((a,b)=>bajas(b)-bajas(a)||a.d-b.d);let ti;if(partida.md){let h=0,q=0;for(const a of L)a.bot?q+=bajas(a):h+=bajas(a);ti=h>=q?'La mesa es de ustedes':'Ganaron los bots'}else ti=L[0]===yo?'Ganaste la mesa':'Ganó '+L[0].n;d.append(el('h2','',ti));const tb=el('table');const f=(c,...x)=>{const r=el('tr');for(const q of x)r.append(el(c,'',q));tb.append(r);return r};f('th','Soldado','Bajas','Caídas');for(const a of L){const r=f('td',a.n,bajas(a),a.d);if(a===yo)r.className='yo'}d.append(tb,el('p','','Otra ronda en '+Math.ceil(partida.t)));$('#fin').hidden=false}
const rc=$('#radar').getContext('2d');let fondoR;
function radar(t){const S=7;if(!fondoR){fondoR=document.createElement('canvas');fondoR.width=61*S;fondoR.height=51*S;const g=fondoR.getContext('2d');g.fillStyle='#3a231c';g.fillRect(0,0,999,999);g.fillStyle='#8b7a5d';g.fillRect(0,11.8*S,999,24.1*S);for(const f of formas){if(f.t==='s'){g.strokeStyle='#1d120e';g.lineWidth=f.r*2*S;g.beginPath();g.moveTo((f.a[0]+30.5)*S,(f.a[2]+24.5)*S);g.lineTo((f.b[0]+30.5)*S,(f.b[2]+24.5)*S);g.stroke();continue}if(f.y1<.5)continue;g.save();g.translate((f.x+30.5)*S,(f.z+24.5)*S);g.rotate(-(f.giro||0));g.fillStyle=f.y1>1.3?'#1d120e':'#5d4636';g.beginPath();f.t==='c'?g.arc(0,0,f.r*S,0,7):g.rect(-f.hx*S,-f.hz*S,f.hx*2*S,f.hz*2*S);g.fill();g.restore()}}
  const g=rc,C=116;g.clearRect(0,0,232,232);g.save();g.beginPath();g.arc(C,C,114,0,7);g.clip();g.globalAlpha=.85;g.fillStyle='#120a08';g.fillRect(0,0,232,232);g.translate(C,C);g.rotate(yo.yaw);g.drawImage(fondoR,-(yo.x+30.5)*S,-(yo.z+24.5)*S);g.globalAlpha=1;
  for(const c of cajas)if(c.m.visible){g.fillStyle=c.k?'#ff8a86':'#c8d490';g.fillRect((c.x-yo.x)*S-4,(c.z-yo.z)*S-4,8,8)}
  for(const a of actores.values()){if(a===yo||a.muerto)continue;const e=rival(yo,a);if(e&&t-a.visto>2)continue;let x=(a.x-yo.x)*S,z=(a.z-yo.z)*S;const l=Math.hypot(x,z);if(l>106){x*=106/l;z*=106/l}g.fillStyle=e?'#ff3b3b':'#f4ebdc';g.beginPath();g.arc(x,z,8,0,7);g.fill()}
  g.restore();g.fillStyle='#f4ebdc';g.beginPath();g.moveTo(C,C-11);g.lineTo(C+8,C+9);g.lineTo(C-8,C+9);g.fill()}

// ---------- menús
const boton=(t,f,c='btn')=>{const b=el('button',c,t);b.onclick=()=>{son.despertar();son.clic(1500,.2);f(b)};return b};
function opciones(et,lista,k,fn){const d=el('div'),o=el('div','op');d.append(el('div','et',et),o);lista.forEach(([v,t])=>{const b=el('button','',t);b.setAttribute('aria-pressed',AJ[k]===v);b.onclick=()=>{AJ[k]=v;guardar();for(const q of o.children)q.setAttribute('aria-pressed',q===b);son.despertar();son.clic(1500,.2);fn?.(v)};o.append(b)});return d}
function menu(msg){
  const d=$('#menu').firstElementChild;d.textContent='';const n=el('input');n.type='text';n.id='nombre';n.maxLength=14;n.value=AJ.nombre;n.placeholder='Tu nombre';n.setAttribute('aria-label','Tu nombre');n.onchange=()=>{AJ.nombre=n.value.trim();guardar();medir()};n.onblur=()=>medir();
  const h=el('h1','','Mesavs');d.append(h);if(msg){const p=el('p','',msg);p.style.cssText='background:var(--rojo);padding:6px 10px;font-weight:700';d.append(p)}
  const f=el('div','fila'),f2=el('div','fila');f.append(boton('Jugar online',()=>online(),'btn p'),boton('Contra bots',()=>solo()));f2.append(boton('Ajustes',()=>ajustes()));if(red.enClaude()){const s=document.createElement('claude-share');const b=el('button','btn','Invitar');b.style.minHeight='46px';s.append(b);s.hidden=true;f2.append(s)}
  d.append(n,opciones('Arma principal',PRINCIPALES.map(i=>[i,ARMAS[i].n]),'arma',()=>{}),f,f2);$('#menu').hidden=false;$('#caja').hidden=true}
function caja(t,...c){const d=$('#caja').firstElementChild;d.textContent='';if(t)d.append(el('h2','',t));d.append(...c);$('#caja').hidden=false}
const reglas=(on)=>{const d=el('div','dos');d.append(opciones('Modo',on?[[0,'Todos contra todos'],[1,'Juntos contra bots']]:[[0,'Todos contra todos'],[1,'Vos contra ellos']],'modo'),opciones('Bots',[[0,'0'],[1,'1'],[2,'2'],[3,'3'],[4,'4'],[5,'5'],[6,'6']],'bots'),opciones('Dificultad',[[0,'Fácil'],[1,'Normal'],[2,'Difícil']],'dif'),opciones('Gana con',[[10,'10'],[15,'15'],[25,'25'],[40,'40']],'meta'));return d};
const op=(x={})=>({md:AJ.modo,lim:AJ.meta,nb:AJ.modo===1?Math.max(1,AJ.bots):AJ.bots,dif:AJ.dif,anfi:true,...x});
function solo(){const f=el('div','fila');f.append(boton('Volver',()=>$('#caja').hidden=true),boton('Empezar',()=>empezar(op({nb:Math.max(1,AJ.bots)})),'btn p'));caja('Contra bots',reglas(false),f)}
let salasV=[];
function online(){
  const es=el('p');es.setAttribute('role','status');const c=el('input');c.type='text';c.id='codigo';c.maxLength=4;c.placeholder='Código de 4 letras';c.autocapitalize='characters';c.autocomplete='off';c.setAttribute('aria-label','Código de la sala');c.oninput=()=>c.value=c.value.toUpperCase().replace(/[^A-Z]/g,'');c.style.flex='1';
  let ocupado=false;const entra=async(cod,an)=>{if(ocupado)return;if(cod.length!==4){es.textContent='El código son 4 letras.';return}ocupado=true;es.textContent=an?'Creando la sala…':'Entrando a '+cod+'…';
    try{let r;const cola=[];r=await red.conectar(cod,an,AJ.nombre||'Jugador',{estado:e=>conex?recibir(e):cola.push(e),seFue:id=>{const era=pares.get(id)?.an;seFue(id);if(era&&!anfi)salir('La partida se cerró.')},corte:m=>salir(m)});
      if(!an){const t0=ahora();while(!cola.some(e=>e.m)&&ahora()-t0<9)await new Promise(q=>setTimeout(q,150));const m=cola.find(e=>e.m)?.m;if(!m){r.salir();throw Error('No hay ninguna partida con ese código.')}conex=r;empezar({md:m.md?1:0,lim:m.lim|0,nb:m.nb|0,dif:m.dif|0,anfi:false,cod})}
      else{conex=r;empezar(op({cod}))}}catch(e){conex=null;es.textContent=e.message||'No se pudo conectar.'}ocupado=false};
  const un=el('div','fila');un.append(c,boton('Entrar',()=>entra(c.value,false)));const li=el('div','fila');const pinta=()=>{li.textContent='';for(const s of salasV)li.append(boton('Entrar a la de '+(s.n||'Jugador'),()=>entra(s.c,false),'btn p'))};pinta();pintaSalas=pinta;
  const f=el('div','fila');f.append(boton('Volver',()=>{pintaSalas=null;$('#caja').hidden=true}),boton('Crear sala',()=>entra(red.codigo(),true),'btn p'));
  caja('Jugar online',li,un,reglas(true),es,f)}
let pintaSalas=null;
function rango(et,k,a,b,s,fn){const d=el('div'),l=el('label','',et),i=el('input');i.type='range';i.id='r-'+k;l.htmlFor=i.id;i.min=a;i.max=b;i.step=s;i.value=AJ[k];i.oninput=()=>{AJ[k]=+i.value;guardar();fn?.()};d.append(l,i);return d}
const ajustesD=()=>{const d=el('div','dos');d.append(rango('Sensibilidad para mirar','sens',.3,2.5,.05),rango('Volumen','vol',0,1,.05,()=>son.volumen(AJ.vol)),opciones('Gráficos',[[0,'Livianos'],[1,'Normales'],[2,'Altos']],'cal',calidad),opciones('Cámara',[[0,'Primera persona'],[1,'Tercera persona']],'tercera'),opciones('Ayuda para apuntar',[[1,'Sí'],[0,'No']],'ayuda'));return d};
function ajustes(){const f=el('div','fila');f.append(boton('Listo',()=>$('#caja').hidden=true,'btn p'));caja('Ajustes',ajustesD(),el('p','','Con teclado: WASD, espacio, C, R, G, Q y V. También anda con mando.'),f)}
function abrirPausa(){if(!jugando||pausa)return;pausa=true;ent.fuego=false;ent.mx=ent.my=0;try{document.exitPointerLock?.()}catch{}const f=el('div','fila');f.append(boton('Salir',()=>salir()),boton('Seguir',cerrarPausa,'btn p'));caja(conex?'Sala '+conex.cod:'Pausa',opciones('Arma para la próxima vida',PRINCIPALES.map(i=>[i,ARMAS[i].n]),'arma'),ajustesD(),f)}
function cerrarPausa(){pausa=false;$('#caja').hidden=true;if(!tactil)try{capa.requestPointerLock()?.catch?.(()=>{})}catch{}}

// ---------- bucle
let maniqui,ant=performance.now(),sombraN=0,pubT=0,fpsT=0,fpsN=0,lento=0;
function interpola(a,dt){const b=a.buf;if(!b.length)return;const t=ahora()-.11;while(b.length>2&&b[1][0]<=t)b.shift();const p=b[0],q=b[1]||p,k=q===p?0:lim((t-p[0])/(q[0]-p[0]||1),0,1.25),m=i=>p[i]+(q[i]-p[i])*k;a.x=m(1);a.y=m(2);a.z=m(3);a.yaw=p[4]+Math.atan2(Math.sin(q[4]-p[4]),Math.cos(q[4]-p[4]))*k;a.pitch=m(5);a.v.x=q[6];a.v.z=q[7]}
const pasoDe=(a,dt)=>{const v=Math.hypot(a.v.x,a.v.z);if(!a.piso||a.muerto||v<1)return;a.pasos+=v*dt;if(a.pasos>2){a.pasos=0;if(!a.ag)son.paso(a===yo?null:a,a===yo?.07:.22)}};
function cuadro(){
  requestAnimationFrame(cuadro);const n=performance.now();let dt=Math.min(.1,(n-ant)/1000);ant=n;const t=ahora();
  let conBrazos=false;
  if(jugando){
    const quieto=pausa&&!conex;
    if(!quieto){jugador(dt,t);for(const a of[...actores.values()]){if(a===yo)continue;if(a.mio){if(a.muerto){if(t-a.tm>3.2&&partida.st==='j')aparecer(a)}else if(partida.st==='j'){pensar(a,dt,t);if(t>a.tCura&&a.hp<100)a.hp=Math.min(100,a.hp+10*dt)}}else interpola(a,dt);pasoDe(a,dt)}pasoDe(yo,dt);granadas(dt);agarrarCajas(t);arbitro(dt);efectos(dt)}
    conBrazos=camaraJuego(dt);son.oido.x=cam.position.x;son.oido.y=cam.position.y;son.oido.z=cam.position.z;son.oido.yaw=yo.yaw;
    for(const a of actores.values()){if(a===yo&&!a.s.raiz.visible)continue;a.s.poner({x:a.x,y:a.y,z:a.z,yaw:a.yaw,pitch:a.pitch,vx:a.v.x,vz:a.v.z,ag:a.ag,piso:a.piso,arma:a.arma,rec:a.rec?Math.sin(a.rec*Math.PI):0,muerto:a.muerto},quieto?0:dt)}
    if(conBrazos&&!quieto)verBrazos(dt);hud(quieto?0:dt,t);
    if(conex&&(pubT-=dt)<=0){pubT=.05;publicar()}
    if(conex)for(const[id,p]of pares)if(t-p.t>8)seFue(id),!anfi&&p.an&&salir('Se perdió la conexión con la partida.');
  }else if(maniqui){ // menú: la mesa de fondo con tu soldado
    const k=t*.12;maniqui.raiz.visible=true;maniqui.poner({x:-19.75,y:0,z:-9.5,yaw:-.25+Math.sin(k*3)*.3,pitch:0,vx:0,vz:0,ag:0,piso:1,arma:AJ.arma,rec:0},dt);if(cam.fov!==40){cam.fov=40;cam.updateProjectionMatrix()}cam.position.set(-20.6+Math.sin(k)*.2,1.35,-12.9);cam.lookAt(-18.2,1.25,-9)}
  if(maniqui&&jugando)maniqui.raiz.visible=false;
  if(AJ.cal>0||sombraN%3===0)R.shadowMap.needsUpdate=true;sombraN++;
  R.clear();R.render(E,cam);if(conBrazos){R.clearDepth();R.render(EV,camV)}
  // si el teléfono no llega, baja la resolución solo
  fpsN++;fpsT+=dt;if(fpsT>2){const f=fpsN/fpsT;M.fps=f;fpsN=fpsT=0;if(jugando&&f<33&&pr>.6){if(++lento>1){pr=Math.max(.6,pr*.85);lento=0;medir(1);R.clear();R.render(E,cam);if(conBrazos){R.clearDepth();R.render(EV,camV)}}}else lento=0}
}
const M=window.mesavs={actores,get yo(){return yo},get partida(){return partida},AJ,ent,mira,fps:0,get conex(){return conex},cam,R};
addEventListener('pagehide',()=>conex?.salir());

(async()=>{
  await avance(15);mundo=armarMundo(E,R,archivo);await avance(45,'Formando la tropa…');
  const pm=new T.PMREMGenerator(R),env=pm.fromScene(new RoomEnvironment(),.04).texture;E.environment=EV.environment=env;E.environmentIntensity=.42;EV.environmentIntensity=.7;
  await cargar(archivo);await avance(75,'Cargando los fierros…');armarCajas();
  brazos=new Soldado(0xa4b383,true);EV.add(brazos.raiz);llama=new T.Sprite(new T.SpriteMaterial({map:llamaT,transparent:true,blending:T.AdditiveBlending,depthTest:false}));llama.scale.setScalar(.26);llama.visible=false;llama.t=0;EV.add(llama);
  maniqui=new Soldado(0xa4b383);E.add(maniqui.raiz);calidad();cam.position.set(0,40,40);cam.lookAt(0,0,0);R.compile(E,cam);R.compile(EV,camV);await avance(100);
  menu();cuadro();$('#carga').hidden=true;M.listo=true;
  red.mirarSalas(l=>{l=l||[];if(JSON.stringify(l)===JSON.stringify(salasV))return;salasV=l;pintaSalas?.()}).catch(()=>{});
})().catch(e=>{console.error(e);$('#cargaT').textContent='No se pudo cargar: '+e.message});
