import { MatchCharts } from './Profiles';
import React from 'react';
import { RotateCcw, Trophy, ArrowLeft, Trash2 } from 'lucide-react';
import {
  computeMatchStats,
  getAllTurnsIncludingCurrent,
} from '../engine/dartsEngine';
import { GameState, SavedMatchSummary } from '../types/darts';

interface SummaryViewProps {
  state: GameState | null;
  archive: SavedMatchSummary[];
  onBackToMatch: () => void;
  onUndoLast: () => void;
  onRematch: () => void;
  onNewSetup: () => void;
  onClearArchive: () => void;
}

export const SummaryView: React.FC<SummaryViewProps> = ({
  state,
  archive,
  onBackToMatch,
  onUndoLast,
  onRematch,
  onNewSetup,
  onClearArchive,
}) => {
  const stats = state ? computeMatchStats(state) : [];
  const allTurns = state ? getAllTurnsIncludingCurrent(state).slice().reverse() : [];
  const winner = state?.teams.find((t) => t.id === state.winnerTeamId) ?? null;
  const isCricket = state?.config.mode === 'CRICKET';

  return (
    <div className="px-3 py-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-5">
      {state && <MatchCharts key={state.id} state={state}/>}
      {state ? (
        <>
          <div
            className={`rounded-2xl border p-4 space-y-3.5 ${
              state.status === 'FINISHED'
                ? 'bg-bottle text-paper border-bottle-deep'
                : 'bg-paper-card text-bottle border-bottle/20'
            }`}
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider opacity-85">
                <span>
                  {state.config.mode === 'CRICKET'
                    ? 'Cricket'
                    : `${state.config.mode} ${state.config.doubleOut ? '· Cierre doble' : '· Cierre libre'}`}
                </span>
                <span aria-hidden="true">·</span>
                <span>Ronda {state.roundNumber}</span>
              </div>

              {state.status === 'FINISHED' && winner ? (
                <div className="flex items-center gap-2.5">
                  <Trophy className="w-8 h-8 text-vermilion shrink-0" />
                  <h2 className="font-display-tabular text-4xl font-extrabold uppercase tracking-wide leading-none">
                    Victoria de {winner.name}
                  </h2>
                </div>
              ) : (
                <h2 className="font-display-tabular text-3xl font-extrabold uppercase tracking-wide leading-none">
                  {state.status === 'FINISHED' ? 'Partida terminada' : 'Resumen de partida'}
                </h2>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {state.status === 'PLAYING' ? (
                <button
                  type="button"
                  onClick={onBackToMatch}
                  className="w-full min-h-[54px] px-4 py-2.5 rounded-xl bg-bottle text-paper font-display-tabular text-2xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 active:scale-[0.98] cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                  <span>Volver al tablero</span>
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={onRematch}
                    className="min-h-[54px] px-4 py-2.5 rounded-xl bg-vermilion text-paper font-display-tabular text-2xl font-extrabold uppercase tracking-wide active:scale-[0.98] cursor-pointer"
                  >
                    Revancha
                  </button>
                  <button
                    type="button"
                    onClick={onNewSetup}
                    className="min-h-[54px] px-4 py-2.5 rounded-xl bg-paper text-bottle font-display-tabular text-xl font-extrabold uppercase tracking-wide active:scale-[0.98] cursor-pointer"
                  >
                    Nueva
                  </button>
                </div>
              )}

              {state.history.length > 0 && (
                <button
                  type="button"
                  onClick={onUndoLast}
                  className={`w-full min-h-[50px] px-4 py-2 rounded-xl border text-base font-bold flex items-center justify-center gap-2 cursor-pointer ${
                    state.status === 'FINISHED'
                      ? 'border-paper/30 text-paper'
                      : 'border-bottle/25 text-bottle'
                  }`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Deshacer último dardo</span>
                </button>
              )}
            </div>
          </div>

          {/* Mobile Stacked Stats Cards */}
          <div className="space-y-3">
            <h3 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide text-bottle px-1">
              Estadísticas
            </h3>
            {stats.map((row) => {
              const isWinRow = state.winnerTeamId === row.teamId;
              return (
                <div
                  key={row.teamId}
                  className={`rounded-2xl border p-4 space-y-3 ${
                    isWinRow
                      ? 'bg-paper-card border-vermilion/50'
                      : 'bg-paper-card border-bottle/20'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2 border-b border-bottle/15 pb-2">
                    <div>
                      <h4 className="font-display-tabular text-2xl font-extrabold text-bottle leading-tight">
                        {row.teamName}
                      </h4>
                      {isWinRow && (
                        <span className="text-xs font-bold uppercase text-vermilion">
                          Ganador
                        </span>
                      )}
                    </div>
                    <span className="font-display-tabular text-4xl font-extrabold tabular-nums text-bottle">
                      {row.currentScore}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center">
                    <div className="bg-paper rounded-xl p-2">
                      <div className="text-[11px] font-bold uppercase text-bottle-muted">
                        {isCricket ? 'MPR' : 'Media 3D'}
                      </div>
                      <div className="font-display-tabular text-2xl font-extrabold tabular-nums text-bottle">
                        {isCricket ? row.mpr.toFixed(2) : row.threeDartAvg.toFixed(1)}
                      </div>
                    </div>
                    <div className="bg-paper rounded-xl p-2">
                      <div className="text-[11px] font-bold uppercase text-bottle-muted">
                        Mejor
                      </div>
                      <div className="font-display-tabular text-2xl font-extrabold tabular-nums text-bottle">
                        {row.bestTurn}
                      </div>
                    </div>
                    <div className="bg-paper rounded-xl p-2">
                      <div className="text-[11px] font-bold uppercase text-bottle-muted">
                        Dardos
                      </div>
                      <div className="font-display-tabular text-2xl font-extrabold tabular-nums text-bottle">
                        {row.dartsThrown}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-semibold text-bottle-muted px-1 tabular-nums">
                    <span>Dobles: {row.doublesHit}</span>
                    <span>Triples: {row.triplesHit}</span>
                    {!isCricket && <span>Bustos: {row.busts}</span>}
                    {isCricket && <span>Cerrados: {row.closedTargetsCount}/7</span>}
                  </div>

                  {state.config.participantMode === 'TEAMS' && (
                    <div className="pt-2 border-t border-bottle/15 space-y-1.5">
                      {row.members.map((m) => (
                        <div
                          key={m.memberId}
                          className="flex items-center justify-between text-sm text-bottle"
                        >
                          <span className="font-semibold">{m.memberName}</span>
                          <span className="font-mono text-xs text-bottle-muted tabular-nums">
                            {m.dartsThrown}d ·{' '}
                            {isCricket
                              ? `${m.mpr.toFixed(2)} MPR`
                              : `${m.threeDartAvg.toFixed(1)} med`}{' '}
                            · mejor {m.bestTurn}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Historial de turnos */}
          <div className="bg-paper-card border border-bottle/20 rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-bottle/15">
              <h3 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide text-bottle">
                Historial de turnos ({allTurns.length})
              </h3>
            </div>
            {allTurns.length === 0 ? (
              <p className="p-4 text-sm text-bottle-muted">
                Todavía no hay dardos registrados.
              </p>
            ) : (
              <div className="divide-y divide-bottle/15 max-h-80 overflow-y-auto">
                {allTurns.map((turn) => {
                  const teamName =
                    state.teams.find((t) => t.id === turn.teamId)?.name ?? 'Jugador';
                  const turnPts = turn.busted
                    ? 0
                    : isCricket
                      ? turn.darts.reduce((s, d) => s + d.cricketPointsScored, 0)
                      : turn.darts.reduce((s, d) => s + d.points, 0);
                  const totalMarks = turn.darts.reduce((s, d) => s + d.cricketMarksAdded, 0);

                  return (
                    <div
                      key={turn.id}
                      className="px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="font-bold text-base text-bottle truncate">
                          R{turn.roundNumber} · {teamName}
                          {state.config.participantMode === 'TEAMS' && (
                            <span className="text-bottle-muted font-medium">
                              {' '}
                              ({turn.memberName})
                            </span>
                          )}
                        </div>
                        <div className="font-mono text-sm text-bottle-muted mt-0.5 tabular-nums">
                          {turn.darts.map((d) => d.label).join(' · ') || 'Sin dardos'}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        {turn.busted ? (
                          <span className="font-display-tabular text-xl font-extrabold uppercase text-vermilion">
                            Busto
                          </span>
                        ) : isCricket ? (
                          <span className="font-mono text-sm font-bold text-bottle tabular-nums">
                            {totalMarks > 0 ? `+${totalMarks}m` : ''}{' '}
                            {turnPts > 0 ? `+${turnPts}` : totalMarks === 0 ? '0' : ''}
                          </span>
                        ) : (
                          <span className="font-display-tabular text-2xl font-extrabold tabular-nums text-bottle">
                            {turnPts}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      ) : (
        <div className="bg-paper-card border border-bottle/20 rounded-2xl p-6 text-center space-y-4">
          <h2 className="font-display-tabular text-3xl font-extrabold uppercase text-bottle">
            No hay partida activa
          </h2>
          <button
            type="button"
            onClick={onNewSetup}
            className="w-full min-h-[56px] px-5 py-3 rounded-xl bg-vermilion text-paper font-display-tabular text-2xl font-extrabold uppercase tracking-wide cursor-pointer"
          >
            Configurar partida
          </button>
        </div>
      )}

      {archive.length > 0 && (
        <div className="bg-paper-card border border-bottle/20 rounded-2xl overflow-hidden">
          <div className="px-4 py-3 border-b border-bottle/15 flex items-center justify-between gap-2">
            <h3 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide text-bottle">
              Partidas guardadas
            </h3>
            <button
              type="button"
              onClick={onClearArchive}
              className="min-h-[44px] px-3 py-1 rounded-lg text-xs font-bold text-bottle-muted hover:text-vermilion flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Trash2 className="w-4 h-4" />
              <span>Limpiar</span>
            </button>
          </div>
          <div className="divide-y divide-bottle/15">
            {archive.map((item) => (
              <div key={item.id} className="px-4 py-3 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-bold text-base text-bottle">
                    {item.winnerTeamName}
                  </span>
                  <span className="text-xs font-semibold text-bottle-muted tabular-nums">
                    {item.mode === 'CRICKET' ? 'Cricket' : item.mode} · {item.roundsPlayed}r
                  </span>
                </div>
                <div className="text-xs text-bottle-muted tabular-nums">
                  {item.teamResults
                    .map(
                      (r) =>
                        `${r.teamName}: ${r.score} (${
                          item.mode === 'CRICKET'
                            ? `${r.mpr.toFixed(2)} MPR`
                            : `${r.threeDartAvg.toFixed(1)} med`
                        })`
                    )
                    .join(' · ')}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
