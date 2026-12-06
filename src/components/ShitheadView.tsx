import { useEffect, useRef, useState } from 'react';
import type { Rank, RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playVictorySound,
  playWarDeclaredSound,
  playWinTrickSound,
} from '../utils/sound.ts';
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

export function ShitheadView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.shitheadState;
  const [muted, setMuted] = useState(false);
  const [swapHandIdx, setSwapHandIdx] = useState<number | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const prevPileCountRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.pileCount === 0 && prevPileCountRef.current > 0) {
      playWarDeclaredSound(muted);
    } else if (s.pileCount > prevPileCountRef.current) {
      playCardFlipSound(muted);
    }
    prevPileCountRef.current = s.pileCount;

    if (s.phase === 'GAME_OVER' && prevPhaseRef.current !== 'GAME_OVER') {
      playVictorySound(muted);
    }
    prevPhaseRef.current = s.phase;
  }, [s, muted]);

  if (!s) return null;
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const myTurn = s.phase === 'PLAYING' && s.turnSeat === mySeat;
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';
  const meName = room.players[mySeat - 1]?.name ?? 'You';

  const usingHand = s.myHand.length > 0;
  const usingFaceUp = !usingHand && s.stockCount === 0 && s.myFaceUp.length > 0;
  const usingBlind =
    !usingHand &&
    !usingFaceUp &&
    s.stockCount === 0 &&
    s.myFaceDownCount > 0;

  const isLegalRank = (rank: Rank): boolean => {
    if (rank === 2 || rank === 10) return true;
    if (s.effectiveMinRank === null) return true;
    return rank >= s.effectiveMinRank;
  };

  const toggleSelectPlayable = (id: string, rank: Rank) => {
    if (!myTurn || !isLegalRank(rank)) return;
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      const source = usingHand ? s.myHand : s.myFaceUp;
      const firstSelected = source.find((c) => c.id === prev[0]);
      if (firstSelected && firstSelected.rank !== rank) {
        return [id]; // switch rank selection cleanly
      }
      return [...prev, id];
    });
  };

  const handlePlaySelected = () => {
    if (selectedIds.length === 0) return;
    onAction('playCards', { cardIds: selectedIds });
    setSelectedIds([]);
  };

  const handleSwapFaceUp = (faceUpIdx: number) => {
    if (s.phase !== 'SWAPPING' || s.myLockedIn) return;
    if (swapHandIdx === null) return;
    onAction('swap', { handIndex: swapHandIdx, faceUpIndex: faceUpIdx });
    setSwapHandIdx(null);
    playWinTrickSound(muted);
  };

  return (
    <GameTableShell
      room={room}
      gameTitle="Shithead"
      subtitle={`Stock: ${s.stockCount} · Pile: ${s.pileCount}`}
      lastEventText={s.lastEventText}
      taunts={['DROP A 10!!', 'EAT THE PILE!', 'NOOOOO 2?!', 'BLIND LUCK!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Escaped! ${oppName} is the Shithead!`
          : `${oppName} Escaped! ${meName} is the Shithead!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Opponent Zone */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold text-[#FEF08A]">
            {oppName} · Hand {s.opponentHandCount} · Blind {s.opponentFaceDownCount}
          </p>
          <p className="text-xs text-white/80">
            {s.phase === 'SWAPPING'
              ? s.oppLockedIn
                ? 'Locked In!'
                : 'Swapping table armor...'
              : 'Face-Up Table Armor:'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {s.opponentFaceUp.map((c) => (
            <PlayingCard key={c.id} card={c} size="xs" />
          ))}
        </div>
      </div>

      {/* Center Stock + Discard Pile */}
      <div className="flex flex-wrap items-center justify-center gap-8 py-3">
        <div className="flex flex-col items-center gap-1.5">
          <span className="text-xs font-bold text-[#FEF08A]">
            Stock ({s.stockCount})
          </span>
          {s.stockCount > 0 ? (
            <CardBack size="md" stackedCount={s.stockCount > 10 ? 3 : 1} />
          ) : (
            <div className="w-24 h-36 rounded-xl border-2 border-dashed border-white/40 flex items-center justify-center text-xs font-bold text-white/60">
              Empty
            </div>
          )}
        </div>

        <div className="flex flex-col items-center gap-1.5">
          <span className="text-xs font-bold text-[#FEF08A]">
            Center Pile ({s.pileCount})
          </span>
          {s.pileTop ? (
            <PlayingCard card={s.pileTop} size="md" highlight="winner" />
          ) : (
            <div className="w-24 h-36 rounded-xl border-2 border-dashed border-white/40 flex items-center justify-center text-xs font-bold text-white/70 text-center px-2">
              Empty (Play Any)
            </div>
          )}
          <span className="text-xs font-bold text-white">
            {s.effectiveMinRank
              ? `Beat ${rankLabel(s.effectiveMinRank as Rank)}+ (or 2 / 10)`
              : 'Any rank legal'}
          </span>
        </div>
      </div>

      {/* Swapping Controls OR Play Controls */}
      {s.phase === 'SWAPPING' ? (
        <div className="rounded-xl border-2 border-[#18181B] bg-[#FEF08A] p-4 text-[#18181B] flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-bold">
            {s.myLockedIn
              ? `Locked in! Waiting for ${oppName}...`
              : swapHandIdx !== null
                ? 'Now click a Face-Up Table Card below to swap it!'
                : 'Click any Hand card, then a Face-Up card to swap before starting.'}
          </span>
          <button
            type="button"
            onClick={() => {
              setSwapHandIdx(null);
              onAction('lockIn');
            }}
            className={`rounded-xl border-2 border-[#18181B] px-5 py-2 text-sm font-bold shadow-[2px_2px_0_#18181B] cursor-pointer whitespace-nowrap ${
              s.myLockedIn
                ? 'bg-white text-[#18181B]'
                : 'bg-[#16A34A] text-white'
            }`}
          >
            {s.myLockedIn ? 'Unlock Setup' : 'Lock In Cards!'}
          </button>
        </div>
      ) : (
        myTurn && (
          <div className="flex flex-wrap items-center justify-center gap-3">
            {(usingHand || usingFaceUp) && (
              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handlePlaySelected}
                className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-5 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                Play Selected ({selectedIds.length})
              </button>
            )}
            {s.pileCount > 0 && (
              <button
                type="button"
                onClick={() => {
                  setSelectedIds([]);
                  onAction('pickup');
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#FECACA] px-4 py-2.5 text-sm font-bold text-[#7F1D1D] shadow-[3px_3px_0_#18181B] cursor-pointer whitespace-nowrap"
              >
                Eat the Pile ({s.pileCount})
              </button>
            )}
          </div>
        )
      )}

      {/* Your Table Armor + Hand */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
          <p className="text-xs font-bold text-[#FEF08A]">
            Your Table Cards (Blind: {s.myFaceDownCount} · Face-Up:{' '}
            {s.myFaceUp.length})
          </p>
          <div className="flex flex-wrap gap-3">
            {s.myFaceUp.map((card, i) => (
              <PlayingCard
                key={card.id}
                card={card}
                size="sm"
                highlight={selectedIds.includes(card.id) ? 'selected' : 'neutral'}
                disabled={
                  s.phase === 'SWAPPING'
                    ? s.myLockedIn || swapHandIdx === null
                    : !myTurn || !usingFaceUp || !isLegalRank(card.rank)
                }
                dimmed={
                  myTurn && usingFaceUp && !isLegalRank(card.rank)
                }
                onClick={() => {
                  if (s.phase === 'SWAPPING') {
                    handleSwapFaceUp(i);
                  } else if (usingFaceUp) {
                    toggleSelectPlayable(card.id, card.rank);
                  }
                }}
              />
            ))}
            {s.myFaceUp.length === 0 &&
              Array.from({ length: s.myFaceDownCount }).map((_, idx) => (
                <CardBack
                  key={idx}
                  size="sm"
                  disabled={!myTurn || !usingBlind}
                  onClick={() => onAction('playBlind', { index: idx })}
                  label={`Flip blind card ${idx + 1}`}
                />
              ))}
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#FEF08A]">
              Your Hand ({s.myHand.length})
            </p>
            {s.phase === 'PLAYING' && (
              <span className="text-xs font-bold text-white">
                {myTurn ? 'Your Turn!' : `${oppName}'s Turn`}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {s.myHand.map((card, idx) => (
              <PlayingCard
                key={card.id}
                card={card}
                size="sm"
                highlight={
                  (s.phase === 'SWAPPING' && swapHandIdx === idx) ||
                  selectedIds.includes(card.id)
                    ? 'selected'
                    : 'neutral'
                }
                disabled={
                  s.phase === 'SWAPPING'
                    ? s.myLockedIn
                    : !myTurn || !usingHand || !isLegalRank(card.rank)
                }
                dimmed={
                  myTurn && usingHand && !isLegalRank(card.rank)
                }
                onClick={() => {
                  if (s.phase === 'SWAPPING') {
                    setSwapHandIdx(swapHandIdx === idx ? null : idx);
                  } else if (usingHand) {
                    toggleSelectPlayable(card.id, card.rank);
                  }
                }}
              />
            ))}
          </div>
        </div>
      </div>
    </GameTableShell>
  );
}
