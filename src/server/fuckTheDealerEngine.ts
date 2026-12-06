import { randomUUID } from 'node:crypto';
import type {
  Card,
  DrinkCue,
  FuckTheDealerStateView,
  Rank,
} from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  rankText,
} from './deckUtils.ts';

export interface FuckTheDealerEngineState {
  phase: 'GUESS_1' | 'GUESS_2' | 'GAME_OVER';
  dealerSeat: 1 | 2;
  guesserSeat: 1 | 2;
  deck: Card[];
  firstGuessRank: Rank | null;
  hintDirection: 'HIGHER' | 'LOWER' | null;
  lastActualCard: Card | null;
  consecutiveMisses: number;
  seenRankCounts: Record<number, number>;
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

export function createFuckTheDealerMatch(): FuckTheDealerEngineState {
  const counts: Record<number, number> = {};
  for (let r = 2; r <= 14; r++) counts[r] = 0;

  return {
    phase: 'GUESS_1',
    dealerSeat: 1,
    guesserSeat: 2,
    deck: createStandard52Deck(),
    firstGuessRank: null,
    hintDirection: null,
    lastActualCard: null,
    consecutiveMisses: 0,
    seenRankCounts: counts,
    sipsTotal: { 1: 0, 2: 0 },
    drinkCue: null,
    lastEventText: 'Seat 1 is Dealer, Seat 2 is Guesser! Pick your first rank (2–A).',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleFuckTheDealerAction(
  state: FuckTheDealerEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  if (action !== 'guess' || seat !== state.guesserSeat) return false;

  const body = (payload ?? {}) as { rank?: number };
  const guess = Number(body.rank) as Rank;
  if (!Number.isInteger(guess) || guess < 2 || guess > 14) return false;

  const top = state.deck[state.deck.length - 1];
  if (!top) return false;

  const dealerName = state.dealerSeat === 1 ? p1Name : p2Name;
  const guesserName = state.guesserSeat === 1 ? p1Name : p2Name;

  if (state.phase === 'GUESS_1') {
    if (guess === top.rank) {
      state.deck.pop();
      state.seenRankCounts[top.rank] += 1;
      state.lastActualCard = top;
      state.consecutiveMisses = 0;
      state.sipsTotal[state.dealerSeat] += 4;
      state.drinkCue = makeCue(
        state.dealerSeat,
        dealerName,
        4,
        `SNIPED TRY 1! ${dealerName.toUpperCase()}: DRINK 4!`,
        `${guesserName} guessed ${rankText(guess)} and hit ${cardShortLabel(top)}!`
      );
      if (state.deck.length === 0) {
        state.phase = 'GAME_OVER';
        state.endedAt = Date.now();
        state.lastEventText = `All 52 cards played! ${guesserName} sniped ${cardShortLabel(top)}!`;
      } else {
        state.lastEventText = `${guesserName} sniped ${cardShortLabel(top)} on Try 1! ${dealerName} drinks 4!`;
      }
      return true;
    }

    state.firstGuessRank = guess;
    state.hintDirection = top.rank > guess ? 'HIGHER' : 'LOWER';
    state.phase = 'GUESS_2';
    state.drinkCue = makeCue(
      'none',
      'Try 2 Hint',
      0,
      `TRY 2: GO ${state.hintDirection} THAN ${rankText(guess).toUpperCase()}!`,
      `${guesserName} gets one more shot.`
    );
    state.lastEventText = `Not ${rankText(guess)} — Dealer says ${state.hintDirection}!`;
    return true;
  }

  // GUESS_2
  state.deck.pop();
  state.seenRankCounts[top.rank] += 1;
  state.lastActualCard = top;
  state.firstGuessRank = null;
  state.hintDirection = null;

  if (guess === top.rank) {
    state.consecutiveMisses = 0;
    state.sipsTotal[state.dealerSeat] += 2;
    state.drinkCue = makeCue(
      state.dealerSeat,
      dealerName,
      2,
      `CLUTCH TRY 2! ${dealerName.toUpperCase()}: DRINK 2!`,
      `Actual card was ${cardShortLabel(top)}!`
    );
    state.lastEventText = `${guesserName} hit ${cardShortLabel(top)} on Try 2! ${dealerName} drinks 2!`;
  } else {
    const diff = Math.abs(guess - top.rank);
    state.sipsTotal[state.guesserSeat] += diff;
    state.consecutiveMisses += 1;

    let swapMsg = '';
    if (state.consecutiveMisses >= 3 && state.deck.length > 0) {
      const oldDealer = state.dealerSeat;
      state.dealerSeat = state.guesserSeat;
      state.guesserSeat = oldDealer;
      state.consecutiveMisses = 0;
      swapMsg = ` 3 misses in a row — roles swapped!`;
    }

    state.drinkCue = makeCue(
      state.guesserSeat,
      guesserName,
      diff,
      `${guesserName.toUpperCase()}: DRINK ${diff}!`,
      `Guessed ${rankText(guess)}, card was ${cardShortLabel(top)} (off by ${diff}).${swapMsg}`
    );
    state.lastEventText = `Card was ${cardShortLabel(top)} — ${guesserName} drinks ${diff}!${swapMsg}`;
  }

  if (state.deck.length === 0) {
    state.phase = 'GAME_OVER';
    state.endedAt = Date.now();
  } else {
    state.phase = 'GUESS_1';
  }
  return true;
}

export function toFuckTheDealerView(
  state: FuckTheDealerEngineState
): FuckTheDealerStateView {
  return {
    phase: state.phase,
    dealerSeat: state.dealerSeat,
    guesserSeat: state.guesserSeat,
    firstGuessRank: state.firstGuessRank,
    hintDirection: state.hintDirection,
    lastActualCard: state.lastActualCard,
    consecutiveMisses: state.consecutiveMisses,
    deckRemaining: state.deck.length,
    seenRankCounts: { ...state.seenRankCounts },
    sipsTotal: { ...state.sipsTotal },
    drinkCue: state.drinkCue,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
