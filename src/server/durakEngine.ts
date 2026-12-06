import type {
  Card,
  DurakBoutPair,
  DurakStateView,
  Rank,
  Suit,
} from '../shared/types.ts';
import {
  cardShortLabel,
  shuffleCards,
  sortHand,
  SUITS,
  suitIcon,
} from './deckUtils.ts';

const DURAK_RANKS: Rank[] = [6, 7, 8, 9, 10, 11, 12, 13, 14];

export interface DurakEngineState {
  phase: 'PLAYING' | 'GAME_OVER';
  attackerSeat: 1 | 2;
  defenderSeat: 1 | 2;
  trumpSuit: Suit;
  stock: Card[]; // index 0 is the exposed bottom trumpCard
  discardCount: number;
  bout: DurakBoutPair[];
  hands: { 1: Card[]; 2: Card[] };
  winnerSeat: 1 | 2 | 'tie' | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function createDurak36Deck(): Card[] {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of DURAK_RANKS) {
      deck.push({ id: `${suit}-${rank}`, suit, rank });
    }
  }
  return shuffleCards(deck);
}

function canDefendCard(attack: Card, defense: Card, trumpSuit: Suit): boolean {
  if (defense.suit === attack.suit) {
    return defense.rank > attack.rank;
  }
  return defense.suit === trumpSuit && attack.suit !== trumpSuit;
}

function refillHands(
  state: DurakEngineState,
  firstSeat: 1 | 2,
  secondSeat: 1 | 2
): void {
  for (const s of [firstSeat, secondSeat]) {
    while (state.hands[s].length < 6 && state.stock.length > 0) {
      state.hands[s].push(state.stock.pop()!);
    }
    state.hands[s] = sortHand(state.hands[s]);
  }
}

function checkDurakEnd(
  state: DurakEngineState,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.stock.length > 0) return false;
  const e1 = state.hands[1].length === 0;
  const e2 = state.hands[2].length === 0;
  if (!e1 && !e2) return false;

  state.phase = 'GAME_OVER';
  state.endedAt = Date.now();
  if (e1 && e2) {
    state.winnerSeat = 'tie';
    state.lastEventText = 'Both players escaped on the same bout — Draw!';
  } else if (e1) {
    state.winnerSeat = 1;
    state.lastEventText = `${p1Name} emptied their hand! ${p2Name} is the Durak!`;
  } else {
    state.winnerSeat = 2;
    state.lastEventText = `${p2Name} emptied their hand! ${p1Name} is the Durak!`;
  }
  return true;
}

export function createDurakMatch(): DurakEngineState {
  const deck = createDurak36Deck();
  const h1 = sortHand(deck.slice(0, 6));
  const h2 = sortHand(deck.slice(6, 12));
  const rest = deck.slice(12); // index 0 is bottom trump card
  const trumpCard = rest[0];

  return {
    phase: 'PLAYING',
    attackerSeat: 1,
    defenderSeat: 2,
    trumpSuit: trumpCard.suit,
    stock: rest,
    discardCount: 0,
    bout: [],
    hands: { 1: h1, 2: h2 },
    winnerSeat: null,
    lastEventText: `36-card Durak! Trump is ${suitIcon(trumpCard.suit)} (${cardShortLabel(trumpCard)}). ${'Seat 1'} attacks!`,
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleDurakAction(
  state: DurakEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;

  if (action === 'attack') {
    if (seat !== state.attackerSeat) return false;
    const body = (payload ?? {}) as { cardId?: string };
    const idx = state.hands[seat].findIndex((c) => c.id === body.cardId);
    if (idx === -1) return false;

    const undefendedCount = state.bout.filter((b) => b.defense === null).length;
    if (state.bout.length >= 6) return false;
    if (undefendedCount >= state.hands[state.defenderSeat].length) {
      return false;
    }

    const card = state.hands[seat][idx];
    if (state.bout.length > 0) {
      const tableRanks = new Set<Rank>();
      for (const pair of state.bout) {
        tableRanks.add(pair.attack.rank);
        if (pair.defense) tableRanks.add(pair.defense.rank);
      }
      if (!tableRanks.has(card.rank)) return false;
    }

    state.hands[seat].splice(idx, 1);
    state.bout.push({ attack: card, defense: null });

    if (
      state.stock.length === 0 &&
      state.hands[seat].length === 0 &&
      state.bout.every((b) => b.defense !== null)
    ) {
      if (checkDurakEnd(state, p1Name, p2Name)) return true;
    }

    state.lastEventText = `${actorName} attacked with ${cardShortLabel(card)}!`;
    return true;
  }

  if (action === 'defend') {
    if (seat !== state.defenderSeat) return false;
    const body = (payload ?? {}) as { boutIndex?: number; cardId?: string };
    const idx = state.hands[seat].findIndex((c) => c.id === body.cardId);
    if (idx === -1) return false;

    const targetIndex =
      typeof body.boutIndex === 'number' &&
      body.boutIndex >= 0 &&
      body.boutIndex < state.bout.length &&
      state.bout[body.boutIndex].defense === null
        ? body.boutIndex
        : state.bout.findIndex((b) => b.defense === null);

    if (targetIndex === -1) return false;
    const pair = state.bout[targetIndex];
    const card = state.hands[seat][idx];
    if (!canDefendCard(pair.attack, card, state.trumpSuit)) return false;

    state.hands[seat].splice(idx, 1);
    pair.defense = card;
    state.lastEventText = `${actorName} blocked ${cardShortLabel(pair.attack)} with ${cardShortLabel(card)}!`;
    return true;
  }

  if (action === 'beat') {
    if (seat !== state.attackerSeat) return false;
    if (state.bout.length === 0) return false;
    if (state.bout.some((b) => b.defense === null)) return false;

    const clearedCount = state.bout.length * 2;
    state.discardCount += clearedCount;
    state.bout = [];

    const prevAttacker = state.attackerSeat;
    const prevDefender = state.defenderSeat;
    refillHands(state, prevAttacker, prevDefender);

    if (checkDurakEnd(state, p1Name, p2Name)) return true;

    state.attackerSeat = prevDefender;
    state.defenderSeat = prevAttacker;
    const nextName = state.attackerSeat === 1 ? p1Name : p2Name;
    state.lastEventText = `Bito! Bout cleared (${clearedCount} cards). ${nextName} attacks next!`;
    return true;
  }

  if (action === 'take') {
    if (seat !== state.defenderSeat) return false;
    if (state.bout.length === 0) return false;

    const taken: Card[] = [];
    for (const pair of state.bout) {
      taken.push(pair.attack);
      if (pair.defense) taken.push(pair.defense);
    }

    state.hands[seat] = sortHand([...state.hands[seat], ...taken]);
    state.bout = [];
    refillHands(state, state.attackerSeat, state.defenderSeat);

    if (checkDurakEnd(state, p1Name, p2Name)) return true;

    state.lastEventText = `${actorName} scooped ${taken.length} cards! ${
      state.attackerSeat === 1 ? p1Name : p2Name
    } keeps attacking!`;
    return true;
  }

  return false;
}

export function toDurakView(
  state: DurakEngineState,
  viewerSeat: 1 | 2
): DurakStateView {
  const oppSeat: 1 | 2 = viewerSeat === 1 ? 2 : 1;
  return {
    phase: state.phase,
    attackerSeat: state.attackerSeat,
    defenderSeat: state.defenderSeat,
    trumpSuit: state.trumpSuit,
    trumpCard: state.stock.length > 0 ? state.stock[0] : null,
    stockCount: state.stock.length,
    discardCount: state.discardCount,
    bout: state.bout.map((b) => ({ ...b })),
    myHand: state.hands[viewerSeat],
    opponentCount: state.hands[oppSeat].length,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
