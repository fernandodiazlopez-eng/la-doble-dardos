import { MatchCharts } from './Profiles';
import React from 'react';
import { RotateCcw, Trophy, ArrowLeft, Trash2 } from 'lucide-react';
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
  const winner = state?.teams.find((t) => t.id === state.winnerTeamId) ?? null;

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

              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
