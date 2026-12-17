import {useEffect,useRef,useState} from 'react';
import Icon from './icons.jsx';

const euro = new Intl.NumberFormat('es-ES',{style:'currency',currency:'EUR'});
const price = cents => cents===0 ? 'Gratis' : euro.format(cents/100);
const sorts = {
  'Descuento': (a,b)=>b.off-a.off,
  'Precio': (a,b)=>a.price-b.price,
  'Ahorro': (a,b)=>(b.original-b.price)-(a.original-a.price),
};

function Cover({game}) {
  const [failed,setFailed]=useState(false);
  return failed ? <span className="cover-empty">{game.name}</span> :
    <img alt="" src={'/api/steam-offers/'+game.id+'/cover'} onError={()=>setFailed(true)}/>;
}

export default function SteamShelf({deals,go}) {
  const [sort,setSort]=useState('Descuento');
  const [selected,select]=useState(null);
  const games=[...(deals||[])].sort(sorts[sort]);
  const game=games.find(g=>g.id===selected)||games[0];
  const index=games.indexOf(game);
  const list=useRef(null);
  useEffect(()=>{
    const box=list.current, row=box?.children[index];
    if (!row) return;
    const top=row.offsetTop, bottom=top+row.offsetHeight;
    if (top<box.scrollTop) box.scrollTop=top;
    else if (bottom>box.scrollTop+box.clientHeight) box.scrollTop=bottom-box.clientHeight;
  },[index,sort]);
  function move(delta){ select(games[(index+delta+games.length)%games.length].id); }
  return <>
    <header><h2>Ofertas de Steam</h2><span>España</span></header>
    {!game ? <p role="status">{deals?'No se han podido obtener las ofertas. Puedes consultarlas en Steam.':'Consultando Steam…'}</p> :
      <div className="shelf-layout">
        <section className="shelf-main">
          <div className="shelf-art"><Cover key={game.id} game={game}/></div>
          <div className="shelf-title" aria-live="polite">
            <h3>{game.name}</h3>
            <div className="shelf-price"><b>−{game.off}%</b><s>{price(game.original)}</s><strong>{price(game.price)}</strong></div>
          </div>
          <div className="shelf-actions">
            <button className="hub-primary" onClick={()=>go('https://store.steampowered.com/app/'+game.id+'/')}>Ver en Steam <Icon name="arrow" size={16}/></button>
            {games.length>1&&<><button aria-label="Juego anterior" onClick={()=>move(-1)}><Icon name="back"/></button>
            <button aria-label="Juego siguiente" onClick={()=>move(1)}><Icon name="fwd"/></button></>}
          </div>
        </section>
        <section className="shelf-picker">
          <label>Ordenar por <select value={sort} onChange={e=>{setSort(e.target.value);select(null)}}>
            {Object.keys(sorts).map(s=><option key={s}>{s}</option>)}
          </select></label>
          <div ref={list} className="shelf-list pp-scroll">
            {games.map(g=><button key={g.id} aria-pressed={game.id===g.id} onClick={()=>select(g.id)}>
              <div><Cover game={g}/></div>
              <span>{g.name}<small>−{g.off}% · {price(g.price)}</small></span>
            </button>)}
          </div>
        </section>
      </div>}
    <footer><button onClick={()=>go('https://store.steampowered.com/search/?specials=1')}>Todas las ofertas <Icon name="arrow" size={15}/></button></footer>
  </>;
}
