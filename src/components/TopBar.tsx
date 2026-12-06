interface TopBarProps {
  inRoom: boolean;
  onNavigateSection: (sectionId: string) => void;
  onOpenRules: () => void;
  onPrimaryAction: () => void;
}

export function TopBar({
  inRoom,
  onNavigateSection,
  onOpenRules,
  onPrimaryAction,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#18181B] bg-[#FFFDF2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-3.5">
        <button
          type="button"
          onClick={() =>
            inRoom
              ? onPrimaryAction()
              : window.scrollTo({ top: 0, behavior: 'smooth' })
          }
          className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF6B35] rounded"
        >
          Parlor
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-zinc-700">
          {inRoom ? (
            <>
              <button
                type="button"
                onClick={onOpenRules}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Game Rules
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('lobby-catalog')}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Pick a Game
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('lobby-chat')}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Trash Talk
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigateSection('open-tables')}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Tables
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('game-catalog')}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                The Games
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                How to Play
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('join-table')}
                className="hover:text-[#18181B] hover:underline decoration-2 underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Join by Code
              </button>
            </>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="rounded-xl border-2 border-[#18181B] bg-[#FF6B35] px-4 py-2 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] transition-transform hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-0.5 active:translate-y-0.5 active:shadow-none whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#18181B]"
          >
            {inRoom ? 'Bail Out' : 'Start a Table'}
          </button>
        </div>
      </div>
    </header>
  );
}
