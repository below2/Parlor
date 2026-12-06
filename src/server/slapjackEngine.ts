import { randomUUID } from 'node:crypto';
import type { Card, ErsSlapBanner, SlapjackStateView } from '../shared/types.ts';
import { cardShortLabel, createStandard52Deck, shuffleCards } from './deckUtils.ts';

export interface SlapjackEngineState {
  phase: 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  decks: { 1: Card[]; 2: Card[] };
  pile: Card[];
  cardsPlayed: number;
  lastSlap: ErsSlapBanner | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

export function createSlapjackMatch(): SlapjackEngineState {
  const deck = createStandard52Deck();
  return {
    phase: 'PLAYING',
    turnSeat: 1,
    decks: {
      1: deck.slice(0, 26),
      2: deck.slice(26),
    },
    pile: [],
    cardsPlayed: 0,
    lastSlap: null,
    winnerSeat: null,
    lastEventText: 'Split 26 cards each! Flip onto the center pile and SLAP Jacks!',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleSlapjackAction(
  state: SlapjackEngineState,
  seat: 1 | 2,
  action: string,
  _payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const oppName = oppSeat === 1 ? p1Name : p2Name;

  if (action === 'flip') {
    if (state.turnSeat !== seat) return false;

    if (state.decks[seat].length === 0) {
      if (state.decks[oppSeat].length > 0) {
        state.turnSeat = oppSeat;
        state.lastEventText = `${actorName} is out of cards—${oppName} keeps flipping!`;
        return true;
      }
      // Both stacks empty without a Jack slapped: split pile evenly to keep going
      const recycled = shuffleCards(state.pile);
      const mid = Math.ceil(recycled.length / 2);
      state.decks[1] = recycled.slice(0, mid);
      state.decks[2] = recycled.slice(mid);
      state.pile = [];
      state.lastEventText = 'Both hands ran dry—reshuffled the center pile!';
      return true;
    }

    const card = state.decks[seat].shift()!;
    state.pile.push(card);
    state.cardsPlayed += 1;

    if (state.decks[oppSeat].length > 0) {
      state.turnSeat = oppSeat;
    } else if (state.decks[seat].length === 0) {
      // Both out of cards on a flip that isn't a Jack -> only wait if it IS a Jack, else reshuffle next
      state.turnSeat = oppSeat;
    }

    state.lastEventText =
      card.rank === 11
        ? `${actorName} flipped ${cardShortLabel(card)} — JACK! SLAP IT!`
        : `${actorName} flipped ${cardShortLabel(card)}.`;
    return true;
  }

  if (action === 'slap') {
    if (state.pile.length === 0) return false;
    const top = state.pile[state.pile.length - 1];

    if (top.rank === 11) {
      const wonCount = state.pile.length;
      state.decks[seat].push(...shuffleCards(state.pile));
      state.pile = [];
      state.lastSlap = {
        id: randomUUID(),
        seat,
        playerName: actorName,
        type: 'valid',
        reason: `Slapped ${cardShortLabel(top)}!`,
        pileCaptured: wonCount,
        timestamp: Date.now(),
      };

      if (state.decks[oppSeat].length === 0) {
        state.phase = 'GAME_OVER';
        state.winnerSeat = seat;
        state.endedAt = Date.now();
        state.lastEventText = `${actorName} slapped the Jack and claimed all 52 cards!`;
        return true;
      }

      state.turnSeat = state.decks[oppSeat].length > 0 ? oppSeat : seat;
      state.lastEventText = `${actorName} slammed the Jack first and scooped ${wonCount} cards!`;
      return true;
    }

    // False slap!
    if (state.decks[seat].length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = oppSeat;
      state.endedAt = Date.now();
      state.lastSlap = {
        id: randomUUID(),
        seat,
        playerName: actorName,
        type: 'burn',
        reason: 'False slap with 0 cards left!',
        pileCaptured: 0,
        timestamp: Date.now(),
      };
      state.lastEventText = `${actorName} false-slapped on an empty stack! ${oppName} wins!`;
      return true;
    }

    const penalty = state.decks[seat].shift()!;
    state.decks[oppSeat].push(penalty);
    state.lastSlap = {
      id: randomUUID(),
      seat,
      playerName: actorName,
      type: 'burn',
      reason: `Not a Jack (${cardShortLabel(top)}) — lost 1 card!`,
      pileCaptured: 0,
      timestamp: Date.now(),
    };
    state.lastEventText = `FALSE SLAP! ${actorName} donated ${cardShortLabel(penalty)} to ${oppName}!`;

    if (state.decks[seat].length === 0 && state.pile.length === 0) {
      state.phase = 'GAME_OVER';
      state.winnerSeat = oppSeat;
      state.endedAt = Date.now();
    }
    return true;
  }

  return false;
}

export function toSlapjackView(state: SlapjackEngineState): SlapjackStateView {
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    pileTop:
      state.pile.length > 0 ? state.pile[state.pile.length - 1] : null,
    pileCount: state.pile.length,
    player1DeckCount: state.decks[1].length,
    player2DeckCount: state.decks[2].length,
    cardsPlayed: state.cardsPlayed,
    lastSlap: state.lastSlap,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
