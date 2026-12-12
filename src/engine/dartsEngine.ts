import {
  BoardRing,
  CRICKET_TARGETS,
  CricketMarksMap,
  CricketTarget,
  DartMultiplier,
  DartTarget,
  DartThrow,
  DartThrowInput,
  GameConfig,
  GameMode,
  GameSnapshot,
  GameState,
  MemberStats,
  Team,
  TeamStats,
  TurnState,
} from '../types/darts';

/** Official clockwise dartboard sequence starting at 12 o'clock (top) */
export const OFFICIAL_BOARD_ORDER: readonly number[] = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
] as const;

const MAX_UNDO_HISTORY = 400;

let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${idCounter.toString(36)}`;
}

export function createEmptyCricketMarks(): CricketMarksMap {
  return {
    20: 0,
    19: 0,
    18: 0,
    17: 0,
    16: 0,
    15: 0,
    25: 0,
  };
}

export function getInitialScoreForMode(mode: GameMode): number {
  if (mode === '301') return 301;
  if (mode === '501') return 501;
  return 0;
}

export function isCricketTarget(target: DartTarget): target is CricketTarget {
  return (
    target === 20 ||
    target === 19 ||
    target === 18 ||
    target === 17 ||
    target === 16 ||
    target === 15 ||
    target === 25
  );
}

export function formatDartLabel(target: DartTarget, multiplier: DartMultiplier): string {
  if (target === 0) return 'Fallo';
  if (target === 25) return multiplier === 2 ? '50' : '25';
  if (multiplier === 3) return `T${target}`;
  if (multiplier === 2) return `D${target}`;
  return `${target}`;
}

export function resolveBoardRing(
  target: DartTarget,
  multiplier: DartMultiplier,
  preferredSingleRing?: 'SINGLE_INNER' | 'SINGLE_OUTER'
): BoardRing {
  if (target === 0) return 'MISS';
  if (target === 25) return multiplier === 2 ? 'INNER_BULL' : 'OUTER_BULL';
  if (multiplier === 3) return 'TRIPLE';
  if (multiplier === 2) return 'DOUBLE';
  return preferredSingleRing ?? 'SINGLE_OUTER';
}

function cloneSnapshot(snapshot: GameSnapshot): GameSnapshot {
  return {
    teams: snapshot.teams.map((team) => ({
      ...team,
      members: team.members.map((m) => ({ ...m })),
      cricketMarks: { ...team.cricketMarks },
    })),
    activeTeamIndex: snapshot.activeTeamIndex,
    roundNumber: snapshot.roundNumber,
    currentTurn: {
      ...snapshot.currentTurn,
      darts: snapshot.currentTurn.darts.map((d) => ({ ...d })),
    },
    completedTurns: snapshot.completedTurns.map((t) => ({
      ...t,
      darts: t.darts.map((d) => ({ ...d })),
    })),
    status: snapshot.status,
    winnerTeamId: snapshot.winnerTeamId,
    finishedAt: snapshot.finishedAt,
  };
}

function createTurnForTeam(team: Team, roundNumber: number): TurnState {
  const safeMembers = team.members.length > 0 ? team.members : [{ id: `${team.id}_m1`, name: team.name }];
  const memberIndex = team.nextMemberIndex % safeMembers.length;
  const activeMember = safeMembers[memberIndex];

  return {
    id: makeId('turn'),
    roundNumber,
    teamId: team.id,
    memberId: activeMember.id,
    memberName: activeMember.name,
    turnStartScore: team.score,
    darts: [],
    busted: false,
    turnEnded: false,
  };
}

export function createInitialGameState(config: GameConfig): GameState {
  const startScore = getInitialScoreForMode(config.mode);

  const sanitizedTeams: Team[] = config.teams.map((teamInput, idx) => {
    const cleanTeamName = teamInput.name.trim() || (config.participantMode === 'TEAMS' ? `Equipo ${idx + 1}` : `Jugador ${idx + 1}`);
    const members =
      teamInput.members.length > 0
        ? teamInput.members.map((m, mIdx) => ({
            id: m.id || makeId('mem'),
            name: m.name.trim() || `Jugador ${mIdx + 1}`,
          }))
        : [{ id: makeId('mem'), name: cleanTeamName }];

    return {
      id: teamInput.id || makeId('team'),
      name: cleanTeamName,
      members,
      nextMemberIndex: 0,
      score: startScore,
      cricketMarks: createEmptyCricketMarks(),
    };
  });

  if (sanitizedTeams.length === 0) {
    sanitizedTeams.push({
      id: makeId('team'),
      name: 'Jugador 1',
      members: [{ id: makeId('mem'), name: 'Jugador 1' }],
      nextMemberIndex: 0,
      score: startScore,
      cricketMarks: createEmptyCricketMarks(),
    });
  }

  const firstTurn = createTurnForTeam(sanitizedTeams[0], 1);

  return {
    id: makeId('match'),
    createdAt: Date.now(),
    config: {
      mode: config.mode,
      doubleOut: config.mode === 'CRICKET' ? false : config.doubleOut,
      participantMode: config.participantMode,
    },
    teams: sanitizedTeams,
    activeTeamIndex: 0,
    roundNumber: 1,
    currentTurn: firstTurn,
    completedTurns: [],
    status: 'PLAYING',
    winnerTeamId: null,
    finishedAt: null,
    history: [],
  };
}

function normalizeInput(input: DartThrowInput): {
  target: DartTarget;
  multiplier: DartMultiplier;
  points: number;
  isDouble: boolean;
  ring: BoardRing;
  label: string;
} {
  const target = input.target;
  let multiplier: DartMultiplier = input.multiplier;

  if (target === 0) {
    multiplier = 1;
  } else if (target === 25 && multiplier === 3) {
    multiplier = 2;
  }

  const points = target === 0 ? 0 : target * multiplier;
  const isDouble = target !== 0 && multiplier === 2;
  const ring = resolveBoardRing(target, multiplier, input.preferredSingleRing);
  const label = formatDartLabel(target, multiplier);

  return { target, multiplier, points, isDouble, ring, label };
}

function hasWonCricket(team: Team, allTeams: Team[]): boolean {
  const allClosed = CRICKET_TARGETS.every((t) => team.cricketMarks[t] >= 3);
  if (!allClosed) return false;

  const otherScores = allTeams.filter((t) => t.id !== team.id).map((t) => t.score);
  if (otherScores.length === 0) return true;
  const highestOtherScore = Math.max(...otherScores);
  return team.score >= highestOtherScore;
}

export function applyDartThrow(state: GameState, input: DartThrowInput): GameState {
  if (state.status === 'FINISHED' || state.currentTurn.turnEnded) {
    return state;
  }

  const snapshotBefore = cloneSnapshot(state);
  const nextState = cloneSnapshot(state);
  const activeTeam = nextState.teams[nextState.activeTeamIndex];
  const { target, multiplier, points, isDouble, ring, label } = normalizeInput(input);

  let causedBust = false;
  let causedWin = false;
  let cricketMarksAdded = 0;
  let cricketPointsScored = 0;

  if (state.config.mode === '301' || state.config.mode === '501') {
    const candidateScore = activeTeam.score - points;
    const doubleOut = state.config.doubleOut;

    if (doubleOut) {
      if (candidateScore < 0 || candidateScore === 1 || (candidateScore === 0 && !isDouble)) {
        causedBust = true;
        activeTeam.score = nextState.currentTurn.turnStartScore;
        nextState.currentTurn.busted = true;
        nextState.currentTurn.turnEnded = true;
      } else if (candidateScore === 0 && isDouble) {
        activeTeam.score = 0;
        causedWin = true;
        nextState.status = 'FINISHED';
        nextState.winnerTeamId = activeTeam.id;
        nextState.finishedAt = Date.now();
        nextState.currentTurn.turnEnded = true;
      } else {
        activeTeam.score = candidateScore;
      }
    } else {
      if (candidateScore < 0) {
        causedBust = true;
        activeTeam.score = nextState.currentTurn.turnStartScore;
        nextState.currentTurn.busted = true;
        nextState.currentTurn.turnEnded = true;
      } else if (candidateScore === 0) {
        activeTeam.score = 0;
        causedWin = true;
        nextState.status = 'FINISHED';
        nextState.winnerTeamId = activeTeam.id;
        nextState.finishedAt = Date.now();
        nextState.currentTurn.turnEnded = true;
      } else {
        activeTeam.score = candidateScore;
      }
    }
  } else {
    // CRICKET
    if (isCricketTarget(target)) {
      const prevMarks = activeTeam.cricketMarks[target];
      const added = multiplier;
      const newMarks = Math.min(3, prevMarks + added);
      const overflow = Math.max(0, prevMarks + added - 3);

      cricketMarksAdded = newMarks - prevMarks;
      activeTeam.cricketMarks[target] = newMarks;

      const rivalHasOpen = nextState.teams.some(
        (other) => other.id !== activeTeam.id && other.cricketMarks[target] < 3
      );

      if (overflow > 0 && rivalHasOpen) {
        cricketPointsScored = overflow * target;
        activeTeam.score += cricketPointsScored;
      }
    }

    if (hasWonCricket(activeTeam, nextState.teams)) {
      causedWin = true;
      nextState.status = 'FINISHED';
      nextState.winnerTeamId = activeTeam.id;
      nextState.finishedAt = Date.now();
      nextState.currentTurn.turnEnded = true;
    }
  }

  const dartThrow: DartThrow = {
    poseVersion: 2,
    id: makeId('dart'),
    target,
    multiplier,
    points,
    cricketMarksAdded,
    cricketPointsScored,
    ring,
    label,
    isDouble,
    causedBust,
    causedWin,
  };

  nextState.currentTurn.darts.push(dartThrow);

  if (nextState.currentTurn.darts.length >= 3) {
    nextState.currentTurn.turnEnded = true;
  }

  const nextHistory = [...state.history, snapshotBefore];
  if (nextHistory.length > MAX_UNDO_HISTORY) {
    nextHistory.shift();
  }

  return {
    ...nextState,
    id: state.id,
    createdAt: state.createdAt,
    config: state.config,
    history: nextHistory,
  };
}

export function advanceTurn(state: GameState): GameState {
  if (state.status === 'FINISHED') {
    return state;
  }

  const snapshotBefore = cloneSnapshot(state);
  const nextState = cloneSnapshot(state);

  const completedTurn: TurnState = {
    ...nextState.currentTurn,
    turnEnded: true,
  };
  nextState.completedTurns.push(completedTurn);

  const finishingTeam = nextState.teams[nextState.activeTeamIndex];
  finishingTeam.nextMemberIndex =
    (finishingTeam.nextMemberIndex + 1) % Math.max(1, finishingTeam.members.length);

  const nextTeamIndex = (nextState.activeTeamIndex + 1) % nextState.teams.length;
  const wrappedRound = nextTeamIndex === 0 ? nextState.roundNumber + 1 : nextState.roundNumber;

  nextState.activeTeamIndex = nextTeamIndex;
  nextState.roundNumber = wrappedRound;
  nextState.currentTurn = createTurnForTeam(nextState.teams[nextTeamIndex], wrappedRound);

  const nextHistory = [...state.history, snapshotBefore];
  if (nextHistory.length > MAX_UNDO_HISTORY) {
    nextHistory.shift();
  }

  return {
    ...nextState,
    id: state.id,
    createdAt: state.createdAt,
    config: state.config,
    history: nextHistory,
  };
}

export function undoLastAction(state: GameState): GameState {
  if (state.history.length === 0) {
    return state;
  }

  const previous = state.history[state.history.length - 1];
  const remainingHistory = state.history.slice(0, -1);

  return {
    ...cloneSnapshot(previous),
    id: state.id,
    createdAt: state.createdAt,
    config: state.config,
    history: remainingHistory,
  };
}

export function isTargetDeadInCricket(teams: Team[], target: CricketTarget): boolean {
  if (teams.length === 0) return false;
  return teams.every((t) => t.cricketMarks[target] >= 3);
}

interface CandidateDart {
  label: string;
  points: number;
  isDouble: boolean;
  priority: number;
}

const CHECKOUT_DARTS: CandidateDart[] = (() => {
  const list: CandidateDart[] = [];

  // Preferred doubles first for clean finishes
  const preferredDoubles = [20, 16, 18, 12, 10, 8, 14, 6, 4, 2];
  for (let n = 20; n >= 1; n--) {
    const prefIdx = preferredDoubles.indexOf(n);
    list.push({
      label: `D${n}`,
      points: n * 2,
      isDouble: true,
      priority: prefIdx >= 0 ? 100 - prefIdx : 50 + n,
    });
  }
  list.push({ label: '50', points: 50, isDouble: true, priority: 88 });

  // Triples
  for (let n = 20; n >= 1; n--) {
    list.push({
      label: `T${n}`,
      points: n * 3,
      isDouble: false,
      priority: 40 + n,
    });
  }

  // Singles
  list.push({ label: '25', points: 25, isDouble: false, priority: 30 });
  for (let n = 20; n >= 1; n--) {
    list.push({
      label: `${n}`,
      points: n,
      isDouble: false,
      priority: n,
    });
  }

  return list;
})();

const DOUBLE_CHECKOUT_DARTS = CHECKOUT_DARTS.filter((d) => d.isDouble).sort(
  (a, b) => b.priority - a.priority
);

const SETUP_DARTS = CHECKOUT_DARTS.slice().sort((a, b) => {
  if (b.points !== a.points) return b.points - a.points;
  return b.priority - a.priority;
});

/**
 * Returns a realistic 1–3 dart checkout suggestion in X01, or null if impossible.
 */
export function getCheckoutSuggestion(
  score: number,
  dartsLeft: number,
  doubleOut: boolean
): string[] | null {
  if (score <= 0 || dartsLeft <= 0) return null;
  if (doubleOut && (score > 170 || score === 1)) return null;
  if (!doubleOut && score > 180) return null;

  const finishers = doubleOut ? DOUBLE_CHECKOUT_DARTS : SETUP_DARTS;

  // 1-dart finish
  const oneDart = finishers.find((d) => d.points === score);
  if (oneDart) return [oneDart.label];
  if (dartsLeft === 1) return null;

  // 2-dart finish
  for (const first of SETUP_DARTS) {
    if (first.points >= score) continue;
    const rem = score - first.points;
    const second = finishers.find((d) => d.points === rem);
    if (second) return [first.label, second.label];
  }
  if (dartsLeft === 2) return null;

  // 3-dart finish (prefer T20/T19/T18 openers)
  for (const first of SETUP_DARTS) {
    if (first.points >= score) continue;
    const remAfterFirst = score - first.points;
    for (const second of SETUP_DARTS) {
      if (second.points >= remAfterFirst) continue;
      const remAfterSecond = remAfterFirst - second.points;
      const third = finishers.find((d) => d.points === remAfterSecond);
      if (third) return [first.label, second.label, third.label];
    }
  }

  return null;
}

export function getAllTurnsIncludingCurrent(state: GameState): TurnState[] {
  if (state.currentTurn.darts.length > 0 || state.currentTurn.busted) {
    return [...state.completedTurns, state.currentTurn];
  }
  return state.completedTurns;
}

export function computeMatchStats(state: GameState): TeamStats[] {
  const allTurns = getAllTurnsIncludingCurrent(state);
  const isCricket = state.config.mode === 'CRICKET';

  return state.teams.map((team) => {
    const teamTurns = allTurns.filter((t) => t.teamId === team.id);
    let dartsThrown = 0;
    let totalPoints = 0;
    let bestTurn = 0;
    let doublesHit = 0;
    let triplesHit = 0;
    let busts = 0;
    let cricketMarksTotal = 0;

    const memberBuckets = new Map<
      string,
      {
        memberName: string;
        dartsThrown: number;
        turnsPlayed: number;
        totalPoints: number;
        bestTurn: number;
        doublesHit: number;
        triplesHit: number;
        misses: number;
        cricketMarksTotal: number;
      }
    >();

    for (const m of team.members) {
      memberBuckets.set(m.id, {
        memberName: m.name,
        dartsThrown: 0,
        turnsPlayed: 0,
        totalPoints: 0,
        bestTurn: 0,
        doublesHit: 0,
        triplesHit: 0,
        misses: 0,
        cricketMarksTotal: 0,
      });
    }

    for (const turn of teamTurns) {
      if (turn.darts.length === 0 && !turn.busted) continue;

      const bucket = memberBuckets.get(turn.memberId) ?? {
        memberName: turn.memberName,
        dartsThrown: 0,
        turnsPlayed: 0,
        totalPoints: 0,
        bestTurn: 0,
        doublesHit: 0,
        triplesHit: 0,
        misses: 0,
        cricketMarksTotal: 0,
      };
      memberBuckets.set(turn.memberId, bucket);

      bucket.turnsPlayed += 1;
      if (turn.busted) busts += 1;

      const turnEffectivePoints = turn.busted
        ? 0
        : isCricket
          ? turn.darts.reduce((sum, d) => sum + d.cricketPointsScored, 0)
          : turn.darts.reduce((sum, d) => sum + d.points, 0);

      totalPoints += turnEffectivePoints;
      bucket.totalPoints += turnEffectivePoints;
      if (turnEffectivePoints > bestTurn) bestTurn = turnEffectivePoints;
      if (turnEffectivePoints > bucket.bestTurn) bucket.bestTurn = turnEffectivePoints;

      for (const dart of turn.darts) {
        dartsThrown += 1;
        bucket.dartsThrown += 1;
        if (dart.isDouble) {
          doublesHit += 1;
          bucket.doublesHit += 1;
        }
        if (dart.multiplier === 3) {
          triplesHit += 1;
          bucket.triplesHit += 1;
        }
        if (dart.target === 0) {
          bucket.misses += 1;
        }
        // For MPR: count marks scored on cricket targets (including overflow marks that scored or hit)
        const marksForMpr =
          isCricket && isCricketTarget(dart.target) ? dart.multiplier : 0;
        cricketMarksTotal += marksForMpr;
        bucket.cricketMarksTotal += marksForMpr;
      }
    }

    const turnsCount = teamTurns.filter((t) => t.darts.length > 0 || t.busted).length;
    const threeDartAvg = dartsThrown > 0 ? (totalPoints / dartsThrown) * 3 : 0;
    const mpr = dartsThrown > 0 ? (cricketMarksTotal / dartsThrown) * 3 : 0;

    const closedTargetsCount = CRICKET_TARGETS.filter(
      (target) => team.cricketMarks[target] >= 3
    ).length;

    const members: MemberStats[] = Array.from(memberBuckets.entries()).map(([memberId, b]) => ({
      memberId,
      memberName: b.memberName,
      teamId: team.id,
      teamName: team.name,
      dartsThrown: b.dartsThrown,
      turnsPlayed: b.turnsPlayed,
      totalPoints: b.totalPoints,
      threeDartAvg: b.dartsThrown > 0 ? (b.totalPoints / b.dartsThrown) * 3 : 0,
      bestTurn: b.bestTurn,
      doublesHit: b.doublesHit,
      triplesHit: b.triplesHit,
      misses: b.misses,
      cricketMarksTotal: b.cricketMarksTotal,
      mpr: b.dartsThrown > 0 ? (b.cricketMarksTotal / b.dartsThrown) * 3 : 0,
    }));

    return {
      teamId: team.id,
      teamName: team.name,
      currentScore: team.score,
      dartsThrown,
      turnsPlayed: turnsCount,
      totalPoints,
      threeDartAvg,
      bestTurn,
      doublesHit,
      triplesHit,
      busts,
      cricketMarksTotal,
      mpr,
      closedTargetsCount,
      members,
    };
  });
}
