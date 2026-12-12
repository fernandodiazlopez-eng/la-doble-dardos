import React, { useState } from 'react';
import { DartboardSVG } from './DartboardSVG';
import { combine, emptyStats, matchStats, readClub, saveClub, type HitStats, type Profile } from '../engine/profiles';
import type { GameState, Member } from '../types/darts';

export function HitChart({stats, onlyMap=false}:{stats:HitStats; onlyMap?:boolean}) {
  const targets = [...Array.from({length:20},(_,i)=>i+1),25,0];
  const max = Math.max(1,...Object.values(stats.hits).map(b=>b.reduce((a,n)=>a+n,0)));
  return <section className="club-stats">
    <h3>Mapa de calor</h3>
    <p>{stats.throws ? `${stats.throws} lanzamientos en la diana virtual` : 'Los impactos aparecerán aquí al registrar los dardos.'}</p>
    <div className="heat-board"><DartboardSVG selectedTarget={null} currentTurnDarts={[]} disabled onSelectBull={()=>{}} onSelectNumber={()=>{}} heat={stats.heat}/></div>
    {stats.throws > 0 && <p className="heat-scale">Menor concentración <i aria-hidden="true"/> Mayor</p>}
    {!onlyMap && <>
    <div className="club-metrics"><div><b>{stats.points}</b>Puntos totales</div><div><b>{(stats.points/(stats.throws||1)).toLocaleString('es',{maximumFractionDigits:2})}</b>Puntos por dardo</div></div>
    <h3>Impactos por número</h3><p className="chart-key"><i/>Simple <i/>Doble <i/>Triple</p>
    {targets.map(target=>{
      const bins=stats.hits[target]??[0,0,0];
      return <div key={target} className="hit-row" aria-label={`${target||'Fallo'}: ${bins[0]} simples, ${bins[1]} dobles, ${bins[2]} triples`}>
        <span>{target===25?'Centro':target||'Fallo'}</span><div className="hit-track">{bins.map((v,i)=><i key={i} style={{width:100*v/max+'%'}} title={String(v)}/>)}</div><b>{bins.reduce((a,n)=>a+n,0)}</b></div>
    })}
    </>}
  </section>;
}
export function MatchCharts({state, onlyMap=false}:{state:GameState; onlyMap?:boolean}) {
  const members=state.teams.flatMap(team=>team.members);
  const [chosen,setChosen]=useState('');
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
    <HitChart stats={stats} onlyMap={onlyMap}/>
  </section>;
}
export function ProfilePage({state}:{state:GameState|null}) {
  const [club,setClub]=useState(readClub);
  const [search,setSearch]=useState('');
  const [name,setName]=useState('');
  const [error,setError]=useState('');
  const [chosen,setChosen]=useState('');
  const profile=club.profiles.find(p=>p.id===chosen);
  const create=(e:React.FormEvent)=>{
    e.preventDefault();
    const clean=name.trim();
    if (!clean) return;
    if (club.profiles.some(p=>p.name.toLocaleLowerCase()===clean.toLocaleLowerCase())) {setError('Ya existe un perfil con ese nombre.');return;}
    const p={id:'perfil_'+crypto.randomUUID(), name:clean, totals:emptyStats()};
    const updated={...club,profiles:[...club.profiles,p]};
    saveClub(updated);setClub(updated);setName('');setSearch('');setChosen(p.id);setError('');
  };
  return <main className="profile-page"><h1>Jugadores del club</h1><p>Perfiles e historial guardados en este dispositivo.</p>
    <form className="club-card" onSubmit={create}><label>Crear perfil permanente<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)} placeholder="Nombre del jugador"/></label><button>Crear perfil</button>{error&&<p role="alert">{error}</p>}</form>
    <label>Buscar jugador<input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Buscar por nombre"/></label>
    <div className="profile-list">{club.profiles.filter(p=>p.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())).map(p=><button key={p.id} aria-pressed={p.id===chosen} onClick={()=>setChosen(p.id)}>{p.name}</button>)}</div>
    {profile&&<div className="club-card"><h2>{profile.name}</h2><HitChart stats={combine(profile.totals,club.lastArchived===state?.id?emptyStats():matchStats(state,profile.id))}/></div>}
  </main>;
}
export function ProfilePicker({member,profiles,used,onPick}:{member:Member;profiles:Profile[];used:string[];onPick:(m:Member)=>void}) {
  const [open,setOpen]=useState(false);
  const [q,setQ]=useState('');
  const saved=profiles.some(p=>p.id===member.id);
  return <div className="profile-picker"><span>{saved?'Permanente':'Temporal'}</span>
    <button type="button" onClick={()=>setOpen(!open)}>{open?'Cerrar':'Elegir perfil'}</button>
    {open&&<div><input autoFocus type="search" aria-label="Buscar perfil guardado" placeholder="Buscar perfil guardado" value={q} onChange={e=>setQ(e.target.value)}/>
      {profiles.filter(p=>!used.includes(p.id)&&p.name.toLocaleLowerCase().includes(q.trim().toLocaleLowerCase())).map(p=><button key={p.id} type="button" onClick={()=>{onPick(p);setOpen(false);setQ('')}}>{p.name}</button>)}
      {!profiles.length&&<p>Crea un perfil en Jugadores del club.</p>}
      {saved&&<button type="button" onClick={()=>{onPick({id:crypto.randomUUID(),name:member.name});setOpen(false)}}>Usar como temporal</button>}
    </div>}
  </div>;
}
