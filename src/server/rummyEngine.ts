import { randomUUID } from 'node:crypto';
import type { Card, RummyStateView, TableMeld } from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  isValidRun,
  isValidSet,
  shuffleCards,
  sortHand,
  sortRunCards,
} from './deckUtils.ts';

export interface RummyEngineState {
  phase: 'DRAW' | 'MELD_OR_DISCARD' | 'GAME_OVER';
  turnSeat: 1 | 2;
  stock: Card[];
  discard: Card[];
  justDrewDiscardId: string | null;
  hands: { 1: Card[]; 2: Card[] };
  tableMelds: TableMeld[];
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function replenishRummyStock(state: RummyEngineState): void {
  if (state.stock.length > 0 || state.discard.length <= 1) return;
  const top = state.discard[state.discard.length - 1];
  state.stock = shuffleCards(state.discard.slice(0, -1));
  state.discard = [top];
}

export function createRummyMatch(): RummyEngineState {
  const deck = createStandard52Deck();
  return {
    phase: 'DRAW',
    turnSeat: 1,
    stock: deck.slice(21),
    discard: [deck[20]],
    justDrewDiscardId: null,
    hands: {
      1: sortHand(deck.slice(0, 10)),
      2: sortHand(deck.slice(10, 20)),
    },
    tableMelds: [],
    winnerSeat: null,
    lastEventText: 'Dealt 10 cards each! Draw from Stock or Discard to start.',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleRummyAction(
  state: RummyEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER' || state.turnSeat !== seat) return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const hand = state.hands[seat];

  if (action === 'drawStock' && state.phase === 'DRAW') {
    replenishRummyStock(state);
    const card = state.stock.pop();
    if (!card) return false;
    state.hands[seat] = sortHand([...hand, card]);
    state.justDrewDiscardId = null;
    state.phase = 'MELD_OR_DISCARD';
    state.lastEventText = `${actorName} drew from the stock.`;
    return true;
  }

  if (action === 'drawDiscard' && state.phase === 'DRAW') {
    const card = state.discard.pop();
    if (!card) return false;
    state.hands[seat] = sortHand([...hand, card]);
    state.justDrewDiscardId = card.id;
    state.phase = 'MELD_OR_DISCARD';
    state.lastEventText = `${actorName} picked up ${cardShortLabel(card)} from the discard!`;
    return true;
  }

  if (action === 'meld' && state.phase === 'MELD_OR_DISCARD') {
    const body = (payload ?? {}) as { cardIds?: string[] };
    const ids = Array.isArray(body.cardIds) ? body.cardIds : [];
    const uniqueIds = [...new Set(ids)];
    if (uniqueIds.length < 3) return false;

    const picked = uniqueIds
      .map((id) => hand.find((c) => c.id === id))
      .filter((c): c is Card => Boolean(c));
    if (picked.length !== uniqueIds.length) return false;

    const validSet = isValidSet(picked);
    const validRun = isValidRun(picked, true);
    if (!validSet && !validRun) return false;

    const meldCards = validRun ? sortRunCards(picked, true) : picked;
    state.tableMelds.push({
      id: randomUUID(),
      ownerSeat: seat,
      type: validSet ? 'set' : 'run',
      cards: meldCards,
    });
    state.hands[seat] = sortHand(hand.filter((c) => !uniqueIds.includes(c.id)));

    if (state.hands[seat].length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.lastEventText = `${actorName} melded out and cleared their hand to win!`;
      return true;
    }

    state.lastEventText = `${actorName} laid down a ${validSet ? 'Set' : 'Run'} (${meldCards.map(cardShortLabel).join(' ')})!`;
    return true;
  }

  if (action === 'layoff' && state.phase === 'MELD_OR_DISCARD') {
    const body = (payload ?? {}) as { cardId?: string; meldId?: string };
    const card = hand.find((c) => c.id === body.cardId);
    const meld = state.tableMelds.find((m) => m.id === body.meldId);
    if (!card || !meld) return false;

    const candidate = [...meld.cards, card];
    if (meld.type === 'set') {
      if (!isValidSet(candidate)) return false;
      meld.cards = candidate;
    } else {
      if (!isValidRun(candidate, true)) return false;
      meld.cards = sortRunCards(candidate, true);
    }

    state.hands[seat] = sortHand(hand.filter((c) => c.id !== card.id));
    if (state.hands[seat].length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.lastEventText = `${actorName} laid off ${cardShortLabel(card)} and went out!`;
      return true;
    }

    state.lastEventText = `${actorName} laid off ${cardShortLabel(card)} onto a table meld!`;
    return true;
  }

  if (action === 'discard' && state.phase === 'MELD_OR_DISCARD') {
    const body = (payload ?? {}) as { cardId?: string };
    const idx = hand.findIndex((c) => c.id === body.cardId);
    if (idx === -1) return false;
    const card = hand[idx];

    if (state.justDrewDiscardId === card.id && hand.length > 1) {
      return false; // cannot pick up discard and immediately dump the exact same card
    }

    hand.splice(idx, 1);
    state.discard.push(card);
    state.justDrewDiscardId = null;

    if (hand.length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.lastEventText = `${actorName} discarded ${cardShortLabel(card)} and emptied their hand!`;
      return true;
    }

    state.turnSeat = oppSeat;
    state.phase = 'DRAW';
    state.lastEventText = `${actorName} discarded ${cardShortLabel(card)}.`;
    return true;
  }

  return false;
}

export function toRummyView(
  state: RummyEngineState,
  viewerSeat: 1 | 2
): RummyStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    stockCount: state.stock.length,
    discardTop:
      state.discard.length > 0
        ? state.discard[state.discard.length - 1]
        : null,
    discardCount: state.discard.length,
    justDrewDiscardId:
      state.turnSeat === viewerSeat ? state.justDrewDiscardId : null,
    myHand: state.hands[viewerSeat],
    opponentCount: state.hands[oppSeat].length,
    tableMelds: state.tableMelds.map((m) => ({ ...m, cards: [...m.cards] })),
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
