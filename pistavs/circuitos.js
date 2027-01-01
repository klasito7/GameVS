// Los tres circuitos, dibujados alrededor de los objetos de la mesa. Puntos [x, z, altura].
export const CIRCUITOS=[
 {id:'mantel',n:'Vuelta al mantel',d:'Largo y rápido. Larga por abajo del servilletero, pasa bajo la botella y salta por la bolsa.',vueltas:3,
  P:[[-23.6,3,.45],[-23.6,-5,.35],[-23.8,-11.5,0],[-22.4,-17.6,0],[-17,-21,0],[-8,-21.6,0],[2,-20.2,0],[9,-21.2,0],[14.6,-19.3,0],[15.7,-14,0],[14.5,-7,0],[14.3,-1,0],[14.95,5,0],[16.9,9.2,0],[19.7,12.8,0],[20.5,17.4,0],[18.3,21.6,0],[13,24.2,0],[5,24.4,0],[-4,23.4,0],[-13,23.6,0],[-21,22.8,0],[-26,19,0],[-26.2,13.4,0],[-23.9,8,.3]]},
 {id:'termo',n:'Entre la torre y el termo',d:'Corto y trabado: horquillas pegadas a la torre, al termo y a la lata roja.',vueltas:4,
  P:[[-6,-15.9,0],[2,-14.7,0],[9,-15.6,0],[14,-16.4,0],[15.7,-13.6,0],[14.8,-9.6,0],[13.9,-5.8,0],[10.3,-4.7,0],[6.4,-3.5,0],[4.5,-.9,.3],[4.3,4,.36],[4.45,8.6,.34],[3.7,11.8,.05],[.4,13.3,0],[-3.6,13.1,0],[-9.5,12.3,0],[-14.6,10,0],[-17.1,5.2,0],[-17.45,-1,0],[-17.45,-7,0],[-16.9,-11.6,0],[-14.9,-16,0],[-10.8,-16.8,0]]},
 {id:'alturas',n:'Por arriba de todo',d:'Sube por un puente de bloques, cruza la lata roja por el techo y vuela en la rampa.',vueltas:3,
  P:[[-3,-21.6,0],[6,-21,0],[13,-19.6,0],[15.7,-14.8,0],[14.6,-7.4,0],[14.3,-1,0],[14.95,4.8,0],[17,9.3,0],[19.8,13,0],[20.4,17.6,0],[17.4,22.4,0],[12,24.5,0],[7.5,24.5,0,'rampa'],[1.5,23.9,1.15,'salto'],[-4,22.9,0],[-7.1,19.4,0],[-6.4,15.4,0],[-8.6,13,.35],[-11.7,11.8,.85],[-13.1,7.6,1.35],[-13,.5,1.75],[-13,-8,1.8],[-12.9,-12.2,1.62],[-12,-16.8,.95],[-9,-20.3,.3]]}
];
export const ANCHO=1.28; // medio ancho de pista, en unidades de mesa (12.8 m de ancho total)
const cr=(a,b,c,d,t)=>{const u=t*t,v=u*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*u+(-a+3*b-3*c+d)*v)};
export function trazar(c,relieve){
  const P=c.P,n=P.length,F=[];for(let i=0;i<n;i++){const a=P[(i+n-1)%n],b=P[i],d=P[(i+1)%n],e=P[(i+2)%n];for(let k=0;k<40;k++){const t=k/40;let y=b[2]+(d[2]-b[2])*(t*t*(3-2*t));if(b[3]==='rampa')y=d[2]*t*t*(1.6-.6*t);if(b[3]==='salto')y=0;F.push({x:cr(a[0],b[0],d[0],e[0],t),z:cr(a[1],b[1],d[1],e[1],t),y,k:b[3]})}}
  // remuestreo parejo
  let L=0;const ac=[0];for(let i=0;i<F.length;i++){const a=F[i],b=F[(i+1)%F.length];L+=Math.hypot(b.x-a.x,b.z-a.z);ac.push(L)}
  const N=Math.round(L/.25),S=[];let j=0;for(let i=0;i<N;i++){const s=i/N*L;while(ac[j+1]<s)j++;const a=F[j],b=F[(j+1)%F.length],t=(s-ac[j])/(ac[j+1]-ac[j]||1);const q={x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.k==='rampa'&&b.k==='salto'?a.y:a.y+(b.y-a.y)*t};S.push(q)}
  for(let i=0;i<N;i++){const a=S[(i+N-1)%N],b=S[(i+1)%N],l=Math.hypot(b.x-a.x,b.z-a.z)||1,lx=-(b.z-a.z)/l,lz=(b.x-a.x)/l;let m=0;for(let k=-4;k<=4;k++)m=Math.max(m,relieve(S[i].x+lx*ANCHO*k/4,S[i].z+lz*ANCHO*k/4));S[i].m=m}
  for(let i=0;i<N;i++){let m=0;for(let k=-14;k<=14;k++)m=Math.max(m,S[(i+k+N)%N].m);S[i].y=Math.max(S[i].y,m>.01?m+.02:0)+.024}
  // suaviza alturas (menos en el filo del salto)
  const filo=[];for(let i=0;i<N;i++)if(Math.abs(S[(i+1)%N].y-S[i].y)>.3)filo.push(i);for(let r=0;r<90;r++){const Y=S.map(q=>q.y);for(let i=0;i<N;i++){if(filo.some(f=>Math.abs(f-i)<12))continue;S[i].y=(Y[(i+N-1)%N]+2*Y[i]+Y[(i+1)%N])/4}}
  for(let i=0;i<N;i++){const a=S[(i+N-1)%N],b=S[(i+1)%N],q=S[i],l=Math.hypot(b.x-a.x,b.z-a.z)||1;q.tx=(b.x-a.x)/l;q.tz=(b.z-a.z)/l;q.lx=-q.tz;q.lz=q.tx;q.pe=Math.abs(b.y-a.y)>.3?0:(b.y-a.y)/l}
  for(const f of filo){S[f].corte=S[(f+1)%N].corte=true;S[f].pe=(S[f].y-S[(f+N-1)%N].y)/.25;S[(f+1)%N].pe=0}
  for(let i=0;i<N;i++){const a=S[(i+N-4)%N],b=S[(i+4)%N];let d=Math.atan2(b.tz,b.tx)-Math.atan2(a.tz,a.tx);d=Math.atan2(Math.sin(d),Math.cos(d));S[i].cu=d/(8*.25)}
  for(let i=0;i<N;i++){S[i].baranda=!S[i].corte&&(S[i].y-relieve(S[i].x,S[i].z)>.28||Math.min(30.5-Math.abs(S[i].x),S[i].z+24.5,26.5-S[i].z)<ANCHO+2.2)&&!(S[i].k2);S[i].piano=Math.abs(S[i].cu)>.09}
  // línea de carrera: estira la curva dentro del ancho
  const lim=ANCHO-.42,O=new Float32Array(N);for(let r=0;r<900;r++)for(let i=0;i<N;i++){const a=(i+N-6)%N,b=(i+6)%N,q=S[i],mx=(S[a].x+S[a].lx*O[a]+S[b].x+S[b].lx*O[b])/2,mz=(S[a].z+S[a].lz*O[a]+S[b].z+S[b].lz*O[b])/2;O[i]+=(Math.max(-lim,Math.min(lim,(mx-q.x)*q.lx+(mz-q.z)*q.lz))-O[i])*.5}
  const X=i=>S[i].x+S[i].lx*O[i],Z=i=>S[i].z+S[i].lz*O[i];for(let i=0;i<N;i++){const a=(i+N-5)%N,b=(i+5)%N;S[i].of=O[i];const x1=X(i)-X(a),z1=Z(i)-Z(a),x2=X(b)-X(i),z2=Z(b)-Z(i),d=Math.atan2(x1*z2-z1*x2,x1*x2+z1*z2);S[i].cl=Math.abs(d)/(Math.hypot(x1,z1)+Math.hypot(x2,z2))*2}
  return{S,N,L,paso:L/N,an:ANCHO,c}}
