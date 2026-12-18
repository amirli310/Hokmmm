import React from 'react';
import { X, History } from 'lucide-react';
import { LastTrickInfo, Player } from '../types';
import { CardView } from './CardView';

interface LastTrickModalProps {
  lastTrick: LastTrickInfo;
  players: { id: number; name: string }[];
  onClose: () => void;
}

export const LastTrickModal: React.FC<LastTrickModalProps> = ({
  lastTrick,
  players,
  onClose,
}) => {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col gap-4 sm:gap-5 text-right text-slate-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 text-amber-400">
            <History className="w-5 h-5" />
            <h2 className="text-lg font-bold">آخرین دست بازی‌شده</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 py-2">
          {lastTrick.cards.map(play => {
            const pName = players.find(p => p.id === play.playerId)?.name ?? `بازیکن ${play.playerId + 1}`;
            const isWinner = play.playerId === lastTrick.winnerId;
            return (
              <div key={play.card.id} className="flex flex-col items-center gap-2">
                <CardView card={play.card} faceUp={true} size="md" winnerGlow={isWinner} />
                <span className={`text-xs font-medium ${isWinner ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
                  {pName}
                </span>
              </div>
            );
          })}
        </div>

        <div className="bg-slate-800/70 rounded-xl p-3 text-center text-sm text-emerald-300 font-medium">
          برنده دست: {lastTrick.winnerName}
        </div>

        <button
          onClick={onClose}
          className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl transition-colors cursor-pointer"
        >
          بستن
        </button>
      </div>
    </div>
  );
};
