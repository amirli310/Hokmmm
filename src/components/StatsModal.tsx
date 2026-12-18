import React from 'react';
import { X, BarChart3, Trash2 } from 'lucide-react';
import { GameStats } from '../types';

interface StatsModalProps {
  stats: GameStats;
  onResetStats: () => void;
  onClose: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  stats,
  onResetStats,
  onClose,
}) => {
  const winRate =
    stats.gamesPlayed > 0 ? Math.round((stats.wins / stats.gamesPlayed) * 100) : 0;

  const items = [
    { label: 'کل بازی‌های انجام‌شده', value: stats.gamesPlayed },
    { label: 'بردهای نهایی', value: stats.wins },
    { label: 'باخت‌ها', value: stats.losses },
    { label: 'درصد پیروزی', value: `${winRate}٪` },
    { label: 'دورهای برده‌شده', value: stats.roundsWon },
    { label: 'کل دست‌های گرفته‌شده', value: stats.tricksWon },
    { label: 'کُت‌های انجام‌شده', value: stats.kotsDealt },
    { label: 'حاکم‌کُت‌های انجام‌شده', value: stats.hakemKotsDealt },
  ];

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col gap-4 sm:gap-5 text-right text-slate-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <BarChart3 className="w-5 h-5" />
            <h2 className="text-lg font-bold">آمار و عملکرد شما</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {items.map(item => (
            <div
              key={item.label}
              className="bg-slate-800/70 border border-slate-700/60 rounded-xl p-3 flex flex-col gap-1"
            >
              <span className="text-xs text-slate-400">{item.label}</span>
              <span className="text-xl font-bold text-white tabular-nums">{item.value}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-colors cursor-pointer"
          >
            بستن
          </button>
          <button
            onClick={onResetStats}
            className="px-4 py-2.5 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/50 rounded-xl text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>پاک کردن آمار</span>
          </button>
        </div>
      </div>
    </div>
  );
};
