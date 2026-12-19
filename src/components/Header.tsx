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
    <header className="w-full shrink-0 bg-slate-900/95 backdrop-blur text-white shadow-lg border-b border-emerald-500/30 px-2 sm:px-4 pt-[max(0.375rem,env(safe-area-inset-top))] pb-1.5 sm:py-2">
      <div className="w-full max-w-6xl mx-auto flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-2 sm:gap-x-3 gap-y-1.5">
        {/* Zone 1: Brand */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 order-1">
          <div className="bg-emerald-600 p-1.5 rounded-lg shadow-inner flex items-center justify-center">
            <Crown className="w-4 h-4 text-amber-300" />
          </div>
          <div className="leading-tight">
            <h1 className="text-[13px] sm:text-base font-bold tracking-tight text-emerald-400 whitespace-nowrap">
              حکم ایرانی
            </h1>
            <div className="text-[10px] sm:text-[11px] text-slate-400 flex items-center gap-1 whitespace-nowrap">
              <span>{modeLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">تا {targetScore}</span>
              {isOnline && roomCode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-amber-300 font-mono">{roomCode}</span>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Zone 3: Actions (right beside Brand on mobile/tablet, far end on desktop) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 order-2 lg:order-3">
          <button
            type="button"
            onClick={onOpenMultiplayer}
            className={`min-h-[34px] min-w-[34px] px-2 sm:px-2.5 rounded-lg text-[11px] sm:text-xs font-medium border flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap active:scale-95 ${
              isOnline
                ? 'bg-emerald-600/30 border-emerald-400 text-emerald-200 hover:bg-emerald-600/40'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
            }`}
            title="بازی آنلاین با دوستان"
          >
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">{isOnline ? 'اتاق آنلاین' : 'آنلاین'}</span>
          </button>

          {!isOnline && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="min-h-[34px] min-w-[34px] px-1.5 sm:px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center gap-1 text-xs transition-colors cursor-pointer whitespace-nowrap active:scale-95"
              title="تنظیمات و ظاهر میز"
            >
              <Sliders className="w-4 h-4" />
              <span className="hidden xl:inline">تنظیمات</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStats}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer active:scale-95"
            title="آمار بازی"
          >
            <BarChart3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer active:scale-95"
            title={soundEnabled ? 'قطع صدا' : 'وصل صدا'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onOpenRules}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors cursor-pointer active:scale-95"
            title="قوانین بازی"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          {!isOnline && (
            <button
              type="button"
              onClick={onResetGame}
              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-rose-900/40 hover:bg-rose-900/60 text-rose-300 hover:text-white border border-rose-700/50 transition-colors cursor-pointer active:scale-95"
              title="شروع مجدد بازی"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Zone 2: Scores & Trump (adaptive compact bar on mobile, especially clean for 3p mode) */}
        <div className="w-full lg:w-auto flex items-center justify-around sm:justify-center gap-1.5 sm:gap-3.5 bg-slate-800/80 px-2 sm:px-3.5 py-1 sm:py-1.5 rounded-xl border border-slate-700 order-3 lg:order-2 overflow-hidden">
          {scores.map((entry, idx) => (
            <React.Fragment key={entry.label}>
              {idx > 0 && <div className="h-5 w-px bg-slate-700 shrink-0"></div>}
              <div className="flex flex-col sm:flex-row items-center sm:gap-1.5 min-w-0 leading-tight">
                <span className={`text-[10px] sm:text-xs font-medium truncate max-w-[66px] sm:max-w-[96px] ${entry.accent}`}>
                  {entry.label}
                </span>
                <span className="text-[11px] sm:text-sm font-bold tabular-nums whitespace-nowrap">
                  {entry.score}
                  <span className="text-[9px] sm:text-xs font-normal text-slate-400 mr-0.5 sm:mr-1">
                    ({entry.tricks}/{trickTarget})
                  </span>
                </span>
              </div>
            </React.Fragment>
          ))}

          <div className="h-5 w-px bg-slate-700 shrink-0"></div>

          <div className="flex flex-col sm:flex-row items-center gap-0.5 sm:gap-1 whitespace-nowrap shrink-0 leading-tight">
            <div className="flex items-center gap-1">
              <Shield className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-400 shrink-0" />
              {trumpObj ? (
                <span className={`text-xs sm:text-sm font-bold ${trumpObj.badgeColor}`}>
                  {trumpObj.name} {trumpObj.symbol}
                </span>
              ) : (
                <span className="text-[10px] sm:text-xs text-slate-400">
                  {hakemName ? hakemName : 'تعیین حاکم'}
                </span>
              )}
            </div>
            {trumpObj && hakemName && (
              <span className="text-[9px] sm:text-[10px] text-slate-400 truncate max-w-[64px] sm:max-w-none">
                {hakemName}
              </span>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
