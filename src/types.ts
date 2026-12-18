export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';
export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export type GameMode = '4p' | '3p' | '2p';
export type Difficulty = 'normal' | 'pro';
export type BotSpeed = 'normal' | 'fast';
export type TargetScore = 1 | 7 | 13;

export type TableTheme = 'emerald' | 'navy' | 'crimson' | 'mahogany';
export type CardBackTheme = 'classic' | 'gold' | 'crimson' | 'obsidian';

export type GamePhase =
  | 'DETERMINE_HAKEM'
  | 'DEAL_5'
  | 'SELECT_HAKEM'
  | 'DEAL_4_1'
  | 'DEAL_4_2'
  | 'PLAYING'
  | 'TRICK_END'
  | 'ROUND_OVER'
  | 'MATCH_OVER';

export interface Player {
  id: number;
  name: string;
  isBot: boolean;
  hand: Card[];
  tricksWon: number;
  team: number; // 4p: 0 or 1 | 2p: 0 or 1 | 3p: 0, 1, or 2
}

export interface PlayedCard {
  playerId: number;
  card: Card;
}

export interface LastTrickInfo {
  cards: PlayedCard[];
  winnerId: number;
  winnerName: string;
  trumpSuit: Suit | null;
}

export interface RoundResult {
  winningTeam: number; // -1 if 3p tie
  winningLabel: string;
  teamTricks: number[];
  pointsAwarded: number;
  isKot: boolean;
  isHakemKot: boolean;
  isTie?: boolean;
}

export interface GameStats {
  gamesPlayed: number;
  wins: number;
  losses: number;
  roundsWon: number;
  kotsDealt: number;
  hakemKotsDealt: number;
  tricksWon: number;
}

export interface RoomPlayerInfo {
  id: number;
  name: string;
  isBot: boolean;
  connected: boolean;
  tricksWon: number;
  handCount: number;
  team: number;
}

export interface OnlineRoomState {
  roomCode: string;
  hostId: number;
  myPlayerId: number;
  mode: GameMode;
  targetScore: TargetScore;
  difficulty: Difficulty;
  status: 'LOBBY' | GamePhase;
  players: RoomPlayerInfo[];
  myHand: Card[];
  hakemId: number;
  trumpSuit: Suit | null;
  playedCards: PlayedCard[];
  currentTurn: number;
  trickWinnerId: number | null;
  teamScores: number[];
  statusMessage: string;
  lastTrick: LastTrickInfo | null;
  aceDrawCard: { playerId: number; card: Card } | null;
  roundResult: RoundResult | null;
  matchWinner: number | null;
}
