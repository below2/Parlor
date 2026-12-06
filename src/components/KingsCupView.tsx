import { useEffect, useRef, useState } from 'react';
import { Crown, Hand, Zap } from 'lucide-react';
import type { RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playSlapSuccessSound,
  playVictorySound,
} from '../utils/sound.ts';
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

export function KingsCupView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.kingsCupState;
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
  const myTurn = s.phase === 'PLAYING' && s.turnSeat === mySeat;
  const pickingTarget = s.phase === 'PICK_TARGET' && s.turnSeat === mySeat;
  const isThumbMaster = s.thumbMasterSeat === mySeat;

  return (
    <GameTableShell
      room={room}
      gameTitle="King's Cup"
      subtitle={`Ring Cards Left: ${s.deckRemaining} · Kings Poured: ${s.kingsDrawn}/4`}
      lastEventText={s.lastEventText}
      taunts={[
        'NOT THE 4TH KING!!',
        'WATERFALL!!',
        'TOO SLOW!',
        'DO NOT ANSWER ME!',
      ]}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.kingsDrawn >= 4
          ? `${
              s.winnerSeat === mySeat ? meName : oppName
            } Dodged the 4th King!`
          : "All 52 Cards Cleared — King's Cup Complete!"
      }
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

      {/* Active Reaction Race Banner */}
      {s.phase === 'RACE' && s.raceLabel && (
        <div className="rounded-2xl border-3 border-[#18181B] bg-[#FACC15] p-5 text-center shadow-[5px_5px_0_#18181B] space-y-3">
          <p className="font-display text-2xl sm:text-3xl font-bold text-[#18181B]">
            {s.raceLabel}
          </p>
          <p className="text-xs font-bold text-[#18181B]/80">
            Last player to smash this button has to drink!
          </p>
          <button
            type="button"
            disabled={s.raceClicks[mySeat]}
            onClick={() => {
              playSlapSuccessSound(muted);
              onAction('raceClick');
            }}
            className="inline-flex items-center justify-center gap-2 rounded-2xl border-3 border-[#18181B] bg-[#FF6B35] px-8 py-4 font-display text-2xl font-bold text-white shadow-[4px_4px_0_#18181B] hover:-translate-y-0.5 active:translate-y-0.5 cursor-pointer disabled:opacity-50"
          >
            <Zap className="h-6 w-6" />
            <span>{s.raceClicks[mySeat] ? 'Clicked!' : s.raceLabel}</span>
          </button>
        </div>
      )}

      {/* Pick Target for 2 is You */}
      {pickingTarget && (
        <div className="rounded-2xl border-2 border-[#18181B] bg-[#FEF08A] p-4 text-[#18181B] flex flex-wrap items-center justify-between gap-3">
          <span className="font-display text-lg font-bold">
            2 is YOU! Assign {s.pendingAssignSips} sips:
          </span>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => onAction('assignTarget', { targetSeat: oppSeat })}
              className="rounded-xl border-2 border-[#18181B] bg-[#FF6B35] px-4 py-2 text-sm font-bold text-white shadow-[2px_2px_0_#18181B] cursor-pointer whitespace-nowrap"
            >
              Send {s.pendingAssignSips} to {oppName}
            </button>
            <button
              type="button"
              onClick={() => onAction('assignTarget', { targetSeat: mySeat })}
              className="rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-sm font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] cursor-pointer whitespace-nowrap"
            >
              Take Them Myself
            </button>
          </div>
        </div>
      )}

      {/* Center Ring & Drawn Card */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5">
        <div className="md:col-span-5 flex flex-col items-center gap-3">
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-center gap-1">
              <span className="text-xs font-bold text-[#FEF08A]">
                Ring ({s.deckRemaining})
              </span>
              <CardBack
                size="md"
                stackedCount={s.deckRemaining > 15 ? 3 : s.deckRemaining > 0 ? 1 : 0}
                disabled={!myTurn || s.deckRemaining === 0}
                onClick={() => {
                  playCardFlipSound(muted);
                  onAction('draw');
                }}
                label="Draw from Ring"
              />
            </div>

            <div className="flex flex-col items-center gap-1">
              <span className="text-xs font-bold text-white/90">
                Pulled Card
              </span>
              {s.currentCard ? (
                <PlayingCard card={s.currentCard} size="md" highlight="winner" />
              ) : (
                <div className="w-24 h-36 rounded-xl border-2 border-dashed border-white/40 flex items-center justify-center text-xs text-white/75 text-center px-2">
                  Draw First Card
                </div>
              )}
            </div>
          </div>

          {s.phase === 'PLAYING' && (
            <button
              type="button"
              disabled={!myTurn}
              onClick={() => {
                playCardFlipSound(muted);
                onAction('draw');
              }}
              className="w-full max-w-[240px] rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 transition-transform cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {myTurn ? 'Draw Card from Ring' : `Waiting on ${oppName}...`}
            </button>
          )}
        </div>

        {/* Rule Card & King's Cup Meter */}
        <div className="md:col-span-7 space-y-4">
          <div className="rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] p-4 text-[#18181B] space-y-1.5">
            <p className="text-xs font-bold text-[#7C3AED]">Active Card Rule</p>
            <h2 className="font-display text-2xl font-bold leading-tight">
              {s.currentRuleTitle}
            </h2>
            <p className="text-sm font-medium text-zinc-700">
              {s.currentRuleDesc}
            </p>
          </div>

          {/* 4-King Cup Tracker */}
          <div className="rounded-xl border-2 border-[#18181B] bg-[#15803D] p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="inline-flex items-center gap-1.5 text-[#FEF08A]">
                <Crown className="h-4 w-4" />
                <span>King&apos;s Cup Progress (4th King Drinks It All!)</span>
              </span>
              <span className="font-mono tabular-nums">{s.kingsDrawn}/4</span>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((num) => (
                <div
                  key={num}
                  className={`h-8 rounded-lg border-2 border-[#18181B] flex items-center justify-center font-mono text-xs font-bold ${
                    s.kingsDrawn >= num
                      ? 'bg-[#FF6B35] text-white'
                      : 'bg-white/15 text-white/60'
                  }`}
                >
                  K{num}
                </div>
              ))}
            </div>
          </div>

          {/* Active Table Masters, House Rule & Quick Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border-2 border-[#18181B] bg-white/10 p-3 space-y-1">
              <p className="font-bold text-[#FEF08A]">Active Masters</p>
              <p>
                Thumb Master:{' '}
                <span className="font-bold">
                  {s.thumbMasterSeat === mySeat
                    ? `${meName} (You!)`
                    : s.thumbMasterSeat === oppSeat
                      ? oppName
                      : 'None'}
                </span>
              </p>
              <p>
                Question Master:{' '}
                <span className="font-bold">
                  {s.questionMasterSeat === mySeat
                    ? `${meName} (You!)`
                    : s.questionMasterSeat === oppSeat
                      ? oppName
                      : 'None'}
                </span>
              </p>
            </div>

            <div className="rounded-xl border-2 border-[#18181B] bg-white/10 p-3 space-y-1">
              <p className="font-bold text-[#FEF08A]">Current House Rule (5)</p>
              <p className="text-white/90">
                {s.activeHouseRule ?? 'None set yet — draw a 5 to make one!'}
              </p>
            </div>
          </div>

          {s.phase === 'PLAYING' && (
            <div className="flex flex-wrap gap-2.5">
              {isThumbMaster && (
                <button
                  type="button"
                  onClick={() => {
                    playSlapSuccessSound(muted);
                    onAction('triggerThumbRace');
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#7C3AED] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#18181B] hover:-translate-y-0.5 cursor-pointer whitespace-nowrap"
                >
                  <Hand className="h-4 w-4" />
                  <span>Drop Thumb Ambush! (+2 Sips)</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onAction('selfPenalty')}
                className="rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-xs font-bold text-[#18181B] hover:bg-[#FECACA] cursor-pointer whitespace-nowrap"
              >
                I Slipped Up / Stumped (Drink 1)
              </button>
            </div>
          )}
        </div>
      </div>
    </GameTableShell>
  );
}
