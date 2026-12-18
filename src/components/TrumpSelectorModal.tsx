import React from 'react';
import { Suit, Card } from '../types';
import { SUITS } from '../utils/gameLogic';
import { CardView } from './CardView';
import { Crown } from 'lucide-react';

interface TrumpSelectorModalProps {
  initialCards: Card[];
  onSelectTrump: (suit: Suit) => void;
}

export const TrumpSelectorModal: React.FC<TrumpSelectorModalProps> = ({
  initialCards,
  onSelectTrump,
}) => {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-4 sm:p-6 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col items-center text-center gap-3.5 sm:gap-5">
        <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0">
          <Crown className="w-6 h-6 sm:w-8 sm:h-8" />
        </div>

        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-1">شما حاکم هستید!</h2>
          <p className="text-slate-300 text-xs sm:text-sm">
            با توجه به ۵ کارت اول خود، خال حکم را انتخاب کنید:
          </p>
        </div>

        {/* Display 5 initial cards in one row on mobile */}
        <div className="flex justify-center gap-1.5 sm:gap-2 my-1">
          {initialCards.map(card => (
            <CardView key={card.id} card={card} faceUp={true} size="sm" className="sm:w-[68px] sm:h-[96px] sm:text-sm sm:p-1.5" />
          ))}
        </div>

        {/* Trump suit buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3 w-full">
          {SUITS.map(suit => (
            <button
              key={suit.id}
              onClick={() => onSelectTrump(suit.id)}
              className="flex flex-col items-center justify-center gap-1 sm:gap-2 p-2.5 sm:p-4 rounded-2xl bg-slate-800 hover:bg-emerald-600 border border-slate-700 hover:border-emerald-400 transition-all duration-200 group shadow-lg cursor-pointer"
            >
              <span className={`text-2xl sm:text-3xl ${suit.badgeColor} group-hover:text-white`}>{suit.symbol}</span>
              <span className="text-sm font-bold text-white">{suit.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
