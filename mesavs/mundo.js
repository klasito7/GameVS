// La mesa: objetos, texturas, luces y la pieza alrededor.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {caja,cil,caps,relieve,formas,armarGrilla} from './fisica.js';

let _s=7;const az=()=>{_s=(_s*16807)%2147483647;return _s/2147483647};
export function lienzo(w,h,fn,{rep,color=true,ani=4}={}){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(color)t.colorSpace=T.SRGBColorSpace;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}t.anisotropy=ani;return t}
// textura de relieve a partir de una función de altura que repite
function normales(n,alto,f,rep){const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=f(x/n,y/n);
  return lienzo(n,n,g=>{const I=g.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=h[y*n+(x+1)%n]-h[y*n+(x+n-1)%n],b=h[((y+1)%n)*n+x]-h[((y+n-1)%n)*n+x],i=(y*n+x)*4,l=Math.hypot(a*alto,b*alto,1);I.data[i]=127-a*alto/l*127;I.data[i+1]=127+b*alto/l*127;I.data[i+2]=127+127/l;I.data[i+3]=255}g.putImageData(I,0,0)},{rep,color:false})}

export function armarMundo(escena,render,archivo){
  const tl=new T.TextureLoader(),sol=[],por=new Map();
  const mat=(k,o,C=T.MeshStandardMaterial)=>{if(!por.has(k))por.set(k,{m:new C(o),g:[]});return por.get(k)};
  const M=new T.Matrix4(),Q=new T.Quaternion(),Eu=new T.Euler();
  const pon=(k,g,x=0,y=0,z=0,rx=0,ry=0,rz=0)=>{Q.setFromEuler(Eu.set(rx,ry,rz,'YXZ'));M.compose(new T.Vector3(x,y,z),Q,new T.Vector3(1,1,1));g=g.index?g.toNonIndexed():g;for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);g.applyMatrix4(M);por.get(k).g.push(g);return g};
  const suelto=(g,m,x=0,y=0,z=0,sombra=true)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=sombra;o.receiveShadow=true;escena.add(o);return o};

  // ---------- materiales
  const pino=lienzo(512,512,(g,w,h)=>{g.fillStyle='#e3c48e';g.fillRect(0,0,w,h);for(let i=0;i<90;i++){const y=az()*h;g.strokeStyle=`rgba(${150+az()*40|0},${95+az()*40|0},${45+az()*20|0},${.08+az()*.28})`;g.lineWidth=1+az()*7;g.beginPath();g.moveTo(0,y);for(let x=0;x<=w;x+=32)g.lineTo(x,y+Math.sin(x*.008+i)*7);g.stroke()}for(let i=0;i<2500;i++){g.fillStyle=`rgba(120,75,35,${az()*.14})`;g.fillRect(az()*w,az()*h,3+az()*26,1)}},{rep:[1,1]});
  const testa=lienzo(256,256,(g,w,h)=>{g.fillStyle='#b79a78';g.fillRect(0,0,w,h);for(let r=20;r<420;r+=11+az()*13){g.strokeStyle=`rgba(85,58,38,${.3+az()*.4})`;g.lineWidth=2+az()*5;g.beginPath();g.arc(w*.2,-60,r,0,7);g.stroke()}for(let i=0;i<1800;i++){g.fillStyle=`rgba(60,40,25,${az()*.2})`;g.fillRect(az()*w,az()*h,2,2)}},{rep:[1,1]});
  mat('pino',{map:pino,roughness:.72});mat('testa',{map:testa,roughness:.85});
  mat('negro',{color:0x17181a,roughness:.42});mat('goma',{color:0x1d1d1f,roughness:.8});
  mat('acero',{color:0xc9ccd0,metalness:1,roughness:.24});mat('alu',{color:0xd6d8db,metalness:1,roughness:.34});
  mat('rojo',{color:0xc3121c,roughness:.3});mat('verdelima',{color:0x8ed916,roughness:.35});
  mat('crema',{color:0xe8dfcb,roughness:.7});mat('gris',{color:0x8b8e92,roughness:.5});mat('hierro',{color:0x24211f,metalness:.55,roughness:.55});

  // ---------- mesa
  const arr=normales(256,2.6,(x,y)=>{const t=6.2832;return Math.abs(Math.sin(t*(x*2+.35*Math.sin(t*y)+.2*Math.sin(t*3*y))))*.9+Math.abs(Math.sin(t*(y*3+x+.3*Math.sin(t*2*x))))*.6+Math.sin(t*(7*x+5*y))*.16+Math.sin(t*(11*y-6*x))*.12},[3.2,2.6]);
  const madera=tl.load(archivo('mesa-madera.jpg'));madera.colorSpace=T.SRGBColorSpace;madera.wrapS=madera.wrapT=T.RepeatWrapping;madera.repeat.set(1.6,2);madera.anisotropy=8;
  // trama de arpillera
  const N=512,H=26,trama=(x,y)=>{const u=x*H,v=y*H,i=Math.floor(u),j=Math.floor(v),a=Math.sin((u-i)*Math.PI),b=Math.sin((v-j)*Math.PI),arriba=(i+j)%2;return arriba?[a*(.55+.45*b),0]:[b*(.55+.45*a),1]};
  const hilo=Array.from({length:H*2},()=>.82+az()*.3);
  const tela=lienzo(N,N,g=>{const I=g.createImageData(N,N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){const[h,q]=trama(x/N,y/N),k=hilo[q?H+(y*H/N|0):(x*H/N|0)]*(.5+.56*h)*(.95+az()*.1),i=(y*N+x)*4;I.data[i]=186*k;I.data[i+1]=163*k;I.data[i+2]=124*k;I.data[i+3]=255}g.putImageData(I,0,0)},{rep:[61/4.2,24.1/4.2],ani:8});
  const telaN=normales(256,1.6,(x,y)=>trama(x,y)[0],[61/4.2,24.1/4.2]);
  const mMad=new T.MeshStandardMaterial({map:madera,color:0xb9a49c,roughness:.44,normalMap:arr,normalScale:new T.Vector2(.3,.3)});
  const mTela=new T.MeshStandardMaterial({map:tela,normalMap:telaN,roughness:.82,normalScale:new T.Vector2(.9,.9)});

  const borde=new T.Shape(),X=30.5,Z0=-24.5,Z1=26.5,R=3;
  borde.moveTo(-X+R,-Z0);borde.lineTo(X-R,-Z0);borde.quadraticCurveTo(X,-Z0,X,-Z0-R);borde.lineTo(X,-Z1+R);borde.quadraticCurveTo(X,-Z1,X-R,-Z1);borde.lineTo(-X+R,-Z1);borde.quadraticCurveTo(-X,-Z1,-X,-Z1+R);borde.lineTo(-X,-Z0-R);borde.quadraticCurveTo(-X,-Z0,-X+R,-Z0);
  const gm=new T.ExtrudeGeometry(borde,{depth:2.2,bevelEnabled:false,curveSegments:8});gm.rotateX(-Math.PI/2);gm.translate(0,-2.2,0);
  {const p=gm.attributes.position,u=gm.attributes.uv,u1=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u.setXY(i,(p.getX(i)+X)/61,(26.5-p.getZ(i))/51);u1[i*2]=u.getX(i);u1[i*2+1]=u.getY(i)}gm.setAttribute('uv1',new T.BufferAttribute(u1,2))}
  const mesa=suelto(gm,mMad,0,0,0,false);
  const gt=new T.PlaneGeometry(61,24.1);gt.rotateX(-Math.PI/2);{const p=gt.attributes.position,u1=new Float32Array(p.count*2);for(let i=0;i<p.count;i++){u1[i*2]=(p.getX(i)+X)/61;u1[i*2+1]=(26.5-(p.getZ(i)-.65))/51}gt.setAttribute('uv1',new T.BufferAttribute(u1,2))}
  suelto(gt,mTela,0,.012,-.65,false);

  // bordado: flores blancas, tallos y puntada en zigzag
  const bord=lienzo(2048,832,(g,w,h)=>{
    const S=w/61,hl=(x0,y0,x1,y1,c,l)=>{g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.moveTo(x0,y0);g.lineTo(x1,y1);g.stroke()};g.lineCap='round';
    const flor=(x,y,r)=>{for(let p=0;p<6;p++){const a=p*1.047+x;for(let k=-7;k<=7;k++){const b=a+k*.055;hl(x+Math.cos(b)*r*.2,y+Math.sin(b)*r*.2,x+Math.cos(a+k*.05)*r*(1-Math.abs(k)*.045),y+Math.sin(a+k*.05)*r*(1-Math.abs(k)*.045),k%2?'#fbf7ee':'#dcd4c4',2.6)}}for(let i=0;i<46;i++){const a=az()*7,q=az()*r*.2;g.fillStyle=i%2?'#c9a03c':'#a67c22';g.fillRect(x+Math.cos(a)*q-2,y+Math.sin(a)*q-2,4,4)}};
    const tallo=(x,y,a,n)=>{let px=x,py=y;for(let i=0;i<n;i++){a+=Math.sin(i*.16)*.055;const nx=px+Math.cos(a)*9,ny=py+Math.sin(a)*9;hl(px,py,nx,ny,i%2?'#8d8342':'#a39a55',5);if(i%9===5){const s=i%2?1:-1;for(let k=0;k<12;k++){const b=a+s*(.5+k*.03);const lx=nx+Math.cos(a+s*.9)*k*3.2,ly=ny+Math.sin(a+s*.9)*k*3.2;hl(lx,ly,lx+Math.cos(b)*(15-Math.abs(k-5)*2),ly+Math.sin(b)*(15-Math.abs(k-5)*2),k%2?'#9a8e44':'#7d7434',3)}}px=nx;py=ny}};
    for(const[a,b]of[[0,0],[w,Math.PI]]){const q=b?-1:1;tallo(a+q*90,h*.94,-Math.PI/2+q*.25,70);tallo(a+q*150,h*.5,b?Math.PI+.4:-.4,46);tallo(a+q*120,h*.75,b?Math.PI:-.1,40);
      for(const[x,y,r]of[[150,150,62],[300,470,66],[110,500,50],[210,700,56],[430,300,46]])flor(a+q*x,y,r)}
    for(const y of[14,h-14])for(let x=0;x<w;x+=12)hl(x,y-9,x+6,y+9,'#b99e6a',2.4),hl(x+6,y+9,x+12,y-9,'#b99e6a',2.4);
  },{ani:8});
  const gb=new T.PlaneGeometry(61,24.1);gb.rotateX(-Math.PI/2);suelto(gb,new T.MeshStandardMaterial({map:bord,transparent:true,roughness:.75,depthWrite:false}),0,.022,-.65,false);
  // nylon transparente: solo agrega brillo
  const gp=new T.PlaneGeometry(60.6,50.6);gp.rotateX(-Math.PI/2);
  const nylon=suelto(gp,new T.MeshStandardMaterial({color:0,roughness:.27,normalMap:arr,normalScale:new T.Vector2(.5,.5),transparent:true,opacity:.5,blending:T.AdditiveBlending,depthWrite:false,envMapIntensity:.8}),0,.035,1,false);nylon.receiveShadow=false;nylon.renderOrder=2;

  // ---------- bloques de madera
  const BL=5.5,BA=1.85,BH=1.1;
  const bloque=(x,y,z,ry,modo=0)=>{ // 0 acostado, 1 de canto, 2 parado
    const d=modo===0?[BL,BH,BA]:modo===1?[BL,BA,BH]:[BA,BL,BH];
    const g=new RoundedBoxGeometry(d[0]-.03,d[1]-.02,d[2]-.03,1,.05),u=g.attributes.uv,n=g.attributes.normal,ox=az(),oy=az(),L=[],E=[];
    for(let i=0;i<u.count;i+=3){const ej=modo===2?Math.abs(n.getY(i))+Math.abs(n.getY(i+1)):Math.abs(n.getX(i))+Math.abs(n.getX(i+1));const test=ej>1.5;for(let k=i;k<i+3;k++){if(!test){let a=u.getX(k),b=u.getY(k);if(modo===2)[a,b]=[b,a];u.setXY(k,a*.8+ox,b*.28+oy)}else u.setXY(k,u.getX(k)*.5+ox,u.getY(k)*.4+oy*.5);(test?E:L).push(k)}}
    for(const[k,ix]of[['pino',L],['testa',E]]){if(!ix.length)continue;const q=new T.BufferGeometry();for(const a of['position','normal','uv']){const s=g.attributes[a],it=s.itemSize,o=new Float32Array(ix.length*it);ix.forEach((v,i)=>{for(let c=0;c<it;c++)o[i*it+c]=s.array[v*it+c]});q.setAttribute(a,new T.BufferAttribute(o,it))}pon(k,q,x,y+d[1]/2,z,0,ry,0)}
    return d};
  const suel=(x,z,ry,modo=0,y=0)=>{const d=bloque(x,y,z,ry,modo);caja(x,z,d[0],d[2],y,y+d[1],ry,'madera')};
  const TX=.5,TZ=-9;
  for(let c=0;c<18;c++)for(let i=-1;i<2;i++){const j=(az()-.5)*.22,k=(az()-.5)*.03;if((c===4&&i===0)||(c===9&&i===1)||(c===12&&i===-1))continue;c%2?bloque(TX+j,c*BH,TZ+i*1.84,k):bloque(TX+i*1.84,c*BH,TZ+j,Math.PI/2+k)}
  caja(TX,TZ,5.6,5.6,0,18*BH,0,'madera');
  // escalera de bloques que se cayeron de la torre
  suel(4.6,-11,Math.PI/2);suel(6.5,-11.1,Math.PI/2);suel(4.55,-11.2,Math.PI/2+.03,0,BH);
  suel(4.5,-6.2,Math.PI/2-.04);suel(4.5,-6.3,Math.PI/2+.03,0,BH);suel(4.4,-6.2,Math.PI/2,0,BH*2);suel(6.4,-5.9,Math.PI/2+.06);suel(6.4,-5.95,Math.PI/2,0,BH);suel(8.3,-5.7,Math.PI/2-.05);
  // coberturas
  for(const a of[[-20,-16,.35,1],[-25.5,-9.5,1.45,1],[-17.5,8.6,-.25,1],[-26,12.4,1.3],[-25.8,12.3,1.35,1,BH],[-5.5,13,.1,1],[7.6,11.4,-.12,1],[17,-18.4,.5,1],[5.5,-18.6,1.2,1],[-8.5,-18.5,-.3,1],[-9.5,-18.1,1.2],[24.5,13.3,.3,1],[14.6,2.2,1.25,1],[-18.6,-3,1.5],[-6.5,22.4,.15,1],[-18,22,1,1],[23.5,-19.6,-.9],[23.7,-19.5,-.5,0,BH],[-14,13.8,1.5],[10,23.2,.9,1],[-28,-20,.2]])suel(a[0],a[1],a[2],a[3]||0,a[4]||0);
  for(const a of[[-1.5,-17.5,.2],[-22.5,6.2,-.3],[11.3,-15,.4]]){suel(a[0],a[1],a[2],2)}

  // ---------- control remoto
  const rb=(k,a,b,c,r,x,y,z,ry=0,s=3)=>pon(k,new RoundedBoxGeometry(a,b,c,s,r),x,y,z,0,ry,0);
  rb('negro',9.6,1,2.7,.42,-7.2,.5,-10.7);caja(-7.2,-10.7,9.5,2.6,0,1,0,'plastico');
  const bot=(x,z,r,k='goma')=>pon(k,new T.CylinderGeometry(r,r,.12,14),x,1.03,z);
  pon('goma',new T.TorusGeometry(.85,.09,6,26),-4.9,1.02,-10.7,Math.PI/2);bot(-4.9,-10.7,.5);bot(-3.1,-10.7,.32,'gris');
  for(let i=0;i<4;i++)for(let j=-1;j<2;j++)bot(-6.7-i*.95,-10.7+j*.75,.25,i===3&&j===0?'rojo':i===3?'crema':'goma');
  // ---------- encendedores
  const ence=(k,x,z,ry)=>{rb(k,1.65,1,3.9,.45,x+Math.sin(ry)*.55,.5,z+Math.cos(ry)*.55,ry);rb('acero',1.5,.9,1.1,.2,x-Math.sin(ry)*1.9,.48,z-Math.cos(ry)*1.9,ry,1);pon('goma',new T.CylinderGeometry(.34,.34,.9,12),x-Math.sin(ry)*1.5,.75,z-Math.cos(ry)*1.5,Math.PI/2,ry+Math.PI/2,0);caja(x,z,1.65,5,0,1,ry,'plastico')};
  ence('verdelima',-13.1,-12,Math.PI);ence('rojo',-12.5,2.4,.05);
  // ---------- lata roja de tabaco con librillo encima
  const lataR=lienzo(512,768,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#7c0d10');q.addColorStop(.5,'#b81d16');q.addColorStop(1,'#5d0a0c');g.fillStyle=q;g.fillRect(0,0,w,h);for(let i=0;i<140;i++){g.strokeStyle=`rgba(${az()>.5?'20,4,4':'240,90,40'},${az()*.28})`;g.lineWidth=2+az()*9;g.beginPath();const y=az()*h;g.moveTo(0,y);g.bezierCurveTo(w*.3,y-60*az(),w*.6,y+60*az(),w,y+30*az());g.stroke()}g.save();g.translate(w/2,h/2);g.rotate(Math.PI/2);g.fillStyle='#f6ece0';g.font='900 150px Impact,"Arial Narrow",sans-serif';g.textAlign='center';g.fillText('MESAVS',0,40);g.font='600 38px Arial';g.fillText('GUERRA LENTA · 24 HOJAS',0,95);g.restore()});
  mat('latarojaT',{map:lataR,metalness:.5,roughness:.36});mat('latarojaB',{color:0x8f1512,metalness:.6,roughness:.34});
  rb('latarojaB',5.5,1.5,8.5,.5,-13,.75,-4.7,.04);{const g=new T.PlaneGeometry(5,8);pon('latarojaT',g,-13,1.51,-4.7,-Math.PI/2,.04)}caja(-13,-4.7,5.4,8.4,0,1.52,.04,'metal');
  const carton=(txt,c1,c2)=>lienzo(512,160,(g,w,h)=>{g.fillStyle=c1;g.fillRect(0,0,w,h);for(let i=0;i<900;i++){g.fillStyle=`rgba(70,45,20,${az()*.16})`;g.fillRect(az()*w,az()*h,5,1)}g.fillStyle=c2;g.font='900 74px Georgia,serif';g.textAlign='center';g.fillText(txt,w/2,104)});
  mat('librillo',{map:carton('PAPEL','#cfa76a','#7d1712'),roughness:.8});rb('librillo',6.2,.62,1.9,.08,-12.9,1.83,-5.4,.03,1);caja(-12.9,-5.4,6.2,1.9,1.5,2.14,.03,'carton');
  suel(-16.9,-3,Math.PI/2+.04); // escalón para subir a la lata
  // ---------- cenicero
  mat('ceniza',{map:lienzo(256,256,(g,w,h)=>{g.fillStyle='#8f8d88';g.fillRect(0,0,w,h);for(let i=0;i<5000;i++){const v=az()*150|0;g.fillStyle=`rgba(${v+40},${v+38},${v+34},.55)`;g.beginPath();g.arc(az()*w,az()*h,az()*3,0,7);g.fill()}}),roughness:1});
  pon('crema',new T.LatheGeometry([[1.9,0],[2.35,.1],[2.45,.9],[2.3,.92],[2.2,.6]].map(a=>new T.Vector2(...a)),36),-3.6,0,-3.2);pon('ceniza',new T.CylinderGeometry(2.24,2.24,.62,30),-3.6,.33,-3.2);cil(-3.6,-3.2,2.4,0,.66,'ceniza');
  pon('librillo',new T.CylinderGeometry(.24,.16,3,10),-4.5,.86,-2.5,Math.PI/2-.12,-.8);for(const[x,z,r]of[[-4.1,-4.1,.3],[-2.6,-3.3,1.4]])pon('alu',new T.TorusGeometry(.34,.1,6,16),x,.7,z,Math.PI/2,r),pon('alu',new T.TorusGeometry(.24,.09,6,14),x+.5,.7,z+.1,Math.PI/2,r);
  // ---------- bandeja con cielo
  const cielo=lienzo(1024,784,(g,w,h)=>{const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#3f6db4');q.addColorStop(1,'#86b3e2');g.fillStyle=q;g.fillRect(0,0,w,h);const nube=(x,y,s)=>{for(let i=0;i<150;i++){const a=az()*7,r=Math.sqrt(az()),X=x+Math.cos(a)*r*s*1.5,Y=y+Math.sin(a)*r*s*.6,R=s*(.16+az()*.24)*(1.2-r*.6),k=g.createRadialGradient(X,Y-R*.3,0,X,Y,R);k.addColorStop(0,'rgba(255,255,255,.5)');k.addColorStop(1,'rgba(235,240,248,0)');g.fillStyle=k;g.fillRect(X-R,Y-R,R*2,R*2)}};nube(270,210,150);nube(740,590,170);nube(800,180,70);nube(190,640,80);for(let i=0;i<260;i++){g.fillStyle=`rgba(60,60,40,${az()*.5})`;g.fillRect(az()*w,az()*h,1+az()*3,1+az()*2)}});
  const BX=-4.2,BZ=4.9;
  {const rr=(a,b,r)=>{const s=new T.Shape();s.moveTo(-a+r,-b);s.lineTo(a-r,-b);s.quadraticCurveTo(a,-b,a,-b+r);s.lineTo(a,b-r);s.quadraticCurveTo(a,b,a-r,b);s.lineTo(-a+r,b);s.quadraticCurveTo(-a,b,-a,b-r);s.lineTo(-a,-b+r);s.quadraticCurveTo(-a,-b,-a+r,-b);return s};
   const fondo=new T.ShapeGeometry(rr(6.5,4.9,1.9),8),u=fondo.attributes.uv,p=fondo.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,(p.getX(i)+6.5)/13,(p.getY(i)+4.9)/9.8);mat('cielo',{map:cielo,roughness:.22,metalness:.1});pon('cielo',fondo,BX,.16,BZ,-Math.PI/2);
   const a=rr(6.9,5.3,2.2);a.holes.push(rr(6.5,4.9,1.9));mat('bandeja',{color:0x4f7fc0,roughness:.24,metalness:.2});pon('bandeja',new T.ExtrudeGeometry(a,{depth:.72,bevelEnabled:true,bevelSize:.07,bevelThickness:.07,bevelSegments:2,curveSegments:8}),BX,.07,BZ,-Math.PI/2)}
  caja(BX,BZ,13,9.8,0,.16,0,'metal');for(const[x,z,a,b]of[[0,5.1,13.8,.45],[0,-5.1,13.8,.45],[6.7,0,.45,10],[-6.7,0,.45,10]])caja(BX+x,BZ+z,a,b,0,.86,0,'metal');
  for(let y=0;y<2;y++)pon('negro',new T.CylinderGeometry(1.55,1.55,1,40),-2.3,.68+y*1.06,3.6);for(let i=0;i<30;i++)pon('goma',new T.BoxGeometry(.08,.8,.08),-2.3+Math.cos(i*.2094)*1.56,1.74,3.6+Math.sin(i*.2094)*1.56,0,-i*.2094);cil(-2.3,3.6,1.55,.1,2.25,'metal');
  rb('negro',3.6,.2,.34,.08,-6.6,.27,6.3,.03,1);for(let i=0;i<9;i++)pon('goma',new T.BoxGeometry(.9,.12,.05),-4.4,.26,6+i*.075);
  // ---------- sobre negro y tubo
  rb('goma',3,.22,8.4,.08,4.6,.13,4.6,.05,1);caja(4.6,4.6,3,8.4,0,.24,.05,'plastico');
  pon('negro',new T.CylinderGeometry(.4,.27,6.6,18),2.4,.42,-1.9,0,.03,Math.PI/2);caja(2.4,-1.9,6.6,.7,0,.8,.03,'plastico');

  // ---------- termo
  const TEX=9.6,TEZ=6.9,stik=lienzo(2048,1024,(g,w,h)=>{g.fillStyle='#b9bcc0';g.fillRect(0,0,w,h);for(let i=0;i<700;i++){g.fillStyle=`rgba(${az()>.5?'255,255,255':'70,74,80'},${az()*.12})`;g.fillRect(0,az()*h,w,1+az()*2)}
    const pega=(x,y,r,fn)=>{g.save();g.translate(x,y);g.rotate(r);g.textAlign='center';g.textBaseline='middle';fn();g.restore()};
    const circ=(r,c)=>{g.fillStyle=c;g.beginPath();g.arc(0,0,r,0,7);g.fill()};
    pega(300,320,-.1,()=>{circ(150,'#f4efe6');circ(136,'#b3121d');g.fillStyle='#f4efe6';g.font='900 64px Impact,sans-serif';g.fillText('FRAGO',0,-28);g.fillText('TIME',0,38)});
    pega(760,250,.08,()=>{g.fillStyle='#16181b';g.fillRect(-190,-70,380,140);g.fillStyle='#7fd428';g.font='italic 900 92px Impact,sans-serif';g.fillText('A FONDO',0,6)});
    pega(1240,330,.05,()=>{circ(140,'#f4efe6');g.strokeStyle='#16181b';g.lineWidth=12;g.beginPath();g.arc(0,0,122,0,7);g.stroke();g.fillStyle='#16181b';g.font='900 150px Arial';g.fillText('07',0,8)});
    pega(1730,300,-.12,()=>{g.fillStyle='#f4efe6';g.beginPath();for(let i=0;i<10;i++){const r=i%2?70:160,a=i*.628-1.57;g.lineTo(Math.cos(a)*r,Math.sin(a)*r)}g.fill();g.fillStyle='#b3121d';g.font='900 44px Arial';g.fillText('MATE',0,10)});
    pega(480,740,.06,()=>{g.fillStyle='#f4efe6';g.beginPath();g.ellipse(0,0,210,120,0,0,7);g.fill();g.fillStyle='#16181b';g.font='900 66px Georgia';g.fillText('ZONA SUR',0,4)});
    pega(1010,720,-.06,()=>{g.fillStyle='#b3121d';g.fillRect(-150,-100,300,200);g.fillStyle='#f4efe6';g.font='900 56px Impact,sans-serif';g.fillText('AGUA A',0,-34);g.font='900 92px Impact,sans-serif';g.fillText('80°',0,46)});
    pega(1500,740,.1,()=>{circ(118,'#16181b');g.strokeStyle='#f4efe6';g.lineWidth=14;g.beginPath();g.arc(0,0,72,.5,5.4);g.stroke();g.fillStyle='#f4efe6';g.fillRect(-8,-60,16,90)});
  },{ani:8});
  mat('termo',{map:stik,metalness:.55,roughness:.3});pon('termo',new T.CylinderGeometry(3.7,3.7,16,56,1,true),TEX,8.4,TEZ,0,2.2);pon('acero',new T.CylinderGeometry(3.7,3.5,.4,56),TEX,.2,TEZ);
  pon('negro',new T.LatheGeometry([[3.74,16.3],[3.9,16.5],[3.9,18.3],[3.5,18.6],[3.5,20.3],[3.25,20.7],[0,20.8]].map(a=>new T.Vector2(...a)),48),TEX,0,TEZ);for(let i=0;i<44;i++)pon('goma',new T.BoxGeometry(.16,1.5,.2),TEX+Math.cos(i*.1428)*3.52,19.4,TEZ+Math.sin(i*.1428)*3.52,0,-i*.1428);
  rb('rojo',1.3,.7,3.6,.34,TEX+.5,21,TEZ-.9,-.9);
  {const c=new T.CatmullRomCurve3([[-3.8,17.6,0],[-5.8,17.8,0],[-6.4,16,0],[-6.2,11,0],[-5.9,9.4,0]].map(a=>new T.Vector3(...a)));const g=new T.TubeGeometry(c,24,.5,8);g.scale(1,1,1.7);pon('negro',g,TEX,0,TEZ,0,.7)}
  cil(TEX,TEZ,3.75,0,20.8,'metal');

  // ---------- latas de cerveza
  const lab=lienzo(1024,1024,(g,w,h)=>{g.fillStyle='#eceae4';g.fillRect(0,0,w,h);g.strokeStyle='rgba(120,20,25,.16)';g.lineWidth=5;for(let k=0;k<2;k++)for(let a=0;a<40;a++){const X=256+k*512;g.beginPath();g.moveTo(X,300);g.lineTo(X+Math.cos(a*.157)*360,300+Math.sin(a*.157)*360);g.stroke()}
    g.fillStyle='#d99a12';g.fillRect(0,760,w,h);g.fillStyle='#a2121c';g.fillRect(0,735,w,26);for(let k=0;k<2;k++){g.save();g.translate(256+k*512,430);g.fillStyle='#a2121c';g.beginPath();g.ellipse(0,0,205,132,0,0,7);g.fill();g.strokeStyle='#eceae4';g.lineWidth=7;g.beginPath();g.ellipse(0,0,188,116,0,0,7);g.stroke();g.fillStyle='#f6f2ea';g.textAlign='center';g.font='900 104px Georgia,serif';g.fillText('BIRRA',0,22);g.font='600 32px Arial';g.fillText('BIEN FRÍA',0,68);g.fillStyle='#7c2b0c';g.font='700 40px Arial';g.fillText('473 ml',0,455);g.restore()}for(let i=0;i<700;i++){g.fillStyle=`rgba(255,255,255,${az()*.35})`;g.beginPath();g.arc(az()*w,az()*h,1+az()*3,0,7);g.fill()}},{ani:8});
  mat('lata',{map:lab,metalness:.35,roughness:.3});
  const lata=(x,z,ry)=>{const r=2.4;pon('lata',new T.CylinderGeometry(r,r,9,44,1,true),x,5.3,z,0,ry);pon('alu',new T.LatheGeometry([[0,.2],[1.6,.3],[1.8,0],[2.4,.8]].map(a=>new T.Vector2(...a)),44),x,0,z);pon('alu',new T.LatheGeometry([[2.4,9.8],[1.98,10.8],[2.05,11],[1.95,11.1],[1.85,10.75],[0,10.7]].map(a=>new T.Vector2(...a)),44),x,0,z);pon('goma',new T.CylinderGeometry(.62,.62,.05,20),x+Math.cos(ry)*.95,10.76,z-Math.sin(ry)*.95);pon('alu',new T.TorusGeometry(.45,.12,6,18),x-Math.cos(ry)*.4,10.84,z+Math.sin(ry)*.4,Math.PI/2);cil(x,z,2.42,0,11,'metal')};
  lata(-20.4,15.2,.6);lata(10.8,-9.6,2.4);

  // ---------- vidrio
  const vid=(c,o,r=.06)=>new T.MeshStandardMaterial({color:c,transparent:true,opacity:o,roughness:r,metalness:0,envMapIntensity:1.7,depthWrite:false});
  const botella=(pts,m,pad)=>{const g=new T.LatheGeometry(pts.map(a=>new T.Vector2(...a)),44);const o=new T.Mesh(g,m);o.castShadow=false;o.renderOrder=pad||3;return o};
  const PB=[[0,.5],[1.6,.15],[2.6,.1],[2.8,.5],[2.8,11.6],[2.55,13],[1.5,14.8],[1.1,16.2],[1.05,20]];
  const b1=new T.Group();b1.position.set(0,0,17.8);
  const liq=new T.MeshStandardMaterial({color:0xc99a1c,transparent:true,opacity:.72,roughness:.1,envMapIntensity:.8});
  {const l=new T.Mesh(new T.CylinderGeometry(2.62,2.5,5.6,40),liq);l.position.y=3.2;l.renderOrder=3;b1.add(l);b1.add(botella(PB,vid(0xe9efe2,.26),4));
   const tap=new T.Mesh(new T.LatheGeometry([[1.1,15.6],[1.22,15.7],[1.22,20.3],[1.1,20.6],[0,20.6]].map(a=>new T.Vector2(...a)),32),new T.MeshStandardMaterial({color:0x3fb7b4,roughness:.3,metalness:.45}));tap.castShadow=true;b1.add(tap);
   const et=lienzo(512,768,(g,w,h)=>{g.fillStyle='#2f9fa0';g.fillRect(0,0,w,h*.52);g.fillStyle='#d9532c';g.fillRect(0,h*.52,w,h*.48);g.fillStyle='#f5f1e8';g.textAlign='center';g.font='900 120px Arial';['DUL','CE','AÑO','27'].forEach((t,i)=>g.fillText(t,w/2,150+i*165));});
   const e=new T.Mesh(new T.CylinderGeometry(2.83,2.83,7,30,1,true,0,1.7),new T.MeshStandardMaterial({map:et,roughness:.6}));e.position.y=6.6;e.rotation.y=2.3;e.castShadow=true;b1.add(e);escena.add(b1)}
  cil(0,17.8,2.8,0,13,'vidrio');cil(0,17.8,1.2,13,20.6,'vidrio');
  // botella acostada en el soporte de herraduras
  {const A=new T.Vector3(27.3,3.1,7.2),B=new T.Vector3(15.9,9.2,-7.6),dir=B.clone().sub(A).normalize(),g=new T.Group();g.position.copy(A).addScaledVector(dir,-.4);g.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),dir);
   const l=new T.Mesh(new T.CylinderGeometry(2.6,2.6,10.8,40),new T.MeshStandardMaterial({color:0xb98a10,transparent:true,opacity:.8,roughness:.1}));l.position.y=5.8;l.renderOrder=3;g.add(l,botella(PB,vid(0xdfd28a,.3),4));
   const tap=new T.Mesh(new T.LatheGeometry([[1.12,15.2],[1.25,15.3],[1.25,20.2],[0,20.3]].map(a=>new T.Vector2(...a)),30),new T.MeshStandardMaterial({color:0x9a7a3a,metalness:.8,roughness:.35}));tap.castShadow=true;g.add(tap);
   const et=lienzo(640,512,(c,w,h)=>{c.fillStyle='#f1eee6';c.fillRect(0,0,w,h);c.fillStyle='#1b1b1d';c.textAlign='center';c.font='900 92px Georgia';c.fillText('CASA VIEJA',w/2,150);c.font='600 40px Georgia';c.fillText('blanco de mesa',w/2,215);for(let i=0;i<46;i++)c.fillRect(190+i*5.6,360,1+az()*4,100);for(let i=0;i<5;i++)c.fillRect(120,255+i*18,400-az()*120,5)});
   const e=new T.Mesh(new T.CylinderGeometry(2.84,2.84,5.6,30,1,true,0,2.4),new T.MeshStandardMaterial({map:et,roughness:.6}));e.position.y=5.4;e.rotation.y=3.4;e.castShadow=true;g.add(e);escena.add(g);
   const pt=d=>A.clone().addScaledVector(dir,d).toArray();caps(pt(2),pt(10),2.8);caps(pt(13),pt(19),1.25);
   const herr=(x,y,z,rx,ry,rz,r=3.4)=>{const g=new T.TorusGeometry(r,.46,8,30,4.2);g.scale(1,1.15,.62);pon('hierro',g,x,y,z,rx,ry,rz)};
   herr(20.6,.3,3.2,Math.PI/2,0,1);herr(25.5,.3,9.2,Math.PI/2,0,-1.2);herr(18.6,4.3,-3.9,0,-.75,2.6,3);herr(27,3.4,7.1,0,-.75,2.6,3.3);pon('hierro',new T.BoxGeometry(.5,.45,13),22.4,.25,1.9,0,.68);
   cil(16.6,-1.9,.45,0,7,'metal');cil(20.9,-5.7,.45,0,7,'metal');pon('hierro',new T.CylinderGeometry(.4,.45,7,10),16.6,3.5,-1.9);pon('hierro',new T.CylinderGeometry(.4,.45,7,10),20.9,3.5,-5.7)}
  // vaso facetado
  {const s=[],s2=[];for(let i=0;i<=72;i++){const a=i/72*6.2832,r=i%2?2.86:3;s.push([Math.cos(a)*r,Math.sin(a)*r])}
   const g=new T.BufferGeometry(),p=[],ix=[];for(const y of[0,6.6])for(const[a,b]of s)p.push(a,y,b);for(let i=0;i<72;i++)ix.push(i,i+73,i+1,i+1,i+73,i+74);g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();
   const m=vid(0xf2f4f2,.3);m.side=T.DoubleSide;const o=new T.Mesh(g,m);o.position.set(15.2,0,14.6);o.renderOrder=4;escena.add(o);const f=new T.Mesh(new T.CylinderGeometry(2.75,2.85,.6,40),vid(0xffffff,.35));f.position.set(15.2,.4,14.6);f.renderOrder=3;escena.add(f);const r=new T.Mesh(new T.TorusGeometry(2.95,.11,8,60),vid(0xffffff,.6));r.rotation.x=Math.PI/2;r.position.set(15.2,6.6,14.6);r.renderOrder=5;escena.add(r);cil(15.2,14.6,3,0,6.6,'vidrio')}

  // ---------- joystick
  {const s=new T.Shape();s.moveTo(-2.6,2.6);s.bezierCurveTo(-4.4,3.4,-5.2,1.6,-5.6,-.6);s.bezierCurveTo(-6,-3,-5.3,-4.6,-4.1,-4.2);s.bezierCurveTo(-3,-3.8,-2.6,-2.1,-1.5,-1.8);s.lineTo(1.5,-1.8);s.bezierCurveTo(2.6,-2.1,3,-3.8,4.1,-4.2);s.bezierCurveTo(5.3,-4.6,6,-3,5.6,-.6);s.bezierCurveTo(5.2,1.6,4.4,3.4,2.6,2.6);s.closePath();
   const ry=-.5,x=24,z=-12.2,g=new T.ExtrudeGeometry(s,{depth:1.1,bevelEnabled:true,bevelSize:.55,bevelThickness:.6,bevelSegments:5,curveSegments:14});g.rotateX(-Math.PI/2);pon('negro',g,x,.6,z,0,ry);
   const P=(a,b)=>[x+a*Math.cos(ry)+b*Math.sin(ry),z-a*Math.sin(ry)+b*Math.cos(ry)];const c=(k,a,b,r,h,y)=>{const[X,Z]=P(a,b);pon(k,new T.CylinderGeometry(r,r*1.04,h,22),X,y,Z)};
   for(const[a,b]of[[-3.2,-.9],[1.6,.9]]){c('goma',a,b,.95,.2,2.35);c('goma',a,b,.3,.7,2.6);c('negro',a,b,.66,.28,2.95)}for(const[a,b,k]of[[3.4,-1.9,'gris'],[3.4,-.1,'gris'],[2.5,-1,'gris'],[4.3,-1,'gris']])c(k,a,b,.36,.3,2.42);c('rojo',0,-.9,.5,.1,2.34);
   {const[X,Z]=P(-1.5,.9);rb('goma',1.5,.24,.48,.08,X,2.4,Z,ry,1);rb('goma',.48,.24,1.5,.08,X,2.4,Z,ry,1)}
   const co=(a,b,w,d,h)=>{const[X,Z]=P(a,b);caja(X,Z,w,d,0,h,ry,'plastico')};co(0,-.5,9.6,4.6,2.32);co(-4.6,2.2,2.4,3.6,2.3);co(4.6,2.2,2.4,3.6,2.3)}
  suel(18.4,-13.8,1.1);suel(18.9,-13.5,1.1,0,BH); // para subir al joystick

  // ---------- pote verde, papeles, servilletero
  const tapa=lienzo(512,512,(g,w,h)=>{g.fillStyle='#17a53a';g.fillRect(0,0,w,h);g.translate(w/2,h/2);g.fillStyle='#f4f2ea';g.beginPath();g.arc(0,6,128,0,7);g.fill();g.fillStyle='#15171a';for(const s of[-1,1]){g.beginPath();g.ellipse(s*50,-8,31,42,s*.5,0,7);g.fill()}g.beginPath();g.ellipse(0,50,20,13,0,0,7);g.fill();g.fillStyle='#f4f2ea';for(const s of[-1,1]){g.beginPath();g.arc(s*46,-10,9,0,7);g.fill()}g.fillStyle='#0d5a20';g.font='900 50px Arial';g.textAlign='center';g.fillText('TRANQUI',0,-165);g.fillText('SIN DRAMA',0,210)});
  mat('tapa',{map:tapa,roughness:.35});mat('verde',{color:0x17a53a,roughness:.35});pon('verde',new T.CylinderGeometry(2.7,2.7,1.6,44),-11.7,.82,18.4);pon('tapa',new T.CircleGeometry(2.6,40),-11.7,1.64,18.4,-Math.PI/2,.3);cil(-11.7,18.4,2.7,0,1.65,'plastico');
  mat('papeles',{map:carton('27','#15161a','#d9d5ca'),roughness:.3});rb('papeles',3.4,1.2,10,.25,7.4,.62,17.6,.24,2);caja(7.4,17.6,3.4,10,0,1.24,.24,'carton');pon('crema',new T.TorusGeometry(1.75,.09,5,30),7.2,.64,18,0,.3);
  {const p=[];for(let i=0;i<=60;i++){const a=i/60*6.2832,r=4.1+.7*Math.cos(a*6);p.push(new T.Vector3(Math.cos(a)*r,0,Math.sin(a)*r))}pon('acero',new T.TubeGeometry(new T.CatmullRomCurve3(p,true),90,.2,7,true),-23.6,.2,.3);
   const u=new T.CatmullRomCurve3([[-2.4,0,0],[-2.4,15,0],[-1.6,18.5,0],[0,19.6,0],[1.6,18.5,0],[2.4,15,0],[2.4,0,0]].map(a=>new T.Vector3(...a)),false,'centripetal');pon('acero',new T.TubeGeometry(u,50,.22,7),-23.6,.1,.3,0,.5);
   for(const s of[-1,1]){const x=-23.6+s*2.4*Math.cos(.5),z=.3-s*2.4*Math.sin(.5);cil(x,z,.24,0,17,'metal')}}
  // ---------- bolsa naranja
  {const g=new T.PlaneGeometry(15,8.6,64,40);g.rotateX(-Math.PI/2);g.translate(23.3,0,22.5);const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setY(i,relieve(p.getX(i),p.getZ(i))+.03);g.computeVertexNormals();const t=tl.load(archivo('bolsa.jpg'));t.colorSpace=T.SRGBColorSpace;suelto(g,new T.MeshStandardMaterial({map:t,roughness:.3,normalMap:arr,normalScale:new T.Vector2(.7,.7)}))}

  for(const{m,g}of por.values()){if(!g.length)continue;const o=new T.Mesh(mergeGeometries(g),m);o.castShadow=o.receiveShadow=true;escena.add(o)}

  // sombra de contacto debajo de cada cosa
  const ao=lienzo(1024,856,(g,w,h)=>{g.fillStyle='#fff';g.fillRect(0,0,w,h);const S=w/61;g.shadowColor='rgba(0,0,0,.95)';g.fillStyle='rgba(0,0,0,.9)';for(const f of formas){if(f.t==='s'||f.y0>.3||f.y1<.3)continue;g.shadowBlur=Math.min(34,10+f.y1*3);g.save();g.translate((f.x+30.5)*S,(f.z+24.5)*S);g.rotate(-(f.giro||0));g.beginPath();if(f.t==='c')g.arc(0,0,f.r*S,0,7);else g.rect(-f.hx*S,-f.hz*S,f.hx*2*S,f.hz*2*S);g.fill();g.restore()}},{color:false});
  ao.channel=1;for(const m of[mMad,mTela]){m.aoMap=ao;m.aoMapIntensity=1}

  cuarto(escena);
  armarGrilla();
  return{nylon,mesa};
}

// La pieza: piso de cerámica, paredes crema, remera roja, silla, arbolito
function cuarto(e){
  const L=(c,o={})=>new T.MeshLambertMaterial({color:c,emissive:new T.Color(c).multiplyScalar(.12),...o}),add=(g,m,x,y,z,ry=0)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=ry;e.add(o);return o};
  const cer=lienzo(512,512,(g,w)=>{for(let i=0;i<4;i++){const x=i%2*w/2,y=(i>>1)*w/2;g.fillStyle=['#8a4f2e','#7f4729','#90542f','#844b2c'][i];g.fillRect(x,y,w/2,w/2);for(let k=0;k<200;k++){g.fillStyle=`rgba(50,22,10,${az()*.2})`;g.fillRect(x+az()*240,y+az()*240,8+az()*20,2)}g.strokeStyle='#4f2c1a';g.lineWidth=5;g.strokeRect(x,y,w/2,w/2)}},{rep:[7,7]});
  const p=add(new T.PlaneGeometry(420,420),new T.MeshLambertMaterial({map:cer}),0,-55,0);p.rotation.x=-Math.PI/2;
  const par=L(0xd2b698,{emissive:0x2c1f16});add(new T.PlaneGeometry(420,230),par,0,60,-95);add(new T.PlaneGeometry(420,230),par,-150,60,0,Math.PI/2);add(new T.PlaneGeometry(420,230),par,150,60,0,-Math.PI/2);add(new T.PlaneGeometry(420,230),par,0,60,170,Math.PI);
  const te=add(new T.PlaneGeometry(420,420),L(0xa58c76,{emissive:0x241a13}),0,150,0);te.rotation.x=Math.PI/2;
  const fo=add(new T.SphereGeometry(7,20,14),new T.MeshBasicMaterial({color:0xfff0d2}),-30,128,30);
  const pata=L(0x2d1a14);for(const x of[-26,26])for(const z of[-20,22])add(new T.BoxGeometry(4,53,4),pata,x,-28.7,z);
  // remera roja colgada
  const rem=new T.Shape();[[-15,24],[-26,16],[-21,5],[-15,9],[-15,-32],[15,-32],[15,9],[21,5],[26,16],[15,24],[6,26],[0,22],[-6,26]].forEach((a,i)=>i?rem.lineTo(...a):rem.moveTo(...a));
  const tr=lienzo(256,256,(g,w,h)=>{g.fillStyle='#a8141c';g.fillRect(0,0,w,h);g.fillStyle='#16110f';g.fillRect(0,0,w,40);g.fillRect(70,40,110,26);g.fillStyle='#7d0d14';g.fillRect(0,0,40,h);g.fillStyle='#efe7da';g.font='900 90px Arial';g.fillText('1',105,150)},{});const gr=new T.ShapeGeometry(rem),u=gr.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,(u.getX(i)+26)/52,(u.getY(i)+32)/58);add(gr,new T.MeshLambertMaterial({map:tr,side:2}),-38,62,-93);
  // sillas
  const sil=(x,z,ry)=>{const g=new T.Group(),b=(a,c,d,X,Y,Z,m)=>{const o=new T.Mesh(new T.BoxGeometry(a,c,d),m);o.position.set(X,Y,Z);g.add(o)};const r=L(0x8f1219),w=L(0x3a2017);b(34,3,34,0,-22,0,r);b(30,30,3,0,8,-16,r);for(const s of[-17,17]){b(3,60,3,s,-5,-16,w);b(3,32,3,s,-39,16,w)}for(let i=0;i<4;i++)b(34,3,2,0,-2+i*9,-13.5,w);g.position.set(x,0,z);g.rotation.y=ry;e.add(g)};sil(14,-52,0);sil(62,4,-Math.PI/2);
  add(new T.BoxGeometry(44,26,120),L(0x7a0f17),104,-42,20); // sillón
  {const g=new T.SphereGeometry(16,14,10);g.scale(1,1.4,.7);add(g,L(0x17181b),60,-6,-32)} // mochila
  for(let i=0;i<4;i++){add(new T.BoxGeometry(34,1,16),L(0x1b1a1a),-96,-40+i*22,-62,.3);for(let k=-1;k<2;k++){const s=new T.SphereGeometry(5,10,8);s.scale(.8,.7,1.6);add(s,L([0xd8d2c8,0x202124,0x8a2026][(i+k+3)%3]),-96+k*10,-35.5+i*22,-62+k*-3)}}
  // arbolito con luces
  add(new T.BoxGeometry(50,34,40),L(0x151515),86,-20,-66);for(let i=0;i<6;i++)add(new T.ConeGeometry(24-i*3.4,20,14),L(i%2?0x173f25:0x1d4b2c),86,12+i*12,-66);
  const n=150,pos=[],col=[],pal=[[1,.25,.12],[.2,1,.45],[1,.55,.25],[.95,.9,.85]];for(let i=0;i<n;i++){const t=az(),a=t*60+az(),r=(1-t)*23+3;pos.push(86+Math.cos(a)*r,6+t*74,-66+Math.sin(a)*r);col.push(...pal[i%4])}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));e.add(new T.Points(g,new T.PointsMaterial({size:2.4,vertexColors:true,map:lienzo(32,32,c=>{const q=c.createRadialGradient(16,16,0,16,16,16);q.addColorStop(0,'#fff');q.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=q;c.fillRect(0,0,32,32)}),transparent:true,depthWrite:false,blending:T.AdditiveBlending})));
}
