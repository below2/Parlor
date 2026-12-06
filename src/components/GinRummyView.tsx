import { useEffect, useRef, useState } from 'react';
import { solveBestGinMeldsClient } from '../shared/cardLogic.ts';
import type { RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playVictorySound,
  playWinTrickSound,
} from '../utils/sound.ts';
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

export function GinRummyView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.ginRummyState;
  const [muted, setMuted] = useState(false);
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const prevDiscardCountRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.discardCount !== prevDiscardCountRef.current) {
      if (prevDiscardCountRef.current > 0) playCardFlipSound(muted);
      prevDiscardCountRef.current = s.discardCount;
    }
    if (s.phase === 'GAME_OVER' && prevPhaseRef.current !== 'GAME_OVER') {
      playVictorySound(muted);
    }
    prevPhaseRef.current = s.phase;
  }, [s, muted]);

  if (!s) return null;
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const myTurn = s.phase !== 'GAME_OVER' && s.turnSeat === mySeat;
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';
  const meName = room.players[mySeat - 1]?.name ?? 'You';

  const selectedCardValidDiscard =
    selectedCardId !== null && selectedCardId !== s.justDrewDiscardId;

  const postDiscardSolve = selectedCardValidDiscard
    ? solveBestGinMeldsClient(
        s.myHand.filter((c) => c.id !== selectedCardId)
      )
    : null;
  const canKnockWithSelected =
    myTurn &&
    s.phase === 'DISCARD' &&
    postDiscardSolve !== null &&
    postDiscardSolve.deadwoodPoints <= 10;

  return (
    <GameTableShell
      room={room}
      gameTitle="Gin Rummy"
      subtitle={`Stock: ${s.stockCount} · Your Deadwood: ${s.myDeadwoodPoints} pts`}
      lastEventText={s.lastEventText}
      taunts={['GIN!!', 'KNOCKING SOON', 'STOP TAKING MY CARDS', 'UNDERCUT?!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Wins (+${s.showdown?.pointsAwarded ?? 0} pts)!`
          : `${oppName} Wins (+${s.showdown?.pointsAwarded ?? 0} pts)!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Opponent Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#18181B] bg-[#14532D] px-4 py-3">
        <span className="text-sm font-bold">
          {oppName} ·{' '}
          <span className="font-mono tabular-nums">{s.opponentCount} cards</span>
        </span>
        <div className="flex -space-x-6">
          {Array.from({ length: Math.min(8, s.opponentCount) }).map((_, i) => (
            <CardBack key={i} size="xs" />
          ))}
        </div>
      </div>

      {/* Showdown Breakdown */}
      {s.showdown && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] p-4 text-[#18181B]">
          {[1, 2].map((seatNum) => {
            const melds =
              seatNum === 1 ? s.showdown!.p1Melds : s.showdown!.p2Melds;
            const dw =
              seatNum === 1 ? s.showdown!.p1Deadwood : s.showdown!.p2Deadwood;
            const pts =
              seatNum === 1
                ? s.showdown!.p1DeadwoodPoints
                : s.showdown!.p2DeadwoodPoints;
            const seatName = room.players[seatNum - 1]?.name ?? `P${seatNum}`;
            return (
              <div key={seatNum} className="space-y-2 border-b md:border-b-0 pb-3 md:pb-0">
                <p className="text-sm font-bold">
                  {seatName} · Deadwood: {pts} pts
                </p>
                <div className="flex flex-wrap gap-2">
                  {melds.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex gap-1 rounded-lg border border-[#18181B] bg-[#DCFCE7] p-1"
                    >
                      {m.cards.map((c) => (
                        <PlayingCard key={c.id} card={c} size="xs" />
                      ))}
                    </div>
                  ))}
                  {dw.length > 0 && (
                    <div className="flex gap-1 rounded-lg border border-[#18181B] bg-[#FECACA] p-1">
                      {dw.map((c) => (
                        <PlayingCard key={c.id} card={c} size="xs" />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Center Stock & Discard */}
      {s.phase !== 'GAME_OVER' && (
        <div className="flex flex-wrap items-center justify-center gap-8 py-3">
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-xs font-bold text-[#FEF08A]">
              Stock ({s.stockCount})
            </span>
            <CardBack
              size="md"
              stackedCount={s.stockCount > 10 ? 3 : 1}
              disabled={!myTurn || s.phase !== 'DRAW'}
              onClick={() => {
                setSelectedCardId(null);
                playWinTrickSound(muted);
                onAction('drawStock');
              }}
              label="Draw from stock"
            />
          </div>

          <div className="flex flex-col items-center gap-1.5">
            <span className="text-xs font-bold text-[#FEF08A]">
              Discard ({s.discardCount})
            </span>
            {s.discardTop ? (
              <PlayingCard
                card={s.discardTop}
                size="md"
                disabled={!myTurn || s.phase !== 'DRAW'}
                onClick={
                  myTurn && s.phase === 'DRAW'
                    ? () => {
                        setSelectedCardId(null);
                        playWinTrickSound(muted);
                        onAction('drawDiscard');
                      }
                    : undefined
                }
              />
            ) : (
              <div className="w-24 h-36 rounded-xl border-2 border-dashed border-white/40 flex items-center justify-center text-xs font-bold">
                Empty
              </div>
            )}
          </div>
        </div>
      )}

      {/* Hand + Live Optimal Melds Preview + Discard/Knock Actions */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">
              Your Hand ({s.myHand.length}) · Best Deadwood: {s.myDeadwoodPoints} pts
            </h2>
            <p className="text-xs text-white/80">
              {myTurn
                ? s.phase === 'DRAW'
                  ? 'Click Stock or Discard above to draw 1 card.'
                  : 'Select 1 card below to Discard (or Knock if deadwood is 10 or less!).'
                : `Waiting for ${oppName}...`}
            </p>
          </div>

          {myTurn && s.phase === 'DISCARD' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!selectedCardValidDiscard}
                onClick={() => {
                  if (!selectedCardId) return;
                  onAction('discard', { cardId: selectedCardId });
                  setSelectedCardId(null);
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                Discard Selected
              </button>
              <button
                type="button"
                disabled={!canKnockWithSelected}
                onClick={() => {
                  if (!selectedCardId) return;
                  onAction('knock', { cardId: selectedCardId });
                  setSelectedCardId(null);
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#18181B] disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                {postDiscardSolve?.deadwoodPoints === 0
                  ? 'Declare GIN!'
                  : `Knock (${postDiscardSolve?.deadwoodPoints ?? '?'} pts)`}
              </button>
            </div>
          )}
        </div>

        {/* Melded vs Deadwood grouped display */}
        <div className="space-y-3">
          {s.myOptimalMelds.length > 0 && (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-[#FEF08A]">
                Auto-Melds:
              </span>
              {s.myOptimalMelds.map((meld, idx) => (
                <div
                  key={idx}
                  className="flex gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#166534] p-1.5"
                >
                  {meld.cards.map((card) => (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      size="sm"
                      highlight={
                        selectedCardId === card.id ? 'selected' : 'neutral'
                      }
                      disabled={
                        !myTurn ||
                        s.phase !== 'DISCARD' ||
                        card.id === s.justDrewDiscardId
                      }
                      onClick={() =>
                        setSelectedCardId(
                          selectedCardId === card.id ? null : card.id
                        )
                      }
                    />
                  ))}
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {s.myDeadwood.map((card) => (
              <PlayingCard
                key={card.id}
                card={card}
                size="sm"
                highlight={selectedCardId === card.id ? 'selected' : 'neutral'}
                disabled={
                  !myTurn ||
                  s.phase !== 'DISCARD' ||
                  card.id === s.justDrewDiscardId
                }
                dimmed={
                  myTurn &&
                  s.phase === 'DISCARD' &&
                  card.id === s.justDrewDiscardId
                }
                onClick={() =>
                  setSelectedCardId(selectedCardId === card.id ? null : card.id)
                }
              />
            ))}
          </div>
        </div>
      </div>
    </GameTableShell>
  );
}
