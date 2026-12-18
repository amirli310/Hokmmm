import type { Card, Suit, Rank, PlayedCard, Player, GameMode, Difficulty } from '../types.ts';

export const SUITS: {
  id: Suit;
  name: string;
  symbol: string;
  cardColor: string;
  badgeColor: string;
}[] = [
  { id: 'spades', name: 'پیک', symbol: '♠', cardColor: 'text-slate-900', badgeColor: 'text-slate-100' },
  { id: 'hearts', name: 'دل', symbol: '♥', cardColor: 'text-rose-600', badgeColor: 'text-rose-400' },
  { id: 'diamonds', name: 'خشت', symbol: '♦', cardColor: 'text-rose-600', badgeColor: 'text-rose-400' },
  { id: 'clubs', name: 'گشنیز', symbol: '♣', cardColor: 'text-slate-900', badgeColor: 'text-slate-100' },
];

export const RANKS: { rank: Rank; shortLabel: string; persianLabel: string }[] = [
  { rank: 2, shortLabel: '2', persianLabel: '۲' },
  { rank: 3, shortLabel: '3', persianLabel: '۳' },
  { rank: 4, shortLabel: '4', persianLabel: '۴' },
  { rank: 5, shortLabel: '5', persianLabel: '۵' },
  { rank: 6, shortLabel: '6', persianLabel: '۶' },
  { rank: 7, shortLabel: '7', persianLabel: '۷' },
  { rank: 8, shortLabel: '8', persianLabel: '۸' },
  { rank: 9, shortLabel: '9', persianLabel: '۹' },
  { rank: 10, shortLabel: '10', persianLabel: '۱۰' },
  { rank: 11, shortLabel: 'J', persianLabel: 'سرباز' },
  { rank: 12, shortLabel: 'Q', persianLabel: 'بی‌بی' },
  { rank: 13, shortLabel: 'K', persianLabel: 'شاه' },
  { rank: 14, shortLabel: 'A', persianLabel: 'آس' },
];

export function createDeck(mode: GameMode = '4p'): Card[] {
  const deck: Card[] = [];
  let id = 1;
  for (const s of SUITS) {
    for (const r of RANKS) {
      // In standard 3-player Hokm, remove 2 of clubs so 51 cards divide evenly (17 each)
      if (mode === '3p' && s.id === 'clubs' && r.rank === 2) continue;
      deck.push({
        id: `card-${id++}-${s.id}-${r.rank}`,
        suit: s.id,
        rank: r.rank,
      });
    }
  }
  return shuffleDeck(deck);
}

export function shuffleDeck(deck: Card[]): Card[] {
  const arr = [...deck];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function sortHand(hand: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = { spades: 0, hearts: 1, clubs: 2, diamonds: 3 };
  return [...hand].sort((a, b) => {
    if (suitOrder[a.suit] !== suitOrder[b.suit]) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return b.rank - a.rank;
  });
}

export function getValidMoves(hand: Card[], playedCards: PlayedCard[]): Card[] {
  if (playedCards.length === 0) {
    return hand;
  }

  const leadSuit = playedCards[0].card.suit;
  const cardsOfLeadSuit = hand.filter(c => c.suit === leadSuit);

  if (cardsOfLeadSuit.length > 0) {
    return cardsOfLeadSuit;
  }

  return hand;
}

export function evaluateTrickWinner(playedCards: PlayedCard[], trumpSuit: Suit | null): number {
  if (playedCards.length === 0) return 0;

  const leadSuit = playedCards[0].card.suit;
  let winningPlay = playedCards[0];
  let winningValue = winningPlay.card.rank;
  let isWinningTrump = winningPlay.card.suit === trumpSuit;

  for (let i = 1; i < playedCards.length; i++) {
    const play = playedCards[i];
    const isTrump = play.card.suit === trumpSuit;

    if (isTrump && !isWinningTrump) {
      winningPlay = play;
      winningValue = play.card.rank;
      isWinningTrump = true;
    } else if (isTrump && isWinningTrump) {
      if (play.card.rank > winningValue) {
        winningPlay = play;
        winningValue = play.card.rank;
      }
    } else if (!isTrump && !isWinningTrump) {
      if (play.card.suit === leadSuit && play.card.rank > winningValue) {
        winningPlay = play;
        winningValue = play.card.rank;
      }
    }
  }

  return winningPlay.playerId;
}

export function botSelectTrump(hand: Card[]): Suit {
  const suitStats: Record<Suit, { count: number; power: number; hasAce: boolean; hasKing: boolean }> = {
    spades: { count: 0, power: 0, hasAce: false, hasKing: false },
    hearts: { count: 0, power: 0, hasAce: false, hasKing: false },
    diamonds: { count: 0, power: 0, hasAce: false, hasKing: false },
    clubs: { count: 0, power: 0, hasAce: false, hasKing: false },
  };

  for (const c of hand) {
    suitStats[c.suit].count++;
    suitStats[c.suit].power += c.rank;
    if (c.rank === 14) suitStats[c.suit].hasAce = true;
    if (c.rank === 13) suitStats[c.suit].hasKing = true;
  }

  let bestSuit: Suit = 'spades';
  let bestScore = -1;

  for (const s of Object.keys(suitStats) as Suit[]) {
    const st = suitStats[s];
    const score =
      st.count * 20 +
      st.power +
      (st.hasAce ? 12 : 0) +
      (st.hasKing ? 6 : 0);
    if (score > bestScore) {
      bestScore = score;
      bestSuit = s;
    }
  }

  return bestSuit;
}

function getHighestRemainingRank(suit: Suit, playedHistory: Card[], botHand: Card[]): Rank | null {
  const seen = new Set<number>();
  for (const c of playedHistory) {
    if (c.suit === suit) seen.add(c.rank);
  }
  for (const c of botHand) {
    if (c.suit === suit) seen.add(c.rank);
  }
  for (let r = 14; r >= 2; r--) {
    if (!seen.has(r)) return r as Rank;
  }
  return null;
}

function isHighestUnplayedInSuit(card: Card, playedHistory: Card[], playedCards: PlayedCard[]): boolean {
  const higherPlayed = new Set<number>();
  for (const c of playedHistory) {
    if (c.suit === card.suit && c.rank > card.rank) higherPlayed.add(c.rank);
  }
  for (const p of playedCards) {
    if (p.card.suit === card.suit && p.card.rank > card.rank) higherPlayed.add(p.card.rank);
  }
  const neededHigher = 14 - card.rank;
  return higherPlayed.size >= neededHigher;
}

export function botChooseCard(
  bot: Player,
  playedCards: PlayedCard[],
  trumpSuit: Suit | null,
  players: Player[],
  difficulty: Difficulty = 'pro',
  playedHistory: Card[] = []
): Card {
  const validCards = getValidMoves(bot.hand, playedCards);
  if (validCards.length === 1) return validCards[0];

  const totalPlayers = players.length;
  // In 4p mode, partner is across the table; in 2p and 3p there is no partner
  const partner = totalPlayers === 4 ? players.find(p => p.team === bot.team && p.id !== bot.id) : undefined;

  // Case 1: Bot leads the trick
  if (playedCards.length === 0) {
    const nonTrumps = validCards.filter(c => c.suit !== trumpSuit);

    if (nonTrumps.length > 0) {
      if (difficulty === 'pro') {
        // Pro AI: lead any guaranteed boss card (Ace or highest remaining card of its suit)
        const bossCard = nonTrumps.find(c => isHighestUnplayedInSuit(c, playedHistory, playedCards));
        if (bossCard) return bossCard;

        // If all opponent trumps are exhausted, lead high cards safely
        if (trumpSuit) {
          const playedTrumps = playedHistory.filter(c => c.suit === trumpSuit).length;
          const botTrumps = bot.hand.filter(c => c.suit === trumpSuit).length;
          if (playedTrumps + botTrumps >= 13) {
            return [...nonTrumps].sort((a, b) => b.rank - a.rank)[0];
          }
        }
      } else {
        const aces = nonTrumps.filter(c => c.rank === 14);
        if (aces.length > 0) return aces[0];
      }

      // Check for K+Q combo
      for (const c of nonTrumps) {
        if (c.rank === 13 && nonTrumps.some(other => other.suit === c.suit && other.rank === 12)) {
          return c;
        }
      }

      // Lead lowest card from shortest non-trump suit to create voids for cutting
      const suitCounts: Partial<Record<Suit, Card[]>> = {};
      for (const c of nonTrumps) {
        if (!suitCounts[c.suit]) suitCounts[c.suit] = [];
        suitCounts[c.suit]!.push(c);
      }
      const shortestSuitCards = Object.values(suitCounts).sort((a, b) => a!.length - b!.length)[0]!;
      return [...shortestSuitCards].sort((a, b) => a.rank - b.rank)[0];
    }

    // Only trumps left
    const bossTrump = validCards.find(c => isHighestUnplayedInSuit(c, playedHistory, playedCards));
    if (bossTrump) return bossTrump;
    return [...validCards].sort((a, b) => a.rank - b.rank)[0];
  }

  // Case 2: Responding to an existing trick
  const leadSuit = playedCards[0].card.suit;
  const hasLeadSuit = validCards[0].suit === leadSuit;
  const currentWinnerId = evaluateTrickWinner(playedCards, trumpSuit);
  const isPartnerWinning = partner !== undefined && currentWinnerId === partner.id;

  // Subcase 2A: Partner is currently winning -> NEVER trump, NEVER waste high cards
  if (isPartnerWinning) {
    if (hasLeadSuit) {
      return [...validCards].sort((a, b) => a.rank - b.rank)[0];
    }
    const nonTrumps = validCards.filter(c => c.suit !== trumpSuit);
    if (nonTrumps.length > 0) {
      return [...nonTrumps].sort((a, b) => a.rank - b.rank)[0];
    }
    return [...validCards].sort((a, b) => a.rank - b.rank)[0];
  }

  // Subcase 2B: Opponents are currently winning
  const winningCards = validCards.filter(c => {
    const simulated = [...playedCards, { playerId: bot.id, card: c }];
    return evaluateTrickWinner(simulated, trumpSuit) === bot.id;
  });

  if (winningCards.length > 0) {
    const sortedWinning = [...winningCards].sort((a, b) => a.rank - b.rank);
    const isLastToPlay = playedCards.length === totalPlayers - 1;

    if (hasLeadSuit) {
      if (isLastToPlay) {
        return sortedWinning[0]; // Win with minimum card needed
      }
      if (difficulty === 'pro') {
        // Play boss card if we hold it so next opponent can't easily overtake
        const bossWinner = sortedWinning.find(c => isHighestUnplayedInSuit(c, playedHistory, playedCards));
        if (bossWinner) return bossWinner;
        // Otherwise check highest remaining opponent card
        const oppHighest = getHighestRemainingRank(leadSuit, playedHistory, bot.hand);
        if (oppHighest && sortedWinning[sortedWinning.length - 1].rank > oppHighest) {
          return sortedWinning[sortedWinning.length - 1];
        }
      } else {
        const ace = sortedWinning.find(c => c.rank === 14);
        if (ace) return ace;
      }
      return sortedWinning[0];
    } else {
      // Void in lead suit: cut with lowest winning trump!
      return sortedWinning[0];
    }
  }

  // Cannot win the trick: discard lowest non-trump (or lowest lead suit card)
  if (hasLeadSuit) {
    return [...validCards].sort((a, b) => a.rank - b.rank)[0];
  }
  const nonTrumps = validCards.filter(c => c.suit !== trumpSuit);
  if (nonTrumps.length > 0) {
    return [...nonTrumps].sort((a, b) => a.rank - b.rank)[0];
  }
  return [...validCards].sort((a, b) => a.rank - b.rank)[0];
}

export function getInitialPlayers(mode: GameMode): Player[] {
  if (mode === '2p') {
    return [
      { id: 0, name: 'شما', isBot: false, hand: [], tricksWon: 0, team: 0 },
      { id: 1, name: 'ربات حریف', isBot: true, hand: [], tricksWon: 0, team: 1 },
    ];
  }
  if (mode === '3p') {
    return [
      { id: 0, name: 'شما', isBot: false, hand: [], tricksWon: 0, team: 0 },
      { id: 1, name: 'ربات شرقی', isBot: true, hand: [], tricksWon: 0, team: 1 },
      { id: 2, name: 'ربات غربی', isBot: true, hand: [], tricksWon: 0, team: 2 },
    ];
  }
  return [
    { id: 0, name: 'شما', isBot: false, hand: [], tricksWon: 0, team: 0 },
    { id: 1, name: 'ربات شرقی', isBot: true, hand: [], tricksWon: 0, team: 1 },
    { id: 2, name: 'یار شما', isBot: true, hand: [], tricksWon: 0, team: 0 },
    { id: 3, name: 'ربات غربی', isBot: true, hand: [], tricksWon: 0, team: 1 },
  ];
}
