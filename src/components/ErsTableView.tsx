import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Flame,
  Hand,
  RotateCcw,
  Send,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { RoomView } from '../shared/types.ts';
import {
  playCardFlipSound,
  playFalseSlapBuzzSound,
  playSlapSuccessSound,
  playVictorySound,
  playWinTrickSound,
} from '../utils/sound.ts';
import { CardBack, PlayingCard } from './PlayingCard.tsx';

interface ErsTableViewProps {
  room: RoomView;
  onPlayCard: () => void;
  onSlap: () => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
}

const ERS_TAUNTS = ['FAST HANDS', 'FAKE SLAP!', 'NOOOO', 'MY PILE!'];

function formatDuration(startedAt: number, endedAt: number | null): string {
  const end = endedAt ?? Date.now();
  const totalSec = Math.max(1, Math.floor((end - startedAt) / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function ErsTableView({
  room,
  onPlayCard,
  onSlap,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
}: ErsTableViewProps) {
  const ers = room.ersState;
  const [muted, setMuted] = useState(false);
  const [chatDraft, setChatDraft] = useState('');

  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const me = room.players[mySeat - 1];
  const opp = room.players[oppSeat - 1];

  const prevCardsPlayedRef = useRef(ers?.cardsPlayed ?? 0);
  const prevSlapIdRef = useRef<string | null>(ers?.lastSlap?.id ?? null);
  const prevPhaseRef = useRef(ers?.phase ?? null);

  useEffect(() => {
    if (!ers) return;

    if (ers.cardsPlayed > prevCardsPlayedRef.current) {
      playCardFlipSound(muted);
    }
    prevCardsPlayedRef.current = ers.cardsPlayed;

    if (ers.lastSlap && ers.lastSlap.id !== prevSlapIdRef.current) {
      if (ers.lastSlap.type === 'valid') {
        playSlapSuccessSound(muted);
      } else {
        playFalseSlapBuzzSound(muted);
      }
      prevSlapIdRef.current = ers.lastSlap.id;
    }

    if (ers.phase !== prevPhaseRef.current) {
      if (ers.phase === 'CHALLENGE_WON') {
        playWinTrickSound(muted);
      } else if (ers.phase === 'GAME_OVER') {
        playVictorySound(muted);
      }
      prevPhaseRef.current = ers.phase;
    }
  }, [ers, muted]);

  // Keyboard shortcuts: Space = Play Card (when your turn), S or Enter = SLAP!
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (!ers || ers.phase === 'GAME_OVER') return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (ers.phase === 'PLAYING' && ers.turnSeat === mySeat) {
          onPlayCard();
        }
      } else if (e.code === 'KeyS' || e.code === 'Enter') {
        e.preventDefault();
        onSlap();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [ers, mySeat, onPlayCard, onSlap]);

  if (!ers) return null;

  const myDeckCount =
    mySeat === 1 ? ers.player1DeckCount : ers.player2DeckCount;
  const oppDeckCount =
    mySeat === 1 ? ers.player2DeckCount : ers.player1DeckCount;

  const isMyTurn = ers.phase === 'PLAYING' && ers.turnSeat === mySeat;
  const canPlay = isMyTurn && myDeckCount > 0;
  const myPct = Math.round((myDeckCount / 52) * 100);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    onSendChat(chatDraft);
    setChatDraft('');
  };

  const rematchVoteCount =
    (ers.rematchVotes[1] ? 1 : 0) + (ers.rematchVotes[2] ? 1 : 0);
  const iVotedRematch = ers.rematchVotes[mySeat];

  return (
    <main className="parlor-polka min-h-[calc(100vh-72px)]">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Primary Felt Slap Arena */}
          <section className="lg:col-span-8 flex flex-col justify-between rounded-2xl border-4 border-[#18181B] bg-[#0F766E] bg-[radial-gradient(circle_at_center,_#14B8A6_0%,_#0F766E_68%,_#115E59_100%)] text-white shadow-[6px_6px_0_#18181B] overflow-hidden min-h-[660px]">
            {/* Top HUD */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#18181B] bg-[#18181B]/80 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm font-bold text-[#FEF08A] tabular-nums">
                <span>Ratscrew · Table {room.code}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>Pile {ers.pileCount}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>Slaps {ers.slapCount}</span>
                <span aria-hidden="true" className="text-white/40">
                  ·
                </span>
                <span>Burns {ers.burnCount}</span>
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
            <div className="flex items-center justify-between gap-4 px-6 py-4 border-b-2 border-black/20 bg-black/15">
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
                <div className="text-right text-xs font-bold">
                  {ers.phase === 'PLAYING' && ers.turnSeat === oppSeat ? (
                    <span className="rounded-lg border-2 border-[#18181B] bg-[#FACC15] px-2.5 py-1 text-[#18181B]">
                      {ers.challengeRemaining > 0
                        ? `Paying ${ers.challengeRemaining}!`
                        : 'Their Turn'}
                    </span>
                  ) : (
                    <span className="text-white/75">Hovering to slap...</span>
                  )}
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

            {/* Center Slap Pit */}
            <div className="flex flex-1 flex-col items-center justify-center px-6 py-6 gap-5">
              {/* Challenge or Last Slap Callout */}
              {ers.challengeRemaining > 0 && ers.phase === 'PLAYING' && (
                <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-1.5 text-xs sm:text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B]">
                  <Flame className="h-4 w-4 text-[#DC2626]" />
                  <span>
                    Face Card Challenge!{' '}
                    {ers.challengeSeat === mySeat
                      ? 'You have'
                      : `${opp?.name ?? 'Opponent'} has`}{' '}
                    {ers.challengeRemaining}{' '}
                    {ers.challengeRemaining === 1 ? 'chance' : 'chances'} left
                  </span>
                </div>
              )}

              {ers.phase === 'CHALLENGE_WON' && (
                <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#FB7185] px-4 py-1.5 text-xs sm:text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B]">
                  <Hand className="h-4 w-4" />
                  <span>
                    Challenge failed! Collecting pile soon — SLAP IF YOU SEE ONE!
                  </span>
                </div>
              )}

              {ers.lastSlap && (
                <motion.div
                  key={ers.lastSlap.id}
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.16 }}
                  className={`rounded-xl border-2 border-[#18181B] px-4 py-1.5 text-xs sm:text-sm font-bold shadow-[3px_3px_0_#18181B] ${
                    ers.lastSlap.type === 'valid'
                      ? 'bg-[#4ADE80] text-[#18181B]'
                      : 'bg-[#FECACA] text-[#7F1D1D]'
                  }`}
                >
                  {ers.lastSlap.type === 'valid'
                    ? `SLAP!! ${ers.lastSlap.playerName} caught ${ers.lastSlap.reason} (+${ers.lastSlap.pileCaptured} cards)`
                    : `OOF! ${ers.lastSlap.playerName}: ${ers.lastSlap.reason}`}
                </motion.div>
              )}

              {/* Clickable Fanned Center Pile */}
              <button
                type="button"
                onClick={onSlap}
                aria-label="Slap the center card pile"
                className="group relative flex flex-col items-center justify-center focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#FEF08A] rounded-2xl p-2 cursor-pointer"
              >
                {ers.pileTopCards.length === 0 ? (
                  <div className="flex h-44 w-36 sm:h-52 sm:w-44 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-white/45 bg-black/15 p-4 text-center">
                    <Hand className="h-8 w-8 text-white/60 mb-2" />
                    <span className="text-xs font-bold text-white/80">
                      Center Slap Pile Empty
                    </span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center">
                    {ers.pileTopCards.map((card, idx) => {
                      const isTop = idx === ers.pileTopCards.length - 1;
                      return (
                        <motion.div
                          key={`${card.id}-${idx}-${ers.cardsPlayed}`}
                          initial={
                            isTop
                              ? { opacity: 0, y: -12, scale: 0.94 }
                              : false
                          }
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          transition={{ duration: 0.14 }}
                          className={idx === 0 ? '' : '-ml-16 sm:-ml-20'}
                          style={{
                            transform: `rotate(${(idx - (ers.pileTopCards.length - 1) / 2) * 3}deg)`,
                          }}
                        >
                          <PlayingCard
                            card={card}
                            highlight={isTop ? 'winner' : 'neutral'}
                          />
                        </motion.div>
                      );
                    })}
                  </div>
                )}

                <span className="mt-3 font-mono text-xs font-bold text-[#FEF08A] tabular-nums">
                  {ers.pileCount} {ers.pileCount === 1 ? 'card' : 'cards'} in pile
                  {ers.pileTopCards.length >= 2 ? ' (Click pile to SLAP!)' : ''}
                </span>
              </button>

              {/* Big Slap Button */}
              <button
                type="button"
                disabled={ers.phase === 'GAME_OVER'}
                onClick={onSlap}
                className="inline-flex items-center gap-2 rounded-2xl border-3 border-[#18181B] bg-[#FF6B35] px-8 py-3.5 font-display text-xl font-bold text-white shadow-[5px_5px_0_#18181B] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-1 active:translate-y-1 active:shadow-none cursor-pointer"
              >
                <Hand className="h-5 w-5" />
                <span>SLAP THE PILE! (S)</span>
              </button>

              {/* Live Event Readout */}
              <p
                aria-live="polite"
                className="max-w-lg rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] px-4 py-2 text-center text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B]"
              >
                {ers.lastEventText}
              </p>
            </div>

            {/* Your Zone (Bottom) */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t-2 border-black/25 bg-black/20 px-6 py-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  disabled={!canPlay}
                  onClick={onPlayCard}
                  aria-label="Play top card from your deck"
                  className={`focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FEF08A] rounded-lg ${
                    canPlay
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
                  <p className="text-xs font-bold text-[#FEF08A]">
                    Your Stack ·{' '}
                    {isMyTurn ? 'YOUR TURN!' : 'Wait + Watch for Slaps'}
                  </p>
                  <p className="mt-0.5 font-display text-xl font-bold text-white">
                    {me?.name ?? 'You'}
                  </p>
                  <p className="mt-0.5 font-mono text-xs font-bold text-white/90 tabular-nums">
                    {myDeckCount} {myDeckCount === 1 ? 'card' : 'cards'} left
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <button
                  type="button"
                  disabled={!canPlay}
                  onClick={onPlayCard}
                  className={`rounded-xl border-2 border-[#18181B] px-6 py-3 text-sm sm:text-base font-bold shadow-[4px_4px_0_#18181B] transition-transform whitespace-nowrap ${
                    canPlay
                      ? 'bg-[#FACC15] text-[#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 cursor-pointer'
                      : 'bg-zinc-200 text-zinc-500 shadow-none cursor-not-allowed'
                  }`}
                >
                  {isMyTurn
                    ? ers.challengeRemaining > 0
                      ? `DROP CARD (${ers.challengeRemaining} LEFT)`
                      : 'DROP CARD (SPACE)'
                    : 'OPPONENT’S TURN'}
                </button>
                <span className="text-[11px] font-semibold text-white/80">
                  Space = Play Card · S or Enter = Slap
                </span>
              </div>
            </div>
          </section>

          {/* Right Column: Card Balance + Slap Cheat Sheet + Chat */}
          <aside className="lg:col-span-4 flex flex-col gap-5">
            <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[5px_5px_0_#18181B] space-y-3">
              <div className="flex items-center justify-between text-sm font-bold text-[#18181B]">
                <span>52-Card Ownership</span>
                <span className="font-mono text-xs tabular-nums">
                  {myDeckCount} / {oppDeckCount} / {ers.pileCount} pile
                </span>
              </div>
              <div className="h-4 w-full overflow-hidden rounded-lg border-2 border-[#18181B] bg-zinc-200">
                <div
                  className="h-full bg-[#16A34A] transition-all duration-300"
                  style={{ width: `${myPct}%` }}
                />
              </div>
              <p className="text-xs font-semibold text-zinc-700">
                Slap rules active: Doubles · Sandwich
                {room.ersConfig.tens ? ' · Adds to 10' : ''}
                {room.ersConfig.marriage ? ' · Marriage (K+Q)' : ''} · False
                burn: {room.ersConfig.burnCount}
              </p>
            </div>

            <div
              id="lobby-chat"
              className="flex flex-1 flex-col rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[5px_5px_0_#18181B] min-h-[360px] max-h-[470px]"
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
                {ERS_TAUNTS.map((taunt) => (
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
                  placeholder="Blame lag or brag..."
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
        {ers.phase === 'GAME_OVER' && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ers-victory-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <div className="w-full max-w-md rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 sm:p-8 shadow-[8px_8px_0_#18181B] text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-[#18181B] bg-[#FACC15] text-[#18181B]">
                <Trophy className="h-7 w-7" />
              </div>
              <p className="mt-4 text-xs font-bold text-[#7C3AED]">
                Match Over · Egyptian Ratscrew
              </p>
              <h2
                id="ers-victory-title"
                className="mt-1 font-display text-3xl font-bold text-[#18181B]"
              >
                {ers.winnerSeat === mySeat
                  ? 'Lightning Reflexes! You Win!'
                  : `${opp?.name ?? 'Opponent'} Out-Slapped You!`}
              </h2>
              <p className="mt-2 text-sm font-medium text-zinc-700">
                {ers.winReason}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3 border-y-2 border-[#18181B]/15 py-4 text-left">
                <div>
                  <p className="text-xs font-semibold text-zinc-500">
                    Cards Dropped
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {ers.cardsPlayed}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500">
                    Valid Slaps
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {ers.slapCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500">
                    False-Slap Burns
                  </p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {ers.burnCount}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-semibold text-zinc-500">Duration</p>
                  <p className="mt-0.5 font-mono text-lg font-bold text-[#18181B] tabular-nums">
                    {formatDuration(ers.startedAt, ers.endedAt)}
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
