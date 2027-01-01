// Física del juego: personajes y bola contra cajas, cilindros y plataformas que se mueven.
export const LIM={x0:-30.2,x1:30.2,z0:-24.2,z1:26.2},PASO=.34;
export const formas=[];
export function caja(x,z,ax,az,y0,y1,giro=0,m='madera'){const f={t:'b',x,z,hx:ax/2,hz:az/2,y0,y1,c:Math.cos(giro),s:Math.sin(giro),giro,m};formas.push(f);return f}
export function cil(x,z,r,y0,y1,m='metal'){const f={t:'c',x,z,r,y0,y1,m};formas.push(f);return f}
export function caps(a,b,r){const f={t:'s',a,b,r,y0:Math.min(a[1],b[1])-r,y1:Math.max(a[1],b[1])+r};formas.push(f);return f}
export function relieve(x,z){const u=(x-15.5)/4,w=(z-18.2)/3;if(u<=0||w<=0)return 0;const k=Math.min(1,u)*Math.min(1,w),s=k*k*(3-2*k);return s*1.25*(.75+.35*Math.sin(x*.62+z*.35)+.28*Math.sin(z*.9-x*.4)+.1*Math.sin(x*1.7+z*1.3))}
const loc=(f,x,z)=>{const a=x-f.x,b=z-f.z;return[a*f.c-b*f.s,a*f.s+b*f.c]},glo=(f,x,z)=>[x*f.c+z*f.s,-x*f.s+z*f.c];

// mueve las plataformas con reloj compartido y anota cuánto se corrió cada una
export function moverPlataformas(t){for(const f of formas){if(!f.mov)continue;const q=f.mov(t),h=f.y1-f.y0,g=q.g??f.giro;f.dx=q.x-f.x;f.dy=q.y-f.y1;f.dz=q.z-f.z;f.dg=g-f.giro;f.px=f.x;f.pz=f.z;f.x=q.x;f.z=q.z;f.y1=q.y;f.y0=q.y-h;if(f.dg){f.giro=g;f.c=Math.cos(g);f.s=Math.sin(g)}f.ver?.(f)}}
export function llevar(p){const f=p.suelo;if(!f?.mov)return;p.x+=f.dx;p.z+=f.dz;p.y=f.y1;if(f.dg){const a=p.x-f.x,b=p.z-f.z,c=Math.cos(f.dg),s=Math.sin(f.dg);p.x=f.x+a*c+b*s;p.z=f.z-a*s+b*c;if(p.yaw!=null)p.yaw+=f.dg}}

let ult=null;
export function piso(x,z,y,extra=.12){let h=(x>-30.5&&x<30.5&&z>-24.5&&z<26.5)?relieve(x,z):-60;ult=null;
  for(const f of formas){if(f.t==='s'||f.y1>y+PASO||f.y1<=h)continue;if(f.t==='c'){const a=x-f.x,b=z-f.z,r=f.r+extra;if(a*a+b*b<r*r){h=f.y1;ult=f}}else{const[a,b]=loc(f,x,z);if(Math.abs(a)<f.hx+extra&&Math.abs(b)<f.hz+extra){h=f.y1;ult=f}}}return h}
function cercaSeg(a,b,q){const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];let t=((q[0]-a[0])*x+(q[1]-a[1])*y+(q[2]-a[2])*z)/(x*x+y*y+z*z);t=t<0?0:t>1?1:t;return[a[0]+x*t,a[1]+y*t,a[2]+z*t]}
// un paso de tiempo fijo; p lleva x,y,z,suelo; v la velocidad
export function mover(p,v,dt,alto,R=.34){
  const antes=p.piso;v.y-=18*dt;if(v.y<-38)v.y=-38;p.x+=v.x*dt;p.y+=v.y*dt;p.z+=v.z*dt;p.pared=null;
  for(const f of formas){if(f.y1<p.y||f.y0>p.y+alto)continue;
    if(f.t==='s'){for(const h of[R,alto-R]){const q=[p.x,p.y+h,p.z],d=cercaSeg(f.a,f.b,q);let x=q[0]-d[0],y=q[1]-d[1],z=q[2]-d[2];const l=Math.hypot(x,y,z)||1,pen=f.r+R-l;if(pen>0){x/=l;y/=l;z/=l;p.x+=x*pen;p.z+=z*pen;if(y>.5){p.y+=y*pen;if(v.y<0)v.y=0}}}continue}
    if(f.y1<=p.y+PASO)continue;
    const sub=f.y0-p.y; // golpe de cabeza contra la base de una plataforma
    if(f.t==='c'){const a=p.x-f.x,b=p.z-f.z,l=Math.hypot(a,b)||.001,r=f.r+R;if(l>=r)continue;if(sub>alto*.72&&l<f.r){p.y=f.y0-alto;if(v.y>0)v.y=0;continue}p.x=f.x+a/l*r;p.z=f.z+b/l*r;p.pared={f,nx:a/l,nz:b/l}}
    else{const[a,b]=loc(f,p.x,p.z),ca=Math.max(-f.hx,Math.min(f.hx,a)),cb=Math.max(-f.hz,Math.min(f.hz,b)),da=a-ca,db=b-cb,l=Math.hypot(da,db);if(l>=R)continue;let na,nb,ex,ez;
      if(sub>alto*.72&&l<1e-5){p.y=f.y0-alto;if(v.y>0)v.y=0;continue}
      if(l>1e-5){na=ca+da/l*R;nb=cb+db/l*R;ex=da/l;ez=db/l}else{const x=f.hx-Math.abs(a),z=f.hz-Math.abs(b);if(x<z){ex=a<0?-1:1;ez=0;na=ex*(f.hx+R);nb=b}else{ez=b<0?-1:1;ex=0;na=a;nb=ez*(f.hz+R)}}
      const[gx,gz]=glo(f,na,nb),[wx,wz]=glo(f,ex,ez);p.x=f.x+gx;p.z=f.z+gz;p.pared={f,nx:wx,nz:wz}}}
  if(p.y>-3){p.x=Math.max(LIM.x0,Math.min(LIM.x1,p.x));p.z=Math.max(LIM.z0,Math.min(LIM.z1,p.z))}
  const h=piso(p.x,p.z,p.y);p.piso=false;p.suelo=null;
  if(v.y<=0&&(p.y<=h||(antes&&p.y-h<PASO))){p.y=h;v.y=0;p.piso=true;p.suelo=ult}
  return p.piso}
// punto de arriba de un borde alcanzable con las manos
export function borde(p,dx,dz){const w=p.pared;if(!w)return null;if(dx*w.nx+dz*w.nz>-.25)return null;const d=w.f.y1-p.y;if(d<.25||d>1.55)return null;const x=p.x-w.nx*.62,z=p.z-w.nz*.62,h=piso(x,z,w.f.y1+.05,0);if(Math.abs(h-w.f.y1)>.05)return null;
  for(const f of formas){if(f===w.f||f.t==='s'||f.y1<=h+PASO||f.y0>h+1.5)continue;if(f.t==='c'){if(Math.hypot(x-f.x,z-f.z)<f.r)return null}else{const[a,b]=loc(f,x,z);if(Math.abs(a)<f.hx&&Math.abs(b)<f.hz)return null}}
  return{x,y:h,z,f:w.f}}
// distancia libre de la cámara
export function despeje(o,d,max){let t=max;for(const f of formas){if(f.t==='s')continue;
  if(f.t==='c'){const x=o.x-f.x,z=o.z-f.z,a=d.x*d.x+d.z*d.z,b=x*d.x+z*d.z,c=x*x+z*z-f.r*f.r,D=b*b-a*c;if(D<0||a<1e-9)continue;const q=(-b-Math.sqrt(D))/a,y=o.y+d.y*q;if(q>0&&q<t&&y>f.y0&&y<f.y1)t=q}
  else{const[lx,lz]=loc(f,o.x,o.z),P=[lx,o.y,lz],W=[d.x*f.c-d.z*f.s,d.y,d.x*f.s+d.z*f.c],mn=[-f.hx,f.y0,-f.hz],mx=[f.hx,f.y1,f.hz];let a=0,b=t,no=false;for(let i=0;i<3&&!no;i++){if(Math.abs(W[i])<1e-8){no=P[i]<mn[i]||P[i]>mx[i];continue}let u=(mn[i]-P[i])/W[i],v=(mx[i]-P[i])/W[i];if(u>v)[u,v]=[v,u];a=Math.max(a,u);b=Math.min(b,v);no=a>b}if(!no&&a>0&&a<t)t=a}}
  if(d.y<0&&o.y>0)t=Math.min(t,(o.y-.15)/-d.y);return t}
