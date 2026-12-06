import { randomInt } from 'node:crypto';
import type {
  Card,
  Rank,
  Suit,
  WarConfig,
  WarPhase,
  WarStateView,
} from '../shared/types.ts';

const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export interface WarEngineState {
  config: WarConfig;
  phase: WarPhase;
  roundNumber: number;
  warsCount: number;
  largestPotWon: number;
  warDepth: number;
  p1Deck: Card[];
  p2Deck: Card[];
  p1Pot: Card[];
  p2Pot: Card[];
  p1FaceDownCount: number;
  p2FaceDownCount: number;
  p1Revealed: Card | null;
  p2Revealed: Card | null;
  p1Committed: boolean;
  p2Committed: boolean;
  roundWinnerSeat: 1 | 2 | 'tie' | null;
  winnerSeat: 1 | 2 | null;
  winReason: string | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

export function shuffleCards(cards: Card[]): Card[] {
  const copy = [...cards];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export function createDeck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({
        id: `${rank}-${suit}`,
        suit,
        rank,
      });
    }
  }
  return shuffleCards(deck);
}

export function formatRank(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'A';
    case 13:
      return 'K';
    case 12:
      return 'Q';
    case 11:
      return 'J';
    default:
      return String(rank);
  }
}

export function formatSuitSymbol(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
  }
}

export function formatCardLabel(card: Card): string {
  return `${formatRank(card.rank)}${formatSuitSymbol(card.suit)}`;
}

export function createWarMatch(config: WarConfig): WarEngineState {
  const fullDeck = createDeck();
  const activePool =
    config.deckMode === 'brisk' ? fullDeck.slice(0, 26) : fullDeck;
  const half = activePool.length / 2;

  return {
    config: { ...config },
    phase: 'WAITING_FLIPS',
    roundNumber: 0,
    warsCount: 0,
    largestPotWon: 0,
    warDepth: 0,
    p1Deck: activePool.slice(0, half),
    p2Deck: activePool.slice(half),
    p1Pot: [],
    p2Pot: [],
    p1FaceDownCount: 0,
    p2FaceDownCount: 0,
    p1Revealed: null,
    p2Revealed: null,
    p1Committed: false,
    p2Committed: false,
    roundWinnerSeat: null,
    winnerSeat: null,
    winReason: null,
    lastEventText: 'Decks dealt. Both players flip a card to start Round 1.',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export interface FlipCommitResult {
  changed: boolean;
  needsRevealTimer: boolean;
}

export function commitWarFlip(
  state: WarEngineState,
  seat: 1 | 2,
  p1Name: string,
  p2Name: string
): FlipCommitResult {
  if (state.phase !== 'WAITING_FLIPS' && state.phase !== 'WAR_WAITING_FLIPS') {
    return { changed: false, needsRevealTimer: false };
  }

  if (seat === 1) {
    if (state.p1Committed) return { changed: false, needsRevealTimer: false };
    state.p1Committed = true;
  } else {
    if (state.p2Committed) return { changed: false, needsRevealTimer: false };
    state.p2Committed = true;
  }

  if (!state.p1Committed || !state.p2Committed) {
    const waitingOn = state.p1Committed ? p2Name : p1Name;
    state.lastEventText =
      state.phase === 'WAR_WAITING_FLIPS'
        ? `War stakes placed — waiting for ${waitingOn}.`
        : `Card ready — waiting for ${waitingOn} to flip.`;
    return { changed: true, needsRevealTimer: false };
  }

  // Both players have committed their action — resolve the clash!
  if (state.phase === 'WAITING_FLIPS') {
    if (state.p1Deck.length === 0 || state.p2Deck.length === 0) {
      finalizeEmptyDeckWin(state, p1Name, p2Name);
      return { changed: true, needsRevealTimer: false };
    }

    const c1 = state.p1Deck.shift()!;
    const c2 = state.p2Deck.shift()!;
    state.p1Pot.push(c1);
    state.p2Pot.push(c2);
    state.p1FaceDownCount = 0;
    state.p2FaceDownCount = 0;
    state.p1Revealed = c1;
    state.p2Revealed = c2;
    state.roundNumber += 1;

    const nextPhase = evaluateRevealedCards(state, c1, c2, p1Name, p2Name);
    return {
      changed: true,
      needsRevealTimer: nextPhase === 'REVEALED',
    };
  }

  // WAR_WAITING_FLIPS
  if (state.p1Deck.length === 0 || state.p2Deck.length === 0) {
    finalizeEmptyDeckWin(state, p1Name, p2Name);
    return { changed: true, needsRevealTimer: false };
  }

  const p1Burn = Math.min(
    state.config.warBurnCount,
    Math.max(0, state.p1Deck.length - 1)
  );
  const p2Burn = Math.min(
    state.config.warBurnCount,
    Math.max(0, state.p2Deck.length - 1)
  );

  for (let i = 0; i < p1Burn; i++) {
    state.p1Pot.push(state.p1Deck.shift()!);
  }
  for (let i = 0; i < p2Burn; i++) {
    state.p2Pot.push(state.p2Deck.shift()!);
  }

  state.p1FaceDownCount += p1Burn;
  state.p2FaceDownCount += p2Burn;

  const c1 = state.p1Deck.shift()!;
  const c2 = state.p2Deck.shift()!;
  state.p1Pot.push(c1);
  state.p2Pot.push(c2);
  state.p1Revealed = c1;
  state.p2Revealed = c2;

  const nextPhase = evaluateRevealedCards(state, c1, c2, p1Name, p2Name);
  return {
    changed: true,
    needsRevealTimer: nextPhase === 'REVEALED',
  };
}

function evaluateRevealedCards(
  state: WarEngineState,
  c1: Card,
  c2: Card,
  p1Name: string,
  p2Name: string
): WarPhase {
  const totalPot = state.p1Pot.length + state.p2Pot.length;

  if (c1.rank > c2.rank) {
    state.roundWinnerSeat = 1;
    state.phase = 'REVEALED';
    state.lastEventText = `${p1Name} wins ${totalPot} cards (${formatCardLabel(c1)} beats ${formatCardLabel(c2)}).`;
    return state.phase;
  }

  if (c2.rank > c1.rank) {
    state.roundWinnerSeat = 2;
    state.phase = 'REVEALED';
    state.lastEventText = `${p2Name} wins ${totalPot} cards (${formatCardLabel(c2)} beats ${formatCardLabel(c1)}).`;
    return state.phase;
  }

  // Equal rank -> WAR!
  if (state.p1Deck.length === 0 && state.p2Deck.length === 0) {
    // Rare simultaneous empty-deck tie: return pots shuffled so play can continue or end cleanly
    state.p1Deck.push(...shuffleCards(state.p1Pot));
    state.p2Deck.push(...shuffleCards(state.p2Pot));
    state.p1Pot = [];
    state.p2Pot = [];
    state.p1FaceDownCount = 0;
    state.p2FaceDownCount = 0;
    state.p1Revealed = null;
    state.p2Revealed = null;
    state.roundWinnerSeat = null;
    state.phase = 'WAITING_FLIPS';
    state.p1Committed = false;
    state.p2Committed = false;
    state.lastEventText = `Matched ${formatCardLabel(c1)} and ${formatCardLabel(c2)} with empty decks — pots returned to each player.`;
    return state.phase;
  }

  if (state.p1Deck.length === 0) {
    state.winnerSeat = 2;
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
    state.winReason = `${p1Name} had no cards left to answer War.`;
    state.lastEventText = `${p2Name} wins the match!`;
    return state.phase;
  }

  if (state.p2Deck.length === 0) {
    state.winnerSeat = 1;
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
    state.winReason = `${p2Name} had no cards left to answer War.`;
    state.lastEventText = `${p1Name} wins the match!`;
    return state.phase;
  }

  state.roundWinnerSeat = 'tie';
  state.warsCount += 1;
  state.warDepth += 1;
  state.phase = 'REVEALED';
  state.lastEventText = `War declared! ${formatCardLabel(c1)} ties ${formatCardLabel(c2)}.`;
  return state.phase;
}

function finalizeEmptyDeckWin(
  state: WarEngineState,
  p1Name: string,
  p2Name: string
): void {
  if (state.p1Deck.length === 0 && state.p2Deck.length === 0) {
    state.winnerSeat = 1;
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
    state.winReason = 'Both decks exhausted simultaneously.';
    state.lastEventText = 'Match complete.';
    return;
  }

  if (state.p1Deck.length === 0) {
    // Award remaining pot to P2
    state.p2Deck.push(...shuffleCards([...state.p1Pot, ...state.p2Pot]));
    state.p1Pot = [];
    state.p2Pot = [];
    state.winnerSeat = 2;
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
    state.winReason = `${p1Name} ran out of cards.`;
    state.lastEventText = `${p2Name} wins the match!`;
  } else {
    state.p1Deck.push(...shuffleCards([...state.p1Pot, ...state.p2Pot]));
    state.p1Pot = [];
    state.p2Pot = [];
    state.winnerSeat = 1;
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
    state.winReason = `${p2Name} ran out of cards.`;
    state.lastEventText = `${p1Name} wins the match!`;
  }
}

export function advanceAfterWarReveal(
  state: WarEngineState,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase !== 'REVEALED') return false;

  if (state.roundWinnerSeat === 'tie') {
    state.phase = 'WAR_WAITING_FLIPS';
    state.p1Committed = false;
    state.p2Committed = false;
    state.roundWinnerSeat = null;
    state.lastEventText = `War stakes: place up to ${state.config.warBurnCount} face-down card${state.config.warBurnCount > 1 ? 's' : ''} and 1 face-up card.`;
    return true;
  }

  const potCards = shuffleCards([...state.p1Pot, ...state.p2Pot]);
  if (potCards.length > state.largestPotWon) {
    state.largestPotWon = potCards.length;
  }

  if (state.roundWinnerSeat === 1) {
    state.p1Deck.push(...potCards);
  } else if (state.roundWinnerSeat === 2) {
    state.p2Deck.push(...potCards);
  }

  state.p1Pot = [];
  state.p2Pot = [];
  state.p1FaceDownCount = 0;
  state.p2FaceDownCount = 0;
  state.p1Revealed = null;
  state.p2Revealed = null;
  state.warDepth = 0;
  state.roundWinnerSeat = null;

  if (state.p1Deck.length === 0) {
    state.phase = 'GAME_OVER';
    state.winnerSeat = 2;
    state.endedAt = Date.now();
    state.winReason = `${p2Name} captured all ${state.p2Deck.length} cards.`;
    state.lastEventText = `${p2Name} wins the match!`;
    return true;
  }

  if (state.p2Deck.length === 0) {
    state.phase = 'GAME_OVER';
    state.winnerSeat = 1;
    state.endedAt = Date.now();
    state.winReason = `${p1Name} captured all ${state.p1Deck.length} cards.`;
    state.lastEventText = `${p1Name} wins the match!`;
    return true;
  }

  state.phase = 'WAITING_FLIPS';
  state.p1Committed = false;
  state.p2Committed = false;
  state.lastEventText = `Round ${state.roundNumber + 1} — flip your next card.`;
  return true;
}

export function toWarStateView(state: WarEngineState): WarStateView {
  return {
    phase: state.phase,
    roundNumber: state.roundNumber,
    warsCount: state.warsCount,
    largestPotWon: state.largestPotWon,
    potCount: state.p1Pot.length + state.p2Pot.length,
    warDepth: state.warDepth,
    player1DeckCount: state.p1Deck.length,
    player2DeckCount: state.p2Deck.length,
    player1Committed: state.p1Committed,
    player2Committed: state.p2Committed,
    player1Slot: {
      faceDownCount: state.p1FaceDownCount,
      revealedCard: state.p1Revealed,
    },
    player2Slot: {
      faceDownCount: state.p2FaceDownCount,
      revealedCard: state.p2Revealed,
    },
    roundWinnerSeat: state.roundWinnerSeat,
    winnerSeat: state.winnerSeat,
    winReason: state.winReason,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
