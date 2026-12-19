import React from 'react';
import { Card, CardBackTheme } from '../types';
import { SUITS, RANKS } from '../utils/gameLogic';

interface CardViewProps {
  card?: Card;
  faceUp?: boolean;
  onClick?: () => void;
  disabled?: boolean;
  highlight?: boolean;
  winnerGlow?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  cardBackTheme?: CardBackTheme;
  animateIn?: boolean;
  disableHoverLift?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const BACK_THEME_STYLES: Record<CardBackTheme, string> = {
  classic: 'from-blue-800 to-indigo-950 border-white/40',
  gold: 'from-amber-700 to-yellow-950 border-amber-300/60',
  crimson: 'from-rose-800 to-red-950 border-rose-300/50',
  obsidian: 'from-slate-800 to-slate-950 border-slate-400/40',
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  faceUp = true,
  onClick,
  disabled = false,
  highlight = false,
  winnerGlow = false,
  size = 'md',
  cardBackTheme = 'classic',
  animateIn = false,
  disableHoverLift = false,
  className = '',
  style,
}) => {
  const sizeClasses =
    size === 'xs'
      ? 'w-[46px] h-[66px] text-[10px] p-1'
      : size === 'sm'
        ? 'w-[52px] h-[74px] text-[11px] p-1'
        : size === 'lg'
          ? 'w-20 h-28 text-base p-1.5'
          : 'w-[58px] h-[84px] sm:w-[68px] sm:h-[96px] text-xs sm:text-sm p-1 sm:p-1.5';

  if (!card || !faceUp) {
    return (
      <div
        style={style}
        className={`${sizeClasses} bg-gradient-to-br ${BACK_THEME_STYLES[cardBackTheme]} rounded-xl shadow-md border-2 flex items-center justify-center select-none shrink-0 ${className}`}
      >
        <div className="w-full h-full rounded-lg border border-white/25 bg-black/20 flex items-center justify-center">
          <div className="w-2.5 h-2.5 rotate-45 bg-white/25 border border-white/40"></div>
        </div>
      </div>
    );
  }

  const suitObj = SUITS.find(s => s.id === card.suit)!;
  const rankObj = RANKS.find(r => r.rank === card.rank)!;
  const isFaceCard = card.rank >= 11;

  return (
    <button
      type="button"
      dir="ltr"
      style={style}
      disabled={disabled || !onClick}
      onClick={!disabled ? onClick : undefined}
      className={`
        ${sizeClasses}
        ${animateIn ? 'animate-card-enter' : ''}
        bg-white rounded-xl shadow-lg border shrink-0
        flex flex-col justify-between select-none transition-transform transition-opacity duration-150 relative
        ${winnerGlow ? 'ring-3 sm:ring-4 ring-emerald-400 border-emerald-500 scale-105 shadow-emerald-500/40' : 'border-slate-300'}
        ${highlight && !winnerGlow ? 'ring-2 sm:ring-3 ring-amber-400 border-amber-400 shadow-amber-400/20' : ''}
        ${disabled
          ? 'opacity-45 cursor-not-allowed bg-slate-200 saturate-50'
          : onClick
            ? disableHoverLift
              ? 'cursor-pointer active:scale-95 focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-emerald-400'
              : 'cursor-pointer hover:-translate-y-3 hover:z-30 hover:shadow-xl focus-visible:outline-none focus-visible:-translate-y-3 focus-visible:z-30 active:scale-95'
            : 'cursor-default'}
        ${className}
      `}
    >
      <div className={`flex flex-col items-center leading-none font-extrabold ${suitObj.cardColor} self-start`}>
        <span>{rankObj.shortLabel}</span>
        <span className={size === 'xs' ? 'text-[10px]' : 'text-[11px] sm:text-xs'}>{suitObj.symbol}</span>
      </div>

      <div className={`self-center flex flex-col items-center justify-center leading-none ${suitObj.cardColor}`}>
        <span className={size === 'xs' ? 'text-lg' : size === 'sm' ? 'text-xl' : 'text-2xl sm:text-3xl'}>
          {suitObj.symbol}
        </span>
        {isFaceCard && size !== 'sm' && size !== 'xs' && (
          <span className="hidden sm:block text-[9px] font-bold opacity-75 mt-0.5">{rankObj.persianLabel}</span>
        )}
      </div>

      <div className={`flex flex-col items-center leading-none font-extrabold rotate-180 ${suitObj.cardColor} self-end`}>
        <span>{rankObj.shortLabel}</span>
        <span className={size === 'xs' ? 'text-[10px]' : 'text-[11px] sm:text-xs'}>{suitObj.symbol}</span>
      </div>
    </button>
  );
};
