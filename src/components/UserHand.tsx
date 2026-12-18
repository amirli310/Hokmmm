import React, { useEffect, useRef, useState } from 'react';
import { Card, PlayedCard } from '../types';
import { CardView } from './CardView';
import { getValidMoves, SUITS } from '../utils/gameLogic';

interface UserHandProps {
  hand: Card[];
  playedCards: PlayedCard[];
  isMyTurn: boolean;
  onPlayCard: (card: Card) => void;
  onSortHand: () => void;
}

export const UserHand: React.FC<UserHandProps> = ({
  hand,
  playedCards,
  isMyTurn,
  onPlayCard,
  onSortHand,
}) => {
  const rowRef = useRef<HTMLDivElement | null>(null);
  const [rowWidth, setRowWidth] = useState<number>(
    typeof window !== 'undefined' ? Math.min(window.innerWidth - 32, 960) : 800
  );

  useEffect(() => {
    const el = rowRef.current;
    if (!el) return;

    const update = () => setRowWidth(el.clientWidth);
    update();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(update);
      ro.observe(el);
      return () => ro.disconnect();
    }
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  const validMoves = isMyTurn ? getValidMoves(hand, playedCards) : [];
  const validCardIds = new Set(validMoves.map(c => c.id));

  const leadSuitObj =
    playedCards.length > 0 ? SUITS.find(s => s.id === playedCards[0].card.suit) : null;

  const mustFollowLeadSuit =
    isMyTurn && leadSuitObj && hand.some(c => c.suit === leadSuitObj.id);

  // Compute single-row card size and negative overlap so every card fits horizontally without wrapping or scrolling
  const isNarrow = rowWidth < 520;
  const cardWidth = isNarrow ? 52 : rowWidth < 768 ? 60 : 68;
  const cardHeight = isNarrow ? 76 : rowWidth < 768 ? 86 : 96;
  const defaultGap = isNarrow ? 4 : 8;

  const count = hand.length;
  const availableForOverlap = Math.max(0, rowWidth - cardWidth - 8);
  const idealStep = cardWidth + defaultGap;
  const step = count > 1 ? Math.min(idealStep, availableForOverlap / (count - 1)) : idealStep;
  const marginLeft = count > 1 ? step - cardWidth : 0;

  return (
    <div className="w-full shrink-0 max-w-5xl bg-slate-900/90 backdrop-blur rounded-2xl px-2.5 sm:px-4 py-2 sm:py-2.5 shadow-xl border border-slate-700 flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-xs sm:text-sm font-bold text-white whitespace-nowrap">
            کارت‌های شما ({hand.length})
          </span>
          {isMyTurn ? (
            <span className="bg-emerald-500/20 text-emerald-300 text-[10px] sm:text-xs px-2 sm:px-2.5 py-0.5 rounded-full border border-emerald-500/40 truncate">
              {mustFollowLeadSuit
                ? `خال ${leadSuitObj!.name} (${leadSuitObj!.symbol}) الزامی است`
                : 'نوبت شماست — کارت بازی کنید'}
            </span>
          ) : (
            <span className="text-slate-400 text-[10px] sm:text-xs truncate">
              منتظر نوبت...
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={onSortHand}
          className="text-[11px] sm:text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2.5 py-1 rounded-lg border border-slate-600 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          مرتب‌سازی
        </button>
      </div>

      {/* Single-row adaptive card fan (zero vertical wrap, zero horizontal scroll) */}
      <div
        ref={rowRef}
        dir="ltr"
        style={{ height: `${cardHeight + 16}px` }}
        className="w-full flex items-end justify-center pb-1 pt-3 overflow-visible"
      >
        {hand.length === 0 ? (
          <div className="text-slate-400 text-xs sm:text-sm self-center">کارتی در دست نمانده است</div>
        ) : (
          hand.map((card, idx) => {
            const isValid = isMyTurn && validCardIds.has(card.id);
            const isBlocked = isMyTurn && !isValid;

            return (
              <CardView
                key={card.id}
                card={card}
                faceUp={true}
                size="md"
                disabled={isBlocked}
                highlight={isValid}
                onClick={isValid ? () => onPlayCard(card) : undefined}
                style={{
                  width: `${cardWidth}px`,
                  height: `${cardHeight}px`,
                  marginLeft: idx === 0 ? '0px' : `${marginLeft}px`,
                }}
              />
            );
          })
        )}
      </div>
    </div>
  );
};
