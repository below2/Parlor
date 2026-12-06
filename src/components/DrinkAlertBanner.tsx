import { useEffect, useRef } from 'react';
import { Beer, Sparkles, Volume2 } from 'lucide-react';
import type { DrinkCue } from '../shared/types.ts';
import {
  playFalseSlapBuzzSound,
  playWarDeclaredSound,
  playWinTrickSound,
} from '../utils/sound.ts';

interface DrinkAlertBannerProps {
  drinkCue: DrinkCue | null;
  mySeat: 1 | 2;
  meName: string;
  oppName: string;
  sipsTotal: { 1: number; 2: number };
  muted: boolean;
}

export function DrinkAlertBanner({
  drinkCue,
  mySeat,
  meName,
  oppName,
  sipsTotal,
  muted,
}: DrinkAlertBannerProps) {
  const lastCueIdRef = useRef<string | null>(null);
  const oppSeat: 1 | 2 = mySeat === 1 ? 2 : 1;

  useEffect(() => {
    if (!drinkCue || drinkCue.id === lastCueIdRef.current) return;
    lastCueIdRef.current = drinkCue.id;

    if (drinkCue.sips > 0) {
      if (drinkCue.targetSeat === mySeat) {
        playFalseSlapBuzzSound(muted);
      } else if (drinkCue.targetSeat === 'both') {
        playWarDeclaredSound(muted);
      } else if (drinkCue.targetSeat === oppSeat) {
        playWinTrickSound(muted);
      }
    } else {
      playWinTrickSound(muted);
    }
  }, [drinkCue, mySeat, oppSeat, muted]);

  const iMustDrink =
    drinkCue !== null &&
    drinkCue.sips > 0 &&
    (drinkCue.targetSeat === mySeat || drinkCue.targetSeat === 'both');
  const oppMustDrink =
    drinkCue !== null &&
    drinkCue.sips > 0 &&
    drinkCue.targetSeat === oppSeat;

  const bannerColors = iMustDrink
    ? 'bg-[#FF6B35] text-white'
    : oppMustDrink
      ? 'bg-[#FACC15] text-[#18181B]'
      : 'bg-[#FFFDF2] text-[#18181B]';

  return (
    <div className="space-y-3">
      {/* Persistent 2-Player Sip Tally Strip */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex items-center justify-between rounded-xl border-2 border-[#18181B] bg-[#DCFCE7] px-4 py-2 text-[#18181B]">
          <span className="truncate text-xs font-bold">
            {meName} (You)
          </span>
          <span className="font-mono text-sm font-bold tabular-nums whitespace-nowrap">
            {sipsTotal[mySeat]} {sipsTotal[mySeat] === 1 ? 'sip' : 'sips'}
          </span>
        </div>
        <div className="flex items-center justify-between rounded-xl border-2 border-[#18181B] bg-white px-4 py-2 text-[#18181B]">
          <span className="truncate text-xs font-bold">{oppName}</span>
          <span className="font-mono text-sm font-bold tabular-nums whitespace-nowrap">
            {sipsTotal[oppSeat]} {sipsTotal[oppSeat] === 1 ? 'sip' : 'sips'}
          </span>
        </div>
      </div>

      {/* Live Drink Cue Callout */}
      {drinkCue && (
        <div
          role="status"
          aria-live="polite"
          className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-3 border-[#18181B] px-5 py-3.5 shadow-[4px_4px_0_#18181B] ${bannerColors}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border-2 border-[#18181B] bg-white text-[#18181B]">
              {drinkCue.sips > 0 ? (
                <Beer className="h-5 w-5 text-[#FF6B35]" />
              ) : (
                <Sparkles className="h-5 w-5 text-[#7C3AED]" />
              )}
            </div>
            <div className="min-w-0">
              <p className="font-display text-lg sm:text-xl font-bold leading-tight">
                {drinkCue.headline}
              </p>
              <p className="text-xs font-semibold opacity-90">
                {drinkCue.detail}
              </p>
            </div>
          </div>

          {drinkCue.sips > 0 && (
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#18181B] bg-white px-3.5 py-1.5 text-[#18181B] shrink-0">
              <Volume2 className="h-4 w-4 text-[#FF6B35]" />
              <span className="font-mono text-sm font-bold tabular-nums whitespace-nowrap">
                {iMustDrink
                  ? `TAKE ${drinkCue.sips}`
                  : `${drinkCue.targetLabel}: ${drinkCue.sips}`}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
