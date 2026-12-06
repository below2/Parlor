import type { GameCatalogItem, GameId } from './types.ts';

export const GAME_CATALOG: GameCatalogItem[] = [
  {
    id: 'war',
    name: 'War',
    category: 'Pure Luck Duel',
    tagline: 'Simultaneous card flips, sudden ties, and wildly oversized pots.',
    description:
      'Zero strategy, maximum yelling. Flip your top card at the exact same time—bigger card eats the pot. Ties spark an unhinged War escalation.',
    playerRange: '2 Players',
    durationLabel: '5–15 min',
    status: 'available',
    rulesSummary: [
      'A 52-card deck is shuffled and split evenly (26 each, or 13 each in Brisk mode).',
      'Both players flip their top card simultaneously into the battle pit.',
      'Ranks follow Ace-high order (2 lowest up to Ace highest); suits do not matter.',
      'Tied ranks trigger War: slam 3 face-down cards (or 1 in Fast mode) plus 1 decisive face-up card.',
      'Winner scoops the entire pile until one friend owns every card.',
    ],
  },
  {
    id: 'egyptian-ratscrew',
    name: 'Egyptian Ratscrew',
    category: 'Reflex Slap Chaos',
    tagline: 'Take turns flipping onto a central pile and race to slap patterns first.',
    description:
      'High-speed slap warfare. Play face cards to force your friend into paying up, or ambush the center pile on Doubles and Sandwiches before they blink.',
    playerRange: '2 Players',
    durationLabel: '5–12 min',
    status: 'available',
    rulesSummary: [
      'Both players start with 26 face-down cards and take turns playing 1 card face-up onto the center pile.',
      'Face cards trigger a challenge: Jack = 1 chance, Queen = 2, King = 3, Ace = 4 for the opponent to play another face card.',
      'If the challenged player runs out of chances without playing a face card, the challenger claims the pile (unless someone slaps!).',
      'At ANY moment, either player can SLAP on Doubles (7-7), Sandwiches (K-4-K), or enabled bonus rules (Tens / Marriage).',
      'False slaps burn 1 or 2 cards straight to the bottom of the pile. First player to hold all 52 cards wins!',
    ],
  },
  {
    id: 'gin-rummy',
    name: 'Gin Rummy',
    category: 'Brainy Melds',
    tagline: 'Draw, discard, and secretly hoard sets until you knock.',
    description:
      'Classic ten-card melding duel for when you want to pretend you are thinking really hard before losing anyway.',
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
    tagline: 'Match suit or rank and drop sneaky eights to ruin plans.',
    description:
      'Fast-paced shedding showdown where eights let you hijack the active suit whenever your friend looks comfortable.',
    playerRange: '2 Players',
    durationLabel: '8–12 min',
    status: 'upcoming',
    rulesSummary: [
      'Both players start with 7 cards and a single face-up starter card.',
      'Play a card matching the active suit or rank, or draw from the stock.',
      'Play any Eight as a wild card and call out the new active suit.',
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    category: 'Panic Reflex',
    tagline: 'No turns at all—just frantic ascending and descending drops.',
    description:
      'Zero-turn reflex sprint where both players dump cards onto twin center piles as fast as humanly possible.',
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
