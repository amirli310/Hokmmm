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
        ? 'bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2'
        : 'top-1.5 sm:top-2 left-1/2 -translate-x-1/2';
    }
    if (mode === '3p') {
      if (relIdx === 0) return 'bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2';
      if (relIdx === 1) return 'top-1.5 right-2 sm:top-3 sm:right-6';
      return 'top-1.5 left-2 sm:top-3 sm:left-6';
    }
    switch (relIdx) {
      case 0:
        return 'bottom-1.5 sm:bottom-2 left-1/2 -translate-x-1/2';
      case 1:
        return 'right-1.5 sm:right-3 top-1/2 -translate-y-1/2 flex-col sm:flex-row text-center sm:text-right';
      case 2:
        return 'top-1.5 sm:top-2 left-1/2 -translate-x-1/2';
      default:
        return 'left-1.5 sm:left-3 top-1/2 -translate-y-1/2 flex-col sm:flex-row text-center sm:text-right';
    }
  };

  const getPlayedCardPositionClass = (relIdx: number) => {
    if (mode === '2p') {
      return relIdx === 0
        ? 'bottom-0 sm:bottom-1 left-1/2 -translate-x-1/2'
        : 'top-0 sm:top-1 left-1/2 -translate-x-1/2';
    }
    if (mode === '3p') {
      if (relIdx === 0) return 'bottom-0 sm:bottom-1 left-1/2 -translate-x-1/2';
      if (relIdx === 1) return 'top-1 right-1 sm:top-2 sm:right-3';
      return 'top-1 left-1 sm:top-2 sm:left-3';
    }
    switch (relIdx) {
      case 0:
        return 'bottom-0 sm:bottom-1 left-1/2 -translate-x-1/2';
      case 1:
        return 'right-0 sm:right-2 top-1/2 -translate-y-1/2';
      case 2:
        return 'top-0 sm:top-1 left-1/2 -translate-x-1/2';
      default:
        return 'left-0 sm:left-2 top-1/2 -translate-y-1/2';
    }
  };

  const myTeam = players.find(p => p.id === myPlayerId)?.team ?? 0;

  return (
    <div
      className={`relative w-full max-w-4xl flex-1 min-h-0 bg-gradient-to-b ${themeStyle.outer} rounded-2xl sm:rounded-3xl shadow-2xl border-[3px] sm:border-[6px] flex flex-col items-center overflow-hidden transition-colors duration-300`}
    >
      {/* Inner felt border */}
      <div
        className={`absolute inset-1.5 sm:inset-3 rounded-xl sm:rounded-2xl border ${themeStyle.inner} pointer-events-none flex items-center justify-center`}
      >
        <div className="w-36 h-36 sm:w-64 sm:h-64 rounded-full border border-white/10 flex items-center justify-center">
          {trumpObj && (
            <div className={`text-5xl sm:text-6xl opacity-10 select-none ${trumpObj.badgeColor}`}>
              {trumpObj.symbol}
            </div>
          )}
        </div>
      </div>

      {/* Top utility strip inside table */}
      <div className="relative z-20 w-full flex items-center justify-between gap-2 px-2 sm:px-3 pt-1.5 sm:pt-2 pointer-events-none">
        {statusMessage ? (
          <div className="bg-slate-950/80 backdrop-blur-md text-amber-300 text-[10px] sm:text-xs font-medium px-2 sm:px-2.5 py-1 rounded-lg border border-amber-500/30 shadow max-w-[65%] sm:max-w-[44%] truncate">
            {statusMessage}
          </div>
        ) : (
          <div />
        )}

        {lastTrick && (
          <button
            type="button"
            onClick={onOpenLastTrick}
            className="pointer-events-auto bg-slate-950/80 hover:bg-slate-900 backdrop-blur-md text-slate-200 text-[10px] sm:text-xs font-medium px-2 sm:px-2.5 py-1 rounded-lg border border-white/15 shadow flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap shrink-0 active:scale-95"
          >
            <History className="w-3.5 h-3.5 text-amber-400" />
            <span>آخرین دست</span>
          </button>
        )}
      </div>

      {/* Playing arena */}
      <div className="relative flex-1 min-h-0 w-full flex items-center justify-center">
        {/* Player seats */}
        {players.map(player => {
          const relIdx = getRelativeIndex(player.id);
          const isCurrentTurn = phase === 'PLAYING' && currentTurn === player.id;
          const isHakem = hakemId === player.id;
          const isWinner = phase === 'TRICK_END' && trickWinnerId === player.id;
          const isFriendly = player.team === myTeam;
          const isSideSeat = mode === '4p' && (relIdx === 1 || relIdx === 3);

          return (
            <div
              key={player.id}
              className={`absolute z-10 flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2.5 py-1 sm:py-1.5 rounded-xl sm:rounded-2xl transition-all duration-200 ${
                isWinner
                  ? 'bg-emerald-500/30 ring-2 ring-emerald-400 shadow-lg scale-105'
                  : isCurrentTurn
                    ? 'bg-amber-500/25 ring-2 ring-amber-400 shadow-lg scale-105'
                    : 'bg-slate-900/75 backdrop-blur border border-white/10'
              } ${getSeatPositionClass(relIdx)}`}
            >
              <div className="relative shrink-0">
                <div
                  className={`w-6 h-6 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white font-bold shadow ${
                    isFriendly ? 'bg-emerald-700' : 'bg-rose-800'
                  }`}
                >
                  {player.isBot ? (
                    <span className="text-xs sm:text-base">🤖</span>
                  ) : (
                    <User className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  )}
                </div>
                {isHakem && (
                  <div
                    className="absolute -top-1 -right-1 bg-amber-400 text-slate-950 p-0.5 rounded-full shadow"
                    title="حاکم"
                  >
                    <Crown className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                  </div>
                )}
              </div>

              <div className="text-white text-[9.5px] sm:text-xs leading-tight">
                <div
                  className={`font-bold whitespace-nowrap truncate ${
                    isSideSeat ? 'max-w-[54px] sm:max-w-[100px]' : 'max-w-[82px] sm:max-w-[116px]'
                  }`}
                >
                  {player.name}
                </div>
                <div className="text-emerald-300/90 tabular-nums whitespace-nowrap">
                  {player.handCount > 0 ? `${player.handCount} کارت` : 'منتظر'}
                </div>
              </div>

              {player.id !== myPlayerId && player.handCount > 0 && (
                <div className="hidden md:flex -space-x-2 space-x-reverse mr-0.5">
                  {Array.from({ length: Math.min(3, player.handCount) }).map((_, i) => (
                    <div key={i} className="scale-[0.3] origin-center -mx-5 -my-7">
                      <CardView faceUp={false} size="sm" cardBackTheme={cardBackTheme} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Center played-card cluster */}
        <div
          className={`relative w-[156px] h-[156px] sm:w-[228px] sm:h-[214px] md:w-[260px] md:h-[244px] flex items-center justify-center pointer-events-none ${
            phase === 'TRICK_END' ? 'animate-trick-collect' : ''
          }`}
        >
          {phase === 'DETERMINE_HAKEM' && aceDrawCard ? (
            <div className="flex flex-col items-center gap-1.5 bg-slate-950/80 px-4 py-3 rounded-2xl border border-amber-400/40 shadow-2xl">
              <span className="text-[11px] sm:text-xs text-amber-300 font-bold text-center">
                قرعه‌کشی حاکم ({players.find(p => p.id === aceDrawCard.playerId)?.name})
              </span>
              <CardView
                card={aceDrawCard.card}
                faceUp={true}
                size="sm"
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
                      size="xs"
                      className="sm:w-[66px] sm:h-[94px] sm:text-sm sm:p-1.5"
                      animateIn={true}
                      winnerGlow={phase === 'TRICK_END' && trickWinnerId === play.playerId}
                    />
                  </div>
                );
              })}

              {playedCards.length === 0 && (
                <div className="text-white/30 text-xs sm:text-sm font-medium text-center">
                  {phase === 'PLAYING' ? 'نوبت بازی' : 'میز بازی حکم'}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
