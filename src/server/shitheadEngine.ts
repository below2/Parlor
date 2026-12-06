import type { Card, ShitheadStateView } from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  rankText,
  sortHand,
} from './deckUtils.ts';

export interface ShitheadEngineState {
  phase: 'SWAPPING' | 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  lockedIn: { 1: boolean; 2: boolean };
  stock: Card[];
  pile: Card[];
  effectiveMinRank: number | null;
  hands: { 1: Card[]; 2: Card[] };
  faceUp: { 1: Card[]; 2: Card[] };
  faceDown: { 1: Card[]; 2: Card[] };
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

export function createShitheadMatch(): ShitheadEngineState {
  const deck = createStandard52Deck();
  return {
    phase: 'SWAPPING',
    turnSeat: 1,
    lockedIn: { 1: false, 2: false },
    faceDown: {
      1: deck.slice(0, 3),
      2: deck.slice(3, 6),
    },
    faceUp: {
      1: sortHand(deck.slice(6, 9)),
      2: sortHand(deck.slice(9, 12)),
    },
    hands: {
      1: sortHand(deck.slice(12, 15)),
      2: sortHand(deck.slice(15, 18)),
    },
    stock: deck.slice(18),
    pile: [],
    effectiveMinRank: null,
    winnerSeat: null,
    lastEventText:
      'Swap cards between your hand and 3 face-up table cards, then click Lock In!',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

function isLegalShitheadRank(
  rank: number,
  effectiveMinRank: number | null
): boolean {
  if (rank === 2 || rank === 10) return true;
  if (effectiveMinRank === null) return true;
  return rank >= effectiveMinRank;
}

function checkFourOfAKindBurn(pile: Card[]): boolean {
  if (pile.length < 4) return false;
  const r = pile[pile.length - 1].rank;
  return (
    pile[pile.length - 2].rank === r &&
    pile[pile.length - 3].rank === r &&
    pile[pile.length - 4].rank === r
  );
}

function refillShitheadHand(state: ShitheadEngineState, seat: 1 | 2): void {
  while (state.hands[seat].length < 3 && state.stock.length > 0) {
    state.hands[seat].push(state.stock.pop()!);
  }
  state.hands[seat] = sortHand(state.hands[seat]);
}

function checkShitheadWin(state: ShitheadEngineState, seat: 1 | 2): boolean {
  return (
    state.hands[seat].length === 0 &&
    state.faceUp[seat].length === 0 &&
    state.faceDown[seat].length === 0
  );
}

export function handleShitheadAction(
  state: ShitheadEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;

  if (state.phase === 'SWAPPING') {
    if (action === 'swap') {
      if (state.lockedIn[seat]) return false;
      const body = (payload ?? {}) as {
        handIndex?: number;
        faceUpIndex?: number;
      };
      const hi = typeof body.handIndex === 'number' ? body.handIndex : -1;
      const fi = typeof body.faceUpIndex === 'number' ? body.faceUpIndex : -1;
      if (
        hi < 0 ||
        hi >= state.hands[seat].length ||
        fi < 0 ||
        fi >= state.faceUp[seat].length
      ) {
        return false;
      }
      const temp = state.hands[seat][hi];
      state.hands[seat][hi] = state.faceUp[seat][fi];
      state.faceUp[seat][fi] = temp;
      state.hands[seat] = sortHand(state.hands[seat]);
      state.faceUp[seat] = sortHand(state.faceUp[seat]);
      return true;
    }

    if (action === 'lockIn') {
      state.lockedIn[seat] = !state.lockedIn[seat];
      if (state.lockedIn[1] && state.lockedIn[2]) {
        state.phase = 'PLAYING';
        state.turnSeat = 1;
        state.lastEventText = `Both locked in! ${p1Name} leads onto an empty pile.`;
      } else {
        state.lastEventText = state.lockedIn[seat]
          ? `${actorName} locked in their table setup.`
          : `${actorName} unlocked their setup to tweak cards.`;
      }
      return true;
    }
    return false;
  }

  // PLAYING phase
  if (state.turnSeat !== seat) return false;

  if (action === 'pickup') {
    if (state.pile.length === 0) return false;
    state.hands[seat] = sortHand([...state.hands[seat], ...state.pile]);
    state.pile = [];
    state.effectiveMinRank = null;
    state.turnSeat = oppSeat;
    state.lastEventText = `${actorName} swallowed the whole discard pile!`;
    return true;
  }

  if (action === 'playCards') {
    const body = (payload ?? {}) as { cardIds?: string[] };
    const ids = Array.isArray(body.cardIds) ? [...new Set(body.cardIds)] : [];
    if (ids.length === 0) return false;

    const usingHand = state.hands[seat].length > 0;
    const usingFaceUp =
      !usingHand && state.stock.length === 0 && state.faceUp[seat].length > 0;

    if (!usingHand && !usingFaceUp) return false;
    const source = usingHand ? state.hands[seat] : state.faceUp[seat];
    const picked = ids
      .map((id) => source.find((c) => c.id === id))
      .filter((c): c is Card => Boolean(c));
    if (picked.length !== ids.length) return false;

    const rank = picked[0].rank;
    if (!picked.every((c) => c.rank === rank)) return false;
    if (!isLegalShitheadRank(rank, state.effectiveMinRank)) return false;

    const remaining = source.filter((c) => !ids.includes(c.id));
    if (usingHand) {
      state.hands[seat] = remaining;
    } else {
      state.faceUp[seat] = remaining;
    }

    state.pile.push(...picked);
    if (usingHand) {
      refillShitheadHand(state, seat);
    }

    if (checkShitheadWin(state, seat)) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.lastEventText = `${actorName} shed their final card and escaped!`;
      return true;
    }

    if (rank === 10 || checkFourOfAKindBurn(state.pile)) {
      state.pile = [];
      state.effectiveMinRank = null;
      state.lastEventText = `${actorName} nuked the pile with ${
        rank === 10 ? 'a 10' : `four ${rankText(rank)}s`
      }! Go again!`;
      return true;
    }

    state.effectiveMinRank = rank === 2 ? 2 : rank;
    state.turnSeat = oppSeat;
    state.lastEventText =
      rank === 2
        ? `${actorName} dropped a 2 and reset the pile!`
        : `${actorName} played ${picked.map(cardShortLabel).join(' ')}.`;
    return true;
  }

  if (action === 'playBlind') {
    if (
      state.hands[seat].length > 0 ||
      state.stock.length > 0 ||
      state.faceUp[seat].length > 0 ||
      state.faceDown[seat].length === 0
    ) {
      return false;
    }
    const body = (payload ?? {}) as { index?: number };
    const idx =
      typeof body.index === 'number' &&
      body.index >= 0 &&
      body.index < state.faceDown[seat].length
        ? body.index
        : 0;

    const card = state.faceDown[seat].splice(idx, 1)[0];
    if (!isLegalShitheadRank(card.rank, state.effectiveMinRank)) {
      // Failed blind flip: scoop flipped card + pile into hand!
      state.hands[seat] = sortHand([...state.pile, card]);
      state.pile = [];
      state.effectiveMinRank = null;
      state.turnSeat = oppSeat;
      state.lastEventText = `${actorName} blind-flipped ${cardShortLabel(card)} — too low! Ate the whole pile!`;
      return true;
    }

    state.pile.push(card);
    if (checkShitheadWin(state, seat)) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.endedAt = Date.now();
      state.lastEventText = `${actorName} nailed the final blind flip (${cardShortLabel(card)}) and WON!`;
      return true;
    }

    if (card.rank === 10 || checkFourOfAKindBurn(state.pile)) {
      state.pile = [];
      state.effectiveMinRank = null;
      state.lastEventText = `${actorName} blind-flipped ${cardShortLabel(card)} and nuked the pile! Go again!`;
      return true;
    }

    state.effectiveMinRank = card.rank === 2 ? 2 : card.rank;
    state.turnSeat = oppSeat;
    state.lastEventText = `${actorName} lucked out with blind ${cardShortLabel(card)}!`;
    return true;
  }

  return false;
}

export function toShitheadView(
  state: ShitheadEngineState,
  viewerSeat: 1 | 2
): ShitheadStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    myLockedIn: state.lockedIn[viewerSeat],
    oppLockedIn: state.lockedIn[oppSeat],
    stockCount: state.stock.length,
    pileTop:
      state.pile.length > 0 ? state.pile[state.pile.length - 1] : null,
    pileCount: state.pile.length,
    effectiveMinRank: state.effectiveMinRank,
    myHand: state.hands[viewerSeat],
    myFaceUp: state.faceUp[viewerSeat],
    myFaceDownCount: state.faceDown[viewerSeat].length,
    opponentHandCount: state.hands[oppSeat].length,
    opponentFaceUp: state.faceUp[oppSeat],
    opponentFaceDownCount: state.faceDown[oppSeat].length,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
