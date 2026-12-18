import React from 'react';
import { Trophy, Award, ArrowRight } from 'lucide-react';
import { GameMode, RoundResult } from '../types';

interface RoundOverModalProps {
  mode: GameMode;
  myTeam: number;
  result: RoundResult;
  scoreLabels: { label: string; tricks: number }[];
  isMatchOver: boolean;
  matchWinnerTeam: number | null;
  canControlMatch: boolean;
  onNextRound: () => void;
  onNewMatch: () => void;
}

export const RoundOverModal: React.FC<RoundOverModalProps> = ({
  myTeam,
  result,
  scoreLabels,
  isMatchOver,
  matchWinnerTeam,
  canControlMatch,
  onNextRound,
  onNewMatch,
}) => {
  const isOurWin = result.winningTeam === myTeam;
  const isOurMatchWin = matchWinnerTeam === myTeam;

  let message = '';
  if (result.isTie) {
    message = 'دست‌های نفرات اول مساوی شد و امتیازی ثبت نشد.';
  } else if (result.isHakemKot) {
    message = isOurWin
      ? `حاکم‌کُت! ${result.winningLabel} ۳ امتیاز کامل گرفت!`
      : `حاکم‌کُت! ${result.winningLabel} ۳ امتیاز کامل گرفت!`;
  } else if (result.isKot) {
    message = `کُت! ${result.winningLabel} ۲ امتیاز گرفت!`;
  } else {
    message = `${result.winningLabel} این دور را با ${result.pointsAwarded} امتیاز برد.`;
  }

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col items-center text-center gap-4 sm:gap-6">
        <div
          className={`w-16 h-16 rounded-3xl flex items-center justify-center shadow-lg ${
            isOurWin
              ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
              : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
          }`}
        >
          {isOurWin ? <Trophy className="w-9 h-9" /> : <Award className="w-9 h-9" />}
        </div>

        <div className="w-full">
          <h2 className="text-2xl font-bold text-white mb-2">
            {result.isTie ? 'تساوی در این دور' : isOurWin ? 'پیروزی در این دور!' : 'پایان دور'}
          </h2>
          <p className="text-emerald-400 font-medium text-sm sm:text-base mb-4">{message}</p>

          <div className="flex flex-wrap justify-center gap-3">
            {scoreLabels.map(s => (
              <div
                key={s.label}
                className="bg-slate-800/80 border border-slate-700 rounded-xl px-3 py-2 text-xs text-slate-300 tabular-nums"
              >
                {s.label}: <span className="font-bold text-white">{s.tricks} دست</span>
              </div>
            ))}
          </div>
        </div>

        {isMatchOver ? (
          <div className="w-full flex flex-col gap-3">
            <div
              className={`p-4 rounded-2xl font-bold text-lg border ${
                isOurMatchWin
                  ? 'bg-emerald-900/40 border-emerald-500/50 text-emerald-300'
                  : 'bg-rose-900/40 border-rose-500/50 text-rose-300'
              }`}
            >
              {isOurMatchWin
                ? '🏆 شما برنده نهایی بازی شدید!'
                : 'بازی به پایان رسید — حریف برنده نهایی شد'}
            </div>
            {canControlMatch ? (
              <button
                onClick={onNewMatch}
                className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>شروع بازی جدید</span>
                <ArrowRight className="w-5 h-5 rotate-180" />
              </button>
            ) : (
              <p className="text-xs text-slate-400">منتظر میزبان برای شروع بازی جدید...</p>
            )}
          </div>
        ) : (
          <button
            onClick={onNextRound}
            className="w-full py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>دور بعدی</span>
            <ArrowRight className="w-5 h-5 rotate-180" />
          </button>
        )}
      </div>
    </div>
  );
};
