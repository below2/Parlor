import { useState, type ReactNode } from 'react';
import {
  ArrowLeft,
  BookOpen,
  RotateCcw,
  Send,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { RoomView } from '../shared/types.ts';

interface GameTableShellProps {
  room: RoomView;
  gameTitle: string;
  subtitle: string;
  lastEventText: string;
  taunts: string[];
  gameOver: boolean;
  winnerText?: string;
  rematchVotes?: { 1: boolean; 2: boolean };
  muted: boolean;
  onToggleMute: () => void;
  onVoteRematch: () => void;
  onReturnToLobby: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: () => void;
  children: ReactNode;
}

export function GameTableShell({
  room,
  gameTitle,
  subtitle,
  lastEventText,
  taunts,
  gameOver,
  winnerText,
  rematchVotes,
  muted,
  onToggleMute,
  onVoteRematch,
  onReturnToLobby,
  onSendChat,
  onOpenRules,
  children,
}: GameTableShellProps) {
  const [chatDraft, setChatDraft] = useState('');
  const mySeat = room.mySeat ?? 1;
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;
  const me = room.players[mySeat - 1];
  const opp = room.players[oppSeat - 1];

  const myVoted = rematchVotes ? rematchVotes[mySeat] : false;
  const oppVoted = rematchVotes ? rematchVotes[oppSeat] : false;

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    onSendChat(chatDraft);
    setChatDraft('');
  };

  return (
    <main className="parlor-polka min-h-[calc(100vh-72px)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-6 space-y-5">
        {/* Table Header Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] px-5 py-3.5 shadow-[4px_4px_0_#18181B]">
          <div>
            <p className="text-xs font-bold text-[#7C3AED] tabular-nums">
              Table {room.code} · {subtitle}
            </p>
            <h1 className="font-display text-2xl font-bold text-[#18181B]">
              {gameTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
              className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-white text-[#18181B] hover:bg-[#FEF08A] transition-colors cursor-pointer"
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
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white px-3.5 py-2 text-xs font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors whitespace-nowrap cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              <span>Rules</span>
            </button>
            <button
              type="button"
              onClick={onReturnToLobby}
              className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-3.5 py-2 text-xs font-bold text-[#18181B] hover:bg-[#FDE047] transition-colors whitespace-nowrap cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to Lobby</span>
            </button>
          </div>
        </header>

        {/* Main Play + Chat Grid */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          {/* Felt Arena */}
          <section className="lg:col-span-9 rounded-2xl border-3 border-[#18181B] bg-[#15803D] p-5 sm:p-6 text-white shadow-[6px_6px_0_#18181B] space-y-5">
            {/* Live Event Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border-2 border-[#18181B] bg-[#FFFDF2] px-4 py-2.5 text-[#18181B]">
              <span className="text-sm font-bold">{lastEventText}</span>
              <span className="text-xs font-semibold text-zinc-600 tabular-nums whitespace-nowrap">
                You: {me?.name ?? 'P1'} vs {opp?.name ?? 'P2'}
                {opp && !opp.connected ? ' (BRB...)' : ''}
              </span>
            </div>

            {gameOver && (
              <div className="rounded-2xl border-2 border-[#18181B] bg-[#FACC15] p-5 text-[#18181B] shadow-[4px_4px_0_#18181B] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Trophy className="h-7 w-7 shrink-0 text-[#18181B]" />
                  <div>
                    <h2 className="font-display text-2xl font-bold leading-tight">
                      {winnerText || 'Match Complete!'}
                    </h2>
                    <p className="text-xs font-bold text-[#18181B]/80">
                      {myVoted && !oppVoted
                        ? `Waiting on ${opp?.name ?? 'opponent'} to accept rematch...`
                        : oppVoted && !myVoted
                          ? `${opp?.name ?? 'Opponent'} wants a rematch!`
                          : 'Want to run it back with a fresh shuffle?'}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={onVoteRematch}
                    className={`inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] px-4 py-2.5 text-sm font-bold shadow-[2px_2px_0_#18181B] whitespace-nowrap cursor-pointer ${
                      myVoted
                        ? 'bg-[#18181B] text-white'
                        : 'bg-white text-[#18181B] hover:bg-[#FEF08A]'
                    }`}
                  >
                    <RotateCcw className="h-4 w-4" />
                    <span>{myVoted ? 'Rematch Ready!' : 'Play Again'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={onReturnToLobby}
                    className="rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-4 py-2.5 text-sm font-bold text-white shadow-[2px_2px_0_#18181B] hover:bg-[#15803D] whitespace-nowrap cursor-pointer"
                  >
                    Switch Game
                  </button>
                </div>
              </div>
            )}

            {children}
          </section>

          {/* Trash Talk Sidebar */}
          <aside className="lg:col-span-3 flex flex-col rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[5px_5px_0_#18181B] h-[560px]">
            <div className="border-b-2 border-[#18181B]/15 pb-3">
              <h2 className="font-display text-xl font-bold text-[#18181B]">
                Table Chat
              </h2>
            </div>

            <div className="flex-1 overflow-y-auto py-3 space-y-2 text-sm">
              {room.chat.map((msg) => (
                <div key={msg.id}>
                  {msg.senderSeat === 'system' ? (
                    <p className="text-xs font-semibold text-[#7C3AED]">
                      {msg.text}
                    </p>
                  ) : (
                    <div>
                      <span className="font-bold text-[#18181B]">
                        {msg.senderName}
                      </span>
                      <span className="text-zinc-400 mx-1">·</span>
                      <span className="text-zinc-800 break-words">
                        {msg.text}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-1.5 border-t-2 border-[#18181B]/15 pt-3 pb-2">
              {taunts.map((taunt) => (
                <button
                  key={taunt}
                  type="button"
                  onClick={() => onSendChat(taunt)}
                  className="rounded-lg border border-[#18181B] bg-[#FEF08A] px-2 py-1 text-xs font-bold text-[#18181B] hover:bg-[#FDE047] transition-colors cursor-pointer whitespace-nowrap"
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
                placeholder="Talk smack..."
                className="flex-1 min-w-0 rounded-xl border-2 border-[#18181B] bg-white px-3 py-2 text-sm text-[#18181B] placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-[#FACC15]"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-[#16A34A] text-white hover:bg-[#15803D] transition-colors shrink-0 cursor-pointer"
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
          </aside>
        </div>
      </div>
    </main>
  );
}
