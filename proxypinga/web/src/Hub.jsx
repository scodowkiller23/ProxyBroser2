import { useEffect, useRef, useState } from 'react';
import { Arcade, titles } from './Arcade.jsx';
import { api } from './api.js';
import './hub.css';

function petState(key) {
  try {
    const saved=JSON.parse(localStorage.getItem(key));
    if(Number.isSafeInteger(saved?.xp) && Array.isArray(saved.best))return saved;
  } catch {}
  return {xp:0,best:[],name:'Mochi',daily:''};
}

function Pet({ level }) {
  return <svg className="mochi" viewBox="0 0 100 100" aria-hidden="true">
    <ellipse cx="50" cy="90" rx="33" ry="5" fill="#14113155"/>
    <g fill={['#9bffe3','#ffcc80','#ffadce','#c5b3ff'][Math.min(3,level-1)]} stroke="#29194c" strokeWidth="4" strokeLinejoin="round">
      <path d="M16 48Q9 2 37 31Q50 27 63 31Q91 2 84 48C102 102 -2 102 16 48Z"/>
      <path d="M30 53v5M70 53v5M43 60q4 7 7 0q4 7 7 0" fill="none" strokeLinecap="round"/>
      <path d="M23 65h9m36 0h9" stroke="#ff819a" strokeLinecap="round"/>
      {level>1&&<path d="M38 31l-4-16 10 5 6-12 6 12 10-5-4 16Z" fill="#ffda59"/>}
    </g>
  </svg>;
}
const euro=new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
const specials='https://store.steampowered.com/search/?specials=1';
const labels=['Arcade','Mascota','Ofertas de Steam','JuegoDiario301'];
export default function Hub({user,open,games,shortcuts}) {
  const key='pp-arcade:'+user;
  const [pet,save]=useState(()=>petState(key));
  const [deals,setDeals]=useState(null);
  const [panel,setPanel]=useState(-1);
  const [game,play]=useState(-1);
  const [warning,warn]=useState(false);
  const dialog=useRef();
  const level=1+Math.floor(pet.xp/20);
  const today=new Date().toDateString();
  const existing=[...shortcuts,...games].find(g=>/juegodiario301/i.test([g.name,g.label,g.link,g.url].join('').replace(/\s/g,'')));
  const daily=pet.daily||existing?.url||existing?.link;
  function update(patch) {
    const next={...pet,...patch};
    save(next);
    try { localStorage.setItem(key,JSON.stringify(next)); } catch { warn(true); }
  }
  useEffect(()=>{
    let stopped=false;
    function load() {
      api.get('/api/steam-offers').then(r=>{if(!stopped)setDeals(r.deals||[])}).catch(()=>{if(!stopped)setDeals([])});
    }
    load();
    const id=setInterval(load,900000);
    return ()=>{stopped=true;clearInterval(id)};
  },[]);
  function go(url) {dialog.current.close();open(url)}
  function show(i) {
    if(i===3 && daily)return go(daily);
    setPanel(i);play(-1);dialog.current.showModal();
  }
  function reward(n) {
    if(n===0)return;
    const best=[...pet.best];
    best[game]=(game===0?Math.max:Math.min)(best[game]??n,n);
    update({xp:pet.xp+5,best});
  }
  const top=deals?.[0];
  return <div className="pinga-hub">
    {labels.map((label,i)=><button key={label} className={'hub-tile hub-'+i} onClick={()=>show(i)}>
      {i===1?<Pet level={level}/>:<span aria-hidden="true">{['🕹️','','🏷️','📆'][i]}</span>}
      <div><b>{label}</b><small>{['3 minijuegos',pet.name+' · Nv. '+level,top?'−'+top.off+'% · '+top.name:'Ver descuentos',daily?'Jugar ahora':'Añadir enlace'][i]}</small></div>
    </button>)}
    <dialog className="hub-dialog" ref={dialog} aria-label={labels[panel]} onClose={()=>{play(-1);setPanel(-1)}}>
      <button className="hub-close" aria-label="Cerrar" onClick={()=>dialog.current.close()}>✕</button>
      {panel===0 && (game<0?<><h2>Arcade</h2><p>Gana 5 XP para {pet.name} por partida completada.</p>
        {titles.map((t,i)=><button className="hub-list" key={t} onClick={()=>play(i)}>{['🌠','🦋','💡'][i]} {t}<small>{['Reflejos','Memoria','Lógica'][i]} →</small></button>)}</>:
        <><Arcade id={game} reward={reward} best={pet.best[game]}/><button onClick={()=>play(-1)}>Volver</button></>)}
      {panel===1 && <><Pet level={level}/><h2>{pet.name}</h2><p>Nivel {level} · {pet.xp} XP</p>
        <progress value={pet.xp%20} max="20"/><p>{20-pet.xp%20} XP para subir de nivel</p>
        <button disabled={pet.fed===today} onClick={()=>update({fed:today,xp:pet.xp+5})}>{pet.fed===today?'¡Hasta mañana!':'🍓 Dar de comer · +5 XP'}</button>
        <button onClick={()=>show(0)}>Jugar</button>
        <form onSubmit={e=>{e.preventDefault();const name=e.target.elements.petName.value.trim();if(name)update({name})}}>
          <input aria-label="Nombre de la mascota" name="petName" required maxLength={14} defaultValue={pet.name}/><button>Renombrar</button></form></>}
      {panel===2 && <><h2>Steam · España</h2><p>Ofertas destacadas en euros. Comprueba el precio final en Steam.</p>
        {!deals?<p>Consultando Steam…</p>:!top?<p>Ahora mismo no hay precios disponibles.</p>:deals.map(g=>
          <button key={g.id} className="hub-list" onClick={()=>go('https://store.steampowered.com/app/'+g.id+'/')}>
            {g.name}<small>−{g.off}% · {euro.format(g.price/100)}</small></button>)}
        <button onClick={()=>go(specials)}>Todas las ofertas ↗</button></>}
      {panel===3 && <><h2>JuegoDiario301</h2><form onSubmit={e=>{
        e.preventDefault();const url=e.target.elements.link.value.trim();update({daily:url});go(url);
      }}><input name="link" aria-label="Enlace" type="url" required pattern="https?://.+" placeholder="https://…" /><button>Guardar y abrir</button></form></>}
      {warning&&<p>No se pudo guardar en este navegador.</p>}
    </dialog>
  </div>;
}
