import { randomUUID } from 'node:crypto';
import type {
  Card,
  DrinkCue,
  PyramidSlotView,
  RideTheBusStateView,
  Suit,
} from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  rankText,
  shuffleCards,
} from './deckUtils.ts';

interface InternalPyramidSlot {
  row: 1 | 2 | 3 | 4;
  sips: number;
  revealed: boolean;
  card: Card;
}

export interface RideTheBusEngineState {
  phase: 'GAUNTLET' | 'PYRAMID' | 'BUS_RIDE' | 'GAME_OVER';
  turnSeat: 1 | 2;
  gauntletStep: { 1: number; 2: number };
  p1Cards: Card[];
  p2Cards: Card[];
  pyramid: InternalPyramidSlot[];
  activePyramidIndex: number;
  pyramidClaimedThisFlip: { 1: boolean; 2: boolean };
  busRiderSeat: 1 | 2 | null;
  busStep: number;
  busCards: Card[];
  discardedPool: Card[];
  deck: Card[];
  sipsTotal: { 1: number; 2: number };
  drinkCue: DrinkCue | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function makeCue(
  targetSeat: 1 | 2 | 'both' | 'none',
  targetLabel: string,
  sips: number,
  headline: string,
  detail: string
): DrinkCue {
  return {
    id: randomUUID(),
    targetSeat,
    targetLabel,
    sips,
    headline,
    detail,
    timestamp: Date.now(),
  };
}

function drawFromBusDeck(state: RideTheBusEngineState): Card {
  if (state.deck.length === 0) {
    if (state.discardedPool.length > 0) {
      state.deck = shuffleCards(state.discardedPool);
      state.discardedPool = [];
    } else {
      state.deck = createStandard52Deck();
    }
  }
  return state.deck.pop()!;
}

function evaluateStepGuess(
  step: number,
  prevCards: Card[],
  drawn: Card,
  choice: string
): boolean {
  const isRed = drawn.suit === 'hearts' || drawn.suit === 'diamonds';
  if (step === 0) {
    return (choice === 'red' && isRed) || (choice === 'black' && !isRed);
  }
  if (step === 1 && prevCards.length >= 1) {
    const r0 = prevCards[0].rank;
    return (
      (choice === 'higher' && drawn.rank > r0) ||
      (choice === 'lower' && drawn.rank < r0)
    );
  }
  if (step === 2 && prevCards.length >= 2) {
    const low = Math.min(prevCards[0].rank, prevCards[1].rank);
    const high = Math.max(prevCards[0].rank, prevCards[1].rank);
    const isInside = drawn.rank > low && drawn.rank < high;
    const isOutside = drawn.rank < low || drawn.rank > high;
    return (choice === 'inside' && isInside) || (choice === 'outside' && isOutside);
  }
  if (step === 3) {
    return drawn.suit === (choice as Suit);
  }
  return false;
}

export function createRideTheBusMatch(): RideTheBusEngineState {
  const deck = createStandard52Deck();
  const rows: { row: 1 | 2 | 3 | 4; sips: number }[] = [
    { row: 1, sips: 1 },
    { row: 1, sips: 1 },
    { row: 1, sips: 1 },
    { row: 1, sips: 1 },
    { row: 2, sips: 2 },
    { row: 2, sips: 2 },
    { row: 2, sips: 2 },
    { row: 3, sips: 3 },
    { row: 3, sips: 3 },
    { row: 4, sips: 4 },
  ];
  const pyramid: InternalPyramidSlot[] = rows.map((r) => ({
    row: r.row,
    sips: r.sips,
    revealed: false,
    card: deck.pop()!,
  }));

  return {
    phase: 'GAUNTLET',
    turnSeat: 1,
    gauntletStep: { 1: 0, 2: 0 },
    p1Cards: [],
    p2Cards: [],
    pyramid,
    activePyramidIndex: -1,
    pyramidClaimedThisFlip: { 1: false, 2: false },
    busRiderSeat: null,
    busStep: 0,
    busCards: [],
    discardedPool: [],
    deck,
    sipsTotal: { 1: 0, 2: 0 },
    drinkCue: null,
    winnerSeat: null,
    lastEventText: 'Phase 1: Guess Red or Black to earn your first card!',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleRideTheBusAction(
  state: RideTheBusEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const oppName = oppSeat === 1 ? p1Name : p2Name;

  if (action === 'guess' && state.phase === 'GAUNTLET') {
    if (state.turnSeat !== seat) return false;
    const step = state.gauntletStep[seat];
    if (step >= 4) return false;

    const body = (payload ?? {}) as { choice?: string };
    const choice = typeof body.choice === 'string' ? body.choice : '';
    const validChoices: Record<number, string[]> = {
      0: ['red', 'black'],
      1: ['higher', 'lower'],
      2: ['inside', 'outside'],
      3: ['spades', 'hearts', 'diamonds', 'clubs'],
    };
    if (!validChoices[step]?.includes(choice)) return false;

    const myCards = seat === 1 ? state.p1Cards : state.p2Cards;
    const drawn = drawFromBusDeck(state);
    const correct = evaluateStepGuess(step, myCards, drawn, choice);
    myCards.push(drawn);
    state.gauntletStep[seat] += 1;

    const sipCost = step + 1;
    if (!correct) {
      state.sipsTotal[seat] += sipCost;
      state.drinkCue = makeCue(
        seat,
        actorName,
        sipCost,
        `${actorName.toUpperCase()}: DRINK ${sipCost}!`,
        `Drew ${cardShortLabel(drawn)} — missed Round ${step + 1}.`
      );
    } else {
      state.drinkCue = makeCue(
        'none',
        'Safe',
        0,
        `${actorName} nailed it!`,
        `Drew ${cardShortLabel(drawn)} — zero sips!`
      );
    }

    if (state.gauntletStep[1] === 4 && state.gauntletStep[2] === 4) {
      state.phase = 'PYRAMID';
      state.activePyramidIndex = -1;
      state.lastEventText =
        'Phase 2: The Drink Pyramid! Flip bottom-to-top—match ranks to dish out sips!';
      return true;
    }

    state.turnSeat = oppSeat;
    state.lastEventText = `${actorName} drew ${cardShortLabel(drawn)} (${
      correct ? 'Safe!' : `Drink ${sipCost}!`
    })`;
    return true;
  }

  if (state.phase === 'PYRAMID') {
    if (action === 'flipPyramid') {
      if (state.activePyramidIndex >= 9) {
        // Move to Bus Ride!
        const c1 = state.p1Cards.length;
        const c2 = state.p2Cards.length;
        if (c1 === 0 && c2 === 0) {
          state.phase = 'GAME_OVER';
          state.winnerSeat = 1;
          state.endedAt = Date.now();
          state.lastEventText = 'Both players burned all cards in the Pyramid!';
          return true;
        }
        let rider: 1 | 2 = 1;
        if (c1 > c2) rider = 1;
        else if (c2 > c1) rider = 2;
        else {
          const sum1 = state.p1Cards.reduce((s, c) => s + c.rank, 0);
          const sum2 = state.p2Cards.reduce((s, c) => s + c.rank, 0);
          rider = sum1 >= sum2 ? 1 : 2;
        }

        state.phase = 'BUS_RIDE';
        state.busRiderSeat = rider;
        state.turnSeat = rider;
        state.busStep = 0;
        state.busCards = [];
        const riderName = rider === 1 ? p1Name : p2Name;
        state.drinkCue = makeCue(
          rider,
          riderName,
          0,
          `${riderName.toUpperCase()} RIDES THE BUS!`,
          'Clear 4 guesses in a row or keep drinking!'
        );
        state.lastEventText = `${riderName} has more cards left and must RIDE THE BUS!`;
        return true;
      }

      state.activePyramidIndex += 1;
      const slot = state.pyramid[state.activePyramidIndex];
      slot.revealed = true;
      state.pyramidClaimedThisFlip = { 1: false, 2: false };
      state.drinkCue = makeCue(
        'none',
        'Pyramid Flip',
        0,
        `Row ${slot.row} (${slot.sips} ${slot.sips === 1 ? 'sip' : 'sips'}): ${cardShortLabel(slot.card)}`,
        `Anyone holding a ${rankText(slot.card.rank)} can assign ${slot.sips} sips!`
      );
      state.lastEventText = `Flipped Pyramid card #${state.activePyramidIndex + 1}: ${cardShortLabel(slot.card)} (worth ${slot.sips} sips).`;
      return true;
    }

    if (action === 'assignPyramid') {
      if (state.activePyramidIndex < 0) return false;
      const slot = state.pyramid[state.activePyramidIndex];
      const body = (payload ?? {}) as { cardId?: string };
      const hand = seat === 1 ? state.p1Cards : state.p2Cards;
      const idx = hand.findIndex((c) => c.id === body.cardId);
      if (idx === -1) return false;
      if (hand[idx].rank !== slot.card.rank) return false;

      const discarded = hand.splice(idx, 1)[0];
      state.discardedPool.push(discarded);
      state.sipsTotal[oppSeat] += slot.sips;
      state.drinkCue = makeCue(
        oppSeat,
        oppName,
        slot.sips,
        `${oppName.toUpperCase()}: DRINK ${slot.sips}!`,
        `${actorName} matched ${cardShortLabel(discarded)} on Row ${slot.row}!`
      );
      state.lastEventText = `${actorName} dumped ${cardShortLabel(discarded)} and forced ${oppName} to drink ${slot.sips}!`;
      return true;
    }
  }

  if (action === 'guessBus' && state.phase === 'BUS_RIDE') {
    if (seat !== state.busRiderSeat) return false;
    const body = (payload ?? {}) as { choice?: string };
    const choice = typeof body.choice === 'string' ? body.choice : '';
    const validChoices: Record<number, string[]> = {
      0: ['red', 'black'],
      1: ['higher', 'lower'],
      2: ['inside', 'outside'],
      3: ['spades', 'hearts', 'diamonds', 'clubs'],
    };
    if (!validChoices[state.busStep]?.includes(choice)) return false;

    const drawn = drawFromBusDeck(state);
    const correct = evaluateStepGuess(state.busStep, state.busCards, drawn, choice);

    if (!correct) {
      const sips = state.busStep + 1;
      state.sipsTotal[seat] += sips;
      state.discardedPool.push(...state.busCards, drawn);
      state.busCards = [];
      state.busStep = 0;
      state.drinkCue = makeCue(
        seat,
        actorName,
        sips,
        `CRASHED! ${actorName.toUpperCase()}: DRINK ${sips}!`,
        `Drew ${cardShortLabel(drawn)} — back to Red/Black!`
      );
      state.lastEventText = `${actorName} drew ${cardShortLabel(drawn)} and crashed! Drink ${sips} and restart the Bus!`;
      return true;
    }

    state.busCards.push(drawn);
    if (state.busStep === 3) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = oppSeat;
      state.endedAt = Date.now();
      state.drinkCue = makeCue(
        'both',
        'Both Players',
        1,
        `${actorName.toUpperCase()} SURVIVED THE BUS!`,
        `Final guess ${cardShortLabel(drawn)} hit! Victory toast!`
      );
      state.lastEventText = `${actorName} cleared all 4 Bus guesses with ${cardShortLabel(drawn)}!`;
      return true;
    }

    state.busStep += 1;
    state.drinkCue = makeCue(
      'none',
      'Bus Safe',
      0,
      `Safe! (${cardShortLabel(drawn)})`,
      `Advancing to step ${state.busStep + 1} of 4.`
    );
    state.lastEventText = `${actorName} cleared step ${state.busStep} with ${cardShortLabel(drawn)}!`;
    return true;
  }

  return false;
}

export function toRideTheBusView(
  state: RideTheBusEngineState
): RideTheBusStateView {
  const pyramidView: PyramidSlotView[] = state.pyramid.map((s) => ({
    row: s.row,
    sips: s.sips,
    revealed: s.revealed,
    card: s.revealed ? s.card : null,
  }));
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    gauntletStep: { ...state.gauntletStep },
    p1Cards: [...state.p1Cards],
    p2Cards: [...state.p2Cards],
    pyramid: pyramidView,
    activePyramidIndex: state.activePyramidIndex,
    busRiderSeat: state.busRiderSeat,
    busStep: state.busStep,
    busCards: [...state.busCards],
    sipsTotal: { ...state.sipsTotal },
    deckRemaining: state.deck.length,
    drinkCue: state.drinkCue,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
