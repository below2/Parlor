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
    <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-[#F7F5F0]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
        <button
          type="button"
          onClick={() =>
            inRoom ? onPrimaryAction() : window.scrollTo({ top: 0, behavior: 'smooth' })
          }
          className="font-display text-2xl font-semibold tracking-tight text-[#18181B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5132] rounded"
        >
          Parlor
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-600">
          {inRoom ? (
            <>
              <button
                type="button"
                onClick={onOpenRules}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                War Rules
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('lobby-catalog')}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Game Catalog
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('lobby-chat')}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Table Chat
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigateSection('open-tables')}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Open Tables
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('game-catalog')}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Game Catalog
              </button>
              <button
                type="button"
                onClick={onOpenRules}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                How War Works
              </button>
              <button
                type="button"
                onClick={() => onNavigateSection('join-table')}
                className="hover:text-[#18181B] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="rounded-lg bg-[#0F5132] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#0B3D25] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5132] focus-visible:ring-offset-2"
          >
            {inRoom ? 'Leave Table' : 'Create Table'}
          </button>
        </div>
      </div>
    </header>
  );
}
