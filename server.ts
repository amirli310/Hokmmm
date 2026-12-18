import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import type {
  Card,
  Difficulty,
  GameMode,
  LastTrickInfo,
  OnlineRoomState,
  PlayedCard,
  Player,
  RoundResult,
  Suit,
  TargetScore,
} from './src/types.ts';
import {
  botChooseCard,
  botSelectTrump,
  createDeck,
  evaluateTrickWinner,
  getValidMoves,
  sortHand,
  SUITS,
} from './src/utils/gameLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface ServerSeat {
  id: number;
  clientId: string | null;
  name: string;
  isBot: boolean;
  connected: boolean;
  hand: Card[];
  tricksWon: number;
  team: number;
  ws: WebSocket | null;
}

interface GameRoom {
  roomCode: string;
  hostClientId: string;
  mode: GameMode;
  targetScore: TargetScore;
  difficulty: Difficulty;
  status: OnlineRoomState['status'];
  seats: ServerSeat[];
  hakemId: number;
  trumpSuit: Suit | null;
  playedCards: PlayedCard[];
  playedHistory: Card[];
  currentTurn: number;
  trickWinnerId: number | null;
  teamScores: number[];
  statusMessage: string;
  lastTrick: LastTrickInfo | null;
  aceDrawCard: { playerId: number; card: Card } | null;
  roundResult: RoundResult | null;
  matchWinner: number | null;
  timer: NodeJS.Timeout | null;
}

const rooms = new Map<string, GameRoom>();

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomCode() : code;
}

function getRequiredPlayerCount(mode: GameMode): number {
  return mode === '2p' ? 2 : mode === '3p' ? 3 : 4;
}

function getTeamForSeat(mode: GameMode, seatId: number): number {
  if (mode === '4p') return seatId % 2; // 0&2 -> team 0, 1&3 -> team 1
  return seatId; // 2p: 0/1, 3p: 0/1/2
}

function getScoreArraySize(mode: GameMode): number {
  return mode === '3p' ? 3 : 2;
}

function createEmptySeats(mode: GameMode): ServerSeat[] {
  const count = getRequiredPlayerCount(mode);
  return Array.from({ length: count }, (_, id) => ({
    id,
    clientId: null,
    name: `صندلی ${id + 1}`,
    isBot: false,
    connected: false,
    hand: [],
    tricksWon: 0,
    team: getTeamForSeat(mode, id),
    ws: null,
  }));
}

function buildStateForSeat(room: GameRoom, seatId: number): OnlineRoomState {
  const hostSeat = room.seats.find(s => s.clientId === room.hostClientId);
  const mySeat = room.seats[seatId];
  return {
    roomCode: room.roomCode,
    hostId: hostSeat ? hostSeat.id : 0,
    myPlayerId: seatId,
    mode: room.mode,
    targetScore: room.targetScore,
    difficulty: room.difficulty,
    status: room.status,
    players: room.seats.map(s => ({
      id: s.id,
      name: s.name,
      isBot: s.isBot,
      connected: s.connected || s.isBot,
      tricksWon: s.tricksWon,
      handCount: s.hand.length,
      team: s.team,
    })),
    myHand: mySeat ? mySeat.hand : [],
    hakemId: room.hakemId,
    trumpSuit: room.trumpSuit,
    playedCards: room.playedCards,
    currentTurn: room.currentTurn,
    trickWinnerId: room.trickWinnerId,
    teamScores: room.teamScores,
    statusMessage: room.statusMessage,
    lastTrick: room.lastTrick,
    aceDrawCard: room.aceDrawCard,
    roundResult: room.roundResult,
    matchWinner: room.matchWinner,
  };
}

function broadcastRoom(room: GameRoom) {
  for (const seat of room.seats) {
    if (seat.ws && seat.ws.readyState === WebSocket.OPEN) {
      seat.ws.send(
        JSON.stringify({
          type: 'ROOM_STATE',
          state: buildStateForSeat(room, seat.id),
        })
      );
    }
  }
}

function clearRoomTimer(room: GameRoom) {
  if (room.timer) {
    clearTimeout(room.timer);
    room.timer = null;
  }
}

function startDetermineHakem(room: GameRoom) {
  clearRoomTimer(room);
  const drawDeck = createDeck(room.mode);
  let idx = 0;

  room.status = 'DETERMINE_HAKEM';
  room.teamScores = Array(getScoreArraySize(room.mode)).fill(0);
  room.trumpSuit = null;
  room.playedCards = [];
  room.playedHistory = [];
  room.trickWinnerId = null;
  room.lastTrick = null;
  room.roundResult = null;
  room.matchWinner = null;
  room.aceDrawCard = null;
  room.statusMessage = 'پخش کارت برای تعیین اولین حاکم (اولین آس)...';
  for (const s of room.seats) {
    s.hand = [];
    s.tricksWon = 0;
  }
  broadcastRoom(room);

  const step = () => {
    if (idx >= drawDeck.length) {
      room.hakemId = 0;
      room.aceDrawCard = null;
      startRoundDeal(room);
      return;
    }
    const card = drawDeck[idx];
    const playerId = idx % room.seats.length;
    idx++;
    room.aceDrawCard = { playerId, card };
    if (card.rank === 14) {
      const hakemName = room.seats[playerId].name;
      room.hakemId = playerId;
      room.statusMessage = `${hakemName} آس آورد و حاکم شد!`;
      broadcastRoom(room);
      room.timer = setTimeout(() => {
        room.aceDrawCard = null;
        startRoundDeal(room);
      }, 1000);
    } else {
      broadcastRoom(room);
      room.timer = setTimeout(step, 320);
    }
  };

  room.timer = setTimeout(step, 350);
}

function startRoundDeal(room: GameRoom) {
  clearRoomTimer(room);
  const fullDeck = createDeck(room.mode);
  room.trumpSuit = null;
  room.playedCards = [];
  room.playedHistory = [];
  room.trickWinnerId = null;
  room.lastTrick = null;
  room.roundResult = null;

  for (const s of room.seats) {
    s.hand = sortHand(fullDeck.splice(0, 5));
    s.tricksWon = 0;
  }

  room.status = 'SELECT_HAKEM';
  const hakem = room.seats[room.hakemId];
  room.statusMessage = `${hakem.name} حاکم است و خال حکم را انتخاب می‌کند...`;
  broadcastRoom(room);

  // Store remaining deck transiently on closure for 5-4-4 or 5-6-6 dealing
  const dealRest = () => {
    const batchSize = room.mode === '3p' ? 6 : 4;
    for (const s of room.seats) {
      s.hand = sortHand([...s.hand, ...fullDeck.splice(0, batchSize)]);
    }
    broadcastRoom(room);
    room.timer = setTimeout(() => {
      for (const s of room.seats) {
        s.hand = sortHand([...s.hand, ...fullDeck.splice(0, batchSize)]);
      }
      room.currentTurn = room.hakemId;
      room.status = 'PLAYING';
      room.statusMessage = `نوبت ${room.seats[room.currentTurn].name}`;
      broadcastRoom(room);
      scheduleBotIfNeeded(room);
    }, 450);
  };

  (room as unknown as { _dealRest?: () => void })._dealRest = dealRest;

  if (hakem.isBot) {
    room.timer = setTimeout(() => {
      const suit = botSelectTrump(hakem.hand);
      applyTrumpSelection(room, suit);
    }, 900);
  }
}

function applyTrumpSelection(room: GameRoom, suit: Suit) {
  if (room.status !== 'SELECT_HAKEM') return;
  clearRoomTimer(room);
  room.trumpSuit = suit;
  const suitName = SUITS.find(s => s.id === suit)?.name ?? '';
  room.statusMessage = `حکم «${suitName}» انتخاب شد — پخش باقی کارت‌ها...`;
  broadcastRoom(room);

  const dealRest = (room as unknown as { _dealRest?: () => void })._dealRest;
  if (dealRest) {
    room.timer = setTimeout(dealRest, 400);
  }
}

function scheduleBotIfNeeded(room: GameRoom) {
  if (room.status !== 'PLAYING') return;
  const currentSeat = room.seats[room.currentTurn];
  if (!currentSeat || !currentSeat.isBot) return;

  clearRoomTimer(room);
  room.timer = setTimeout(() => {
    const playersAsEngine: Player[] = room.seats.map(s => ({
      id: s.id,
      name: s.name,
      isBot: s.isBot,
      hand: s.hand,
      tricksWon: s.tricksWon,
      team: s.team,
    }));
    const chosen = botChooseCard(
      playersAsEngine[currentSeat.id],
      room.playedCards,
      room.trumpSuit,
      playersAsEngine,
      room.difficulty,
      room.playedHistory
    );
    executePlayCard(room, currentSeat.id, chosen.id);
  }, 650);
}

function executePlayCard(room: GameRoom, seatId: number, cardId: string) {
  if (room.status !== 'PLAYING' || room.currentTurn !== seatId) return;
  const seat = room.seats[seatId];
  const validMoves = getValidMoves(seat.hand, room.playedCards);
  const card = validMoves.find(c => c.id === cardId);
  if (!card) return;

  clearRoomTimer(room);
  seat.hand = seat.hand.filter(c => c.id !== card.id);
  room.playedCards.push({ playerId: seatId, card });
  room.playedHistory.push(card);

  if (room.playedCards.length === room.seats.length) {
    const winnerId = evaluateTrickWinner(room.playedCards, room.trumpSuit);
    room.trickWinnerId = winnerId;
    room.status = 'TRICK_END';
    room.statusMessage = `برنده این دست: ${room.seats[winnerId].name}`;
    broadcastRoom(room);

    room.timer = setTimeout(() => resolveTrick(room), 1150);
  } else {
    room.currentTurn = (seatId + 1) % room.seats.length;
    room.statusMessage = `نوبت ${room.seats[room.currentTurn].name}`;
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  }
}

function resolveTrick(room: GameRoom) {
  if (room.status !== 'TRICK_END' || room.trickWinnerId === null) return;
  const winnerId = room.trickWinnerId;
  const winnerSeat = room.seats[winnerId];
  winnerSeat.tricksWon += 1;

  room.lastTrick = {
    cards: [...room.playedCards],
    winnerId,
    winnerName: winnerSeat.name,
    trumpSuit: room.trumpSuit,
  };
  room.playedCards = [];
  room.trickWinnerId = null;

  const scoreCount = getScoreArraySize(room.mode);
  const teamTricks = Array(scoreCount).fill(0);
  for (const s of room.seats) {
    teamTricks[s.team] += s.tricksWon;
  }

  let roundDone = false;
  let winningTeam = -1;
  let isTie = false;

  if (room.mode === '3p') {
    const totalTricks = teamTricks.reduce((a, b) => a + b, 0);
    const nineIdx = teamTricks.findIndex(t => t >= 9);
    if (nineIdx !== -1) {
      roundDone = true;
      winningTeam = nineIdx;
    } else if (totalTricks === 17) {
      roundDone = true;
      const maxT = Math.max(...teamTricks);
      const leaders = teamTricks
        .map((t, i) => ({ t, i }))
        .filter(x => x.t === maxT);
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
    const hakemTeam = room.seats[room.hakemId].team;
    let isKot = false;
    let isHakemKot = false;
    let pointsAwarded = 0;

    if (!isTie && winningTeam !== -1) {
      const someZero = teamTricks.some((t, idx) => idx !== winningTeam && t === 0);
      isHakemKot = someZero && hakemTeam !== winningTeam;
      isKot = someZero && hakemTeam === winningTeam;
      pointsAwarded = isHakemKot ? 3 : isKot ? 2 : 1;
      room.teamScores[winningTeam] += pointsAwarded;
    }

    if (isTie || hakemTeam !== winningTeam) {
      room.hakemId = (room.hakemId + 1) % room.seats.length;
    }

    const matchWinnerIdx = room.teamScores.findIndex(sc => sc >= room.targetScore);
    const matchOver = matchWinnerIdx !== -1;
    room.matchWinner = matchOver ? matchWinnerIdx : null;

    let winningLabel = 'تساوی';
    if (!isTie && winningTeam !== -1) {
      if (room.mode === '4p') {
        const names = room.seats.filter(s => s.team === winningTeam).map(s => s.name);
        winningLabel = names.join(' و ');
      } else {
        winningLabel = room.seats.find(s => s.team === winningTeam)?.name ?? '';
      }
    }

    room.roundResult = {
      winningTeam,
      winningLabel,
      teamTricks,
      pointsAwarded,
      isKot,
      isHakemKot,
      isTie,
    };
    room.status = matchOver ? 'MATCH_OVER' : 'ROUND_OVER';
    room.statusMessage = isTie ? 'دور مساوی شد!' : `پایان دور — برنده: ${winningLabel}`;
    broadcastRoom(room);
  } else {
    room.currentTurn = winnerId;
    room.status = 'PLAYING';
    room.statusMessage = `نوبت ${room.seats[winnerId].name}`;
    broadcastRoom(room);
    scheduleBotIfNeeded(room);
  }
}

async function startServer() {
  const app = express();
  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, rooms: rooms.size });
  });

  wss.on('connection', ws => {
    let boundRoomCode: string | null = null;
    let boundClientId: string | null = null;

    ws.on('message', raw => {
      try {
        const msg = JSON.parse(raw.toString());

        if (msg.type === 'CREATE_ROOM') {
          const mode: GameMode = msg.mode === '2p' || msg.mode === '3p' ? msg.mode : '4p';
          const targetScore: TargetScore = msg.targetScore === 1 || msg.targetScore === 13 ? msg.targetScore : 7;
          const difficulty: Difficulty = msg.difficulty === 'normal' ? 'normal' : 'pro';
          const clientId = String(msg.clientId || '');
          const playerName = String(msg.playerName || 'بازیکن ۱').trim().slice(0, 20) || 'بازیکن ۱';

          const roomCode = generateRoomCode();
          const seats = createEmptySeats(mode);
          seats[0].clientId = clientId;
          seats[0].name = playerName;
          seats[0].connected = true;
          seats[0].ws = ws;

          const room: GameRoom = {
            roomCode,
            hostClientId: clientId,
            mode,
            targetScore,
            difficulty,
            status: 'LOBBY',
            seats,
            hakemId: 0,
            trumpSuit: null,
            playedCards: [],
            playedHistory: [],
            currentTurn: 0,
            trickWinnerId: null,
            teamScores: Array(getScoreArraySize(mode)).fill(0),
            statusMessage: 'در انتظار پیوستن بازیکنان...',
            lastTrick: null,
            aceDrawCard: null,
            roundResult: null,
            matchWinner: null,
            timer: null,
          };

          rooms.set(roomCode, room);
          boundRoomCode = roomCode;
          boundClientId = clientId;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'JOIN_ROOM') {
          const roomCode = String(msg.roomCode || '').trim().toUpperCase();
          const clientId = String(msg.clientId || '');
          const playerName = String(msg.playerName || 'بازیکن').trim().slice(0, 20) || 'بازیکن';
          const room = rooms.get(roomCode);

          if (!room) {
            ws.send(JSON.stringify({ type: 'ERROR', message: 'اتاقی با این کد پیدا نشد.' }));
            return;
          }

          // Reconnect existing seat
          let seat = room.seats.find(s => s.clientId === clientId);
          if (!seat) {
            if (room.status !== 'LOBBY') {
              // Allow replacing a bot seat if disconnected or if empty
              seat = room.seats.find(s => !s.clientId && !s.isBot);
              if (!seat) {
                ws.send(JSON.stringify({ type: 'ERROR', message: 'بازی در این اتاق شروع شده و ظرفیت آن تکمیل است.' }));
                return;
              }
            } else {
              seat = room.seats.find(s => !s.clientId && !s.isBot);
              if (!seat) {
                ws.send(JSON.stringify({ type: 'ERROR', message: 'ظرفیت اتاق تکمیل است.' }));
                return;
              }
            }
            seat.clientId = clientId;
            seat.name = playerName;
          }

          seat.connected = true;
          seat.isBot = false;
          seat.ws = ws;
          boundRoomCode = roomCode;
          boundClientId = clientId;
          broadcastRoom(room);
          return;
        }

        const roomCode = String(msg.roomCode || boundRoomCode || '').toUpperCase();
        const clientId = String(msg.clientId || boundClientId || '');
        const room = rooms.get(roomCode);
        if (!room) return;

        const senderSeat = room.seats.find(s => s.clientId === clientId);
        if (!senderSeat) return;

        if (msg.type === 'UPDATE_ROOM_SETTINGS') {
          if (room.hostClientId !== clientId || room.status !== 'LOBBY') return;
          const nextMode: GameMode = msg.mode === '2p' || msg.mode === '3p' ? msg.mode : '4p';
          const nextTarget: TargetScore = msg.targetScore === 1 || msg.targetScore === 13 ? msg.targetScore : 7;
          const nextDiff: Difficulty = msg.difficulty === 'normal' ? 'normal' : 'pro';

          if (nextMode !== room.mode) {
            const connectedHumans = room.seats.filter(s => s.clientId && !s.isBot);
            const newSeats = createEmptySeats(nextMode);
            connectedHumans.slice(0, newSeats.length).forEach((h, idx) => {
              newSeats[idx].clientId = h.clientId;
              newSeats[idx].name = h.name;
              newSeats[idx].connected = h.connected;
              newSeats[idx].ws = h.ws;
            });
            room.seats = newSeats;
            room.mode = nextMode;
            room.teamScores = Array(getScoreArraySize(nextMode)).fill(0);
          }
          room.targetScore = nextTarget;
          room.difficulty = nextDiff;
          broadcastRoom(room);
          return;
        }

        if (msg.type === 'START_MATCH') {
          if (room.hostClientId !== clientId || room.status !== 'LOBBY') return;
          const botNames = ['ربات شرقی', 'ربات یار', 'ربات غربی'];
          let botCounter = 0;
          for (const s of room.seats) {
            if (!s.clientId) {
              s.isBot = true;
              s.connected = true;
              s.name = botNames[botCounter++] || `ربات ${s.id + 1}`;
            }
          }
          startDetermineHakem(room);
          return;
        }

        if (msg.type === 'SELECT_TRUMP') {
          if (room.status !== 'SELECT_HAKEM' || room.hakemId !== senderSeat.id) return;
          const suit = msg.suit as Suit;
          if (!['spades', 'hearts', 'diamonds', 'clubs'].includes(suit)) return;
          applyTrumpSelection(room, suit);
          return;
        }

        if (msg.type === 'PLAY_CARD') {
          executePlayCard(room, senderSeat.id, String(msg.cardId || ''));
          return;
        }

        if (msg.type === 'NEXT_ROUND') {
          if (room.status !== 'ROUND_OVER') return;
          startRoundDeal(room);
          return;
        }

        if (msg.type === 'NEW_MATCH') {
          if (room.status !== 'MATCH_OVER' || room.hostClientId !== clientId) return;
          startDetermineHakem(room);
          return;
        }

        if (msg.type === 'LEAVE_ROOM') {
          handleDisconnect(room, senderSeat, true);
          boundRoomCode = null;
          boundClientId = null;
        }
      } catch {
        // Ignore malformed packets
      }
    });

    ws.on('close', () => {
      if (!boundRoomCode || !boundClientId) return;
      const room = rooms.get(boundRoomCode);
      if (!room) return;
      const seat = room.seats.find(s => s.clientId === boundClientId);
      if (seat && seat.ws === ws) {
        handleDisconnect(room, seat, false);
      }
    });
  });

  function handleDisconnect(room: GameRoom, seat: ServerSeat, explicitLeave: boolean) {
    const leavingClientId = seat.clientId;
    seat.connected = false;
    seat.ws = null;

    if (room.status === 'LOBBY') {
      seat.clientId = null;
      seat.name = `صندلی ${seat.id + 1}`;
      if (
        room.hostClientId === leavingClientId ||
        !room.seats.some(s => s.clientId === room.hostClientId && s.connected)
      ) {
        const nextHost = room.seats.find(s => s.clientId && !s.isBot && s.connected);
        if (nextHost && nextHost.clientId) {
          room.hostClientId = nextHost.clientId;
        } else {
          clearRoomTimer(room);
          rooms.delete(room.roomCode);
          return;
        }
      }
    } else if (explicitLeave) {
      // Convert voluntarily departed player into an AI bot so game continues
      seat.isBot = true;
      seat.connected = true;
      seat.name = `${seat.name} (ربات)`;
      if (room.status === 'SELECT_HAKEM' && room.hakemId === seat.id) {
        const suit = botSelectTrump(seat.hand);
        applyTrumpSelection(room, suit);
        return;
      }
      if (room.status === 'PLAYING' && room.currentTurn === seat.id) {
        scheduleBotIfNeeded(room);
      }
    }

    const anyHumanConnected = room.seats.some(s => !s.isBot && s.connected);
    if (!anyHumanConnected && room.status === 'LOBBY') {
      clearRoomTimer(room);
      rooms.delete(room.roomCode);
      return;
    }
    broadcastRoom(room);
  }

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT) || 3000;
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Hokm server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
