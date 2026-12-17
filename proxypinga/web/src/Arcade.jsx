import { useState, useEffect, useRef } from 'react';

const icons = ['🍓','🪐','🚀','🍀','🦋','💎','🌙','⚡'];
function deck() {
  const tiles = [...icons,...icons];
  for(let i=15;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [tiles[i],tiles[j]]=[tiles[j],tiles[i]];
  }
  return tiles;
}

function Pairs({ win }) {
  const [tiles]=useState(deck);
  const [found,setFound]=useState([]);
  const [seen,setSeen]=useState([]);
  const [moves,setMoves]=useState(0);
  useEffect(()=>{
    if(seen.length!==2) return;
    const id=setTimeout(()=>setSeen([]),650);
    return ()=>clearTimeout(id);
  },[seen]);
  function pick(i) {
    if(seen.length===2 || seen.includes(i) || found.includes(i)) return;
    if(!seen.length) return setSeen([i]);
    setMoves(moves+1);
    if(tiles[seen[0]]===tiles[i]) {
      setFound([...found,seen[0],i]);
      setSeen([]);
      if(found.length===14) win(moves+1);
    } else setSeen([...seen,i]);
  }
  return <><p>Encuentra las ocho parejas · {moves} intentos</p>
    <div className="hub-board">{tiles.map((icon,i)=><button key={i} disabled={found.includes(i)} onClick={()=>pick(i)}>
      {found.includes(i)||seen.includes(i)?icon:'?'}</button>)}</div></>;
}

function toggle(mask,i) {
  return mask ^ (1<<i) ^ (i>3?1<<(i-4):0) ^ (i<12?1<<(i+4):0)
    ^ (i%4?1<<(i-1):0) ^ (i%4!==3?1<<(i+1):0);
}
function Lights({ win }) {
  const [board,set]=useState(()=>Array.from({length:6},()=>Math.floor(Math.random()*16)).reduce(toggle,0)||toggle(0,5));
  const [moves,count]=useState(0);
  function flip(i) {
    const next=toggle(board,i);
    set(next);count(moves+1);
    if(!next)win(moves+1);
  }
  return <><p>Apaga todas las luces. Cada toque invierte una cruz. · {moves} toques</p>
    <div className="hub-board">{Array.from({length:16},(_,i)=><button key={i} aria-label={'Luz '+(i+1)}
      aria-pressed={!!(board & (1<<i))} onClick={()=>flip(i)}>✦</button>)}</div></>;
}

function Meteor({ win }) {
  const [target,set]=useState(-1);
  const [left,time]=useState(15);
  const score=useRef(0),end=useRef(0);
  useEffect(()=>{
    if(target<0) return;
    const id=setInterval(()=>{
      const remaining=Math.max(0,Math.ceil((end.current-Date.now())/1000));
      time(remaining);
      if(!remaining) { clearInterval(id);win(score.current); }
    },100);
    return ()=>clearInterval(id);
  },[target,win]);
  if(target===-1)return <><p>Atrapa tantas estrellas como puedas en 15 segundos.</p>
    <button onClick={()=>{end.current=Date.now()+15000;set(5)}}>Empezar</button></>;
  return <><p>{left} s · {score.current} estrellas</p>
    <div className="hub-board">{Array.from({length:16},(_,i)=><button key={i} onClick={()=>{
      if(i!==target || Date.now()>=end.current)return;
      score.current++;set((i+1+Math.floor(Math.random()*15))%16);
    }}>{i===target?'⭐':'·'}</button>)}</div></>;
}

export const titles=['Caza estelar','Parejas','Apagón'];
export function Arcade({ id, best, reward }) {
  const [round,start]=useState(0);
  const [score,finish]=useState(null);
  const Game=[Meteor,Pairs,Lights][id];
  return <><h2>{titles[id]}</h2>
    <small>Mejor marca · {best ?? '—'}</small>
    {score===null?<Game key={round} win={n=>{finish(n);reward(n)}}/>:
      <h3 role="status">{id===0?noun(score):'¡Resuelto en '+score+'!'} {score>0 && '· +5 XP'}</h3>}
    <button className="hub-reset" onClick={()=>{finish(null);start(round+1)}}>{score===null?'Reiniciar':'Otra partida'}</button></>;
}
function noun(n){return n+' estrellas'}
