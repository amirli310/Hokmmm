import React from 'react';
import { X, BookOpen } from 'lucide-react';

interface RulesModalProps {
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-6 max-w-lg w-full max-h-[92dvh] overflow-y-auto shadow-2xl flex flex-col gap-4 sm:gap-5 text-right text-slate-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <BookOpen className="w-6 h-6" />
            <h2 className="text-xl font-bold">قوانین استاندارد بازی حکم</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3 text-sm leading-relaxed max-h-[60vh] overflow-y-auto pl-2">
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
            <h3 className="font-bold text-emerald-300 mb-1">۱. تعیین حاکم و پخش کارت</h3>
            <p className="text-slate-300">
              ابتدا با رو شدن کارت‌ها اولین کسی که «آس» بگیرد حاکم می‌شود. سپس ۵ کارت به هر بازیکن داده می‌شود تا حاکم خال حکم را انتخاب کند و پس از آن بقیه کارت‌ها (۴-۴ در ۲ و ۴ نفره، و ۶-۶ با ۵۱ کارت در ۳ نفره) پخش می‌شود.
            </p>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
            <h3 className="font-bold text-emerald-300 mb-1">۲. رعایت خال و بریدن</h3>
            <p className="text-slate-300">
              اولین کارت هر دست «خال زمین» است و همه باید در صورت داشتن کارت از آن خال پیروی کنند. در صورت نداشتن خال زمین می‌توانید با «حکم» ببرید یا کارت دیگری رد کنید.
            </p>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
            <h3 className="font-bold text-emerald-300 mb-1">۳. امتیازدهی، کُت و حالت‌های بازی</h3>
            <p className="text-slate-300">
              در حالت ۴ نفره و ۲ نفره، تیم یا بازیکنی که به ۷ دست برسد برنده دور است. در حالت ۳ نفره (تکی) بازی با ۱۷ دست انجام می‌شود و رسیدن به ۹ دست (یا بیشترین دست) برنده است. کُت (۲ امتیاز) و حاکم‌کُت (۳ امتیاز) در همه حالت‌ها محاسبه می‌شود.
            </p>
          </div>

          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700/60">
            <h3 className="font-bold text-emerald-300 mb-1">۴. هوش مصنوعی و بازی آنلاین</h3>
            <p className="text-slate-300">
              در سطح حرفه‌ای ربات‌ها کارت‌های بازی‌شده را می‌شمارند و یار شما هرگز روی دست برنده شما حکم نمی‌برد. همچنین می‌توانید از بخش «بازی آنلاین» اتاق بسازید و لینک دعوت برای دوستانتان بفرستید.
            </p>
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-2xl shadow-lg transition-colors cursor-pointer"
        >
          متوجه شدم
        </button>
      </div>
    </div>
  );
};
