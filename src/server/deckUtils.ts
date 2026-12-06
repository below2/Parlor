import { randomInt } from 'node:crypto';
import type { Card, GinMeldGroup, Rank, Suit } from '../shared/types.ts';

export const SUITS: Suit[] = ['spades', 'hearts', 'diamonds', 'clubs'];
export const RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export function createStandard52Deck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  return shuffleCards(deck);
}

export function rankText(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'Ace';
    case 13:
      return 'King';
    case 12:
      return 'Queen';
    case 11:
      return 'Jack';
    default:
      return String(rank);
  }
}

export function shortRankText(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'A';
    case 13:
      return 'K';
    case 12:
      return 'Q';
    case 11:
      return 'J';
    default:
      return String(rank);
  }
}

export function suitIcon(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
  }
}

export function cardShortLabel(card: Card): string {
  return `${shortRankText(card.rank)}${suitIcon(card.suit)}`;
}

export function sortHand(cards: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = {
    spades: 0,
    hearts: 1,
    clubs: 2,
    diamonds: 3,
  };
  return [...cards].sort((a, b) => {
    const ar = a.rank === 14 ? 14 : a.rank;
    const br = b.rank === 14 ? 14 : b.rank;
    if (ar !== br) return ar - br;
    return suitOrder[a.suit] - suitOrder[b.suit];
  });
}

export function ginDeadwoodValue(card: Card): number {
  if (card.rank === 14) return 1;
  if (card.rank >= 10) return 10;
  return card.rank;
}

export function aceLowValue(rank: Rank): number {
  return rank === 14 ? 1 : rank;
}

export function isValidSet(cards: Card[]): boolean {
  if (cards.length < 3 || cards.length > 4) return false;
  const r = cards[0].rank;
  const suits = new Set(cards.map((c) => c.suit));
  return cards.every((c) => c.rank === r) && suits.size === cards.length;
}

export function isValidRun(cards: Card[], allowAceHigh = false): boolean {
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

  if (checkOrder(cards.map((c) => aceLowValue(c.rank)))) {
    return true;
  }
  if (allowAceHigh && checkOrder(cards.map((c) => c.rank))) {
    return true;
  }
  return false;
}

export function sortRunCards(cards: Card[], allowAceHigh = false): Card[] {
  const lowSorted = [...cards].sort(
    (a, b) => aceLowValue(a.rank) - aceLowValue(b.rank)
  );
  let lowValid = true;
  for (let i = 1; i < lowSorted.length; i++) {
    if (
      aceLowValue(lowSorted[i].rank) !==
      aceLowValue(lowSorted[i - 1].rank) + 1
    ) {
      lowValid = false;
      break;
    }
  }
  if (lowValid || !allowAceHigh) return lowSorted;
  return [...cards].sort((a, b) => a.rank - b.rank);
}

export function solveBestGinMelds(hand: Card[]): {
  melds: GinMeldGroup[];
  deadwood: Card[];
  deadwoodPoints: number;
} {
  const n = hand.length;
  interface CandidateMeld {
    mask: number;
    group: GinMeldGroup;
  }
  const candidates: CandidateMeld[] = [];

  // 1. All 3-of-a-kind and 4-of-a-kind sets
  const byRank = new Map<Rank, number[]>();
  hand.forEach((c, idx) => {
    const list = byRank.get(c.rank) ?? [];
    list.push(idx);
    byRank.set(c.rank, list);
  });

  for (const indices of byRank.values()) {
    if (indices.length >= 3) {
      if (indices.length === 3) {
        const mask = (1 << indices[0]) | (1 << indices[1]) | (1 << indices[2]);
        candidates.push({
          mask,
          group: { type: 'set', cards: indices.map((i) => hand[i]) },
        });
      } else {
        // 4-set and each 3-subset
        const allMask = indices.reduce((m, i) => m | (1 << i), 0);
        candidates.push({
          mask: allMask,
          group: { type: 'set', cards: indices.map((i) => hand[i]) },
        });
        for (let skip = 0; skip < indices.length; skip++) {
          const sub = indices.filter((_, idx) => idx !== skip);
          const mask = sub.reduce((m, i) => m | (1 << i), 0);
          candidates.push({
            mask,
            group: { type: 'set', cards: sub.map((i) => hand[i]) },
          });
        }
      }
    }
  }

  // 2. All same-suit runs (Ace low: A=1..K=13)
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

  const totalPoints = hand.reduce((sum, c) => sum + ginDeadwoodValue(c), 0);
  let bestMeldedPoints = 0;
  let bestChoice: CandidateMeld[] = [];

  const search = (
    idx: number,
    usedMask: number,
    meldedPts: number,
    chosen: CandidateMeld[]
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
    deadwood: sortHand(deadwood),
    deadwoodPoints: totalPoints - bestMeldedPoints,
  };
}

export function applyGinLayoffs(
  knockerMelds: GinMeldGroup[],
  defenderDeadwood: Card[]
): { updatedMelds: GinMeldGroup[]; remainingDeadwood: Card[]; remainingPoints: number } {
  const melds = knockerMelds.map((m) => ({
    type: m.type,
    cards: [...m.cards],
  }));
  const remaining = [...defenderDeadwood];

  let changed = true;
  while (changed) {
    changed = false;
    for (let i = remaining.length - 1; i >= 0; i--) {
      const card = remaining[i];
      for (const meld of melds) {
        if (meld.type === 'set' && meld.cards.length === 3 && card.rank === meld.cards[0].rank) {
          meld.cards.push(card);
          remaining.splice(i, 1);
          changed = true;
          break;
        }
        if (meld.type === 'run' && card.suit === meld.cards[0].suit) {
          const vals = meld.cards.map((c) => aceLowValue(c.rank));
          const minV = Math.min(...vals);
          const maxV = Math.max(...vals);
          const v = aceLowValue(card.rank);
          if (v === minV - 1 || v === maxV + 1) {
            meld.cards = sortRunCards([...meld.cards, card], false);
            remaining.splice(i, 1);
            changed = true;
            break;
          }
        }
      }
    }
  }

  return {
    updatedMelds: melds,
    remainingDeadwood: sortHand(remaining),
    remainingPoints: remaining.reduce((s, c) => s + ginDeadwoodValue(c), 0),
  };
}
