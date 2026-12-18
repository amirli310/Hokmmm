import React, { useState } from 'react';
import { Check, Copy, Link2, LogOut, Play, Users, X } from 'lucide-react';
import { Difficulty, GameMode, OnlineRoomState, TargetScore } from '../types';

interface MultiplayerModalProps {
  connected: boolean;
  roomState: OnlineRoomState | null;
  defaultName: string;
  initialJoinCode?: string;
  errorMsg: string | null;
  onCreateRoom: (name: string, mode: GameMode, targetScore: TargetScore, difficulty: Difficulty) => void;
  onJoinRoom: (code: string, name: string) => void;
  onUpdateSettings: (mode: GameMode, targetScore: TargetScore, difficulty: Difficulty) => void;
  onStartMatch: () => void;
  onLeaveRoom: () => void;
  onClose: () => void;
}

export const MultiplayerModal: React.FC<MultiplayerModalProps> = ({
  connected,
  roomState,
  defaultName,
  initialJoinCode = '',
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onUpdateSettings,
  onStartMatch,
  onLeaveRoom,
  onClose,
}) => {
  const [name, setName] = useState(defaultName || 'بازیکن');
  const [joinCode, setJoinCode] = useState(initialJoinCode);
  const [mode, setMode] = useState<GameMode>('4p');
  const [targetScore, setTargetScore] = useState<TargetScore>(7);
  const [difficulty, setDifficulty] = useState<Difficulty>('pro');
  const [copied, setCopied] = useState(false);

  const inviteUrl = roomState
    ? `${window.location.origin}${window.location.pathname}?room=${roomState.roomCode}`
    : '';

  const handleCopyInvite = async () => {
    if (!inviteUrl) return;
    try {
      await navigator.clipboard.writeText(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored
    }
  };

  const isHost = roomState ? roomState.myPlayerId === roomState.hostId : false;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-3">
      <div className="bg-slate-900 border border-emerald-500/40 rounded-3xl p-5 sm:p-6 max-w-lg w-full shadow-2xl flex flex-col gap-4 sm:gap-5 text-right text-slate-200 max-h-[92dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5 text-emerald-400">
            <Users className="w-5 h-5" />
            <h2 className="text-lg font-bold">بازی آنلاین چندنفره</h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Real WebSocket connection indicator */}
        <div className="flex items-center justify-between text-xs bg-slate-800/60 px-3 py-2 rounded-xl border border-slate-700/60">
          <span className="text-slate-300">وضعیت اتصال سرور آنلاین:</span>
          <span className={`font-bold flex items-center gap-1.5 ${connected ? 'text-emerald-400' : 'text-amber-400'}`}>
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
            {connected ? 'متصل' : errorMsg ? 'در دسترس نیست' : 'در حال اتصال...'}
          </span>
        </div>

        {errorMsg && (
          <div className="bg-rose-950/70 border border-rose-700/60 text-rose-200 text-xs p-3 rounded-xl">
            {errorMsg}
          </div>
        )}

        {!roomState ? (
          <div className="flex flex-col gap-5">
            <div className="space-y-1.5">
              <label className="text-xs font-bold text-slate-300 block">نام شما در اتاق</label>
              <input
                type="text"
                value={name}
                maxLength={20}
                onChange={e => setName(e.target.value)}
                placeholder="نام خود را وارد کنید..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-400"
              />
            </div>

            {/* Create Room */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">ساخت اتاق جدید</h3>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: '4p', label: '۴ نفره' },
                  { id: '3p', label: '۳ نفره' },
                  { id: '2p', label: '۲ نفره' },
                ] as { id: GameMode; label: string }[]).map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMode(m.id)}
                    className={`py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      mode === m.id
                        ? 'bg-emerald-600 border-emerald-400 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { id: 1, label: '۱ امتیازی' },
                  { id: 7, label: '۷ امتیازی' },
                  { id: 13, label: '۱۳ امتیازی' },
                ] as { id: TargetScore; label: string }[]).map(t => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTargetScore(t.id)}
                    className={`py-1.5 rounded-xl text-xs font-bold border cursor-pointer ${
                      targetScore === t.id
                        ? 'bg-amber-600 border-amber-400 text-white'
                        : 'bg-slate-800 border-slate-700 text-slate-300'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                disabled={!connected}
                onClick={() => onCreateRoom(name, mode, targetScore, difficulty)}
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold rounded-xl transition-colors cursor-pointer"
              >
                ساخت اتاق و دریافت لینک دعوت
              </button>
            </div>

            {/* Join Room */}
            <div className="bg-slate-800/50 border border-slate-700 rounded-2xl p-4 space-y-3">
              <h3 className="text-sm font-bold text-white">ورود با کد اتاق</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={joinCode}
                  maxLength={6}
                  onChange={e => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="ROOM CODE"
                  className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-center font-mono tracking-widest text-white uppercase focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  disabled={!connected || joinCode.trim().length < 4}
                  onClick={() => onJoinRoom(joinCode.trim(), name)}
                  className="px-5 py-2 bg-slate-700 hover:bg-emerald-600 disabled:opacity-50 text-white text-sm font-bold rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                >
                  ورود به اتاق
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {/* Room Code & Invite Link */}
            <div className="bg-slate-800/70 border border-slate-700 rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">کد اتاق:</span>
                <span dir="ltr" className="text-xl font-mono font-extrabold tracking-widest text-amber-300">
                  {roomState.roomCode}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCopyInvite}
                className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-600 rounded-xl text-xs font-medium text-emerald-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Link2 className="w-4 h-4" />}
                <span>{copied ? 'لینک دعوت کپی شد!' : 'کپی لینک دعوت برای دوستان'}</span>
                {!copied && <Copy className="w-3.5 h-3.5 opacity-70" />}
              </button>
            </div>

            {/* Host Lobby Controls */}
            {roomState.status === 'LOBBY' && isHost && (
              <div className="bg-slate-800/40 border border-slate-700/70 rounded-2xl p-3 space-y-2">
                <div className="text-xs font-bold text-slate-300">تنظیمات اتاق (میزبان)</div>
                <div className="grid grid-cols-3 gap-2">
                  {(['4p', '3p', '2p'] as GameMode[]).map(m => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => onUpdateSettings(m, roomState.targetScore, roomState.difficulty)}
                      className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        roomState.mode === m
                          ? 'bg-emerald-600 border-emerald-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {m === '4p' ? '۴ نفره' : m === '3p' ? '۳ نفره' : '۲ نفره'}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {([1, 7, 13] as TargetScore[]).map(t => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => onUpdateSettings(roomState.mode, t, roomState.difficulty)}
                      className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                        roomState.targetScore === t
                          ? 'bg-amber-600 border-amber-400 text-white'
                          : 'bg-slate-800 border-slate-700 text-slate-300'
                      }`}
                    >
                      {t} امتیاز
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Players in room */}
            <div className="space-y-2">
              <div className="text-xs font-bold text-slate-400">
                بازیکنان حاضر ({roomState.players.filter(p => p.connected).length}/{roomState.players.length})
              </div>
              <div className="grid grid-cols-2 gap-2">
                {roomState.players.map(p => (
                  <div
                    key={p.id}
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
                      p.connected
                        ? 'bg-slate-800 border-emerald-500/40 text-white'
                        : 'bg-slate-800/40 border-slate-700/60 text-slate-400'
                    }`}
                  >
                    <span className="font-bold truncate">
                      {p.name}
                      {p.id === roomState.myPlayerId ? ' (شما)' : ''}
                    </span>
                    <span className={p.connected ? 'text-emerald-400' : 'text-slate-500'}>
                      {p.isBot ? 'ربات' : p.connected ? 'آماده' : 'خالی'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex gap-2">
              {roomState.status === 'LOBBY' && isHost && (
                <button
                  type="button"
                  onClick={onStartMatch}
                  className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>شروع بازی (تکمیل جای خالی با ربات)</span>
                </button>
              )}
              {roomState.status === 'LOBBY' && !isHost && (
                <div className="flex-1 py-3 bg-slate-800 text-amber-300 text-xs font-medium rounded-xl text-center">
                  منتظر شروع بازی توسط میزبان...
                </div>
              )}
              <button
                type="button"
                onClick={onLeaveRoom}
                className="px-4 py-3 bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 border border-rose-800/50 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>خروج</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
