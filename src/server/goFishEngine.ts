import type { Card, GoFishStateView, Rank } from '../shared/types.ts';
import {
  createStandard52Deck,
  rankText,
  sortHand,
} from './deckUtils.ts';

export interface GoFishEngineState {
  phase: 'ASK' | 'MUST_FISH' | 'GAME_OVER';
  turnSeat: 1 | 2;
  requestedRank: Rank | null;
  pond: Card[];
  hands: { 1: Card[]; 2: Card[] };
  books: { 1: Rank[]; 2: Rank[] };
  winnerSeat: 1 | 2 | 'tie' | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function extractBooks(hand: Card[], books: Rank[]): { hand: Card[]; newBooks: Rank[] } {
  const counts = new Map<Rank, Card[]>();
  for (const c of hand) {
    const arr = counts.get(c.rank) ?? [];
    arr.push(c);
    counts.set(c.rank, arr);
  }
  const newBooks: Rank[] = [];
  const nextHand: Card[] = [];
  for (const [rank, group] of counts.entries()) {
    if (group.length === 4) {
      books.push(rank);
      newBooks.push(rank);
    } else {
      nextHand.push(...group);
    }
  }
  return { hand: sortHand(nextHand), newBooks };
}

function checkGameOver(state: GoFishEngineState, p1Name: string, p2Name: string): boolean {
  const totalBooks = state.books[1].length + state.books[2].length;
  if (totalBooks < 13) return false;
  state.phase = 'GAME_OVER';
  state.endedAt = Date.now();
  if (state.books[1].length > state.books[2].length) {
    state.winnerSeat = 1;
    state.lastEventText = `All 13 books claimed! ${p1Name} wins ${state.books[1].length}–${state.books[2].length}!`;
  } else if (state.books[2].length > state.books[1].length) {
    state.winnerSeat = 2;
    state.lastEventText = `All 13 books claimed! ${p2Name} wins ${state.books[2].length}–${state.books[1].length}!`;
  } else {
    state.winnerSeat = 'tie';
    state.lastEventText = 'Deadlocked tie!';
  }
  return true;
}

function refillEmptyHandIfNeeded(state: GoFishEngineState, seat: 1 | 2): void {
  if (state.hands[seat].length === 0 && state.pond.length > 0) {
    state.hands[seat] = sortHand([state.pond.pop()!]);
  }
}

function ensureTurnHasCards(state: GoFishEngineState): void {
  if (state.phase === 'GAME_OVER') return;
  refillEmptyHandIfNeeded(state, 1);
  refillEmptyHandIfNeeded(state, 2);
  if (state.hands[state.turnSeat].length === 0) {
    const other: 1 | 2 = state.turnSeat === 1 ? 2 : 1;
    if (state.hands[other].length > 0) {
      state.turnSeat = other;
    }
  }
}

export function createGoFishMatch(): GoFishEngineState {
  const deck = createStandard52Deck();
  const books: { 1: Rank[]; 2: Rank[] } = { 1: [], 2: [] };
  const e1 = extractBooks(deck.slice(0, 7), books[1]);
  const e2 = extractBooks(deck.slice(7, 14), books[2]);

  return {
    phase: 'ASK',
    turnSeat: 1,
    requestedRank: null,
    pond: deck.slice(14),
    hands: { 1: e1.hand, 2: e2.hand },
    books,
    winnerSeat: null,
    lastEventText: 'Dealt 7 cards each! Seat 1 goes first—demand a rank!',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleGoFishAction(
  state: GoFishEngineState,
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

  if (action === 'ask' && state.phase === 'ASK') {
    const body = (payload ?? {}) as { rank?: Rank };
    const rank = body.rank;
    if (!rank || !state.hands[seat].some((c) => c.rank === rank)) {
      return false;
    }

    const matches = state.hands[oppSeat].filter((c) => c.rank === rank);
    if (matches.length > 0) {
      state.hands[oppSeat] = sortHand(
        state.hands[oppSeat].filter((c) => c.rank !== rank)
      );
      const combined = [...state.hands[seat], ...matches];
      const extracted = extractBooks(combined, state.books[seat]);
      state.hands[seat] = extracted.hand;
      state.requestedRank = null;

      const bookMsg =
        extracted.newBooks.length > 0
          ? ` Completed Book of ${rankText(extracted.newBooks[0])}s!`
          : '';
      state.lastEventText = `${actorName} took ${matches.length} ${rankText(rank)}${matches.length > 1 ? 's' : ''} from ${oppName}!${bookMsg} Go again!`;

      if (checkGameOver(state, p1Name, p2Name)) return true;
      ensureTurnHasCards(state);
      return true;
    }

    // Opponent didn't have it!
    if (state.pond.length === 0) {
      state.requestedRank = null;
      state.turnSeat = oppSeat;
      ensureTurnHasCards(state);
      state.lastEventText = `${actorName} asked for ${rankText(rank)}s — Pond is empty, turn passes!`;
      return true;
    }

    state.phase = 'MUST_FISH';
    state.requestedRank = rank;
    state.lastEventText = `${oppName} yelled "GO FISH!" on ${rankText(rank)}s!`;
    return true;
  }

  if (action === 'fish' && state.phase === 'MUST_FISH') {
    const fished = state.pond.pop();
    if (!fished) {
      state.phase = 'ASK';
      state.requestedRank = null;
      state.turnSeat = oppSeat;
      ensureTurnHasCards(state);
      return true;
    }

    const askedRank = state.requestedRank;
    const extracted = extractBooks(
      [...state.hands[seat], fished],
      state.books[seat]
    );
    state.hands[seat] = extracted.hand;
    state.phase = 'ASK';
    state.requestedRank = null;

    if (checkGameOver(state, p1Name, p2Name)) return true;

    const bookNote =
      extracted.newBooks.length > 0
        ? ` Book of ${rankText(extracted.newBooks[0])}s!`
        : '';

    if (askedRank !== null && fished.rank === askedRank) {
      ensureTurnHasCards(state);
      state.lastEventText = `${actorName} fished a ${rankText(fished.rank)} — exact match!${bookNote} Go again!`;
    } else {
      state.turnSeat = oppSeat;
      ensureTurnHasCards(state);
      state.lastEventText = `${actorName} went fishing and drew a card.${bookNote}`;
    }
    return true;
  }

  return false;
}

export function toGoFishView(
  state: GoFishEngineState,
  viewerSeat: 1 | 2
): GoFishStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    requestedRank: state.requestedRank,
    pondCount: state.pond.length,
    myHand: state.hands[viewerSeat],
    opponentCount: state.hands[oppSeat].length,
    myBooks: [...state.books[viewerSeat]],
    opponentBooks: [...state.books[oppSeat]],
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
