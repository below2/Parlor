import { useEffect, useRef, useState } from 'react';
import { Shuffle } from 'lucide-react';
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

export function OldMaidView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.oldMaidState;
  const [muted, setMuted] = useState(false);
  const prevPairsRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.discardedPairCount > prevPairsRef.current) {
      playWinTrickSound(muted);
    }
    prevPairsRef.current = s.discardedPairCount;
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

  return (
    <GameTableShell
      room={room}
      gameTitle="Old Maid"
      subtitle={`Removed: ${s.removedQueenLabel} · Pairs Cleared: ${s.discardedPairCount}`}
      lastEventText={s.lastEventText}
      taunts={['DO NOT PICK THAT', 'SHUFFLING!!', 'IS IT THE QUEEN?!', 'NOOOOO']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Escaped! ${oppName} is the Old Maid!`
          : `${oppName} Escaped! ${meName} Holds the Old Maid!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Opponent Fanned Mystery Hand */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold text-[#FEF08A]">
            {oppName}&apos;s Face-Down Hand ({s.opponentCount})
          </h2>
          <span className="text-xs font-bold text-white">
            {myTurn
              ? 'Click any card below to steal it!'
              : `Waiting on ${oppName} to pick from your hand...`}
          </span>
        </div>

        <div className="flex flex-wrap justify-center gap-3 py-2">
          {Array.from({ length: s.opponentCount }).map((_, idx) => (
            <CardBack
              key={idx}
              size="sm"
              disabled={!myTurn}
              onClick={() => {
                playCardFlipSound(muted);
                onAction('pick', { index: idx });
              }}
              label={`Pick mystery card ${idx + 1}`}
            />
          ))}
        </div>
      </div>

      {/* My Remaining Unpaired Cards */}
      <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-bold">
              Your Unpaired Cards ({s.myHand.length})
            </h2>
            <p className="text-xs text-white/80">
              Pairs drop automatically! Scramble your hand order to psych out {oppName}.
            </p>
          </div>
          <button
            type="button"
            disabled={s.phase !== 'PLAYING' || s.myHand.length < 2}
            onClick={() => {
              playCardFlipSound(muted);
              onAction('shuffle');
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Scramble My Hand</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {s.myHand.map((card) => (
            <PlayingCard
              key={card.id}
              card={card}
              size="sm"
              highlight={card.rank === 12 ? 'tie' : 'neutral'}
            />
          ))}
        </div>
      </div>
    </GameTableShell>
  );
}
