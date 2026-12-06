import { useEffect, useRef, useState } from 'react';
import type { Card, Rank, RoomView } from '../shared/types.ts';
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

export function DurakView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.durakState;
  const [muted, setMuted] = useState(false);
  const [selectedAttackIdx, setSelectedAttackIdx] = useState<number | null>(
    null
  );
  const prevBoutLenRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.bout.length > prevBoutLenRef.current) {
      playCardFlipSound(muted);
    } else if (s.bout.length === 0 && prevBoutLenRef.current > 0) {
      playWinTrickSound(muted);
    }
    prevBoutLenRef.current = s.bout.length;
    if (s.phase === 'GAME_OVER' && prevPhaseRef.current !== 'GAME_OVER') {
      playVictorySound(muted);
    }
    prevPhaseRef.current = s.phase;
  }, [s, muted]);

  if (!s) return null;
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const isAttacker = s.attackerSeat === mySeat;
  const isDefender = s.defenderSeat === mySeat;
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';
  const meName = room.players[mySeat - 1]?.name ?? 'You';

  const allDefended =
    s.bout.length > 0 && s.bout.every((b) => b.defense !== null);
  const undefendedIndices = s.bout
    .map((b, i) => (b.defense === null ? i : -1))
    .filter((i) => i !== -1);

  const activeAttackIdx =
    selectedAttackIdx !== null && undefendedIndices.includes(selectedAttackIdx)
      ? selectedAttackIdx
      : (undefendedIndices[0] ?? null);

  const tableRanks = new Set<Rank>();
  for (const pair of s.bout) {
    tableRanks.add(pair.attack.rank);
    if (pair.defense) tableRanks.add(pair.defense.rank);
  }

  const canAttackWith = (c: Card): boolean => {
    if (s.phase !== 'PLAYING' || !isAttacker) return false;
    if (s.bout.length >= 6 || undefendedIndices.length >= s.opponentCount) {
      return false;
    }
    if (s.bout.length === 0) return true;
    return tableRanks.has(c.rank);
  };

  const canDefendWith = (c: Card): boolean => {
    if (s.phase !== 'PLAYING' || !isDefender || activeAttackIdx === null) {
      return false;
    }
    const target = s.bout[activeAttackIdx]?.attack;
    if (!target) return false;
    if (c.suit === target.suit) return c.rank > target.rank;
    return c.suit === s.trumpSuit && target.suit !== s.trumpSuit;
  };

  return (
    <GameTableShell
      room={room}
      gameTitle="Durak"
      subtitle={`36-Card · Trump: ${suitChar(s.trumpSuit)} · Stock: ${s.stockCount}`}
      lastEventText={s.lastEventText}
      taunts={['BITO!', 'TAKE IT!', 'NO TRUMPS?!', 'YOU ARE DURAK!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === 'tie'
          ? 'Both Escaped — Draw!'
          : s.winnerSeat === mySeat
            ? `${meName} Escaped! ${oppName} is the Durak!`
            : `${oppName} Escaped! ${meName} is the Durak!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Top Status + Opponent */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border-2 border-[#18181B] bg-[#14532D] px-4 py-3">
        <div>
          <p className="text-sm font-bold">
            {oppName} ({isAttacker ? 'Defending' : 'Attacking'}) ·{' '}
            <span className="font-mono tabular-nums">{s.opponentCount} cards</span>
          </p>
        </div>
        <div className="flex items-center gap-3 text-xs font-bold">
          <span>Stock: {s.stockCount}</span>
          <span>·</span>
          <span>Discard: {s.discardCount}</span>
          {s.trumpCard && (
            <span className="rounded-lg border border-[#18181B] bg-[#FFFDF2] px-2.5 py-1 text-[#18181B]">
              Trump: {suitChar(s.trumpSuit)}
            </span>
          )}
        </div>
      </div>

      {/* Bout Arena + Trump Stock */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-3 flex flex-col items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4">
          <span className="text-xs font-bold text-[#FEF08A]">
            Trump &amp; Stock ({s.stockCount})
          </span>
          {s.trumpCard ? (
            <div className="flex items-center gap-2">
              <PlayingCard card={s.trumpCard} size="xs" />
              {s.stockCount > 1 && <CardBack size="xs" />}
            </div>
          ) : (
            <div className="rounded-xl border-2 border-dashed border-white/40 px-4 py-6 text-xs font-bold text-white/75">
              Trump: {suitChar(s.trumpSuit)}
            </div>
          )}
        </div>

        <div className="md:col-span-9 rounded-xl border-2 border-[#18181B] bg-[#166534] p-4 min-h-[180px] flex flex-col justify-between gap-4">
          {s.bout.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-sm font-bold text-white/80">
              {isAttacker
                ? 'Click any card in your hand below to launch an attack!'
                : `Waiting for ${oppName} to lead an attack...`}
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-center gap-4">
              {s.bout.map((pair, idx) => {
                const isSelectedTarget =
                  isDefender && activeAttackIdx === idx && pair.defense === null;
                return (
                  <div
                    key={pair.attack.id}
                    onClick={() => {
                      if (isDefender && pair.defense === null) {
                        setSelectedAttackIdx(idx);
                      }
                    }}
                    className={`flex items-center gap-1.5 rounded-xl p-2 border-2 ${
                      isSelectedTarget
                        ? 'border-[#FACC15] bg-[#14532D]'
                        : 'border-white/20 bg-black/15'
                    } ${isDefender && pair.defense === null ? 'cursor-pointer' : ''}`}
                  >
                    <PlayingCard card={pair.attack} size="xs" />
                    {pair.defense ? (
                      <PlayingCard card={pair.defense} size="xs" highlight="winner" />
                    ) : (
                      <div className="w-14 h-20 rounded-lg border-2 border-dashed border-[#FEF08A]/70 flex items-center justify-center text-[10px] font-bold text-[#FEF08A] text-center px-1">
                        Block
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Action Buttons */}
          {s.phase === 'PLAYING' && (
            <div className="flex flex-wrap items-center justify-center gap-3">
              {isAttacker && allDefended && (
                <button
                  type="button"
                  onClick={() => onAction('beat')}
                  className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-5 py-2 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] cursor-pointer whitespace-nowrap"
                >
                  Beat (Bito!)
                </button>
              )}
              {isDefender && s.bout.length > 0 && (
                <button
                  type="button"
                  onClick={() => onAction('take')}
                  className="rounded-xl border-2 border-[#18181B] bg-[#FECACA] px-5 py-2 text-sm font-bold text-[#7F1D1D] shadow-[3px_3px_0_#18181B] cursor-pointer whitespace-nowrap"
                >
                  Take Pile ({s.bout.reduce((n, b) => n + 1 + (b.defense ? 1 : 0), 0)})
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* My Hand */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold">
            Your Hand ({s.myHand.length}) ·{' '}
            {isAttacker ? 'ATTACKER' : 'DEFENDER'}
          </h2>
          <span className="text-xs font-bold text-[#FEF08A]">
            {isAttacker
              ? 'Click a highlighted card to attack'
              : undefendedIndices.length > 0
                ? 'Click a valid card to beat the highlighted attack'
                : 'All attacks blocked!'}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {s.myHand.map((card) => {
            const legal = isAttacker
              ? canAttackWith(card)
              : canDefendWith(card);
            return (
              <PlayingCard
                key={card.id}
                card={card}
                size="sm"
                disabled={!legal}
                dimmed={!legal}
                onClick={() => {
                  if (isAttacker) {
                    onAction('attack', { cardId: card.id });
                  } else if (activeAttackIdx !== null) {
                    onAction('defend', {
                      boutIndex: activeAttackIdx,
                      cardId: card.id,
                    });
                  }
                }}
              />
            );
          })}
        </div>
      </div>
    </GameTableShell>
  );
}
