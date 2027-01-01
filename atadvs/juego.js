// Atadvs: dos atados a una bola de hierro, subiendo de la mesa a la lámpara.
import * as T from 'three';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {armarMundo,lienzo} from './mundo.js';
import {formas,mover,moverPlataformas,llevar,piso,borde,despeje} from './fisica.js';
import {torre,colgados,banderas,META,ruta} from './nivel.js';
import {cargar,Persona} from './personaje.js';
import * as red from './red.js';
import * as son from './sonido.js';
const $=s=>document.querySelector(s),archivo=n=>new URL(n,import.meta.url).href,lim=T.MathUtils.clamp,ahora=()=>performance.now()/1000;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const AJ={nombre:'',sens:1,vol:.8,cal:1,red:1,mejor:0,mejor2:0};try{Object.assign(AJ,JSON.parse(localStorage.getItem('atadvs')||'{}'))}catch{}
const guardar=()=>{try{localStorage.setItem('atadvs',JSON.stringify(AJ))}catch{}};son.vol.v=AJ.vol;
const avance=(p,t)=>{$('#cargaB').style.width=p+'%';if(t)$('#cargaT').textContent=t;return new Promise(r=>setTimeout(r,20))};
const cm=y=>Math.max(0,Math.round(y/.73));const reloj=s=>(s/60|0)+':'+String(s%60|0).padStart(2,'0');

// ---------- render
const R=new T.WebGLRenderer({canvas:$('#vista'),antialias:true,powerPreference:'high-performance'});R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.08;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const E=new T.Scene();E.fog=new T.Fog(0x8a6a50,55,360);E.background=new T.Color(0x3a261b);const cam=new T.PerspectiveCamera(58,2,.08,520);
const sol=new T.DirectionalLight(0xffdcae,2.5);sol.position.set(-34,98,30);sol.castShadow=true;sol.shadow.normalBias=.04;sol.shadow.bias=-.0005;Object.assign(sol.shadow.camera,{left:-40,right:40,top:44,bottom:-36,near:20,far:170});sol.shadow.camera.updateProjectionMatrix();E.add(sol,new T.HemisphereLight(0xffe7cc,0x5b3b28,.9));
const luzM=new T.PointLight(0xffc888,160,40,1.6);luzM.position.set(META.x,META.y-4,META.z);E.add(luzM);
let aW=800,aH=400,gira=false,pr=1,mundo;const CAL=[{px:.8,s:1024,n:false},{px:1.3,s:2048,n:true},{px:2,s:4096,n:true}];
function calidad(){const q=CAL[AJ.cal];pr=Math.min(q.px,devicePixelRatio||1);sol.shadow.mapSize.set(q.s,q.s);sol.shadow.map?.dispose();sol.shadow.map=null;if(mundo)mundo.nylon.visible=q.n;medir(1)}
function medir(f){const W=innerWidth,H=innerHeight;if(!f&&document.activeElement?.type==='text')return;gira=H>W;aW=gira?H:W;aH=gira?W:H;const s=$('#esc').style;s.width=aW+'px';s.height=aH+'px';s.transform=gira?`translateX(${W}px) rotate(90deg)`:'none';R.setPixelRatio(pr);R.setSize(aW,aH,false);cam.aspect=aW/aH;cam.updateProjectionMatrix();ponerBotones()}
addEventListener('resize',()=>medir());const punto=e=>gira?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];

// ---------- estado
const L0=3.2,RB=.46,miId=Math.random().toString(36).slice(2,7).padEnd(5,'x');
let conex=null,anfi=true,jugando=false,pausa=false,yo=null,otro=null,nivT=0,tiempo=0,caidas=0,cp=0,rs=0,gano=0,conRed=1,pido=0,cuenta=0,cuentaT=0;
const bola={x:0,y:0,z:0,v:{x:0,y:0,z:0},piso:false,suelo:null};
const nuevo=(n,t)=>({n,x:0,y:0,z:0,yaw:0,v:{x:0,y:0,z:0},piso:true,suelo:null,L:L0,fuerza:false,recoge:false,cuelga:false,trepa:null,per:new Persona(t),soga:null});
const ent={mx:0,my:0,lx:0,ly:0,salta:false,fuerza:false,recoge:false},vista={yaw:0,pitch:-.3};

// ---------- cadena
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),NL=48,esl=new T.InstancedMesh((()=>{const g=new T.TorusGeometry(.075,.022,6,12);g.scale(1,1.5,1);return g})(),new T.MeshStandardMaterial({color:0xaab0b6,metalness:1,roughness:.33}),NL);esl.castShadow=true;esl.frustumCulled=false;E.add(esl);
const hierro=new T.Group();{const m=new T.MeshStandardMaterial({color:0x2c2f33,metalness:.85,roughness:.42,bumpScale:.6,bumpMap:lienzo(256,128,g=>{g.fillStyle='#888';g.fillRect(0,0,256,128);for(let i=0;i<900;i++){const v=Math.random()*120+60|0;g.fillStyle=`rgba(${v},${v},${v},.5)`;g.beginPath();g.arc(Math.random()*256,Math.random()*128,Math.random()*3,0,7);g.fill()}},{color:false})});const b=new T.Mesh(new T.SphereGeometry(RB,32,24),m);b.castShadow=b.receiveShadow=true;hierro.add(b);for(const r of[0,Math.PI/2]){const t=new T.Mesh(new T.TorusGeometry(RB+.005,.035,8,36),m);t.rotation.y=r;b.add(t)}hierro.bola=b;E.add(hierro)}
class Soga{constructor(){this.n=Array.from({length:10},()=>({p:V(),a:V()}));this.ok=false}
  paso(a,b,L,dt){const N=this.n,k=N.length-1,d=L/k;if(!this.ok||N[0].p.distanceTo(a)>4){N.forEach((q,i)=>{q.p.copy(a).lerp(b,i/k);q.a.copy(q.p)});this.ok=true}for(const q of N){const x=q.p.x+(q.p.x-q.a.x)*.95,y=q.p.y+(q.p.y-q.a.y)*.95-18*dt*dt,z=q.p.z+(q.p.z-q.a.z)*.95;q.a.copy(q.p);q.p.set(x,y,z)}
    for(let t=0;t<14;t++){N[0].p.copy(a);N[k].p.copy(b);for(let i=0;i<k;i++){const A=N[i].p,B=N[i+1].p,l=A.distanceTo(B)||1e-3,f=(l-d)/l*.5;if(l>d){const x=(B.x-A.x)*f,y=(B.y-A.y)*f,z=(B.z-A.z)*f;A.x+=x;A.y+=y;A.z+=z;B.x-=x;B.y-=y;B.z-=z}}}
    for(let i=1;i<k;i++){const q=N[i].p,h=piso(q.x,q.z,q.y+.35,0)+.07;if(q.y<h){q.y=h;N[i].a.lerp(q,.4)}}N[0].p.copy(a);N[k].p.copy(b)}}
const mE=new T.Matrix4(),qE=new T.Quaternion(),qG=new T.Quaternion(),UP=V(0,1,0);
function dibujaSogas(L){let i=0;const M=NL/2;for(const s of L){const N=s.n,tr=[];let t=0;for(let k=0;k<9;k++){const l=N[k].p.distanceTo(N[k+1].p);tr.push(l);t+=l}const c=Math.min(M,Math.max(5,Math.round(t/.17)));for(let j=0;j<c;j++){let u=(j+.5)/c*t,k=0;while(k<8&&u>tr[k])u-=tr[k++];const p=N[k].p.clone().lerp(N[k+1].p,u/(tr[k]||1)),d=N[k+1].p.clone().sub(N[k].p).normalize();qE.setFromUnitVectors(UP,d).multiply(qG.setFromAxisAngle(UP,j%2*1.57));mE.compose(p,qE,V(1,Math.min(1.25,t/c/.17),1));esl.setMatrixAt(i++,mE)}}esl.count=i;esl.instanceMatrix.needsUpdate=true}

// ---------- física de los atados
const DT=1/120;
// por dónde dobla la cadena cuando el peso cuelga por debajo del borde donde estoy parado
function pivote(p,c){const f=p.suelo;if(!f||c.y>f.y1-.25||f.t==='s')return null;let x,z;if(f.t==='c'){const a=c.x-f.x,b=c.z-f.z,l=Math.hypot(a,b)||1;x=f.x+a/l*(f.r+RB+.05);z=f.z+b/l*(f.r+RB+.05)}else{const a=c.x-f.x,b=c.z-f.z,u=a*f.c-b*f.s,w=a*f.s+b*f.c,ex=f.hx+RB+.05,ez=f.hz+RB+.05;let U=lim(u,-ex,ex),W=lim(w,-ez,ez);if(Math.abs(U)<ex&&Math.abs(W)<ez){if(ex-Math.abs(U)<ez-Math.abs(W))U=Math.sign(U||1)*ex;else W=Math.sign(W||1)*ez}x=f.x+U*f.c+W*f.s;z=f.z-U*f.s+W*f.c}return{x,y:f.y1+.1,z}}
const cB=()=>({x:bola.x,y:bola.y+RB,z:bola.z});
// acerca la bola hasta que entre en la cadena de p; wp/wb reparten quién se mueve
function atar(p,v,wp,wb,L){
  let ax=p.x,ay=p.y+1,az=p.z,l0=L;const c=cB(),pv=p.piso?pivote(p,c):null;if(pv){l0=Math.max(.05,L-Math.hypot(pv.x-ax,pv.y-ay,pv.z-az));ax=pv.x;ay=pv.y;az=pv.z}
  const dx=c.x-ax,dy=c.y-ay,dz=c.z-az,l=Math.hypot(dx,dy,dz)||1e-3,ex=l-l0;if(ex<=0)return 0;const nx=dx/l,ny=dy/l,nz=dz/l,w=wp+wb;if(w<=0)return ex;
  const k=Math.min(ex,.12)/w;if(wb){bola.x-=nx*k*wb;bola.y-=ny*k*wb;bola.z-=nz*k*wb}if(wp&&!pv){p.x+=nx*k*wp;p.y+=ny*k*wp;p.z+=nz*k*wp}
  const b=bola.v,vr=(b.x-(pv?0:v.x))*nx+(b.y-(pv?0:v.y))*ny+(b.z-(pv?0:v.z))*nz;if(vr>0){const j=vr/w;if(wb){b.x-=nx*j*wb;b.y-=ny*j*wb;b.z-=nz*j*wb}if(wp&&!pv){v.x+=nx*j*wp;v.y+=ny*j*wp;v.z+=nz*j*wp}}
  return ex}
let tenso=0,clinT=0;
function paso(dt){
  nivT+=dt;moverPlataformas(nivT);llevar(yo);if(anfi)llevar(bola);
  const a=yo,v=a.v,c=cB(),dB=Math.hypot(c.x-a.x,c.y-a.y-1,c.z-a.z),ti=dB>a.L-.1;
  const pesa=a.piso&&!bola.piso&&c.y<a.y+.3,carga=otro?.cuelga&&pesa;
  const fx=ent.mx,fz=ent.my,C=Math.cos(vista.yaw),S=Math.sin(vista.yaw),wx=fx*C+fz*S,wz=-fx*S+fz*C,wl=Math.hypot(wx,wz);
  a.fuerza=ent.fuerza||(ent.recoge&&a.piso);a.recoge=ent.recoge;
  if(a.trepa){const q=a.trepa;q.t+=dt/.36;if(q.f?.mov){q.b.x+=q.f.dx;q.b.y+=q.f.dy;q.b.z+=q.f.dz}const k=Math.min(1,q.t),u=Math.min(1,k*1.6),w=Math.max(0,k*1.8-.8);a.x=q.a.x+(q.b.x-q.a.x)*w;a.z=q.a.z+(q.b.z-q.a.z)*w;a.y=q.a.y+(q.b.y-q.a.y)*u;v.x=v.y=v.z=0;if(k>=1){a.trepa=null;a.piso=true;a.y=piso(a.x,a.z,a.y+.1)}}
  else{
    if(a.piso){const sp=a.fuerza?0:carga?2.3:pesa?3.4:5.1,k=Math.min(1,dt*13);v.x+=(wx*sp-v.x)*k;v.z+=(wz*sp-v.z)*k;
      if(pesa&&!a.fuerza){const dx=c.x-a.x,dz=c.z-a.z,l=Math.hypot(dx,dz)||1,g=(carga?25:7)*dt;v.x+=dx/l*g;v.z+=dz/l*g}}
    else{const k=a.cuelga?6.5:Math.max(0,13-2.2*Math.max(0,(v.x*wx+v.z*wz)));v.x+=wx*k*dt;v.z+=wz*k*dt;if(a.cuelga){const r=Math.exp(-dt*.45);v.x*=r;v.z*=r}}
    if(wl>.1)a.yaw=Math.atan2(-wx,-wz);else if(a.fuerza&&dB>1)a.yaw=Math.atan2(-(c.x-a.x),-(c.z-a.z));
    clinT-=dt;if(ent.salta){ent.salta=false;if(a.piso||a.coy>0){v.y=carga?5:7.2;a.piso=false;a.coy=0;son.paso(null,.14)}else if(a.cuelga&&a.L<1.5&&clinT<0&&otro?.piso){v.y=7.6;clinT=1;son.paso(null,.14)}else a.pide=.12}
    if(a.pide>0){a.pide-=dt;if(a.piso){v.y=7.2;a.piso=false;a.pide=0;son.paso(null,.14)}}
    const vy=v.y,es=a.piso;mover(a,v,dt,a.piso&&a.fuerza?1.5:1.78);a.coy=a.piso?.09:Math.max(0,(a.coy||0)-dt);if(a.piso&&!es&&vy<-5)son.paso(null,Math.min(.5,-vy/24));
    if(!a.piso&&v.y<4.2&&wl>.3){const b=borde(a,wx/wl,wz/wl);if(b)a.trepa={t:0,a:{x:a.x,y:a.y,z:a.z},b:{x:b.x,y:b.y,z:b.z},f:b.f}}
  }
  // largo de mi cadena: recoger la acorta, soltar la estira
  if(a.recoge)a.L=Math.max(.75,a.L-(a.cuelga?1.35:carga?1.1:1.9)*dt);else if(a.piso)a.L=Math.min(L0,a.L+4*dt);
  if(anfi){const r=bola.piso?Math.exp(-dt*3.5):1;bola.v.x*=r;bola.v.z*=r;const vy=bola.v.y,es=bola.piso;mover(bola,bola.v,dt,RB*2,RB);if(bola.piso&&!es&&vy<-3)son.golpeBola(bola,Math.min(1,-vy/16));if(bola.y<-50&&!otro){bola.y=-50;bola.v.y=0}}
  let ex=0;const wA=a.trepa||(a.piso&&a.fuerza)?0:a.piso?.0006:.0125,wb=anfi?.04:0;
  for(let i=0;i<3;i++){ // la cadena del otro primero, la mía después
    if(anfi&&otro){const q=otro;atar(q,q.v,0,q.piso?.04:.026,q.L)}
    ex=atar(a,v,anfi?wA:(a.piso?0:.0125),wb,a.L)}
  if(ex>.12&&a.piso&&!a.trepa){const dx=c.x-a.x,dz=c.z-a.z,l=Math.hypot(dx,dz)||1,f=v.x*dx/l+v.z*dz/l;if(f<0&&l>.3){v.x-=dx/l*f;v.z-=dz/l*f}if(!a.fuerza){a.x+=dx/l*Math.min(.02,ex*.03);a.z+=dz/l*Math.min(.02,ex*.03)}}
  a.cuelga=!a.piso&&!a.trepa&&ti&&c.y>a.y+.9;if(ti&&!tenso&&dB>1)son.cadena(Math.min(1,Math.hypot(v.x,v.y,v.z)/8));tenso=ti?1:0;
}

// ---------- banderines, caída y llegada
function volver(){const b=banderas[conRed?cp:0],s=anfi?-.75:.75,g=Math.atan2(b.z,b.x);const a=yo,h=puestos(b);a.x=h.x+s*h.ux;a.z=h.z+s*h.uz;a.y=b.y+.05;a.v={x:0,y:0,z:0};a.trepa=null;a.cuelga=false;a.L=L0;a.piso=true;a.suelo=null;piso(a.x,a.z,a.y);if(a.soga)a.soga.ok=false;if(anfi){bola.x=h.x;bola.z=h.z;bola.y=b.y+.1;bola.v={x:0,y:0,z:0};bola.suelo=null}vista.yaw=[1.9,-2.5,2.6,.05,-2.2][banderas.indexOf(b)]??0;vista.pitch=-.22}
const CEN=[[4.9,-4.3],[.5,-9],[9.6,6.9],[-13.4,6.1],[7.4,-4.9]];function puestos(b){const[x,z]=CEN[banderas.indexOf(b)];return{x,z,ux:.8,uz:.6}}
function arbitro(dt){if(!gano)tiempo+=dt;
  if(anfi){const q=[yo,otro].filter(Boolean);for(let i=cp+1;i<banderas.length;i++){const b=banderas[i],[x,z]=CEN[i];if(q.some(p=>p.piso&&Math.abs(p.y-b.y)<.5&&Math.hypot(p.x-x,p.z-z)<4)){cp=i;bandera(i)}}
    if(!gano&&q.every(p=>p.piso&&p.y>META.y-.2&&Math.hypot(p.x-META.x,p.z-META.z)<4.3)&&(!conex||otro)){gano=Math.max(1,tiempo|0);ganaron()}}
  const ba=conRed?banderas[cp]:banderas[0];if(yo.y<-22||(conRed&&yo.piso&&yo.y<ba.y-5)){yo.cae=(yo.cae||0)+dt;if(yo.cae>(yo.y<-22?.1:1)){yo.cae=0;reinicio()}}else yo.cae=0}
function reinicio(){if(anfi){rs++;caidas++;volver()}else{if(pidoT>ahora())return;pidoT=ahora()+1.5;pido++}}let pidoT=0;
function bandera(i){const t=banderas[i].tela.material;if(t.hecho)return;t.hecho=1;t.color.set(0xc3121c);aviso(banderas[i].n,conRed?'Si se caen, vuelven acá':cm(banderas[i].y)+' cm',2.2);son.logro()}
function ganaron(){const k=conex?'mejor2':'mejor',rec=!AJ[k]||gano<AJ[k];if(rec){AJ[k]=gano;guardar()}son.logro();setTimeout(son.logro,350);const f=el('div','fila');f.append(boton('Salir',()=>salir()));if(anfi)f.append(boton('Otra vez',()=>{otraVez();$('#caja').hidden=true;pausa=false},'btn p'));pausa=!conex;caja(conex?'Llegaron a la lámpara':'Llegaste a la lámpara',el('p','grande',reloj(gano)),el('p','',(caidas===1?'1 caída':caidas+' caídas')+(rec?'. Es tu mejor tiempo.':'. Tu mejor tiempo es '+reloj(AJ[k])+'.')),f)}
function otraVez(){tiempo=0;caidas=0;gano=0;cp=0;rs++;for(const b of banderas){b.tela.material.hecho=0;b.tela.material.color.set(0x8f8a80)}volver()}

// ---------- red
const r2=x=>+x.toFixed(2),nn=(x,a=-999,b=999)=>Number.isFinite(x)?lim(x,a,b):0;
function publicar(){const a=yo,e={i:miId,n:a.n,p:[r2(a.x),r2(a.y),r2(a.z),r2(a.yaw),r2(a.v.x),r2(a.v.y),r2(a.v.z),r2(a.L),(a.piso?1:0)|(a.fuerza?2:0)|(a.cuelga?4:0)|(a.recoge?8:0)|(a.trepa?16:0)],c:cuenta,q:pido};if(anfi){const b=bola;e.b=[r2(b.x),r2(b.y),r2(b.z),r2(b.v.x),r2(b.v.y),r2(b.v.z),b.piso?1:0];e.m={t:+nivT.toFixed(3),s:tiempo|0,cp,rs,c:caidas,g:gano,r:conRed}}conex.publicar(e)}
let par=null,ultQ=0,ultC=0,ultRs=0,bolaR=null;
function recibir(e){if(!jugando||typeof e.i!=='string'||e.i===miId||!Array.isArray(e.p))return;if(par&&par!==e.i)return;
  if(!otro){par=e.i;otro=nuevo(String(e.n||'?').slice(0,14),anfi?0xd07a58:0xa4b383);E.add(otro.per.raiz);ultQ=e.q|0;ultC=e.c|0;otro.x=nn(e.p[0]);otro.y=nn(e.p[1]);otro.z=nn(e.p[2]);aviso('Están atados','Suban juntos hasta la lámpara',3.5);if(anfi){rs++;volver()}son.cadena(1)}
  const o=otro,p=e.p;o.r=[nn(p[0]),nn(p[1]),nn(p[2]),nn(p[4],-40,40),nn(p[5],-40,40),nn(p[6],-40,40)];o.tr=ahora();o.yaw=nn(p[3]);o.L=nn(p[7],.5,L0);const f=p[8]|0;o.piso=!!(f&1);o.fuerza=!!(f&2);o.cuelga=!!(f&4);o.recoge=!!(f&8);o.trepa=f&16?1:null;
  if((e.c|0)!==ultC){ultC=e.c|0;cuentaT=ahora()}
  if(anfi){if((e.q|0)!==ultQ){ultQ=e.q|0;reinicio()}}
  else if(e.m&&Array.isArray(e.b)){bolaR=[...e.b.slice(0,6).map(x=>nn(x)),ahora()];bola.piso=!!e.b[6];const m=e.m,d=nn(m.t,0,1e6)+.04-nivT;nivT+=Math.abs(d)>.4?d:d*.08;tiempo=nn(m.s,0,1e6);caidas=m.c|0;conRed=m.r?1:0;const c=lim(m.cp|0,0,banderas.length-1);if(c>cp)for(let i=cp+1;i<=c;i++)bandera(i);if(c<cp)for(const b of banderas){b.tela.material.hecho=0;b.tela.material.color.set(0x8f8a80)}cp=c;if((m.rs|0)!==ultRs){ultRs=m.rs|0;bola.x=bolaR[0];bola.y=bolaR[1];bola.z=bolaR[2];volver()}if(m.g&&!gano){gano=m.g|0;ganaron()}else if(!m.g&&gano){gano=0;$('#caja').hidden=true;pausa=false}}}
function predecir(dt){const k=1-Math.exp(-dt*16);if(otro?.r){const r=otro.r,t=Math.min(.16,ahora()-otro.tr+.03),q=otro.piso||otro.trepa?0:9;const x=r[0]+r[3]*t,y=r[1]+r[4]*t-(otro.cuelga?0:q*t*t),z=r[2]+r[5]*t;if(Math.hypot(x-otro.x,y-otro.y,z-otro.z)>5){otro.x=x;otro.y=y;otro.z=z}otro.x+=(x-otro.x)*k;otro.y+=(y-otro.y)*k;otro.z+=(z-otro.z)*k;otro.v.x=r[3];otro.v.y=r[4];otro.v.z=r[5];otro.suelo=null;if(otro.piso){let m=null;for(const f of formas)if(f.t!=='s'&&Math.abs(f.y1-otro.y)<.35&&Math.hypot(f.x-otro.x,f.z-otro.z)<(f.r||Math.hypot(f.hx,f.hz))+.3)m=f;otro.suelo=m}}
  if(!anfi&&bolaR){const r=bolaR,t=Math.min(.16,ahora()-r[6]+.03),x=r[0]+r[3]*t,y=r[1]+r[4]*t,z=r[2]+r[5]*t,K=Math.hypot(x-bola.x,y-bola.y,z-bola.z)>5?1:k;bola.x+=(x-bola.x)*K;bola.y+=(y-bola.y)*K;bola.z+=(z-bola.z)*K;bola.v={x:r[3],y:r[4],z:r[5]}}}
function seFue(){if(!otro)return;aviso(otro.n+' se soltó','Podés seguir con la bola',3);E.remove(otro.per.raiz);otro=null;par=null;if(!anfi)salir('La partida se cerró.')}

// ---------- controles
const IC={salta:['<path d="M12 20V5M5 12l7-7 7 7"/>','Saltar'],fuerza:['<path d="M5 20h14M8 20v-5l-2-4 6-3 6 3-2 4v5M12 8V4"/>','Aguantar'],recoge:['<path d="M12 3v11M7 9l5 5 5-5M5 20h14" transform="rotate(180 12 12)"/>','Recoger'],cuenta:['<path d="M5 8l2-1.500v11M11 8a2.500 2.500 0 1 1 4 2L11 17h5M19 7h3l-2 4a2.500 2.500 0 1 1-1 5" transform="scale(.95)"/>','1, 2, ¡ya!'],volver:['<path d="M6 21V4h11l-3 4 3 4H6"/>','Banderín']};
const BT=[['salta',86,92,112],['fuerza',206,62,82],['recoge',200,158,74],['cuenta',72,206,62],['volver',146,234,52]],bt={};
for(const[id]of BT){const e=el('div','b');e.innerHTML=`<svg viewBox="0 0 24 24">${IC[id][0]}</svg><span>${IC[id][1]}</span>`;$('#bots').append(e);bt[id]={e}}
function ponerBotones(){const k=lim(aH/390,.8,1.25);for(const[id,r,b,s]of BT){const o=bt[id];o.x=aW-r*k;o.y=aH-b*k;o.s=s*k;o.e.style.cssText=`width:${o.s}px;height:${o.s}px;left:${o.x-o.s/2}px;top:${o.y-o.s/2}px;font-size:${Math.max(12,o.s*.155)}px`}paloIni()}
const palo={x:0,y:0,id:null};function paloIni(){palo.x=112;palo.y=aH-102;pinta(0,0)}function pinta(a,b){const p=$('#palo');p.style.left=palo.x+'px';p.style.top=palo.y+'px';p.firstChild.style.transform=`translate(${a*42}px,${b*42}px)`}
let tactil=matchMedia('(pointer:coarse)').matches;const dedos=new Map(),capa=$('#toque');const usarTactil=v=>{tactil=v;$('#bots').hidden=$('#palo').hidden=!v};
function contar(){if(ahora()-cuentaT<2.6)return;cuenta++;cuentaT=ahora()}
function accion(id,on){if(id==='salta'){if(on)ent.salta=true}else if(id==='fuerza')ent.fuerza=on;else if(id==='recoge')ent.recoge=on;else if(on&&id==='cuenta')contar();else if(on&&id==='volver')pedirVolver()}
function pedirVolver(){if(!conRed){aviso('Sin banderines no hay vuelta atrás','',1.6);return}reinicio()}
capa.addEventListener('pointerdown',e=>{e.preventDefault();son.despertar();if(e.pointerType==='mouse'){usarTactil(false);if(document.pointerLockElement!==capa)try{capa.requestPointerLock()?.catch?.(()=>{})}catch{};if(e.button===0)ent.fuerza=true;if(e.button===2)ent.recoge=true;dedos.set(e.pointerId,{r:'raton',p:punto(e)});return}
  if(!tactil)usarTactil(true);try{capa.setPointerCapture(e.pointerId)}catch{}const[x,y]=punto(e);let b=null,bd=1;for(const k in bt){const o=bt[k],d=Math.hypot(x-o.x,y-o.y)/(o.s*.56);if(d<bd){bd=d;b=k}}
  if(b){bt[b].e.classList.add('on');accion(b,true);dedos.set(e.pointerId,{r:b,p:[x,y]})}else if(x<aW*.42&&palo.id==null){palo.id=e.pointerId;palo.x=Math.max(66,x);palo.y=lim(y,66,aH-50);pinta(0,0);dedos.set(e.pointerId,{r:'palo'})}else dedos.set(e.pointerId,{r:'ver',p:[x,y]})});
capa.addEventListener('pointermove',e=>{const d=dedos.get(e.pointerId);if(!d)return;const[x,y]=punto(e);if(d.r==='palo'){let a=(x-palo.x)/42,b=(y-palo.y)/42;const l=Math.hypot(a,b);if(l>1){a/=l;b/=l}if(l<.14)a=b=0;ent.mx=a;ent.my=b;pinta(a,b)}else if(d.r==='ver'||(d.r==='raton'&&document.pointerLockElement!==capa)){ent.lx+=(x-d.p[0])*.0062;ent.ly+=(y-d.p[1])*.0062;d.p=[x,y]}});
const suelta=e=>{const d=dedos.get(e.pointerId);if(e.pointerType==='mouse'){ent.fuerza=ent.recoge=false}if(!d)return;dedos.delete(e.pointerId);if(d.r==='palo'){palo.id=null;ent.mx=ent.my=0;paloIni()}else if(bt[d.r]){bt[d.r].e.classList.remove('on');accion(d.r,false)}};for(const k of['pointerup','pointercancel','lostpointercapture'])capa.addEventListener(k,suelta);
addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('mousemove',e=>{if(document.pointerLockElement===capa){ent.lx+=e.movementX*.0025;ent.ly+=e.movementY*.0025}});
const tec={};addEventListener('keydown',e=>{if(!jugando||e.target.tagName==='INPUT')return;if(e.code==='Escape'){pausa?cerrarPausa():abrirPausa();return}if(pausa||e.repeat)return;usarTactil(false);tec[e.code]=1;if(e.code==='Space'){ent.salta=true;e.preventDefault()}if(e.code==='KeyT')contar();if(e.code==='KeyB')pedirVolver();if(e.code==='ShiftLeft')ent.fuerza=true;if(e.code==='KeyE')ent.recoge=true});addEventListener('keyup',e=>{delete tec[e.code];if(e.code==='ShiftLeft')ent.fuerza=false;if(e.code==='KeyE')ent.recoge=false});addEventListener('blur',()=>{for(const k in tec)delete tec[k];ent.fuerza=ent.recoge=false});
const ga={};function mando(dt){let g;try{g=[...navigator.getGamepads?.()||[]].find(x=>x?.connected)}catch{}if(!g)return null;const z=v=>Math.abs(v)<.16?0:v,b=i=>!!g.buttons[i]?.pressed||(g.buttons[i]?.value||0)>.4,x=[0,1,2,3].map(i=>z(g.axes[i]||0));if(!ga.on&&(x.some(Boolean)||g.buttons.some(q=>q.pressed))){ga.on=1;usarTactil(false);son.despertar()}const t=(i,f)=>{const p=b(i);if(p!==!!ga[i])f(p);ga[i]=p};if(!jugando||pausa)return null;t(0,p=>p&&(ent.salta=true));t(7,p=>ent.fuerza=p);t(6,p=>ent.recoge=p);t(3,p=>p&&contar());t(1,p=>p&&pedirVolver());t(9,p=>p&&abrirPausa());ent.lx+=x[2]*2.8*dt;ent.ly+=x[3]*1.9*dt;return[x[0],x[1]]}
function leer(dt){const m=mando(dt);if(!tactil||m){let x=0,y=0;if(tec.KeyA||tec.ArrowLeft)x--;if(tec.KeyD||tec.ArrowRight)x++;if(tec.KeyW||tec.ArrowUp)y--;if(tec.KeyS||tec.ArrowDown)y++;const l=Math.hypot(x,y)||1;if(m&&(m[0]||m[1])){x=m[0];y=m[1]}else{x/=l;y/=l}if(!tactil){ent.mx=x;ent.my=y}}vista.yaw-=ent.lx*AJ.sens;vista.pitch=lim(vista.pitch-ent.ly*AJ.sens,-1.25,.75);ent.lx=ent.ly=0}

// ---------- partida e interfaz
function empezar(o){limpiar();anfi=o.anfi;conRed=o.red;jugando=true;pausa=false;nivT=0;tiempo=caidas=cp=rs=gano=pido=cuenta=0;ultRs=-1;cuentaT=-9;yo=nuevo(AJ.nombre||'Jugador',anfi?0xa4b383:0xd07a58);E.add(yo.per.raiz);for(const b of banderas){b.tela.material.hecho=0;b.tela.material.color.set(0x8f8a80)}volver();$('#menu').hidden=$('#caja').hidden=true;$('#hud').hidden=false;usarTactil(tactil);son.despertar();pantalla();if(!conex)aviso('Subí hasta la lámpara','La bola pesa y te tira',3.5)}
function limpiar(){for(const p of[yo,otro])if(p)E.remove(p.per.raiz);yo=otro=null;par=null;bolaR=null}
function salir(m){conex?.salir();conex=null;jugando=pausa=false;limpiar();$('#hud').hidden=$('#caja').hidden=true;try{document.exitPointerLock?.()}catch{}menu(m)}
async function pantalla(){if(!tactil)return;try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen({navigationUI:'hide'});await screen.orientation.lock('landscape')}catch{}}
$('#bFull').onclick=()=>document.fullscreenElement?document.exitFullscreen():pantalla();$('#bPausa').onclick=abrirPausa;
let avT=0;function aviso(a,b='',s=2){const e=$('#aviso');e.textContent=a;if(b)e.append(el('small','',b));avT=ahora()+s}
const TOPE=META.y;const mY=el('b','yo'),mO=el('b','ot');$('#alto').append(mY,mO);
let hT=0,ulC=0;function hud(dt,t){const c=t-cuentaT,n=c<.7?1:c<1.4?2:c<2.3?3:0;if(n!==ulC){ulC=n;$('#cuenta').textContent=['','1','2','¡Ya!'][n];if(n)son.bip(n)}
  if(t>avT)$('#aviso').textContent='';if((hT-=dt)>0)return;hT=.1;$('#altura').textContent=cm(yo.y)+' cm';$('#reloj').textContent=reloj(tiempo);mY.style.bottom=lim(yo.y/TOPE*100,0,100)+'%';mO.hidden=!otro;if(otro)mO.style.bottom=lim(otro.y/TOPE*100,0,100)+'%';banderas.forEach((b,i)=>b.marca.className=i<=cp?'ok':'');
  let s='';if(yo.cuelga)s=otro?'Estás colgado: mantené Recoger para trepar':'Estás colgado';else if(otro?.cuelga&&yo.piso)s=yo.fuerza?'Lo tenés':'¡Aguantá, está colgado!';$('#estado').textContent=s;$('#estado').className=s.startsWith('¡')?'urg':'';
  if(conex&&!otro&&t>avT)aviso('Sala '+conex.cod,'Esperando al otro',.4)}
const boton=(t,f,c='btn')=>{const b=el('button',c,t);b.onclick=()=>{son.despertar();son.clic(1500,.2);f()};return b};
function opciones(et,L,k,fn){const d=el('div'),o=el('div','op');d.append(el('div','et',et),o);for(const[v,t]of L){const b=el('button','',t);b.setAttribute('aria-pressed',AJ[k]===v);b.onclick=()=>{AJ[k]=v;guardar();for(const q of o.children)q.setAttribute('aria-pressed',q===b);fn?.()};o.append(b)}return d}
function rango(et,k,a,b,s,fn){const d=el('div'),l=el('label','',et),i=el('input');i.type='range';i.id='r-'+k;l.htmlFor=i.id;i.min=a;i.max=b;i.step=s;i.value=AJ[k];i.oninput=()=>{AJ[k]=+i.value;guardar();fn?.()};d.append(l,i);return d}
const optRed=()=>opciones('Si se caen',[[1,'Vuelven al banderín'],[0,'Sin banderines, a lo que salga']],'red');
function menu(msg){const d=$('#menu').firstElementChild;d.textContent='';const n=el('input');n.type='text';n.id='nombre';n.maxLength=14;n.value=AJ.nombre;n.placeholder='Tu nombre';n.setAttribute('aria-label','Tu nombre');n.onchange=()=>{AJ.nombre=n.value.trim();guardar()};n.onblur=()=>medir();d.append(el('h1','','Atadvs'),el('p','','Una cadena, una bola de hierro y 62 centímetros hasta la lámpara.'));if(msg)d.append(el('p','msg',msg));const f=el('div','fila'),g=el('div','fila');f.append(boton('Jugar de a dos',online,'btn p'),boton('Solo con la bola',()=>empezar({anfi:true,red:AJ.red})));g.append(boton('Cómo se juega',ayuda),boton('Ajustes',ajustes));if(red.enClaude()){const s=document.createElement('claude-share');s.append(el('button','btn','Invitar'));s.hidden=true;g.append(s)}d.append(n,f,g);$('#menu').hidden=false;$('#caja').hidden=true}
function caja(t,...c){const d=$('#caja').firstElementChild;d.textContent='';if(t)d.append(el('h2','',t));d.append(...c);$('#caja').hidden=false}
function ayuda(){const u=el('div','dos');for(const[a,b]of[['Saltar','Si llegás justo a un borde, empujá hacia él y trepás solo.'],['Aguantar','Mantenelo apretado para clavarte en el lugar cuando el otro salta o se cae. Sin eso, te arrastra.'],['Recoger','Parado, tirás de la cadena y subís al que cuelga. Colgado, trepás por ella.'],['1, 2, ¡ya!','Cuenta en los dos celulares para saltar juntos.']]){const p=el('div');p.append(el('b','',a),el('p','',b));u.append(p)}const f=el('div','fila');f.append(boton('Listo',()=>$('#caja').hidden=true,'btn p'));caja('Cómo se juega',u,f)}
const aj=()=>{const d=el('div','dos');d.append(rango('Sensibilidad para mirar','sens',.3,2.5,.05),rango('Volumen','vol',0,1,.05,()=>son.volumen(AJ.vol)),opciones('Gráficos',[[0,'Livianos'],[1,'Normales'],[2,'Altos']],'cal',calidad));return d};
function ajustes(){const d=aj();d.append(optRed());const f=el('div','fila');f.append(boton('Listo',()=>$('#caja').hidden=true,'btn p'));caja('Ajustes',d,el('p','','Con teclado: WASD, espacio, shift para aguantar, E para recoger, T para contar y B para volver. También anda con mando.'),f)}
function abrirPausa(){if(!jugando||pausa)return;pausa=true;ent.mx=ent.my=0;ent.fuerza=ent.recoge=false;try{document.exitPointerLock?.()}catch{}const f=el('div','fila');f.append(boton('Salir',()=>salir()),boton('Seguir',cerrarPausa,'btn p'));caja(conex?'Sala '+conex.cod:'Pausa',aj(),f)}
function cerrarPausa(){pausa=false;$('#caja').hidden=true;if(!tactil)try{capa.requestPointerLock()?.catch?.(()=>{})}catch{}}
let salasV=[],pintaSalas=null;
function online(){const es=el('p');es.setAttribute('role','status');const c=el('input');c.type='text';c.id='codigo';c.maxLength=4;c.placeholder='Código de 4 letras';c.autocapitalize='characters';c.autocomplete='off';c.setAttribute('aria-label','Código de la sala');c.oninput=()=>c.value=c.value.toUpperCase().replace(/[^A-Z]/g,'');c.style.flex='1';let oc=false;
  const entra=async(cod,an)=>{if(oc)return;if(cod.length!==4){es.textContent='El código son 4 letras.';return}oc=true;es.textContent=an?'Creando la sala…':'Entrando a '+cod+'…';try{const cola=[],r=await red.conectar(cod,an,AJ.nombre||'Jugador',{estado:e=>conex?recibir(e):cola.push(e),seFue:()=>seFue(),corte:m=>salir(m)});if(!an){const t0=ahora();while(!cola.some(e=>e.m)&&ahora()-t0<9)await new Promise(q=>setTimeout(q,120));if(!cola.some(e=>e.m)){r.salir();throw Error('No hay ninguna partida con ese código.')}}conex=r;empezar({anfi:an,red:AJ.red});if(an)aviso('Sala '+r.cod,'Pasale este código al otro',5)}catch(e){conex=null;es.textContent=e.message||'No se pudo conectar.'}oc=false};
  const un=el('div','fila');un.append(c,boton('Entrar',()=>entra(c.value,false)));const li=el('div','fila');const pi=()=>{li.textContent='';for(const s of salasV)li.append(boton('Entrar a la de '+(s.n||'Jugador'),()=>entra(s.c,false),'btn p'))};pi();pintaSalas=pi;const f=el('div','fila');f.append(boton('Volver',()=>{pintaSalas=null;$('#caja').hidden=true}),boton('Crear sala',()=>entra(red.codigo(),true),'btn p'));caja('Jugar de a dos',li,un,optRed(),es,f)}

// ---------- bucle
let ant=performance.now(),acu=0,pubT=0,fN=0,fT=0,len=0,camD=6.2,mA,mB,sA=new Soga(),sB=new Soga(),rod=V();const M=window.atadvs={ent,vista,bola,AJ,fps:0,ruta,banderas,META,R,cam,get yo(){return yo},get otro(){return otro},get conex(){return conex},get cp(){return cp},get gano(){return gano},paso,volver,set cpp(i){cp=i}};
const cintura=(p)=>V(p.x,p.y+(p.fuerza&&p.piso?.72:1),p.z);
function cuadro(){requestAnimationFrame(cuadro);const n=performance.now(),dt=Math.min(.1,(n-ant)/1000);ant=n;const t=ahora();
  if(jugando){const q=pausa&&!conex;leer(dt);if(pausa){ent.mx=ent.my=0}
    if(!q){predecir(dt);acu=Math.min(acu+dt,.1);const ox=bola.x,oz=bola.z;while(acu>=DT){paso(DT);acu-=DT}arbitro(dt);rod.set(bola.x-ox,0,bola.z-oz);if(bola.piso&&rod.length()>1e-4){const l=rod.length();hierro.bola.rotateOnWorldAxis(V(rod.z/l,0,-rod.x/l),l/RB)}
      const ps=yo.pasos=(yo.pasos||0)+(yo.piso?Math.hypot(yo.v.x,yo.v.z)*dt:0);if(ps>1.9){yo.pasos=0;son.paso(null,.08)}}
    hierro.position.set(bola.x,bola.y+RB,bola.z);const L=[];for(const p of[yo,otro]){if(!p)continue;p.per.poner({x:p.x,y:p.y,z:p.z,yaw:p.yaw,vx:p.v.x,vy:p.v.y,vz:p.v.z,piso:p.piso||p.trepa,fuerza:p.fuerza,cuelga:p.cuelga,trepa:p.recoge},hierro.position,q?0:dt);p.soga??=new Soga();if(!q)p.soga.paso(cintura(p),hierro.position.clone(),p.L*1.03,Math.min(dt,.033));L.push(p.soga)}dibujaSogas(L);
    // cámara
    const c=Math.cos(vista.pitch),d={x:Math.sin(vista.yaw)*c,y:-Math.sin(vista.pitch),z:Math.cos(vista.yaw)*c},o=V(yo.x,yo.y+1.45,yo.z);if(otro&&Math.hypot(otro.x-yo.x,otro.y-yo.y,otro.z-yo.z)<9)o.lerp(V(otro.x,otro.y+1.45,otro.z),.22);M.foco??=o.clone();if(M.foco.distanceTo(o)>8)M.foco.copy(o);M.foco.lerp(o,1-Math.exp(-dt*12));const w=despeje(M.foco,d,6.8);camD+=(Math.max(1.3,w-.3)-camD)*(w-.3<camD?1:Math.min(1,dt*4));cam.position.set(M.foco.x+d.x*camD,M.foco.y+d.y*camD,M.foco.z+d.z*camD);cam.lookAt(M.foco);
    son.oido.x=cam.position.x;son.oido.y=cam.position.y;son.oido.z=cam.position.z;son.oido.yaw=vista.yaw;son.viento(yo.piso||yo.cuelga?0:lim((-yo.v.y-8)/20,0,1));hud(dt,t);
    if(conex&&(pubT-=dt)<=0){pubT=.045;publicar()}if(conex&&otro&&t-otro.tr>8)seFue();
  }else if(mA){moverPlataformas(nivT+=dt);const b=V(.9,19.8+RB,-7.6);hierro.position.copy(b);const s={yaw:-.35,vx:0,vy:0,vz:0,piso:true},a={...s,x:-.5,y:19.8,z:-8,fuerza:true,yaw:-2.2},o={...s,x:2.5,y:20.3,z:-3.6,yaw:2.6};mA.raiz.visible=mB.raiz.visible=true;mA.poner(a,b,dt);mB.poner(o,b,dt);sA.paso(V(a.x,a.y+.72,a.z),b.clone(),2,.016);sB.paso(V(o.x,o.y+1,o.z),b.clone(),4.6,.016);dibujaSogas([sA,sB]);const k=Math.sin(t*.14)*.16;cam.position.set(-4.6+k*3,22.7,-.6);cam.lookAt(-1.4,20.5,-6)}
  if(mA&&jugando)mA.raiz.visible=mB.raiz.visible=false;
  R.render(E,cam);fN++;fT+=dt;if(fT>2){const f=M.fps=fN/fT;fN=fT=0;if(jugando&&f<33&&pr>.6){if(++len>1){pr=Math.max(.6,pr*.85);len=0;medir(1);R.render(E,cam)}}else len=0}}
addEventListener('pagehide',()=>conex?.salir());
(async()=>{await avance(15);mundo=armarMundo(E,R,archivo,torre);colgados(E);for(const b of banderas){const i=el('i');i.style.bottom=b.y/TOPE*100+'%';$('#alto').append(i);b.marca=i}await avance(50,'Atando la cadena…');E.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;E.environmentIntensity=.45;await cargar(archivo);await avance(80,'Colgando los hilos…');mA=new Persona(0xa4b383);mB=new Persona(0xd07a58);E.add(mA.raiz,mB.raiz);calidad();R.compile(E,cam);await avance(100);menu();cuadro();$('#carga').hidden=true;M.listo=true;red.mirarSalas(l=>{l=l||[];if(JSON.stringify(l)===JSON.stringify(salasV))return;salasV=l;pintaSalas?.()}).catch(()=>{})})().catch(e=>{console.error(e);$('#cargaT').textContent='No se pudo cargar: '+e.message});
