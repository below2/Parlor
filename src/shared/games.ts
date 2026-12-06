import type { GameCatalogItem, GameId } from './types.ts';

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'war',
    name: 'War',
    category: 'Classic Duel',
    tagline: 'Simultaneous card flips, sudden ties, and high-stakes pots.',
    description:
      'Each player begins with an equal face-down stack. Flip your top card at the same time—higher rank sweeps the pot. Matched ranks trigger War with face-down stakes.',
    playerRange: '2 Players',
    durationLabel: '5–15 min',
    status: 'available',
    coverImage: '/src/assets/images/war_game_emblem_1796520918893.jpg',
    rulesSummary: [
      'A standard 52-card deck is shuffled and split evenly (26 each, or 13 each in Brisk mode).',
      'Both players flip their top card simultaneously into the center battle zone.',
      'Ranks follow Ace-high order (2 lowest through Ace highest); suits do not break ties.',
      'On equal rank, War is declared: each player places 3 face-down cards (or 1 in Fast War) plus 1 face-up card.',
      'The winner of the clash collects every card in the center pot until one player holds the entire deck.',
    ],
  },
  {
    id: 'gin-rummy',
    name: 'Gin Rummy',
    category: 'Melding & Sets',
    tagline: 'Draw, discard, and form runs or sets before knocking.',
    description:
      'Classic ten-card melding duel. Optimize deadwood count, read your opponent’s discards, and call Gin at the decisive moment.',
    playerRange: '2 Players',
    durationLabel: '15–25 min',
    status: 'upcoming',
    rulesSummary: [
      'Each player is dealt 10 cards with one face-up discard starter.',
      'Alternate drawing from the stock or discard pile and discarding one card.',
      'Form valid melds of three-or-four-of-a-kind or same-suit runs of three or more.',
      'Knock when unmelded deadwood totals 10 points or less, or declare Gin with zero deadwood.',
    ],
  },
  {
    id: 'crazy-eights',
    name: 'Crazy Eights',
    category: 'Shedding',
    tagline: 'Match suit or rank and play wild eights to empty your hand.',
    description:
      'Fast-paced shedding duel where eights act as wild suit changers. First player to clear every card from hand wins.',
    playerRange: '2 Players',
    durationLabel: '8–12 min',
    status: 'upcoming',
    rulesSummary: [
      'Both players start with 7 cards and a single face-up starter card.',
      'Play a card matching the active suit or rank, or draw from the stock.',
      'Play any Eight as a wild card and nominate the new active suit.',
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    category: 'Real-Time',
    tagline: 'Simultaneous race to empty your hand onto center stacks.',
    description:
      'Zero-turn reflex card game where both players discard ascending or descending ranks onto twin center piles simultaneously.',
    playerRange: '2 Players',
    durationLabel: '3–6 min',
    status: 'upcoming',
    rulesSummary: [
      'Hold up to 5 cards in hand from your personal draw stack.',
      'Play cards one rank higher or lower onto either live center pile without waiting for turns.',
      'Flip replacement center cards together whenever both hands stall.',
    ],
  },
];

export function getGameById(id: GameId): GameCatalogItem {
  return GAME_CATALOG.find((g) => g.id === id) ?? GAME_CATALOG[0];
}
