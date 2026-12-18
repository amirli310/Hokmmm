import {
  BotSpeed,
  CardBackTheme,
  Difficulty,
  GameMode,
  GameStats,
  TableTheme,
  TargetScore,
} from '../types';

const STATS_KEY = 'hokm_stats_v1';
const PREFS_KEY = 'hokm_prefs_v1';
const CLIENT_ID_KEY = 'hokm_client_id_v1';

export interface UserPreferences {
  mode: GameMode;
  targetScore: TargetScore;
  difficulty: Difficulty;
  botSpeed: BotSpeed;
  tableTheme: TableTheme;
  cardBackTheme: CardBackTheme;
  soundEnabled: boolean;
  playerName: string;
}

export const DEFAULT_PREFS: UserPreferences = {
  mode: '4p',
  targetScore: 7,
  difficulty: 'pro',
  botSpeed: 'normal',
  tableTheme: 'emerald',
  cardBackTheme: 'classic',
  soundEnabled: true,
  playerName: 'بازیکن',
};

export const DEFAULT_STATS: GameStats = {
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  roundsWon: 0,
  kotsDealt: 0,
  hakemKotsDealt: 0,
  tricksWon: 0,
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function loadStats(): GameStats {
  try {
    const raw = localStorage.getItem(STATS_KEY);
    if (!raw) return DEFAULT_STATS;
    return { ...DEFAULT_STATS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_STATS;
  }
}

export function saveStats(stats: GameStats): void {
  try {
    localStorage.setItem(STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function getOrCreateClientId(): string {
  try {
    let id = sessionStorage.getItem(CLIENT_ID_KEY);
    if (!id) {
      id = `cli_${Math.random().toString(36).slice(2)}_${Date.now().toString(36)}`;
      sessionStorage.setItem(CLIENT_ID_KEY, id);
    }
    return id;
  } catch {
    return `cli_${Math.random().toString(36).slice(2)}`;
  }
}
