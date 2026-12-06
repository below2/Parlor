import type { Card, SpitPileSlot, SpitStateView } from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  shuffleCards,
} from './deckUtils.ts';

interface InternalSpitPile {
  faceDown: Card[];
  topCard: Card | null;
}

export interface SpitEngineState {
  phase: 'PLAYING' | 'FINISH_SLAP' | 'GAME_OVER';
  centerPiles: [Card[], Card[]];
  piles: {
    1: [InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile];
    2: [InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile];
  };
  spitStock: { 1: Card[]; 2: Card[] };
  respitReady: { 1: boolean; 2: boolean };
  finishSlapSeat: 1 | 2 | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function buildTableau(cards26: Card[]): {
  piles: [InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile];
  stock: Card[];
} {
  let cursor = 0;
  const sizes = [1, 2, 3, 4, 5];
  const piles = sizes.map((size) => {
    const slice = cards26.slice(cursor, cursor + size);
    cursor += size;
    const topCard = slice.pop() ?? null;
    return {
      faceDown: slice,
      topCard,
    };
  }) as [InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile];

  return {
    piles,
    stock: cards26.slice(cursor), // 11 cards
  };
}

function isAdjacentSpitRank(a: number, b: number): boolean {
  if (Math.abs(a - b) === 1) return true;
  // Wrap K (13) <-> A (14) <-> 2 (2)
  if ((a === 14 && b === 2) || (a === 2 && b === 14)) return true;
  return false;
}

function flipNextCardIfNeeded(pile: InternalSpitPile): void {
  if (!pile.topCard && pile.faceDown.length > 0) {
    pile.topCard = pile.faceDown.pop()!;
  }
}

export function createSpitMatch(): SpitEngineState {
  const deck = createStandard52Deck();
  const t1 = buildTableau(deck.slice(0, 26));
  const t2 = buildTableau(deck.slice(26));

  // Initial simultaneous SPIT onto the 2 center piles!
  const c0 = t1.stock.pop()!;
  const c1 = t2.stock.pop()!;

  return {
    phase: 'PLAYING',
    centerPiles: [[c0], [c1]],
    piles: { 1: t1.piles, 2: t2.piles },
    spitStock: { 1: t1.stock, 2: t2.stock },
    respitReady: { 1: false, 2: false },
    finishSlapSeat: null,
    winnerSeat: null,
    lastEventText: `SPIT! Center piles open at ${cardShortLabel(c0)} and ${cardShortLabel(c1)} — go!`,
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleSpitAction(
  state: SpitEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;

  if (action === 'finishSlap' && state.phase === 'FINISH_SLAP') {
    if (state.finishSlapSeat !== seat) return false;
    state.phase = 'GAME_OVER';
    state.winnerSeat = seat;
    state.endedAt = Date.now();
    state.lastEventText = `${actorName} cleared all 5 stacks and slammed the center pile first!`;
    return true;
  }

  if (state.phase !== 'PLAYING') return false;

  if (action === 'play') {
    const body = (payload ?? {}) as {
      pileIndex?: number;
      targetCenter?: 0 | 1;
    };
    const pi = typeof body.pileIndex === 'number' ? body.pileIndex : -1;
    const ci = body.targetCenter === 0 || body.targetCenter === 1 ? body.targetCenter : -1;
    if (pi < 0 || pi > 4 || (ci !== 0 && ci !== 1)) return false;

    const slot = state.piles[seat][pi];
    if (!slot.topCard) return false;
    const center = state.centerPiles[ci];
    const centerTop = center[center.length - 1];
    if (centerTop && !isAdjacentSpitRank(slot.topCard.rank, centerTop.rank)) {
      return false;
    }

    const played = slot.topCard;
    slot.topCard = null;
    flipNextCardIfNeeded(slot);
    center.push(played);
    state.respitReady[1] = false;
    state.respitReady[2] = false;

    const clearedAll = state.piles[seat].every(
      (p) => p.topCard === null && p.faceDown.length === 0
    );
    if (clearedAll) {
      state.phase = 'FINISH_SLAP';
      state.finishSlapSeat = seat;
      state.lastEventText = `${actorName} cleared every stack — SLAP a center pile to win!`;
      return true;
    }

    state.lastEventText = `${actorName} slammed ${cardShortLabel(played)} onto Center ${ci === 0 ? 'Left' : 'Right'}!`;
    return true;
  }

  if (action === 'moveEmpty') {
    const body = (payload ?? {}) as { fromPile?: number; toPile?: number };
    const fromIdx = typeof body.fromPile === 'number' ? body.fromPile : -1;
    const toIdx = typeof body.toPile === 'number' ? body.toPile : -1;
    if (fromIdx < 0 || fromIdx > 4 || toIdx < 0 || toIdx > 4 || fromIdx === toIdx) {
      return false;
    }
    const fromSlot = state.piles[seat][fromIdx];
    const toSlot = state.piles[seat][toIdx];
    if (!fromSlot.topCard || toSlot.topCard !== null || toSlot.faceDown.length > 0) {
      return false;
    }
    toSlot.topCard = fromSlot.topCard;
    fromSlot.topCard = null;
    flipNextCardIfNeeded(fromSlot);
    state.lastEventText = `${actorName} uncovered a card into an empty slot.`;
    return true;
  }

  if (action === 'readyRespit') {
    state.respitReady[seat] = !state.respitReady[seat];
    if (state.respitReady[1] && state.respitReady[2]) {
      state.respitReady = { 1: false, 2: false };

      if (state.spitStock[1].length === 0 && state.spitStock[2].length === 0) {
        // Recycle center piles back into Spit Stocks if both stocks ran out
        state.spitStock[1] = shuffleCards(state.centerPiles[0]);
        state.spitStock[2] = shuffleCards(state.centerPiles[1]);
        state.centerPiles = [[], []];
      }

      const c1 = state.spitStock[1].pop();
      const c2 = state.spitStock[2].pop();
      if (c1) state.centerPiles[0].push(c1);
      if (c2) state.centerPiles[1].push(c2);
      state.lastEventText = `SPIT! Fresh center cards: ${c1 ? cardShortLabel(c1) : '—'} and ${c2 ? cardShortLabel(c2) : '—'}!`;
    } else {
      state.lastEventText = state.respitReady[seat]
        ? `${actorName} is ready to Re-Spit!`
        : `${actorName} canceled Re-Spit.`;
    }
    return true;
  }

  return false;
}

export function toSpitView(
  state: SpitEngineState,
  viewerSeat: 1 | 2
): SpitStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  const mapPiles = (
    piles: [InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile, InternalSpitPile]
  ) =>
    piles.map((p) => ({
      faceDownCount: p.faceDown.length,
      topCard: p.topCard,
    })) as [SpitPileSlot, SpitPileSlot, SpitPileSlot, SpitPileSlot, SpitPileSlot];

  const c0 = state.centerPiles[0];
  const c1 = state.centerPiles[1];

  return {
    phase: state.phase,
    centerPiles: [
      c0.length > 0 ? c0[c0.length - 1] : null,
      c1.length > 0 ? c1[c1.length - 1] : null,
    ],
    centerCounts: [c0.length, c1.length],
    myPiles: mapPiles(state.piles[viewerSeat]),
    opponentPiles: mapPiles(state.piles[oppSeat]),
    myStockCount: state.spitStock[viewerSeat].length,
    opponentStockCount: state.spitStock[oppSeat].length,
    myRespitReady: state.respitReady[viewerSeat],
    oppRespitReady: state.respitReady[oppSeat],
    finishSlapSeat: state.finishSlapSeat,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
