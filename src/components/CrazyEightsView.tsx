import { useEffect, useRef, useState } from 'react';
import type { RoomView, Suit } from '../shared/types.ts';
import {
  playCardFlipSound,
  playVictorySound,
  playWinTrickSound,
} from '../utils/sound.ts';
import { GameTableShell } from './GameTableShell.tsx';
import { CardBack, PlayingCard, suitChar } from './PlayingCard.tsx';

interface Props {
  room: RoomView;
  onAction: (action: string, payload?: unknown) => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
}

const SUIT_OPTIONS: { suit: Suit; label: string; color: string }[] = [
  { suit: 'spades', label: 'Spades ♠', color: 'text-[#18181B]' },
  { suit: 'hearts', label: 'Hearts ♥', color: 'text-[#DC2626]' },
  { suit: 'diamonds', label: 'Diamonds ♦', color: 'text-[#DC2626]' },
  { suit: 'clubs', label: 'Clubs ♣', color: 'text-[#18181B]' },
];

export function CrazyEightsView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.crazyEightsState;
  const [muted, setMuted] = useState(false);
  const [pendingEightId, setPendingEightId] = useState<string | null>(null);
  const prevDiscardRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.discardTop.id !== prevDiscardRef.current) {
      if (prevDiscardRef.current !== null) playCardFlipSound(muted);
      prevDiscardRef.current = s.discardTop.id;
    }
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

  const isPlayable = (cardId: string): boolean => {
    if (!myTurn) return false;
    const card = s.myHand.find((c) => c.id === cardId);
    if (!card) return false;
    return (
      card.rank === 8 ||
      card.suit === s.activeSuit ||
      card.rank === s.discardTop.rank
    );
  };

  const handleCardClick = (cardId: string, rank: number) => {
    if (!isPlayable(cardId)) return;
    if (rank === 8) {
      setPendingEightId(cardId);
      return;
    }
    setPendingEightId(null);
    onAction('play', { cardId });
  };

  return (
    <GameTableShell
      room={room}
      gameTitle="Crazy Eights"
      subtitle={`Active Suit: ${suitChar(s.activeSuit)}`}
      lastEventText={s.lastEventText}
      taunts={['WILD 8!!', 'STOP CHANGING SUIT', 'DRAW MORE!', 'I AM OUT!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Cleared the Hand!`
          : `${oppName} Won the Round!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Opponent Row */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#18181B] bg-[#14532D] px-4 py-3">
        <span className="text-sm font-bold">
          {oppName} ·{' '}
          <span className="font-mono tabular-nums">{s.opponentCount} cards</span>
        </span>
        <div className="flex items-center -space-x-6 overflow-hidden py-1">
          {Array.from({ length: Math.min(7, s.opponentCount) }).map((_, i) => (
            <CardBack key={i} size="xs" />
          ))}
        </div>
      </div>

      {/* Center Stock + Discard + Active Suit */}
      <div className="flex flex-wrap items-center justify-center gap-8 py-4">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#FEF08A]">
            Stock ({s.stockCount})
          </span>
          <CardBack
            size="md"
            stackedCount={s.stockCount > 10 ? 3 : s.stockCount > 0 ? 1 : 0}
            disabled={!myTurn || s.hasDrawnThisTurn}
            onClick={() => {
              setPendingEightId(null);
              playWinTrickSound(muted);
              onAction('draw');
            }}
            label="Draw from stock"
          />
          {myTurn && s.hasDrawnThisTurn && (
            <button
              type="button"
              onClick={() => onAction('pass')}
              className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-1.5 text-xs font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] cursor-pointer whitespace-nowrap"
            >
              Pass Turn
            </button>
          )}
        </div>

        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#FEF08A]">
            Discard ({s.discardCount})
          </span>
          <PlayingCard card={s.discardTop} size="md" highlight="winner" />
          <div className="rounded-lg border-2 border-[#18181B] bg-[#FFFDF2] px-3 py-1 text-xs font-bold text-[#18181B]">
            Suit: {suitChar(s.activeSuit)}
          </div>
        </div>
      </div>

      {/* Suit Picker for Crazy 8 */}
      {pendingEightId && myTurn && (
        <div className="rounded-xl border-2 border-[#18181B] bg-[#FEF08A] p-4 text-[#18181B] flex flex-wrap items-center justify-between gap-3">
          <span className="text-sm font-bold">
            Pick the new active suit for your Wild 8:
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {SUIT_OPTIONS.map((opt) => (
              <button
                key={opt.suit}
                type="button"
                onClick={() => {
                  onAction('play', {
                    cardId: pendingEightId,
                    chosenSuit: opt.suit,
                  });
                  setPendingEightId(null);
                }}
                className={`rounded-xl border-2 border-[#18181B] bg-white px-3.5 py-2 text-sm font-bold hover:bg-[#FACC15] cursor-pointer whitespace-nowrap ${opt.color}`}
              >
                {opt.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setPendingEightId(null)}
              className="text-xs font-bold underline px-2 cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Player Hand */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">
            Your Hand ({s.myHand.length})
          </h2>
          <span
            className={`text-xs font-bold px-3 py-1 rounded-lg border-2 border-[#18181B] ${
              myTurn
                ? 'bg-[#FACC15] text-[#18181B]'
                : 'bg-[#18181B]/40 text-white'
            }`}
          >
            {s.phase === 'GAME_OVER'
              ? 'Finished'
              : myTurn
                ? s.hasDrawnThisTurn
                  ? 'Play Card or Pass'
                  : 'Your Turn — Play or Draw'
                : `Waiting on ${oppName}...`}
          </span>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {s.myHand.map((card) => {
            const legal = isPlayable(card.id);
            return (
              <PlayingCard
                key={card.id}
                card={card}
                size="sm"
                highlight={pendingEightId === card.id ? 'selected' : 'neutral'}
                disabled={!legal}
                dimmed={myTurn && !legal}
                onClick={() => handleCardClick(card.id, card.rank)}
              />
            );
          })}
        </div>
      </div>
    </GameTableShell>
  );
}
