import { useEffect, useRef, useState } from 'react';
import type { RoomView, Suit } from '../shared/types.ts';
import { playCardFlipSound, playVictorySound } from '../utils/sound.ts';
import { DrinkAlertBanner } from './DrinkAlertBanner.tsx';
import { GameTableShell } from './GameTableShell.tsx';
import { CardBack, PlayingCard } from './PlayingCard.tsx';

interface Props {
  room: RoomView;
  onAction: (action: string, payload?: unknown) => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
}

const IRISH_STEPS = [
  '1 · Red / Black (2 sips)',
  '2 · Higher / Lower (4 sips)',
  '3 · Inside / Outside (6 sips)',
  '4 · Guess Suit (8 sips)',
];

function IrishGuessButtons({
  step,
  disabled,
  onPick,
}: {
  step: number;
  disabled: boolean;
  onPick: (choice: string) => void;
}) {
  if (step === 0) {
    return (
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPick('red')}
          className="rounded-xl border-2 border-[#18181B] bg-[#EF4444] px-5 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          Red (♥ ♦)
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPick('black')}
          className="rounded-xl border-2 border-[#18181B] bg-[#18181B] px-5 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_#FACC15] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          Black (♠ ♣)
        </button>
      </div>
    );
  }
  if (step === 1) {
    return (
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPick('higher')}
          className="rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          Higher
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPick('lower')}
          className="rounded-xl border-2 border-[#18181B] bg-[#FF6B35] px-5 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          Lower
        </button>
      </div>
    );
  }
  if (step === 2) {
    return (
      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPick('inside')}
          className="rounded-xl border-2 border-[#18181B] bg-[#38BDF8] px-5 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          Inside Between
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onPick('outside')}
          className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 cursor-pointer disabled:opacity-50 whitespace-nowrap"
        >
          Outside Range
        </button>
      </div>
    );
  }

  const suits: { id: Suit; label: string; red: boolean }[] = [
    { id: 'spades', label: '♠ Spades', red: false },
    { id: 'hearts', label: '♥ Hearts', red: true },
    { id: 'diamonds', label: '♦ Diamonds', red: true },
    { id: 'clubs', label: '♣ Clubs', red: false },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {suits.map((s) => (
        <button
          key={s.id}
          type="button"
          disabled={disabled}
          onClick={() => onPick(s.id)}
          className={`rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-sm font-bold shadow-[2px_2px_0_#18181B] hover:bg-[#FEF08A] cursor-pointer disabled:opacity-50 whitespace-nowrap ${
            s.red ? 'text-[#DC2626]' : 'text-[#18181B]'
          }`}
        >
          {s.label}
        </button>
      ))}
    </div>
  );
}

export function IrishPokerView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.irishPokerState;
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

  const myCards = mySeat === 1 ? s.p1Cards : s.p2Cards;
  const oppCards = oppSeat === 1 ? s.p1Cards : s.p2Cards;
  const myStep = s.guessStep[mySeat];
  const myTurnGuess = s.phase === 'GUESSING' && s.turnSeat === mySeat;
  const activeFlipCard =
    s.activeFlipIndex >= 0 ? s.flipRow[s.activeFlipIndex]?.card : null;

  return (
    <GameTableShell
      room={room}
      gameTitle="Irish Poker"
      subtitle={`Stage: ${s.phase.replace('_', ' ')} · Right = Give · Wrong = Drink`}
      lastEventText={s.lastEventText}
      taunts={[
        'GIVE 8 SIPS!!',
        'NOT A TAKE CARD!',
        'NAILED THE SUIT!',
        'DOUBLE MATCH!!',
      ]}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={`Irish Poker Complete! ${meName}: ${s.sipsTotal[mySeat]} sips · ${oppName}: ${s.sipsTotal[oppSeat]} sips`}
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

      {/* Stage 1 Guessing Controls OR Stage 2 Give/Take Flip Row */}
      {s.phase === 'GUESSING' ? (
        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[#FEF08A]">
              Stage 1 · 4-Card Stakes (2 / 4 / 6 / 8 Sips)
            </h2>
            <p className="text-xs font-semibold text-white/85">
              {myTurnGuess
                ? `Your Turn — ${IRISH_STEPS[myStep]} (Right = give to ${oppName}, Wrong = drink!)`
                : `Waiting on ${oppName} to make their guess...`}
            </p>
          </div>
          {myTurnGuess && (
            <IrishGuessButtons
              step={myStep}
              disabled={!myTurnGuess}
              onPick={(choice) => {
                playCardFlipSound(muted);
                onAction('guess', { choice });
              }}
            />
          )}
        </div>
      ) : (
        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#FEF08A]">
                Stage 2 · Give &amp; Take Flip Row
              </h2>
              <p className="text-xs font-semibold text-white/85">
                Match the flipped rank in your hand: GIVE cards dish sips out, TAKE cards drink them yourself!
              </p>
            </div>
            {s.phase === 'FLIP_ROW' && (
              <button
                type="button"
                onClick={() => {
                  playCardFlipSound(muted);
                  onAction('flipNext');
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 transition-transform cursor-pointer whitespace-nowrap"
              >
                Flip Row Card ({s.activeFlipIndex + 2}/8)
              </button>
            )}
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5 justify-items-center">
            {s.flipRow.map((slot) => {
              const isCurrent = slot.index === s.activeFlipIndex;
              return (
                <div
                  key={slot.index}
                  className="flex flex-col items-center gap-1.5"
                >
                  <span
                    className={`rounded-md border border-[#18181B] px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums whitespace-nowrap ${
                      slot.type === 'GIVE'
                        ? 'bg-[#16A34A] text-white'
                        : 'bg-[#FF6B35] text-white'
                    }`}
                  >
                    {slot.type} {slot.sips}
                  </span>
                  {slot.card ? (
                    <PlayingCard
                      card={slot.card}
                      size="xs"
                      highlight={isCurrent ? 'winner' : 'neutral'}
                    />
                  ) : (
                    <CardBack size="xs" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Both 4-Card Hands */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-2.5">
          <p className="text-xs font-bold text-[#FEF08A]">
            {meName}&apos;s 4-Card Hand ({myCards.length}/4)
          </p>
          <div className="flex flex-wrap gap-2.5 min-h-[112px] items-center">
            {myCards.map((c) => {
              const isMatch =
                activeFlipCard !== null &&
                activeFlipCard !== undefined &&
                c.rank === activeFlipCard.rank;
              return (
                <PlayingCard
                  key={c.id}
                  card={c}
                  size="sm"
                  highlight={isMatch ? 'winner' : 'neutral'}
                />
              );
            })}
            {Array.from({ length: Math.max(0, 4 - myCards.length) }).map(
              (_, i) => (
                <CardBack key={i} size="sm" />
              )
            )}
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-2.5">
          <p className="text-xs font-bold text-white/90">
            {oppName}&apos;s 4-Card Hand ({oppCards.length}/4)
          </p>
          <div className="flex flex-wrap gap-2.5 min-h-[112px] items-center">
            {oppCards.map((c) => {
              const isMatch =
                activeFlipCard !== null &&
                activeFlipCard !== undefined &&
                c.rank === activeFlipCard.rank;
              return (
                <PlayingCard
                  key={c.id}
                  card={c}
                  size="sm"
                  highlight={isMatch ? 'winner' : 'neutral'}
                />
              );
            })}
            {Array.from({ length: Math.max(0, 4 - oppCards.length) }).map(
              (_, i) => (
                <CardBack key={i} size="sm" />
              )
            )}
          </div>
        </div>
      </div>
    </GameTableShell>
  );
}
