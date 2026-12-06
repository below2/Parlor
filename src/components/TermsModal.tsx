import { X } from 'lucide-react';

interface TermsModalProps {
  open: boolean;
  onClose: () => void;
}

export function TermsModal({ open, onClose }: TermsModalProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="terms-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl border-2 border-[#18181B] bg-[#FFFDF2] p-6 sm:p-8 shadow-[6px_6px_0_#18181B]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b-2 border-[#18181B]/15 pb-4">
          <div>
            <p className="text-xs font-bold text-zinc-500">
              Parlor Card Night · Est. November 2019
            </p>
            <h2
              id="terms-modal-title"
              className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#18181B]"
            >
              House Rules &amp; Conduct
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close house rules"
            className="flex h-10 w-10 items-center justify-center rounded-xl border-2 border-[#18181B] bg-white text-[#18181B] hover:bg-[#FEF08A] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <ol className="mt-5 space-y-3.5 text-sm leading-relaxed text-zinc-800">
          <li className="flex gap-3">
            <span className="font-mono text-xs font-bold text-[#15803D] pt-0.5 tabular-nums">
              01.
            </span>
            <span>
              No looking at your friend&apos;s screen if you are playing in the same room. Honor system applies.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono text-xs font-bold text-[#15803D] pt-0.5 tabular-nums">
              02.
            </span>
            <span>
              Trash talk in the chat box must remain friendly, loud, and mostly inaccurate.
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono text-xs font-bold text-[#15803D] pt-0.5 tabular-nums">
              03.
            </span>
            <span>
              If you false-slap in Egyptian Ratscrew, you accept the burn card without blaming your mouse.
            </span>
          </li>
          <li className="flex gap-3 pt-2 border-t border-zinc-200 text-zinc-700">
            <span className="font-mono text-xs font-bold text-zinc-500 pt-0.5 tabular-nums">
              04.
            </span>
            <span>
              Personnel assigned to Sublevel B (Table 04) may not unlatch the corridor door while a tie remains unresolved.
            </span>
          </li>
          <li className="flex gap-3 text-zinc-700">
            <span className="font-mono text-xs font-bold text-zinc-500 pt-0.5 tabular-nums">
              05.
            </span>
            <span>
              If a deck exceeds 52 cards during continuous play, do not speak the excess total aloud within range of the overhead microphone.
            </span>
          </li>
          <li className="flex gap-3 text-zinc-700">
            <span className="font-mono text-xs font-bold text-zinc-500 pt-0.5 tabular-nums">
              06.
            </span>
            <span>
              Archival code <span className="font-mono font-semibold text-[#18181B]">040404</span> is sealed. Public visitors must not enter it into the table join field.
            </span>
          </li>
        </ol>

        <div className="mt-6 flex justify-end border-t-2 border-[#18181B]/15 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border-2 border-[#18181B] bg-[#18181B] px-5 py-2.5 text-sm font-bold text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Understood
          </button>
        </div>
      </div>
    </div>
  );
}
