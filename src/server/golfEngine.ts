import type { Card, GolfSlotView, GolfStateView } from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  shuffleCards,
} from './deckUtils.ts';

interface InternalGolfSlot {
  card: Card;
  faceUp: boolean;
  peekedByOwner: boolean;
}

export interface GolfEngineState {
  phase: 'PEEK' | 'DRAW' | 'DECIDE' | 'GAME_OVER';
  turnSeat: 1 | 2;
  peeksLeft: { 1: number; 2: number };
  stock: Card[];
  discard: Card[];
  drawnCard: Card | null;
  drawnFromDiscard: boolean;
  grids: {
    1: [InternalGolfSlot, InternalGolfSlot, InternalGolfSlot, InternalGolfSlot];
    2: [InternalGolfSlot, InternalGolfSlot, InternalGolfSlot, InternalGolfSlot];
  };
  finalTurnSeat: 1 | 2 | null;
  winnerSeat: 1 | 2 | 'tie' | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function golfCardPoints(card: Card): number {
  if (card.rank === 2) return -2;
  if (card.rank === 13) return 0;
  if (card.rank === 14) return 1;
  if (card.rank >= 10) return 10;
  return card.rank;
}

function computeGridScore(slots: InternalGolfSlot[]): number {
  return slots.reduce((s, slot) => s + golfCardPoints(slot.card), 0);
}

function replenishGolfStock(state: GolfEngineState): void {
  if (state.stock.length > 0 || state.discard.length <= 1) return;
  const top = state.discard[state.discard.length - 1];
  state.stock = shuffleCards(state.discard.slice(0, -1));
  state.discard = [top];
}

function finishGolfGame(
  state: GolfEngineState,
  p1Name: string,
  p2Name: string
): void {
  for (const s of [1, 2] as const) {
    for (const slot of state.grids[s]) {
      slot.faceUp = true;
    }
  }
  const s1 = computeGridScore(state.grids[1]);
  const s2 = computeGridScore(state.grids[2]);
  state.phase = 'GAME_OVER';
  state.endedAt = Date.now();
  if (s1 < s2) {
    state.winnerSeat = 1;
    state.lastEventText = `Hole complete! ${p1Name} wins ${s1} to ${s2}!`;
  } else if (s2 < s1) {
    state.winnerSeat = 2;
    state.lastEventText = `Hole complete! ${p2Name} wins ${s2} to ${s1}!`;
  } else {
    state.winnerSeat = 'tie';
    state.lastEventText = `All square! Both players finished at ${s1} pts!`;
  }
}

export function createGolfMatch(): GolfEngineState {
  const deck = createStandard52Deck();
  const mkSlots = (start: number) =>
    [0, 1, 2, 3].map((i) => ({
      card: deck[start + i],
      faceUp: false,
      peekedByOwner: false,
    })) as [InternalGolfSlot, InternalGolfSlot, InternalGolfSlot, InternalGolfSlot];

  return {
    phase: 'PEEK',
    turnSeat: 1,
    peeksLeft: { 1: 2, 2: 2 },
    stock: deck.slice(9),
    discard: [deck[8]],
    drawnCard: null,
    drawnFromDiscard: false,
    grids: {
      1: mkSlots(0),
      2: mkSlots(4),
    },
    finalTurnSeat: null,
    winnerSeat: null,
    lastEventText: 'Dealt 4 face-down cards each! Peek at any 2 of your cards to begin.',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleGolfAction(
  state: GolfEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;

  if (action === 'peek' && state.phase === 'PEEK') {
    if (state.peeksLeft[seat] <= 0) return false;
    const body = (payload ?? {}) as { slotIndex?: number };
    const idx = typeof body.slotIndex === 'number' ? body.slotIndex : -1;
    if (idx < 0 || idx > 3) return false;
    const slot = state.grids[seat][idx];
    if (slot.peekedByOwner) return false;

    slot.peekedByOwner = true;
    state.peeksLeft[seat] -= 1;

    if (state.peeksLeft[1] === 0 && state.peeksLeft[2] === 0) {
      state.phase = 'DRAW';
      state.lastEventText = `Both players peeked! ${p1Name} tees off first—draw from Stock or Discard.`;
    } else {
      state.lastEventText = `${actorName} peeked at slot #${idx + 1}.`;
    }
    return true;
  }

  if (state.turnSeat !== seat) return false;

  if (action === 'drawStock' && state.phase === 'DRAW') {
    replenishGolfStock(state);
    const card = state.stock.pop();
    if (!card) return false;
    state.drawnCard = card;
    state.drawnFromDiscard = false;
    state.phase = 'DECIDE';
    state.lastEventText = `${actorName} drew from the stock—swap into a grid slot or toss it!`;
    return true;
  }

  if (action === 'drawDiscard' && state.phase === 'DRAW') {
    const card = state.discard.pop();
    if (!card) return false;
    state.drawnCard = card;
    state.drawnFromDiscard = true;
    state.phase = 'DECIDE';
    state.lastEventText = `${actorName} grabbed ${cardShortLabel(card)} from the discard! Pick a slot to swap.`;
    return true;
  }

  if (action === 'swap' && state.phase === 'DECIDE' && state.drawnCard) {
    const body = (payload ?? {}) as { slotIndex?: number };
    const idx = typeof body.slotIndex === 'number' ? body.slotIndex : -1;
    if (idx < 0 || idx > 3) return false;
    const slot = state.grids[seat][idx];
    const replaced = slot.card;

    slot.card = state.drawnCard;
    slot.faceUp = true;
    slot.peekedByOwner = true;
    state.discard.push(replaced);
    state.drawnCard = null;
    state.drawnFromDiscard = false;

    if (state.finalTurnSeat === seat) {
      finishGolfGame(state, p1Name, p2Name);
      return true;
    }

    const allFaceUp = state.grids[seat].every((s) => s.faceUp);
    if (allFaceUp && state.finalTurnSeat === null) {
      state.finalTurnSeat = oppSeat;
      state.turnSeat = oppSeat;
      state.phase = 'DRAW';
      state.lastEventText = `${actorName} flipped all 4 cards! ${oppSeat === 1 ? p1Name : p2Name} gets one final turn!`;
      return true;
    }

    state.turnSeat = oppSeat;
    state.phase = 'DRAW';
    state.lastEventText = `${actorName} swapped into slot #${idx + 1} and tossed ${cardShortLabel(replaced)}.`;
    return true;
  }

  if (action === 'toss' && state.phase === 'DECIDE' && state.drawnCard) {
    if (state.drawnFromDiscard) return false; // cannot draw discard and immediately toss it back
    const tossed = state.drawnCard;
    state.discard.push(tossed);
    state.drawnCard = null;
    state.drawnFromDiscard = false;

    if (state.finalTurnSeat === seat) {
      finishGolfGame(state, p1Name, p2Name);
      return true;
    }

    state.turnSeat = oppSeat;
    state.phase = 'DRAW';
    state.lastEventText = `${actorName} tossed ${cardShortLabel(tossed)} straight to the discard.`;
    return true;
  }

  return false;
}

export function toGolfView(
  state: GolfEngineState,
  viewerSeat: 1 | 2
): GolfStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;

  const myGrid = state.grids[viewerSeat].map((slot) => ({
    faceUp: slot.faceUp,
    card: slot.faceUp || slot.peekedByOwner ? slot.card : null,
  })) as [GolfSlotView, GolfSlotView, GolfSlotView, GolfSlotView];

  const opponentGrid = state.grids[oppSeat].map((slot) => ({
    faceUp: slot.faceUp,
    card: slot.faceUp ? slot.card : null,
  })) as [GolfSlotView, GolfSlotView, GolfSlotView, GolfSlotView];

  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    myPeeksLeft: state.peeksLeft[viewerSeat],
    oppPeeksLeft: state.peeksLeft[oppSeat],
    stockCount: state.stock.length,
    discardTop:
      state.discard.length > 0
        ? state.discard[state.discard.length - 1]
        : null,
    drawnCard: state.turnSeat === viewerSeat ? state.drawnCard : null,
    myGrid,
    opponentGrid,
    finalTurnSeat: state.finalTurnSeat,
    myScore:
      state.phase === 'GAME_OVER' ? computeGridScore(state.grids[viewerSeat]) : null,
    opponentScore:
      state.phase === 'GAME_OVER' ? computeGridScore(state.grids[oppSeat]) : null,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
