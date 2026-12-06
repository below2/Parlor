export type GameId =
  | 'war'
  | 'egyptian-ratscrew'
  | 'gin-rummy'
  | 'crazy-eights'
  | 'speed';

export type Suit = 'spades' | 'hearts' | 'diamonds' | 'clubs';

export type Rank = 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14;

export interface Card {
  id: string;
  suit: Suit;
  rank: Rank;
}

export interface WarConfig {
  deckMode: 'standard' | 'brisk';
  warBurnCount: 3 | 1;
}

export interface ErsConfig {
  tens: boolean;
  marriage: boolean;
  burnCount: 1 | 2;
}

export type WarPhase =
  | 'WAITING_FLIPS'
  | 'REVEALED'
  | 'WAR_WAITING_FLIPS'
  | 'GAME_OVER';

export interface WarBattleSlot {
  faceDownCount: number;
  revealedCard: Card | null;
}

export interface WarStateView {
  phase: WarPhase;
  roundNumber: number;
  warsCount: number;
  largestPotWon: number;
  potCount: number;
  warDepth: number;
  player1DeckCount: number;
  player2DeckCount: number;
  player1Committed: boolean;
  player2Committed: boolean;
  player1Slot: WarBattleSlot;
  player2Slot: WarBattleSlot;
  roundWinnerSeat: 1 | 2 | 'tie' | null;
  winnerSeat: 1 | 2 | null;
  winReason: string | null;
  lastEventText: string;
  rematchVotes: {
    1: boolean;
    2: boolean;
  };
  startedAt: number;
  endedAt: number | null;
}

export type ErsPhase = 'PLAYING' | 'CHALLENGE_WON' | 'GAME_OVER';

export interface ErsSlapBanner {
  id: string;
  seat: 1 | 2;
  playerName: string;
  type: 'valid' | 'burn';
  reason: string;
  pileCaptured: number;
  timestamp: number;
}

export interface ErsStateView {
  phase: ErsPhase;
  turnSeat: 1 | 2;
  pileTopCards: Card[];
  pileCount: number;
  player1DeckCount: number;
  player2DeckCount: number;
  challengeRemaining: number;
  challengeSeat: 1 | 2 | null;
  challengeIssuerSeat: 1 | 2 | null;
  challengeWinnerSeat: 1 | 2 | null;
  slapCount: number;
  burnCount: number;
  cardsPlayed: number;
  lastSlap: ErsSlapBanner | null;
  lastEventText: string;
  winnerSeat: 1 | 2 | null;
  winReason: string | null;
  rematchVotes: {
    1: boolean;
    2: boolean;
  };
  startedAt: number;
  endedAt: number | null;
}

export interface PlayerSeat {
  seat: 1 | 2;
  name: string;
  connected: boolean;
  ready: boolean;
  isHost: boolean;
}

export interface ChatMessage {
  id: string;
  senderSeat: 1 | 2 | 'system';
  senderName: string;
  text: string;
  timestamp: number;
}

export type RoomVisibility = 'public' | 'private';
export type RoomStatus = 'LOBBY' | 'PLAYING';

export interface RoomView {
  code: string;
  visibility: RoomVisibility;
  status: RoomStatus;
  selectedGameId: GameId;
  warConfig: WarConfig;
  ersConfig: ErsConfig;
  players: [PlayerSeat | null, PlayerSeat | null];
  mySeat: 1 | 2 | null;
  warState: WarStateView | null;
  ersState: ErsStateView | null;
  chat: ChatMessage[];
  createdAt: number;
}

export interface PublicTableSummary {
  code: string;
  hostName: string;
  selectedGameId: GameId;
  playerCount: number;
  status: RoomStatus;
  createdAt: number;
}

export interface GameCatalogItem {
  id: GameId;
  name: string;
  category: string;
  tagline: string;
  description: string;
  playerRange: string;
  durationLabel: string;
  status: 'available' | 'upcoming';
  coverImage?: string;
  rulesSummary: string[];
}
