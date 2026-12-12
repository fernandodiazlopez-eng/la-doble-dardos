import { ProfilePicker } from './Profiles';
import { readClub } from '../engine/profiles';
import type { Member } from '../types/darts';
import React, { useState } from 'react';
import { Plus, Trash2, Users, User } from 'lucide-react';
import { GameConfig, GameMode, ParticipantMode } from '../types/darts';
import { PWAInstallButton } from './PWAInstallButton';

interface SetupScreenProps {
  initialConfig: GameConfig;
  hasActiveMatch: boolean;
  onStartMatch: (config: GameConfig) => void;
  onResumeMatch: () => void;
  onProfiles: () => void;
}

let setupIdSeq = 0;
function nextSetupId(prefix: string): string {
  setupIdSeq += 1;
  return `${prefix}_${Date.now().toString(36)}_${setupIdSeq}`;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({
  initialConfig,
  hasActiveMatch,
  onStartMatch,
  onResumeMatch,
  onProfiles,
}) => {
  const [mode, setMode] = useState<GameMode>(initialConfig.mode);
  const [doubleOut, setDoubleOut] = useState<boolean>(initialConfig.doubleOut);
  const [participantMode, setParticipantMode] = useState<ParticipantMode>(
    initialConfig.participantMode
  );
  const [teams, setTeams] = useState(initialConfig.teams);

  const [profiles] = useState(()=>readClub().profiles);
  const used = teams.flatMap(t=>t.members.map(m=>m.id));
  const picker = (teamId: string, member: Member) => <ProfilePicker member={member} profiles={profiles} used={used} onPick={picked=>{
    setTeams(prev=>prev.map(t=>t.id!==teamId?t:{
      ...t,name:participantMode==='INDIVIDUAL'?picked.name:t.name,
      members:t.members.map(m=>m.id===member.id?{id:picked.id,name:picked.name}:m)
    }));
  }}/>;
  const handleModeChange = (nextMode: GameMode) => {
    setMode(nextMode);
  };

  const handleParticipantModeChange = (nextPM: ParticipantMode) => {
    setParticipantMode(nextPM);
    if (nextPM === 'TEAMS') {
      setTeams((prev) =>
        prev.map((t, idx) => ({
          ...t,
          name: t.name.startsWith('Jugador ') ? `Equipo ${idx + 1}` : t.name,
          members:
            t.members.length >= 2
              ? t.members
              : [
                  ...t.members,
                  { id: nextSetupId('mem'), name: `Miembro ${t.members.length + 1}` },
                ],
        }))
      );
    } else {
      setTeams((prev) =>
        prev.map((t, idx) => ({
          ...t,
          name: t.members[0]?.name || t.name || `Jugador ${idx + 1}`,
          members: [t.members[0] ?? { id: nextSetupId('mem'), name: `Jugador ${idx + 1}` }],
        }))
      );
    }
  };

  const handleAddParticipant = () => {
    const num = teams.length + 1;
    if (participantMode === 'TEAMS') {
      setTeams((prev) => [
        ...prev,
        {
          id: nextSetupId('team'),
          name: `Equipo ${num}`,
          members: [
            { id: nextSetupId('mem'), name: `Jugador ${num}A` },
            { id: nextSetupId('mem'), name: `Jugador ${num}B` },
          ],
        },
      ]);
    } else {
      setTeams((prev) => [
        ...prev,
        {
          id: nextSetupId('team'),
          name: `Jugador ${num}`,
          members: [{ id: nextSetupId('mem'), name: `Jugador ${num}` }],
        },
      ]);
    }
  };

  const handleRemoveParticipant = (teamId: string) => {
    if (teams.length <= 1) return;
    setTeams((prev) => prev.filter((t) => t.id !== teamId));
  };

  const handleTeamNameChange = (teamId: string, name: string) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        if (participantMode === 'INDIVIDUAL') {
          return {
            ...t,
            name,
            members: [{ id: t.members[0]?.id ?? nextSetupId('mem'), name }],
          };
        }
        return { ...t, name };
      })
    );
  };

  const handleAddMember = (teamId: string) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        const mNum = t.members.length + 1;
        return {
          ...t,
          members: [...t.members, { id: nextSetupId('mem'), name: `Miembro ${mNum}` }],
        };
      })
    );
  };

  const handleRemoveMember = (teamId: string, memberId: string) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId || t.members.length <= 1) return t;
        return {
          ...t,
          members: t.members.filter((m) => m.id !== memberId),
        };
      })
    );
  };

  const handleMemberNameChange = (teamId: string, memberId: string, name: string) => {
    setTeams((prev) =>
      prev.map((t) => {
        if (t.id !== teamId) return t;
        return {
          ...t,
          members: t.members.map((m) => (m.id === memberId ? { ...m, name } : m)),
        };
      })
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartMatch({
      mode,
      doubleOut: mode === 'CRICKET' ? false : doubleOut,
      participantMode,
      teams,
    });
  };

  return (
    <div className="setup-slip px-3 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-4">
      <button type="button" className="club-link" onClick={onProfiles}>Jugadores del club <span>Perfiles y estadísticas →</span></button>
      <PWAInstallButton variant="banner" />

      {hasActiveMatch && (
        <div className="bg-bottle text-paper rounded-2xl p-4 space-y-3">
          <div>
            <p className="font-display-tabular text-2xl font-extrabold tracking-wide uppercase leading-tight">
              Partida en curso guardada
            </p>
            <p className="text-sm text-paper/85 mt-0.5">
              Retómala donde la dejaste o configura una nueva.
            </p>
          </div>
          <button
            type="button"
            onClick={onResumeMatch}
            className="w-full min-h-[54px] px-4 py-2.5 rounded-xl bg-paper text-bottle font-display-tabular text-2xl font-extrabold tracking-wide uppercase active:scale-[0.98] transition-all cursor-pointer"
          >
            Reanudar partida
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Modalidad */}
        <div className="slip-section space-y-4">
          <h2 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide text-bottle border-b border-bottle/15 pb-2.5">
            Modalidad
          </h2>

          <div className="grid grid-cols-3 gap-2">
            {(['301', '501', 'CRICKET'] as GameMode[]).map((item) => {
              const active = mode === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => handleModeChange(item)}
                  aria-pressed={active}
                  className={`mode-key min-h-[64px] px-2 py-2.5 rounded-xl border-2 font-display-tabular text-3xl font-extrabold tracking-wide uppercase transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-bottle text-paper border-bottle-deep'
                      : 'bg-paper text-bottle border-bottle/20'
                  }`}
                >
                  <strong>{item === 'CRICKET' ? 'Cricket' : item}</strong><small>{item === 'CRICKET' ? 'Cerrar números' : 'A cero'}</small>
                </button>
              );
            })}
          </div>

          {mode !== 'CRICKET' ? (
            <div className="pt-1 flex items-center justify-between gap-3">
              <div>
                <p className="font-bold text-base text-bottle">Cierre doble</p>
                <p className="text-xs text-bottle-muted">
                  Cerrar con doble o centro de 50.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={doubleOut}
                onClick={() => setDoubleOut((prev) => !prev)}
                className={`min-h-[50px] min-w-[116px] px-4 py-2 rounded-xl border font-display-tabular text-xl font-extrabold uppercase tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  doubleOut
                    ? 'bg-vermilion text-paper border-vermilion-deep'
                    : 'bg-paper-deep text-bottle border-bottle/25'
                }`}
              >
                {doubleOut ? 'Activado' : 'Libre'}
              </button>
            </div>
          ) : (
            <p className="text-sm text-bottle-muted leading-snug">
              Del 20 al 15 y Centro. Tres marcas cierran; sobrantes suman puntos mientras haya rival abierto.
            </p>
          )}
        </div>

        {/* Jugadores y equipos */}
        <div className="slip-section space-y-4">
          <div className="space-y-3 border-b border-bottle/15 pb-3">
            <h2 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide text-bottle">
              Jugadores y equipos
            </h2>

            <div className="grid grid-cols-2 gap-2 bg-paper-deep p-1.5 rounded-xl border border-bottle/15">
              <button
                type="button"
                onClick={() => handleParticipantModeChange('INDIVIDUAL')}
                className={`min-h-[48px] px-3 py-2 rounded-lg text-sm font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  participantMode === 'INDIVIDUAL'
                    ? 'bg-bottle text-paper'
                    : 'text-bottle'
                }`}
              >
                <User className="w-4 h-4" />
                <span>Individual</span>
              </button>
              <button
                type="button"
                onClick={() => handleParticipantModeChange('TEAMS')}
                className={`min-h-[48px] px-3 py-2 rounded-lg text-sm font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  participantMode === 'TEAMS'
                    ? 'bg-bottle text-paper'
                    : 'text-bottle'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>Equipos</span>
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {teams.map((team, idx) => (
              <div
                key={team.id}
                className="bg-paper border border-bottle/20 rounded-xl p-3 space-y-2.5"
              >
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-bold text-bottle-muted w-6 text-center tabular-nums shrink-0">
                    {idx + 1}.
                  </span>
                  <input
                    type="text"
                    readOnly={participantMode==='INDIVIDUAL' && profiles.some(p=>p.id===team.members[0]?.id)}
                    value={team.name}
                    onChange={(e) => handleTeamNameChange(team.id, e.target.value)}
                    placeholder={
                      participantMode === 'TEAMS' ? `Equipo ${idx + 1}` : `Jugador ${idx + 1}`
                    }
                    aria-label={
                      participantMode === 'TEAMS' ? `Nombre del equipo ${idx + 1}` : `Nombre del jugador ${idx + 1}`
                    }
                    className="flex-1 min-h-[50px] px-3.5 py-2 rounded-xl bg-paper-card border border-bottle/25 text-bottle font-bold text-lg focus:outline-none focus:border-bottle"
                  />
                  {teams.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveParticipant(team.id)}
                      className="min-h-[50px] min-w-[50px] flex items-center justify-center rounded-xl border border-bottle/20 text-bottle-muted hover:text-vermilion transition-colors cursor-pointer shrink-0"
                      aria-label={`Eliminar ${team.name}`}
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  )}
                </div>

                {participantMode === 'INDIVIDUAL' && picker(team.id,team.members[0])}
                {participantMode === 'TEAMS' && (
                  <div className="pl-6 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-bottle-muted uppercase tracking-wide">
                        Miembros rotativos ({team.members.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => handleAddMember(team.id)}
                        className="min-h-[42px] px-3 py-1.5 rounded-lg text-xs font-bold text-bottle bg-paper-deep flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <Plus className="w-4 h-4" />
                        <span>Añadir</span>
                      </button>
                    </div>

                    <div className="space-y-2">
                      {team.members.map((member, mIdx) => (
                        <div key={member.id}><div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            readOnly={profiles.some(p=>p.id===member.id)}
                            value={member.name}
                            onChange={(e) =>
                              handleMemberNameChange(team.id, member.id, e.target.value)
                            }
                            placeholder={`Miembro ${mIdx + 1}`}
                            aria-label={`Miembro ${mIdx + 1} de ${team.name}`}
                            className="flex-1 min-h-[48px] px-3.5 py-2 rounded-xl bg-paper-card border border-bottle/20 text-bottle text-base font-semibold focus:outline-none focus:border-bottle"
                          />
                          {team.members.length > 1 && (
                            <button
                              type="button"
                              onClick={() => handleRemoveMember(team.id, member.id)}
                              className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl text-bottle-muted hover:text-vermilion cursor-pointer shrink-0"
                              aria-label={`Quitar a ${member.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>{picker(team.id,member)}</div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddParticipant}
            className="w-full min-h-[54px] px-4 py-2.5 rounded-xl border-2 border-dashed border-bottle/35 text-bottle font-display-tabular text-xl font-bold uppercase tracking-wide flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"
          >
            <Plus className="w-5 h-5" />
            <span>
              {participantMode === 'TEAMS' ? 'Añadir equipo' : 'Añadir jugador'}
            </span>
          </button>
        </div>

        <button
          type="submit"
          className="start-match w-full min-h-[62px] px-6 py-3.5 rounded-2xl bg-vermilion text-paper font-display-tabular text-3xl font-extrabold uppercase tracking-wider active:scale-[0.98] transition-all cursor-pointer shadow-sm"
        >
          Comenzar partida
        </button>
      </form>
    </div>
  );
};
