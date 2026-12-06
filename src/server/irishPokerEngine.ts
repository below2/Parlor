import { randomUUID } from 'node:crypto';
import type {
  Card,
  DrinkCue,
  IrishPokerRowSlot,
  IrishPokerStateView,
  Suit,
} from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
} from './deckUtils.ts';

interface InternalFlipSlot {
  index: number;
  type: 'GIVE' | 'TAKE';
  sips: number;
  card: Card;
  revealed: boolean;
}

export interface IrishPokerEngineState {
  phase: 'GUESSING' | 'FLIP_ROW' | 'GAME_OVER';
  turnSeat: 1 | 2;
  guessStep: { 1: number; 2: number };
  p1Cards: Card[];
  p2Cards: Card[];
  flipRow: InternalFlipSlot[];
  activeFlipIndex: number;
  deck: Card[];
  sipsTotal: { 1: number; 2: number };
  drinkCue: DrinkCue | null;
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

function evalIrishGuess(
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
    return (
      (choice === 'higher' && drawn.rank > prevCards[0].rank) ||
      (choice === 'lower' && drawn.rank < prevCards[0].rank)
    );
  }
  if (step === 2 && prevCards.length >= 2) {
    const low = Math.min(prevCards[0].rank, prevCards[1].rank);
    const high = Math.max(prevCards[0].rank, prevCards[1].rank);
    return (
      (choice === 'inside' && drawn.rank > low && drawn.rank < high) ||
      (choice === 'outside' && (drawn.rank < low || drawn.rank > high))
    );
  }
  if (step === 3) {
    return drawn.suit === (choice as Suit);
  }
  return false;
}

export function createIrishPokerMatch(): IrishPokerEngineState {
  const deck = createStandard52Deck();
  const rowDefs: { type: 'GIVE' | 'TAKE'; sips: number }[] = [
    { type: 'GIVE', sips: 2 },
    { type: 'TAKE', sips: 2 },
    { type: 'GIVE', sips: 4 },
    { type: 'TAKE', sips: 4 },
    { type: 'GIVE', sips: 6 },
    { type: 'TAKE', sips: 6 },
    { type: 'GIVE', sips: 8 },
    { type: 'TAKE', sips: 8 },
  ];

  const flipRow: InternalFlipSlot[] = rowDefs.map((d, index) => ({
    index,
    type: d.type,
    sips: d.sips,
    card: deck.pop()!,
    revealed: false,
  }));

  return {
    phase: 'GUESSING',
    turnSeat: 1,
    guessStep: { 1: 0, 2: 0 },
    p1Cards: [],
    p2Cards: [],
    flipRow,
    activeFlipIndex: -1,
    deck,
    sipsTotal: { 1: 0, 2: 0 },
    drinkCue: null,
    lastEventText: 'Stage 1: Guess Red or Black for 2 sips (Give or Take)!',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleIrishPokerAction(
  state: IrishPokerEngineState,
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

  if (action === 'guess' && state.phase === 'GUESSING') {
    if (state.turnSeat !== seat) return false;
    const step = state.guessStep[seat];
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

    const hand = seat === 1 ? state.p1Cards : state.p2Cards;
    const drawn = state.deck.pop()!;
    const correct = evalIrishGuess(step, hand, drawn, choice);
    hand.push(drawn);
    state.guessStep[seat] += 1;

    const sips = (step + 1) * 2;
    if (correct) {
      state.sipsTotal[oppSeat] += sips;
      state.drinkCue = makeCue(
        oppSeat,
        oppName,
        sips,
        `CORRECT! ${oppName.toUpperCase()}: DRINK ${sips}!`,
        `${actorName} drew ${cardShortLabel(drawn)} and dished out ${sips} sips!`
      );
    } else {
      state.sipsTotal[seat] += sips;
      state.drinkCue = makeCue(
        seat,
        actorName,
        sips,
        `WRONG! ${actorName.toUpperCase()}: DRINK ${sips}!`,
        `Drew ${cardShortLabel(drawn)} on Round ${step + 1}.`
      );
    }

    if (state.guessStep[1] === 4 && state.guessStep[2] === 4) {
      state.phase = 'FLIP_ROW';
      state.lastEventText =
        'Stage 2: Give & Take Flip Row! Flip all 8 center cards and watch for matches!';
      return true;
    }

    state.turnSeat = oppSeat;
    state.lastEventText = `${actorName} drew ${cardShortLabel(drawn)} (${
      correct ? `Gave ${sips} to ${oppName}` : `Drank ${sips}`
    })!`;
    return true;
  }

  if (action === 'flipNext' && state.phase === 'FLIP_ROW') {
    const nextIdx = state.activeFlipIndex + 1;
    if (nextIdx >= state.flipRow.length) return false;
    state.activeFlipIndex = nextIdx;
    const slot = state.flipRow[nextIdx];
    slot.revealed = true;

    const m1 = state.p1Cards.filter((c) => c.rank === slot.card.rank).length;
    const m2 = state.p2Cards.filter((c) => c.rank === slot.card.rank).length;

    let p1Drink = 0;
    let p2Drink = 0;
    if (slot.type === 'GIVE') {
      p2Drink = m1 * slot.sips;
      p1Drink = m2 * slot.sips;
    } else {
      p1Drink = m1 * slot.sips;
      p2Drink = m2 * slot.sips;
    }

    state.sipsTotal[1] += p1Drink;
    state.sipsTotal[2] += p2Drink;

    if (p1Drink > 0 && p2Drink > 0) {
      state.drinkCue = makeCue(
        'both',
        `${p1Name} (${p1Drink}) & ${p2Name} (${p2Drink})`,
        p1Drink + p2Drink,
        `${slot.type} ${cardShortLabel(slot.card)} — BOTH DRINK!`,
        `${p1Name} takes ${p1Drink} sips · ${p2Name} takes ${p2Drink} sips!`
      );
    } else if (p1Drink > 0) {
      state.drinkCue = makeCue(
        1,
        p1Name,
        p1Drink,
        `${p1Name.toUpperCase()}: DRINK ${p1Drink}!`,
        `Matched ${cardShortLabel(slot.card)} on a ${slot.type} (${slot.sips}) flip!`
      );
    } else if (p2Drink > 0) {
      state.drinkCue = makeCue(
        2,
        p2Name,
        p2Drink,
        `${p2Name.toUpperCase()}: DRINK ${p2Drink}!`,
        `Matched ${cardShortLabel(slot.card)} on a ${slot.type} (${slot.sips}) flip!`
      );
    } else {
      state.drinkCue = makeCue(
        'none',
        'No Matches',
        0,
        `${slot.type} ${slot.sips}: ${cardShortLabel(slot.card)}`,
        'Zero rank matches — both players stay dry!'
      );
    }

    if (nextIdx === state.flipRow.length - 1) {
      state.phase = 'GAME_OVER';
      state.endedAt = Date.now();
      state.lastEventText = `Final Flip ${cardShortLabel(slot.card)}! Irish Poker complete!`;
    } else {
      state.lastEventText = `${slot.type} #${nextIdx + 1}: ${cardShortLabel(slot.card)}!`;
    }
    return true;
  }

  return false;
}

export function toIrishPokerView(
  state: IrishPokerEngineState
): IrishPokerStateView {
  const rowView: IrishPokerRowSlot[] = state.flipRow.map((s) => ({
    index: s.index,
    type: s.type,
    sips: s.sips,
    card: s.revealed ? s.card : null,
  }));

  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    guessStep: { ...state.guessStep },
    p1Cards: [...state.p1Cards],
    p2Cards: [...state.p2Cards],
    flipRow: rowView,
    activeFlipIndex: state.activeFlipIndex,
    deckRemaining: state.deck.length,
    sipsTotal: { ...state.sipsTotal },
    drinkCue: state.drinkCue,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
