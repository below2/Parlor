import { useRef, useState } from 'react';
import { ArrowRight, BookOpen, RefreshCw, Users } from 'lucide-react';
import { GAME_CATALOG, getGameById } from '../shared/games.ts';
import type {
  GameId,
  PublicTableSummary,
  RoomVisibility,
} from '../shared/types.ts';

interface HomeViewProps {
  connected: boolean;
  initialName: string;
  initialInviteCode: string;
  publicTables: PublicTableSummary[];
  busy: boolean;
  errorMsg: string | null;
  onClearError: () => void;
  onCreateRoom: (name: string, visibility: RoomVisibility) => Promise<boolean>;
  onJoinRoom: (code: string, name: string) => Promise<boolean>;
  onOpenRules: (gameId: GameId) => void;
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
  nameInputRef,
}: HomeViewProps) {
  const [playerName, setPlayerName] = useState(initialName);
  const [mode, setMode] = useState<'create' | 'join'>(
    initialInviteCode ? 'join' : 'create'
  );
  const [visibility, setVisibility] = useState<RoomVisibility>('public');
  const [joinCode, setJoinCode] = useState(initialInviteCode);
  const [feltImgFailed, setFeltImgFailed] = useState(false);
  const [warImgFailed, setWarImgFailed] = useState(false);
  const codeInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const resolvedName = playerName.trim() || (mode === 'create' ? 'Host' : 'Challenger');
    if (mode === 'create') {
      await onCreateRoom(resolvedName, visibility);
    } else {
      await onJoinRoom(joinCode, resolvedName);
    }
  };

  const handleQuickJoinTable = async (code: string) => {
    const resolvedName = playerName.trim() || 'Guest';
    await onJoinRoom(code, resolvedName);
  };

  return (
    <main className="mx-auto max-w-[1200px] px-6 py-10 sm:py-14 space-y-16">
      {/* Hero Split */}
      <section
        id="join-table"
        className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch"
      >
        <div className="lg:col-span-6 flex flex-col justify-between rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6 sm:p-8">
          <div>
            <p className="text-xs font-medium text-zinc-500">
              Two-Player Online Card Room · {connected ? 'Connected' : 'Connecting'}
            </p>
            <h1 className="mt-3 font-display text-4xl sm:text-5xl font-semibold tracking-tight text-[#18181B] leading-[1.1] [text-wrap:balance]">
              A quiet table for two, anywhere online.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 max-w-xl">
              Open a live card table, invite a friend by link or join an open seat, choose your game from the parlor catalog, and play in real time.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {initialInviteCode && (
              <div className="rounded-lg border border-[#0F5132]/30 bg-[#0F5132]/[0.06] px-4 py-3 text-sm text-[#0F5132]">
                Invited to Table{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {initialInviteCode}
                </span>{' '}
                — enter your name and join Seat 2.
              </div>
            )}

            {errorMsg && (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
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

            <div>
              <label
                htmlFor="player-name-input"
                className="block text-sm font-medium text-zinc-800"
              >
                Your Display Name
              </label>
              <input
                ref={nameInputRef}
                id="player-name-input"
                type="text"
                maxLength={24}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="e.g. Clara or Marcus"
                className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 text-base text-[#18181B] placeholder:text-zinc-400 focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20"
              />
            </div>

            <div className="flex items-center gap-1 rounded-lg bg-[#EFECE6] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('create');
                  onClearError();
                }}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'create'
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                Open a New Table
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('join');
                  onClearError();
                  setTimeout(() => codeInputRef.current?.focus(), 20);
                }}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'join'
                    ? 'bg-white text-[#18181B] shadow-xs'
                    : 'text-zinc-600 hover:text-[#18181B]'
                }`}
              >
                Join by Code
              </button>
            </div>

            {mode === 'create' ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-sm font-medium text-zinc-700">
                    Table Visibility
                  </span>
                  <div className="flex items-center gap-1 rounded-lg bg-[#EFECE6] p-1">
                    <button
                      type="button"
                      onClick={() => setVisibility('public')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        visibility === 'public'
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-zinc-600 hover:text-[#18181B]'
                      }`}
                    >
                      Open Table
                    </button>
                    <button
                      type="button"
                      onClick={() => setVisibility('private')}
                      className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                        visibility === 'private'
                          ? 'bg-white text-[#18181B] shadow-xs'
                          : 'text-zinc-600 hover:text-[#18181B]'
                      }`}
                    >
                      Invite Only
                    </button>
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={busy || !connected}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B3D25] disabled:opacity-50 cursor-pointer"
                >
                  <span>{busy ? 'Opening Table...' : 'Open Lobby Table'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="room-code-input"
                    className="block text-sm font-medium text-zinc-800"
                  >
                    6-Character Table Code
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
                    className="mt-1.5 w-full rounded-lg border border-zinc-300 bg-white px-4 py-2.5 font-mono text-base tracking-widest uppercase text-[#18181B] placeholder:text-zinc-400 placeholder:tracking-normal focus:border-[#0F5132] focus:outline-none focus:ring-2 focus:ring-[#0F5132]/20 tabular-nums"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy || !connected || joinCode.trim().length < 4}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#0F5132] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0B3D25] disabled:opacity-50 cursor-pointer"
                >
                  <span>{busy ? 'Joining Table...' : 'Join Lobby Table'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            )}
          </form>
        </div>

        {/* Right Hero Media Showcase */}
        <div className="lg:col-span-6 relative min-h-[340px] lg:min-h-full overflow-hidden rounded-2xl border border-zinc-200 bg-[#0F5132]">
          {!feltImgFailed ? (
            <img
              src="/src/assets/images/parlor_table_felt_1796520918186.jpg"
              alt="Emerald green felt card table with mahogany border in warm parlor lighting"
              referrerPolicy="no-referrer"
              onError={() => setFeltImgFailed(true)}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[#0F5132] to-[#072B1A] p-8">
              <div className="text-center text-white/85">
                <p className="font-display text-3xl font-semibold">Parlor Table</p>
                <p className="mt-2 text-sm text-white/70">
                  Real-time two-player card arena
                </p>
              </div>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 text-white">
            <p className="text-xs font-medium text-white/80">
              Live Proof of Concept · Server-Authoritative Decks
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-semibold leading-snug [text-wrap:balance]">
              Built for two-player card rooms, starting with War.
            </h2>
            <p className="mt-2 text-sm text-white/85 max-w-md">
              Both players connect to the same live room, configure deck rules together, and flip cards simultaneously across any distance.
            </p>
          </div>
        </div>
      </section>

      {/* Open Tables Directory */}
      <section id="open-tables" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#18181B]">
              Open Tables
            </h2>
            <p className="mt-1 text-sm text-zinc-600">
              Public lobbies currently waiting for a second player to sit down.
            </p>
          </div>
          <p className="text-sm font-medium text-zinc-600 tabular-nums">
            {publicTables.length}{' '}
            {publicTables.length === 1 ? 'table waiting' : 'tables waiting'}
          </p>
        </div>

        {publicTables.length === 0 ? (
          <div className="rounded-xl border border-zinc-200 bg-[#FFFEFA] p-8 text-center">
            <Users className="mx-auto h-7 w-7 text-zinc-400" />
            <p className="mt-3 text-base font-medium text-[#18181B]">
              No open tables waiting right now
            </p>
            <p className="mt-1 text-sm text-zinc-600">
              Open a new public table above or enter a private 6-character code from a friend.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {publicTables.map((table) => {
              const game = getGameById(table.selectedGameId);
              return (
                <div
                  key={table.code}
                  className="flex items-center justify-between gap-4 rounded-xl border border-zinc-200 bg-[#FFFEFA] p-5"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-zinc-500 tabular-nums">
                      Table {table.code} · {game.name} · 1/2 Seated
                    </p>
                    <p className="mt-1 truncate text-base font-semibold text-[#18181B]">
                      {table.hostName}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleQuickJoinTable(table.code)}
                    className="rounded-lg bg-[#0F5132] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B3D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                  >
                    Join Seat
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Game Catalog */}
      <section id="game-catalog" className="space-y-6">
        <div className="border-b border-zinc-200 pb-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#18181B]">
            Parlor Game Catalog
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            War is live as our initial pilot game. Additional two-player classics are structured into the lobby catalog for upcoming releases.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Featured Playable Game: War */}
          {(() => {
            const war = GAME_CATALOG[0];
            return (
              <article className="lg:col-span-7 flex flex-col sm:flex-row overflow-hidden rounded-2xl border border-zinc-200 bg-[#FFFEFA]">
                <div className="sm:w-56 shrink-0 bg-[#0F5132] relative aspect-square sm:aspect-auto">
                  {!warImgFailed && war.coverImage ? (
                    <img
                      src={war.coverImage}
                      alt="Ace of Spades and Ace of Hearts representing the card game War"
                      referrerPolicy="no-referrer"
                      onError={() => setWarImgFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center p-6 text-white">
                      <span className="font-display text-3xl font-semibold">
                        War
                      </span>
                    </div>
                  )}
                </div>
                <div className="flex flex-1 flex-col justify-between p-6">
                  <div>
                    <p className="text-xs font-medium text-[#0F5132]">
                      Playable Now · {war.category} · {war.playerRange} ·{' '}
                      {war.durationLabel}
                    </p>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold text-[#18181B]">
                      {war.name}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-zinc-600">
                      {war.description}
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={busy || !connected}
                      onClick={() =>
                        onCreateRoom(playerName.trim() || 'Host', 'public')
                      }
                      className="rounded-lg bg-[#0F5132] px-4 py-2 text-sm font-medium text-white hover:bg-[#0B3D25] transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                    >
                      Host a War Table
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenRules('war')}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Read Rules</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })()}

          {/* Upcoming Catalog Architecture */}
          <div className="lg:col-span-5 flex flex-col justify-between divide-y divide-zinc-200 rounded-2xl border border-zinc-200 bg-[#FFFEFA] px-6 py-2">
            {GAME_CATALOG.slice(1).map((game) => (
              <div
                key={game.id}
                className="flex items-center justify-between gap-4 py-4"
              >
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-500">
                    Upcoming · {game.category} · {game.durationLabel}
                  </p>
                  <h3 className="mt-0.5 font-display text-lg font-semibold text-[#18181B]">
                    {game.name}
                  </h3>
                  <p className="mt-0.5 text-sm text-zinc-600 line-clamp-1">
                    {game.tagline}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenRules(game.id)}
                  className="rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Preview Rules
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200 pt-6 text-xs text-zinc-500 flex flex-wrap items-center justify-between gap-4">
        <span>Parlor Two-Player Card Room</span>
        <span className="inline-flex items-center gap-1.5">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>Live WebSocket Lobby Sync</span>
        </span>
      </footer>
    </main>
  );
}
