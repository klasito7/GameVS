// Formas del mapa (en unidades de mesa) y física del auto (en metros, kilos y segundos).
export const ESC=5; // 1 unidad de mesa = 5 m para el auto
export const formas=[];
export function caja(x,z,ax,az,y0,y1,giro=0,m='madera'){const f={t:'b',x,z,hx:ax/2,hz:az/2,y0,y1,c:Math.cos(giro),s:Math.sin(giro),giro,m};formas.push(f);return f}
export function cil(x,z,r,y0,y1,m='metal'){const f={t:'c',x,z,r,y0,y1,m};formas.push(f);return f}
export function caps(a,b,r){return{t:'s',a,b,r}} // la botella acostada pasa por arriba
export function relieve(x,z){const u=(x-15.5)/4,w=(z-18.2)/3;if(u<=0||w<=0)return 0;const k=Math.min(1,u)*Math.min(1,w),s=k*k*(3-2*k);return s*(.8+.32*Math.sin(x*.5+z*.3)+.2*Math.sin(z*.55-x*.3))}
const loc=(f,x,z)=>{const a=x-f.x,b=z-f.z;return[a*f.c-b*f.s,a*f.s+b*f.c]};

// --- pista activa: muestras cada ~0.25 u con posición, tangente, normal lateral y altura
export let pista=null;export const ponerPista=p=>pista=p;
// índice de la muestra más cercana, buscando alrededor de la última
export function cerca(x,z,y,i0,vent=14){const S=pista.S,n=S.length;let m=-1,md=1e9;const prueba=i=>{const q=S[i],d=(q.x-x)**2+(q.z-z)**2+(y==null?0:(q.y-y)**2*2);if(d<md){md=d;m=i}};if(i0==null||i0<0)for(let i=0;i<n;i++)prueba(i);else for(let k=-vent;k<=vent;k++)prueba((i0+k+n)%n);return m}
// suelo debajo de un punto: devuelve altura, normal y tipo
const su={h:0,nx:0,ny:1,nz:0,t:'tela',mu:1};
export function suelo(x,z,y,i){ // todo en unidades de mesa
  const en=x>-30.5&&x<30.5&&z>-24.5&&z<26.5;let h=en?relieve(x,z):-60;su.nx=su.nz=0;su.ny=1;su.t=h>.05?'bolsa':z>-12.7&&z<11.4?'tela':'madera';su.mu=su.t==='tela'?.72:.58;
  if(h>.02){const e=.08,a=relieve(x+e,z)-relieve(x-e,z),b=relieve(x,z+e)-relieve(x,z-e),l=Math.hypot(a,b,2*e);su.nx=-a/l;su.nz=-b/l;su.ny=2*e/l}
  for(const f of formas){if(f.y1>y+.07||f.y1<=h)continue;if(f.t==='c'){if((x-f.x)**2+(z-f.z)**2<f.r*f.r){h=f.y1;su.nx=su.nz=0;su.ny=1;su.t='objeto';su.mu=.75}}else{const[a,b]=loc(f,x,z);if(Math.abs(a)<f.hx&&Math.abs(b)<f.hz){h=f.y1;su.nx=su.nz=0;su.ny=1;su.t='objeto';su.mu=.75}}}
  if(pista&&i>=0){const S=pista.S,n=S.length,a=S[i],u=(x-a.x)*a.tx+(z-a.z)*a.tz,b=S[(i+(u>=0?1:n-1))%n],l=Math.hypot(b.x-a.x,b.z-a.z)||1,k=Math.min(1,Math.abs(u)/l),lat=(x-a.x)*a.lx+(z-a.z)*a.lz;
    if(Math.abs(lat)<=pista.an){let ry=a.y+(b.y-a.y)*k;const pe=(a.pe+(b.pe-a.pe)*k);if(a.corte||b.corte){if(Math.abs(b.y-a.y)>.3)ry=Math.min(a.y,b.y)+(a.y>b.y?(k<.5?a.y-b.y:0):(k<.5?0:b.y-a.y))}
      if(ry>=h-.02&&ry<y+.14){h=ry;const sl=Math.abs(b.y-a.y)>.3?0:pe,q=Math.hypot(sl,1);su.nx=-a.tx*sl/q;su.nz=-a.tz*sl/q;su.ny=1/q;const pi=Math.abs(lat)>pista.an-.16;su.t=pi&&a.piano?'piano':'asfalto';su.mu=pi?.98:1.08}}}
  su.h=h;return su}

// --- autos
export const AUTOS=[
 {id:'v10',n:'Brasa',d:'V10 adelante, tracción atrás. Mucha fuerza, cola inquieta.',masa:1480,tor:680,pico:.62,rmax:7200,ral:900,mar:[2.9,1.95,1.45,1.13,.92,.76],fin:3.55,tr:[0,1],rep:.53,mu:1.02,cx:.62,cl:1.1,cg:.14,col:0xb5121b,col2:0x17181a,son:['motor-v10.wav',5730,.95]},
 {id:'v6',n:'Yerba',d:'Seis cilindros y tracción en las cuatro. La más fácil.',masa:1390,tor:520,pico:.58,rmax:7600,ral:950,mar:[3.1,2.05,1.5,1.17,.95,.79],fin:3.7,tr:[.42,.58],rep:.54,mu:1.03,cx:.64,cl:1.2,cg:.13,col:0x2f7d3a,col2:0xe9e2d2,son:['motor-v6.wav',4940,1]},
 {id:'v8',n:'Filo',d:'V8 al medio, liviana. Dobla mejor que ninguna.',masa:1290,tor:485,pico:.68,rmax:8600,ral:1000,mar:[3.1,2.12,1.58,1.25,1.02,.86],fin:3.8,tr:[0,1],rep:.43,mu:1.06,cx:.6,cl:1.5,cg:.1,col:0xe9e4da,col2:0xb5121b,son:['motor-v8.wav',5730,.95]},
 {id:'f',n:'Aguja',d:'V10 de competición a 17.000 vueltas. Rapidísima y difícil.',masa:890,tor:345,pico:.8,rmax:17200,ral:3600,mar:[2.9,2.15,1.7,1.4,1.18,1.02],fin:6.2,tr:[0,1],rep:.45,mu:1.22,cx:.72,cl:3.6,cg:.03,col:0x202225,col2:0xd8612c,son:['motor-f.wav',16370,.85]}];
const RR=.384,BT=.98,LA=1.4; // radio de rueda, media trocha, media batalla
const G=9.81;
const rot=(q,x,y,z,o)=>{const ix=q.w*x+q.y*z-q.z*y,iy=q.w*y+q.z*x-q.x*z,iz=q.w*z+q.x*y-q.y*x,iw=-q.x*x-q.y*y-q.z*z;o[0]=ix*q.w-iw*q.x-iy*q.z+iz*q.y;o[1]=iy*q.w-iw*q.y-iz*q.x+ix*q.z;o[2]=iz*q.w-iw*q.z-ix*q.y+iy*q.x;return o};
const inv=(q,x,y,z,o)=>rot({x:-q.x,y:-q.y,z:-q.z,w:q.w},x,y,z,o);
const A=[0,0,0],Bv=[0,0,0],C=[0,0,0],D=[0,0,0],O=[0,0,0];
export class Auto{
  constructor(i){this.cambiar(i);this.p={x:0,y:0,z:0};this.q={x:0,y:0,z:0,w:1};this.v={x:0,y:0,z:0};this.w={x:0,y:0,z:0};this.r=[0,1,2,3].map(k=>({om:0,c:0,ca:0,toca:false,giro:0,st:0,sl:0,fz:0,t:'asfalto'}));this.acel=this.freno=this.dir=0;this.mano=false;this.marcha=1;this.rpm=1000;this.tc=0;this.idx=-1;this.ay=true;this.golpes=[];this.carga=0}
  cambiar(i){this.i=i;const d=this.d=AUTOS[i],m=d.masa;this.I=[m*1.35,m*1.55,m*.42];this.k=m/4*158;this.c=2*.42*Math.sqrt(this.k*m/4)}
  poner(x,y,z,yaw){this.p={x,y:y+.02,z};this.q={x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)};this.v={x:0,y:0,z:0};this.w={x:0,y:0,z:0};for(const r of this.r){r.om=0;r.ca=0;r.sl=0}this.marcha=1;this.rpm=this.d.ral;this.volcado=0;this.dirR=0}
  get vel(){return Math.hypot(this.v.x,this.v.y,this.v.z)}
  paso(dt){
    const{d,p,q,v,w}=this,m=d.masa;rot(q,0,0,-1,A);const fx=A[0],fy=A[1],fz=A[2];rot(q,0,1,0,A);const ux=A[0],uy=A[1],uz=A[2];
    const vf=v.x*fx+v.y*fy+v.z*fz,sp=Math.hypot(v.x,v.z);this.vf=vf;
    // dirección: más corta cuanto más rápido; con ayuda, corrige sola el derrape
    rot(q,1,0,0,A);const rx=A[0],ry=A[1],rz=A[2],vl=v.x*rx+v.z*rz;const be=sp>4&&vf>0?Math.atan2(vl,Math.abs(vf)):0;
    const mxd=Math.min(.6,.075+6.4/(Math.max(0,vf)+8)**1.05*1.05);let de=-this.dir*mxd;if(this.ay)de-=Math.max(-.35,Math.min(.35,be*.75));de=Math.max(-.62,Math.min(.62,de));this.dirR+=(de-this.dirR)*Math.min(1,dt*14);
    // motor y caja
    const tot=d.tr[0]+d.tr[1],om=(d.tr[0]*(this.r[0].om+this.r[1].om)+d.tr[1]*(this.r[2].om+this.r[3].om))/2/tot,at=this.marcha<0;
    const rel=(at?-3.1:d.mar[this.marcha-1])*d.fin,rr=Math.abs(om*rel)*9.549;let ac=this.acel;if(this.tc>0){this.tc-=dt;ac=0}
    const emb=Math.max(0,1-rr/(d.ral*2.6));this.rpm+=(Math.min(d.rmax*1.02,Math.max(rr,d.ral+ac*emb*(d.rmax*.42)))-this.rpm)*Math.min(1,dt*(this.tc>0?16:30));
    if(!at&&this.tc<=0&&this.auto!==false){if(rr>d.rmax*(.72+.26*ac)&&this.marcha<6&&vf>3&&this.derr<.35){this.marcha++;this.tc=.11;this.cambio=1}else if(this.marcha>1&&rr<d.rmax*(.36+.2*ac)*(d.mar[this.marcha-1]/d.mar[this.marcha-2])*1.15){this.marcha--;this.tc=.08;this.cambio=-1}}
    const x=rr/d.rmax,cur=x>1?0:Math.max(.25,1-((x-d.pico)/(x<d.pico?1.05:.72))**2);let T=d.tor*cur*ac*rel*.88;if(ac<.05&&rr>d.ral*1.3)T=-d.tor*.13*(rr/d.rmax)*rel*Math.sign(vf||1)*(at?-1:1);if(this.tc>0)T=0;
    let Fx=0,Fy=-m*G,Fz=0,Tx=0,Ty=0,Tz=0;const R=this.r;
    const ae=.5*1.2*this.vel;Fx-=ae*d.cx*v.x;Fy-=ae*d.cx*v.y;Fz-=ae*d.cx*v.z;const dn=ae*this.vel*d.cl;
    const pu=(px,py,pz,ax,ay,az)=>{Fx+=ax;Fy+=ay;Fz+=az;Tx+=py*az-pz*ay;Ty+=pz*ax-px*az;Tz+=px*ay-py*ax};
    for(let i=0;i<4;i++){const r=R[i],X=i%2?BT:-BT,Z=i<2?-LA*2*(d.rep):LA*2*(1-d.rep);rot(q,X,.12-d.cg+.3,Z,Bv);const mx=p.x+Bv[0],my=p.y+d.cg+Bv[1],mz=p.z+Bv[2];
      const s=suelo(mx/ESC,mz/ESC,(my-.3)/ESC,this.idx),h=s.h*ESC;const c=(.42+RR)-(my-h)/Math.max(.3,uy);r.toca=c>0&&uy>.1;r.t=s.t;r.mu=s.mu;r.nx=s.nx;r.ny=s.ny;r.nz=s.nz;r.X=Bv[0];r.Z=Bv[2];r.Y=h-p.y-d.cg;r.c=Math.max(0,Math.min(.44,c));if(!r.toca){r.ca=0;r.fz=0;r.sl*=.9}}
    let toca=0,der=0;
    for(let i=0;i<4;i++){const r=R[i],o=R[i^1],del=i<2,mot=del?d.tr[0]/2:d.tr[1]/2;let To=T*mot/tot;
      const par=R[i^1];if(mot)To+=(par.om-r.om)*(d.tr[0]?55:38);
      let fr=this.freno*(del?.62:.38)*m*G*1.25*RR/2;if(this.mano&&!del)fr=Math.max(fr,m*3.2*RR/1);
      const Im=1.5+(mot&&this.tc<=0?(d.id==='f'?.03:.11)*rel*rel*mot/tot*(emb>0?.25:1):0);
      if(!r.toca){r.om+=(To-Math.sign(r.om)*Math.min(Math.abs(r.om)*Im/dt,fr+2))/Im*dt;r.giro+=r.om*dt;continue}
      toca++;const ve=(r.c-r.ca)/dt;r.ca=r.ca?r.c:r.c;let N=this.k*r.c+(r.v0?this.c*Math.max(-6,Math.min(6,ve)):0)+(del?9000:7000)*(r.c-(o.toca?o.c:0))*1.6+(r.c>.24?(r.c-.24)*160000:0)+dn*(del?d.rep*.98:1-d.rep*.98)/2;r.v0=1;N=Math.max(0,Math.min(m*G*2.2,N));r.fz=N;
      const nx=r.nx,ny=r.ny,nz=r.nz,an=del?this.dirR:0,cs=Math.cos(an),sn=Math.sin(an);let lx=fx*cs-rx*sn,ly=fy*cs-ry*sn,lz=fz*cs-rz*sn;const dt_=lx*nx+ly*ny+lz*nz;lx-=dt_*nx;ly-=dt_*ny;lz-=dt_*nz;const ll=Math.hypot(lx,ly,lz)||1;lx/=ll;ly/=ll;lz/=ll;const sx=ly*nz-lz*ny,sy=lz*nx-lx*nz,sz=lx*ny-ly*nx;
      const px=r.X,py=r.Y,pz=r.Z,cx=v.x+w.y*pz-w.z*py,cy=v.y+w.z*px-w.x*pz,cz=v.z+w.x*py-w.y*px;const vL=cx*lx+cy*ly+cz*lz,vS=cx*sx+cy*sy+cz*sz;
      const fue=r.t!=='asfalto'&&r.t!=='piano',mu=r.mu*d.mu*(1-.07*(N/(m*G/4)-1)),den=Math.max(Math.abs(vL),2.2),ks=fue?.16:.095,ka=fue?.2:.135;
      let sL=(r.om*RR-vL)/den;const sS=-vS/den;if(this.ay){if(sL<-.11&&fr>0&&!this.mano)fr*=.35;if(sL>.07&&To>0)To*=Math.max(.12,1-(sL-.07)*9)}
      const a=sL/ks,b=sS/ka,S=Math.hypot(a,b)+1e-6,F=Math.max(0,mu)*N*Math.sin(1.5*Math.atan(1.72*S));let fL=F*a/S,fS=F*b/S;
      const kk=F/S/ks*RR/den;let Tt=To-fL*RR;const br=fr+(fue?N*.055:N*.012)*RR;const dO=(Tt*dt)/(Im+dt*kk*RR);let no=r.om+dO;const bf=br*dt/(Im+dt*kk*RR);no=Math.abs(no)<=bf?0:no-Math.sign(no)*bf;r.om=no;r.giro+=no*dt;
      if(fue)fL-=Math.sign(vL)*Math.min(Math.abs(vL)*m*.3,N*.055);
      r.sl=Math.min(3,S);r.sL=sL;der=Math.max(der,S);pu(px,py,pz,lx*fL+sx*fS+nx*N,ly*fL+sy*fS+ny*N,lz*fL+sz*fS+nz*N)}
    this.derr=mxSl(R);this.toca=toca;
    // chapa contra el piso (golpes y vuelcos)
    for(const[X,Y,Z]of CH){rot(q,X,Y-d.cg,Z,Bv);const wx=p.x+Bv[0],wy=p.y+d.cg+Bv[1],wz=p.z+Bv[2],s=suelo(wx/ESC,wz/ESC,(wy+.5)/ESC,this.idx),pe=s.h*ESC-wy;if(pe<=0||pe>1)continue;const cx=v.x+w.y*Bv[2]-w.z*Bv[1],cy=v.y+w.z*Bv[0]-w.x*Bv[2],cz=v.z+w.x*Bv[1]-w.y*Bv[0];const f=Math.min(m*60,Math.max(0,pe*m*190-cy*m*5)),vh=Math.hypot(cx,cz)||1,fr=Math.min(f*.45,vh*m*3);pu(Bv[0],Bv[1],Bv[2],-cx/vh*fr,f,-cz/vh*fr);if(cy<-3)this.golpes.push(-cy)}
    if(this.ay&&toca>1){Ty-=w.y*m*(.5+.02*sp)*(Math.abs(be)>.12?2.2:.6)}if(!toca){Tx-=w.x*m*.9;Tz-=w.z*m*.9;Ty-=w.y*m*.4}
    const V2=1/m;v.x+=Fx*V2*dt;v.y+=Fy*V2*dt;v.z+=Fz*V2*dt;inv(q,Tx,Ty,Tz,C);inv(q,w.x,w.y,w.z,D);const I=this.I;D[0]+=(C[0]-(I[2]-I[1])*D[1]*D[2])/I[0]*dt;D[1]+=(C[1]-(I[0]-I[2])*D[2]*D[0])/I[1]*dt;D[2]+=(C[2]-(I[1]-I[0])*D[0]*D[1])/I[2]*dt;rot(q,D[0],D[1],D[2],O);const wl=Math.hypot(...O),e=wl>12?12/wl:1;w.x=O[0]*e;w.y=O[1]*e;w.z=O[2]*e;
    // quieto de verdad cuando está frenado
    if(sp<.35&&this.acel<.05&&toca>2){const z=Math.exp(-dt*9);v.x*=z;v.z*=z;w.y*=z}
    p.x+=v.x*dt;p.y+=v.y*dt;p.z+=v.z*dt;const h=dt/2,a=q.x,b=q.y,cc=q.z,dd=q.w;q.x+=(w.x*dd+w.y*cc-w.z*b)*h;q.y+=(w.y*dd+w.z*a-w.x*cc)*h;q.z+=(w.z*dd+w.x*b-w.y*a)*h;q.w+=(-w.x*a-w.y*b-w.z*cc)*h;const l=Math.hypot(q.x,q.y,q.z,q.w);q.x/=l;q.y/=l;q.z/=l;q.w/=l;
    this.volcado=uy<.35?(this.volcado||0)+dt:0;this.carga=ac;
    this.chocar()}
  impulso(rx,ry,rz,nx,ny,nz,e,mu,ow,ov){ // impulso en un punto; ow = inversa de masa del otro
    const{v,w,q,I,d}=this;const cx=v.x+w.y*rz-w.z*ry-(ov?.x||0),cy=v.y+w.z*rx-w.x*rz-(ov?.y||0),cz=v.z+w.x*ry-w.y*rx-(ov?.z||0),vn=cx*nx+cy*ny+cz*nz;if(vn>=0)return 0;
    const ang=(x,y,z)=>{inv(q,ry*z-rz*y,rz*x-rx*z,rx*y-ry*x,C);const a=C[0]/I[0],b=C[1]/I[1],c=C[2]/I[2];return[a,b,c,C[0]*a+C[1]*b+C[2]*c]};
    const K=ang(nx,ny,nz),j=-(1+e)*vn/(1/d.masa+(ow||0)+K[3]);const ap=(x,y,z,j)=>{const k=ang(x,y,z);v.x+=x*j/d.masa;v.y+=y*j/d.masa;v.z+=z*j/d.masa;rot(q,k[0]*j,k[1]*j,k[2]*j,O);w.x+=O[0];w.y+=O[1];w.z+=O[2]};ap(nx,ny,nz,j);
    let tx=cx-vn*nx,ty=cy-vn*ny,tz=cz-vn*nz;const tl=Math.hypot(tx,ty,tz);if(tl>.1){tx/=tl;ty/=tl;tz/=tl;const k=ang(tx,ty,tz);ap(tx,ty,tz,-Math.min(mu*j,tl/(1/d.masa+k[3])))}return j/d.masa}
  chocar(){const{p,q,d}=this;let g=0;
    for(const[X,Z]of PER){rot(q,X,.1,Z,Bv);const wx=(p.x+Bv[0])/ESC,wy=(p.y+d.cg+Bv[1])/ESC,wz=(p.z+Bv[2])/ESC;
      for(const f of formas){if(f.y1<=wy-.02||f.y0>=wy+.12)continue;let nx,nz,pe;if(f.t==='c'){const a=wx-f.x,b=wz-f.z,l=Math.hypot(a,b);if(l>=f.r)continue;nx=a/(l||1);nz=b/(l||1);pe=f.r-l}else{const[a,b]=loc(f,wx,wz),ex=f.hx-Math.abs(a),ez=f.hz-Math.abs(b);if(ex<=0||ez<=0)continue;let u=0,t=0;if(ex<ez){u=Math.sign(a)||1;pe=ex}else{t=Math.sign(b)||1;pe=ez}nx=u*f.c+t*f.s;nz=-u*f.s+t*f.c}
        if(pe>.5)continue;p.x+=nx*pe*ESC;p.z+=nz*pe*ESC;g=Math.max(g,this.impulso(Bv[0],Bv[1],Bv[2],nx,0,nz,.22,.35))}
      // barandas de los tramos elevados
      if(pista&&this.idx>=0){const s=pista.S[this.idx];if(s.baranda&&wy>s.y-.12&&wy<s.y+.3){const la=(wx-s.x)*s.lx+(wz-s.z)*s.lz,ex=Math.abs(la)-pista.an;if(ex>0&&ex<.4){const k=-Math.sign(la);p.x+=k*s.lx*ex*ESC;p.z+=k*s.lz*ex*ESC;g=Math.max(g,this.impulso(Bv[0],Bv[1],Bv[2],k*s.lx,0,k*s.lz,.15,.25))}}}}
    if(g>1)this.golpes.push(g*2)}
}
const mxSl=R=>{let m=0;for(const r of R)if(r.toca)m=Math.max(m,Math.abs(r.sL||0));return m};
const CH=[[-.95,-.17,-2.15],[.95,-.17,-2.15],[-.95,-.14,1.8],[.95,-.14,1.8],[-.65,.8,-.3],[.65,.8,-.3],[-.65,.78,.8],[.65,.78,.8]];
const PER=[[-1,-2.3],[0,-2.42],[1,-2.3],[-1.1,-1],[1.1,-1],[-1.1,.6],[1.1,.6],[-1,2],[0,2.05],[1,2]];
// choque entre dos autos: tres círculos cada uno. mueveB=false si el otro lo maneja otro celular
const CI=[-1.45,0,1.4],RC=1.02;
export function entreAutos(a,b,mueveB){if(Math.abs(a.p.y-b.p.y)>1.3||Math.hypot(a.p.x-b.p.x,a.p.z-b.p.z)>5.2)return 0;let g=0;
  for(const i of CI){rot(a.q,0,0,i,A);const ax=a.p.x+A[0],az=a.p.z+A[2];for(const k of CI){rot(b.q,0,0,k,Bv);const bx=b.p.x+Bv[0],bz=b.p.z+Bv[2],dx=ax-bx,dz=az-bz,l=Math.hypot(dx,dz);if(l>=RC*2||l<.01)continue;const nx=dx/l,nz=dz/l,pe=RC*2-l,ra=[A[0]-nx*RC,0,A[2]-nz*RC],rb=[Bv[0]+nx*RC,0,Bv[2]+nz*RC];
    a.p.x+=nx*pe*.5;a.p.z+=nz*pe*.5;if(mueveB){b.p.x-=nx*pe*.5;b.p.z-=nz*pe*.5}
    const va={x:a.v.x+a.w.y*ra[2],y:0,z:a.v.z-a.w.y*ra[0]},vb={x:b.v.x+b.w.y*rb[2],y:0,z:b.v.z-b.w.y*rb[0]};g=Math.max(g,a.impulso(ra[0],0,ra[2],nx,0,nz,.2,.2,1/b.d.masa,vb));if(mueveB)b.impulso(rb[0],0,rb[2],-nx,0,-nz,.2,.2,1/a.d.masa,va)}}
  if(g>.6){a.golpes.push(g*2);if(mueveB)b.golpes.push(g*2)}return g}
