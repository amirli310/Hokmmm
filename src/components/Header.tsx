import React from 'react';
import {
  BarChart3,
  Crown,
  HelpCircle,
  RotateCcw,
  Shield,
  Sliders,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameMode, Suit, TargetScore } from '../types';
import { SUITS } from '../utils/gameLogic';

interface ScoreEntry {
  label: string;
  score: number;
  tricks: number;
  accent: string;
}

interface HeaderProps {
  mode: GameMode;
  targetScore: TargetScore;
  scores: ScoreEntry[];
  trumpSuit: Suit | null;
  hakemName: string;
  soundEnabled: boolean;
  isOnline: boolean;
  roomCode?: string;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
  onOpenMultiplayer: () => void;
  onResetGame: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  mode,
  targetScore,
  scores,
  trumpSuit,
  hakemName,
  soundEnabled,
  isOnline,
  roomCode,
  onToggleSound,
  onOpenRules,
  onOpenStats,
  onOpenSettings,
  onOpenMultiplayer,
  onResetGame,
}) => {
  const trumpObj = trumpSuit ? SUITS.find(s => s.id === trumpSuit) : null;
  const modeLabel = mode === '2p' ? '۲ نفره' : mode === '3p' ? '۳ نفره' : '۴ نفره';
  const trickTarget = mode === '3p' ? '۹' : '۷';

  return (
    <header className="w-full bg-slate-900/95 backdrop-blur text-white shadow-xl border-b border-emerald-500/30 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
      {/* Zone 1: Brand */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="bg-emerald-600 p-2 rounded-xl shadow-inner flex items-center justify-center">
          <Crown className="w-5 h-5 text-amber-300" />
        </div>
        <div>
          <h1 className="text-base sm:text-lg font-bold tracking-tight text-emerald-400 whitespace-nowrap">
            حکم ایرانی
          </h1>
          <div className="text-xs text-slate-400 flex items-center gap-1.5 whitespace-nowrap">
            <span>{modeLabel}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">تا {targetScore} امتیاز</span>
            {isOnline && roomCode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-mono">اتاق {roomCode}</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Zone 2: Scores & Trump */}
      <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5 bg-slate-800/80 px-4 py-2 rounded-2xl border border-slate-700">
        {scores.map((entry, idx) => (
          <React.Fragment key={entry.label}>
            {idx > 0 && <div className="h-7 w-px bg-slate-700"></div>}
            <div className="text-center">
              <span className={`text-xs font-medium block whitespace-nowrap ${entry.accent}`}>
                {entry.label}
              </span>
              <div className="text-sm sm:text-base font-bold tabular-nums whitespace-nowrap">
                {entry.score} <span className="text-xs font-normal text-slate-300">امتیاز</span>{' '}
                <span className="text-xs text-slate-300">
                  ({entry.tricks}/{trickTarget} دست)
                </span>
              </div>
            </div>
          </React.Fragment>
        ))}

        <div className="h-7 w-px bg-slate-700 hidden sm:block"></div>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <Shield className="w-4 h-4 text-amber-400 shrink-0" />
          {trumpObj ? (
            <div className="text-sm flex items-center gap-1">
              <span className="text-slate-300">حکم:</span>
              <span className={`font-bold text-base ${trumpObj.badgeColor}`}>
                {trumpObj.name} {trumpObj.symbol}
              </span>
              {hakemName && <span className="text-xs text-slate-400">({hakemName})</span>}
            </div>
          ) : (
            <span className="text-xs text-slate-400">
              {hakemName ? `حاکم: ${hakemName}` : 'انتخاب حاکم'}
            </span>
          )}
        </div>
      </div>

      {/* Zone 3: Actions */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenMultiplayer}
          className={`px-3 py-2 rounded-xl text-xs sm:text-sm font-medium border flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
            isOnline
              ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200 hover:bg-emerald-600/40'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
          }`}
          title="بازی آنلاین با دوستان"
        >
          <Users className="w-4 h-4" />
          <span>{isOnline ? 'اتاق آنلاین' : 'بازی آنلاین'}</span>
        </button>

        {!isOnline && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 sm:px-3 sm:py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center gap-1.5 text-xs sm:text-sm transition-colors cursor-pointer whitespace-nowrap"
            title="تنظیمات و ظاهر میز"
          >
            <Sliders className="w-4 h-4" />
            <span className="hidden md:inline">تنظیمات</span>
          </button>
        )}

        <button
          type="button"
          onClick={onOpenStats}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
          title="آمار بازی"
        >
          <BarChart3 className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onToggleSound}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
          title={soundEnabled ? 'قطع صدا' : 'وصل صدا'}
        >
          {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>

        <button
          type="button"
          onClick={onOpenRules}
          className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer"
          title="قوانین بازی"
        >
          <HelpCircle className="w-4 h-4" />
        </button>

        {!isOnline && (
          <button
            type="button"
            onClick={onResetGame}
            className="p-2 rounded-xl bg-rose-900/40 hover:bg-rose-900/60 text-rose-300 hover:text-white border border-rose-700/50 transition-colors cursor-pointer"
            title="شروع مجدد بازی"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </header>
  );
};
