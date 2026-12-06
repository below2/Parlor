import { useEffect, useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import type { RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playFalseSlapBuzzSound,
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

export function SlapjackView({
  room,
  onAction,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: Props) {
  const s = room.slapjackState;
  const [muted, setMuted] = useState(false);
  const prevCardsRef = useRef(0);
  const prevSlapIdRef = useRef<string | null>(null);
  const prevPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (!s) return;
    if (s.cardsPlayed > prevCardsRef.current) {
      playCardFlipSound(muted);
    }
    prevCardsRef.current = s.cardsPlayed;
    if (s.lastSlap && s.lastSlap.id !== prevSlapIdRef.current) {
      if (s.lastSlap.type === 'valid') {
        playSlapSuccessSound(muted);
      } else {
        playFalseSlapBuzzSound(muted);
      }
      prevSlapIdRef.current = s.lastSlap.id;
    }
    if (s.phase === 'GAME_OVER' && prevPhaseRef.current !== 'GAME_OVER') {
      playVictorySound(muted);
    }
    prevPhaseRef.current = s.phase;
  }, [s, muted]);

  // Keyboard shortcuts: Space = Flip, S/Enter = Slap!
  useEffect(() => {
    const mySeat = room.mySeat ?? 1;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return;
      if (!s || s.phase !== 'PLAYING') return;
      if (e.code === 'Space' && s.turnSeat === mySeat) {
        e.preventDefault();
        onAction('flip');
      } else if (e.code === 'KeyS' || e.code === 'Enter') {
        e.preventDefault();
        onAction('slap');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [s, room.mySeat, onAction]);

  if (!s) return null;
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const myCount = mySeat === 1 ? s.player1DeckCount : s.player2DeckCount;
  const oppCount = oppSeat === 1 ? s.player1DeckCount : s.player2DeckCount;
  const myTurn = s.phase === 'PLAYING' && s.turnSeat === mySeat;
  const oppName = room.players[oppSeat - 1]?.name ?? 'Opponent';
  const meName = room.players[mySeat - 1]?.name ?? 'You';

  return (
    <GameTableShell
      room={room}
      gameTitle="Slapjack"
      subtitle={`Pile: ${s.pileCount} · Space to Flip · S to Slap`}
      lastEventText={s.lastEventText}
      taunts={['FASTEST HANDS!', 'JACK!!', 'FAKE SLAP!', 'MY PILE!']}
      gameOver={s.phase === 'GAME_OVER'}
      winnerText={
        s.winnerSeat === mySeat
          ? `${meName} Slapped Their Way to All 52 Cards!`
          : `${oppName} Won All 52 Cards!`
      }
      rematchVotes={s.rematchVotes}
      muted={muted}
      onToggleMute={() => setMuted((m) => !m)}
      onVoteRematch={onVoteRematch}
      onReturnToLobby={onReturnToLobby}
      onSendChat={onSendChat}
      onOpenRules={onOpenRules}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center py-6">
        {/* Opponent Stack */}
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5">
          <p className="text-sm font-bold text-[#FEF08A]">{oppName}</p>
          <CardBack size="md" stackedCount={oppCount > 15 ? 3 : oppCount > 0 ? 1 : 0} />
          <p className="font-mono text-2xl font-bold tabular-nums">{oppCount} cards</p>
        </div>

        {/* Center Pile + SLAP button */}
        <div className="flex flex-col items-center gap-4">
          <span className="text-xs font-bold uppercase tracking-wide text-[#FEF08A]">
            Center Pile ({s.pileCount})
          </span>
          {s.pileTop ? (
            <PlayingCard
              card={s.pileTop}
              size="lg"
              highlight={s.pileTop.rank === 11 ? 'winner' : 'neutral'}
            />
          ) : (
            <div className="w-36 h-52 rounded-2xl border-2 border-dashed border-white/50 flex items-center justify-center text-sm font-bold text-white/75 text-center px-3">
              Flip a card!
            </div>
          )}

          <button
            type="button"
            disabled={s.phase !== 'PLAYING' || s.pileCount === 0}
            onClick={() => onAction('slap')}
            className="inline-flex items-center gap-2 rounded-2xl border-3 border-[#18181B] bg-[#FF6B35] px-8 py-3.5 text-lg font-display font-bold text-white shadow-[4px_4px_0_#18181B] hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            <Hand className="h-5 w-5" />
            <span>SLAP! (S)</span>
          </button>
        </div>

        {/* Your Stack */}
        <div className="flex flex-col items-center gap-3 rounded-xl border-2 border-[#18181B] bg-[#14532D] p-5">
          <p className="text-sm font-bold text-[#FEF08A]">{meName} (You)</p>
          <CardBack
            size="md"
            stackedCount={myCount > 15 ? 3 : myCount > 0 ? 1 : 0}
            disabled={!myTurn}
            onClick={() => onAction('flip')}
            label="Flip card"
          />
          <p className="font-mono text-2xl font-bold tabular-nums">{myCount} cards</p>
          <button
            type="button"
            disabled={!myTurn}
            onClick={() => onAction('flip')}
            className="w-full rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] disabled:opacity-45 cursor-pointer whitespace-nowrap"
          >
            {myTurn ? 'Flip Card (Space)' : `Wait for ${oppName}`}
          </button>
        </div>
      </div>
    </GameTableShell>
  );
}
