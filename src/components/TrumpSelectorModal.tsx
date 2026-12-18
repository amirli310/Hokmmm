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
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-6 max-w-lg w-full shadow-2xl flex flex-col items-center text-center gap-5">
        <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
          <Crown className="w-8 h-8" />
        </div>

        <div>
          <h2 className="text-2xl font-bold text-white mb-2">شما حاکم هستید!</h2>
          <p className="text-slate-300 text-sm">
            با توجه به ۵ کارت اول خود، خال حکم را انتخاب کنید:
          </p>
        </div>

        {/* Display 5 initial cards */}
        <div className="flex justify-center gap-2 my-1 flex-wrap">
          {initialCards.map(card => (
            <CardView key={card.id} card={card} faceUp={true} size="md" />
          ))}
        </div>

        {/* Trump suit buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full">
          {SUITS.map(suit => (
            <button
              key={suit.id}
              onClick={() => onSelectTrump(suit.id)}
              className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-slate-800 hover:bg-emerald-600 border border-slate-700 hover:border-emerald-400 transition-all duration-200 group shadow-lg cursor-pointer"
            >
              <span className={`text-3xl ${suit.badgeColor} group-hover:text-white`}>{suit.symbol}</span>
              <span className="font-bold text-white">{suit.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
