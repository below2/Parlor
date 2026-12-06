import { useEffect, useRef, useState } from 'react';
import type { Rank, RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playVictorySound,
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

export function GoFishView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.goFishState;
  const [muted, setMuted] = useState(false);
  const prevBooksTotalRef = useRef(0);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    const total = s.myBooks.length + s.opponentBooks.length;
    if (total > prevBooksTotalRef.current) {
      playWinTrickSound(muted);
    }
    prevBooksTotalRef.current = total;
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

  const uniqueRanks = Array.from(new Set(s.myHand.map((c) => c.rank))) as Rank[];

  return (
    <GameTableShell
      room={room}
      gameTitle="Go Fish"
      subtitle={`Books: ${s.myBooks.length} vs ${s.opponentBooks.length}`}
      lastEventText={s.lastEventText}
      taunts={['GOT ANY ACES?', 'GO FISH!!', 'STOP STEALING!', 'BOOKED IT!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === 'tie'
          ? 'Tied Match!'
          : s.winnerSeat === mySeat
            ? `${meName} Wins ${s.myBooks.length}–${s.opponentBooks.length}!`
            : `${oppName} Wins ${s.opponentBooks.length}–${s.myBooks.length}!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      {/* Score & Opponent Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#FEF08A]">{oppName}</p>
            <p className="text-sm font-bold tabular-nums">
              {s.opponentCount} cards · {s.opponentBooks.length} Books
            </p>
            {s.opponentBooks.length > 0 && (
              <p className="mt-1 text-xs text-white/80 font-mono">
                {s.opponentBooks.map(rankLabel).join(', ')}
              </p>
            )}
          </div>
          <div className="flex -space-x-7">
            {Array.from({ length: Math.min(5, s.opponentCount) }).map((_, i) => (
              <CardBack key={i} size="xs" />
            ))}
          </div>
        </div>

        <div className="rounded-xl border-2 border-[#18181B] bg-[#14532D] p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#FEF08A]">
              Your Books ({s.myBooks.length})
            </p>
            <p className="mt-1 text-sm font-bold font-mono text-white">
              {s.myBooks.length > 0
                ? s.myBooks.map((r) => `${rankLabel(r)}s`).join(' · ')
                : 'No 4-of-a-kind books yet'}
            </p>
          </div>
        </div>
      </div>

      {/* Pond + Ask Controls */}
      <div className="flex flex-wrap items-center justify-center gap-8 py-4">
        <div className="flex flex-col items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#FEF08A]">
            The Pond ({s.pondCount})
          </span>
          <CardBack
            size="md"
            stackedCount={s.pondCount > 10 ? 3 : s.pondCount > 0 ? 1 : 0}
            disabled={!myTurn || s.phase !== 'MUST_FISH'}
            onClick={() => {
              playCardFlipSound(muted);
              onAction('fish');
            }}
            label="Draw from the pond"
          />
          {myTurn && s.phase === 'MUST_FISH' && (
            <button
              type="button"
              onClick={() => {
                playCardFlipSound(muted);
                onAction('fish');
              }}
              className="rounded-xl border-2 border-[#18181B] bg-[#38BDF8] px-5 py-2 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-y-0.5 transition-transform cursor-pointer whitespace-nowrap"
            >
              Go Fish!
            </button>
          )}
        </div>

        {myTurn && s.phase === 'ASK' && (
          <div className="max-w-md rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-4 text-[#18181B] shadow-[4px_4px_0_#18181B] space-y-3">
            <p className="text-sm font-bold">
              Ask {oppName} for any rank you hold:
            </p>
            <div className="flex flex-wrap gap-2">
              {uniqueRanks.map((rank) => (
                <button
                  key={rank}
                  type="button"
                  onClick={() => {
                    playCardFlipSound(muted);
                    onAction('ask', { rank });
                  }}
                  className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-3.5 py-2 font-mono text-sm font-bold text-[#18181B] hover:bg-[#FF6B35] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  Got {rankLabel(rank)}s?
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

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
                ? s.phase === 'MUST_FISH'
                  ? 'Click Pond to Go Fish!'
                  : 'Your Turn — Ask for a Rank'
                : `Waiting on ${oppName}...`}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {s.myHand.map((card) => (
            <PlayingCard
              key={card.id}
              card={card}
              size="sm"
              disabled={!myTurn || s.phase !== 'ASK'}
              onClick={
                myTurn && s.phase === 'ASK'
                  ? () => {
                      playCardFlipSound(muted);
                      onAction('ask', { rank: card.rank });
                    }
                  : undefined
              }
            />
          ))}
        </div>
      </div>
    </GameTableShell>
  );
}
