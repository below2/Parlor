import type {
  Card,
  GinRummyStateView,
  GinShowdownResult,
} from '../shared/types.ts';
import {
  applyGinLayoffs,
  cardShortLabel,
  createStandard52Deck,
  shuffleCards,
  solveBestGinMelds,
  sortHand,
} from './deckUtils.ts';

export interface GinRummyEngineState {
  phase: 'DRAW' | 'DISCARD' | 'GAME_OVER';
  turnSeat: 1 | 2;
  stock: Card[];
  discard: Card[];
  justDrewDiscardId: string | null;
  hands: { 1: Card[]; 2: Card[] };
  showdown: GinShowdownResult | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function replenishGinStock(state: GinRummyEngineState): void {
  if (state.stock.length > 0 || state.discard.length <= 1) return;
  const top = state.discard[state.discard.length - 1];
  state.stock = shuffleCards(state.discard.slice(0, -1));
  state.discard = [top];
}

export function createGinRummyMatch(): GinRummyEngineState {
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
    showdown: null,
    winnerSeat: null,
    lastEventText: 'Dealt 10 cards each! Draw from Stock or Discard.',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleGinRummyAction(
  state: GinRummyEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER' || state.turnSeat !== seat) return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const oppName = oppSeat === 1 ? p1Name : p2Name;
  const hand = state.hands[seat];

  if (action === 'drawStock' && state.phase === 'DRAW') {
    replenishGinStock(state);
    const card = state.stock.pop();
    if (!card) return false;
    state.hands[seat] = sortHand([...hand, card]);
    state.justDrewDiscardId = null;
    state.phase = 'DISCARD';
    state.lastEventText = `${actorName} drew from the stock.`;
    return true;
  }

  if (action === 'drawDiscard' && state.phase === 'DRAW') {
    const card = state.discard.pop();
    if (!card) return false;
    state.hands[seat] = sortHand([...hand, card]);
    state.justDrewDiscardId = card.id;
    state.phase = 'DISCARD';
    state.lastEventText = `${actorName} took ${cardShortLabel(card)} from the discard.`;
    return true;
  }

  if (
    (action === 'discard' || action === 'knock') &&
    state.phase === 'DISCARD'
  ) {
    const body = (payload ?? {}) as { cardId?: string };
    const idx = hand.findIndex((c) => c.id === body.cardId);
    if (idx === -1) return false;
    const card = hand[idx];

    if (state.justDrewDiscardId === card.id) {
      return false;
    }

    const remainingHand = sortHand(hand.filter((c) => c.id !== card.id));

    if (action === 'knock') {
      const knockerSolved = solveBestGinMelds(remainingHand);
      if (knockerSolved.deadwoodPoints > 10) return false;

      hand.splice(idx, 1);
      state.hands[seat] = remainingHand;
      state.discard.push(card);
      state.justDrewDiscardId = null;

      const isGin = knockerSolved.deadwoodPoints === 0;
      const oppSolved = solveBestGinMelds(state.hands[oppSeat]);

      let finalKnockerMelds = knockerSolved.melds;
      let finalOppDeadwood = oppSolved.deadwood;
      let finalOppPoints = oppSolved.deadwoodPoints;

      if (!isGin) {
        const laidOff = applyGinLayoffs(knockerSolved.melds, oppSolved.deadwood);
        finalKnockerMelds = laidOff.updatedMelds;
        finalOppDeadwood = laidOff.remainingDeadwood;
        finalOppPoints = laidOff.remainingPoints;
      }

      const isUndercut = !isGin && finalOppPoints <= knockerSolved.deadwoodPoints;
      const winnerSeat: 1 | 2 = isUndercut ? oppSeat : seat;
      const pointsAwarded = isGin
        ? 25 + finalOppPoints
        : isUndercut
          ? 25 + (knockerSolved.deadwoodPoints - finalOppPoints)
          : finalOppPoints - knockerSolved.deadwoodPoints;

      state.showdown = {
        knockerSeat: seat,
        isGin,
        isUndercut,
        pointsAwarded,
        p1Melds: seat === 1 ? finalKnockerMelds : oppSolved.melds,
        p1Deadwood: seat === 1 ? knockerSolved.deadwood : finalOppDeadwood,
        p1DeadwoodPoints:
          seat === 1 ? knockerSolved.deadwoodPoints : finalOppPoints,
        p2Melds: seat === 2 ? finalKnockerMelds : oppSolved.melds,
        p2Deadwood: seat === 2 ? knockerSolved.deadwood : finalOppDeadwood,
        p2DeadwoodPoints:
          seat === 2 ? knockerSolved.deadwoodPoints : finalOppPoints,
      };

      state.phase = 'GAME_OVER';
      state.winnerSeat = winnerSeat;
      state.endedAt = Date.now();
      state.lastEventText = isGin
        ? `GIN!! ${actorName} hits 0 deadwood (+25 bonus) for ${pointsAwarded} pts!`
        : isUndercut
          ? `UNDERCUT! ${oppName} beats ${actorName}'s knock for ${pointsAwarded} pts!`
          : `${actorName} knocked with ${knockerSolved.deadwoodPoints} deadwood and won ${pointsAwarded} pts!`;
      return true;
    }

    // Normal discard
    hand.splice(idx, 1);
    state.hands[seat] = remainingHand;
    state.discard.push(card);
    state.justDrewDiscardId = null;
    state.turnSeat = oppSeat;
    state.phase = 'DRAW';
    state.lastEventText = `${actorName} discarded ${cardShortLabel(card)}.`;
    return true;
  }

  return false;
}

export function toGinRummyView(
  state: GinRummyEngineState,
  viewerSeat: 1 | 2
): GinRummyStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  const solved = solveBestGinMelds(state.hands[viewerSeat]);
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
    myOptimalMelds: solved.melds,
    myDeadwood: solved.deadwood,
    myDeadwoodPoints: solved.deadwoodPoints,
    opponentCount: state.hands[oppSeat].length,
    showdown: state.showdown,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
