import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  RotateCcw,
  Send,
  Swords,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { RoomView, WarBattleSlot } from '../shared/types.ts';
import {
  playCardFlipSound,
  playVictorySound,
  playWarDeclaredSound,
  playWinTrickSound,
} from '../utils/sound.ts';
import { CardBack, PlayingCard } from './PlayingCard.tsx';

interface WarTableViewProps {
  room: RoomView;
  onFlip: () => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
}

function formatDuration(startedAt: number, endedAt: number | null): string {
  const end = endedAt ?? Date.now();
  const totalSec = Math.max(1, Math.floor((end - startedAt) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function WarTableView({
  room,
  onFlip,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: WarTableViewProps) {
  const war = room.warState;
  const [muted, setMuted] = useState(false);
  const [chatDraft, setChatDraft] = useState('');

  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const me = room.players[mySeat - 1];
  const opp = room.players[oppSeat - 1];

  // Sound effect triggers keyed to state transitions
  const prevPhaseRef = useRef(war?.phase ?? null);
  const prevMyCommittedRef = useRef(false);
  const prevOppCommittedRef = useRef(false);

  const myCommitted = war
    ? mySeat === 1
      ? war.player1Committed
      : war.player2Committed
    : false;
  const oppCommitted = war
    ? mySeat === 1
      ? war.player2Committed
      : war.player1Committed
    : false;

  useEffect(() => {
    if (!war) return;

    if (
      (myCommitted && !prevMyCommittedRef.current) ||
      (oppCommitted && !prevOppCommittedRef.current)
    ) {
      playCardFlipSound(muted);
    }
    prevMyCommittedRef.current = myCommitted;
    prevOppCommittedRef.current = oppCommitted;

    if (war.phase !== prevPhaseRef.current) {
      if (war.phase === 'REVEALED') {
        if (war.roundWinnerSeat === 'tie') {
          playWarDeclaredSound(muted);
        } else {
          playWinTrickSound(muted);
        }
      } else if (war.phase === 'GAME_OVER') {
        playVictorySound(muted);
      }
      prevPhaseRef.current = war.phase;
    }
  }, [war, myCommitted, oppCommitted, muted]);

  // Spacebar shortcut for flipping card
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (
        war &&
        (war.phase === 'WAITING_FLIPS' || war.phase === 'WAR_WAITING_FLIPS') &&
        !myCommitted
      ) {
        e.preventDefault();
        onFlip();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [war, myCommitted, onFlip]);

  if (!war) return null;

  const myDeckCount =
    mySeat === 1 ? war.player1DeckCount : war.player2DeckCount;
  const oppDeckCount =
    mySeat === 1 ? war.player2DeckCount : war.player1DeckCount;

  const mySlot: WarBattleSlot =
    mySeat === 1 ? war.player1Slot : war.player2Slot;
  const oppSlot: WarBattleSlot =
    mySeat === 1 ? war.player2Slot : war.player1Slot;

  const totalCardsInPlay =
    myDeckCount + oppDeckCount + war.potCount || 52;
  const myPct = Math.round((myDeckCount / totalCardsInPlay) * 100);

  const canAct =
    (war.phase === 'WAITING_FLIPS' || war.phase === 'WAR_WAITING_FLIPS') &&
    !myCommitted;
  const isWarPhase =
    war.phase === 'WAR_WAITING_FLIPS' ||
    (war.phase === 'REVEALED' && war.roundWinnerSeat === 'tie') ||
    war.warDepth > 0;

  const myHighlight: 'winner' | 'tie' | 'neutral' =
    war.phase === 'REVEALED'
      ? war.roundWinnerSeat === 'tie'
        ? 'tie'
        : war.roundWinnerSeat === mySeat
          ? 'winner'
          : 'neutral'
      : 'neutral';

  const oppHighlight: 'winner' | 'tie' | 'neutral' =
    war.phase === 'REVEALED'
      ? war.roundWinnerSeat === 'tie'
        ? 'tie'
        : war.roundWinnerSeat === oppSeat
          ? 'winner'
          : 'neutral'
      : 'neutral';

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    onSendChat(chatDraft);
    setChatDraft('');
  };

  const rematchVoteCount =
    (war.rematchVotes[1] ? 1 : 0) + (war.rematchVotes[2] ? 1 : 0);
  const iVotedRematch = war.rematchVotes[mySeat];

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Primary Felt Card Arena */}
        <section className="lg:col-span-8 flex flex-col justify-between rounded-2xl border-4 border-[#3E2723] bg-[#0F5132] bg-[radial-gradient(circle_at_center,_#146C43_0%,_#0F5132_65%,_#0A3622_100%)] text-white shadow-xl overflow-hidden min-h-[640px]">
          {/* Table Top HUD */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/15 bg-black/20 px-5 py-3">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-medium text-white/90 tabular-nums">
              <span>Table {room.code}</span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span>Round {Math.max(1, war.roundNumber)}</span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span>Pot {war.potCount}</span>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span>Wars {war.warsCount}</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMuted((m) => !m)}
                aria-label={muted ? 'Unmute game sounds' : 'Mute game sounds'}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>Rules</span>
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Lobby</span>
              </button>
            </div>
          </div>

          {/* Opponent Zone (Top) */}
          <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-white/10">
            <div>
              <p className="text-xs font-medium text-white/70">
                Opponent · {opp?.connected ? 'Online' : 'Reconnecting'}
              </p>
              <p className="mt-0.5 text-lg font-semibold text-white">
                {opp?.name ?? 'Opponent'}
              </p>
              <p className="mt-0.5 font-mono text-xs text-white/80 tabular-nums">
                {oppDeckCount} {oppDeckCount === 1 ? 'card' : 'cards'} in deck
              </p>
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right text-xs font-medium text-white/80">
                {oppCommitted && war.phase !== 'REVEALED'
                  ? 'Card placed'
                  : war.phase === 'WAITING_FLIPS' ||
                      war.phase === 'WAR_WAITING_FLIPS'
                    ? 'Deciding...'
                    : ''}
              </div>
              {oppDeckCount > 0 ? (
                <CardBack
                  size="sm"
                  stackedCount={oppDeckCount > 15 ? 3 : oppDeckCount > 5 ? 2 : 1}
                />
              ) : (
                <div className="flex h-24 w-16 items-center justify-center rounded-md border border-dashed border-white/25 text-xs text-white/50">
                  Empty
                </div>
              )}
            </div>
          </div>

          {/* Center Battle Zone */}
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-6 gap-5">
            {isWarPhase && (
              <div className="inline-flex items-center gap-2 rounded-lg bg-[#991B1B] px-4 py-1.5 text-xs font-semibold tracking-wide text-white shadow-md">
                <Swords className="h-4 w-4" />
                <span>
                  War Escalation · Depth {Math.max(1, war.warDepth)} ·{' '}
                  {war.potCount} Cards at Stake
                </span>
              </div>
            )}

            <div className="grid w-full max-w-xl grid-cols-2 gap-6 sm:gap-10 items-center justify-items-center">
              {/* Opponent Battle Slot */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-medium text-white/75">
                  {opp?.name ?? 'Opponent'}
                </span>
                <div className="relative flex h-44 w-32 sm:h-52 sm:w-36 items-center justify-center">
                  {oppSlot.revealedCard ? (
                    <motion.div
                      key={`${oppSlot.revealedCard.id}-${war.roundNumber}-${war.warDepth}`}
                      initial={{ opacity: 0, y: -14, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="relative"
                    >
                      {oppSlot.faceDownCount > 0 && (
                        <div className="absolute -bottom-2 -right-2 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300 z-10 tabular-nums">
                          +{oppSlot.faceDownCount} facedown
                        </div>
                      )}
                      <PlayingCard
                        card={oppSlot.revealedCard}
                        highlight={oppHighlight}
                      />
                    </motion.div>
                  ) : oppCommitted ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.15 }}
                    >
                      <CardBack size="lg" stackedCount={1} />
                    </motion.div>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/20 bg-black/10 p-4 text-center text-xs text-white/55">
                      Waiting for flip
                    </div>
                  )}
                </div>
              </div>

              {/* Your Battle Slot */}
              <div className="flex flex-col items-center gap-2">
                <span className="text-xs font-medium text-white/75">
                  {me?.name ?? 'You'} (You)
                </span>
                <div className="relative flex h-44 w-32 sm:h-52 sm:w-36 items-center justify-center">
                  {mySlot.revealedCard ? (
                    <motion.div
                      key={`${mySlot.revealedCard.id}-${war.roundNumber}-${war.warDepth}`}
                      initial={{ opacity: 0, y: 14, scale: 0.94 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                      className="relative"
                    >
                      {mySlot.faceDownCount > 0 && (
                        <div className="absolute -bottom-2 -right-2 rounded-md bg-black/75 px-2 py-0.5 font-mono text-[11px] font-semibold text-amber-300 z-10 tabular-nums">
                          +{mySlot.faceDownCount} facedown
                        </div>
                      )}
                      <PlayingCard
                        card={mySlot.revealedCard}
                        highlight={myHighlight}
                      />
                    </motion.div>
                  ) : myCommitted ? (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.15 }}
                    >
                      <CardBack size="lg" stackedCount={1} />
                    </motion.div>
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-white/25 bg-black/10 p-4 text-center text-xs text-white/65">
                      {war.phase === 'WAR_WAITING_FLIPS'
                        ? 'Place War stakes'
                        : 'Your battle slot'}
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Live Round Event Readout */}
            <p
              aria-live="polite"
              className="max-w-lg text-center text-sm sm:text-base font-medium text-white/95"
            >
              {war.lastEventText}
            </p>
          </div>

          {/* Your Zone & Primary Flip Action (Bottom) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/10 bg-black/15 px-6 py-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                disabled={!canAct}
                onClick={onFlip}
                aria-label="Draw top card from your deck"
                className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-md ${
                  canAct ? 'cursor-pointer hover:-translate-y-0.5 transition-transform' : 'opacity-80 cursor-default'
                }`}
              >
                {myDeckCount > 0 ? (
                  <CardBack
                    size="sm"
                    stackedCount={myDeckCount > 15 ? 3 : myDeckCount > 5 ? 2 : 1}
                  />
                ) : (
                  <div className="flex h-24 w-16 items-center justify-center rounded-md border border-dashed border-white/25 text-xs text-white/50">
                    Empty
                  </div>
                )}
              </button>

              <div>
                <p className="text-xs font-medium text-white/70">Your Deck</p>
                <p className="mt-0.5 text-lg font-semibold text-white">
                  {me?.name ?? 'You'}
                </p>
                <p className="mt-0.5 font-mono text-xs text-white/85 tabular-nums">
                  {myDeckCount} {myDeckCount === 1 ? 'card' : 'cards'} remaining
                </p>
              </div>
            </div>

            <div className="flex flex-col items-end gap-1.5">
              <button
                type="button"
                disabled={!canAct}
                onClick={onFlip}
                className={`rounded-xl px-6 py-3 text-sm sm:text-base font-semibold shadow-lg transition-all whitespace-nowrap ${
                  !canAct
                    ? 'bg-white/15 text-white/60 cursor-not-allowed'
                    : war.phase === 'WAR_WAITING_FLIPS'
                      ? 'bg-[#B91C1C] text-white hover:bg-[#991B1B] cursor-pointer'
                      : 'bg-[#F59E0B] text-[#18181B] hover:bg-[#D97706] cursor-pointer'
                }`}
              >
                {war.phase === 'REVEALED'
                  ? 'Resolving Round...'
                  : myCommitted
                    ? 'Waiting for Opponent...'
                    : war.phase === 'WAR_WAITING_FLIPS'
                      ? 'Place War Cards'
                      : 'Flip Card'}
              </button>
              <span className="text-[11px] text-white/65">
                Shortcut: press Space to flip
              </span>
            </div>
          </div>
        </section>

        {/* Right Column: Match Balance & Table Chat */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          {/* Deck Share Meter */}
          <div className="rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-5 space-y-3">
            <div className="flex items-center justify-between text-sm font-semibold text-[#18181B]">
              <span>Deck Control</span>
              <span className="font-mono text-xs text-zinc-600 tabular-nums">
                {myDeckCount} vs {oppDeckCount}
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200">
              <div
                className="h-full bg-[#0F5132] transition-all duration-300"
                style={{ width: `${myPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-600 tabular-nums">
              <span>
                You ({myPct}%)
              </span>
              <span>
                {opp?.name ?? 'Opponent'} ({100 - myPct}%)
              </span>
            </div>
          </div>

          {/* Table Chat */}
          <div
            id="lobby-chat"
            className="flex flex-1 flex-col rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-5 min-h-[380px] max-h-[500px]"
          >
            <div className="border-b border-zinc-200 pb-3">
              <h2 className="font-display text-lg font-semibold text-[#18181B]">
                Table Chat
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
              {room.chat.map((msg) => (
                <div key={msg.id} className="text-sm">
                  {msg.senderSeat === 'system' ? (
                    <p className="text-xs text-zinc-500 italic">{msg.text}</p>
                  ) : (
                    <div>
                      <span className="font-semibold text-[#18181B]">
                        {msg.senderName}
                      </span>
                      <span className="text-zinc-400 mx-1.5">·</span>
                      <span className="text-zinc-700 break-words">
                        {msg.text}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <form
              onSubmit={handleChatSubmit}
              className="flex items-center gap-2 border-t border-zinc-200 pt-3"
            >
              <input
                type="text"
                maxLength={240}
                value={chatDraft}
                onChange={(e) => setChatDraft(e.target.value)}
                placeholder="Send a message..."
                className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-zinc-400 focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#0F5132] text-white hover:bg-[#0B3D25] transition-colors shrink-0 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* Victory / End-of-Match Modal */}
      {war.phase === 'GAME_OVER' && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="war-victory-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6 sm:p-8 shadow-2xl text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0F5132]/10 text-[#0F5132]">
              <Trophy className="h-6 w-6" />
            </div>
            <p className="mt-4 text-xs font-medium text-zinc-500">
              Match Complete · War
            </p>
            <h2
              id="war-victory-title"
              className="mt-1 font-display text-3xl font-semibold text-[#18181B]"
            >
              {war.winnerSeat === mySeat
                ? 'You Won the Match'
                : `${opp?.name ?? 'Opponent'} Won`}
            </h2>
            <p className="mt-2 text-sm text-zinc-600">{war.winReason}</p>

            <div className="mt-6 grid grid-cols-2 gap-3 border-y border-zinc-200 py-4 text-left">
              <div>
                <p className="text-xs text-zinc-500">Rounds Played</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                  {war.roundNumber}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Wars Fought</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                  {war.warsCount}
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Largest Pot</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                  {war.largestPotWon} cards
                </p>
              </div>
              <div>
                <p className="text-xs text-zinc-500">Match Duration</p>
                <p className="mt-0.5 font-mono text-lg font-semibold text-[#18181B] tabular-nums">
                  {formatDuration(war.startedAt, war.endedAt)}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-3">
              <button
                type="button"
                onClick={onVoteRematch}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-5 py-3 text-sm font-semibold text-white hover:bg-[#0B3D25] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>
                  {iVotedRematch
                    ? `Rematch Ready (${rematchVoteCount}/2)`
                    : `Play Again (${rematchVoteCount}/2)`}
                </span>
              </button>
              <button
                type="button"
                onClick={onReturnToLobby}
                className="w-full rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer"
              >
                Return to Lobby
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
