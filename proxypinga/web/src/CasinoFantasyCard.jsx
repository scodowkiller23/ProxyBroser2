import React from 'react';
import './casino-fantasy.css';

export default function CasinoFantasyCard() {
  return (
    <a className="cfCard" href="https://casinofantasy.143.47.39.212.nip.io" aria-label="Jugar a Casino Fantasy con dinero virtual">
      <span className="cfTicket">¡Novedad!</span>
      <span className="cfTitle"><span aria-hidden="true">♠</span> Casino Fantasy</span>
      <span className="cfCaption">Multijugador · Dinero virtual</span>
      <span className="cfPlay">Jugar <span aria-hidden="true">→</span></span>
    </a>
  );
}
