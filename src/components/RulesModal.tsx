import { X } from 'lucide-react';
import { getGameById } from '../shared/games.ts';
import type { GameId } from '../shared/types.ts';

interface RulesModalProps {
  open: boolean;
  gameId: GameId;
  onClose: () => void;
}

export function RulesModal({ open, gameId, onClose }: RulesModalProps) {
  if (!open) return null;
  const game = getGameById(gameId);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-zinc-200 bg-[#FFFEFA] p-6 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <p className="text-xs font-medium text-zinc-500">
              {game.category} · {game.playerRange} · {game.durationLabel}
            </p>
            <h2
              id="rules-modal-title"
              className="mt-1 font-display text-2xl font-semibold text-[#18181B]"
            >
              {game.name} Rules
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-700">
          {game.description}
        </p>

        <ol className="mt-5 space-y-3 text-sm leading-relaxed text-zinc-700">
          {game.rulesSummary.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="font-mono text-xs font-semibold text-[#0F5132] pt-0.5 tabular-nums">
                0{index + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex justify-end border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[#0F5132] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#0B3D25] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
