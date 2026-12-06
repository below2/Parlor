import { useEffect, useRef, useState } from 'react';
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

export function GolfView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.golfState;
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
  const myTurn = s.phase !== 'GAME_OVER' && s.turnSeat === mySeat;
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';
  const meName = room.players[mySeat - 1]?.name ?? 'You';

  return (
    <GameTableShell
      room={room}
      gameTitle="4-Card Golf"
      subtitle={`Lowest Score Wins · 2 = -2 · K = 0 · A = 1`}
      lastEventText={s.lastEventText}
      taunts={['HOLE IN ONE!', 'KING PLEASE!', 'NOOOO QUEEN!', 'LOW SCORE!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === 'tie'
          ? `Tied at ${s.myScore ?? 0} pts!`
          : s.winnerSeat === mySeat
            ? `${meName} Wins (${s.myScore} vs ${s.opponentScore})!`
            : `${oppName} Wins (${s.opponentScore} vs ${s.myScore})!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        {/* My 2x2 Grid */}
        <div className="lg:col-span-5 rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-[#FEF08A]">
              Your 2×2 Grid {s.myScore !== null ? `(${s.myScore} pts)` : ''}
            </h2>
            {s.phase === 'PEEK' && (
              <span className="text-xs font-bold text-white">
                Peeks left: {s.myPeeksLeft}
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3 justify-items-center max-w-[210px] mx-auto">
            {s.myGrid.map((slot, idx) => {
              const canClickPeek =
                s.phase === 'PEEK' && s.myPeeksLeft > 0 && slot.card === null;
              const canClickSwap = myTurn && s.phase === 'DECIDE';
              const clickable = canClickPeek || canClickSwap;

              return slot.card ? (
                <div key={idx} className="relative">
                  <PlayingCard
                    card={slot.card}
                    size="sm"
                    highlight={slot.faceUp ? 'winner' : 'neutral'}
                    disabled={!canClickSwap}
                    onClick={
                      canClickSwap
                        ? () => {
                            playWinTrickSound(muted);
                            onAction('swap', { slotIndex: idx });
                          }
                        : undefined
                    }
                  />
                  {!slot.faceUp && s.phase !== 'GAME_OVER' && (
                    <span className="block text-center text-[10px] font-bold text-[#FEF08A] mt-0.5">
                      Peeked (Hidden)
                    </span>
                  )}
                </div>
              ) : (
                <CardBack
                  key={idx}
                  size="sm"
                  disabled={!clickable}
                  onClick={() => {
                    playCardFlipSound(muted);
                    if (canClickPeek) {
                      onAction('peek', { slotIndex: idx });
                    } else if (canClickSwap) {
                      onAction('swap', { slotIndex: idx });
                    }
                  }}
                  label={`Grid card ${idx + 1}`}
                />
              );
            })}
          </div>
        </div>

        {/* Center Stock, Discard & Active Drawn Card */}
        <div className="lg:col-span-2 flex flex-col items-center gap-4">
          {s.drawnCard && myTurn && s.phase === 'DECIDE' ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] p-3 text-[#18181B]">
              <span className="text-xs font-bold">Drawn Card</span>
              <PlayingCard card={s.drawnCard} size="sm" highlight="selected" />
              <p className="text-[11px] font-bold text-center">
                Click any slot in your grid to swap, or Toss!
              </p>
              <button
                type="button"
                onClick={() => {
                  playCardFlipSound(muted);
                  onAction('toss');
                }}
                className="w-full rounded-lg border-2 border-[#18181B] bg-white px-3 py-1.5 text-xs font-bold hover:bg-[#FECACA] cursor-pointer whitespace-nowrap"
              >
                Toss to Discard
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-4">
              <div className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-[#FEF08A]">
                  Stock ({s.stockCount})
                </span>
                <CardBack
                  size="sm"
                  stackedCount={s.stockCount > 10 ? 2 : 1}
                  disabled={!myTurn || s.phase !== 'DRAW'}
                  onClick={() => {
                    playCardFlipSound(muted);
                    onAction('drawStock');
                  }}
                  label="Draw from stock"
                />
              </div>

              <div className="flex flex-col items-center gap-1">
                <span className="text-xs font-bold text-[#FEF08A]">
                  Discard
                </span>
                {s.discardTop ? (
                  <PlayingCard
                    card={s.discardTop}
                    size="sm"
                    disabled={!myTurn || s.phase !== 'DRAW'}
                    onClick={
                      myTurn && s.phase === 'DRAW'
                        ? () => {
                            playCardFlipSound(muted);
                            onAction('drawDiscard');
                          }
                        : undefined
                    }
                  />
                ) : (
                  <div className="w-20 h-28 rounded-xl border-2 border-dashed border-white/40 flex items-center justify-center text-xs">
                    Empty
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Opponent 2x2 Grid */}
        <div className="lg:col-span-5 rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold">
              {oppName}&apos;s Grid{' '}
              {s.opponentScore !== null ? `(${s.opponentScore} pts)` : ''}
            </h2>
            <span className="text-xs font-bold text-white/80">
              {s.phase === 'PEEK'
                ? `Peeks left: ${s.oppPeeksLeft}`
                : s.turnSeat === oppSeat && s.phase !== 'GAME_OVER'
                  ? 'Taking turn...'
                  : ''}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 justify-items-center max-w-[210px] mx-auto">
            {s.opponentGrid.map((slot, idx) =>
              slot.card ? (
                <PlayingCard key={idx} card={slot.card} size="sm" />
              ) : (
                <CardBack key={idx} size="sm" />
              )
            )}
          </div>
        </div>
      </div>
    </GameTableShell>
  );
}
