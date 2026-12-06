import { useEffect, useRef, useState } from 'react';
import type { RoomView, Suit } from '../shared/types.ts';
import { playCardFlipSound, playVictorySound } from '../utils/sound.ts';
import { DrinkAlertBanner } from './DrinkAlertBanner.tsx';
import { GameTableShell } from './GameTableShell.tsx';
import { CardBack, PlayingCard, rankLabel, suitChar } from './PlayingCard.tsx';

interface Props {
  room: RoomView;
  onAction: (action: string, payload?: unknown) => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
}

const STEP_LABELS = [
  '1 · Red or Black (1 sip)',
  '2 · Higher or Lower (2 sips)',
  '3 · Inside or Outside (3 sips)',
  '4 · Guess the Suit (4 sips)',
];

function GuessControls({
  step,
  onPick,
  disabled,
}: {
  step: number;
  onPick: (choice: string) => void;
  disabled: boolean;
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

export function RideTheBusView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.rideTheBusState;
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
  const myStep = s.gauntletStep[mySeat];
  const myTurnGauntlet = s.phase === 'GAUNTLET' && s.turnSeat === mySeat;

  const activeSlot =
    s.activePyramidIndex >= 0 ? s.pyramid[s.activePyramidIndex] : null;

  // Group Pyramid rows 4 down to 1 for display
  const pyramidRows: { row: number; sips: number; indices: number[] }[] = [
    { row: 4, sips: 4, indices: [9] },
    { row: 3, sips: 3, indices: [7, 8] },
    { row: 2, sips: 2, indices: [4, 5, 6] },
    { row: 1, sips: 1, indices: [0, 1, 2, 3] },
  ];

  const busRiderName =
    s.busRiderSeat === mySeat ? meName : oppName;

  return (
    <GameTableShell
      room={room}
      gameTitle="Ride the Bus"
      subtitle={`Phase: ${s.phase.replace('_', ' ')} · ${s.deckRemaining} cards left`}
      lastEventText={s.lastEventText}
      taunts={[
        'ALL ABOARD THE BUS!',
        'INSIDE OR OUTSIDE?!',
        'DRINK UP!',
        'GIVE YOU 4 SIPS!',
      ]}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={`Bus Complete! ${meName}: ${s.sipsTotal[mySeat]} sips · ${oppName}: ${s.sipsTotal[oppSeat]} sips`}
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

      {/* PHASE 1: GAUNTLET */}
      {s.phase === 'GAUNTLET' && (
        <div className="space-y-4">
          <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#FEF08A]">
                  Stage 1 · 4-Card Gauntlet
                </h2>
                <p className="text-xs font-semibold text-white/85">
                  {myTurnGauntlet
                    ? `Your Turn — ${STEP_LABELS[myStep]}`
                    : `Waiting on ${oppName} to guess...`}
                </p>
              </div>
              {myTurnGauntlet && (
                <GuessControls
                  step={myStep}
                  disabled={!myTurnGauntlet}
                  onPick={(choice) => {
                    playCardFlipSound(muted);
                    onAction('guess', { choice });
                  }}
                />
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Your Gauntlet Hand */}
              <div className="rounded-xl border-2 border-[#18181B] bg-[#15803D] p-4 space-y-2">
                <p className="text-xs font-bold text-[#FEF08A]">
                  {meName}&apos;s Cards ({myCards.length}/4)
                </p>
                <div className="flex flex-wrap gap-2.5 min-h-[112px] items-center">
                  {myCards.map((c) => (
                    <PlayingCard key={c.id} card={c} size="sm" />
                  ))}
                  {Array.from({ length: Math.max(0, 4 - myCards.length) }).map(
                    (_, i) => (
                      <CardBack key={i} size="sm" />
                    )
                  )}
                </div>
              </div>

              {/* Opponent Gauntlet Hand */}
              <div className="rounded-xl border-2 border-[#18181B] bg-[#15803D] p-4 space-y-2">
                <p className="text-xs font-bold text-white/90">
                  {oppName}&apos;s Cards ({oppCards.length}/4)
                </p>
                <div className="flex flex-wrap gap-2.5 min-h-[112px] items-center">
                  {oppCards.map((c) => (
                    <PlayingCard key={c.id} card={c} size="sm" />
                  ))}
                  {Array.from({ length: Math.max(0, 4 - oppCards.length) }).map(
                    (_, i) => (
                      <CardBack key={i} size="sm" />
                    )
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 2: PYRAMID */}
      {s.phase === 'PYRAMID' && (
        <div className="space-y-5">
          <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-bold text-[#FEF08A]">
                  Stage 2 · The Drink Pyramid
                </h2>
                <p className="text-xs font-semibold text-white/85">
                  {activeSlot?.card
                    ? `Active Card: ${rankLabel(activeSlot.card.rank)}${suitChar(
                        activeSlot.card.suit
                      )} — Click any matching ${rankLabel(
                        activeSlot.card.rank
                      )} in your hand to assign ${activeSlot.sips} sips!`
                    : 'Flip from the bottom row up to match ranks and dish out sips!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  playCardFlipSound(muted);
                  onAction('flipPyramid');
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 transition-transform cursor-pointer whitespace-nowrap"
              >
                {s.activePyramidIndex >= 9
                  ? 'Start Bus Ride!'
                  : `Flip Pyramid Card (${Math.max(0, s.activePyramidIndex + 1)}/10)`}
              </button>
            </div>

            {/* 4-Row Visual Pyramid */}
            <div className="space-y-3 py-2">
              {pyramidRows.map((rowMeta) => (
                <div
                  key={rowMeta.row}
                  className="flex flex-wrap items-center justify-center gap-3"
                >
                  <span className="font-mono text-xs font-bold text-[#FEF08A] w-20 text-right hidden sm:inline">
                    {rowMeta.sips} {rowMeta.sips === 1 ? 'Sip' : 'Sips'}
                  </span>
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    {rowMeta.indices.map((idx) => {
                      const slot = s.pyramid[idx];
                      const isCurrent = idx === s.activePyramidIndex;
                      return slot.revealed && slot.card ? (
                        <PlayingCard
                          key={idx}
                          card={slot.card}
                          size="xs"
                          highlight={isCurrent ? 'winner' : 'neutral'}
                        />
                      ) : (
                        <CardBack key={idx} size="xs" />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Hands to Assign Sips */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-2.5">
              <p className="text-xs font-bold text-[#FEF08A]">
                Your Hand ({myCards.length} left) — Click matching rank to dump &amp; assign!
              </p>
              <div className="flex flex-wrap gap-2.5 min-h-[108px] items-center">
                {myCards.length === 0 ? (
                  <span className="text-xs font-bold text-white/80">
                    Hand empty! Safe from the Bus!
                  </span>
                ) : (
                  myCards.map((c) => {
                    const matches =
                      activeSlot?.card !== null &&
                      activeSlot?.card !== undefined &&
                      activeSlot.card.rank === c.rank;
                    return (
                      <div
                        key={c.id}
                        className="flex flex-col items-center gap-1"
                      >
                        <PlayingCard
                          card={c}
                          size="sm"
                          highlight={matches ? 'winner' : 'neutral'}
                          disabled={!matches}
                          onClick={
                            matches
                              ? () => {
                                  playCardFlipSound(muted);
                                  onAction('assignPyramid', { cardId: c.id });
                                }
                              : undefined
                          }
                        />
                        {matches && activeSlot && (
                          <button
                            type="button"
                            onClick={() => {
                              playCardFlipSound(muted);
                              onAction('assignPyramid', { cardId: c.id });
                            }}
                            className="rounded-lg border border-[#18181B] bg-[#FACC15] px-2 py-0.5 text-[10px] font-bold text-[#18181B] cursor-pointer whitespace-nowrap"
                          >
                            Give {activeSlot.sips} Sips
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-2.5">
              <p className="text-xs font-bold text-white/90">
                {oppName}&apos;s Remaining Cards ({oppCards.length} left)
              </p>
              <div className="flex flex-wrap gap-2 min-h-[108px] items-center">
                {oppCards.length === 0 ? (
                  <span className="text-xs font-bold text-white/80">
                    0 cards left!
                  </span>
                ) : (
                  oppCards.map((c) => (
                    <PlayingCard key={c.id} card={c} size="sm" />
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* PHASE 3 & GAME OVER: BUS RIDE */}
      {(s.phase === 'BUS_RIDE' || s.phase === 'GAME_OVER') && (
        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-[#FEF08A]">
                {s.phase === 'GAME_OVER'
                  ? 'Final Bus Journey Complete!'
                  : `Stage 3 · ${busRiderName} Is Riding the Bus!`}
              </h2>
              <p className="text-xs font-semibold text-white/85">
                {s.phase === 'GAME_OVER'
                  ? `${busRiderName} made it off the bus!`
                  : s.busRiderSeat === mySeat
                    ? `Step ${s.busStep + 1} of 4: ${STEP_LABELS[s.busStep]} (Miss = drink & restart!)`
                    : `Watching ${oppName} try to survive 4 straight guesses...`}
              </p>
            </div>
            {s.phase === 'BUS_RIDE' && s.busRiderSeat === mySeat && (
              <GuessControls
                step={s.busStep}
                disabled={false}
                onPick={(choice) => {
                  playCardFlipSound(muted);
                  onAction('guessBus', { choice });
                }}
              />
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 py-2">
            {[0, 1, 2, 3].map((idx) => {
              const card = s.busCards[idx];
              return (
                <div key={idx} className="flex flex-col items-center gap-1.5">
                  <span className="text-[11px] font-bold text-[#FEF08A]">
                    Stop {idx + 1}
                  </span>
                  {card ? (
                    <PlayingCard card={card} size="md" highlight="winner" />
                  ) : (
                    <CardBack size="md" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </GameTableShell>
  );
}
