import { PastMatches } from './components/Profiles';
import { matchStats } from './engine/profiles';
import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  PlusCircle,
  RotateCcw,
  SkipForward,
  Trophy,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { DartboardSVG } from './components/DartboardSVG';
import { MultiplierBottomSheet } from './components/MultiplierBottomSheet';
import { OfflineStatusText, PWAInstallButton } from './components/PWAInstallButton';
import { SetupScreen } from './components/SetupScreen';
import { SummaryView } from './components/SummaryView';
import { TurnHeader } from './components/TurnHeader';
import {
  advanceTurn,
  applyDartThrow,
  computeMatchStats,
  createInitialGameState,
  undoLastAction,
} from './engine/dartsEngine';
import {
  DartMultiplier,
  DartTarget,
  GameConfig,
  GameState,
  SavedMatchSummary,
} from './types/darts';
import { playDartImpactSound, prepareSounds, type Impact } from './utils/sound';
import {
  appendMatchToArchive,
  clearMatchArchive,
  loadActiveMatch,
  loadLastConfig,
  loadMatchArchive,
  loadSoundEnabled,
  saveActiveMatch,
  saveLastConfig,
  saveSoundEnabled,
} from './utils/storage';

type AppView = 'SETUP' | 'PLAY' | 'SUMMARY' | 'HOME' | 'ARCHIVE';

const DEFAULT_CONFIG: GameConfig = {
  mode: '501',
  doubleOut: true,
  participantMode: 'INDIVIDUAL',
  teams: [
    { id: 'team_1', name: 'Jugador 1', members: [{ id: 'mem_1', name: 'Jugador 1' }] },
    { id: 'team_2', name: 'Jugador 2', members: [{ id: 'mem_2', name: 'Jugador 2' }] },
  ],
};

export default function App() {
  const [gameState, setGameState] = useState<GameState | null>(() => loadActiveMatch());
  const [lastConfig, setLastConfig] = useState<GameConfig>(
    () => loadLastConfig() ?? DEFAULT_CONFIG
  );
  useEffect(()=>saveLastConfig(lastConfig),[lastConfig]);
  const [archive, setArchive] = useState<SavedMatchSummary[]>(() => loadMatchArchive());
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => loadSoundEnabled());
  const [view,setView] = useState<AppView>('HOME');

  const [selectedTarget, setSelectedTarget] = useState<DartTarget | null>(null);
  const [menuOpen, setMenuOpen] = useState<boolean | 'confirm'>(false);

  useEffect(() => {
    saveActiveMatch(gameState);
  }, [gameState]);

  const [moment, setMoment] = useState<{id: string; title: string; detail: string} | null>(null);
  useEffect(() => {
    if (!moment) return;
    const timeout = window.setTimeout(() => setMoment(null), 1650);
    return () => window.clearTimeout(timeout);
  }, [moment]);

  useEffect(() => {
    if (view !== 'PLAY' || gameState?.status !== 'FINISHED') return;
    const timeout=window.setTimeout(()=>{setMenuOpen(false);setView('HOME')},1650);
    return ()=>window.clearTimeout(timeout);
  },[view,gameState?.status]);

  const toggleSound = () => {
    const enabled = !soundEnabled;
    setSoundEnabled(enabled);
    saveSoundEnabled(enabled);
    if (enabled) playDartImpactSound(true, 'double');
  };

  const archiveFinishedMatch = (finishedState: GameState) => {
    const winner = finishedState.teams.find((t) => t.id === finishedState.winnerTeamId);
    const stats = computeMatchStats(finishedState);
    const summary: SavedMatchSummary = {
      id: finishedState.id,
      createdAt: finishedState.createdAt,
      finishedAt: finishedState.finishedAt ?? Date.now(),
      mode: finishedState.config.mode,
      doubleOut: finishedState.config.doubleOut,
      participantMode: finishedState.config.participantMode,
      winnerTeamName: winner?.name ?? 'Sin ganador',
      roundsPlayed: finishedState.roundNumber,
      playerStats: finishedState.teams.flatMap(team=>team.members.map(member=>({
        id:member.id,name:member.name,stats:matchStats(finishedState,member.id)
      }))),
      teamResults: stats.map((s) => ({
        teamName: s.teamName,
        score: s.currentScore,
        threeDartAvg: s.threeDartAvg,
        mpr: s.mpr,
        isWinner: s.teamId === finishedState.winnerTeamId,
      })),
    };
    setArchive(appendMatchToArchive(summary));
  };

  const finishEarly = () => {
    if (!gameState || gameState.status !== 'PLAYING') return;
    const finished: GameState = {
      ...gameState, status: 'FINISHED', finishedAt: Date.now(),
      winnerTeamId: null, history: [],
      currentTurn: { ...gameState.currentTurn, turnEnded: true },
    };
    archiveFinishedMatch(finished);
    setGameState(finished);
    setMenuOpen(false);
    setMoment(null);
    setView('HOME');
  };

  const handleStartMatch = (config: GameConfig) => {
    setMoment(null);
    if (gameState?.status === 'PLAYING') archiveFinishedMatch({...gameState,status:'FINISHED',finishedAt:Date.now()});
    setLastConfig(config);
    const fresh = createInitialGameState(config);
    setGameState(fresh);
    setSelectedTarget(null);
    setMenuOpen(false);
    setView('PLAY');
  };

  const handleRematch = () => {
    if (!gameState) {
      handleStartMatch(lastConfig);
      return;
    }
    const rematchConfig: GameConfig = {
      mode: gameState.config.mode,
      doubleOut: gameState.config.doubleOut,
      participantMode: gameState.config.participantMode,
      teams: gameState.teams.map((t) => ({
        id: t.id,
        name: t.name,
        members: t.members.map((m) => ({ id: m.id, name: m.name })),
      })),
    };
    handleStartMatch(rematchConfig);
  };

  const handleSelectNumber = (
    target: Exclude<DartTarget, 0 | 25>
  ) => {
    if (!gameState || gameState.status === 'FINISHED' || gameState.currentTurn.turnEnded) {
      return;
    }
    if (soundEnabled) prepareSounds();
    setSelectedTarget(target);
  };

  const handleSelectBull = () => {
    if (!gameState || gameState.status === 'FINISHED' || gameState.currentTurn.turnEnded) {
      return;
    }
    if (soundEnabled) prepareSounds();
    setSelectedTarget(25);
  };

  const handleThrowDart = (target: DartTarget, multiplier: DartMultiplier) => {
    if (!gameState || gameState.status === 'FINISHED' || gameState.currentTurn.turnEnded) {
      return;
    }
    const nextState = applyDartThrow(gameState, {
      target,
      multiplier,
      preferredSingleRing: target >= 1 && target <= 20 && multiplier === 1
        ? (Math.random() < 0.5 ? 'SINGLE_INNER' : 'SINGLE_OUTER')
        : undefined,
    });
    const lastDart = nextState.currentTurn.darts[nextState.currentTurn.darts.length - 1];

    const team = nextState.teams[gameState.activeTeamIndex];
    const perfect = nextState.currentTurn.darts.length === 3 &&
      nextState.currentTurn.darts.every(dart => dart.target === 20 && dart.multiplier === 3);
    let kind: Impact = 'single';
    let title = '';
    let detail = lastDart.label;
    if (nextState.status === 'FINISHED') {
      kind = 'win';
      title = '¡Victoria!';
      detail = team.name;
      archiveFinishedMatch(nextState);
    } else if (lastDart.causedBust) {
      kind = 'bust';
      title = 'Te pasaste';
    } else if (perfect) {
      kind = 'perfect';
      title = '¡Pleno!';
      detail = '180 · Tres triples de 20';
    } else if (target === 25 && multiplier === 2) {
      kind = 'bull';
      title = 'Bullseye';
      detail = 'Centro doble · 50';
    } else if (target === 0) {
      kind = 'miss';
    } else if (multiplier > 1) {
      kind = multiplier === 3 ? 'triple' : 'double';
      title = multiplier === 3 ? '¡Triple!' : '¡Doble!';
      detail = target + ' × ' + multiplier;
    }
    playDartImpactSound(soundEnabled, kind === 'triple' && target === 20 ? 'bull' : kind);
    setMoment(title ? {id: lastDart.id, title, detail} : null);

    setGameState(nextState);
    setSelectedTarget(null);
  };

  const handleMiss = () => {
    handleThrowDart(0, 1);
  };

  const handleNextTurn = () => {
    if (!gameState || gameState.status === 'FINISHED') return;
    setSelectedTarget(null);
    setMenuOpen(false);
    setMoment(null);
    setGameState(advanceTurn(gameState));
  };

  const handleUndo = () => {
    if (!gameState || gameState.history.length === 0) return;
    setSelectedTarget(null);
    setMoment(null);
    const restored = undoLastAction(gameState);
    setGameState(restored);
    if (view === 'SUMMARY' && restored.status === 'PLAYING') {
      setView('PLAY');
    }
  };

  const handleClearArchive = () => {
    clearMatchArchive();
    setArchive([]);
  };

  const turnDarts = gameState?.currentTurn.darts ?? [];
  const turnEnded = gameState?.currentTurn.turnEnded ?? false;
  const isFinished = gameState?.status === 'FINISHED';
  const canThrowMore = Boolean(gameState) && !isFinished && !turnEnded;
  const winnerTeam =
    gameState?.winnerTeamId
      ? gameState.teams.find((t) => t.id === gameState.winnerTeamId) ?? null
      : null;

  return (
    <div className="min-h-[100dvh] bg-bottle-deep">
      <div className="w-full max-w-[520px] mx-auto min-h-[100dvh] club-paper-surface text-bottle flex flex-col safe-px">
        {/* SETUP & SUMMARY HEADER (Play mode uses unified electronic TurnHeader with zero top nav bar) */}
        {view !== 'PLAY' && (
          <header className="club-masthead club-electronic-panel text-led-cream safe-pt border-b border-brass/35 px-3.5 pb-2.5 pt-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="club-wordmark">
                La Doble
              </span>
              <OfflineStatusText />
            </div>

            {view !== 'HOME' && <nav aria-label="Navegación"><button onClick={()=>setView('HOME')}>Menú principal</button></nav>}
          </header>
        )}

        {view === 'HOME' && <main className="home-menu">
          <h1>Menú principal</h1>
          {gameState?.status === 'PLAYING' && <button className="club-link" onClick={()=>setView('PLAY')}>Reanudar partida <ArrowRight/></button>}
          <button className="club-link new-game" onClick={()=>setView('SETUP')}>Nueva partida <PlusCircle/></button>
          <button className="club-link" onClick={()=>setView('ARCHIVE')}>Estadísticas <BarChart3/></button>
          <PWAInstallButton variant="banner"/>
        </main>}
        {view === 'ARCHIVE' && <main className="home-menu"><h1>Estadísticas</h1>
          <PastMatches archive={archive.map(entry=>entry.playerStats || entry.id!==gameState?.id ? entry : {
            ...entry,playerStats:gameState.teams.flatMap(team=>team.members.map(m=>({id:m.id,name:m.name,stats:matchStats(gameState,m.id)})))
          })}/>
        </main>}
        {view === 'SETUP' && (
          <main className="flex-1 overflow-y-auto">
            <SetupScreen
              initialConfig={lastConfig}
              onConfigChange={setLastConfig}
              hasActiveMatch={Boolean(gameState && gameState.status === 'PLAYING')}
              onStartMatch={handleStartMatch}
              onResumeMatch={() => setView('PLAY')}
            />
          </main>
        )}

        {view === 'SUMMARY' && (
          <main className="flex-1 overflow-y-auto">
            <SummaryView
              state={gameState}
              archive={archive}
              onBackToMatch={() => setView('PLAY')}
              onUndoLast={handleUndo}
              onRematch={handleRematch}
              onNewSetup={() => setView('SETUP')}
              onClearArchive={handleClearArchive}
            />
          </main>
        )}

        {/* PLAY COCKPIT: Fits 100dvh dynamically on small & large phones */}
        {view === 'PLAY' && gameState && (
          <div className="h-[100dvh] flex flex-col overflow-hidden">
            {/* 1. Single Unified Electronic Club Turn Header */}
            <TurnHeader state={gameState} onOpenMenu={() => setMenuOpen(true)} />

            {/* 2. Protagonist Regulation Dartboard (scales dynamically to fill remaining viewport height) */}
            <main className="board-stage relative flex-1 min-h-0 flex items-center justify-center px-1.5 py-1">
              <DartboardSVG
                selectedTarget={selectedTarget}
                currentTurnDarts={turnDarts}
                disabled={!canThrowMore}
                onSelectNumber={handleSelectNumber}
                onSelectBull={handleSelectBull}
              />
              {moment && <div key={moment.id} role="status" className="impact-call">
                <strong>{moment.title}</strong><span>{moment.detail}</span>
              </div>}
            </main>

            {/* 3. Bottom Thumb Dock: 3 Impacts + Safe Controls */}
            <footer className="score-slip shrink-0 club-electronic-panel text-led-cream border-t border-brass/35 px-2.5 pt-2 pb-[calc(0.625rem+env(safe-area-inset-bottom,0px))] space-y-2">
              {isFinished && winnerTeam && (
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Trophy className="w-5 h-5 text-led-amber shrink-0" />
                    <span className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide truncate text-led-cream">
                      ¡Gana {winnerTeam.name}!
                    </span>
                  </div>
                  <span className="font-mono text-xs font-bold text-led-amber shrink-0 tabular-nums">
                    {gameState.roundNumber} rondas
                  </span>
                </div>
              )}

              {/* 3 Impact Slots */}
              <div className="grid grid-cols-3 gap-1.5">
                {[0, 1, 2].map((slotIdx) => {
                  const dart = turnDarts[slotIdx];
                  const isNextSlot = !dart && !turnEnded && !isFinished && slotIdx === turnDarts.length;

                  return (
                    <div
                      key={slotIdx}
                      className={`min-h-[48px] rounded-xl border px-2 py-1 flex items-center justify-between gap-1 ${
                        dart
                          ? dart.causedBust
                            ? 'bg-vermilion/25 border-vermilion text-led-cream'
                            : 'bg-bottle border-brass/40 text-led-cream'
                          : isNextSlot
                            ? 'bg-white/[0.08] border-led-amber/70 text-led-cream'
                            : 'bg-white/[0.03] border-white/10 text-led-cream/45'
                      }`}
                    >
                      <span className="font-mono text-[10px] font-bold uppercase opacity-75">
                        D{slotIdx + 1}
                      </span>
                      {dart ? (
                        <div className="flex items-baseline gap-1 min-w-0">
                          <span className="font-display-tabular text-2xl font-extrabold leading-none">
                            {dart.label}
                          </span>
                          <span className="font-mono text-[10px] font-semibold text-led-amber tabular-nums">
                            {gameState.config.mode === 'CRICKET'
                              ? dart.cricketPointsScored > 0
                                ? `+${dart.cricketPointsScored}`
                                : dart.cricketMarksAdded > 0
                                  ? `+${dart.cricketMarksAdded}m`
                                  : ''
                              : dart.points}
                          </span>
                        </div>
                      ) : (
                        <span className="font-mono text-sm leading-none">—</span>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Thumb Controls: Zero accidental "Pasar turno" during active throws */}
              {isFinished ? (
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    disabled={gameState.history.length === 0}
                    onClick={handleUndo}
                    className="min-h-[52px] px-2 rounded-xl border border-white/20 bg-white/10 text-led-cream font-display-tabular text-lg font-bold uppercase tracking-wide active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Deshacer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRematch}
                    className="min-h-[52px] px-2 rounded-xl bg-paper text-bottle font-display-tabular text-lg font-extrabold uppercase tracking-wide active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    Revancha
                  </button>
                  <button
                    type="button"
                    onClick={() => setView('SUMMARY')}
                    className="min-h-[52px] px-2 rounded-xl bg-vermilion text-paper font-display-tabular text-lg font-extrabold uppercase tracking-wide active:scale-[0.98] cursor-pointer whitespace-nowrap"
                  >
                    Resumen
                  </button>
                </div>
              ) : turnEnded ? (
                <div className="grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    disabled={gameState.history.length === 0}
                    onClick={handleUndo}
                    className="col-span-2 min-h-[54px] px-3 rounded-xl border border-white/20 bg-white/10 text-led-cream font-display-tabular text-xl font-bold uppercase tracking-wide disabled:opacity-35 active:scale-[0.98] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-5 h-5" />
                    <span>Deshacer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNextTurn}
                    className="col-span-3 min-h-[54px] px-3 rounded-xl bg-vermilion text-paper font-display-tabular text-2xl font-extrabold uppercase tracking-wide active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap shadow-sm"
                  >
                    <span>Siguiente turno</span>
                    <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={gameState.history.length === 0}
                    onClick={handleUndo}
                    className="min-h-[54px] px-3 rounded-xl border border-white/20 bg-white/10 text-led-cream font-display-tabular text-xl font-bold uppercase tracking-wide disabled:opacity-35 disabled:pointer-events-none active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-5 h-5" />
                    <span>Deshacer</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleMiss}
                    className="min-h-[54px] px-3 rounded-xl border border-brass/50 bg-paper text-bottle font-display-tabular text-2xl font-extrabold uppercase tracking-wide active:scale-[0.98] flex items-center justify-center cursor-pointer whitespace-nowrap"
                  >
                    Fallo (0)
                  </button>
                </div>
              )}
            </footer>

            {/* Bottom Sheet for Multiplier Selection with Resulting Score Preview */}
            <MultiplierBottomSheet
              gameState={gameState}
              selectedTarget={selectedTarget}
              onConfirm={handleThrowDart}
              onCancel={() => setSelectedTarget(null)}
            />

            {/* Compact Club Menu Bottom Sheet */}
            {menuOpen && (
              <div
                className="fixed inset-0 z-50 flex items-end justify-center bg-bottle-deep/65 backdrop-blur-[2px]"
                role="dialog"
                aria-modal="true"
                aria-label="Menú de partida"
                onClick={() => setMenuOpen(false)}
              >
                <div
                  className="w-full max-w-[520px] bg-paper-card text-bottle rounded-t-3xl border-t border-bottle/20 px-4 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] space-y-2.5 animate-sheet-up"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="w-11 h-1.5 rounded-full bg-bottle/20 mx-auto" />
                  <div className="flex items-center justify-between pb-1">
                    <h2 className="font-display-tabular text-2xl font-extrabold uppercase tracking-wide">
                      {menuOpen === 'confirm' ? '¿Terminar partida?' : 'La Doble · Menú'}
                    </h2>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-bottle-muted hover:bg-paper-deep cursor-pointer"
                      aria-label="Cerrar menú"
                    >
                      <X className="w-6 h-6" />
                    </button>
                  </div>

                  {menuOpen === 'confirm' ? (
                    <>
                      <p>Se guardarán las estadísticas de los dardos lanzados.</p>
                      <button type="button" className="club-link" onClick={()=>setMenuOpen(true)}>Seguir jugando</button>
                      <button type="button" className="finish-match" onClick={finishEarly}>Confirmar y terminar</button>
                    </>
                  ) : (
                    <>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setView('SUMMARY');
                    }}
                    className="w-full min-h-[52px] px-4 rounded-xl bg-paper border border-bottle/20 text-bottle font-bold text-base flex items-center gap-3 cursor-pointer"
                  >
                    <BarChart3 className="w-5 h-5 text-bottle" />
                    <span>Resumen y estadísticas</span>
                  </button>

                  {!isFinished && !turnEnded && (
                    <button
                      type="button"
                      onClick={handleNextTurn}
                      className="w-full min-h-[52px] px-4 rounded-xl bg-paper border border-bottle/20 text-bottle font-bold text-base flex items-center gap-3 cursor-pointer"
                    >
                      <SkipForward className="w-5 h-5 text-vermilion" />
                      <span>Saltar turno actual</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={toggleSound}
                    className="w-full min-h-[52px] px-4 rounded-xl bg-paper border border-bottle/20 text-bottle font-bold text-base flex items-center justify-between gap-3 cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      {soundEnabled ? (
                        <Volume2 className="w-5 h-5 text-bottle" />
                      ) : (
                        <VolumeX className="w-5 h-5 text-bottle-muted" />
                      )}
                      <span>Efectos de sonido</span>
                    </span>
                    <span className="font-display-tabular text-lg font-extrabold uppercase text-bottle-muted">
                      {soundEnabled ? 'Activado' : 'Silencio'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setView('HOME');
                    }}
                    className="w-full min-h-[52px] px-4 rounded-xl bg-paper border border-bottle/20 text-bottle font-bold text-base flex items-center gap-3 cursor-pointer"
                  >
                    <PlusCircle className="w-5 h-5 text-vermilion" />
                    <span>Menú principal</span>
                  </button>

                  <PWAInstallButton variant="menu" />
                  {!isFinished && <button type="button" className="finish-match" onClick={()=>setMenuOpen('confirm')}>Terminar partida</button>}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
