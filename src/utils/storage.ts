import { GameConfig, GameState, SavedMatchSummary } from '../types/darts';

const ACTIVE_MATCH_KEY = 'ladoble_active_match_v1';
const LAST_CONFIG_KEY = 'ladoble_last_config_v1';
const MATCH_ARCHIVE_KEY = 'ladoble_match_archive_v1';
const SOUND_ENABLED_KEY = 'ladoble_sound_enabled_v1';

export function saveActiveMatch(state: GameState | null): void {
  try {
    if (!state) {
      localStorage.removeItem(ACTIVE_MATCH_KEY);
      return;
    }
    localStorage.setItem(ACTIVE_MATCH_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function loadActiveMatch(): GameState | null {
  try {
    const raw = localStorage.getItem(ACTIVE_MATCH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameState;
    if (!parsed || !Array.isArray(parsed.teams) || !parsed.currentTurn) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveLastConfig(config: GameConfig): void {
  try {
    localStorage.setItem(LAST_CONFIG_KEY, JSON.stringify(config));
  } catch {
    // Ignore
  }
}

export function loadLastConfig(): GameConfig | null {
  try {
    const raw = localStorage.getItem(LAST_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GameConfig;
    if (!parsed || !Array.isArray(parsed.teams) || parsed.teams.length === 0) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function loadMatchArchive(): SavedMatchSummary[] {
  try {
    const raw = localStorage.getItem(MATCH_ARCHIVE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as SavedMatchSummary[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function appendMatchToArchive(summary: SavedMatchSummary): SavedMatchSummary[] {
  const existing = loadMatchArchive().filter((m) => m.id !== summary.id);
  const updated = [summary, ...existing].slice(0, 20);
  try {
    localStorage.setItem(MATCH_ARCHIVE_KEY, JSON.stringify(updated));
  } catch {
    // Ignore
  }
  return updated;
}

export function clearMatchArchive(): void {
  try {
    localStorage.removeItem(MATCH_ARCHIVE_KEY);
  } catch {
    // Ignore
  }
}

export function loadSoundEnabled(): boolean {
  try {
    const raw = localStorage.getItem(SOUND_ENABLED_KEY);
    return raw === null ? true : raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_ENABLED_KEY, enabled ? 'true' : 'false');
  } catch {
    // Ignore
  }
}
