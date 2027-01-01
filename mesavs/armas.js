// Armas: números de juego y modelo 3D. Origen del modelo = empuñadura; apunta a -Z.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

export const ARMAS=[
 {id:'fusil',  n:'Fusil de asalto',   d:26,cad:.098,car:30,res:120,rec:2.1,disp:.021,ads:.0035,pat:.0125,auto:1,zoom:1.45,vel:1,   cae:[26,60,.65],son:[1,.17,1300]},
 {id:'sub',    n:'Subfusil',          d:19,cad:.07, car:32,res:160,rec:1.8,disp:.026,ads:.008, pat:.0085,auto:1,zoom:1.25,vel:1.1, cae:[12,34,.5], son:[.75,.11,1900]},
 {id:'escopeta',n:'Escopeta',         d:12,cad:.85, car:7, res:35, rec:2.7,disp:.055,ads:.042, pat:.05,  auto:0,zoom:1.2, vel:.98, cae:[7,22,.2],  son:[1.3,.3,800],post:9},
 {id:'preciso',n:'Fusil de precisión',d:92,cad:1.25,car:5, res:25, rec:2.9,disp:.075,ads:.0002,pat:.045, auto:0,zoom:5,   vel:.88, cae:[90,120,1], son:[1.5,.42,700],mira:1},
 {id:'pistola',n:'Pistola',           d:29,cad:.17, car:12,res:60, rec:1.4,disp:.018,ads:.005, pat:.016, auto:0,zoom:1.2, vel:1.12,cae:[16,40,.55],son:[.7,.13,1600]},
];
export const PRINCIPALES=[0,1,2,3];

const MET=new T.MeshStandardMaterial({color:0x2b2d30,metalness:.8,roughness:.42}),POL=new T.MeshStandardMaterial({color:0x1b1c1e,roughness:.62}),ARE=new T.MeshStandardMaterial({color:0x7b6a4c,roughness:.66}),MAD=new T.MeshStandardMaterial({color:0x5d3219,roughness:.5}),ACE=new T.MeshStandardMaterial({color:0x9da1a6,metalness:1,roughness:.28}),LEN=new T.MeshStandardMaterial({color:0x2a0f16,metalness:.9,roughness:.06});
const moldes=[];
export function modelo(i){
  if(!moldes[i])moldes[i]=hacer(ARMAS[i].id);
  const m=moldes[i],g=new T.Group();for(const[geo,mat]of m.partes){const o=new T.Mesh(geo,mat);o.castShadow=true;o.frustumCulled=false;g.add(o)}
  g.userData=m.datos;return g;
}
function hacer(id){
  const P=new Map(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler();
  const add=(m,g,x,y,z,rx=0,ry=0,rz=0)=>{g=g.index?g.toNonIndexed():g;M.compose(new T.Vector3(x,y,z),Q.setFromEuler(E.set(rx,ry,rz)),new T.Vector3(1,1,1));g.applyMatrix4(M);for(const a of Object.keys(g.attributes))if(!['position','normal','uv'].includes(a))g.deleteAttribute(a);if(!P.has(m))P.set(m,[]);P.get(m).push(g)};
  const b=(m,w,h,l,x,y,z,rx,r=.004)=>add(m,new RoundedBoxGeometry(w,h,l,1,Math.min(r,w/3,h/3,l/3)),x,y,z,rx);
  const t=(m,r,l,x,y,z,r2=r,s=16)=>add(m,new T.CylinderGeometry(r2,r,l,s),x,y,z,-Math.PI/2);
  const perfil=(m,pts,an,x=0)=>{const s=new T.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new T.ExtrudeGeometry(s,{depth:an-.006,bevelEnabled:true,bevelSize:.003,bevelThickness:.003,bevelSegments:1});g.rotateY(Math.PI/2);g.translate(x-an/2+.003,0,0);add(m,g,0,0,0)}; // pts: [−z, y] => x del perfil = -z
  const riel=(z0,z1,y,m=MET)=>{for(let z=z0;z<z1;z+=.0115)b(m,.021,.0045,.0062,0,y,-z,0,.001)};
  const gatillo=()=>{add(MET,new T.TorusGeometry(.021,.0028,6,16,3.3),0,.008,-.042,0,Math.PI/2,Math.PI);b(MET,.006,.022,.005,0,.008,-.04,.3,.001)};
  const grip=(m,a=.3,h=.098)=>{b(m,.029,h,.042,0,-h/2+.006,.008,-a,.01);for(let i=0;i<5;i++)b(m,.031,.004,.036,0,-.02-i*.014,.006+i*.0035,-a,.001)};
  let d;
  if(id==='fusil'){
    perfil(MET,[[-.075,.022],[-.075,.062],[.155,.062],[.155,.03],[.12,.012],[.05,.012]],.036);b(MET,.034,.03,.235,0,.07,-.04);riel(-.07,.155,.0875);
    b(ACE,.002,.016,.05,.0185,.068,-.055);b(MET,.008,.011,.022,.021,.056,0);b(MET,.014,.006,.03,0,.083,.082);
    grip(POL);gatillo();
    b(ARE,.043,.046,.24,0,.062,-.275,0,.011);riel(.16,.39,.0875,ARE);for(const s of[-1,1])for(let i=0;i<6;i++)b(POL,.003,.013,.022,s*.0216,.062,-.185-i*.035,0,.001);
    t(MET,.0085,.17,0,.062,-.465);t(MET,.0125,.05,0,.062,-.56);for(let i=0;i<3;i++)b(POL,.027,.003,.005,0,.066,-.55-i*.011,0,.001);
    for(let i=0;i<5;i++)b(POL,.025,.036,.058,0,-.018-i*.026,-.088-i*i*.0024,.1+i*.055,.005);
    t(MET,.0145,.17,0,.052,.155);perfil(ARE,[[-.13,.075],[-.275,.078],[-.275,-.045],[-.245,-.045],[-.19,.02],[-.13,.03]],.034);b(POL,.036,.125,.014,0,.017,.28,0,.005);
    // mira de punto rojo
    b(POL,.026,.012,.05,0,.094,-.05);add(POL,new T.TorusGeometry(.021,.0042,8,24),0,.121,-.066);add(POL,new T.TorusGeometry(.021,.0042,8,24),0,.121,-.036);add(POL,new T.CylinderGeometry(.0235,.0235,.03,24,1,true),0,.121,-.051,Math.PI/2);
    b(MET,.01,.02,.012,0,.1,-.365);d={boca:[0,.062,-.59],izq:[0,.036,-.27],mira:.121,cul:.285,eye:[.02,.07,-.02]};
  }else if(id==='sub'){
    perfil(POL,[[-.1,.018],[-.1,.064],[.14,.066],[.14,.03],[.1,.012]],.04);b(MET,.034,.022,.25,0,.072,-.03);riel(-.08,.14,.0865);grip(POL,.25);gatillo();
    b(POL,.044,.05,.13,0,.053,-.2,0,.012);for(let i=0;i<4;i++)b(MET,.046,.004,.018,0,.06,-.158-i*.027,0,.001);t(MET,.008,.06,0,.06,-.285);t(MET,.018,.13,0,.06,-.345);for(let i=0;i<5;i++)t(POL,.0186,.004,0,.06,-.3-i*.022);
    for(let i=0;i<6;i++)b(MET,.022,.032,.034,0,-.012-i*.025,-.092-i*i*.0016,.06+i*.04,.004);
    for(const s of[-1,1])b(MET,.006,.012,.17,s*.017,.055,.17,0,.002);b(POL,.032,.105,.016,0,.03,.255,0,.005);
    add(POL,new T.TorusGeometry(.014,.0035,8,20),0,.104,.03);b(POL,.01,.016,.01,0,.092,.03);b(MET,.004,.02,.006,0,.094,-.24);for(const s of[-1,1])b(MET,.003,.024,.008,s*.011,.095,-.24);
    d={boca:[0,.06,-.415],izq:[0,.026,-.2],mira:.104,cul:.262,eye:[.022,.066,-.02]};
  }else if(id==='escopeta'){
    perfil(MET,[[-.07,.018],[-.09,.056],[-.06,.074],[.14,.074],[.14,.022],[.05,.014]],.038);b(ACE,.002,.02,.065,.0195,.052,-.05);gatillo();
    perfil(MAD,[[.02,.02],[-.07,.052],[-.11,.05],[-.3,.032],[-.3,-.098],[-.26,-.1],[-.1,-.018],[-.04,-.075],[.005,-.08]],.036);b(POL,.038,.135,.016,0,-.033,.308,0,.005);
    t(MET,.0112,.47,0,.062,-.37);t(MET,.0125,.4,0,.035,-.335);b(MET,.03,.05,.014,0,.048,-.52,0,.003);b(MAD,.046,.044,.16,0,.034,-.285,0,.014);for(let i=0;i<8;i++)b(MAD,.048,.046,.006,0,.034,-.22-i*.018,0,.013);
    riel(-.03,.13,.077);b(MET,.004,.014,.006,0,.08,-.595);for(const s of[-1,1])b(MET,.004,.016,.01,s*.009,.087,.04);for(let i=0;i<4;i++)add(new T.MeshStandardMaterial({color:0xa31218,roughness:.5}),new T.CylinderGeometry(.0095,.0095,.052,12),-.027,.045,-.1+i*.024);
    d={boca:[0,.062,-.61],izq:[0,.014,-.285],mira:.09,cul:.315,eye:[.02,.052,-.05]};
  }else if(id==='preciso'){
    perfil(ARE,[[-.33,.05],[-.33,-.08],[-.29,-.08],[-.14,-.015],[-.06,-.002],[.04,.008],[.3,.022],[.34,.03],[.34,.055],[-.12,.055],[-.16,.058]],.04);b(POL,.042,.135,.016,0,-.015,.34,0,.005);b(ARE,.03,.022,.13,0,.068,.2,0,.008);grip(ARE,.32,.1);gatillo();
    t(MET,.0175,.26,0,.066,-.06);t(MET,.0115,.5,0,.066,-.43,.0092);t(MET,.0165,.075,0,.066,-.71);for(let i=0;i<3;i++)b(POL,.035,.012,.007,0,.066,-.69-i*.018,0,.001);
    b(POL,.026,.06,.07,0,-.012,-.1,0,.004);add(ACE,new T.CylinderGeometry(.0045,.0045,.045,10),.036,.056,.03,0,0,1.1);add(ACE,new T.SphereGeometry(.0095,12,8),.056,.046,.03);
    t(POL,.0155,.2,0,.118,-.04);t(POL,.026,.075,0,.118,-.175,.0265,24);t(POL,.022,.06,0,.118,.085,.021,24);add(LEN,new T.CircleGeometry(.0235,24),0,.118,-.2131,0,Math.PI);add(LEN,new T.CircleGeometry(.019,24),0,.118,.1155);b(POL,.022,.02,.022,0,.14,-.04);b(POL,.02,.022,.022,.02,.118,-.04);for(const z of[-.1,.02])b(MET,.03,.03,.016,0,.096,z);
    for(const s of[-1,1])add(MET,new T.CylinderGeometry(.005,.005,.17,8),s*.018,.022,-.33,Math.PI/2-.12);
    d={boca:[0,.066,-.75],izq:[0,.008,-.26],mira:.118,cul:.345,eye:[.02,.07,-.02]};
  }else if(id==='pistola'){
    b(MET,.026,.03,.185,0,.045,-.055,0,.004);for(let i=0;i<7;i++)b(POL,.0275,.022,.003,0,.046,.006+i*.005,0,.0005);b(POL,.024,.022,.16,0,.02,-.05,0,.003);grip(POL,.22,.1);gatillo();t(ACE,.0075,.012,0,.047,-.149);b(ACE,.002,.01,.03,.0125,.055,-.045);b(MET,.004,.008,.006,0,.063,-.138);for(const s of[-1,1])b(MET,.005,.009,.007,s*.006,.0635,.028);b(MET,.026,.012,.046,0,-.1,.031,-.22,.003);
    d={boca:[0,.047,-.16],izq:[-.012,-.03,.0],mira:.066,cul:.04,eye:[.016,.055,-.045],corta:1};
  }else{ // granada
    const s=new T.SphereGeometry(.034,18,14);s.scale(1,1.25,1);add(new T.MeshStandardMaterial({color:0x3d4a2a,roughness:.6}),s,0,0,0);add(MET,new T.CylinderGeometry(.012,.014,.03,12),0,.05,0);b(ACE,.008,.07,.014,.024,.035,0,0,.002);d={};
  }
  return{partes:[...P].map(([m,g])=>[mergeGeometries(g),m]),datos:d};
}
export const granada3D=()=>{const m=moldes[9]||(moldes[9]=hacer('granada')),g=new T.Group();for(const[a,b]of m.partes){const o=new T.Mesh(a,b);o.castShadow=true;g.add(o)}return g};
