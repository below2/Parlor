import type { Card, CrazyEightsStateView, Suit } from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  shuffleCards,
  sortHand,
  SUITS,
  suitIcon,
} from './deckUtils.ts';

export interface CrazyEightsEngineState {
  phase: 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  hasDrawnThisTurn: boolean;
  activeSuit: Suit;
  stock: Card[];
  discard: Card[];
  hands: { 1: Card[]; 2: Card[] };
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

export function createCrazyEightsMatch(): CrazyEightsEngineState {
  const deck = createStandard52Deck();
  const h1 = sortHand(deck.slice(0, 7));
  const h2 = sortHand(deck.slice(7, 14));
  const rest = deck.slice(14);

  // Pick a non-8 starter card
  let starterIndex = rest.findIndex((c) => c.rank !== 8);
  if (starterIndex === -1) starterIndex = 0;
  const starter = rest.splice(starterIndex, 1)[0];

  return {
    phase: 'PLAYING',
    turnSeat: 1,
    hasDrawnThisTurn: false,
    activeSuit: starter.suit,
    stock: rest,
    discard: [starter],
    hands: { 1: h1, 2: h2 },
    winnerSeat: null,
    lastEventText: `Dealt 7 cards each! Starter is ${cardShortLabel(starter)}.`,
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

function replenishStockIfNeeded(state: CrazyEightsEngineState): void {
  if (state.stock.length > 0 || state.discard.length <= 1) return;
  const top = state.discard[state.discard.length - 1];
  const recycled = shuffleCards(state.discard.slice(0, -1));
  state.stock = recycled;
  state.discard = [top];
}

export function handleCrazyEightsAction(
  state: CrazyEightsEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  if (state.turnSeat !== seat) return false;

  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const hand = state.hands[seat];
  const top = state.discard[state.discard.length - 1];

  if (action === 'play') {
    const body = (payload ?? {}) as { cardId?: string; chosenSuit?: Suit };
    const idx = hand.findIndex((c) => c.id === body.cardId);
    if (idx === -1) return false;
    const card = hand[idx];

    const legal =
      card.rank === 8 ||
      card.suit === state.activeSuit ||
      card.rank === top.rank;
    if (!legal) return false;

    let nextSuit = card.suit;
    if (card.rank === 8) {
      if (body.chosenSuit && SUITS.includes(body.chosenSuit)) {
        nextSuit = body.chosenSuit;
      } else {
        return false; // must pick suit for an 8
      }
    }

    hand.splice(idx, 1);
    state.discard.push(card);
    state.activeSuit = nextSuit;
    state.hasDrawnThisTurn = false;

    if (hand.length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.lastEventText = `${actorName} played ${cardShortLabel(card)} and shed their last card!`;
      return true;
    }

    state.turnSeat = oppSeat;
    state.lastEventText =
      card.rank === 8
        ? `${actorName} dropped a Crazy 8 and hijacked the suit to ${suitIcon(nextSuit)}!`
        : `${actorName} played ${cardShortLabel(card)}.`;
    return true;
  }

  if (action === 'draw') {
    if (state.hasDrawnThisTurn) return false;
    replenishStockIfNeeded(state);
    if (state.stock.length === 0) {
      // No cards anywhere to draw: auto-pass
      state.turnSeat = oppSeat;
      state.hasDrawnThisTurn = false;
      state.lastEventText = `${actorName} had no cards to draw and passed.`;
      return true;
    }
    const drawn = state.stock.pop()!;
    state.hands[seat] = sortHand([...hand, drawn]);
    state.hasDrawnThisTurn = true;
    state.lastEventText = `${actorName} drew a card from the stock.`;
    return true;
  }

  if (action === 'pass') {
    if (!state.hasDrawnThisTurn) return false;
    state.hasDrawnThisTurn = false;
    state.turnSeat = oppSeat;
    state.lastEventText = `${actorName} passed the turn.`;
    return true;
  }

  return false;
}

export function toCrazyEightsView(
  state: CrazyEightsEngineState,
  viewerSeat: 1 | 2
): CrazyEightsStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    hasDrawnThisTurn: state.hasDrawnThisTurn,
    activeSuit: state.activeSuit,
    discardTop: state.discard[state.discard.length - 1],
    discardCount: state.discard.length,
    stockCount: state.stock.length,
    myHand: state.hands[viewerSeat],
    opponentCount: state.hands[oppSeat].length,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
