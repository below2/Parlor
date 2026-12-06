import { useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  Lock,
  Play,
  Send,
  Unlock,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { GAME_CATALOG, getGameById } from '../shared/games.ts';
import type { GameId, RoomView, WarConfig } from '../shared/types.ts';

interface LobbyViewProps {
  room: RoomView;
  errorMsg: string | null;
  onClearError: () => void;
  onSelectGame: (gameId: GameId) => void;
  onUpdateWarConfig: (config: Partial<WarConfig>) => void;
  onToggleVisibility: () => void;
  onToggleReady: () => void;
  onStartGame: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: (gameId: GameId) => void;
}

export function LobbyView({
  room,
  errorMsg,
  onClearError,
  onSelectGame,
  onUpdateWarConfig,
  onToggleVisibility,
  onToggleReady,
  onStartGame,
  onSendChat,
  onOpenRules,
}: LobbyViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatDraft, setChatDraft] = useState('');

  const p1 = room.players[0];
  const p2 = room.players[1];
  const isHost = room.mySeat === 1;
  const me = room.mySeat === 1 ? p1 : p2;
  const selectedGame = getGameById(room.selectedGameId);
  const canStart =
    isHost &&
    p1 !== null &&
    p2 !== null &&
    p1.ready &&
    p2.ready &&
    room.selectedGameId === 'war';

  const inviteUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?room=${room.code}`
      : `?room=${room.code}`;

  const copyText = async (text: string, type: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === 'code') {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 1800);
      } else {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 1800);
      }
    } catch {
      // clipboard fallback ignored
    }
  };

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatDraft.trim()) return;
    onSendChat(chatDraft);
    setChatDraft('');
  };

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-8 sm:py-10 space-y-8">
      {/* Table Header & Invite Strip */}
      <section className="flex flex-col gap-6 rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <p className="text-xs font-medium text-zinc-500">
            Table Lobby ·{' '}
            {room.visibility === 'public' ? 'Listed in Open Tables' : 'Private Invite Only'}
          </p>
          <div className="mt-2 flex flex-wrap items-baseline gap-4">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#18181B]">
              Table{' '}
              <span className="font-mono tracking-wider tabular-nums">
                {room.code}
              </span>
            </h1>
            <button
              type="button"
              onClick={() => copyText(room.code, 'code')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F5132] hover:underline cursor-pointer"
            >
              {copiedCode ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Code Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>
          <p className="mt-1.5 text-sm text-zinc-600">
            Share the invite link with your opponent anywhere online to seat them at this table.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {isHost && (
            <button
              type="button"
              onClick={onToggleVisibility}
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              {room.visibility === 'public' ? (
                <>
                  <Unlock className="h-4 w-4 text-[#0F5132]" />
                  <span>Public Table</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4 text-zinc-600" />
                  <span>Private Table</span>
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => copyText(inviteUrl, 'link')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#18181B] px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            {copiedLink ? (
              <>
                <Check className="h-4 w-4" />
                <span>Invite Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" />
                <span>Copy Invite Link</span>
              </>
            )}
          </button>
        </div>
      </section>

      {errorMsg && (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-800"
        >
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={onClearError}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main 2-Column Lobby Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Left: Seats + Game Selector + War Settings */}
        <div className="lg:col-span-8 space-y-8">
          {/* Player Seats */}
          <section className="rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6">
            <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
              <h2 className="font-display text-xl font-semibold text-[#18181B]">
                Seated Players
              </h2>
              <span className="text-xs font-medium text-zinc-500 tabular-nums">
                {(p1 ? 1 : 0) + (p2 ? 1 : 0)} / 2 Seated
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[p1, p2].map((seatPlayer, idx) => {
                const seatNum = idx === 0 ? 1 : 2;
                const isMe = room.mySeat === seatNum;
                if (!seatPlayer) {
                  return (
                    <div
                      key={seatNum}
                      className="flex flex-col items-start justify-between rounded-xl border border-dashed border-zinc-300 bg-[#F7F5F0]/60 p-5 min-h-[120px]"
                    >
                      <span className="text-xs font-medium text-zinc-500">
                        Seat {seatNum} · Open
                      </span>
                      <div className="flex items-center gap-2 text-sm text-zinc-600">
                        <UserPlus className="h-4 w-4" />
                        <span>Waiting for opponent to join...</span>
                      </div>
                    </div>
                  );
                }

                return (
                  <div
                    key={seatNum}
                    className={`flex flex-col justify-between rounded-xl border p-5 min-h-[120px] ${
                      isMe
                        ? 'border-[#0F5132]/40 bg-[#0F5132]/[0.04]'
                        : 'border-zinc-200 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-zinc-500">
                        Seat {seatPlayer.seat} ·{' '}
                        {seatPlayer.isHost ? 'Host' : 'Challenger'}
                        {isMe ? ' · You' : ''}
                      </span>
                      <span
                        className={`text-xs font-semibold ${
                          seatPlayer.connected ? 'text-[#0F5132]' : 'text-amber-700'
                        }`}
                      >
                        {seatPlayer.connected ? 'Online' : 'Reconnecting'}
                      </span>
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-3">
                      <p className="truncate text-lg font-semibold text-[#18181B]">
                        {seatPlayer.name}
                      </p>
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                          seatPlayer.ready ? 'text-[#0F5132]' : 'text-zinc-500'
                        }`}
                      >
                        <UserCheck className="h-3.5 w-3.5" />
                        <span>{seatPlayer.ready ? 'Ready' : 'Not Ready'}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Ready & Start Controls */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-zinc-200 pt-5">
              <div className="text-sm text-zinc-600">
                {!p2 ? (
                  <span>Share code {room.code} to invite your second player.</span>
                ) : !p1?.ready || !p2.ready ? (
                  <span>Both players need to mark Ready before dealing.</span>
                ) : isHost ? (
                  <span>Both players are ready. Deal whenever you like.</span>
                ) : (
                  <span>Waiting for {p1.name} to deal the cards.</span>
                )}
              </div>

              <div className="flex items-center gap-3">
                {me && (
                  <button
                    type="button"
                    onClick={onToggleReady}
                    className={`rounded-lg px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      me.ready
                        ? 'border border-zinc-300 bg-white text-zinc-800 hover:bg-zinc-50'
                        : 'bg-[#0F5132] text-white hover:bg-[#0B3D25]'
                    }`}
                  >
                    {me.ready ? 'Cancel Ready' : 'Mark Ready'}
                  </button>
                )}

                {isHost && (
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={onStartGame}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#0F5132] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0B3D25] disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                  >
                    <Play className="h-4 w-4" />
                    <span>Start {selectedGame.name}</span>
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* Game Selection & Match Rules */}
          <section
            id="lobby-catalog"
            className="rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6 space-y-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#18181B]">
                  Choose a Card Game
                </h2>
                <p className="mt-0.5 text-sm text-zinc-600">
                  {isHost
                    ? 'Select a playable game from the catalog and adjust match rules.'
                    : `${p1?.name ?? 'Host'} selects the game and match rules for this table.`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenRules(room.selectedGameId)}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#0F5132] hover:underline cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" />
                <span>View {selectedGame.name} Rules</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {GAME_CATALOG.map((game) => {
                const isSelected = room.selectedGameId === game.id;
                const isAvailable = game.status === 'available';

                return (
                  <div
                    key={game.id}
                    className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? 'border-[#0F5132] bg-[#0F5132]/[0.04]'
                        : 'border-zinc-200 bg-white'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-zinc-500">
                          {game.category} · {game.durationLabel}
                        </span>
                        <span
                          className={`text-xs font-semibold ${
                            isAvailable ? 'text-[#0F5132]' : 'text-zinc-400'
                          }`}
                        >
                          {isAvailable ? 'Playable' : 'Coming Soon'}
                        </span>
                      </div>
                      <h3 className="mt-1 font-display text-lg font-semibold text-[#18181B]">
                        {game.name}
                      </h3>
                      <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                        {game.tagline}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2">
                      {isAvailable ? (
                        <button
                          type="button"
                          disabled={!isHost || isSelected}
                          onClick={() => onSelectGame(game.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#0F5132] text-white'
                              : isHost
                                ? 'border border-zinc-300 text-zinc-800 hover:bg-zinc-100 cursor-pointer'
                                : 'border border-zinc-200 text-zinc-400'
                          }`}
                        >
                          {isSelected ? 'Selected' : 'Select Game'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onOpenRules(game.id)}
                          className="rounded-md border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Preview Rules
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* War Rule Options */}
            <div className="border-t border-zinc-200 pt-5 space-y-4">
              <h3 className="text-sm font-semibold text-[#18181B]">
                War Match Settings
              </h3>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-zinc-600">
                    Deck Size
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#EFECE6] p-1">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() =>
                        onUpdateWarConfig({ deckMode: 'standard' })
                      }
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        room.warConfig.deckMode === 'standard'
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-zinc-600 hover:text-[#18181B]'
                      } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      Full 52 Cards
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateWarConfig({ deckMode: 'brisk' })}
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        room.warConfig.deckMode === 'brisk'
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-zinc-600 hover:text-[#18181B]'
                      } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      Brisk 26 Cards
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <span className="text-xs font-medium text-zinc-600">
                    War Face-Down Stakes
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#EFECE6] p-1">
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateWarConfig({ warBurnCount: 3 })}
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        room.warConfig.warBurnCount === 3
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-zinc-600 hover:text-[#18181B]'
                      } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      Classic (3 Down)
                    </button>
                    <button
                      type="button"
                      disabled={!isHost}
                      onClick={() => onUpdateWarConfig({ warBurnCount: 1 })}
                      className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                        room.warConfig.warBurnCount === 1
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-zinc-600 hover:text-[#18181B]'
                      } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                    >
                      Fast (1 Down)
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right: Table Chat */}
        <aside
          id="lobby-chat"
          className="lg:col-span-4 flex flex-col rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6 h-[520px]"
        >
          <div className="border-b border-zinc-200 pb-4">
            <h2 className="font-display text-xl font-semibold text-[#18181B]">
              Table Chat
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500">
              Coordinate game choices or say hello before dealing.
            </p>
          </div>

          <div className="flex-1 overflow-y-auto py-4 space-y-3">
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
                    <span className="text-zinc-700 break-words">{msg.text}</span>
                  </div>
                )}
              </div>
            ))}
          </div>

          <form
            onSubmit={handleChatSubmit}
            className="flex items-center gap-2 border-t border-zinc-200 pt-4"
          >
            <input
              type="text"
              maxLength={240}
              value={chatDraft}
              onChange={(e) => setChatDraft(e.target.value)}
              placeholder="Write a message..."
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
        </aside>
      </div>
    </main>
  );
}
