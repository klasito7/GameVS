// Todo el sonido se sintetiza: no hay archivos de audio.
let c,sal,ruido,rev;export const vol={v:.8};
export function despertar(){
  if(!c){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;c=new A();const k=c.createDynamicsCompressor();k.threshold.value=-14;k.ratio.value=5;sal=c.createGain();sal.gain.value=vol.v;sal.connect(k).connect(c.destination);
    ruido=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
    const ir=c.createBuffer(2,c.sampleRate*1.1,c.sampleRate);for(let h=0;h<2;h++){const q=ir.getChannelData(h);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*Math.pow(1-i/q.length,3.5)}rev=c.createConvolver();rev.buffer=ir;const g=c.createGain();g.gain.value=.35;rev.connect(g).connect(sal)}
  if(c.state==='suspended')c.resume()}
export function volumen(v){vol.v=v;if(sal)sal.gain.value=v}
// oyente: {x,z,yaw}
export const oido={x:0,y:0,z:0,yaw:0};
function salida(p,g,eco=0){const n=c.createGain();let d=0,pan=0;if(p){const x=p.x-oido.x,z=p.z-oido.z;d=Math.hypot(x,z,p.y-oido.y);pan=(x*Math.cos(oido.yaw)-z*Math.sin(oido.yaw))/(d+2)}
  n.gain.value=g/(1+d*.085);const f=c.createBiquadFilter();f.type='lowpass';f.frequency.value=Math.max(900,16000-d*330);let u=n.connect(f);if(c.createStereoPanner){const s=c.createStereoPanner();s.pan.value=pan*.85;u=u.connect(s)}u.connect(sal);if(eco){const e=c.createGain();e.gain.value=eco;u.connect(e).connect(rev)}return n}
function soplo(o,t0,dur,f,q,g,tipo='bandpass',f2){const s=c.createBufferSource();s.buffer=ruido;const b=c.createBiquadFilter();b.type=tipo;b.frequency.setValueAtTime(f,t0);if(f2)b.frequency.exponentialRampToValueAtTime(f2,t0+dur);b.Q.value=q;const a=c.createGain();a.gain.setValueAtTime(g,t0);a.gain.exponentialRampToValueAtTime(.001,t0+dur);s.connect(b).connect(a).connect(o);s.start(t0,Math.random()*1.5,dur+.05)}
function tono(o,t0,dur,f,f2,g,tipo='sine'){const s=c.createOscillator();s.type=tipo;s.frequency.setValueAtTime(f,t0);s.frequency.exponentialRampToValueAtTime(f2,t0+dur);const a=c.createGain();a.gain.setValueAtTime(g,t0);a.gain.exponentialRampToValueAtTime(.001,t0+dur);s.connect(a).connect(o);s.start(t0);s.stop(t0+dur+.05)}
const seg=fn=>(...a)=>{if(c&&c.state==='running'&&vol.v>0)try{fn(c.currentTime,...a)}catch{}};
export const tiro=seg((t,son,p)=>{const[g,d,f]=son,o=salida(p,g*.75,.5);soplo(o,t,.03,5200,.5,1.1,'highpass');soplo(o,t,d,f*2.2,.5,1.2,'lowpass',f*.35);tono(o,t,d*.8,190,46,1.1);soplo(o,t+.02,d*2.2,500,.6,.25,'lowpass',140)});
export const clic=seg((t,f=2400,g=.25,p)=>{const o=salida(p,g);soplo(o,t,.03,f,4,1.4);tono(o,t,.025,f*.5,f*.3,.25,'square')});
export const recarga=(seg)=>{clic(1700,.3);setTimeout(()=>clic(1100,.35),seg*450);setTimeout(()=>clic(2500,.35),seg*820);setTimeout(()=>clic(1900,.35),seg*930)};
export const paso=seg((t,p,g=.16)=>{const o=salida(p,g);soplo(o,t,.07,420+Math.random()*200,.8,1.3,'lowpass',120);soplo(o,t,.04,2600,1,.18)});
export const impacto=seg((t,m,p)=>{const o=salida(p,.4);if(m==='metal'){tono(o,t,.16,2300+Math.random()*1600,1500,.3,'triangle');soplo(o,t,.04,5000,1,.5)}else if(m==='vidrio'){tono(o,t,.22,3800+Math.random()*1500,3300,.25);soplo(o,t,.06,7000,1,.5)}else soplo(o,t,.06,m==='madera'?900:600,1,.9)});
export const marca=seg((t,cab)=>{const o=salida(null,.3);tono(o,t,.05,cab?1900:1250,cab?1700:1100,.7,'square');if(cab)tono(o,t+.05,.07,2500,2300,.5,'square')});
export const baja=seg(t=>{const o=salida(null,.35);tono(o,t,.09,660,650,.6,'triangle');tono(o,t+.09,.16,990,980,.6,'triangle')});
export const dolor=seg(t=>{const o=salida(null,.5);soplo(o,t,.12,300,.8,1.2,'lowpass',90);tono(o,t,.12,130,60,.9)});
export const explosion=seg((t,p)=>{const o=salida(p,2.2,.9);soplo(o,t,1.1,2400,.4,1.3,'lowpass',90);tono(o,t,.7,120,28,1.5);soplo(o,t,.05,4000,.5,1,'highpass')});
export const agarra=seg(t=>{const o=salida(null,.3);tono(o,t,.08,520,540,.5,'triangle');tono(o,t+.07,.1,780,800,.5,'triangle')});
export const cadena=seg((t,f=.6)=>{const o=salida(null,.28*f+.05);for(let i=0;i<5;i++){const a=t+i*.028+Math.random()*.02;tono(o,a,.09,2600+Math.random()*2600,2200,.28,'triangle');soplo(o,a,.03,6000,2,.35)}});
export const golpeBola=seg((t,p,f)=>{const o=salida(p,1.1*f+.1,.25);tono(o,t,.22,105,42,1.3);tono(o,t,.35,820,790,.12,'triangle');soplo(o,t,.07,700,.8,.9,'lowpass',160)});
export const bip=seg((t,n)=>{const o=salida(null,.4);tono(o,t,n===3?.35:.12,n===3?1046:698,n===3?1040:690,.7,'triangle')});
export const logro=seg(t=>{const o=salida(null,.4,.3);[523,659,784,1046].forEach((f,i)=>tono(o,t+i*.09,.3,f,f,.5,'triangle'))});
let vi;export function viento(f){if(!c||c.state!=='running')return;if(!vi){const s=c.createBufferSource();s.buffer=ruido;s.loop=true;const b=c.createBiquadFilter();b.type='bandpass';b.frequency.value=600;b.Q.value=.6;const g=c.createGain();g.gain.value=0;s.connect(b).connect(g).connect(sal);s.start();vi={b,g}}vi.g.gain.setTargetAtTime(f*.5,c.currentTime,.08);vi.b.frequency.setTargetAtTime(400+f*900,c.currentTime,.1)}
