// Conexión entre celus. Cada uno publica su estado completo ~20 veces por segundo; no hay servidor de juego.
// Dentro de Claude usa la sala del artifact; en una página propia, conexión directa entre teléfonos (PeerJS).
const LETRAS='ABCDEFGHJKLMNPRSTUVWXYZ';
export const codigo=()=>Array.from({length:4},()=>LETRAS[Math.random()*LETRAS.length|0]).join('');
export const enClaude=()=>!!window.claude?.use;
let sala0;const usarSala=()=>sala0||(sala0=Promise.race([window.claude.use('room'),new Promise(r=>setTimeout(()=>r(null),12000))]));

// avisa qué partidas hay abiertas en este artifact
export async function mirarSalas(fn){if(!enClaude())return;const r=await usarSala();if(!r)return fn(null);
  r.onPeers(({peers})=>fn(peers.filter(p=>!p.sameTab&&p.presence.sala&&typeof p.presence.sala.c==='string').map(p=>({c:p.presence.sala.c.slice(0,4),n:String(p.presence.sala.n||'').slice(0,14)}))),()=>fn(null))}

export async function conectar(cod,anfitrion,nombre,{estado,seFue,corte}){
  cod=cod.toUpperCase();
  if(enClaude()){
    const r=await usarSala();if(!r)throw Error('La sala online no está disponible en esta vista. Abrí el juego con tu cuenta de Claude.');
    const s=await r.join('pista-'+cod.toLowerCase());
    const ids=new Map();
    const fin=s.onPeers(({peers,left})=>{for(const p of left)if(ids.has(p.peer)){seFue(ids.get(p.peer));ids.delete(p.peer)}for(const p of peers){if(p.sameTab)continue;const e=p.presence.e;if(e&&typeof e==='object'&&typeof e.i==='string'){ids.set(p.peer,e.i);estado(e)}}},()=>corte('Se cortó la conexión con la sala.'));
    if(anfitrion)r.presence({sala:{c:cod,n:nombre}});
    return{cod,publicar:e=>{s.presence({e}).catch(()=>{})},salir(){fin();if(anfitrion)r.presence({sala:null}).catch(()=>{});s.leave().catch(()=>{})}};
  }
  if(!window.Peer)await new Promise((ok,mal)=>{const e=document.createElement('script');e.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';e.onload=ok;e.onerror=()=>mal(Error('No se pudo cargar la conexión. Revisá internet.'));document.head.append(e)});const Peer=window.Peer;const pre='pistavs27-';
  return await new Promise((ok,mal)=>{
    const yo=new Peer(anfitrion?pre+cod:undefined,window.PEER_LOCAL||{}),con=new Map(),ult=new Map();let listo=false,fuera=false;
    const t=setTimeout(()=>falla('No hubo respuesta. Fijate que el código esté bien y que la partida siga abierta.'),15000);
    const falla=m=>{if(listo){if(!fuera)corte(m);return}clearTimeout(t);yo.destroy();mal(Error(m))};
    const api={cod,publicar(e){const m=JSON.stringify(anfitrion?{t:[e,...ult.values()]}:{t:[e]});for(const c of con.values())if(c.open&&(c.dataChannel?.bufferedAmount||0)<60000)c.send(m)},salir(){fuera=true;yo.destroy()}};
    const engancha=c=>{let id;c.on('data',d=>{let m;try{m=JSON.parse(d)}catch{return}for(const e of m.t||[]){if(anfitrion){id=e.i;ult.set(id,e)}estado(e)}});
      c.on('close',()=>{con.delete(c.peer);if(anfitrion){ult.delete(id);if(id)seFue(id)}else falla('Se cerró la partida.')});c.on('error',()=>c.close())};
    yo.on('error',e=>falla(e.type==='unavailable-id'?'Ese código ya está en uso. Probá crear otra vez.':e.type==='peer-unavailable'?'No hay ninguna partida con ese código.':'No se pudo conectar ('+e.type+').'));
    yo.on('open',()=>{if(anfitrion){clearTimeout(t);listo=true;ok(api)}else{const c=yo.connect(pre+cod,{serialization:'raw',reliable:false});con.set(c.peer,c);engancha(c);c.on('open',()=>{clearTimeout(t);listo=true;ok(api)})}});
    yo.on('connection',c=>{if(con.size>=3){c.close();return}con.set(c.peer,c);engancha(c)});
    yo.on('disconnected',()=>{if(!fuera)setTimeout(()=>{if(!fuera&&!yo.destroyed)yo.reconnect()},1500)});
  });
}
