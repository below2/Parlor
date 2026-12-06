import { useEffect, useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import type { Card, RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playSlapSuccessSound,
  playVictorySound,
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

function isAdjacentRank(a: number, b: number): boolean {
  if (Math.abs(a - b) === 1) return true;
  if ((a === 14 && b === 2) || (a === 2 && b === 14)) return true;
  return false;
}

export function SpitView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.spitState;
  const [muted, setMuted] = useState(false);
  const [selectedPile, setSelectedPile] = useState<number | null>(null);
  const prevCenterSumRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    const sum = s.centerCounts[0] + s.centerCounts[1];
    if (sum !== prevCenterSumRef.current) {
      if (prevCenterSumRef.current > 0) playCardFlipSound(muted);
      prevCenterSumRef.current = sum;
    }
    if (s.phase === 'GAME_OVER' && prevPhaseRef.current !== 'GAME_OVER') {
      playVictorySound(muted);
    }
    prevPhaseRef.current = s.phase;
  }, [s, muted]);

  if (!s) return null;
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';
  const meName = room.players[mySeat - 1]?.name ?? 'You';

  const selectedCard: Card | null =
    selectedPile !== null ? (s.myPiles[selectedPile]?.topCard ?? null) : null;

  const canPlayOnCenter = (card: Card | null, centerIdx: 0 | 1): boolean => {
    if (!card || s.phase !== 'PLAYING') return false;
    const cTop = s.centerPiles[centerIdx];
    if (!cTop) return true;
    return isAdjacentRank(card.rank, cTop.rank);
  };

  const handleMyPileClick = (idx: number) => {
    if (s.phase !== 'PLAYING') return;
    const slot = s.myPiles[idx];

    // If clicking an empty slot while holding a selected card, move it there!
    if (!slot.topCard && slot.faceDownCount === 0 && selectedPile !== null && selectedPile !== idx) {
      onAction('moveEmpty', { fromPile: selectedPile, toPile: idx });
      setSelectedPile(null);
      return;
    }

    if (!slot.topCard) return;

    // Smart instant drop if only one center pile accepts this card AND user clicked an unselected card?
    // Even snappier: if selectedPile === idx, unselect; else if valid on ONLY one center pile, auto-drop or select!
    const valid0 = canPlayOnCenter(slot.topCard, 0);
    const valid1 = canPlayOnCenter(slot.topCard, 1);

    if (valid0 && !valid1) {
      onAction('play', { pileIndex: idx, targetCenter: 0 });
      setSelectedPile(null);
      return;
    }
    if (valid1 && !valid0) {
      onAction('play', { pileIndex: idx, targetCenter: 1 });
      setSelectedPile(null);
      return;
    }

    setSelectedPile(selectedPile === idx ? null : idx);
  };

  return (
    <GameTableShell
      room={room}
      gameTitle="Spit"
      subtitle={`Zero-Turn Sprint · Spit Stock: ${s.myStockCount}`}
      lastEventText={s.lastEventText}
      taunts={['TOO SLOW!!', 'RE-SPIT!!', 'MY PILE!', 'NOOOO']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Cleared All 5 Stacks First!`
          : `${oppName} Beat You to the Slap!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Opponent 5 Tableau Stacks */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-2">
        <div className="flex items-center justify-between text-xs font-bold text-[#FEF08A]">
          <span>
            {oppName}&apos;s 5 Stacks · Spit Stock: {s.opponentStockCount}
          </span>
          {s.oppRespitReady && (
            <span className="text-white">Ready to Re-Spit!</span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-2 justify-items-center">
          {s.opponentPiles.map((slot, idx) => (
            <div key={idx} className="flex flex-col items-center gap-1">
              {slot.topCard ? (
                <PlayingCard card={slot.topCard} size="xs" />
              ) : (
                <div className="w-14 h-20 rounded-lg border-2 border-dashed border-white/30 flex items-center justify-center text-[10px] text-white/50">
                  Clear
                </div>
              )}
              <span className="text-[10px] font-mono text-white/75 tabular-nums">
                +{slot.faceDownCount}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Twin Center Spit Piles + Re-Spit / Finish Slap */}
      <div className="flex flex-wrap items-center justify-center gap-6 py-3">
        {([0, 1] as const).map((ci) => {
          const top = s.centerPiles[ci];
          const acceptsSelected = canPlayOnCenter(selectedCard, ci);
          const finishSlapReady =
            s.phase === 'FINISH_SLAP' && s.finishSlapSeat === mySeat;

          return (
            <div key={ci} className="flex flex-col items-center gap-2">
              <span className="text-xs font-bold text-[#FEF08A]">
                Center {ci === 0 ? 'Left' : 'Right'} ({s.centerCounts[ci]})
              </span>
              {top ? (
                <PlayingCard
                  card={top}
                  size="md"
                  highlight={
                    finishSlapReady || acceptsSelected ? 'winner' : 'neutral'
                  }
                  onClick={
                    finishSlapReady
                      ? () => {
                          playSlapSuccessSound(muted);
                          onAction('finishSlap', { targetCenter: ci });
                        }
                      : acceptsSelected && selectedPile !== null
                        ? () => {
                            onAction('play', {
                              pileIndex: selectedPile,
                              targetCenter: ci,
                            });
                            setSelectedPile(null);
                          }
                        : undefined
                  }
                />
              ) : (
                <button
                  type="button"
                  disabled={!acceptsSelected || selectedPile === null}
                  onClick={() => {
                    if (selectedPile === null) return;
                    onAction('play', {
                      pileIndex: selectedPile,
                      targetCenter: ci,
                    });
                    setSelectedPile(null);
                  }}
                  className="w-24 h-36 rounded-xl border-2 border-dashed border-white/50 flex items-center justify-center text-xs font-bold text-white/70"
                >
                  Open
                </button>
              )}
            </div>
          );
        })}

        <div className="flex flex-col items-center gap-2.5">
          {s.phase === 'FINISH_SLAP' && s.finishSlapSeat === mySeat ? (
            <button
              type="button"
              onClick={() => {
                playSlapSuccessSound(muted);
                onAction('finishSlap', { targetCenter: 0 });
              }}
              className="inline-flex items-center gap-2 rounded-2xl border-3 border-[#18181B] bg-[#FF6B35] px-6 py-3.5 text-base font-display font-bold text-white shadow-[4px_4px_0_#18181B] cursor-pointer whitespace-nowrap"
            >
              <Hand className="h-5 w-5" />
              <span>SLAP TO WIN!</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={s.phase !== 'PLAYING'}
              onClick={() => {
                setSelectedPile(null);
                onAction('readyRespit');
              }}
              className={`rounded-xl border-2 border-[#18181B] px-5 py-2.5 text-sm font-bold shadow-[3px_3px_0_#18181B] cursor-pointer whitespace-nowrap ${
                s.myRespitReady
                  ? 'bg-[#18181B] text-white'
                  : 'bg-[#FACC15] text-[#18181B]'
              }`}
            >
              {s.myRespitReady ? 'Re-Spit Ready!' : 'Stuck? Re-Spit'}
            </button>
          )}
          <span className="text-[11px] font-semibold text-white/80">
            Click a stack card to auto-drop (±1 rank)
          </span>
        </div>
      </div>

      {/* My 5 Tableau Stacks + Personal Spit Stock */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
        <div className="flex items-center justify-between text-xs font-bold text-[#FEF08A]">
          <span>
            Your 5 Stacks · Spit Stock: {s.myStockCount}
          </span>
          <span className="text-white">
            {selectedPile !== null
              ? 'Click Center Left/Right or an empty stack slot!'
              : 'Click any glowing card to play'}
          </span>
        </div>

        <div className="grid grid-cols-5 gap-2.5 justify-items-center">
          {s.myPiles.map((slot, idx) => {
            const isEmpty = slot.topCard === null && slot.faceDownCount === 0;
            const playable =
              canPlayOnCenter(slot.topCard, 0) || canPlayOnCenter(slot.topCard, 1);

            return (
              <div key={idx} className="flex flex-col items-center gap-1">
                {slot.topCard ? (
                  <PlayingCard
                    card={slot.topCard}
                    size="sm"
                    highlight={
                      selectedPile === idx
                        ? 'selected'
                        : playable
                          ? 'winner'
                          : 'neutral'
                    }
                    onClick={() => handleMyPileClick(idx)}
                  />
                ) : isEmpty ? (
                  <button
                    type="button"
                    disabled={selectedPile === null}
                    onClick={() => handleMyPileClick(idx)}
                    className={`w-[72px] h-[104px] sm:w-20 sm:h-28 rounded-xl border-2 border-dashed flex items-center justify-center text-xs font-bold ${
                      selectedPile !== null
                        ? 'border-[#FACC15] bg-[#166534] text-[#FACC15] cursor-pointer'
                        : 'border-white/30 text-white/40'
                    }`}
                  >
                    Empty
                  </button>
                ) : (
                  <CardBack size="sm" />
                )}
                <span className="text-[11px] font-mono font-bold text-white/80 tabular-nums">
                  {slot.faceDownCount > 0
                    ? `${slot.faceDownCount} under`
                    : isEmpty
                      ? 'Cleared'
                      : 'Last'}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </GameTableShell>
  );
}
