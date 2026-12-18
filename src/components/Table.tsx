import React from 'react';
import {
  Card,
  CardBackTheme,
  GameMode,
  GamePhase,
  LastTrickInfo,
  PlayedCard,
  Suit,
  TableTheme,
} from '../types';
import { CardView } from './CardView';
import { SUITS } from '../utils/gameLogic';
import { Crown, History, User } from 'lucide-react';

export interface TableSeatDisplay {
  id: number;
  name: string;
  isBot: boolean;
  handCount: number;
  team: number;
  connected?: boolean;
}

interface TableProps {
  mode: GameMode;
  players: TableSeatDisplay[];
  myPlayerId: number;
  playedCards: PlayedCard[];
  currentTurn: number;
  hakemId: number | null;
  trumpSuit: Suit | null;
  phase: GamePhase | 'LOBBY';
  statusMessage: string;
  trickWinnerId: number | null;
  aceDrawCard: { playerId: number; card: Card } | null;
  tableTheme: TableTheme;
  cardBackTheme: CardBackTheme;
  lastTrick: LastTrickInfo | null;
  onOpenLastTrick: () => void;
}

const TABLE_THEME_STYLES: Record<TableTheme, { outer: string; inner: string }> = {
  emerald: {
    outer: 'from-emerald-800 to-emerald-950 border-emerald-900/90',
    inner: 'border-emerald-500/20 bg-emerald-900/35',
  },
  navy: {
    outer: 'from-blue-900 to-slate-950 border-blue-950/90',
    inner: 'border-blue-400/20 bg-blue-950/40',
  },
  crimson: {
    outer: 'from-rose-900 to-red-950 border-rose-950/90',
    inner: 'border-rose-400/20 bg-rose-950/35',
  },
  mahogany: {
    outer: 'from-amber-900 to-stone-950 border-amber-950/90',
    inner: 'border-amber-500/20 bg-amber-950/35',
  },
};

export const Table: React.FC<TableProps> = ({
  mode,
  players,
  myPlayerId,
  playedCards,
  currentTurn,
  hakemId,
  trumpSuit,
  phase,
  statusMessage,
  trickWinnerId,
  aceDrawCard,
  tableTheme,
  cardBackTheme,
  lastTrick,
  onOpenLastTrick,
}) => {
  const total = players.length || 4;
  const themeStyle = TABLE_THEME_STYLES[tableTheme];
  const trumpObj = trumpSuit ? SUITS.find(s => s.id === trumpSuit) : null;

  const getRelativeIndex = (playerId: number) => (playerId - myPlayerId + total) % total;

  const getSeatPositionClass = (relIdx: number) => {
    if (mode === '2p') {
      return relIdx === 0
        ? 'bottom-3 left-1/2 -translate-x-1/2'
        : 'top-3 left-1/2 -translate-x-1/2';
    }
    if (mode === '3p') {
      if (relIdx === 0) return 'bottom-3 left-1/2 -translate-x-1/2';
      if (relIdx === 1) return 'top-4 right-4 sm:right-10';
      return 'top-4 left-4 sm:left-10';
    }
    switch (relIdx) {
      case 0:
        return 'bottom-3 left-1/2 -translate-x-1/2';
      case 1:
        return 'right-3 top-1/2 -translate-y-1/2';
      case 2:
        return 'top-3 left-1/2 -translate-x-1/2';
      default:
        return 'left-3 top-1/2 -translate-y-1/2';
    }
  };

  const getPlayedCardPositionClass = (relIdx: number) => {
    if (mode === '2p') {
      return relIdx === 0
        ? 'bottom-2 left-1/2 -translate-x-1/2'
        : 'top-2 left-1/2 -translate-x-1/2';
    }
    if (mode === '3p') {
      if (relIdx === 0) return 'bottom-2 left-1/2 -translate-x-1/2';
      if (relIdx === 1) return 'top-3 right-3';
      return 'top-3 left-3';
    }
    switch (relIdx) {
      case 0:
        return 'bottom-2 left-1/2 -translate-x-1/2';
      case 1:
        return 'right-2 top-1/2 -translate-y-1/2';
      case 2:
        return 'top-2 left-1/2 -translate-x-1/2';
      default:
        return 'left-2 top-1/2 -translate-y-1/2';
    }
  };

  const myTeam = players.find(p => p.id === myPlayerId)?.team ?? 0;

  return (
    <div
      className={`relative w-full max-w-4xl h-[430px] sm:h-[490px] bg-gradient-to-b ${themeStyle.outer} rounded-3xl shadow-2xl border-8 flex items-center justify-center overflow-hidden transition-colors duration-300`}
    >
      {/* Felt inner pattern */}
      <div
        className={`absolute inset-3 rounded-2xl border-2 ${themeStyle.inner} pointer-events-none flex items-center justify-center`}
      >
        <div className="w-56 h-56 sm:w-72 sm:h-72 rounded-full border border-white/10 flex items-center justify-center">
          {trumpObj && (
            <div className={`text-6xl opacity-10 select-none ${trumpObj.badgeColor}`}>
              {trumpObj.symbol}
            </div>
          )}
        </div>
      </div>

      {/* Status banner */}
      {statusMessage && (
        <div className="absolute top-3 right-3 z-20 bg-slate-950/80 backdrop-blur-md text-amber-300 text-xs sm:text-sm font-medium px-3 py-1.5 rounded-xl border border-amber-500/30 shadow-lg max-w-[70%] truncate">
          {statusMessage}
        </div>
      )}

      {/* Last Trick Button */}
      {lastTrick && (
        <button
          type="button"
          onClick={onOpenLastTrick}
          className="absolute top-3 left-3 z-20 bg-slate-950/80 hover:bg-slate-900 backdrop-blur-md text-slate-200 text-xs font-medium px-3 py-1.5 rounded-xl border border-white/15 shadow-lg flex items-center gap-1.5 transition-colors cursor-pointer"
        >
          <History className="w-3.5 h-3.5 text-amber-400" />
          <span>آخرین دست</span>
        </button>
      )}

      {/* Player seats */}
      {players.map(player => {
        const relIdx = getRelativeIndex(player.id);
        const isCurrentTurn = phase === 'PLAYING' && currentTurn === player.id;
        const isHakem = hakemId === player.id;
        const isWinner = phase === 'TRICK_END' && trickWinnerId === player.id;
        const isFriendly = player.team === myTeam;

        return (
          <div
            key={player.id}
            className={`absolute z-10 flex items-center gap-2.5 px-3 py-2 rounded-2xl transition-all duration-200 ${
              isWinner
                ? 'bg-emerald-500/30 ring-2 ring-emerald-400 shadow-lg scale-105'
                : isCurrentTurn
                  ? 'bg-amber-500/25 ring-2 ring-amber-400 shadow-lg scale-105'
                  : 'bg-slate-900/75 backdrop-blur border border-white/10'
            } ${getSeatPositionClass(relIdx)}`}
          >
            <div className="relative shrink-0">
              <div
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center text-white font-bold shadow ${
                  isFriendly ? 'bg-emerald-700' : 'bg-rose-800'
                }`}
              >
                {player.isBot ? <span className="text-base">🤖</span> : <User className="w-5 h-5" />}
              </div>
              {isHakem && (
                <div
                  className="absolute -top-1.5 -right-1.5 bg-amber-400 text-slate-950 p-0.5 rounded-full shadow"
                  title="حاکم"
                >
                  <Crown className="w-3.5 h-3.5" />
                </div>
              )}
            </div>

            <div className="text-white text-xs leading-tight">
              <div className="font-bold flex items-center gap-1 whitespace-nowrap">
                {player.name}
              </div>
              <div className="text-emerald-300/90 mt-0.5 tabular-nums">
                {player.handCount > 0 ? `${player.handCount} کارت` : 'منتظر'}
              </div>
            </div>

            {player.id !== myPlayerId && player.handCount > 0 && (
              <div className="hidden sm:flex -space-x-2 space-x-reverse mr-1">
                {Array.from({ length: Math.min(3, player.handCount) }).map((_, i) => (
                  <div key={i} className="scale-[0.35] origin-center -mx-4 -my-6">
                    <CardView faceUp={false} size="sm" cardBackTheme={cardBackTheme} />
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      {/* Center area */}
      <div
        className={`relative w-64 h-64 sm:w-72 sm:h-72 flex items-center justify-center pointer-events-none ${
          phase === 'TRICK_END' ? 'animate-trick-collect' : ''
        }`}
      >
        {phase === 'DETERMINE_HAKEM' && aceDrawCard ? (
          <div className="flex flex-col items-center gap-2 bg-slate-950/80 px-5 py-4 rounded-2xl border border-amber-400/40 shadow-2xl">
            <span className="text-xs text-amber-300 font-bold">
              قرعه‌کشی حاکم ({players.find(p => p.id === aceDrawCard.playerId)?.name})
            </span>
            <CardView
              card={aceDrawCard.card}
              faceUp={true}
              size="md"
              animateIn={true}
              winnerGlow={aceDrawCard.card.rank === 14}
            />
          </div>
        ) : (
          <>
            {playedCards.map(play => {
              const relIdx = getRelativeIndex(play.playerId);
              return (
                <div
                  key={play.card.id}
                  className={`absolute transition-all duration-200 ${getPlayedCardPositionClass(relIdx)}`}
                >
                  <CardView
                    card={play.card}
                    size="md"
                    animateIn={true}
                    winnerGlow={phase === 'TRICK_END' && trickWinnerId === play.playerId}
                  />
                </div>
              );
            })}

            {playedCards.length === 0 && (
              <div className="text-white/30 text-sm font-medium text-center">
                {phase === 'PLAYING' ? 'نوبت بازی' : 'میز بازی حکم'}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
