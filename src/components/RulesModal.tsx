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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 sm:p-8 shadow-[6px_6px_0_#18181B]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#18181B]/15 pb-4">
          <div>
            <p className="text-xs font-semibold text-zinc-600">
              {game.category} · {game.playerRange} · {game.durationLabel}
            </p>
            <h2
              id="rules-modal-title"
              className="mt-1 font-display text-3xl font-bold text-[#18181B]"
            >
              How to Play {game.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close rules"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-white text-[#18181B] hover:bg-[#FEF08A] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-zinc-700">
          {game.description}
        </p>

        <ol className="mt-5 space-y-3 text-sm leading-relaxed text-zinc-800">
          {game.rulesSummary.map((step, index) => (
            <li key={step} className="flex gap-3">
              <span className="font-mono text-xs font-bold text-[#15803D] pt-0.5 tabular-nums">
                0{index + 1}.
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <div className="mt-6 flex justify-end border-t-2 border-[#18181B]/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border-2 border-[#18181B] bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white shadow-[3px_3px_0_#18181B] hover:-translate-x-0.5 hover:-translate-y-0.5 transition-transform cursor-pointer"
          >
            Got It!
          </button>
        </div>
      </div>
    </div>
  );
}
