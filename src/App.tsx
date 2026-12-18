/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card,
  Difficulty,
  GameMode,
  GamePhase,
  GameStats,
  LastTrickInfo,
  OnlineRoomState,
  PlayedCard,
  Player,
  RoundResult,
  Suit,
  TargetScore,
} from './types';
import {
  botChooseCard,
  botSelectTrump,
  createDeck,
  evaluateTrickWinner,
  getInitialPlayers,
  getValidMoves,
  sortHand,
  SUITS,
} from './utils/gameLogic';
import { soundManager } from './utils/sound';
import {
  DEFAULT_STATS,
  getOrCreateClientId,
  loadPreferences,
  loadStats,
  savePreferences,
  saveStats,
  UserPreferences,
} from './utils/storage';
import { Header } from './components/Header';
import { Table, TableSeatDisplay } from './components/Table';
import { UserHand } from './components/UserHand';
import { TrumpSelectorModal } from './components/TrumpSelectorModal';
import { RoundOverModal } from './components/RoundOverModal';
import { RulesModal } from './components/RulesModal';
import { LastTrickModal } from './components/LastTrickModal';
import { StatsModal } from './components/StatsModal';
import { SettingsModal } from './components/SettingsModal';
import { MultiplayerModal } from './components/MultiplayerModal';

function getScoreArraySize(mode: GameMode): number {
  return mode === '3p' ? 3 : 2;
}

export default function App() {
  const [prefs, setPrefs] = useState<UserPreferences>(() => loadPreferences());
  const [stats, setStats] = useState<GameStats>(() => loadStats());

  // Modals
  const [showRules, setShowRules] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showLastTrick, setShowLastTrick] = useState(false);
  const [showMultiplayer, setShowMultiplayer] = useState(false);

  // Offline game state
  const [phase, setPhase] = useState<GamePhase>('DETERMINE_HAKEM');
  const [players, setPlayers] = useState<Player[]>(() => getInitialPlayers(prefs.mode));
  const [hakemId, setHakemId] = useState<number>(0);
  const [trumpSuit, setTrumpSuit] = useState<Suit | null>(null);
  const [playedCards, setPlayedCards] = useState<PlayedCard[]>([]);
  const [playedHistory, setPlayedHistory] = useState<Card[]>([]);
  const [currentTurn, setCurrentTurn] = useState<number>(0);
  const [trickWinnerId, setTrickWinnerId] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('در حال قرعه‌کشی تعیین حاکم...');
  const [teamScores, setTeamScores] = useState<number[]>(() =>
    Array(getScoreArraySize(prefs.mode)).fill(0)
  );
  const [lastTrick, setLastTrick] = useState<LastTrickInfo | null>(null);
  const [lastRoundResult, setLastRoundResult] = useState<RoundResult | null>(null);
  const [matchWinnerTeam, setMatchWinnerTeam] = useState<number | null>(null);

  const [aceDrawCard, setAceDrawCard] = useState<{ playerId: number; card: Card } | null>(null);
  const aceDrawDeckRef = useRef<Card[]>([]);
  const aceDrawIndexRef = useRef<number>(0);
  const remainingDeckRef = useRef<Card[]>([]);

  // Online Multiplayer WebSocket state
  const [wsConnected, setWsConnected] = useState(false);
  const [roomState, setRoomState] = useState<OnlineRoomState | null>(null);
  const [mpError, setMpError] = useState<string | null>(null);
  const [initialRoomCode, setInitialRoomCode] = useState<string>('');
  const wsRef = useRef<WebSocket | null>(null);
  const clientIdRef = useRef<string>(getOrCreateClientId());
  const prevOnlineStatusRef = useRef<string | null>(null);

  // Sync sound setting on mount
  useEffect(() => {
    soundManager.setEnabled(prefs.soundEnabled);
  }, [prefs.soundEnabled]);

  // Check ?room=CODE in URL on initial mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get('room');
    if (code) {
      setInitialRoomCode(code.toUpperCase());
      setShowMultiplayer(true);
    }
  }, []);

  // Connect WebSocket when multiplayer modal is opened or while in a room
  useEffect(() => {
    if (!showMultiplayer && !roomState) return;
    // GitHub Pages is static hosting and cannot run this app's WebSocket server.
    if (window.location.hostname.endsWith('github.io')) {
      setWsConnected(false);
      setMpError('بازی آنلاین در نسخه GitHub Pages فعال نیست؛ برای بازی آنلاین به سرور Node.js نیاز است.');
      return;
    }
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    wsRef.current = ws;

    ws.onopen = () => {
      setWsConnected(true);
      setMpError(null);
      if (roomState?.roomCode) {
        ws.send(
          JSON.stringify({
            type: 'JOIN_ROOM',
            roomCode: roomState.roomCode,
            clientId: clientIdRef.current,
            playerName: prefs.playerName,
          })
        );
      }
    };

    ws.onmessage = event => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'ERROR') {
          setMpError(data.message);
        } else if (data.type === 'ROOM_STATE') {
          const nextState: OnlineRoomState = data.state;
          setRoomState(nextState);
          setMpError(null);

          // Automatically close lobby modal when game starts
          if (prevOnlineStatusRef.current === 'LOBBY' && nextState.status !== 'LOBBY') {
            setShowMultiplayer(false);
          }
          if (prevOnlineStatusRef.current !== nextState.status) {
            if (nextState.status === 'TRICK_END') {
              soundManager.playWinTrick();
              const myTeam = nextState.players.find(p => p.id === nextState.myPlayerId)?.team ?? 0;
              const winTeam = nextState.players.find(p => p.id === nextState.trickWinnerId)?.team ?? -1;
              if (winTeam === myTeam) {
                updateStats(s => ({ ...s, tricksWon: s.tricksWon + 1 }));
              }
            } else if (nextState.status === 'PLAYING' && prevOnlineStatusRef.current === 'SELECT_HAKEM') {
              soundManager.playCardFlip();
            } else if (
              (nextState.status === 'ROUND_OVER' || nextState.status === 'MATCH_OVER') &&
              nextState.roundResult
            ) {
              const myTeam = nextState.players.find(p => p.id === nextState.myPlayerId)?.team ?? 0;
              const res = nextState.roundResult;
              const matchOver = nextState.status === 'MATCH_OVER';
              updateStats(s => ({
                ...s,
                roundsWon: res.winningTeam === myTeam ? s.roundsWon + 1 : s.roundsWon,
                kotsDealt: res.winningTeam === myTeam && res.isKot ? s.kotsDealt + 1 : s.kotsDealt,
                hakemKotsDealt:
                  res.winningTeam === myTeam && res.isHakemKot ? s.hakemKotsDealt + 1 : s.hakemKotsDealt,
                gamesPlayed: matchOver ? s.gamesPlayed + 1 : s.gamesPlayed,
                wins: matchOver && nextState.matchWinner === myTeam ? s.wins + 1 : s.wins,
                losses: matchOver && nextState.matchWinner !== myTeam ? s.losses + 1 : s.losses,
              }));
            }
          }
          prevOnlineStatusRef.current = nextState.status;
        }
      } catch {
        // Ignore parse errors
      }
    };

    ws.onclose = () => {
      setWsConnected(false);
      wsRef.current = null;
    };

    return () => {
      // Keep connection alive while in room; only close on unmount if not in room
    };
  }, [showMultiplayer, roomState, prefs.playerName]);

  const sendWs = (payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ ...payload, clientId: clientIdRef.current }));
    }
  };

  const updateStats = useCallback((updater: (prev: GameStats) => GameStats) => {
    setStats(prev => {
      const next = updater(prev);
      saveStats(next);
      return next;
    });
  }, []);

  // Start offline match
  const startOfflineMatch = useCallback(
    (overrideMode?: GameMode) => {
      const activeMode = overrideMode ?? prefs.mode;
      const basePlayers = getInitialPlayers(activeMode);
      const drawDeck = createDeck(activeMode);
      aceDrawDeckRef.current = drawDeck;
      aceDrawIndexRef.current = 0;

      setPlayers(basePlayers);
      setTeamScores(Array(getScoreArraySize(activeMode)).fill(0));
      setMatchWinnerTeam(null);
      setLastRoundResult(null);
      setLastTrick(null);
      setTrumpSuit(null);
      setPlayedCards([]);
      setPlayedHistory([]);
      setTrickWinnerId(null);
      setAceDrawCard(null);
      setStatusMessage('پخش کارت برای تعیین اولین حاکم (اولین آس)...');
      setPhase('DETERMINE_HAKEM');
    },
    [prefs.mode]
  );

  // Boot offline match on mount
  useEffect(() => {
    startOfflineMatch();
  }, [startOfflineMatch]);

  const isOnline = roomState !== null && roomState.status !== 'LOBBY';

  // Offline Phase: DETERMINE_HAKEM
  useEffect(() => {
    if (isOnline || phase !== 'DETERMINE_HAKEM') return;

    if (aceDrawCard && aceDrawCard.card.rank === 14) {
      const timer = setTimeout(() => {
        setAceDrawCard(null);
        setPhase('DEAL_5');
      }, 950);
      return () => clearTimeout(timer);
    }

    const timer = setTimeout(() => {
      const idx = aceDrawIndexRef.current;
      const deck = aceDrawDeckRef.current;

      if (idx >= deck.length) {
        setHakemId(0);
        setPhase('DEAL_5');
        return;
      }

      const drawnCard = deck[idx];
      const playerId = idx % players.length;
      aceDrawIndexRef.current = idx + 1;

      soundManager.playCardFlip();
      setAceDrawCard({ playerId, card: drawnCard });

      if (drawnCard.rank === 14) {
        const chosenHakemName = players.find(p => p.id === playerId)?.name ?? '';
        setHakemId(playerId);
        setStatusMessage(`${chosenHakemName} آس آورد و حاکم شد!`);
      }
    }, prefs.botSpeed === 'fast' ? 180 : 300);

    return () => clearTimeout(timer);
  }, [isOnline, phase, aceDrawCard, players, prefs.botSpeed]);

  // Offline Phase: DEAL_5
  useEffect(() => {
    if (isOnline || phase !== 'DEAL_5') return;

    const fullDeck = createDeck(prefs.mode);
    const dealtHands: Card[][] = players.map(() => sortHand(fullDeck.splice(0, 5)));
    remainingDeckRef.current = fullDeck;

    soundManager.playCardFlip();
    setPlayers(prev =>
      prev.map((p, idx) => ({
        ...p,
        hand: dealtHands[idx],
        tricksWon: 0,
      }))
    );
    setTrumpSuit(null);
    setPlayedCards([]);
    setPlayedHistory([]);
    setTrickWinnerId(null);
    setLastTrick(null);

    const hakemName = players.find(p => p.id === hakemId)?.name ?? '';
    setStatusMessage(
      hakemId === 0
        ? 'شما حاکم هستید — خال حکم را انتخاب کنید'
        : `${hakemName} در حال انتخاب حکم است...`
    );
    setPhase('SELECT_HAKEM');
  }, [isOnline, phase, hakemId, players.length, prefs.mode]);

  // Offline Phase: SELECT_HAKEM (Bot)
  useEffect(() => {
    if (isOnline || phase !== 'SELECT_HAKEM' || hakemId === 0) return;

    const hakem = players.find(p => p.id === hakemId);
    if (!hakem || hakem.hand.length === 0) return;

    const timer = setTimeout(() => {
      const chosenTrump = botSelectTrump(hakem.hand);
      const suitName = SUITS.find(s => s.id === chosenTrump)?.name ?? '';
      setTrumpSuit(chosenTrump);
      soundManager.playCardFlip();
      setStatusMessage(`${hakem.name} حکم را «${suitName}» انتخاب کرد — پخش کارت‌ها...`);
      setPhase('DEAL_4_1');
    }, prefs.botSpeed === 'fast' ? 400 : 850);

    return () => clearTimeout(timer);
  }, [isOnline, phase, hakemId, players, prefs.botSpeed]);

  // Offline Phase: DEAL_4_1 (4 cards in 2p/4p, 6 cards in 3p)
  useEffect(() => {
    if (isOnline || phase !== 'DEAL_4_1') return;

    const batchSize = prefs.mode === '3p' ? 6 : 4;
    const timer = setTimeout(() => {
      const deck = remainingDeckRef.current;
      const batch: Card[][] = players.map(() => deck.splice(0, batchSize));
      soundManager.playCardFlip();
      setPlayers(prev =>
        prev.map((p, idx) => ({
          ...p,
          hand: sortHand([...p.hand, ...batch[idx]]),
        }))
      );
      setStatusMessage(`پخش ${batchSize} کارت پایانی...`);
      setPhase('DEAL_4_2');
    }, prefs.botSpeed === 'fast' ? 220 : 400);

    return () => clearTimeout(timer);
  }, [isOnline, phase, prefs.mode, prefs.botSpeed, players.length]);

  // Offline Phase: DEAL_4_2
  useEffect(() => {
    if (isOnline || phase !== 'DEAL_4_2') return;

    const batchSize = prefs.mode === '3p' ? 6 : 4;
    const timer = setTimeout(() => {
      const deck = remainingDeckRef.current;
      const batch: Card[][] = players.map(() => deck.splice(0, batchSize));
      soundManager.playCardFlip();
      setPlayers(prev =>
        prev.map((p, idx) => ({
          ...p,
          hand: sortHand([...p.hand, ...batch[idx]]),
        }))
      );
      setCurrentTurn(hakemId);
      const hakemName = players.find(p => p.id === hakemId)?.name ?? '';
      setStatusMessage(`بازی شروع شد — نوبت ${hakemName}`);
      setPhase('PLAYING');
    }, prefs.botSpeed === 'fast' ? 220 : 400);

    return () => clearTimeout(timer);
  }, [isOnline, phase, hakemId, prefs.mode, prefs.botSpeed, players.length]);

  // Offline Phase: PLAYING (Bot turn)
  useEffect(() => {
    if (isOnline || phase !== 'PLAYING') return;
    if (playedCards.length >= players.length) return;

    const currentPlayer = players.find(p => p.id === currentTurn);
    if (!currentPlayer || !currentPlayer.isBot) return;

    const delay = prefs.botSpeed === 'fast' ? 250 : 650;
    const timer = setTimeout(() => {
      const chosenCard = botChooseCard(
        currentPlayer,
        playedCards,
        trumpSuit,
        players,
        prefs.difficulty,
        playedHistory
      );
      const nextPlayed = [...playedCards, { playerId: currentPlayer.id, card: chosenCard }];
      soundManager.playCardPlay();

      setPlayers(prev =>
        prev.map(p =>
          p.id === currentPlayer.id
            ? { ...p, hand: p.hand.filter(c => c.id !== chosenCard.id) }
            : p
        )
      );
      setPlayedCards(nextPlayed);
      setPlayedHistory(prev => [...prev, chosenCard]);

      if (nextPlayed.length === players.length) {
        const wId = evaluateTrickWinner(nextPlayed, trumpSuit);
        const wName = players.find(p => p.id === wId)?.name ?? '';
        setTrickWinnerId(wId);
        setStatusMessage(`برنده این دست: ${wName}`);
        setPhase('TRICK_END');
      } else {
        const nextTurnId = (currentTurn + 1) % players.length;
        const nextName = players.find(p => p.id === nextTurnId)?.name ?? '';
        setCurrentTurn(nextTurnId);
        setStatusMessage(`نوبت ${nextName}`);
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [isOnline, phase, currentTurn, playedCards, players, trumpSuit, prefs.botSpeed, prefs.difficulty, playedHistory]);

  // Offline Phase: TRICK_END
  useEffect(() => {
    if (isOnline || phase !== 'TRICK_END' || trickWinnerId === null) return;

    const delay = prefs.botSpeed === 'fast' ? 550 : 1100;
    const timer = setTimeout(() => {
      soundManager.playWinTrick();

      const updatedPlayers = players.map(p =>
        p.id === trickWinnerId ? { ...p, tricksWon: p.tricksWon + 1 } : p
      );

      const winnerPlayer = updatedPlayers.find(p => p.id === trickWinnerId)!;
      if (winnerPlayer.team === 0) {
        updateStats(s => ({ ...s, tricksWon: s.tricksWon + 1 }));
      }

      setLastTrick({
        cards: [...playedCards],
        winnerId: trickWinnerId,
        winnerName: winnerPlayer.name,
        trumpSuit,
      });

      const scoreCount = getScoreArraySize(prefs.mode);
      const teamTricks = Array(scoreCount).fill(0);
      for (const p of updatedPlayers) {
        teamTricks[p.team] += p.tricksWon;
      }

      setPlayers(updatedPlayers);
      setPlayedCards([]);

      let roundDone = false;
      let winningTeam = -1;
      let isTie = false;

      if (prefs.mode === '3p') {
        const totalTricks = teamTricks.reduce((a, b) => a + b, 0);
        const nineIdx = teamTricks.findIndex(t => t >= 9);
        if (nineIdx !== -1) {
          roundDone = true;
          winningTeam = nineIdx;
        } else if (totalTricks === 17) {
          roundDone = true;
          const maxT = Math.max(...teamTricks);
          const leaders = teamTricks.map((t, i) => ({ t, i })).filter(x => x.t === maxT);
          if (leaders.length === 1) {
            winningTeam = leaders[0].i;
          } else {
            isTie = true;
          }
        }
      } else {
        if (teamTricks[0] >= 7 || teamTricks[1] >= 7) {
          roundDone = true;
          winningTeam = teamTricks[0] >= 7 ? 0 : 1;
        }
      }

      if (roundDone) {
        const hakemTeam = updatedPlayers.find(p => p.id === hakemId)!.team;
        let isKot = false;
        let isHakemKot = false;
        let pointsAwarded = 0;

        if (!isTie && winningTeam !== -1) {
          const someZero = teamTricks.some((t, idx) => idx !== winningTeam && t === 0);
          isHakemKot = someZero && hakemTeam !== winningTeam;
          isKot = someZero && hakemTeam === winningTeam;
          pointsAwarded = isHakemKot ? 3 : isKot ? 2 : 1;
        }

        const nextScores = [...teamScores];
        if (!isTie && winningTeam !== -1) {
          nextScores[winningTeam] += pointsAwarded;
        }
        setTeamScores(nextScores);

        const nextHakem = isTie || hakemTeam !== winningTeam ? (hakemId + 1) % updatedPlayers.length : hakemId;
        setHakemId(nextHakem);

        const matchWinnerIdx = nextScores.findIndex(sc => sc >= prefs.targetScore);
        const matchOver = matchWinnerIdx !== -1;
        setMatchWinnerTeam(matchOver ? matchWinnerIdx : null);

        // Update stats
        updateStats(s => ({
          ...s,
          roundsWon: winningTeam === 0 ? s.roundsWon + 1 : s.roundsWon,
          kotsDealt: winningTeam === 0 && isKot ? s.kotsDealt + 1 : s.kotsDealt,
          hakemKotsDealt: winningTeam === 0 && isHakemKot ? s.hakemKotsDealt + 1 : s.hakemKotsDealt,
          gamesPlayed: matchOver ? s.gamesPlayed + 1 : s.gamesPlayed,
          wins: matchOver && matchWinnerIdx === 0 ? s.wins + 1 : s.wins,
          losses: matchOver && matchWinnerIdx !== 0 ? s.losses + 1 : s.losses,
        }));

        let winningLabel = 'تساوی';
        if (!isTie && winningTeam !== -1) {
          if (prefs.mode === '4p') winningLabel = winningTeam === 0 ? 'تیم ما (شما و یار)' : 'تیم حریف';
          else winningLabel = updatedPlayers.find(p => p.team === winningTeam)?.name ?? '';
        }

        setLastRoundResult({
          winningTeam,
          winningLabel,
          teamTricks,
          pointsAwarded,
          isKot,
          isHakemKot,
          isTie,
        });
        setTrickWinnerId(null);
        setPhase(matchOver ? 'MATCH_OVER' : 'ROUND_OVER');
      } else {
        const winnerName = updatedPlayers.find(p => p.id === trickWinnerId)?.name ?? '';
        setCurrentTurn(trickWinnerId);
        setTrickWinnerId(null);
        setStatusMessage(`نوبت ${winnerName}`);
        setPhase('PLAYING');
      }
    }, delay);

    return () => clearTimeout(timer);
  }, [isOnline, phase, trickWinnerId, players, playedCards, trumpSuit, hakemId, teamScores, prefs.mode, prefs.targetScore, prefs.botSpeed, updateStats]);

  // Unified user actions (route to WebSocket if online, else offline)
  const handleSelectTrump = (suit: Suit) => {
    if (isOnline && roomState) {
      sendWs({ type: 'SELECT_TRUMP', roomCode: roomState.roomCode, suit });
      soundManager.playCardFlip();
      return;
    }
    if (phase !== 'SELECT_HAKEM' || hakemId !== 0) return;
    const suitName = SUITS.find(s => s.id === suit)?.name ?? '';
    setTrumpSuit(suit);
    soundManager.playCardFlip();
    setStatusMessage(`حکم «${suitName}» انتخاب شد — پخش کارت‌ها...`);
    setPhase('DEAL_4_1');
  };

  const handlePlayCard = (card: Card) => {
    if (isOnline && roomState) {
      if (roomState.status !== 'PLAYING' || roomState.currentTurn !== roomState.myPlayerId) return;
      const valid = getValidMoves(roomState.myHand, roomState.playedCards);
      if (!valid.some(c => c.id === card.id)) return;
      soundManager.playCardPlay();
      sendWs({ type: 'PLAY_CARD', roomCode: roomState.roomCode, cardId: card.id });
      return;
    }

    if (phase !== 'PLAYING' || currentTurn !== 0 || playedCards.length >= players.length) return;
    const userPlayer = players.find(p => p.id === 0)!;
    const validMoves = getValidMoves(userPlayer.hand, playedCards);
    if (!validMoves.some(c => c.id === card.id)) return;

    const nextPlayed = [...playedCards, { playerId: 0, card }];
    soundManager.playCardPlay();

    setPlayers(prev =>
      prev.map(p => (p.id === 0 ? { ...p, hand: p.hand.filter(c => c.id !== card.id) } : p))
    );
    setPlayedCards(nextPlayed);
    setPlayedHistory(prev => [...prev, card]);

    if (nextPlayed.length === players.length) {
      const wId = evaluateTrickWinner(nextPlayed, trumpSuit);
      const wName = players.find(p => p.id === wId)?.name ?? '';
      setTrickWinnerId(wId);
      setStatusMessage(`برنده این دست: ${wName}`);
      setPhase('TRICK_END');
    } else {
      const nextTurnId = 1 % players.length;
      const nextName = players.find(p => p.id === nextTurnId)?.name ?? '';
      setCurrentTurn(nextTurnId);
      setStatusMessage(`نوبت ${nextName}`);
    }
  };

  const handleNextRound = () => {
    if (isOnline && roomState) {
      sendWs({ type: 'NEXT_ROUND', roomCode: roomState.roomCode });
      return;
    }
    setLastRoundResult(null);
    setPhase('DEAL_5');
  };

  const handleNewMatch = () => {
    if (isOnline && roomState) {
      sendWs({ type: 'NEW_MATCH', roomCode: roomState.roomCode });
      return;
    }
    startOfflineMatch();
  };

  // Derive active view values (Online vs Offline)
  const activeMode: GameMode = isOnline && roomState ? roomState.mode : prefs.mode;
  const activeTargetScore: TargetScore = isOnline && roomState ? roomState.targetScore : prefs.targetScore;
  const activePhase = isOnline && roomState ? roomState.status : phase;
  const activeMyId = isOnline && roomState ? roomState.myPlayerId : 0;
  const activeHakemId = isOnline && roomState ? roomState.hakemId : hakemId;
  const activeTrumpSuit = isOnline && roomState ? roomState.trumpSuit : trumpSuit;
  const activePlayedCards = isOnline && roomState ? roomState.playedCards : playedCards;
  const activeCurrentTurn = isOnline && roomState ? roomState.currentTurn : currentTurn;
  const activeTrickWinnerId = isOnline && roomState ? roomState.trickWinnerId : trickWinnerId;
  const activeStatusMessage = isOnline && roomState ? roomState.statusMessage : statusMessage;
  const activeAceDraw = isOnline && roomState ? roomState.aceDrawCard : aceDrawCard;
  const activeLastTrick = isOnline && roomState ? roomState.lastTrick : lastTrick;
  const activeRoundResult = isOnline && roomState ? roomState.roundResult : lastRoundResult;
  const activeMatchWinner = isOnline && roomState ? roomState.matchWinner : matchWinnerTeam;
  const activeTeamScores = isOnline && roomState ? roomState.teamScores : teamScores;

  const activeSeats: TableSeatDisplay[] =
    isOnline && roomState
      ? roomState.players.map(p => ({
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          handCount: p.handCount,
          team: p.team,
          connected: p.connected,
        }))
      : players.map(p => ({
          id: p.id,
          name: p.name,
          isBot: p.isBot,
          handCount: p.hand.length,
          team: p.team,
          connected: true,
        }));

  const activeMyHand = isOnline && roomState ? roomState.myHand : players[0]?.hand ?? [];
  const activeMyTeam = activeSeats.find(s => s.id === activeMyId)?.team ?? 0;

  // Scoreboard entries for Header
  const trickCounts = Array(getScoreArraySize(activeMode)).fill(0);
  if (isOnline && roomState) {
    for (const p of roomState.players) trickCounts[p.team] += p.tricksWon;
  } else {
    for (const p of players) trickCounts[p.team] += p.tricksWon;
  }

  const headerScores =
    activeMode === '3p'
      ? activeSeats.map((seat, i) => ({
          label: seat.name,
          score: activeTeamScores[i] ?? 0,
          tricks: trickCounts[i] ?? 0,
          accent: seat.id === activeMyId ? 'text-emerald-400' : 'text-amber-300',
        }))
      : activeMode === '2p'
        ? [
            {
              label: activeSeats[0]?.name ?? 'شما',
              score: activeTeamScores[0] ?? 0,
              tricks: trickCounts[0] ?? 0,
              accent: activeMyTeam === 0 ? 'text-emerald-400' : 'text-rose-400',
            },
            {
              label: activeSeats[1]?.name ?? 'حریف',
              score: activeTeamScores[1] ?? 0,
              tricks: trickCounts[1] ?? 0,
              accent: activeMyTeam === 1 ? 'text-emerald-400' : 'text-rose-400',
            },
          ]
        : [
            {
              label: activeMyTeam === 0 ? 'تیم ما' : 'تیم حریف',
              score: activeTeamScores[0] ?? 0,
              tricks: trickCounts[0] ?? 0,
              accent: activeMyTeam === 0 ? 'text-emerald-400' : 'text-rose-400',
            },
            {
              label: activeMyTeam === 1 ? 'تیم ما' : 'تیم حریف',
              score: activeTeamScores[1] ?? 0,
              tricks: trickCounts[1] ?? 0,
              accent: activeMyTeam === 1 ? 'text-emerald-400' : 'text-rose-400',
            },
          ];

  const hakemName =
    activePhase === 'DETERMINE_HAKEM'
      ? ''
      : activeSeats.find(s => s.id === activeHakemId)?.name ?? '';

  const roundScoreLabels = headerScores.map((hs, i) => ({
    label: hs.label,
    tricks: activeRoundResult?.teamTricks[i] ?? 0,
  }));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-between selection:bg-emerald-500 selection:text-white pb-4">
      <Header
        mode={activeMode}
        targetScore={activeTargetScore}
        scores={headerScores}
        trumpSuit={activeTrumpSuit}
        hakemName={hakemName}
        soundEnabled={prefs.soundEnabled}
        isOnline={isOnline}
        roomCode={roomState?.roomCode}
        onToggleSound={() => {
          const next = !prefs.soundEnabled;
          const nextPrefs = { ...prefs, soundEnabled: next };
          setPrefs(nextPrefs);
          savePreferences(nextPrefs);
          soundManager.setEnabled(next);
        }}
        onOpenRules={() => setShowRules(true)}
        onOpenStats={() => setShowStats(true)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenMultiplayer={() => setShowMultiplayer(true)}
        onResetGame={() => startOfflineMatch()}
      />

      <main className="w-full max-w-5xl flex-1 flex flex-col items-center justify-center p-3 sm:p-4 gap-4">
        <Table
          mode={activeMode}
          players={activeSeats}
          myPlayerId={activeMyId}
          playedCards={activePlayedCards}
          currentTurn={activeCurrentTurn}
          hakemId={activePhase === 'DETERMINE_HAKEM' ? null : activeHakemId}
          trumpSuit={activeTrumpSuit}
          phase={activePhase}
          statusMessage={activeStatusMessage}
          trickWinnerId={activeTrickWinnerId}
          aceDrawCard={activeAceDraw}
          tableTheme={prefs.tableTheme}
          cardBackTheme={prefs.cardBackTheme}
          lastTrick={activeLastTrick}
          onOpenLastTrick={() => setShowLastTrick(true)}
        />

        <UserHand
          hand={isOnline ? sortHand(activeMyHand) : activeMyHand}
          playedCards={activePlayedCards}
          isMyTurn={activeCurrentTurn === activeMyId && activePhase === 'PLAYING'}
          onPlayCard={handlePlayCard}
          onSortHand={() => {
            if (!isOnline) {
              setPlayers(prev =>
                prev.map(p => (p.id === 0 ? { ...p, hand: sortHand(p.hand) } : p))
              );
            }
          }}
        />
      </main>

      {activePhase === 'SELECT_HAKEM' && activeHakemId === activeMyId && (
        <TrumpSelectorModal
          initialCards={activeMyHand}
          onSelectTrump={handleSelectTrump}
        />
      )}

      {activeRoundResult && (activePhase === 'ROUND_OVER' || activePhase === 'MATCH_OVER') && (
        <RoundOverModal
          mode={activeMode}
          myTeam={activeMyTeam}
          result={activeRoundResult}
          scoreLabels={roundScoreLabels}
          isMatchOver={activePhase === 'MATCH_OVER'}
          matchWinnerTeam={activeMatchWinner}
          canControlMatch={!isOnline || roomState?.myPlayerId === roomState?.hostId}
          onNextRound={handleNextRound}
          onNewMatch={handleNewMatch}
        />
      )}

      {showLastTrick && activeLastTrick && (
        <LastTrickModal
          lastTrick={activeLastTrick}
          players={activeSeats}
          onClose={() => setShowLastTrick(false)}
        />
      )}

      {showStats && (
        <StatsModal
          stats={stats}
          onResetStats={() => {
            setStats(DEFAULT_STATS);
            saveStats(DEFAULT_STATS);
          }}
          onClose={() => setShowStats(false)}
        />
      )}

      {showSettings && (
        <SettingsModal
          prefs={prefs}
          onApply={(nextPrefs, restartNeeded) => {
            setPrefs(nextPrefs);
            savePreferences(nextPrefs);
            if (restartNeeded) {
              startOfflineMatch(nextPrefs.mode);
            }
          }}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showMultiplayer && (
        <MultiplayerModal
          connected={wsConnected}
          roomState={roomState}
          defaultName={prefs.playerName}
          initialJoinCode={initialRoomCode}
          errorMsg={mpError}
          onCreateRoom={(name, mode, targetScore, difficulty) => {
            const nextPrefs = { ...prefs, playerName: name };
            setPrefs(nextPrefs);
            savePreferences(nextPrefs);
            sendWs({ type: 'CREATE_ROOM', playerName: name, mode, targetScore, difficulty });
          }}
          onJoinRoom={(code, name) => {
            const nextPrefs = { ...prefs, playerName: name };
            setPrefs(nextPrefs);
            savePreferences(nextPrefs);
            sendWs({ type: 'JOIN_ROOM', roomCode: code, playerName: name });
          }}
          onUpdateSettings={(mode, targetScore, difficulty) => {
            if (!roomState) return;
            sendWs({
              type: 'UPDATE_ROOM_SETTINGS',
              roomCode: roomState.roomCode,
              mode,
              targetScore,
              difficulty,
            });
          }}
          onStartMatch={() => {
            if (!roomState) return;
            sendWs({ type: 'START_MATCH', roomCode: roomState.roomCode });
          }}
          onLeaveRoom={() => {
            if (roomState) {
              sendWs({ type: 'LEAVE_ROOM', roomCode: roomState.roomCode });
            }
            setRoomState(null);
            prevOnlineStatusRef.current = null;
            if (window.location.search.includes('room=')) {
              window.history.replaceState({}, '', window.location.pathname);
            }
            startOfflineMatch();
          }}
          onClose={() => setShowMultiplayer(false)}
        />
      )}

      {showRules && <RulesModal onClose={() => setShowRules(false)} />}

      <footer className="w-full text-center py-2 text-xs text-slate-500 border-t border-slate-900">
        بازی حکم ایرانی · حالت ۲، ۳ و ۴ نفره · آنلاین و آفلاین
      </footer>
    </div>
  );
}
