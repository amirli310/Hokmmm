import React from 'react';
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
  const validMoves = isMyTurn ? getValidMoves(hand, playedCards) : [];
  const validCardIds = new Set(validMoves.map(c => c.id));

  const leadSuitObj =
    playedCards.length > 0 ? SUITS.find(s => s.id === playedCards[0].card.suit) : null;

  const mustFollowLeadSuit =
    isMyTurn && leadSuitObj && hand.some(c => c.suit === leadSuitObj.id);

  return (
    <div className="w-full max-w-5xl bg-slate-900/90 backdrop-blur rounded-2xl p-4 shadow-xl border border-slate-700 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-bold text-white">کارت‌های شما ({hand.length})</span>
          {isMyTurn ? (
            <span className="bg-emerald-500/20 text-emerald-300 text-xs px-3 py-1 rounded-full border border-emerald-500/40">
              {mustFollowLeadSuit
                ? `نوبت شماست — باید خال ${leadSuitObj!.name} (${leadSuitObj!.symbol}) بازی کنید`
                : 'نوبت شماست — یک کارت بازی کنید'}
            </span>
          ) : (
            <span className="text-slate-400 text-xs">کارت‌های شما برای دور بعدی آماده است</span>
          )}
        </div>

        <button
          type="button"
          onClick={onSortHand}
          className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-xl border border-slate-600 transition-colors cursor-pointer"
        >
          مرتب‌سازی کارت‌ها
        </button>
      </div>

      <div className="flex items-center justify-center flex-wrap gap-2 py-2 min-h-[112px]">
        {hand.length === 0 ? (
          <div className="text-slate-400 text-sm py-4">کارتی در دست نمانده است</div>
        ) : (
          hand.map(card => {
            const isValid = isMyTurn && validCardIds.has(card.id);
            const isBlocked = isMyTurn && !isValid;

            return (
              <CardView
                key={card.id}
                card={card}
                faceUp={true}
                disabled={isBlocked}
                highlight={isValid}
                onClick={isValid ? () => onPlayCard(card) : undefined}
              />
            );
          })
        )}
      </div>
    </div>
  );
};
