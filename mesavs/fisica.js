// Colisiones, rayos y navegación. Todo el mapa son formas simples:
//  b = caja girada sobre Y, c = cilindro parado, s = cápsula inclinada (botella)
export const LIM={x0:-29.4,x1:29.4,z0:-23.4,z1:25.4};
export const PASO=.45, RADIO=.36;
export const formas=[];
export function caja(x,z,ax,az,y0,y1,giro=0,m='madera'){const f={t:'b',x,z,hx:ax/2,hz:az/2,y0,y1,c:Math.cos(giro),s:Math.sin(giro),giro,m};formas.push(f);return f}
export function cil(x,z,r,y0,y1,m='metal'){const f={t:'c',x,z,r,y0,y1,m};formas.push(f);return f}
export function caps(a,b,r,m='vidrio'){const f={t:'s',a,b,r,m,y0:Math.min(a[1],b[1])-r,y1:Math.max(a[1],b[1])+r};formas.push(f);return f}

// bolsa naranja: loma suave en la esquina
export function relieve(x,z){
  const u=(x-15.5)/4,w=(z-18.2)/3;if(u<=0||w<=0)return 0;
  const k=Math.min(1,u)*Math.min(1,w),s=k*k*(3-2*k);
  return s*(.75+.35*Math.sin(x*.62+z*.35)+.28*Math.sin(z*.9-x*.4)+.1*Math.sin(x*1.7+z*1.3));
}
const loc=(f,x,z)=>{const dx=x-f.x,dz=z-f.z;return[dx*f.c-dz*f.s,dx*f.s+dz*f.c]};
const glo=(f,x,z)=>[x*f.c+z*f.s,-x*f.s+z*f.c];

export function piso(x,z,y,extra=.2){
  let h=relieve(x,z);
  for(const f of formas){if(f.t==='s'||f.y1>y+PASO||f.y1<=h)continue;
    if(f.t==='c'){const dx=x-f.x,dz=z-f.z,r=f.r+extra;if(dx*dx+dz*dz<r*r)h=f.y1}
    else{const[a,b]=loc(f,x,z);if(Math.abs(a)<f.hx+extra&&Math.abs(b)<f.hz+extra)h=f.y1}}
  return h;
}
function techo(x,z,y,alto){let t=1e9;for(const f of formas){if(f.t==='s'||f.y0<y+alto*.6)continue;
  if(f.t==='c'){const dx=x-f.x,dz=z-f.z;if(dx*dx+dz*dz<f.r*f.r)t=Math.min(t,f.y0)}else{const[a,b]=loc(f,x,z);if(Math.abs(a)<f.hx&&Math.abs(b)<f.hz)t=Math.min(t,f.y0)}}return t}

// p:{x,y,z} v:{x,y,z}; devuelve si quedó apoyado
export function mover(p,v,dt,alto){
  const n=Math.max(1,Math.ceil(Math.hypot(v.x,v.y,v.z)*dt/.25));dt/=n;let apoyo=false;
  for(let i=0;i<n;i++){
    const antes=apoyo||p.y<=piso(p.x,p.z,p.y)+.02;
    v.y-=18*dt;p.x+=v.x*dt;p.z+=v.z*dt;p.y+=v.y*dt;
    for(const f of formas){
      if(f.y1<p.y||f.y0>p.y+alto)continue;
      if(f.t==='s'){
        for(const h of[RADIO,alto*.5,alto-RADIO]){const q=[p.x,p.y+h,p.z],d=cercaSeg(f.a,f.b,q);let nx=q[0]-d[0],ny=q[1]-d[1],nz=q[2]-d[2];const l=Math.hypot(nx,ny,nz)||1,pen=f.r+RADIO-l;
          if(pen>0){nx/=l;ny/=l;nz/=l;p.x+=nx*pen;p.z+=nz*pen;if(ny>.55){p.y+=ny*pen;if(v.y<0)v.y=0;apoyo=true}else if(ny<-.3&&v.y>0)v.y=0}}
        continue}
      if(f.y1<=p.y+PASO)continue;
      if(f.t==='c'){const dx=p.x-f.x,dz=p.z-f.z,l=Math.hypot(dx,dz)||.001,r=f.r+RADIO;if(l<r){p.x=f.x+dx/l*r;p.z=f.z+dz/l*r}}
      else{const[a,b]=loc(f,p.x,p.z),ca=Math.max(-f.hx,Math.min(f.hx,a)),cb=Math.max(-f.hz,Math.min(f.hz,b));let da=a-ca,db=b-cb;const l=Math.hypot(da,db);
        if(l>=RADIO)continue;let na,nb;
        if(l>1e-5){na=ca+da/l*RADIO;nb=cb+db/l*RADIO}
        else{const ex=f.hx-Math.abs(a),ez=f.hz-Math.abs(b);if(ex<ez){na=(a<0?-1:1)*(f.hx+RADIO);nb=b}else{na=a;nb=(b<0?-1:1)*(f.hz+RADIO)}}
        const[gx,gz]=glo(f,na,nb);p.x=f.x+gx;p.z=f.z+gz}
    }
    p.x=Math.max(LIM.x0,Math.min(LIM.x1,p.x));p.z=Math.max(LIM.z0,Math.min(LIM.z1,p.z));
    if(v.y>0){const t=techo(p.x,p.z,p.y,alto);if(p.y+alto>t){p.y=t-alto;v.y=0}}
    const h=piso(p.x,p.z,p.y);
    if(p.y<=h||(antes&&v.y<=0&&p.y-h<PASO)){p.y=h;if(v.y<0)v.y=0;apoyo=true}else if(v.y>0)apoyo=false;
  }
  return apoyo;
}
function cercaSeg(a,b,q){const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];let t=((q[0]-a[0])*x+(q[1]-a[1])*y+(q[2]-a[2])*z)/(x*x+y*y+z*z);t=t<0?0:t>1?1:t;return[a[0]+x*t,a[1]+y*t,a[2]+z*t]}

// rayo contra cápsula por marcha de distancia: pocas formas y pocos pasos
export function rayoCapsula(o,d,max,a,b,r){let t=0;for(let i=0;i<40&&t<max;i++){const q=[o.x+d.x*t,o.y+d.y*t,o.z+d.z*t],c=cercaSeg(a,b,q),l=Math.hypot(q[0]-c[0],q[1]-c[1],q[2]-c[2])-r;if(l<.01)return{t,n:[(q[0]-c[0])/(l+r),(q[1]-c[1])/(l+r),(q[2]-c[2])/(l+r)]};t+=l}return null}

const res={t:0,nx:0,ny:0,nz:0,m:''};
export function rayo(o,d,max=200){
  let t=max,nx=0,ny=1,nz=0,m=null;
  const ok=(tt,a,b,c,mm)=>{t=tt;nx=a;ny=b;nz=c;m=mm};
  if(d.y<0){ // mesa y bolsa
    let tt=-o.y/d.y;const x=o.x+d.x*tt,z=o.z+d.z*tt;
    if(x>12&&z>14){for(let s=0;s<tt+1;s+=.15){const X=o.x+d.x*s,Z=o.z+d.z*s;if(o.y+d.y*s<relieve(X,Z)){tt=s;break}}}
    const X=o.x+d.x*tt,Z=o.z+d.z*tt;
    if(tt<t&&X>-30.5&&X<30.5&&Z>-24.5&&Z<26.5)ok(tt,0,1,0,relieve(X,Z)>.05?'bolsa':(Z>-12.7&&Z<11.4?'tela':'madera'));
  }
  for(const f of formas){
    if(f.t==='c'){
      const ox=o.x-f.x,oz=o.z-f.z,a=d.x*d.x+d.z*d.z,b=ox*d.x+oz*d.z,c=ox*ox+oz*oz-f.r*f.r;
      if(a>1e-9){const D=b*b-a*c;if(D<0)continue;const tt=(-b-Math.sqrt(D))/a,y=o.y+d.y*tt;if(tt>0&&tt<t&&y>=f.y0&&y<=f.y1)ok(tt,(ox+d.x*tt)/f.r,0,(oz+d.z*tt)/f.r,f.m)}
      if(Math.abs(d.y)>1e-6)for(const yy of[f.y0,f.y1]){const tt=(yy-o.y)/d.y;if(tt>0&&tt<t){const x=ox+d.x*tt,z=oz+d.z*tt;if(x*x+z*z<f.r*f.r)ok(tt,0,yy===f.y1?1:-1,0,f.m)}}
    }else if(f.t==='b'){
      const[lx,lz]=loc(f,o.x,o.z),dx=d.x*f.c-d.z*f.s,dz=d.x*f.s+d.z*f.c;
      let a=0,b=t,e=-1,sg=0;const P=[lx,o.y,lz],V=[dx,d.y,dz],mn=[-f.hx,f.y0,-f.hz],mx=[f.hx,f.y1,f.hz];let no=false;
      for(let i=0;i<3;i++){if(Math.abs(V[i])<1e-8){if(P[i]<mn[i]||P[i]>mx[i]){no=true;break}continue}
        let t1=(mn[i]-P[i])/V[i],t2=(mx[i]-P[i])/V[i],s=-1;if(t1>t2){[t1,t2]=[t2,t1];s=1}if(t1>a){a=t1;e=i;sg=s}if(t2<b)b=t2;if(a>b){no=true;break}}
      if(no||e<0)continue;const n=[0,0,0];n[e]=sg;const[gx,gz]=glo(f,n[0],n[2]);ok(a,gx,n[1],gz,f.m);
    }else{const h=rayoCapsula(o,d,t,f.a,f.b,f.r);if(h&&h.t>0)ok(h.t,...h.n,f.m)}
  }
  if(!m)return null;res.t=t;res.nx=nx;res.ny=ny;res.nz=nz;res.m=m;return res;
}
const _d={x:0,y:0,z:0};
export function seVen(a,b){_d.x=b.x-a.x;_d.y=b.y-a.y;_d.z=b.z-a.z;const l=Math.hypot(_d.x,_d.y,_d.z)||1;_d.x/=l;_d.y/=l;_d.z/=l;return !rayo(a,_d,l-.05)}

// --- grilla para los bots
const GX=Math.ceil(LIM.x1-LIM.x0),GZ=Math.ceil(LIM.z1-LIM.z0);let libre;
const cel=(x,z)=>{const i=Math.max(0,Math.min(GX-1,Math.floor(x-LIM.x0))),j=Math.max(0,Math.min(GZ-1,Math.floor(z-LIM.z0)));return j*GX+i};
const cen=c=>({x:LIM.x0+c%GX+.5,z:LIM.z0+(c/GX|0)+.5});
export function armarGrilla(){
  libre=new Uint8Array(GX*GZ);
  for(let c=0;c<libre.length;c++){const{x,z}=cen(c);let ok=1;
    for(const f of formas){if(f.t==='s'){for(const y of[.3,1,1.7]){const q=cercaSeg(f.a,f.b,[x,y,z]);if(Math.hypot(q[0]-x,q[1]-y,q[2]-z)<f.r+.45)ok=0}continue}
      if(f.y1<=PASO||f.y0>1.8)continue;
      if(f.t==='c'){if(Math.hypot(x-f.x,z-f.z)<f.r+.5)ok=0}else{const[a,b]=loc(f,x,z);if(Math.hypot(Math.max(0,Math.abs(a)-f.hx),Math.max(0,Math.abs(b)-f.hz))<.5)ok=0}
      if(!ok)break}
    libre[c]=ok}
  // solo la zona conectada con el centro abierto
  const ini=libreCerca(-18,-8),vis=new Uint8Array(libre.length),cola=[ini];vis[ini]=1;
  while(cola.length){const c=cola.pop(),i=c%GX,j=c/GX|0;for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,z=j+b;if(x<0||z<0||x>=GX||z>=GZ)continue;const k=z*GX+x;if(libre[k]&&!vis[k]){vis[k]=1;cola.push(k)}}}
  libre=vis;
}
function libreCerca(x,z){const c=cel(x,z);if(libre[c])return c;let m=-1,md=1e9;for(let k=0;k<libre.length;k++)if(libre[k]){const p=cen(k),d=(p.x-x)**2+(p.z-z)**2;if(d<md){md=d;m=k}}return m}
export function puntoLibre(){for(;;){const c=Math.random()*libre.length|0;if(libre[c])return cen(c)}}
export function camino(ax,az,bx,bz){
  const s=libreCerca(ax,az),e=libreCerca(bx,bz);if(s===e)return[cen(e)];
  const g=new Float32Array(libre.length).fill(1e9),de=new Int32Array(libre.length).fill(-1),ce=new Uint8Array(libre.length),H=[];
  const E=cen(e),h=c=>{const p=cen(c);return Math.hypot(p.x-E.x,p.z-E.z)};
  const mete=(c,f)=>{H.push([f,c]);let i=H.length-1;while(i){const p=(i-1)>>1;if(H[p][0]<=H[i][0])break;[H[p],H[i]]=[H[i],H[p]];i=p}};
  const saca=()=>{const r=H[0],u=H.pop();if(H.length){H[0]=u;let i=0;for(;;){let a=2*i+1,m=i;if(a<H.length&&H[a][0]<H[m][0])m=a;if(a+1<H.length&&H[a+1][0]<H[m][0])m=a+1;if(m===i)break;[H[m],H[i]]=[H[i],H[m]];i=m}}return r[1]};
  g[s]=0;mete(s,h(s));
  while(H.length){const c=saca();if(c===e)break;if(ce[c])continue;ce[c]=1;const i=c%GX,j=c/GX|0;
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++){if(!a&&!b)continue;const x=i+a,z=j+b;if(x<0||z<0||x>=GX||z>=GZ)continue;const k=z*GX+x;if(!libre[k]||(a&&b&&(!libre[j*GX+x]||!libre[z*GX+i])))continue;
      const n=g[c]+(a&&b?1.414:1);if(n<g[k]){g[k]=n;de[k]=c;mete(k,n+h(k))}}}
  if(de[e]<0)return[];const r=[];for(let c=e;c!==s;c=de[c])r.push(cen(c));return r.reverse();
}
export const cercano=(x,z)=>cen(libreCerca(x,z));
