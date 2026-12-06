import { useEffect, useRef, useState } from 'react';
import { isValidRunClient, isValidSetClient } from '../shared/cardLogic.ts';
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

export function RummyView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.rummyState;
  const [muted, setMuted] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const prevMeldsLenRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.tableMelds.length > prevMeldsLenRef.current) {
      playWinTrickSound(muted);
    }
    prevMeldsLenRef.current = s.tableMelds.length;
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

  const selectedCards = s.myHand.filter((c) => selectedIds.includes(c.id));
  const validMeldSelection =
    isValidSetClient(selectedCards) || isValidRunClient(selectedCards, true);
  const canDiscardSingle =
    myTurn &&
    s.phase === 'MELD_OR_DISCARD' &&
    selectedCards.length === 1 &&
    (selectedCards[0].id !== s.justDrewDiscardId || s.myHand.length === 1);

  const toggleCard = (id: string) => {
    if (!myTurn || s.phase !== 'MELD_OR_DISCARD') return;
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  return (
    <GameTableShell
      room={room}
      gameTitle="Rummy"
      subtitle={`Stock: ${s.stockCount} · Table Melds: ${s.tableMelds.length}`}
      lastEventText={s.lastEventText}
      taunts={['NICE RUN!', 'STOP PIGGYBACKING!', '1 CARD LEFT!', 'RUMMY!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Went Out and Won!`
          : `${oppName} Went Out First!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Opponent Header */}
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

      {/* Stock, Discard, and Shared Table Melds */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        <div className="md:col-span-4 flex items-center justify-center gap-4 rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4">
          <div className="flex flex-col items-center gap-1.5">
            <span className="text-xs font-bold text-[#FEF08A]">
              Stock ({s.stockCount})
            </span>
            <CardBack
              size="sm"
              stackedCount={s.stockCount > 10 ? 3 : 1}
              disabled={!myTurn || s.phase !== 'DRAW'}
              onClick={() => {
                setSelectedIds([]);
                playCardFlipSound(muted);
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
                size="sm"
                disabled={!myTurn || s.phase !== 'DRAW'}
                onClick={
                  myTurn && s.phase === 'DRAW'
                    ? () => {
                        setSelectedIds([]);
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

        <div className="md:col-span-8 rounded-xl border-2 border-[#18181B] bg-[#166534] p-4 min-h-[156px] space-y-2">
          <p className="text-xs font-bold text-[#FEF08A]">
            Shared Table Melds ({s.tableMelds.length}){' '}
            {myTurn &&
              s.phase === 'MELD_OR_DISCARD' &&
              selectedCards.length === 1 &&
              '· Click any meld below to Lay Off selected card'}
          </p>
          {s.tableMelds.length === 0 ? (
            <p className="text-xs text-white/75 pt-4">
              No melds on the table yet. Select 3+ cards for a Set or Run and click Lay Down Meld!
            </p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {s.tableMelds.map((meld) => {
                const canLayoff =
                  myTurn &&
                  s.phase === 'MELD_OR_DISCARD' &&
                  selectedCards.length === 1;
                return (
                  <button
                    key={meld.id}
                    type="button"
                    disabled={!canLayoff}
                    onClick={() => {
                      if (!canLayoff) return;
                      onAction('layoff', {
                        cardId: selectedCards[0].id,
                        meldId: meld.id,
                      });
                      setSelectedIds([]);
                    }}
                    className={`flex gap-1 rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] p-1.5 transition-transform ${
                      canLayoff
                        ? 'cursor-pointer hover:-translate-y-0.5 ring-2 ring-[#FACC15]'
                        : 'cursor-default'
                    }`}
                  >
                    {meld.cards.map((c) => (
                      <PlayingCard key={c.id} card={c} size="xs" />
                    ))}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* My Hand & Turn Actions */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">
              Your Hand ({s.myHand.length})
            </h2>
            <p className="text-xs text-white/80">
              {myTurn
                ? s.phase === 'DRAW'
                  ? 'Click Stock or Discard to draw.'
                  : 'Select 3+ cards to Meld, or 1 card to Lay Off / Discard.'
                : `Waiting for ${oppName}...`}
            </p>
          </div>

          {myTurn && s.phase === 'MELD_OR_DISCARD' && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!validMeldSelection}
                onClick={() => {
                  onAction('meld', { cardIds: selectedIds });
                  setSelectedIds([]);
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#4ADE80] px-4 py-2 text-xs font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                Lay Down Meld ({selectedCards.length})
              </button>
              <button
                type="button"
                disabled={!canDiscardSingle}
                onClick={() => {
                  onAction('discard', { cardId: selectedCards[0].id });
                  setSelectedIds([]);
                }}
                className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] disabled:opacity-45 cursor-pointer whitespace-nowrap"
              >
                Discard Selected
              </button>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {s.myHand.map((card) => (
            <PlayingCard
              key={card.id}
              card={card}
              size="sm"
              highlight={selectedIds.includes(card.id) ? 'selected' : 'neutral'}
              disabled={!myTurn || s.phase !== 'MELD_OR_DISCARD'}
              onClick={() => toggleCard(card.id)}
            />
          ))}
        </div>
      </div>
    </GameTableShell>
  );
}
