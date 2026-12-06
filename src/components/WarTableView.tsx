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

const WAR_TAUNTS = ['RIGGED!!', 'BOW DOWN', 'TIE?!', 'MY CARDS!'];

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
    <main className="parlor-polka min-h-[calc(100vh-72px)]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Felt Arena */}
          <section className="lg:col-span-8 flex flex-col justify-between rounded-2xl border-4 border-[#18181B] bg-[#15803D] bg-[radial-gradient(circle_at_center,_#22C55E_0%,_#15803D_70%,_#14532D_100%)] text-white shadow-[6px_6px_0_#18181B] overflow-hidden min-h-[640px]">
            {/* Table Top HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#18181B] bg-[#18181B]/75 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[#FEF08A] tabular-nums">
                <span>War · Table {room.code}</span>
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
                  className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-white/30 bg-white/10 text-white hover:bg-white/25 transition-colors cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5" />
                  <span>Rules</span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="inline-flex items-center gap-1.5 rounded-lg border-2 border-white/30 bg-white/10 px-3 py-1.5 text-xs font-bold text-white hover:bg-white/25 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  <span>Lobby</span>
                </button>
              </div>
            </div>

            {/* Opponent Zone */}
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b-2 border-black/20 bg-black/10">
              <div>
                <p className="text-xs font-bold text-[#FEF08A]">
                  Opponent · {opp?.connected ? 'Here' : 'Reconnecting...'}
                </p>
                <p className="mt-0.5 font-display text-xl font-bold text-white">
                  {opp?.name ?? 'Opponent'}
                </p>
                <p className="mt-0.5 font-mono text-xs font-bold text-white/90 tabular-nums">
                  {oppDeckCount} {oppDeckCount === 1 ? 'card' : 'cards'} left
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right text-xs font-bold text-[#FEF08A]">
                  {oppCommitted && war.phase !== 'REVEALED'
                    ? 'Card locked!'
                    : war.phase === 'WAITING_FLIPS' ||
                        war.phase === 'WAR_WAITING_FLIPS'
                      ? 'Staring at deck...'
                      : ''}
                </div>
                {oppDeckCount > 0 ? (
                  <CardBack
                    size="sm"
                    stackedCount={oppDeckCount > 15 ? 3 : oppDeckCount > 5 ? 2 : 1}
                  />
                ) : (
                  <div className="flex h-24 w-16 items-center justify-center rounded-lg border-2 border-dashed border-white/35 text-xs font-bold text-white/60">
                    0
                  </div>
                )}
              </div>
            </div>

            {/* Center Battle Zone */}
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-6 gap-5">
              {isWarPhase && (
                <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#EF4444] px-4 py-1.5 text-xs font-bold tracking-wide text-white shadow-[3px_3px_0_#18181B]">
                  <Swords className="h-4 w-4" />
                  <span>
                    IT&apos;S WAR!! Round {Math.max(1, war.warDepth)} ·{' '}
                    {war.potCount} Cards in the Pit
                  </span>
                </div>
              )}

              <div className="grid w-full max-w-xl grid-cols-2 gap-6 sm:gap-10 items-center justify-items-center">
                {/* Opponent Slot */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-white/90">
                    {opp?.name ?? 'Opponent'}
                  </span>
                  <div className="relative flex h-44 w-32 sm:h-52 sm:w-36 items-center justify-center">
                    {oppSlot.revealedCard ? (
                      <motion.div
                        key={`${oppSlot.revealedCard.id}-${war.roundNumber}-${war.warDepth}`}
                        initial={{ opacity: 0, y: -14, rotate: -4, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, rotate: -2, scale: 1 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="relative"
                      >
                        {oppSlot.faceDownCount > 0 && (
                          <div className="absolute -bottom-2 -right-2 rounded-lg border-2 border-[#18181B] bg-[#FEF08A] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B] z-10 tabular-nums">
                            +{oppSlot.faceDownCount} hidden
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
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/35 bg-black/15 p-4 text-center text-xs font-bold text-white/70">
                        Waiting for flip
                      </div>
                    )}
                  </div>
                </div>

                {/* Your Slot */}
                <div className="flex flex-col items-center gap-2">
                  <span className="text-xs font-bold text-[#FEF08A]">
                    {me?.name ?? 'You'} (You)
                  </span>
                  <div className="relative flex h-44 w-32 sm:h-52 sm:w-36 items-center justify-center">
                    {mySlot.revealedCard ? (
                      <motion.div
                        key={`${mySlot.revealedCard.id}-${war.roundNumber}-${war.warDepth}`}
                        initial={{ opacity: 0, y: 14, rotate: 4, scale: 0.94 }}
                        animate={{ opacity: 1, y: 0, rotate: 2, scale: 1 }}
                        transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
                        className="relative"
                      >
                        {mySlot.faceDownCount > 0 && (
                          <div className="absolute -bottom-2 -right-2 rounded-lg border-2 border-[#18181B] bg-[#FEF08A] px-2 py-0.5 font-mono text-[11px] font-bold text-[#18181B] z-10 tabular-nums">
                            +{mySlot.faceDownCount} hidden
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
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/40 bg-black/15 p-4 text-center text-xs font-bold text-white/75">
                        {war.phase === 'WAR_WAITING_FLIPS'
                          ? 'Drop War cards!'
                          : 'Your battle spot'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Event Banner */}
              <p
                aria-live="polite"
                className="max-w-lg rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] px-4 py-2 text-center text-sm sm:text-base font-bold text-[#18181B] shadow-[3px_3px_0_#18181B]"
              >
                {war.lastEventText}
              </p>
            </div>

            {/* Your Zone */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-black/25 bg-black/20 px-6 py-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  disabled={!canAct}
                  onClick={onFlip}
                  aria-label="Flip top card from your deck"
                  className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A] rounded-lg ${
                    canAct
                      ? 'cursor-pointer hover:-translate-y-1 transition-transform'
                      : 'opacity-80 cursor-default'
                  }`}
                >
                  {myDeckCount > 0 ? (
                    <CardBack
                      size="sm"
                      stackedCount={myDeckCount > 15 ? 3 : myDeckCount > 5 ? 2 : 1}
                    />
                  ) : (
                    <div className="flex h-24 w-16 items-center justify-center rounded-lg border-2 border-dashed border-white/35 text-xs font-bold text-white/60">
                      0
                    </div>
                  )}
                </button>

                <div>
                  <p className="text-xs font-bold text-[#FEF08A]">Your Stack</p>
                  <p className="mt-0.5 font-display text-xl font-bold text-white">
                    {me?.name ?? 'You'}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-white/90 tabular-nums">
                    {myDeckCount} {myDeckCount === 1 ? 'card' : 'cards'} remaining
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  disabled={!canAct}
                  onClick={onFlip}
                  className={`rounded-xl border-2 border-[#18181B] px-6 py-3 text-sm sm:text-base font-bold shadow-[4px_4px_0_#18181B] transition-transform whitespace-nowrap ${
                    !canAct
                      ? 'bg-zinc-200 text-zinc-500 shadow-none cursor-not-allowed'
                      : war.phase === 'WAR_WAITING_FLIPS'
                        ? 'bg-[#EF4444] text-white hover:-translate-x-0.5 hover:-translate-y-0.5 cursor-pointer'
                        : 'bg-[#FACC15] text-[#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 cursor-pointer'
                  }`}
                >
                  {war.phase === 'REVEALED'
                    ? 'Settling Dust...'
                    : myCommitted
                      ? 'Waiting on Friend...'
                      : war.phase === 'WAR_WAITING_FLIPS'
                        ? 'SLAM WAR CARDS!'
                        : 'FLIP CARD!'}
                </button>
                <span className="text-[11px] font-semibold text-white/80">
                  Pro tip: mash Spacebar to flip
                </span>
              </div>
            </div>
          </section>

          {/* Right Column: Deck Meter & Trash Talk */}
          <aside className="lg:col-span-4 flex flex-col gap-6">
            <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[5px_5px_0_#18181B] space-y-3">
              <div className="flex items-center justify-between text-sm font-bold text-[#18181B]">
                <span>Card Hoard Meter</span>
                <span className="font-mono text-xs tabular-nums">
                  {myDeckCount} vs {oppDeckCount}
                </span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-lg border-2 border-[#18181B] bg-[#FECACA]">
                <div
                  className="h-full bg-[#16A34A] transition-all duration-300"
                  style={{ width: `${myPct}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-zinc-700 tabular-nums">
                <span>You ({myPct}%)</span>
                <span>
                  {opp?.name ?? 'Opponent'} ({100 - myPct}%)
                </span>
              </div>
            </div>

            <div
              id="lobby-chat"
              className="flex flex-1 flex-col rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[5px_5px_0_#18181B] min-h-[380px] max-h-[500px]"
            >
              <div className="border-b-2 border-[#18181B]/15 pb-3">
                <h2 className="font-display text-xl font-bold text-[#18181B]">
                  Trash Talk Box
                </h2>
              </div>

              <div className="flex-1 overflow-y-auto py-3 space-y-2.5">
                {room.chat.map((msg) => (
                  <div key={msg.id} className="text-sm">
                    {msg.senderSeat === 'system' ? (
                      <p className="text-xs font-medium text-[#7C3AED]">
                        {msg.text}
                      </p>
                    ) : (
                      <div>
                        <span className="font-bold text-[#18181B]">
                          {msg.senderName}
                        </span>
                        <span className="text-zinc-400 mx-1.5">·</span>
                        <span className="text-zinc-800 break-words">
                          {msg.text}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-1.5 border-t-2 border-[#18181B]/15 pt-2.5 pb-2">
                {WAR_TAUNTS.map((taunt) => (
                  <button
                    key={taunt}
                    type="button"
                    onClick={() => onSendChat(taunt)}
                    className="rounded-lg border border-[#18181B] bg-[#FEF08A] px-2 py-1 text-[11px] font-bold text-[#18181B] hover:bg-[#FDE047] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {taunt}
                  </button>
                ))}
              </div>

              <form
                onSubmit={handleChatSubmit}
                className="flex items-center gap-2 pt-1"
              >
                <input
                  type="text"
                  maxLength={240}
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Yell at your friend..."
                  className="flex-1 rounded-xl border-2 border-[#18181B] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
                />
                <button
                  type="submit"
                  aria-label="Send message"
                  className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#16A34A] text-white hover:bg-[#15803D] transition-colors shrink-0 cursor-pointer"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </aside>
        </div>

        {/* Victory Modal */}
        {war.phase === 'GAME_OVER' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="war-victory-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-md rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 sm:p-8 shadow-[8px_8px_0_#18181B] text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FACC15] text-[#18181B]">
                <Trophy className="h-7 w-7" />
              </div>
              <p className="mt-4 text-xs font-bold text-[#7C3AED]">
                Match Over · War
              </p>
              <h2
                id="war-victory-title"
                className="mt-1 font-display text-3xl font-bold text-[#18181B]"
              >
                {war.winnerSeat === mySeat
                  ? 'You Robbed Them Blind!'
                  : `${opp?.name ?? 'Opponent'} Took Everything`}
              </h2>
              <p className="mt-2 text-sm font-medium text-zinc-700">
                {war.winReason}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 border-y-2 border-[#18181B]/15 py-4 text-left">
                <div>
                  <p className="text-xs font-semibold text-zinc-500">Rounds</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {war.roundNumber}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500">
                    Wars Fought
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {war.warsCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500">
                    Biggest Pot
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {war.largestPotWon} cards
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500">Duration</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {formatDuration(war.startedAt, war.endedAt)}
                  </p>
                </div>
              </div>

              <div className="mt-6 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={onVoteRematch}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-5 py-3 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>
                    {iVotedRematch
                      ? `Run It Back? (${rematchVoteCount}/2)`
                      : `Play Again (${rematchVoteCount}/2)`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onReturnToLobby}
                  className="w-full rounded-xl border-2 border-[#18181B] bg-white px-5 py-2.5 text-sm font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors cursor-pointer"
                >
                  Pick Another Game
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
