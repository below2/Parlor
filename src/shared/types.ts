export type GameId =
  | 'war'
  | 'egyptian-ratscrew'
  | 'crazy-eights'
  | 'go-fish'
  | 'shithead'
  | 'durak'
  | 'slapjack'
  | 'old-maid'
  | 'gin-rummy'
  | 'rummy'
  | 'golf'
  | 'spit'
  | 'ride-the-bus'
  | 'kings-cup'
  | 'fuck-the-dealer'
  | 'irish-poker';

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

// 1. Crazy Eights
export interface CrazyEightsStateView {
  phase: 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  hasDrawnThisTurn: boolean;
  activeSuit: Suit;
  discardTop: Card;
  discardCount: number;
  stockCount: number;
  myHand: Card[];
  opponentCount: number;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 2. Go Fish
export interface GoFishStateView {
  phase: 'ASK' | 'MUST_FISH' | 'GAME_OVER';
  turnSeat: 1 | 2;
  requestedRank: Rank | null;
  pondCount: number;
  myHand: Card[];
  opponentCount: number;
  myBooks: Rank[];
  opponentBooks: Rank[];
  winnerSeat: 1 | 2 | 'tie' | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 3. Shithead
export interface ShitheadStateView {
  phase: 'SWAPPING' | 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  myLockedIn: boolean;
  oppLockedIn: boolean;
  stockCount: number;
  pileTop: Card | null;
  pileCount: number;
  effectiveMinRank: number | null;
  myHand: Card[];
  myFaceUp: Card[];
  myFaceDownCount: number;
  opponentHandCount: number;
  opponentFaceUp: Card[];
  opponentFaceDownCount: number;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 4. Durak
export interface DurakBoutPair {
  attack: Card;
  defense: Card | null;
}

export interface DurakStateView {
  phase: 'PLAYING' | 'GAME_OVER';
  attackerSeat: 1 | 2;
  defenderSeat: 1 | 2;
  trumpSuit: Suit;
  trumpCard: Card | null;
  stockCount: number;
  discardCount: number;
  bout: DurakBoutPair[];
  myHand: Card[];
  opponentCount: number;
  winnerSeat: 1 | 2 | 'tie' | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 5. Slapjack
export interface SlapjackStateView {
  phase: 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  pileTop: Card | null;
  pileCount: number;
  player1DeckCount: number;
  player2DeckCount: number;
  cardsPlayed: number;
  lastSlap: ErsSlapBanner | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 6. Old Maid
export interface OldMaidStateView {
  phase: 'PLAYING' | 'GAME_OVER';
  turnSeat: 1 | 2;
  myHand: Card[];
  opponentCount: number;
  removedQueenLabel: string;
  discardedPairCount: number;
  loserSeat: 1 | 2 | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 7. Gin Rummy
export interface GinMeldGroup {
  type: 'set' | 'run';
  cards: Card[];
}

export interface GinShowdownResult {
  knockerSeat: 1 | 2;
  isGin: boolean;
  isUndercut: boolean;
  pointsAwarded: number;
  p1Melds: GinMeldGroup[];
  p1Deadwood: Card[];
  p1DeadwoodPoints: number;
  p2Melds: GinMeldGroup[];
  p2Deadwood: Card[];
  p2DeadwoodPoints: number;
}

export interface GinRummyStateView {
  phase: 'DRAW' | 'DISCARD' | 'GAME_OVER';
  turnSeat: 1 | 2;
  stockCount: number;
  discardTop: Card | null;
  discardCount: number;
  justDrewDiscardId: string | null;
  myHand: Card[];
  myOptimalMelds: GinMeldGroup[];
  myDeadwood: Card[];
  myDeadwoodPoints: number;
  opponentCount: number;
  showdown: GinShowdownResult | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 8. Rummy (Straight Rummy)
export interface TableMeld {
  id: string;
  ownerSeat: 1 | 2;
  type: 'set' | 'run';
  cards: Card[];
}

export interface RummyStateView {
  phase: 'DRAW' | 'MELD_OR_DISCARD' | 'GAME_OVER';
  turnSeat: 1 | 2;
  stockCount: number;
  discardTop: Card | null;
  discardCount: number;
  justDrewDiscardId: string | null;
  myHand: Card[];
  opponentCount: number;
  tableMelds: TableMeld[];
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 9. Golf (4-Card Golf)
export interface GolfSlotView {
  faceUp: boolean;
  card: Card | null;
}

export interface GolfStateView {
  phase: 'PEEK' | 'DRAW' | 'DECIDE' | 'GAME_OVER';
  turnSeat: 1 | 2;
  myPeeksLeft: number;
  oppPeeksLeft: number;
  stockCount: number;
  discardTop: Card | null;
  drawnCard: Card | null;
  myGrid: [GolfSlotView, GolfSlotView, GolfSlotView, GolfSlotView];
  opponentGrid: [GolfSlotView, GolfSlotView, GolfSlotView, GolfSlotView];
  finalTurnSeat: 1 | 2 | null;
  myScore: number | null;
  opponentScore: number | null;
  winnerSeat: 1 | 2 | 'tie' | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 10. Spit
export interface SpitPileSlot {
  faceDownCount: number;
  topCard: Card | null;
}

export interface SpitStateView {
  phase: 'PLAYING' | 'FINISH_SLAP' | 'GAME_OVER';
  centerPiles: [Card | null, Card | null];
  centerCounts: [number, number];
  myPiles: [SpitPileSlot, SpitPileSlot, SpitPileSlot, SpitPileSlot, SpitPileSlot];
  opponentPiles: [SpitPileSlot, SpitPileSlot, SpitPileSlot, SpitPileSlot, SpitPileSlot];
  myStockCount: number;
  opponentStockCount: number;
  myRespitReady: boolean;
  oppRespitReady: boolean;
  finishSlapSeat: 1 | 2 | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// Shared Drink Notification Banner for Drinking Card Games
export interface DrinkCue {
  id: string;
  targetSeat: 1 | 2 | 'both' | 'none';
  targetLabel: string;
  sips: number;
  headline: string;
  detail: string;
  timestamp: number;
}

// 11. Ride the Bus
export interface PyramidSlotView {
  row: 1 | 2 | 3 | 4;
  sips: number;
  revealed: boolean;
  card: Card | null;
}

export interface RideTheBusStateView {
  phase: 'GAUNTLET' | 'PYRAMID' | 'BUS_RIDE' | 'GAME_OVER';
  turnSeat: 1 | 2;
  gauntletStep: { 1: number; 2: number };
  p1Cards: Card[];
  p2Cards: Card[];
  pyramid: PyramidSlotView[];
  activePyramidIndex: number;
  busRiderSeat: 1 | 2 | null;
  busStep: number; // 0..3
  busCards: Card[];
  sipsTotal: { 1: number; 2: number };
  deckRemaining: number;
  drinkCue: DrinkCue | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 12. King's Cup
export interface KingsCupStateView {
  phase: 'PLAYING' | 'RACE' | 'PICK_TARGET' | 'GAME_OVER';
  turnSeat: 1 | 2;
  deckRemaining: number;
  currentCard: Card | null;
  currentRuleTitle: string;
  currentRuleDesc: string;
  kingsDrawn: number;
  activeHouseRule: string | null;
  thumbMasterSeat: 1 | 2 | null;
  questionMasterSeat: 1 | 2 | null;
  raceLabel: string | null;
  raceWinnerSeat: 1 | 2 | null;
  raceClicks: { 1: boolean; 2: boolean };
  pendingAssignSips: number;
  sipsTotal: { 1: number; 2: number };
  drinkCue: DrinkCue | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 13. Fuck the Dealer
export interface FuckTheDealerStateView {
  phase: 'GUESS_1' | 'GUESS_2' | 'GAME_OVER';
  dealerSeat: 1 | 2;
  guesserSeat: 1 | 2;
  firstGuessRank: Rank | null;
  hintDirection: 'HIGHER' | 'LOWER' | null;
  lastActualCard: Card | null;
  consecutiveMisses: number;
  deckRemaining: number;
  seenRankCounts: Record<number, number>; // rank 2..14 -> count seen (0..4)
  sipsTotal: { 1: number; 2: number };
  drinkCue: DrinkCue | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

// 14. Irish Poker
export interface IrishPokerRowSlot {
  index: number;
  type: 'GIVE' | 'TAKE';
  sips: number;
  card: Card | null;
}

export interface IrishPokerStateView {
  phase: 'GUESSING' | 'FLIP_ROW' | 'GAME_OVER';
  turnSeat: 1 | 2;
  guessStep: { 1: number; 2: number };
  p1Cards: Card[];
  p2Cards: Card[];
  flipRow: IrishPokerRowSlot[];
  activeFlipIndex: number;
  deckRemaining: number;
  sipsTotal: { 1: number; 2: number };
  drinkCue: DrinkCue | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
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
  crazyEightsState: CrazyEightsStateView | null;
  goFishState: GoFishStateView | null;
  shitheadState: ShitheadStateView | null;
  durakState: DurakStateView | null;
  slapjackState: SlapjackStateView | null;
  oldMaidState: OldMaidStateView | null;
  ginRummyState: GinRummyStateView | null;
  rummyState: RummyStateView | null;
  golfState: GolfStateView | null;
  spitState: SpitStateView | null;
  rideTheBusState: RideTheBusStateView | null;
  kingsCupState: KingsCupStateView | null;
  fuckTheDealerState: FuckTheDealerStateView | null;
  irishPokerState: IrishPokerStateView | null;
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
  deckNote: string;
  accentBg: string;
  isDrinking?: boolean;
  status: 'available';
  rulesSummary: string[];
}
