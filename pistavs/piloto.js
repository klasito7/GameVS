// Conductor automático: sigue la línea de carrera y frena según la curva que viene.
import {cerca,ESC} from './fisica.js';
export function velocidades(T,d,ag){ // velocidad posible en cada muestra, en m/s
  const N=T.N,ds=T.paso*ESC,V=new Float32Array(N);for(let i=0;i<N;i++){const k=T.S[i].cl/ESC+1e-5,mu=1.05*d.mu*ag;let v=Math.sqrt(mu*9.81/k);const a=.5*1.2*d.cl/d.masa*mu;if(k>a)v=Math.sqrt(mu*9.81/(k-a));else v=99;V[i]=Math.min(99,v);const cr=-(T.S[(i+6)%N].y-2*T.S[i].y+T.S[(i+N-6)%N].y)*ESC/(6*ds)**2;if(cr>.002&&!T.S[i].corte)V[i]=Math.min(V[i],Math.sqrt(7/cr));if(T.S[i].corte)for(let q=-26;q<2;q++)V[(i+q+N)%N]=Math.min(V[(i+q+N)%N],23)}
  for(let r=0;r<2;r++)for(let i=N-1;i>=0;i--){const n=V[(i+1)%N],br=8.6*d.mu*ag+.0011*n*n*(d.cl>2?2:1);V[i]=Math.min(V[i],Math.sqrt(n*n+2*br*ds))}for(let i=0;i<N;i++)V[i]=Math.max(V[i],9);return V}
export function manejar(a,T,V,o={}){const S=T.S,N=T.N,i=a.idx,sp=Math.max(0,a.vf||0),la=Math.round((4+sp*.3)/ESC/T.paso),q=S[(i+la)%N],of=q.of*(o.li??1)+(o.lat||0),x=q.x+q.lx*of-a.p.x/ESC,z=q.z+q.lz*of-a.p.z/ESC;
  const w=a.q,fx=-2*(w.x*w.z+w.w*w.y),fz=-(1-2*(w.x*w.x+w.y*w.y));const an=Math.atan2(fx*z-fz*x,fx*x+fz*z);const ld=Math.hypot(x,z)*ESC,mxd=.075+6.72/(sp+8)**1.05;a.dir=Math.max(-1,Math.min(1,Math.atan(2*2.8*Math.sin(Math.max(-1.5,Math.min(1.5,an)))/ld)*1.22/mxd));
  const v=V[(i+Math.round(sp*.1/ESC/T.paso))%N]*(o.ri||1),e=v-sp;a.acel=e>0?Math.min(1,.35+e*.3):0;a.freno=e<-.7?Math.min(1,-e*.28):0;if(Math.abs(an)>.5)a.acel*=.55;a.mano=false}
