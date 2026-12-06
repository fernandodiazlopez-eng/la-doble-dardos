import React, { useEffect } from 'react';
import { X } from 'lucide-react';
import { applyDartThrow, isCricketTarget } from '../engine/dartsEngine';
import { DartMultiplier, DartTarget, GameState } from '../types/darts';

interface MultiplierBottomSheetProps {
  gameState: GameState;
  selectedTarget: DartTarget | null;
  onConfirm: (target: DartTarget, multiplier: DartMultiplier, ring?: "SINGLE_INNER" | "SINGLE_OUTER") => void;
  onCancel: () => void;
}

interface OptionPreview {
  multiplier: DartMultiplier;
  title: string;
  pointsLabel: string;
  resultLabel: string;
  tone: 'normal' | 'accent' | 'win' | 'bust';
}

function buildOptionPreview(
  gameState: GameState,
  target: DartTarget,
  multiplier: DartMultiplier
): OptionPreview {
  const simulated = applyDartThrow(gameState, { target, multiplier });
  const activeIdx = gameState.activeTeamIndex;
  const activeBefore = gameState.teams[activeIdx];
  const activeAfter = simulated.teams[activeIdx];
  const lastDart = simulated.currentTurn.darts[simulated.currentTurn.darts.length - 1];

  const isBull = target === 25;
  const title = isBull
    ? multiplier === 2
      ? '50'
      : '25'
    : `×${multiplier}`;

  const rawPoints = target * multiplier;
  const pointsLabel = `${rawPoints} pts`;

  if (gameState.config.mode === '301' || gameState.config.mode === '501') {
    if (lastDart?.causedWin) {
      return {
        multiplier,
        title,
        pointsLabel,
        resultLabel: 'Cierra · 0',
        tone: 'win',
      };
    }
    if (lastDart?.causedBust) {
      return {
        multiplier,
        title,
        pointsLabel,
        resultLabel: `Busto → ${activeAfter.score}`,
        tone: 'bust',
      };
    }
    return {
      multiplier,
      title,
      pointsLabel,
      resultLabel: `→ ${activeAfter.score}`,
      tone: multiplier === 3 ? 'accent' : 'normal',
    };
  }

  // CRICKET preview
  if (lastDart?.causedWin) {
    return {
      multiplier,
      title,
      pointsLabel,
      resultLabel: `Gana · ${activeAfter.score}`,
      tone: 'win',
    };
  }

  if (isCricketTarget(target)) {
    const prevMarks = activeBefore.cricketMarks[target];
    const nextMarks = activeAfter.cricketMarks[target];
    const ptsAdded = lastDart?.cricketPointsScored ?? 0;

    if (ptsAdded > 0) {
      return {
        multiplier,
        title,
        pointsLabel: `+${ptsAdded} pts`,
        resultLabel: `→ ${activeAfter.score} pts`,
        tone: 'accent',
      };
    }

    if (prevMarks < 3 && nextMarks === 3) {
      return {
        multiplier,
        title,
        pointsLabel: `+${nextMarks - prevMarks}m`,
        resultLabel: 'Cierra nº',
        tone: 'accent',
      };
    }

    if (nextMarks < 3) {
      return {
        multiplier,
        title,
        pointsLabel: `+${nextMarks - prevMarks}m`,
        resultLabel: `${nextMarks}/3 marcas`,
        tone: 'normal',
      };
    }

    return {
      multiplier,
      title,
      pointsLabel: 'Cerrado',
      resultLabel: `→ ${activeAfter.score} pts`,
      tone: 'normal',
    };
  }

  return {
    multiplier,
    title,
    pointsLabel: '0 pts',
    resultLabel: `Sin efecto · ${activeAfter.score}`,
    tone: 'normal',
  };
}

export const MultiplierBottomSheet: React.FC<MultiplierBottomSheetProps> = ({
  gameState,
  selectedTarget,
  onConfirm,
  onCancel,
}) => {
  useEffect(() => {
    if (selectedTarget === null) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedTarget, onCancel]);

  if (selectedTarget === null || selectedTarget === 0) {
    return null;
  }

  const activeTeam = gameState.teams[gameState.activeTeamIndex];
  const isBull = selectedTarget === 25;
  const multipliers: DartMultiplier[] = isBull ? [1, 2] : [1, 1, 2, 3];
  const options = multipliers.map((m) => buildOptionPreview(gameState, selectedTarget, m));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-bottle-deep/60 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label={
        isBull ? 'Elegir puntuación del centro' : `Elegir anillo para el número ${selectedTarget}`
      }
      onClick={onCancel}
    >
      <div
        className="w-full max-w-[520px] club-electronic-panel text-led-cream rounded-t-3xl border-t border-brass/40 px-4 pt-2.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] shadow-2xl animate-sheet-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag handle */}
        <div className="w-11 h-1.5 rounded-full bg-led-cream/25 mx-auto mb-3" />

        {/* Sheet Header */}
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-led-amber">
              {activeTeam.name} · Actual: {activeTeam.score}
            </div>
            <h2 className="font-display-tabular text-3xl font-extrabold uppercase tracking-wide leading-none mt-0.5">
              {isBull ? 'Centro (25 / 50)' : `Número ${selectedTarget}`}
            </h2>
          </div>

          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] min-w-[48px] flex items-center justify-center rounded-xl bg-white/10 text-led-cream hover:bg-white/15 active:scale-95 transition-all cursor-pointer shrink-0"
            aria-label="Cerrar selector"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Multiplier Options with Resulting Score */}
        <div className={`grid gap-2.5 ${'grid-cols-2'}`}>
          {options.map((opt, index) => {
            const btnStyle =
              opt.tone === 'win'
                ? 'bg-vermilion text-paper border-vermilion-deep'
                : opt.tone === 'bust'
                  ? 'bg-paper-deep text-vermilion border-vermilion/60'
                  : opt.tone === 'accent'
                    ? 'bg-paper text-bottle border-brass'
                    : 'bg-paper-card text-bottle border-bottle/25';

            return (
              <button
                key={index}
                type="button"
                onClick={() => onConfirm(selectedTarget, opt.multiplier, index === 0 ? 'SINGLE_INNER' : 'SINGLE_OUTER')}
                className={`min-h-[92px] px-2.5 py-2.5 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 active:scale-[0.97] transition-transform cursor-pointer ${btnStyle}`}
              >
                <span className="font-display-tabular text-4xl font-extrabold leading-none">
                  {opt.title}{!isBull && opt.multiplier === 1 && <small className="ml-1 text-lg">{index === 0 ? 'Interior' : 'Exterior'}</small>}
                </span>
                <span className="font-mono text-xs font-bold opacity-80 tabular-nums">
                  {opt.pointsLabel}
                </span>
                <span
                  className={`font-display-tabular text-base font-extrabold uppercase tracking-wide leading-tight tabular-nums ${
                    opt.tone === 'win'
                      ? 'text-paper'
                      : opt.tone === 'bust'
                        ? 'text-vermilion'
                        : 'text-bottle'
                  }`}
                >
                  {opt.resultLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
