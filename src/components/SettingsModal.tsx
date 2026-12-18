import React, { useState } from 'react';
import { X, Sliders } from 'lucide-react';
import {
  BotSpeed,
  CardBackTheme,
  Difficulty,
  GameMode,
  TableTheme,
  TargetScore,
} from '../types';
import { UserPreferences } from '../utils/storage';

interface SettingsModalProps {
  prefs: UserPreferences;
  onApply: (next: UserPreferences, restartNeeded: boolean) => void;
  onClose: () => void;
}

const TABLE_THEMES: { id: TableTheme; label: string; swatch: string }[] = [
  { id: 'emerald', label: 'سبز کلاسیک', swatch: 'bg-emerald-700' },
  { id: 'navy', label: 'سرمه‌ای مخملی', swatch: 'bg-blue-900' },
  { id: 'crimson', label: 'زرشکی شاهانه', swatch: 'bg-rose-900' },
  { id: 'mahogany', label: 'ماهون تیره', swatch: 'bg-amber-950' },
];

const CARD_BACKS: { id: CardBackTheme; label: string; swatch: string }[] = [
  { id: 'classic', label: 'آبی کلاسیک', swatch: 'bg-indigo-800' },
  { id: 'gold', label: 'طلایی ایرانی', swatch: 'bg-amber-700' },
  { id: 'crimson', label: 'زرشکی سلطنتی', swatch: 'bg-rose-800' },
  { id: 'obsidian', label: 'مینیمال تیره', swatch: 'bg-slate-800' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  prefs,
  onApply,
  onClose,
}) => {
  const [draft, setDraft] = useState<UserPreferences>(prefs);

  const restartNeeded =
    draft.mode !== prefs.mode || draft.targetScore !== prefs.targetScore;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-slate-700 rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 sm:gap-5 text-right text-slate-200 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <Sliders className="w-5 h-5" />
            <h2 className="text-lg font-bold">تنظیمات بازی و ظاهر میز</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Game Mode */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 block">حالت بازی (تغییر حالت بازی جدید را شروع می‌کند)</label>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: '4p', label: '۴ نفره (تیمی)' },
              { id: '3p', label: '۳ نفره (تکی)' },
              { id: '2p', label: '۲ نفره (دونفره)' },
            ] as { id: GameMode; label: string }[]).map(m => (
              <button
                key={m.id}
                type="button"
                onClick={() => setDraft(d => ({ ...d, mode: m.id }))}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  draft.mode === m.id
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Target Score */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 block">نوع امتیازدهی (سقف امتیاز بازی)</label>
          <div className="grid grid-cols-3 gap-2">
            {([
              { id: 1, label: 'تک‌دستی (۱)' },
              { id: 7, label: 'استاندارد (۷)' },
              { id: 13, label: 'ماراثن (۱۳)' },
            ] as { id: TargetScore; label: string }[]).map(t => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDraft(d => ({ ...d, targetScore: t.id }))}
                className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap ${
                  draft.targetScore === t.id
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* AI Difficulty & Bot Speed */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">هوش مصنوعی ربات‌ها</label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'normal', label: 'عادی' },
                { id: 'pro', label: 'حرفه‌ای' },
              ] as { id: Difficulty; label: string }[]).map(d => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDraft(prev => ({ ...prev, difficulty: d.id }))}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    draft.difficulty === d.id
                      ? 'bg-amber-600 border-amber-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-300 block">سرعت بازی ربات‌ها</label>
            <div className="grid grid-cols-2 gap-2">
              {([
                { id: 'normal', label: 'عادی' },
                { id: 'fast', label: 'سریع' },
              ] as { id: BotSpeed; label: string }[]).map(s => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setDraft(prev => ({ ...prev, botSpeed: s.id }))}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
                    draft.botSpeed === s.id
                      ? 'bg-amber-600 border-amber-400 text-white'
                      : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table Felt Theme */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 block">رنگ پارچه میز</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {TABLE_THEMES.map(th => (
              <button
                key={th.id}
                type="button"
                onClick={() => setDraft(prev => ({ ...prev, tableTheme: th.id }))}
                className={`p-2 rounded-xl text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
                  draft.tableTheme === th.id
                    ? 'bg-slate-700 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span className={`w-4 h-4 rounded-full shrink-0 border border-white/30 ${th.swatch}`} />
                <span className="truncate">{th.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Card Back Theme */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-slate-300 block">طرح پشت کارت</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {CARD_BACKS.map(cb => (
              <button
                key={cb.id}
                type="button"
                onClick={() => setDraft(prev => ({ ...prev, cardBackTheme: cb.id }))}
                className={`p-2 rounded-xl text-xs font-medium border flex items-center gap-2 transition-colors cursor-pointer ${
                  draft.cardBackTheme === cb.id
                    ? 'bg-slate-700 border-emerald-400 text-white'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span className={`w-4 h-5 rounded border border-white/30 shrink-0 ${cb.swatch}`} />
                <span className="truncate">{cb.label}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onApply(draft, restartNeeded);
            onClose();
          }}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition-colors cursor-pointer"
        >
          {restartNeeded ? 'اعمال و شروع بازی جدید' : 'ذخیره تنظیمات'}
        </button>
      </div>
    </div>
  );
};
