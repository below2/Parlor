import { randomInt, randomUUID } from 'node:crypto';
import type {
  Card,
  DrinkCue,
  KingsCupStateView,
} from '../shared/types.ts';
import { cardShortLabel, createStandard52Deck } from './deckUtils.ts';

const HOUSE_RULES = [
  'No saying the word "drink" in chat — slip up and sip!',
  'Speak only in questions until the next 5 is drawn.',
  'Little Green Man: pretend to lift the invisible man off your cup before sipping!',
  'No pointing or cursing in table chat!',
  'Every sentence in chat must end with "boss".',
  'Viking Horns: thumb master can yell horns anytime!',
];

const RHYME_WORDS = ['CARD', 'CUP', 'SIP', 'NIGHT', 'DECK', 'KING', 'ACE', 'TABLE'];
const CATEGORIES = [
  'Pizza Toppings',
  'Dog Breeds',
  'Fast Food Chains',
  '80s Bands',
  'Board Games',
  'Ice Cream Flavors',
  'Countries in Europe',
  'Horror Movies',
];

export interface KingsCupEngineState {
  phase: 'PLAYING' | 'RACE' | 'PICK_TARGET' | 'GAME_OVER';
  turnSeat: 1 | 2;
  deck: Card[];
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
  raceSipsPenalty: number;
  pendingAssignSips: number;
  sipsTotal: { 1: number; 2: number };
  drinkCue: DrinkCue | null;
  winnerSeat: 1 | 2 | null;
  lastEventText: string;
  rematchVotes: { 1: boolean; 2: boolean };
  startedAt: number;
  endedAt: number | null;
}

function makeCue(
  targetSeat: 1 | 2 | 'both' | 'none',
  targetLabel: string,
  sips: number,
  headline: string,
  detail: string
): DrinkCue {
  return {
    id: randomUUID(),
    targetSeat,
    targetLabel,
    sips,
    headline,
    detail,
    timestamp: Date.now(),
  };
}

export function createKingsCupMatch(): KingsCupEngineState {
  return {
    phase: 'PLAYING',
    turnSeat: 1,
    deck: createStandard52Deck(),
    currentCard: null,
    currentRuleTitle: 'Ring of Fire Ready',
    currentRuleDesc: 'Draw the first card from the 52-card circle!',
    kingsDrawn: 0,
    activeHouseRule: null,
    thumbMasterSeat: null,
    questionMasterSeat: null,
    raceLabel: null,
    raceWinnerSeat: null,
    raceClicks: { 1: false, 2: false },
    raceSipsPenalty: 1,
    pendingAssignSips: 0,
    sipsTotal: { 1: 0, 2: 0 },
    drinkCue: null,
    winnerSeat: null,
    lastEventText: '52 cards around the cup! Seat 1 draws first.',
    rematchVotes: { 1: false, 2: false },
    startedAt: Date.now(),
    endedAt: null,
  };
}

export function handleKingsCupAction(
  state: KingsCupEngineState,
  seat: 1 | 2,
  action: string,
  payload: unknown,
  p1Name: string,
  p2Name: string
): boolean {
  if (state.phase === 'GAME_OVER') return false;
  const actorName = seat === 1 ? p1Name : p2Name;
  const oppSeat: 1 | 2 = seat === 1 ? 2 : 1;
  const oppName = oppSeat === 1 ? p1Name : p2Name;

  if (action === 'raceClick' && state.phase === 'RACE') {
    if (state.raceClicks[seat]) return false;
    state.raceClicks[seat] = true;
    if (state.raceWinnerSeat === null) {
      state.raceWinnerSeat = seat;
      const sips = state.raceSipsPenalty;
      state.sipsTotal[oppSeat] += sips;
      state.phase = 'PLAYING';
      state.drinkCue = makeCue(
        oppSeat,
        oppName,
        sips,
        `TOO SLOW! ${oppName.toUpperCase()}: DRINK ${sips}!`,
        `${actorName} hit "${state.raceLabel}" first!`
      );
      state.lastEventText = `${actorName} won the "${state.raceLabel}" race! ${oppName} drinks ${sips}!`;
      state.raceLabel = null;
      return true;
    }
    return true;
  }

  if (action === 'triggerThumbRace' && state.phase === 'PLAYING') {
    if (state.thumbMasterSeat !== seat) return false;
    state.phase = 'RACE';
    state.raceLabel = 'THUMB ON TABLE!';
    state.raceWinnerSeat = null;
    state.raceClicks = { 1: false, 2: false };
    state.raceSipsPenalty = 2;
    state.drinkCue = makeCue(
      'both',
      'Speed Race',
      2,
      'THUMB MASTER AMBUSH!',
      `${actorName} dropped their thumb! Last to click loses 2 sips!`
    );
    state.lastEventText = `${actorName} triggered a Thumb Master race!`;
    return true;
  }

  if (action === 'selfPenalty' && state.phase === 'PLAYING') {
    state.sipsTotal[seat] += 1;
    state.drinkCue = makeCue(
      seat,
      actorName,
      1,
      `${actorName.toUpperCase()}: DRINK 1!`,
      'Lost a Rhyme / Category / Question / Rule slip-up!'
    );
    state.lastEventText = `${actorName} took a 1-sip rule penalty!`;
    return true;
  }

  if (action === 'assignTarget' && state.phase === 'PICK_TARGET') {
    if (state.turnSeat !== seat) return false;
    const body = (payload ?? {}) as { targetSeat?: 1 | 2 };
    const target = body.targetSeat === 1 || body.targetSeat === 2 ? body.targetSeat : oppSeat;
    const targetName = target === 1 ? p1Name : p2Name;
    const sips = state.pendingAssignSips;
    state.sipsTotal[target] += sips;
    state.pendingAssignSips = 0;
    state.phase = state.deck.length === 0 ? 'GAME_OVER' : 'PLAYING';
    if (state.phase === 'GAME_OVER') state.endedAt = Date.now();
    state.turnSeat = oppSeat;
    state.drinkCue = makeCue(
      target,
      targetName,
      sips,
      `${targetName.toUpperCase()}: DRINK ${sips}!`,
      `${actorName} assigned ${sips} sips with a 2 (You)!`
    );
    state.lastEventText = `${actorName} sent ${sips} sips straight to ${targetName}!`;
    return true;
  }

  if (action === 'draw' && state.phase === 'PLAYING') {
    if (state.turnSeat !== seat) return false;
    const card = state.deck.pop();
    if (!card) {
      state.phase = 'GAME_OVER';
      state.endedAt = Date.now();
      return true;
    }
    state.currentCard = card;

    switch (card.rank) {
      case 2:
        state.currentRuleTitle = '2 is YOU';
        state.currentRuleDesc = 'Pick a player to take 2 sips!';
        state.phase = 'PICK_TARGET';
        state.pendingAssignSips = 2;
        state.lastEventText = `${actorName} drew ${cardShortLabel(card)} (2 is You) — pick who drinks 2!`;
        return true;

      case 3:
        state.currentRuleTitle = '3 is ME';
        state.currentRuleDesc = `${actorName} drinks 1 sip!`;
        state.sipsTotal[seat] += 1;
        state.drinkCue = makeCue(
          seat,
          actorName,
          1,
          `${actorName.toUpperCase()}: DRINK 1!`,
          `Drew ${cardShortLabel(card)} — 3 is Me!`
        );
        break;

      case 4:
        state.currentRuleTitle = '4 is FLOOR!';
        state.currentRuleDesc = 'Last player to smash the button drinks 1!';
        state.phase = 'RACE';
        state.raceLabel = 'TOUCH THE FLOOR!';
        state.raceWinnerSeat = null;
        state.raceClicks = { 1: false, 2: false };
        state.raceSipsPenalty = 1;
        state.turnSeat = oppSeat;
        state.drinkCue = makeCue(
          'both',
          'Reaction Race',
          1,
          '4 IS FLOOR — CLICK NOW!',
          'Last player to hit TOUCH THE FLOOR drinks 1!'
        );
        state.lastEventText = `${actorName} pulled ${cardShortLabel(card)} — FLOOR RACE!`;
        return true;

      case 5: {
        const rule = HOUSE_RULES[randomInt(HOUSE_RULES.length)];
        state.activeHouseRule = rule;
        state.currentRuleTitle = '5 — Make a Rule';
        state.currentRuleDesc = rule;
        state.sipsTotal[1] += 1;
        state.sipsTotal[2] += 1;
        state.drinkCue = makeCue(
          'both',
          'Both Players',
          1,
          'NEW HOUSE RULE · CHEERS (1 SIP)!',
          rule
        );
        break;
      }

      case 6:
        state.currentRuleTitle = '6 — Table Tax';
        state.currentRuleDesc = 'Both players drink 1 sip!';
        state.sipsTotal[1] += 1;
        state.sipsTotal[2] += 1;
        state.drinkCue = makeCue(
          'both',
          'Both Players',
          1,
          'EVERYBODY DRINK 1!',
          `Drew ${cardShortLabel(card)} — 6 Table Tax!`
        );
        break;

      case 7:
        state.currentRuleTitle = '7 is HEAVEN!';
        state.currentRuleDesc = 'Last player to reach Heaven drinks 1!';
        state.phase = 'RACE';
        state.raceLabel = 'HANDS TO HEAVEN!';
        state.raceWinnerSeat = null;
        state.raceClicks = { 1: false, 2: false };
        state.raceSipsPenalty = 1;
        state.turnSeat = oppSeat;
        state.drinkCue = makeCue(
          'both',
          'Reaction Race',
          1,
          '7 IS HEAVEN — CLICK NOW!',
          'Last player to hit HANDS TO HEAVEN drinks 1!'
        );
        state.lastEventText = `${actorName} pulled ${cardShortLabel(card)} — HEAVEN RACE!`;
        return true;

      case 8:
        state.currentRuleTitle = '8 is MATE';
        state.currentRuleDesc = 'Mates drink together — 1 sip each!';
        state.sipsTotal[1] += 1;
        state.sipsTotal[2] += 1;
        state.drinkCue = makeCue(
          'both',
          'Both Players',
          1,
          'MATES! BOTH DRINK 1!',
          `Drew ${cardShortLabel(card)} — clink glasses and sip!`
        );
        break;

      case 9: {
        const word = RHYME_WORDS[randomInt(RHYME_WORDS.length)];
        state.currentRuleTitle = `9 — Bust a Rhyme: "${word}"`;
        state.currentRuleDesc = `Take turns rhyming with "${word}" in chat—first to blank clicks Penalty!`;
        state.drinkCue = makeCue(
          'none',
          'Rhyme Battle',
          1,
          `RHYME WITH "${word}"!`,
          'Trade rhymes in chat—if you freeze, hit the Penalty button!'
        );
        break;
      }

      case 10: {
        const cat = CATEGORIES[randomInt(CATEGORIES.length)];
        state.currentRuleTitle = `10 — Categories: ${cat}`;
        state.currentRuleDesc = `Name "${cat}" back and forth in chat—first to stall drinks 1!`;
        state.drinkCue = makeCue(
          'none',
          'Categories',
          1,
          `CATEGORY: ${cat.toUpperCase()}`,
          'Trade answers in chat—first person stumped takes 1 sip!'
        );
        break;
      }

      case 11:
        state.thumbMasterSeat = seat;
        state.currentRuleTitle = 'Jack — THUMB MASTER';
        state.currentRuleDesc = `${actorName} is now Thumb Master and can ambush at any moment!`;
        state.drinkCue = makeCue(
          'none',
          actorName,
          0,
          `${actorName.toUpperCase()} IS THUMB MASTER!`,
          'They can trigger a sudden 2-sip Thumb Race anytime!'
        );
        break;

      case 12:
        state.questionMasterSeat = seat;
        state.currentRuleTitle = 'Queen — QUESTION MASTER';
        state.currentRuleDesc = `${actorName} is Question Master! Answer any question in chat and you drink!`;
        state.drinkCue = makeCue(
          'none',
          actorName,
          0,
          `${actorName.toUpperCase()} IS QUESTION MASTER!`,
          `Careful ${oppName}—do not answer ${actorName}'s questions in chat!`
        );
        break;

      case 13:
        state.kingsDrawn += 1;
        if (state.kingsDrawn >= 4) {
          state.currentRuleTitle = "4TH KING — FINISH THE KING'S CUP!";
          state.currentRuleDesc = `${actorName} pulled the 4th King and drinks the entire King's Cup!`;
          state.sipsTotal[seat] += 5;
          state.phase = 'GAME_OVER';
          state.winnerSeat = oppSeat;
          state.endedAt = Date.now();
          state.drinkCue = makeCue(
            seat,
            actorName,
            5,
            `4TH KING! ${actorName.toUpperCase()} FINISHES THE CUP!`,
            `Pulled ${cardShortLabel(card)} — bottoms up (+5 sips)!`
          );
          state.lastEventText = `${actorName} pulled the 4th King (${cardShortLabel(card)})! Game over—finish the cup!`;
          return true;
        }
        state.currentRuleTitle = `King #${state.kingsDrawn}/4 — Pour in the Cup!`;
        state.currentRuleDesc = `${actorName} pours into the center cup and takes 1 sip!`;
        state.sipsTotal[seat] += 1;
        state.drinkCue = makeCue(
          seat,
          actorName,
          1,
          `KING ${state.kingsDrawn}/4 — POUR & SIP 1!`,
          `${4 - state.kingsDrawn} Kings left before someone finishes the cup!`
        );
        break;

      case 14:
        state.currentRuleTitle = 'Ace — WATERFALL!';
        state.currentRuleDesc = `${actorName} starts the Waterfall — keep sipping until they stop!`;
        state.sipsTotal[1] += 2;
        state.sipsTotal[2] += 2;
        state.drinkCue = makeCue(
          'both',
          'Both Players',
          2,
          'WATERFALL!! BOTH DRINK!',
          `${actorName} leads the waterfall—2 big sips each!`
        );
        break;
    }

    if (state.deck.length === 0) {
      state.phase = 'GAME_OVER';
      state.endedAt = Date.now();
      state.lastEventText = `All 52 cards drawn! Last pull: ${cardShortLabel(card)}.`;
    } else {
      state.turnSeat = oppSeat;
      state.lastEventText = `${actorName} drew ${cardShortLabel(card)} — ${state.currentRuleTitle}.`;
    }
    return true;
  }

  return false;
}

export function toKingsCupView(state: KingsCupEngineState): KingsCupStateView {
  return {
    phase: state.phase,
    turnSeat: state.turnSeat,
    deckRemaining: state.deck.length,
    currentCard: state.currentCard,
    currentRuleTitle: state.currentRuleTitle,
    currentRuleDesc: state.currentRuleDesc,
    kingsDrawn: state.kingsDrawn,
    activeHouseRule: state.activeHouseRule,
    thumbMasterSeat: state.thumbMasterSeat,
    questionMasterSeat: state.questionMasterSeat,
    raceLabel: state.raceLabel,
    raceWinnerSeat: state.raceWinnerSeat,
    raceClicks: { ...state.raceClicks },
    pendingAssignSips: state.pendingAssignSips,
    sipsTotal: { ...state.sipsTotal },
    drinkCue: state.drinkCue,
    winnerSeat: state.winnerSeat,
    lastEventText: state.lastEventText,
    rematchVotes: { ...state.rematchVotes },
    startedAt: state.startedAt,
    endedAt: state.endedAt,
  };
}
