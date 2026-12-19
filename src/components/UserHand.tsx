import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { Card, PlayedCard } from '../types';
import { CardView } from './CardView';
import { getValidMoves, RANKS, SUITS } from '../utils/gameLogic';

interface UserHandProps {
  hand: Card[];
  playedCards: PlayedCard[];
  isMyTurn: boolean;
  onPlayCard: (card: Card) => void;
  onSortHand: () => void;
}

interface CardPose {
  x: number;
  y: number;
  angleDeg: number;
  zIndex: number;
  centerX: number; // Relative to stage center
  centerY: number; // Relative to stage top
}

interface ArcMetrics {
  cardW: number;
  cardH: number;
  stageH: number;
  topPad: number;
  getPose: (idx: number, isHighlighted: boolean, isActive: boolean) => CardPose;
}

function computeArcMetrics(
  count: number,
  containerW: number,
  containerH: number,
  expanded: boolean
): ArcMetrics {
  const isNarrow = containerW < 520;
  const isTablet = containerW < 768;
  const isShortScreen = containerH < 520;

  const cardW = expanded
    ? isShortScreen
      ? 54
      : isNarrow
        ? 58
        : isTablet
          ? 68
          : 78
    : isShortScreen
      ? 44
      : isNarrow
        ? 48
        : isTablet
          ? 56
          : 64;

  const cardH = expanded
    ? isShortScreen
      ? 78
      : isNarrow
        ? 84
        : isTablet
          ? 98
          : 112
    : isShortScreen
      ? 62
      : isNarrow
        ? 70
        : isTablet
          ? 80
          : 92;

  const maxDeg = expanded
    ? isNarrow
      ? 54
      : isTablet
        ? 50
        : 46
    : isNarrow
      ? 24
      : 20;

  const perCardDeg = expanded ? (isNarrow ? 5.2 : 4.6) : 2.2;
  const totalDeg =
    count <= 1 ? 0 : Math.min(Math.max((count - 1) * perCardDeg, expanded ? 10 : 5), maxDeg);
  const halfRad = ((totalDeg / 2) * Math.PI) / 180;

  const sidePad = expanded ? (isNarrow ? 10 : 18) : 10;
  const cornerReach = (cardW / 2) * Math.cos(halfRad) + cardH * Math.sin(halfRad);
  const maxAllowedSpan = Math.max(0, 2 * (containerW / 2 - sidePad - cornerReach));
  const desiredSpan = expanded
    ? count * (isNarrow ? 44 : 68)
    : count * (isNarrow ? 26 : 42);
  const maxSpan = Math.min(maxAllowedSpan, desiredSpan, expanded ? 860 : 660);

  const radius =
    count <= 1 || halfRad === 0 || maxSpan <= 0 ? 1000 : maxSpan / 2 / Math.sin(halfRad);
  const edgeDrop = count <= 1 ? 0 : radius * (1 - Math.cos(halfRad));

  const topPad = expanded ? (isShortScreen ? 22 : 34) : 8;
  const bottomPad = expanded ? (isShortScreen ? 10 : 16) : 6;
  const stageH = Math.ceil(cardH + edgeDrop + topPad + bottomPad);

  return {
    cardW,
    cardH,
    stageH,
    topPad,
    getPose: (idx, isHighlighted, isActive) => {
      if (count <= 1) {
        return {
          x: 0,
          y: isActive ? -24 : isHighlighted ? -6 : 0,
          angleDeg: 0,
          zIndex: isActive ? 60 : 1,
          centerX: 0,
          centerY: topPad + cardH / 2,
        };
      }
      const t = (idx / (count - 1)) * 2 - 1;
      const angleDeg = t * (totalDeg / 2);
      const angleRad = (angleDeg * Math.PI) / 180;
      const x = radius * Math.sin(angleRad);
      const baseDrop = radius * (1 - Math.cos(angleRad));
      const lift = isActive ? -28 : isHighlighted ? (expanded ? -9 : -5) : 0;

      // Approximate rotated card center for accurate swipe hit-testing
      const centerOffsetX = (cardH / 2) * Math.sin(angleRad);
      const centerOffsetY = cardH - (cardH / 2) * Math.cos(angleRad);

      return {
        x,
        y: baseDrop + lift,
        angleDeg,
        zIndex: isActive ? 60 : idx + 1,
        centerX: x + centerOffsetX,
        centerY: topPad + baseDrop + centerOffsetY,
      };
    },
  };
}

function formatCardPersian(card: Card): { label: string; colorClass: string } {
  const suitObj = SUITS.find(s => s.id === card.suit)!;
  const rankObj = RANKS.find(r => r.rank === card.rank)!;
  return {
    label: `${rankObj.persianLabel} ${suitObj.name} ${suitObj.symbol}`,
    colorClass: suitObj.badgeColor,
  };
}

function vibrateTick() {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(8);
    }
  } catch {
    // Ignore unsupported devices
  }
}

export const UserHand: React.FC<UserHandProps> = ({
  hand,
  playedCards,
  isMyTurn,
  onPlayCard,
  onSortHand,
}) => {
  const dockRef = useRef<HTMLDivElement | null>(null);
  const fanStageRef = useRef<HTMLDivElement | null>(null);

  const [dockWidth, setDockWidth] = useState<number>(
    typeof window !== 'undefined' ? Math.min(window.innerWidth - 32, 960) : 800
  );
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== 'undefined' ? window.innerWidth : 1024,
    h: typeof window !== 'undefined' ? window.innerHeight : 768,
  });

  const [isFanned, setIsFanned] = useState<boolean>(false);
  const [activeCardId, setActiveCardId] = useState<string | null>(null);
  const [isSwiping, setIsSwiping] = useState<boolean>(false);

  const pointerStartRef = useRef<{ x: number; y: number; cardId: string | null } | null>(null);
  const movedEnoughRef = useRef<boolean>(false);
  const activeIdRef = useRef<string | null>(null);
  const prevCanPlayRef = useRef<boolean>(false);

  useEffect(() => {
    const el = dockRef.current;
    const update = () => {
      setViewport({ w: window.innerWidth, h: window.innerHeight });
      if (el) setDockWidth(el.clientWidth);
    };
    update();

    let ro: ResizeObserver | undefined;
    if (el && typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(update);
      ro.observe(el);
    }
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, []);

  useEffect(() => {
    if (hand.length === 0) {
      setIsFanned(false);
      setActiveCardId(null);
      activeIdRef.current = null;
      setIsSwiping(false);
    }
  }, [hand.length]);

  useEffect(() => {
    const canPlayNow = isMyTurn && hand.length > 0;
    if (canPlayNow && !prevCanPlayRef.current) {
      setIsFanned(true);
      setActiveCardId(null);
      activeIdRef.current = null;
      setIsSwiping(false);
      pointerStartRef.current = null;
    }
    prevCanPlayRef.current = canPlayNow;
  }, [isMyTurn, hand.length]);

  useEffect(() => {
    if (!isFanned) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsFanned(false);
        setActiveCardId(null);
        activeIdRef.current = null;
        setIsSwiping(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFanned]);

  const validMoves = isMyTurn ? getValidMoves(hand, playedCards) : [];
  const validCardIds = new Set(validMoves.map(c => c.id));

  const leadSuitObj =
    playedCards.length > 0 ? SUITS.find(s => s.id === playedCards[0].card.suit) : null;

  const mustFollowLeadSuit =
    isMyTurn && leadSuitObj && hand.some(c => c.suit === leadSuitObj.id);

  const compactMetrics = computeArcMetrics(hand.length, dockWidth, viewport.h, false);
  const fanMetrics = computeArcMetrics(
    hand.length,
    Math.min(viewport.w - 12, 1020),
    viewport.h,
    true
  );

  const setActiveWithHaptic = (nextId: string | null) => {
    if (activeIdRef.current !== nextId) {
      activeIdRef.current = nextId;
      setActiveCardId(nextId);
      if (nextId) vibrateTick();
    }
  };

  // Find closest card along the circular arc under pointer (clientX, clientY)
  const findCardAtPoint = (clientX: number, clientY: number): string | null => {
    const stage = fanStageRef.current;
    if (!stage || hand.length === 0) return null;
    const rect = stage.getBoundingClientRect();

    // If finger drags way above or below the arc stage, cancel selection safely
    if (clientY < rect.top - 70 || clientY > rect.bottom + 40) return null;
    if (clientX < rect.left - 32 || clientX > rect.right + 32) return null;

    const relX = clientX - (rect.left + rect.width / 2);
    const relY = clientY - rect.top;

    let bestId: string | null = null;
    let bestScore = Infinity;

    for (let i = 0; i < hand.length; i++) {
      const card = hand[i];
      const pose = fanMetrics.getPose(i, false, false);
      const dx = Math.abs(relX - pose.centerX);
      const dy = Math.abs(relY - pose.centerY);
      // Prioritize horizontal arc position so sliding left-right selects each card sequentially
      const score = dx + dy * 0.28;
      if (score < bestScore) {
        bestScore = score;
        bestId = card.id;
      }
    }

    return bestId;
  };

  const handleOpenFan = () => {
    if (hand.length === 0) return;
    setIsFanned(true);
    setActiveWithHaptic(null);
  };

  const handleCloseFan = () => {
    setIsFanned(false);
    setActiveWithHaptic(null);
    setIsSwiping(false);
    pointerStartRef.current = null;
  };

  const playIfValid = (cardId: string | null) => {
    if (!cardId || !isMyTurn || !validCardIds.has(cardId)) return false;
    const targetCard = hand.find(c => c.id === cardId);
    if (!targetCard) return false;
    onPlayCard(targetCard);
    setIsFanned(false);
    setActiveWithHaptic(null);
    setIsSwiping(false);
    return true;
  };

  // Pointer handlers on the expanded curved arc (supports both quick tap AND swipe-drag-release!)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.stopPropagation();
    const hitId = findCardAtPoint(e.clientX, e.clientY);
    pointerStartRef.current = { x: e.clientX, y: e.clientY, cardId: hitId };
    movedEnoughRef.current = false;
    setIsSwiping(true);
    setActiveWithHaptic(hitId);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors
    }
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSwiping) {
      // Desktop hover preview without pressing down
      if (e.pointerType === 'mouse') {
        const hitId = findCardAtPoint(e.clientX, e.clientY);
        setActiveWithHaptic(hitId);
      }
      return;
    }

    const start = pointerStartRef.current;
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
      movedEnoughRef.current = true;
    }
    const hitId = findCardAtPoint(e.clientX, e.clientY);
    setActiveWithHaptic(hitId);
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isSwiping) return;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    const hitId = findCardAtPoint(e.clientX, e.clientY) ?? (movedEnoughRef.current ? activeIdRef.current : pointerStartRef.current?.cardId ?? null);

    setIsSwiping(false);
    pointerStartRef.current = null;

    // On valid card release (either direct tap OR swipe release), immediately play it!
    if (hitId && isMyTurn && validCardIds.has(hitId)) {
      playIfValid(hitId);
    } else if (e.pointerType !== 'mouse') {
      // Keep selection preview visible for a moment or clear on invalid release
      setActiveWithHaptic(null);
    }
  };

  const handleStagePointerCancel = () => {
    setIsSwiping(false);
    pointerStartRef.current = null;
    setActiveWithHaptic(null);
  };

  const activeCardObj = activeCardId ? hand.find(c => c.id === activeCardId) ?? null : null;
  const activeCardInfo = activeCardObj ? formatCardPersian(activeCardObj) : null;
  const activeCardIsValid = activeCardObj ? isMyTurn && validCardIds.has(activeCardObj.id) : false;

  const turnHint = isMyTurn
    ? mustFollowLeadSuit
      ? `خال ${leadSuitObj!.name} (${leadSuitObj!.symbol}) الزامی است`
      : 'انگشت را روی کمان بکشید یا روی کارت بزنید'
    : 'منتظر نوبت...';

  return (
    <>
      {/* Compact resting curved bow at bottom (safe-area aware for iPhone/Android) */}
      <div className="w-full shrink-0 max-w-5xl bg-slate-900/90 backdrop-blur rounded-2xl px-2.5 sm:px-4 pt-1.5 sm:pt-2 pb-[max(0.4rem,env(safe-area-inset-bottom))] shadow-xl border border-slate-700 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="text-[11px] sm:text-sm font-bold text-white whitespace-nowrap">
              دست شما ({hand.length})
            </span>
            {isMyTurn ? (
              <span className="bg-emerald-500/20 text-emerald-300 text-[10px] sm:text-xs px-2 py-0.5 rounded-full border border-emerald-500/40 truncate">
                {mustFollowLeadSuit
                  ? `خال ${leadSuitObj!.name} (${leadSuitObj!.symbol})`
                  : 'نوبت شماست'}
              </span>
            ) : (
              <span className="text-slate-400 text-[10px] sm:text-xs truncate">
                منتظر نوبت
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {hand.length > 0 && (
              <button
                type="button"
                onClick={isFanned ? handleCloseFan : handleOpenFan}
                className="min-h-[30px] text-[10.5px] sm:text-xs bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 px-2 sm:px-2.5 py-1 rounded-lg border border-emerald-500/40 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1 active:scale-95"
              >
                {isFanned ? (
                  <>
                    <ChevronDown className="w-3.5 h-3.5" />
                    <span>بستن</span>
                  </>
                ) : (
                  <>
                    <ChevronUp className="w-3.5 h-3.5" />
                    <span>کمان کارت</span>
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={onSortHand}
              className="min-h-[30px] text-[10.5px] sm:text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-2 sm:px-2.5 py-1 rounded-lg border border-slate-600 transition-colors cursor-pointer whitespace-nowrap active:scale-95"
            >
              مرتب‌سازی
            </button>
          </div>
        </div>

        <div
          ref={dockRef}
          dir="ltr"
          role={hand.length > 0 ? 'button' : undefined}
          tabIndex={hand.length > 0 ? 0 : -1}
          aria-label="باز کردن کمان کارت‌های دست"
          onClick={handleOpenFan}
          onKeyDown={e => {
            if ((e.key === 'Enter' || e.key === ' ') && hand.length > 0) {
              e.preventDefault();
              handleOpenFan();
            }
          }}
          style={{ height: `${compactMetrics.stageH}px` }}
          className={`relative w-full overflow-hidden flex items-center justify-center ${
            hand.length > 0 ? 'cursor-pointer' : ''
          }`}
        >
          {hand.length === 0 ? (
            <div className="text-slate-400 text-xs sm:text-sm">کارتی در دست نمانده است</div>
          ) : (
            <div
              className={`relative w-full h-full transition-opacity duration-150 ${
                isFanned ? 'opacity-15 pointer-events-none' : 'opacity-100'
              }`}
            >
              {hand.map((card, idx) => {
                const isValid = isMyTurn && validCardIds.has(card.id);
                const isBlocked = isMyTurn && !isValid;
                const pose = compactMetrics.getPose(idx, isValid, false);

                return (
                  <div
                    key={card.id}
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: `${compactMetrics.topPad}px`,
                      width: `${compactMetrics.cardW}px`,
                      height: `${compactMetrics.cardH}px`,
                      marginLeft: `${-compactMetrics.cardW / 2}px`,
                      transformOrigin: '50% 100%',
                      transform: `translate3d(${pose.x}px, ${pose.y}px, 0) rotate(${pose.angleDeg}deg)`,
                      zIndex: pose.zIndex,
                      transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
                    }}
                    className="pointer-events-none"
                  >
                    <CardView
                      card={card}
                      faceUp={true}
                      size="md"
                      disabled={isBlocked}
                      highlight={isValid}
                      disableHoverLift={true}
                      style={{
                        width: `${compactMetrics.cardW}px`,
                        height: `${compactMetrics.cardH}px`,
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Expanded circular bow / arc fan with swipe-to-select & release-to-play */}
      {isFanned && hand.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex flex-col justify-end items-center pb-[env(safe-area-inset-bottom)]"
          onClick={handleCloseFan}
        >
          {/* Transparent click-outside layer (no blur so the table stays sharp) */}
          <div className="absolute inset-0 bg-transparent" />

          {/* Live selected card preview while swiping or hovering */}
          <div
            onClick={e => e.stopPropagation()}
            className="relative z-10 mb-2 flex flex-col items-center gap-1.5 px-3"
          >
            {activeCardInfo && (
              <div
                className={`px-4 py-1.5 rounded-2xl border shadow-2xl backdrop-blur-md flex items-center gap-2 text-sm sm:text-base font-bold transition-colors ${
                  !isMyTurn
                    ? 'bg-slate-900/95 border-slate-600 text-white'
                    : activeCardIsValid
                      ? 'bg-emerald-950/95 border-emerald-400 text-white'
                      : 'bg-rose-950/95 border-rose-500/70 text-rose-100'
                }`}
              >
                <span className={activeCardInfo.colorClass}>{activeCardInfo.label}</span>
                {isMyTurn && (
                  <span className="text-[11px] font-medium text-slate-300 border-r border-white/15 pr-2">
                    {activeCardIsValid ? 'رها کنید تا بازی شود' : 'غیرمجاز'}
                  </span>
                )}
              </div>
            )}

            <div className="flex items-center gap-2 bg-slate-900/95 border border-emerald-500/40 px-3 py-1.5 rounded-2xl shadow-xl">
              <span
                className={`text-[11px] sm:text-xs font-bold ${
                  isMyTurn ? 'text-emerald-300' : 'text-slate-200'
                }`}
              >
                {turnHint}
              </span>
              <button
                type="button"
                onClick={handleCloseFan}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors cursor-pointer"
                title="بستن کمان"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Interactive curved arc stage (touch-none disables page scroll during swipe) */}
          <div
            ref={fanStageRef}
            dir="ltr"
            onClick={e => e.stopPropagation()}
            onPointerDown={handleStagePointerDown}
            onPointerMove={handleStagePointerMove}
            onPointerUp={handleStagePointerUp}
            onPointerCancel={handleStagePointerCancel}
            onPointerLeave={() => {
              if (!isSwiping) setActiveWithHaptic(null);
            }}
            style={{ height: `${fanMetrics.stageH}px` }}
            className="relative z-10 w-full max-w-[1040px] px-1.5 select-none touch-none cursor-grab active:cursor-grabbing"
          >
            {hand.map((card, idx) => {
              const isValid = isMyTurn && validCardIds.has(card.id);
              const isBlocked = isMyTurn && !isValid;
              const isActive = activeCardId === card.id;
              const pose = fanMetrics.getPose(idx, isValid, isActive);

              return (
                <div
                  key={card.id}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: `${fanMetrics.topPad}px`,
                    width: `${fanMetrics.cardW}px`,
                    height: `${fanMetrics.cardH}px`,
                    marginLeft: `${-fanMetrics.cardW / 2}px`,
                    transformOrigin: '50% 100%',
                    transform: `translate3d(${pose.x}px, ${pose.y}px, 0) rotate(${pose.angleDeg}deg) ${
                      isActive ? 'scale(1.12)' : 'scale(1)'
                    }`,
                    zIndex: pose.zIndex,
                    transition: isSwiping
                      ? 'transform 90ms cubic-bezier(0.16, 1, 0.3, 1)'
                      : 'transform 200ms cubic-bezier(0.16, 1, 0.3, 1)',
                  }}
                  className="pointer-events-none"
                >
                  <CardView
                    card={card}
                    faceUp={true}
                    size="md"
                    disabled={isBlocked}
                    highlight={isValid}
                    winnerGlow={isActive && isValid}
                    disableHoverLift={true}
                    style={{
                      width: `${fanMetrics.cardW}px`,
                      height: `${fanMetrics.cardH}px`,
                    }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </>
  );
};
