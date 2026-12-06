import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, RefreshCw, Users } from 'lucide-react';
import { GAME_CATALOG, getGameById } from '../shared/games.ts';
import type {
  GameId,
  PublicTableSummary,
  RoomVisibility,
} from '../shared/types.ts';
import { GoofyRatscrewArt, GoofyWarArt } from './GoofyIllustrations.tsx';

interface HomeViewProps {
  connected: boolean;
  initialName: string;
  initialInviteCode: string;
  publicTables: PublicTableSummary[];
  busy: boolean;
  errorMsg: string | null;
  onClearError: () => void;
  onCreateRoom: (
    name: string,
    visibility: RoomVisibility,
    initialGameId?: GameId
  ) => Promise<boolean>;
  onJoinRoom: (code: string, name: string) => Promise<boolean>;
  onOpenRules: (gameId: GameId) => void;
  onOpenTerms: () => void;
  nameInputRef: React.RefObject<HTMLInputElement | null>;
}

export function HomeView({
  connected,
  initialName,
  initialInviteCode,
  publicTables,
  busy,
  errorMsg,
  onClearError,
  onCreateRoom,
  onJoinRoom,
  onOpenRules,
  onOpenTerms,
  nameInputRef,
}: HomeViewProps) {
  const [playerName, setPlayerName] = useState(initialName);
  const [mode, setMode] = useState<'create' | 'join'>(
    initialInviteCode ? 'join' : 'create'
  );
  const [visibility, setVisibility] = useState<RoomVisibility>('public');
  const [joinCode, setJoinCode] = useState(initialInviteCode);
  const [gangImgFailed, setGangImgFailed] = useState(false);
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName =
      playerName.trim() || (mode === 'create' ? 'CardGoblin' : 'SnackThief');
    if (mode === 'create') {
      await onCreateRoom(resolvedName, visibility);
    } else {
      await onJoinRoom(joinCode, resolvedName);
    }
  };

  const handleQuickJoinTable = async (code: string) => {
    const resolvedName = playerName.trim() || 'Crasher';
    await onJoinRoom(code, resolvedName);
  };

  return (
    <main className="parlor-polka min-h-[calc(100vh-72px)]">
      <div className="mx-auto max-w-[1200px] px-6 py-10 sm:py-12 space-y-14">
        {/* Hero Split */}
        <section
          id="join-table"
          className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch"
        >
          <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 sm:p-8 shadow-[6px_6px_0_#18181B]">
            <div>
              <p className="text-xs font-bold text-[#7C3AED]">
                Two-Player Basement Card Night ·{' '}
                {connected ? 'Server Awake' : 'Waking Up Server...'}
              </p>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#18181B] leading-[1.08] [text-wrap:balance]">
                Bring snacks. Steal your friend&apos;s cards.
              </h1>
              <p className="mt-3 text-base leading-relaxed text-zinc-700 max-w-xl">
                A deeply unserious online hangout for two friends anywhere on the internet. Pick a goofy card game, yell in table chat, and take all 52 cards.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-5">
              {initialInviteCode &&
                (initialInviteCode === '040404' ? (
                  <div className="rounded-xl border-2 border-[#18181B] bg-zinc-200 px-4 py-3 text-sm font-semibold text-zinc-800">
                    Notice: archival code{' '}
                    <span className="font-mono font-bold tabular-nums">
                      040404
                    </span>{' '}
                    is sealed by Sublevel B maintenance.
                  </div>
                ) : (
                  <div className="rounded-xl border-2 border-[#18181B] bg-[#FEF08A] px-4 py-3 text-sm font-semibold text-[#18181B]">
                    Your friend dared you to join Table{' '}
                    <span className="font-mono font-bold tabular-nums">
                      {initialInviteCode}
                    </span>{' '}
                    — drop your alias below!
                  </div>
                ))}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#18181B] bg-[#FECACA] px-4 py-3 text-sm font-semibold text-[#7F1D1D]"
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

              <div>
                <label
                  htmlFor="player-name-input"
                  className="block text-sm font-bold text-[#18181B]"
                >
                  Your Ridiculous Alias
                </label>
                <input
                  ref={nameInputRef}
                  id="player-name-input"
                  type="text"
                  maxLength={24}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="e.g. Sir Slaps-a-Lot or SnackGremlin"
                  className="mt-1.5 w-full rounded-xl border-2 border-[#18181B] bg-white px-4 py-2.5 text-base font-medium text-[#18181B] placeholder:text-zinc-400 focus:outline-none focus:ring-3 focus:ring-[#FACC15]"
                />
              </div>

              <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-[#FEF08A] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode('create');
                    onClearError();
                  }}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'create'
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#18181B] hover:bg-white/60'
                  }`}
                >
                  Open a Table
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('join');
                    onClearError();
                    setTimeout(() => codeInputRef.current?.focus(), 20);
                  }}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                    mode === 'join'
                      ? 'bg-[#18181B] text-white'
                      : 'text-[#18181B] hover:bg-white/60'
                  }`}
                >
                  Join by Code
                </button>
              </div>

              {mode === 'create' ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-bold text-[#18181B]">
                      Who Can Crash It?
                    </span>
                    <div className="flex items-center gap-1 rounded-xl border-2 border-[#18181B] bg-white p-1">
                      <button
                        type="button"
                        onClick={() => setVisibility('public')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          visibility === 'public'
                            ? 'bg-[#16A34A] text-white'
                            : 'text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        Anyone (Open)
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibility('private')}
                        className={`rounded-lg px-3 py-1.5 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                          visibility === 'private'
                            ? 'bg-[#7C3AED] text-white'
                            : 'text-zinc-700 hover:bg-zinc-100'
                        }`}
                      >
                        Secret Code Only
                      </button>
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !connected}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-6 py-3 text-base font-bold text-white shadow-[4px_4px_0_#18181B] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50 cursor-pointer"
                  >
                    <span>{busy ? 'Setting Up Chairs...' : 'Open Lobby Table'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="room-code-input"
                      className="block text-sm font-bold text-[#18181B]"
                    >
                      Secret 6-Character Table Code
                    </label>
                    <input
                      ref={codeInputRef}
                      id="room-code-input"
                      type="text"
                      maxLength={8}
                      value={joinCode}
                      onChange={(e) =>
                        setJoinCode(
                          e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')
                        )
                      }
                      placeholder="e.g. K7M4P2"
                      className="mt-1.5 w-full rounded-xl border-2 border-[#18181B] bg-white px-4 py-2.5 font-mono text-base font-bold tracking-widest uppercase text-[#18181B] placeholder:text-zinc-400 placeholder:tracking-normal focus:outline-none focus:ring-3 focus:ring-[#FACC15] tabular-nums"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy || !connected || joinCode.trim().length < 4}
                    className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#18181B] bg-[#FF6B35] px-6 py-3 text-base font-bold text-white shadow-[4px_4px_0_#18181B] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none disabled:opacity-50 cursor-pointer"
                  >
                    <span>{busy ? 'Barging In...' : 'Crash This Table'}</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Right Hero Illustration Showcase */}
          <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-full overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#15803D] shadow-[6px_6px_0_#18181B]">
            {!gangImgFailed ? (
              <img
                src="/src/assets/images/goofy_card_gang_1796522744688.jpg"
                alt="Cartoon playing cards with googly eyes and sneakers playing a chaotic game around a green table"
                referrerPolicy="no-referrer"
                onError={() => setGangImgFailed(true)}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-[#15803D] p-8 text-white">
                <p className="font-display text-3xl font-bold">
                  Card Night Chaos
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
              <p className="text-xs font-bold text-[#FDE047]">
                War &amp; Egyptian Ratscrew Live Now
              </p>
              <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold leading-snug [text-wrap:balance]">
                Zero dignity. Maximum card-slapping drama.
              </h2>
              <p className="mt-1.5 text-sm text-white/90 max-w-md">
                Flip simultaneously in War or race your friend to slam Doubles and Sandwiches in Egyptian Ratscrew.
              </p>
            </div>
          </div>
        </section>

        {/* Open Tables Directory */}
        <section id="open-tables" className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b-2 border-[#18181B] pb-3">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B]">
                Open Tables Looking for Trouble
              </h2>
              <p className="mt-1 text-sm text-zinc-700">
                Public lobbies currently missing one player. Hop in and claim Seat 2.
              </p>
            </div>
            <p className="text-sm font-bold text-[#18181B] tabular-nums">
              {publicTables.length}{' '}
              {publicTables.length === 1 ? 'empty chair' : 'empty chairs'}
            </p>
          </div>

          {publicTables.length === 0 ? (
            <div className="rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-8 text-center shadow-[4px_4px_0_#18181B]">
              <Users className="mx-auto h-8 w-8 text-[#7C3AED]" />
              <p className="mt-3 font-display text-xl font-bold text-[#18181B]">
                Everybody&apos;s hiding in secret rooms!
              </p>
              <p className="mt-1 text-sm text-zinc-700">
                Open a public table above or paste a secret 6-character code from your friend.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {publicTables.map((table) => {
                const game = getGameById(table.selectedGameId);
                return (
                  <div
                    key={table.code}
                    className="flex items-center justify-between gap-4 rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[4px_4px_0_#18181B]"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-zinc-600 tabular-nums">
                        Code {table.code} · {game.name} · 1/2 Seated
                      </p>
                      <p className="mt-1 truncate font-display text-xl font-bold text-[#18181B]">
                        {table.hostName}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleQuickJoinTable(table.code)}
                      className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2 text-sm font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                    >
                      Take Seat
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Game Catalog */}
        <section id="game-catalog" className="space-y-8">
          <div className="border-b-2 border-[#18181B] pb-3">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#18181B]">
              The Card Night Menu (16 Games Live)
            </h2>
            <p className="mt-1 text-sm text-zinc-700">
              Every game below uses a single standard 52-card playing deck with zero extra gadgets.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Playable Game 1: War */}
            {(() => {
              const war = GAME_CATALOG[0];
              return (
                <article className="flex flex-col sm:flex-row overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] shadow-[5px_5px_0_#18181B]">
                  <div className="sm:w-48 shrink-0 border-b-2 sm:border-b-0 sm:border-r-2 border-[#18181B] aspect-square sm:aspect-auto">
                    <GoofyWarArt />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-bold text-[#15803D]">
                        {war.category} · {war.durationLabel} · {war.deckNote}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-[#18181B]">
                        {war.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                        {war.description}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={busy || !connected}
                        onClick={() =>
                          onCreateRoom(
                            playerName.trim() || 'Warlord',
                            'public'
                          )
                        }
                        className="rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-4 py-2 text-sm font-bold text-white shadow-[2px_2px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        Host War
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRules('war')}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-sm font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>Rules</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })()}

            {/* Playable Game 2: Egyptian Ratscrew */}
            {(() => {
              const ers = GAME_CATALOG[1];
              return (
                <article className="flex flex-col sm:flex-row overflow-hidden rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] shadow-[5px_5px_0_#18181B]">
                  <div className="sm:w-48 shrink-0 border-b-2 sm:border-b-0 sm:border-r-2 border-[#18181B] aspect-square sm:aspect-auto">
                    <GoofyRatscrewArt />
                  </div>
                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="text-xs font-bold text-[#7C3AED]">
                        {ers.category} · {ers.durationLabel} · {ers.deckNote}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-[#18181B]">
                        {ers.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                        {ers.description}
                      </p>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        disabled={busy || !connected}
                        onClick={() =>
                          onCreateRoom(
                            playerName.trim() || 'SlapKing',
                            'public',
                            'egyptian-ratscrew'
                          )
                        }
                        className="rounded-xl border-2 border-[#18181B] bg-[#7C3AED] px-4 py-2 text-sm font-bold text-white shadow-[2px_2px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform whitespace-nowrap cursor-pointer disabled:opacity-50"
                      >
                        Host Ratscrew
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenRules('egyptian-ratscrew')}
                        className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-sm font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <BookOpen className="h-4 w-4" />
                        <span>Rules</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })()}
          </div>

          {/* All 10 Standard-Deck Classic Games */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {GAME_CATALOG.slice(2)
              .filter((g) => !g.isDrinking)
              .map((game) => (
                <article
                  key={game.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-5 shadow-[4px_4px_0_#18181B]"
                >
                  <div>
                    <p className="text-xs font-bold text-[#15803D]">
                      {game.category} · {game.durationLabel} · {game.deckNote}
                    </p>
                    <h3 className="mt-1 font-display text-2xl font-bold text-[#18181B]">
                      {game.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                      {game.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={busy || !connected}
                      onClick={() =>
                        onCreateRoom(
                          playerName.trim() || 'CardGoblin',
                          'public',
                          game.id
                        )
                      }
                      className="rounded-xl border-2 border-[#18181B] bg-[#FACC15] px-4 py-2 text-xs font-bold text-[#18181B] shadow-[2px_2px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      Host {game.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRules(game.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white px-3.5 py-2 text-xs font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Rules</span>
                    </button>
                  </div>
                </article>
              ))}
          </div>

          {/* Drinking Card Games (Live Sip Alerts) */}
          <div className="space-y-4 pt-2">
            <div className="border-b-2 border-[#18181B] pb-2">
              <h3 className="font-display text-2xl font-bold text-[#18181B]">
                Drinking Card Games (Live Sip Alerts)
              </h3>
              <p className="mt-0.5 text-sm text-zinc-700">
                The table deals the 52-card deck, tracks the rules, and flashes loud Drink Alerts whenever you or your friend have to sip.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {GAME_CATALOG.filter((g) => g.isDrinking).map((game) => (
                <article
                  key={game.id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border-2 border-[#18181B] bg-[#FFF3E0] p-5 shadow-[4px_4px_0_#18181B]"
                >
                  <div>
                    <p className="text-xs font-bold text-[#C2410C]">
                      {game.category} · {game.durationLabel} · {game.deckNote}
                    </p>
                    <h4 className="mt-1 font-display text-2xl font-bold text-[#18181B]">
                      {game.name}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-zinc-700">
                      {game.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={busy || !connected}
                      onClick={() =>
                        onCreateRoom(
                          playerName.trim() || 'PartyGoblin',
                          'public',
                          game.id
                        )
                      }
                      className="rounded-xl border-2 border-[#18181B] bg-[#FF6B35] px-4 py-2 text-xs font-bold text-white shadow-[2px_2px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      Host {game.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRules(game.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border-2 border-[#18181B] bg-white px-3.5 py-2 text-xs font-bold text-[#18181B] hover:bg-[#FEF08A] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="h-3.5 w-3.5" />
                      <span>Rules</span>
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <footer className="border-t-2 border-[#18181B]/20 pt-6 text-xs font-semibold text-zinc-600 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <span>Parlor · Card Night With Friends</span>
            <button
              type="button"
              onClick={onOpenTerms}
              className="underline decoration-zinc-400 underline-offset-2 hover:text-[#18181B] transition-colors cursor-pointer"
            >
              House Rules &amp; Terms
            </button>
          </div>
          <span className="inline-flex items-center gap-1.5">
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Live Lobby Sync Active</span>
          </span>
        </footer>
      </div>
    </main>
  );
}
