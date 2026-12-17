import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './studio.css';

const tracks = ['Sol', 'Mi', 'Re', 'Do', 'Bajo', 'Bombo'];
const colors = ['#90fce6','#65caff','#b99aff','#fa91ca','#ffae79','#ffe691'];
const patterns = {
  'Medianoche': [0x0108,0x0420,0x2080,0x4001,0x1111,0x4141],
  'Órbita': [0x4444,0x1010,0x0101,0x8888,0x2222,0x1111],
  'Brisa': [0x0400,0x2010,0x0240,0x8001,0x1041,0x0909],
};
const initial = { rows: patterns.Medianoche, bpm: 105, best: 0 };
function restore(key) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    if (v?.rows?.length === 6 && v.rows.every(Number.isInteger) &&
        v.bpm >= 60 && v.bpm <= 180 && Number.isInteger(v.best)) return v;
  } catch { /* almacenamiento opcional */ }
  return initial;
}

function sound(ctx, row, time, volume) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = row === 4 ? 'triangle' : 'sine';
  osc.frequency.value = [392,330,294,262,131,150][row];
  if (row === 5) osc.frequency.exponentialRampToValueAtTime(38, time + .1);
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(volume * (row >= 4 ? .24 : .13), time + .008);
  gain.gain.exponentialRampToValueAtTime(.0001, time + .42);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + .44);
}

function Skyline({ step }) {
  return <svg className="pp-city" viewBox="0 0 760 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="dusk" x2="0" y2="1"><stop stopColor="#171239"/><stop offset=".65" stopColor="#844eae"/><stop offset="1" stopColor="#ff937d"/></linearGradient>
      <linearGradient id="sunset" x2="0" y2="1"><stop stopColor="#fff5ac"/><stop offset="1" stopColor="#ff658f"/></linearGradient>
      <pattern id="windows" width="10" height="13" patternUnits="userSpaceOnUse"><rect width="4" height="5" fill="#c1abff"/><rect y="7" width="4" height="2" fill="#ffb987"/></pattern>
    </defs>
    <path fill="url(#dusk)" d="M0 0H760V170H0Z"/>
    <g className="twinkle">{Array.from({length:80},(_,i)=><circle key={i} cx={i*137%760} cy={i*i*31%100} r={i%4===0?1:.5} fill="white"/>)}</g>
    <circle cx="550" cy="99" r={step>=0 && step%4===0?64:59} fill="url(#sunset)" />
    {[0,1,2,3,4].map(i=><path key={i} stroke="#b65c98" strokeWidth={i+1} d={'M488 '+(99+10*i)+'h124'}/>)}
    <path className="shoot" stroke="white" d="M370 4l-36 17"/>
    {[0,1].map(layer=><g key={layer}>{Array.from({length:32},(_,i)=>{
      const h=14+(i*71+layer*31)%53+(layer?0:24);
      return <g key={i} transform={'translate('+(i*25-layer*12)+' '+(170-h)+')'}>
        <rect width="26" height={h} fill={layer?'#100e23':'#432d69'}/>
        {i%4===0 && <path stroke="#302549" d="M8 0v-19"/>}
        <rect x="4" y="6" width="17" height={h-7} fill="url(#windows)" opacity={step===i%16?.94:.14}/>
      </g>;
    })}</g>)}
  </svg>;
}

export default function Studio({ user }) {
  const key = 'pp-studio:'+user;
  const [mix,setMix] = useState(()=>restore(key));
  const [playing,setPlaying] = useState(false);
  const [step,setStep] = useState(-1);
  const [game,setGame] = useState(false);
  const [volume,setVolume] = useState(.55);
  const [flash,setFlash] = useState(-1);
  const [phase,setPhase] = useState('idle');
  const [round,setRound] = useState(0);
  const [error,setError] = useState('');
  const modal = useRef(), audio = useRef(), live = useRef(), timers = useRef([]);
  const sequence = useRef([]), index = useRef(0);
  live.current = { ...mix, volume };
  useEffect(()=>{ try { localStorage.setItem(key,JSON.stringify(mix)); } catch { setError('No se pudo guardar en este navegador.'); } },[mix,key]);
  function enable() {
    try {
      audio.current ??= new AudioContext();
      audio.current.resume().catch(()=>setError('Activa el sonido en el navegador.'));
      return true;
    } catch { setError('Audio no disponible.'); return false; }
  }
  function cancel() {
    timers.current.forEach(clearTimeout);
    timers.current=[];
    setFlash(-1);
    setPhase('idle');
  }
  useEffect(()=>()=>{ timers.current.forEach(clearTimeout); audio.current?.close(); },[]);
  useEffect(()=>{
    if (!playing) { setStep(-1); return; }
    const ctx = audio.current;
    let next=ctx.currentTime, column=0, timer;
    function tick() {
      const current=live.current;
      if(next<ctx.currentTime) next=ctx.currentTime;
      while(next<=ctx.currentTime+.04) {
        current.rows.forEach((bits,row)=>{
          if(bits & (1<<column)) sound(ctx,row,next,current.volume);
        });
        setStep(column);
        column=(column+1)%16;
        next+=15/current.bpm;
      }
    }
    tick();
    timer=setInterval(tick,25);
    return ()=>clearInterval(timer);
  },[playing]);

  function playRound(reset) {
    if(!enable()) return;
    cancel();
    const notes=[...(reset?[]:sequence.current),Math.floor(Math.random()*4)];
    sequence.current=notes;
    index.current=0;
    setRound(notes.length);
    setPhase('listen');
    notes.forEach((n,i)=>{
      timers.current.push(setTimeout(()=>{
        setFlash(n);
        sound(audio.current,n,audio.current.currentTime,live.current.volume);
      },350+i*550),setTimeout(()=>setFlash(-1),720+i*550));
    });
    timers.current.push(setTimeout(()=>setPhase('repeat'),350+notes.length*550));
  }
  function hit(n) {
    if(phase!=='repeat') return;
    sound(audio.current,n,audio.current.currentTime,volume);
    if(sequence.current[index.current++]!==n) { setPhase('lost'); return; }
    if(index.current===sequence.current.length) {
      setMix(m=>({...m,best:Math.max(m.best,round)}));
      playRound(false);
    }
  }
  function edit(row,col) {
    const bit=1<<col;
    if(!playing && !(mix.rows[row]&bit) && enable()) sound(audio.current,row,audio.current.currentTime,volume);
    setMix(m=>({...m,rows:m.rows.map((v,i)=>i===row?v^bit:v)}));
  }
  return <>
    <button className="nav-btn studio-open" title="Pinga Studio" aria-label="Pinga Studio" onClick={()=>modal.current.showModal()}>
      {[12,20,15,8].map((h,i)=><i key={i} className={playing?'pulse':''} style={{height:h,animationDelay:-i*.17+'s'}}/>)}
    </button>
    {createPortal(<dialog className="pp-studio" aria-label="Pinga Studio" ref={modal} onClose={cancel}>
      <header>
        <Skyline step={game?flash:step}/>
        <strong>Pinga Studio</strong>
        <button aria-label="Cerrar estudio" onClick={()=>modal.current.close()}>✕</button>
      </header>
      <section>
        <div className="studio-line">
          {['Mezclador','Memoria'].map((name,i)=><button key={name} aria-pressed={game===!!i} onClick={()=>{cancel();setPlaying(false);setGame(!!i);}}>{name}</button>)}
          <label>Volumen <input type="range" min="0" max="1" step=".01" value={volume} onChange={e=>setVolume(+e.target.value)}/></label>
        </div>
        {game ? <>
          <div className="studio-line"><b aria-live="polite">{{idle:'Repite la secuencia de luces',listen:'Escucha · Ronda '+round,repeat:'Tu turno · Ronda '+round,lost:'Fin · '+(round-1)+' rondas superadas'}[phase]}</b><span>Récord {mix.best}</span></div>
          <div className="studio-pads">{tracks.slice(0,4).map((t,i)=><button key={t} style={{'--tone':colors[i]}} data-lit={flash===i} disabled={phase!=='repeat'} onClick={()=>hit(i)}>{t}</button>)}</div>
          <button className="studio-play" onClick={()=>playRound(true)}>{phase==='idle'?'Jugar':'Reiniciar'}</button>
        </> : <>
          <div className="studio-line">{Object.entries(patterns).map(([name,rows])=><button key={name} onClick={()=>setMix({...mix,rows})}>{name}</button>)}<button onClick={()=>setMix({...mix,rows:Array(6).fill(0)})}>Vaciar</button></div>
          <div className="studio-grid">{tracks.map((t,i)=><div key={t} style={{'--tone':colors[i]}}><span>{t}</span>
            {Array.from({length:16},(_,j)=><button key={j} aria-label={t+' '+(j+1)} aria-pressed={!!(mix.rows[i] & (1<<j))} data-lit={step===j} onClick={()=>edit(i,j)}/>)}
          </div>)}</div>
          <div className="studio-line">
            <button className="studio-play" onClick={()=>{if(playing || enable()) setPlaying(!playing);}}>{playing?'Ⅱ Pausar':'▶ Reproducir'}</button>
            <label>{mix.bpm} BPM <input type="range" min="60" max="180" value={mix.bpm} onChange={e=>setMix({...mix,bpm:+e.target.value})}/></label>
          </div>
          <small>{playing?'Cierra el panel para seguir escuchando mientras navegas.':'Toca las casillas para crear tu ritmo. Se guarda en este navegador.'}</small>
        </>}
        {error && <p role="alert">{error}</p>}
      </section>
    </dialog>,document.body)}
  </>;
}
