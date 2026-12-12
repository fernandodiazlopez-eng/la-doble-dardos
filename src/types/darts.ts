export type GameMode = '301' | '501' | 'CRICKET';

export type ParticipantMode = 'INDIVIDUAL' | 'TEAMS';

export type DartTarget =
  | 0
  | 1
  | 2
  | 3
  | 4
  | 5
  | 6
  | 7
  | 8
  | 9
  | 10
  | 11
  | 12
  | 13
  | 14
  | 15
  | 16
  | 17
  | 18
  | 19
  | 20
  | 25;

export type DartMultiplier = 1 | 2 | 3;

export type BoardRing =
  | 'MISS'
  | 'SINGLE_INNER'
  | 'SINGLE_OUTER'
  | 'DOUBLE'
  | 'TRIPLE'
  | 'OUTER_BULL'
  | 'INNER_BULL';

export const CRICKET_TARGETS = [20, 19, 18, 17, 16, 15, 25] as const;
export type CricketTarget = (typeof CRICKET_TARGETS)[number];

export type CricketMarksMap = Record<CricketTarget, number>;

export interface Member {
  id: string;
  name: string;
}

export interface Team {
  id: string;
  name: string;
  members: Member[];
  nextMemberIndex: number;
  score: number;
  cricketMarks: CricketMarksMap;
}

export interface DartThrowInput {
  target: DartTarget;
  multiplier: DartMultiplier;
  preferredSingleRing?: 'SINGLE_INNER' | 'SINGLE_OUTER';
}

export interface DartThrow {
  poseVersion?: 2;
  id: string;
  target: DartTarget;
  multiplier: DartMultiplier;
  points: number;
  cricketMarksAdded: number;
  cricketPointsScored: number;
  ring: BoardRing;
  label: string;
  isDouble: boolean;
  causedBust: boolean;
  causedWin: boolean;
}

export interface TurnState {
  id: string;
  roundNumber: number;
  teamId: string;
  memberId: string;
  memberName: string;
  turnStartScore: number;
  darts: DartThrow[];
  busted: boolean;
  turnEnded: boolean;
}

export interface GameConfig {
  mode: GameMode;
  doubleOut: boolean;
  participantMode: ParticipantMode;
  teams: Array<{
    id: string;
    name: string;
    members: Array<{
      id: string;
      name: string;
    }>;
  }>;
}

export interface GameSnapshot {
  teams: Team[];
  activeTeamIndex: number;
  roundNumber: number;
  currentTurn: TurnState;
  completedTurns: TurnState[];
  status: 'PLAYING' | 'FINISHED';
  winnerTeamId: string | null;
  finishedAt: number | null;
}

export interface GameState extends GameSnapshot {
  id: string;
  createdAt: number;
  config: {
    mode: GameMode;
    doubleOut: boolean;
    participantMode: ParticipantMode;
  };
  history: GameSnapshot[];
}

export interface MemberStats {
  memberId: string;
  memberName: string;
  teamId: string;
  teamName: string;
  dartsThrown: number;
  turnsPlayed: number;
  totalPoints: number;
  threeDartAvg: number;
  bestTurn: number;
  doublesHit: number;
  triplesHit: number;
  misses: number;
  cricketMarksTotal: number;
  mpr: number;
}

export interface TeamStats {
  teamId: string;
  teamName: string;
  currentScore: number;
  dartsThrown: number;
  turnsPlayed: number;
  totalPoints: number;
  threeDartAvg: number;
  bestTurn: number;
  doublesHit: number;
  triplesHit: number;
  busts: number;
  cricketMarksTotal: number;
  mpr: number;
  closedTargetsCount: number;
  members: MemberStats[];
}

export interface SavedMatchSummary {
  playerStats?: Array<{ id: string; name: string; stats: import('../engine/profiles').HitStats }>;
  id: string;
  createdAt: number;
  finishedAt: number;
  mode: GameMode;
  doubleOut: boolean;
  participantMode: ParticipantMode;
  winnerTeamName: string;
  roundsPlayed: number;
  teamResults: Array<{
    teamName: string;
    score: number;
    threeDartAvg: number;
    mpr: number;
    isWinner: boolean;
  }>;
}
