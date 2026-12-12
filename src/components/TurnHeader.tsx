import React from 'react';
import { Menu } from 'lucide-react';
import { getCheckoutSuggestion, isTargetDeadInCricket } from '../engine/dartsEngine';
import { CRICKET_TARGETS, GameState } from '../types/darts';
import { OfflineStatusText } from './PWAInstallButton';

interface TurnHeaderProps {
  state: GameState;
  onOpenMenu: () => void;
}

const LedCricketMark: React.FC<{
  marks: number;
  isDead: boolean;
  isActiveRow: boolean;
}> = ({ marks, isDead, isActiveRow }) => {
  const stroke = isDead
    ? 'rgba(250, 243, 224, 0.28)'
    : isActiveRow
      ? '#F5C25C'
      : '#FAF3E0';

  if (marks <= 0) {
    return (
      <span
        className={`font-mono text-xs select-none ${
          isDead ? 'text-led-cream/25' : 'text-led-cream/35'
        }`}
      >
        ·
      </span>
    );
  }

  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      className="inline-block shrink-0"
      aria-label={`${marks} ${marks === 1 ? 'marca' : 'marcas'}`}
    >
      {marks >= 1 && (
        <line
          x1="5"
          y1="19"
          x2="19"
          y2="5"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
      {marks >= 2 && (
        <line
          x1="5"
          y1="5"
          x2="19"
          y2="19"
          stroke={stroke}
          strokeWidth="2.8"
          strokeLinecap="round"
        />
      )}
      {marks >= 3 && (
        <circle
          cx="12"
          cy="12"
          r="9"
          fill="none"
          stroke={stroke}
          strokeWidth="2.2"
        />
      )}
    </svg>
  );
};

export const TurnHeader: React.FC<TurnHeaderProps> = ({ state, onOpenMenu }) => {
  const activeTeam = state.teams[state.activeTeamIndex];
  const isCricket = state.config.mode === 'CRICKET';
  const rivals = state.teams.filter((t) => t.id !== activeTeam.id);

  const dartsLeft = Math.max(0, 3 - state.currentTurn.darts.length);
  const checkoutPath =
    !isCricket && state.status === 'PLAYING' && !state.currentTurn.busted
      ? getCheckoutSuggestion(
          activeTeam.score,
          dartsLeft > 0 ? dartsLeft : 3,
          state.config.doubleOut
        )
      : null;

  const turnPoints = state.currentTurn.busted
    ? 0
    : state.currentTurn.darts.reduce((sum, d) => sum + d.points, 0);

  return (
    <header className="score-head club-electronic-panel text-led-cream safe-pt border-b border-brass/35 px-3 pb-2.5 pt-2">
      {/* Top Row: Active Turn Player & Giant Score + Rivals + Compact Menu Button */}
      <div className="flex items-start justify-between gap-2.5">
        {/* Active Player / Team Block (Single source of truth, zero duplication) */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-led-amber">
            <span>{isCricket ? 'Cricket' : state.config.mode}</span>
            {!isCricket && (
              <>
                <span aria-hidden="true">·</span>
                <span>{state.config.doubleOut ? 'Doble' : 'Libre'}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">R{state.roundNumber}</span>
            <OfflineStatusText />
          </div>

          <div className="flex items-baseline gap-2.5 mt-0.5">
            <span className="font-display-tabular text-5xl sm:text-[54px] font-extrabold leading-none tabular-nums tracking-tight text-led-cream">
              {activeTeam.score}
            </span>
            <div className="min-w-0">
              <div className="font-display-tabular text-xl font-extrabold uppercase tracking-wide leading-tight truncate text-led-cream">
                {activeTeam.name}
              </div>
              {state.config.participantMode === 'TEAMS' ? (
                <div className="text-xs font-semibold text-led-amber truncate">
                  Tira: {state.currentTurn.memberName}
                </div>
              ) : (
                <div className="font-mono text-[11px] font-semibold text-led-cream/70 tabular-nums">
                  {state.currentTurn.busted
                    ? `Busto → ${state.currentTurn.turnStartScore}`
                    : isCricket
                      ? 'En turno'
                      : `Turno: +${turnPoints}`}
                </div>
              )}
            </div>
          </div>

          {/* Checkout Suggestion or Bust inline alert */}
          {state.currentTurn.busted ? (
            <div
              role="alert"
              className="mt-1 inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-vermilion bg-led-cream px-2 py-0.5 rounded"
            >
              <span>Busto · Restaura {state.currentTurn.turnStartScore}</span>
            </div>
          ) : (
            checkoutPath && (
              <div className="mt-1 text-xs font-mono font-bold text-led-amber tracking-wide tabular-nums">
                Cierre: {checkoutPath.join(' · ')}
              </div>
            )
          )}
        </div>

        {/* Rivals Summary + Menu Trigger */}
        <div className="flex items-start gap-2 shrink-0">
          {rivals.length > 0 && !isCricket && (
            <div className="flex flex-col items-end gap-1 max-w-[138px]">
              {rivals.slice(0, 3).map((rival) => (
                <div
                  key={rival.id}
                  className="flex items-baseline justify-end gap-1.5 text-right w-full"
                >
                  <span className="text-xs font-semibold text-led-cream/75 truncate max-w-[76px]">
                    {rival.name}
                  </span>
                  <span className="font-display-tabular text-2xl font-extrabold leading-none tabular-nums text-led-cream/95">
                    {rival.score}
                  </span>
                </div>
              ))}
              {rivals.length > 3 && (
                <span className="text-[10px] font-bold text-led-amber">
                  +{rivals.length - 3} más
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={onOpenMenu}
            className="min-h-[44px] min-w-[44px] -mr-1 flex items-center justify-center rounded-xl bg-white/10 text-led-cream hover:bg-white/15 active:scale-95 transition-all cursor-pointer shrink-0"
            aria-label="Abrir menú de partida"
          >
            <Menu className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Immediate Cricket Marks Matrix (7 columns x Active + Rivals) */}
      {isCricket && (
        <div className="mt-2 pt-2 border-t border-brass/25">
          <div className="overflow-x-auto max-h-[132px] overflow-y-auto">
            <table className="w-full border-collapse text-center">
              <thead>
                <tr className="text-[11px] font-display-tabular font-extrabold uppercase tracking-wider text-led-cream/75">
                  <th className="text-left pr-1.5 font-sans font-bold text-[10px] text-led-amber w-20 truncate">
                    Jugador
                  </th>
                  {CRICKET_TARGETS.map((target) => {
                    const dead = isTargetDeadInCricket(state.teams, target);
                    return (
                      <th
                        key={target}
                        className={`pb-1 font-display-tabular text-sm ${
                          dead ? 'text-led-cream/35 line-through' : 'text-led-cream'
                        }`}
                      >
                        {target === 25 ? 'C' : target}
                      </th>
                    );
                  })}
                  <th className="text-right pl-1.5 font-sans font-bold text-[10px] text-led-cream/75 w-10">
                    Pts
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {state.teams.map((team, idx) => {
                  const isActive = idx === state.activeTeamIndex && state.status === 'PLAYING';
                  return (
                    <tr
                      key={team.id}
                      className={isActive ? 'bg-white/[0.08]' : ''}
                    >
                      <td className="py-1 pr-1.5 text-left max-w-[80px]">
                        <div
                          className={`text-xs font-bold truncate ${
                            isActive ? 'text-led-amber' : 'text-led-cream/85'
                          }`}
                        >
                          {isActive ? '▸ ' : ''}
                          {team.name}
                        </div>
                      </td>
                      {CRICKET_TARGETS.map((target) => {
                        const dead = isTargetDeadInCricket(state.teams, target);
                        return (
                          <td key={target} className="py-0.5 px-0.5">
                            <div className="flex items-center justify-center min-h-[22px]">
                              <LedCricketMark
                                marks={team.cricketMarks[target]}
                                isDead={dead}
                                isActiveRow={isActive}
                              />
                            </div>
                          </td>
                        );
                      })}
                      <td
                        className={`py-1 pl-1.5 text-right font-display-tabular text-lg font-extrabold tabular-nums leading-none ${
                          isActive ? 'text-led-amber' : 'text-led-cream/90'
                        }`}
                      >
                        {team.score}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </header>
  );
};
