import { randomUUID } from 'node:crypto';
import type {
  Card,
  ErsConfig,
  ErsPhase,
  ErsSlapBanner,
  ErsStateView,
} from '../shared/types.ts';
import { createDeck, formatCardLabel } from './warEngine.ts';

export interface ErsEngineState {
  config: ErsConfig;
  phase: ErsPhase;
  turnSeat: 1 | 2;
  p1Deck: Card[];
  p2Deck: Card[];
  pile: Card[];
  challengeRemaining: number;
  challengeSeat: 1 | 2 | null;
  challengeIssuerSeat: 1 | 2 | null;
  challengeWinnerSeat: 1 | 2 | null;
  slapCount: number;
  burnCount: number;
  cardsPlayed: number;
  lastSlap: ErsSlapBanner | null;
  lastEventText: string;
  winnerSeat: 1 | 2 | null;
  winReason: string | null;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

export function getFaceCardChances(rank: number): number {
  switch (rank) {
    case 14:
      return 4;
    case 13:
      return 3;
    case 12:
      return 2;
    case 11:
      return 1;
    default:
      return 0;
  }
}

export function getValidSlapReason(
  pile: Card[],
  config: ErsConfig
): string | null {
  const n = pile.length;
  if (n < 2) return null;

  const top = pile[n - 1];
  const second = pile[n - 2];

  if (top.rank === second.rank) {
    return 'Doubles!';
  }

  if (n >= 3) {
    const third = pile[n - 3];
    if (top.rank === third.rank) {
      return 'Sandwich!';
    }
  }

  if (
    config.tens &&
    top.rank <= 10 &&
    second.rank <= 10 &&
    top.rank + second.rank === 10
  ) {
    return 'Adds to 10!';
  }

  if (
    config.marriage &&
    ((top.rank === 13 && second.rank === 12) ||
      (top.rank === 12 && second.rank === 13))
  ) {
    return 'Royal Marriage!';
  }

  return null;
}

export function createErsMatch(config: ErsConfig): ErsEngineState {
  const deck = createDeck();
  return {
    config: { ...config },
    phase: 'PLAYING',
    turnSeat: 1,
    p1Deck: deck.slice(0, 26),
    p2Deck: deck.slice(26),
    pile: [],
    challengeRemaining: 0,
    challengeSeat: null,
    challengeIssuerSeat: null,
    challengeWinnerSeat: null,
    slapCount: 0,
    burnCount: 0,
    cardsPlayed: 0,
    lastSlap: null,
    lastEventText: 'Decks split 26–26! Player 1 plays first. Stay ready to slap!',
    winnerSeat: null,
    winReason: null,
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export interface ErsPlayResult {
  changed: boolean;
  scheduleChallengeCollect: boolean;
  scheduleEmptyDeckWin: boolean;
}

export function playErsCard(
  state: ErsEngineState,
  seat: 1 | 2,
  p1Name: string,
  p2Name: string
): ErsPlayResult {
  if (state.phase !== 'PLAYING' || state.turnSeat !== seat) {
    return {
      changed: false,
      scheduleChallengeCollect: false,
      scheduleEmptyDeckWin: false,
    };
  }

  const myDeck = seat === 1 ? state.p1Deck : state.p2Deck;
  const otherSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const otherDeck = otherSeat === 1 ? state.p1Deck : state.p2Deck;
  const myName = seat === 1 ? p1Name : p2Name;
  const otherName = otherSeat === 1 ? p1Name : p2Name;

  if (myDeck.length === 0) {
    state.phase = 'GAME_OVER';
    state.winnerSeat = otherSeat;
    state.endedAt = Date.now();
    state.winReason = `${myName} ran completely out of cards!`;
    state.lastEventText = `${otherName} wins the match!`;
    return {
      changed: true,
      scheduleChallengeCollect: false,
      scheduleEmptyDeckWin: false,
    };
  }

  const card = myDeck.shift()!;
  state.pile.push(card);
  state.cardsPlayed += 1;

  const chances = getFaceCardChances(card.rank);
  if (chances > 0) {
    state.challengeIssuerSeat = seat;
    state.challengeSeat = otherSeat;
    state.challengeRemaining = chances;
    state.turnSeat = otherSeat;
    state.lastEventText = `${myName} dropped ${formatCardLabel(card)}! ${otherName} has ${chances} ${chances === 1 ? 'chance' : 'chances'} to answer.`;

    if (otherDeck.length === 0) {
      const hasSlap = getValidSlapReason(state.pile, state.config) !== null;
      if (hasSlap) {
        state.lastEventText = `${myName} dropped ${formatCardLabel(card)}! ${otherName} is empty — slap now or lose!`;
        return {
          changed: true,
          scheduleChallengeCollect: false,
          scheduleEmptyDeckWin: true,
        };
      }
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.winReason = `${otherName} had zero cards left to answer ${formatCardLabel(card)}!`;
      state.lastEventText = `${myName} wins the match!`;
    }

    return {
      changed: true,
      scheduleChallengeCollect: false,
      scheduleEmptyDeckWin: false,
    };
  }

  // Number card played
  if (state.challengeRemaining > 0) {
    state.challengeRemaining -= 1;
    if (state.challengeRemaining === 0) {
      const winnerSeat = state.challengeIssuerSeat ?? otherSeat;
      const challengerName = winnerSeat === 1 ? p1Name : p2Name;
      state.phase = 'CHALLENGE_WON';
      state.challengeWinnerSeat = winnerSeat;
      state.lastEventText = `${myName} played ${formatCardLabel(card)} and whiffed! ${challengerName} takes the ${state.pile.length}-card pile unless someone slaps!`;
      return {
        changed: true,
        scheduleChallengeCollect: true,
        scheduleEmptyDeckWin: false,
      };
    }

    if (myDeck.length === 0) {
      const hasSlap = getValidSlapReason(state.pile, state.config) !== null;
      if (hasSlap) {
        state.lastEventText = `${myName} played their last card (${formatCardLabel(card)})! Slap to stay alive!`;
        return {
          changed: true,
          scheduleChallengeCollect: false,
          scheduleEmptyDeckWin: true,
        };
      }
      const winnerSeat = state.challengeIssuerSeat ?? otherSeat;
      const challengerName = winnerSeat === 1 ? p1Name : p2Name;
      state.phase = 'GAME_OVER';
      state.winnerSeat = winnerSeat;
      state.endedAt = Date.now();
      state.winReason = `${myName} ran out of cards mid-challenge!`;
      state.lastEventText = `${challengerName} wins the match!`;
      return {
        changed: true,
        scheduleChallengeCollect: false,
        scheduleEmptyDeckWin: false,
      };
    }

    state.lastEventText = `${myName} played ${formatCardLabel(card)} (${state.challengeRemaining} ${state.challengeRemaining === 1 ? 'chance' : 'chances'} left).`;
    return {
      changed: true,
      scheduleChallengeCollect: false,
      scheduleEmptyDeckWin: false,
    };
  }

  // Normal non-challenge play
  state.turnSeat = otherSeat;
  if (otherDeck.length === 0) {
    const hasSlap = getValidSlapReason(state.pile, state.config) !== null;
    if (hasSlap) {
      state.lastEventText = `${myName} played ${formatCardLabel(card)}! ${otherName} is on zero cards — last chance to slap!`;
      return {
        changed: true,
        scheduleChallengeCollect: false,
        scheduleEmptyDeckWin: true,
      };
    }
    state.phase = 'GAME_OVER';
    state.winnerSeat = seat;
    state.endedAt = Date.now();
    state.winReason = `${otherName} ran out of cards!`;
    state.lastEventText = `${myName} wins the match!`;
    return {
      changed: true,
      scheduleChallengeCollect: false,
      scheduleEmptyDeckWin: false,
    };
  }

  state.lastEventText = `${myName} played ${formatCardLabel(card)}. ${otherName}'s turn!`;
  return {
    changed: true,
    scheduleChallengeCollect: false,
    scheduleEmptyDeckWin: false,
  };
}

export function collectErsChallengePile(
  state: ErsEngineState,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase !== 'CHALLENGE_WON' || !state.challengeWinnerSeat) {
    return false;
  }

  const winnerSeat = state.challengeWinnerSeat;
  const loserSeat: 1 | 2 = winnerSeat === 1 ? 2 : 1;
  const winnerDeck = winnerSeat === 1 ? state.p1Deck : state.p2Deck;
  const loserDeck = loserSeat === 1 ? state.p1Deck : state.p2Deck;
  const winnerName = winnerSeat === 1 ? p1Name : p2Name;

  const collected = state.pile.length;
  winnerDeck.push(...state.pile);
  state.pile = [];
  state.challengeRemaining = 0;
  state.challengeSeat = null;
  state.challengeIssuerSeat = null;
  state.challengeWinnerSeat = null;
  state.turnSeat = winnerSeat;

  if (loserDeck.length === 0) {
    state.phase = 'GAME_OVER';
    state.winnerSeat = winnerSeat;
    state.endedAt = Date.now();
    state.winReason = `${winnerName} collected all 52 cards!`;
    state.lastEventText = `${winnerName} wins the match!`;
    return true;
  }

  state.phase = 'PLAYING';
  state.lastEventText = `${winnerName} scooped ${collected} cards from the challenge! ${winnerName}'s turn.`;
  return true;
}

export function resolveEmptyDeckTimeout(
  state: ErsEngineState,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase !== 'PLAYING') return false;
  const turnDeck = state.turnSeat === 1 ? state.p1Deck : state.p2Deck;
  if (turnDeck.length > 0) return false;

  const winnerSeat: 1 | 2 = state.turnSeat === 1 ? 2 : 1;
  const winnerName = winnerSeat === 1 ? p1Name : p2Name;
  const loserName = state.turnSeat === 1 ? p1Name : p2Name;

  state.phase = 'GAME_OVER';
  state.winnerSeat = winnerSeat;
  state.endedAt = Date.now();
  state.winReason = `${loserName} had zero cards left and missed the final slap!`;
  state.lastEventText = `${winnerName} wins the match!`;
  return true;
}

export interface ErsSlapResult {
  changed: boolean;
  clearTimers: boolean;
  slapType: 'valid' | 'burn' | null;
}

export function slapErsPile(
  state: ErsEngineState,
  seat: 1 | 2,
  p1Name: string,
  p2Name: string
): ErsSlapResult {
  if (state.phase === 'GAME_OVER') {
    return { changed: false, clearTimers: false, slapType: null };
  }

  const myDeck = seat === 1 ? state.p1Deck : state.p2Deck;
  const otherSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const otherDeck = otherSeat === 1 ? state.p1Deck : state.p2Deck;
  const myName = seat === 1 ? p1Name : p2Name;
  const otherName = otherSeat === 1 ? p1Name : p2Name;

  const reason = getValidSlapReason(state.pile, state.config);
  if (reason) {
    const captured = state.pile.length;
    myDeck.push(...state.pile);
    state.pile = [];
    state.challengeRemaining = 0;
    state.challengeSeat = null;
    state.challengeIssuerSeat = null;
    state.challengeWinnerSeat = null;
    state.slapCount += 1;
    state.turnSeat = seat;
    state.lastSlap = {
      id: randomUUID(),
      seat,
      playerName: myName,
      type: 'valid',
      reason,
      pileCaptured: captured,
      timestamp: Date.now(),
    };

    if (otherDeck.length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.winReason = `${myName} nailed ${reason} and captured every card!`;
      state.lastEventText = `${myName} wins the match!`;
      return { changed: true, clearTimers: true, slapType: 'valid' };
    }

    state.phase = 'PLAYING';
    state.lastEventText = `SLAP!! ${myName} caught ${reason} and scooped ${captured} cards!`;
    return { changed: true, clearTimers: true, slapType: 'valid' };
  }

  // False slap!
  state.burnCount += 1;
  if (myDeck.length === 0) {
    state.phase = 'GAME_OVER';
    state.winnerSeat = otherSeat;
    state.endedAt = Date.now();
    state.winReason = `${myName} false-slapped on an empty deck!`;
    state.lastEventText = `${otherName} wins the match!`;
    state.lastSlap = {
      id: randomUUID(),
      seat,
      playerName: myName,
      type: 'burn',
      reason: 'False slap on empty!',
      pileCaptured: 0,
      timestamp: Date.now(),
    };
    return { changed: true, clearTimers: true, slapType: 'burn' };
  }

  const toBurn = Math.min(state.config.burnCount, myDeck.length);
  for (let i = 0; i < toBurn; i++) {
    state.pile.unshift(myDeck.shift()!);
  }

  state.lastSlap = {
    id: randomUUID(),
    seat,
    playerName: myName,
    type: 'burn',
    reason: `False slap! Burned ${toBurn} ${toBurn === 1 ? 'card' : 'cards'}`,
    pileCaptured: 0,
    timestamp: Date.now(),
  };

  if (myDeck.length === 0 && state.turnSeat === seat && state.phase === 'PLAYING') {
    state.phase = 'GAME_OVER';
    state.winnerSeat = otherSeat;
    state.endedAt = Date.now();
    state.winReason = `${myName} burned their very last card on a false slap!`;
    state.lastEventText = `${otherName} wins the match!`;
    return { changed: true, clearTimers: true, slapType: 'burn' };
  }

  state.lastEventText = `OOF! ${myName} false-slapped and burned ${toBurn} ${toBurn === 1 ? 'card' : 'cards'} to the bottom!`;
  return { changed: true, clearTimers: false, slapType: 'burn' };
}

export function toErsStateView(state: ErsEngineState): ErsStateView {
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    pileTopCards: state.pile.slice(-4),
    pileCount: state.pile.length,
    player1DeckCount: state.p1Deck.length,
    player2DeckCount: state.p2Deck.length,
    challengeRemaining: state.challengeRemaining,
    challengeSeat: state.challengeSeat,
    challengeIssuerSeat: state.challengeIssuerSeat,
    challengeWinnerSeat: state.challengeWinnerSeat,
    slapCount: state.slapCount,
    burnCount: state.burnCount,
    cardsPlayed: state.cardsPlayed,
    lastSlap: state.lastSlap ? { ...state.lastSlap } : null,
    lastEventText: state.lastEventText,
    winnerSeat: state.winnerSeat,
    winReason: state.winReason,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
