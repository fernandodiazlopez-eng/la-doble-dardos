import React, { useState } from 'react';
import { DartboardSVG } from './DartboardSVG';
import { combine, emptyStats, matchStats, type HitStats } from '../engine/profiles';
import type { GameState, SavedMatchSummary } from '../types/darts';

export function HitChart({stats}:{stats:HitStats}) {
  return <section className="club-stats">
    <h3>Mapa de calor</h3>
    <p>{stats.throws ? 'Posiciones en la diana virtual' : 'Los impactos aparecerán aquí al registrar los dardos.'}</p>
    <div className="heat-board"><DartboardSVG selectedTarget={null} currentTurnDarts={[]} disabled onSelectBull={()=>{}} onSelectNumber={()=>{}} heat={stats.heat}/></div>
    {stats.throws > 0 && <p className="heat-scale">Menor concentración <i aria-hidden="true"/> Mayor</p>}
    <div className="club-metrics"><div><b>{stats.points}</b>Puntos totales</div><div><b>{(stats.points/(stats.throws||1)).toLocaleString('es',{maximumFractionDigits:2})}</b>Media por dardo</div></div>
  </section>;
}
export function MatchCharts({state}:{state:GameState}) {
  const members=state.teams.flatMap(team=>team.members);
  const [chosen,setChosen]=useState(state.currentTurn.memberId);
  const stats = chosen ? matchStats(state,chosen) : members.reduce(
    (total,member)=>combine(total,matchStats(state,member.id)),emptyStats()
  );
  return <section className="club-card">
    <label>Ver lanzamientos de
      <select value={chosen} onChange={event=>setChosen(event.target.value)}>
        <option value="">Toda la partida</option>
        {members.map(member=><option key={member.id} value={member.id}>{member.name}</option>)}
      </select>
    </label>
    <HitChart stats={stats}/>
  </section>;
}

export function PastMatches({archive}:{archive:SavedMatchSummary[]}) {
  const [matchId,setMatchId]=useState(archive[0]?.id ?? '');
  const match=archive.find(item=>item.id===matchId);
  const [player,setPlayer]=useState('');
  if (!match) return <p className="club-card">Aquí verás las estadísticas cuando termines tu primera partida.</p>;
  const players=match.playerStats;
  const stats=players?.find(p=>p.id===player)?.stats ?? players?.reduce((sum,p)=>combine(sum,p.stats),emptyStats());
  return <section className="club-card">
    <label>Partida<select value={matchId} onChange={e=>{setMatchId(e.target.value);setPlayer('')}}>
      {archive.map(m=><option key={m.id} value={m.id}>{new Date(m.finishedAt).toLocaleString('es-ES')} · {m.mode} · {m.teamResults.map(t=>t.teamName).join(' / ')}</option>)}
    </select></label>
    {players && stats ? <>
      <label>Jugador<select value={player} onChange={e=>setPlayer(e.target.value)}>
        <option value="">Toda la partida</option>{players.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}
      </select></label><HitChart stats={stats}/>
    </> : <p>Esta partida se guardó con una versión anterior. Solo se conserva el resultado: {match.teamResults.map(t=>t.teamName+' '+t.score).join(' · ')}.</p>}
  </section>;
}
