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
import type {
  ErsConfig,
  GameId,
  RoomView,
  WarConfig,
} from '../shared/types.ts';

interface LobbyViewProps {
  room: RoomView;
  errorMsg: string | null;
  onClearError: () => void;
  onSelectGame: (gameId: GameId) => void;
  onUpdateWarConfig: (config: Partial<WarConfig>) => void;
  onUpdateErsConfig: (config: Partial<ErsConfig>) => void;
  onToggleVisibility: () => void;
  onToggleReady: () => void;
  onStartGame: () => void;
  onSendChat: (text: string) => void;
  onOpenRules: (gameId: GameId) => void;
}

const QUICK_TAUNTS = [
  'Ready to lose?',
  'Pure skill tbh',
  'SLAP FIGHT!!',
  'No mercy!',
];

export function LobbyView({
  room,
  errorMsg,
  onClearError,
  onSelectGame,
  onUpdateWarConfig,
  onUpdateErsConfig,
  onToggleVisibility,
  onToggleReady,
  onStartGame,
  onSendChat,
  onOpenRules,
}: LobbyViewProps) {
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [chatDraft, setChatDraft] = useState('');
  const [catalogFilter, setCatalogFilter] = useState<'all' | 'classic' | 'drinking'>('all');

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
    p2.ready;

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
    <main className="parlor-polka min-h-[calc(100vh-72px)]">
      <div className="mx-auto max-w-[1200px] px-6 py-8 sm:py-10 space-y-8">
        {/* Table Header & Invite Strip */}
        <section className="flex flex-col gap-6 rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 sm:p-8 shadow-[5px_5px_0_#18181B] lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="text-xs font-bold text-[#7C3AED]">
              Basement Lobby ·{' '}
              {room.visibility === 'public'
                ? 'Open to Random Crashers'
                : 'Secret Invite Only'}
            </p>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-4">
              <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#18181B]">
                Table{' '}
                <span className="font-mono tracking-wider tabular-nums text-[#FF6B35]">
                  {room.code}
                </span>
              </h1>
              <button
                type="button"
                onClick={() => copyText(room.code, 'code')}
                className="inline-flex items-center gap-1.5 text-sm font-bold text-[#15803D] hover:underline cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-4 w-4" />
                    <span>Yoinked Code!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    <span>Copy Code</span>
                  </>
                )}
              </button>
            </div>
            <p className="mt-1.5 text-sm text-zinc-700">
              Send the invite link to your buddy so they can pull up a chair in Seat 2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {isHost && (
              <button
                type="button"
                onClick={onToggleVisibility}
                className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-white px-4 py-2.5 text-sm font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors whitespace-nowrap cursor-pointer"
              >
                {room.visibility === 'public' ? (
                  <>
                    <Unlock className="h-4 w-4 text-[#16A34A]" />
                    <span>Public Table</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4 text-[#7C3AED]" />
                    <span>Secret Table</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={() => copyText(inviteUrl, 'link')}
              className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2.5 text-sm font-bold text-[#18181B] shadow-[3px_3px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform whitespace-nowrap cursor-pointer"
            >
              {copiedLink ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Invite Link Copied!</span>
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
            className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#18181B] bg-[#FECACA] px-5 py-3 text-sm font-semibold text-[#7F1D1D]"
          >
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={onClearError}
              className="text-xs font-bold underline cursor-pointer shrink-0"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Main 2-Column Lobby Grid */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Seats + Game Selector + Settings */}
          <div className="lg:col-span-8 space-y-8">
            {/* Player Seats */}
            <section className="rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 shadow-[5px_5px_0_#18181B]">
              <div className="flex items-center justify-between border-b-2 border-[#18181B]/15 pb-4">
                <h2 className="font-display text-2xl font-bold text-[#18181B]">
                  Who&apos;s Sitting Here?
                </h2>
                <span className="font-mono text-xs font-bold text-zinc-600 tabular-nums">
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
                        className="flex flex-col items-start justify-between rounded-xl border-2 border-dashed border-[#18181B]/45 bg-[#FFF9DB] p-5 min-h-[120px]"
                      >
                        <span className="text-xs font-bold text-zinc-600">
                          Seat {seatNum} · Empty Folding Chair
                        </span>
                        <div className="flex items-center gap-2 text-sm font-semibold text-zinc-700">
                          <UserPlus className="h-4 w-4 text-[#FF6B35]" />
                          <span>Waiting for your friend...</span>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={seatNum}
                      className={`flex flex-col justify-between rounded-xl border-2 border-[#18181B] p-5 min-h-[120px] ${
                        isMe ? 'bg-[#DCFCE7]' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-zinc-600">
                          Seat {seatPlayer.seat} ·{' '}
                          {seatPlayer.isHost ? 'Table Boss' : 'Challenger'}
                          {isMe ? ' · That’s You' : ''}
                        </span>
                        <span
                          className={`text-xs font-bold ${
                            seatPlayer.connected
                              ? 'text-[#15803D]'
                              : 'text-amber-700'
                          }`}
                        >
                          {seatPlayer.connected ? 'Here' : 'BRB...'}
                        </span>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-3">
                        <p className="truncate font-display text-xl font-bold text-[#18181B]">
                          {seatPlayer.name}
                        </p>
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap ${
                            seatPlayer.ready
                              ? 'text-[#15803D]'
                              : 'text-zinc-500'
                          }`}
                        >
                          <UserCheck className="h-3.5 w-3.5" />
                          <span>{seatPlayer.ready ? 'Ready!' : 'Stalling'}</span>
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Ready & Start Controls */}
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t-2 border-[#18181B]/15 pt-5">
                <div className="text-sm font-medium text-zinc-700">
                  {!p2 ? (
                    <span>
                      Throw code{' '}
                      <span className="font-mono font-bold text-[#18181B]">
                        {room.code}
                      </span>{' '}
                      at your friend to start.
                    </span>
                  ) : !p1?.ready || !p2.ready ? (
                    <span>Both players gotta smash Ready before we deal.</span>
                  ) : isHost ? (
                    <span>Everyone&apos;s locked in. Deal the chaos!</span>
                  ) : (
                    <span>Waiting on {p1.name} to deal the cards...</span>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {me && (
                    <button
                      type="button"
                      onClick={onToggleReady}
                      className={`rounded-xl border-2 border-[#18181B] px-4 py-2.5 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                        me.ready
                          ? 'bg-white text-[#18181B] hover:bg-zinc-100'
                          : 'bg-[#FACC15] text-[#18181B] shadow-[3px_3px_0_#18181B]'
                      }`}
                    >
                      {me.ready ? 'Unready' : 'I’m Ready!'}
                    </button>
                  )}

                  {isHost && (
                    <button
                      type="button"
                      disabled={!canStart}
                      onClick={onStartGame}
                      className="inline-flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 disabled:opacity-45 disabled:shadow-none disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                    >
                      <Play className="h-4 w-4" />
                      <span>Deal {selectedGame.name}!</span>
                    </button>
                  )}
                </div>
              </div>
            </section>

            {/* Game Selection & Match Rules */}
            <section
              id="lobby-catalog"
              className="rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 shadow-[5px_5px_0_#18181B] space-y-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-[#18181B]/15 pb-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-[#18181B]">
                    Pick Tonight&apos;s Game
                  </h2>
                  <p className="mt-0.5 text-sm text-zinc-700">
                    {isHost
                      ? 'Pick any of the 16 standard-deck games below before dealing.'
                      : `${p1?.name ?? 'Host'} picks the game and house rules for this round.`}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-white p-1">
                    {(
                      [
                        ['all', 'All (16)'],
                        ['classic', 'Classic (12)'],
                        ['drinking', 'Drinking (4)'],
                      ] as const
                    ).map(([key, label]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setCatalogFilter(key)}
                        className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          catalogFilter === key
                            ? 'bg-[#18181B] text-white'
                            : 'text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRules(room.selectedGameId)}
                    className="inline-flex items-center gap-1.5 text-sm font-bold text-[#7C3AED] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <BookOpen className="h-4 w-4" />
                    <span>{selectedGame.name} Rules</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {GAME_CATALOG.filter((game) =>
                  catalogFilter === 'classic'
                    ? !game.isDrinking
                    : catalogFilter === 'drinking'
                      ? Boolean(game.isDrinking)
                      : true
                ).map((game) => {
                  const isSelected = room.selectedGameId === game.id;

                  return (
                    <div
                      key={game.id}
                      className={`flex flex-col justify-between rounded-xl border-2 border-[#18181B] p-4 transition-colors ${
                        isSelected
                          ? 'bg-[#FEF08A] shadow-[3px_3px_0_#18181B]'
                          : game.isDrinking
                            ? 'bg-[#FFF3E0]'
                            : 'bg-white'
                      }`}
                    >
                      <div>
                        <p
                          className={`text-xs font-bold ${
                            game.isDrinking
                              ? 'text-[#C2410C]'
                              : 'text-[#15803D]'
                          }`}
                        >
                          {game.category} · {game.durationLabel}
                        </p>
                        <h3 className="mt-1 font-display text-xl font-bold text-[#18181B]">
                          {game.name}
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-zinc-700">
                          {game.tagline}
                        </p>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          disabled={!isHost || isSelected}
                          onClick={() => onSelectGame(game.id)}
                          className={`rounded-lg border-2 border-[#18181B] px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            isSelected
                              ? 'bg-[#18181B] text-white'
                              : isHost
                                ? 'bg-white text-[#18181B] hover:bg-[#FEF08A] cursor-pointer'
                                : 'bg-zinc-100 text-zinc-400 border-zinc-300'
                          }`}
                        >
                          {isSelected ? 'Selected!' : 'Play This'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenRules(game.id)}
                          className="text-xs font-bold text-[#7C3AED] hover:underline cursor-pointer whitespace-nowrap"
                        >
                          Rules
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Game-Specific House Rules */}
              {room.selectedGameId === 'war' ? (
                <div className="border-t-2 border-[#18181B]/15 pt-5 space-y-4">
                  <h3 className="font-display text-lg font-bold text-[#18181B]">
                    War House Rules
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-zinc-700">
                        Deck Size
                      </span>
                      <div className="flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-white p-1">
                        <button
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateWarConfig({ deckMode: 'standard' })
                          }
                          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            room.warConfig.deckMode === 'standard'
                              ? 'bg-[#18181B] text-white'
                              : 'text-zinc-700 hover:bg-zinc-100'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          Full 52 Cards
                        </button>
                        <button
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateWarConfig({ deckMode: 'brisk' })
                          }
                          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            room.warConfig.deckMode === 'brisk'
                              ? 'bg-[#18181B] text-white'
                              : 'text-zinc-700 hover:bg-zinc-100'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          Brisk 26 Cards
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-zinc-700">
                        War Burn Cards
                      </span>
                      <div className="flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-white p-1">
                        <button
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateWarConfig({ warBurnCount: 3 })
                          }
                          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            room.warConfig.warBurnCount === 3
                              ? 'bg-[#18181B] text-white'
                              : 'text-zinc-700 hover:bg-zinc-100'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          Classic (3 Down)
                        </button>
                        <button
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateWarConfig({ warBurnCount: 1 })
                          }
                          className={`flex-1 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap ${
                            room.warConfig.warBurnCount === 1
                              ? 'bg-[#18181B] text-white'
                              : 'text-zinc-700 hover:bg-zinc-100'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          Fast (1 Down)
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : room.selectedGameId === 'egyptian-ratscrew' ? (
                <div className="border-t-2 border-[#18181B]/15 pt-5 space-y-4">
                  <h3 className="font-display text-lg font-bold text-[#18181B]">
                    Egyptian Ratscrew House Rules
                  </h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-zinc-700">
                        Adds to 10 Slap
                      </span>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateErsConfig({ tens: !room.ersConfig.tens })
                        }
                        className={`rounded-xl border-2 border-[#18181B] px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                          room.ersConfig.tens
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-white text-zinc-700'
                        } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {room.ersConfig.tens ? 'Enabled (On)' : 'Disabled (Off)'}
                      </button>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-zinc-700">
                        King + Queen Marriage
                      </span>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() =>
                          onUpdateErsConfig({
                            marriage: !room.ersConfig.marriage,
                          })
                        }
                        className={`rounded-xl border-2 border-[#18181B] px-3 py-2 text-xs font-bold transition-colors whitespace-nowrap ${
                          room.ersConfig.marriage
                            ? 'bg-[#16A34A] text-white'
                            : 'bg-white text-zinc-700'
                        } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                      >
                        {room.ersConfig.marriage
                          ? 'Enabled (On)'
                          : 'Disabled (Off)'}
                      </button>
                    </div>

                    <div className="flex flex-col gap-2">
                      <span className="text-xs font-bold text-zinc-700">
                        False Slap Penalty
                      </span>
                      <div className="flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-white p-1">
                        <button
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateErsConfig({ burnCount: 1 })
                          }
                          className={`flex-1 rounded-lg px-2 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                            room.ersConfig.burnCount === 1
                              ? 'bg-[#18181B] text-white'
                              : 'text-zinc-700'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          Burn 1
                        </button>
                        <button
                          type="button"
                          disabled={!isHost}
                          onClick={() =>
                            onUpdateErsConfig({ burnCount: 2 })
                          }
                          className={`flex-1 rounded-lg px-2 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                            room.ersConfig.burnCount === 2
                              ? 'bg-[#18181B] text-white'
                              : 'text-zinc-700'
                          } ${isHost ? 'cursor-pointer' : 'cursor-default'}`}
                        >
                          Burn 2
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="border-t-2 border-[#18181B]/15 pt-5 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#18181B]">
                      {selectedGame.name} · {selectedGame.deckNote}
                    </h3>
                    <p className="text-xs text-zinc-700">
                      {selectedGame.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenRules(selectedGame.id)}
                    className="rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-xs font-bold text-[#18181B] hover:bg-[#FEF08A] cursor-pointer whitespace-nowrap"
                  >
                    Read Full Rules
                  </button>
                </div>
              )}
            </section>
          </div>

          {/* Right: Trash Talk Chat */}
          <aside
            id="lobby-chat"
            className="lg:col-span-4 flex flex-col rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 shadow-[5px_5px_0_#18181B] h-[540px]"
          >
            <div className="border-b-2 border-[#18181B]/15 pb-3">
              <h2 className="font-display text-2xl font-bold text-[#18181B]">
                Trash Talk Box
              </h2>
              <p className="mt-0.5 text-xs font-medium text-zinc-600">
                Hype each other up or talk reckless before dealing.
              </p>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-2.5">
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

            <div className="flex flex-wrap gap-1.5 border-t-2 border-[#18181B]/15 pt-3 pb-2">
              {QUICK_TAUNTS.map((taunt) => (
                <button
                  key={taunt}
                  type="button"
                  onClick={() => onSendChat(taunt)}
                  className="rounded-lg border border-[#18181B] bg-[#FEF08A] px-2.5 py-1 text-xs font-bold text-[#18181B] hover:bg-[#FDE047] transition-colors cursor-pointer whitespace-nowrap"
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
                placeholder="Say something wild..."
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
          </aside>
        </div>
      </div>
    </main>
  );
}
