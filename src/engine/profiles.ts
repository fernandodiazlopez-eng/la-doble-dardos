import { dartPose } from './dartPose';
import type { GameState, Member } from '../types/darts';

export interface HitStats {
  points: number;
  throws: number;
  hits: Record<number, number[]>;
  heat: Record<string, number>;
}
export function emptyStats(): HitStats {
  return {points:0, throws:0, hits:{}, heat:{}};
}
export function matchStats(state: GameState | null, memberId: string): HitStats {
  const stats = emptyStats();
  if (!state) return stats;
  for (const turn of [...state.completedTurns, state.currentTurn]) {
    if (turn.memberId !== memberId) continue;
    for (const dart of turn.darts) {
      stats.throws++;
      if (!turn.busted) stats.points += state.config.mode === 'CRICKET' ? dart.cricketPointsScored : dart.points;
      const bins = stats.hits[dart.target] ??= [0,0,0];
      bins[dart.multiplier-1]++;
      const {x,y} = dartPose(dart);
      const cell = [Math.round(x/8)*8, Math.round(y/8)*8].join(',');
      stats.heat[cell] = (stats.heat[cell] ?? 0)+1;
    }
  }
  return stats;
}
export function combine(a: HitStats, b: HitStats): HitStats {
  const result = structuredClone(a);
  result.points += b.points;
  result.throws += b.throws;
  for (const [k,v] of Object.entries(b.heat)) result.heat[k]=(result.heat[k]??0)+v;
  for (const [k,v] of Object.entries(b.hits)) {
    const bins = result.hits[Number(k)] ??= [0,0,0];
    v.forEach((count,i)=>bins[i]+=count);
  }
  return result;
}
export interface Profile extends Member { totals: HitStats }
export interface Club { profiles: Profile[]; lastArchived?: string }
const key = 'ladoble_club_v1';
export function readClub(): Club {
  const raw = localStorage.getItem(key);
  return raw ? JSON.parse(raw) : {profiles:[]};
}
export function saveClub(club: Club) {
  localStorage.setItem(key, JSON.stringify(club));
}
export function archiveProfileStats(state: GameState) {
  const club = readClub();
  if (club.lastArchived === state.id) return;
  for (const p of club.profiles) p.totals=combine(p.totals,matchStats(state,p.id));
  club.lastArchived=state.id;
  saveClub(club);
}
