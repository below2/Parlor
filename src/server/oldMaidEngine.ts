import type { Card, OldMaidStateView, Rank } from '../shared/types.ts';
import {
  cardShortLabel,
  createStandard52Deck,
  rankText,
  shuffleCards,
} from './deckUtils.ts';

export interface OldMaidEngineState {
  phase: 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  hands: { 1: Card[]; 2: Card[] };
  removedQueenLabel: string;
  discardedPairCount: number;
  loserSeat: 1 | 2 | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function stripPairs(cards: Card[]): { remaining: Card[]; pairsRemoved: number; pairRanks: Rank[] } {
  const byRank = new Map<Rank, Card[]>();
  for (const c of cards) {
    const arr = byRank.get(c.rank) ?? [];
    arr.push(c);
    byRank.set(c.rank, arr);
  }
  const remaining: Card[] = [];
  let pairsRemoved = 0;
  const pairRanks: Rank[] = [];
  for (const [rank, group] of byRank.entries()) {
    const pairs = Math.floor(group.length / 2);
    pairsRemoved += pairs;
    for (let i = 0; i < pairs; i++) {
      pairRanks.push(rank);
    }
    if (group.length % 2 === 1) {
      remaining.push(group[group.length - 1]);
    }
  }
  return { remaining: shuffleCards(remaining), pairsRemoved, pairRanks };
}

export function createOldMaidMatch(): OldMaidEngineState {
  const deck = createStandard52Deck();
  const queenIdx = deck.findIndex((c) => c.rank === 12);
  const removed = deck.splice(queenIdx, 1)[0]; // 51 cards remain -> 1 unpairable Queen

  const s1 = stripPairs(deck.slice(0, 26));
  const s2 = stripPairs(deck.slice(26));

  return {
    phase: 'PLAYING',
    turnSeat: 1,
    hands: { 1: s1.remaining, 2: s2.remaining },
    removedQueenLabel: cardShortLabel(removed),
    discardedPairCount: s1.pairsRemoved + s2.pairsRemoved,
    loserSeat: null,
    winnerSeat: null,
    lastEventText: `Removed ${cardShortLabel(removed)} and dealt 51 cards! Auto-cleared opening pairs.`,
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleOldMaidAction(
  state: OldMaidEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;

  if (action === 'shuffle') {
    state.hands[seat] = shuffleCards(state.hands[seat]);
    state.lastEventText = `${actorName} scrambled their hand!`;
    return true;
  }

  if (action === 'pick') {
    if (state.turnSeat !== seat) return false;
    const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
    const oppHand = state.hands[oppSeat];
    const body = (payload ?? {}) as { index?: number };
    const idx =
      typeof body.index === 'number' &&
      body.index >= 0 &&
      body.index < oppHand.length
        ? body.index
        : -1;
    if (idx === -1) return false;

    const picked = oppHand.splice(idx, 1)[0];
    const res = stripPairs([...state.hands[seat], picked]);
    state.hands[seat] = res.remaining;
    state.discardedPairCount += res.pairsRemoved;

    const pairNote =
      res.pairRanks.length > 0
        ? ` Paired off ${rankText(res.pairRanks[0])}s!`
        : ' No pair—tucked it in.';

    // Check if either player reached 0 cards
    if (state.hands[oppSeat].length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = oppSeat;
      state.loserSeat = seat;
      state.endedAt = Date.now();
      const oppName = oppSeat === 1 ? p1Name : p2Name;
      state.lastEventText = `${oppName} cleared their hand! ${actorName} is stuck with the Old Maid!`;
      return true;
    }
    if (state.hands[seat].length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = seat;
      state.loserSeat = oppSeat;
      state.endedAt = Date.now();
      const oppName = oppSeat === 1 ? p1Name : p2Name;
      state.lastEventText = `${actorName} cleared their last pair! ${oppName} is stuck with the Old Maid!`;
      return true;
    }

    state.turnSeat = oppSeat;
    state.lastEventText = `${actorName} pulled a mystery card.${pairNote}`;
    return true;
  }

  return false;
}

export function toOldMaidView(
  state: OldMaidEngineState,
  viewerSeat: 1 | 2
): OldMaidStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    myHand: state.hands[viewerSeat],
    opponentCount: state.hands[oppSeat].length,
    removedQueenLabel: state.removedQueenLabel,
    discardedPairCount: state.discardedPairCount,
    loserSeat: state.loserSeat,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
