import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Rank, RoomView } from '../shared/types.ts';
import { playCardFlipSound, playVictorySound } from '../utils/sound.ts';
import { DrinkAlertBanner } from './DrinkAlertBanner.tsx';
import { GameTableShell } from './GameTableShell.tsx';
import { CardBack, PlayingCard, rankLabel } from './PlayingCard.tsx';

interface Props {
  room: RoomView;
  onAction: (action: string, payload?: unknown) => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
}

const ALL_RANKS: Rank[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];

export function FuckTheDealerView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.fuckTheDealerState;
  const [muted, setMuted] = useState(false);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.phase === 'GAME_OVER' && prevPhaseRef.current !== 'GAME_OVER') {
      playVictorySound(muted);
    }
    prevPhaseRef.current = s.phase;
  }, [s, muted]);

  if (!s) return null;
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const meName = room.players[mySeat - 1]?.name ?? 'You';
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';

  const iAmGuesser = s.guesserSeat === mySeat;
  const dealerName = s.dealerSeat === mySeat ? `${meName} (You)` : oppName;
  const guesserName = s.guesserSeat === mySeat ? `${meName} (You)` : oppName;

  const canRankBeGuessed = (rank: Rank): boolean => {
    if (!iAmGuesser || s.phase === 'GAME_OVER') return false;
    if (s.phase === 'GUESS_2' && s.firstGuessRank !== null) {
      if (s.hintDirection === 'HIGHER') return rank > s.firstGuessRank;
      if (s.hintDirection === 'LOWER') return rank < s.firstGuessRank;
    }
    return true;
  };

  return (
    <GameTableShell
      room={room}
      gameTitle="Fuck the Dealer"
      subtitle={`Deck Left: ${s.deckRemaining} · Dealer Miss Streak: ${s.consecutiveMisses}/3`}
      lastEventText={s.lastEventText}
      taunts={[
        'HIGHER OR LOWER?!',
        '3 MISSES — PASS THE DECK!',
        'SNIPED ON TRY 1!!',
        'CHECK THE CARD COUNTER!',
      ]}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={`All 52 Cards Played! ${meName}: ${s.sipsTotal[mySeat]} sips · ${oppName}: ${s.sipsTotal[oppSeat]} sips`}
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      <DrinkAlertBanner
        drinkCue={s.drinkCue}
        mySeat={mySeat}
        meName={meName}
        oppName={oppName}
        sipsTotal={s.sipsTotal}
        muted={muted}
      />

      {/* Roles, Top Deck & Hint Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5">
        <div className="md:col-span-4 space-y-2.5">
          <div className="rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] p-3 text-[#18181B]">
            <p className="text-[11px] font-bold text-[#7C3AED]">Current Roles</p>
            <p className="text-sm font-bold">Dealer: {dealerName}</p>
            <p className="text-sm font-bold">Guesser: {guesserName}</p>
          </div>

          <div className="rounded-xl border-2 border-[#18181B] bg-[#15803D] p-3 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-bold">
              <span>Consecutive Misses Until Swap</span>
              <span className="font-mono tabular-nums">
                {s.consecutiveMisses}/3
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {[1, 2, 3].map((step) => (
                <div
                  key={step}
                  className={`h-3 rounded border border-[#18181B] ${
                    s.consecutiveMisses >= step ? 'bg-[#FF6B35]' : 'bg-white/20'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="md:col-span-4 flex items-center justify-center gap-4">
          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-bold text-[#FEF08A]">
              Hidden Deck ({s.deckRemaining})
            </span>
            <CardBack
              size="md"
              stackedCount={s.deckRemaining > 15 ? 3 : s.deckRemaining > 0 ? 1 : 0}
            />
          </div>

          <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-bold text-white/90">Last Actual</span>
            {s.lastActualCard ? (
              <PlayingCard card={s.lastActualCard} size="md" />
            ) : (
              <div className="w-24 h-36 rounded-xl border-2 border-dashed border-white/40 flex items-center justify-center text-xs text-white/75 text-center px-2">
                Waiting First Guess
              </div>
            )}
          </div>
        </div>

        <div className="md:col-span-4">
          {s.phase === 'GUESS_2' && s.firstGuessRank !== null ? (
            <div className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] p-4 text-[#18181B] space-y-1.5">
              <p className="text-xs font-bold">Try 2 Dealer Hint</p>
              <div className="flex items-center gap-2">
                {s.hintDirection === 'HIGHER' ? (
                  <ArrowUp className="h-7 w-7 text-[#15803D]" />
                ) : (
                  <ArrowDown className="h-7 w-7 text-[#DC2626]" />
                )}
                <p className="font-display text-2xl font-bold">
                  {s.hintDirection} than {rankLabel(s.firstGuessRank)}!
                </p>
              </div>
              <p className="text-xs font-semibold">
                Exact hit = Dealer drinks 2 · Miss = Guesser drinks difference!
              </p>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] p-4 text-[#18181B] space-y-1">
              <p className="text-xs font-bold text-[#15803D]">
                {s.phase === 'GAME_OVER' ? 'Match Complete' : 'Try 1 Stakes'}
              </p>
              <p className="font-display text-xl font-bold">
                {iAmGuesser
                  ? 'Pick Any Rank Below!'
                  : `Waiting on ${oppName}...`}
              </p>
              <p className="text-xs text-zinc-700">
                Try 1 bullseye = Dealer drinks 4! Otherwise Dealer gives Higher/Lower.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Live 13-Rank Guessing & Card-Counting Board */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-[#FEF08A]">
            Rank Picker &amp; Card Counter (2 Low → A High)
          </h3>
          <span className="text-xs font-semibold text-white/85">
            {iAmGuesser
              ? 'Click a rank to submit your guess'
              : `Only ${oppName} (Guesser) clicks ranks`}
          </span>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-7 lg:grid-cols-13 gap-2">
          {ALL_RANKS.map((rank) => {
            const seen = s.seenRankCounts[rank] ?? 0;
            const remaining = Math.max(0, 4 - seen);
            const allowed = canRankBeGuessed(rank);
            const exhausted = remaining === 0;

            return (
              <button
                key={rank}
                type="button"
                disabled={!allowed}
                onClick={() => {
                  playCardFlipSound(muted);
                  onAction('guess', { rank });
                }}
                className={`flex flex-col items-center justify-between rounded-xl border-2 border-[#18181B] p-2.5 transition-transform ${
                  allowed && !exhausted
                    ? 'bg-[#FFFDF2] text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 cursor-pointer'
                    : allowed && exhausted
                      ? 'bg-zinc-200 text-zinc-500 cursor-pointer'
                      : 'bg-white/15 text-white/45 border-white/25 cursor-not-allowed'
                }`}
              >
                <span className="font-mono text-xl font-bold leading-none">
                  {rankLabel(rank)}
                </span>
                <span className="mt-1.5 font-mono text-[10px] font-bold tabular-nums">
                  {remaining}/4 left
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </GameTableShell>
  );
}
