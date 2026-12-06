import type { Card, GinMeldGroup, Rank, Suit } from './types.ts';

export function aceLowValue(rank: Rank): number {
  return rank === 14 ? 1 : rank;
}

export function ginDeadwoodValue(card: Card): number {
  if (card.rank === 14) return 1;
  if (card.rank >= 10) return 10;
  return card.rank;
}

export function sortHandClient(cards: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 0,
    hearts: 1,
    clubs: 2,
    diamonds: 3,
  };
  return [...cards].sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    return suitOrder[a.suit] - suitOrder[b.suit];
  });
}

export function isValidSetClient(cards: Card[]): boolean {
  if (cards.length < 3 || cards.length > 4) return false;
  const r = cards[0].rank;
  const suits = new Set(cards.map((c) => c.suit));
  return cards.every((c) => c.rank === r) && suits.size === cards.length;
}

export function isValidRunClient(cards: Card[], allowAceHigh = false): boolean {
  if (cards.length < 3) return false;
  const suit = cards[0].suit;
  if (!cards.every((c) => c.suit === suit)) return false;

  const checkOrder = (vals: number[]): boolean => {
    const sorted = [...vals].sort((a, b) => a - b);
    for (let i = 1; i < sorted.length; i++) {
      if (sorted[i] !== sorted[i - 1] + 1) return false;
    }
    return true;
  };

  if (checkOrder(cards.map((c) => aceLowValue(c.rank)))) return true;
  if (allowAceHigh && checkOrder(cards.map((c) => c.rank))) return true;
  return false;
}

export function solveBestGinMeldsClient(hand: Card[]): {
  melds: GinMeldGroup[];
  deadwood: Card[];
  deadwoodPoints: number;
} {
  const n = hand.length;
  interface Cand {
    mask: number;
    group: GinMeldGroup;
  }
  const candidates: Cand[] = [];

  const byRank = new Map<Rank, number[]>();
  hand.forEach((c, idx) => {
    const list = byRank.get(c.rank) ?? [];
    list.push(idx);
    byRank.set(c.rank, list);
  });

  for (const indices of byRank.values()) {
    if (indices.length >= 3) {
      if (indices.length === 3) {
        candidates.push({
          mask: (1 << indices[0]) | (1 << indices[1]) | (1 << indices[2]),
          group: { type: 'set', cards: indices.map((i) => hand[i]) },
        });
      } else {
        candidates.push({
          mask: indices.reduce((m, i) => m | (1 << i), 0),
          group: { type: 'set', cards: indices.map((i) => hand[i]) },
        });
        for (let skip = 0; skip < indices.length; skip++) {
          const sub = indices.filter((_, idx) => idx !== skip);
          candidates.push({
            mask: sub.reduce((m, i) => m | (1 << i), 0),
            group: { type: 'set', cards: sub.map((i) => hand[i]) },
          });
        }
      }
    }
  }

  const bySuit = new Map<Suit, number[]>();
  hand.forEach((c, idx) => {
    const list = bySuit.get(c.suit) ?? [];
    list.push(idx);
    bySuit.set(c.suit, list);
  });

  for (const indices of bySuit.values()) {
    const sorted = [...indices].sort(
      (a, b) => aceLowValue(hand[a].rank) - aceLowValue(hand[b].rank)
    );
    for (let start = 0; start < sorted.length; start++) {
      const runIdx = [sorted[start]];
      let mask = 1 << sorted[start];
      for (let end = start + 1; end < sorted.length; end++) {
        const prevVal = aceLowValue(hand[runIdx[runIdx.length - 1]].rank);
        const curVal = aceLowValue(hand[sorted[end]].rank);
        if (curVal === prevVal + 1) {
          runIdx.push(sorted[end]);
          mask |= 1 << sorted[end];
          if (runIdx.length >= 3) {
            candidates.push({
              mask,
              group: { type: 'run', cards: runIdx.map((i) => hand[i]) },
            });
          }
        } else {
          break;
        }
      }
    }
  }

  const totalPoints = hand.reduce((s, c) => s + ginDeadwoodValue(c), 0);
  let bestMeldedPoints = 0;
  let bestChoice: Cand[] = [];

  const search = (
    idx: number,
    usedMask: number,
    meldedPts: number,
    chosen: Cand[]
  ) => {
    if (meldedPts > bestMeldedPoints) {
      bestMeldedPoints = meldedPts;
      bestChoice = [...chosen];
    }
    for (let i = idx; i < candidates.length; i++) {
      const cand = candidates[i];
      if ((usedMask & cand.mask) !== 0) continue;
      const pts = cand.group.cards.reduce(
        (s, c) => s + ginDeadwoodValue(c),
        0
      );
      chosen.push(cand);
      search(i + 1, usedMask | cand.mask, meldedPts + pts, chosen);
      chosen.pop();
    }
  };

  search(0, 0, 0, []);

  const finalMask = bestChoice.reduce((m, c) => m | c.mask, 0);
  const deadwood: Card[] = [];
  for (let i = 0; i < n; i++) {
    if ((finalMask & (1 << i)) === 0) {
      deadwood.push(hand[i]);
    }
  }

  return {
    melds: bestChoice.map((c) => c.group),
    deadwood: sortHandClient(deadwood),
    deadwoodPoints: totalPoints - bestMeldedPoints,
  };
}
