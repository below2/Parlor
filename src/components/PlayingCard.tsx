import type { Card, Rank, Suit } from '../shared/types.ts';

function rankLabel(rank: Rank): string {
  switch (rank) {
    case 14:
      return 'A';
    case 13:
      return 'K';
    case 12:
      return 'Q';
    case 11:
      return 'J';
    default:
      return String(rank);
  }
}

function suitChar(suit: Suit): string {
  switch (suit) {
    case 'spades':
      return '♠';
    case 'hearts':
      return '♥';
    case 'diamonds':
      return '♦';
    case 'clubs':
      return '♣';
  }
}

function suitName(suit: Suit): string {
  return suit.charAt(0).toUpperCase() + suit.slice(1);
}

interface PlayingCardProps {
  card: Card;
  highlight?: 'winner' | 'tie' | 'neutral';
  size?: 'md' | 'lg';
}

export function PlayingCard({
  card,
  highlight = 'neutral',
  size = 'lg',
}: PlayingCardProps) {
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const colorClass = isRed ? 'text-[#B91C1C]' : 'text-[#18181B]';
  const label = rankLabel(card.rank);
  const symbol = suitChar(card.suit);

  const sizeClasses =
    size === 'lg'
      ? 'w-32 h-44 sm:w-36 sm:h-52 rounded-xl'
      : 'w-24 h-36 rounded-lg';

  const ringClass =
    highlight === 'winner'
      ? 'ring-3 ring-[#F59E0B] shadow-xl'
      : highlight === 'tie'
        ? 'ring-3 ring-[#DC2626] shadow-xl'
        : 'ring-1 ring-black/15 shadow-lg';

  return (
    <div
      aria-label={`${label} of ${suitName(card.suit)}`}
      className={`relative select-none bg-[#FFFEFA] ${sizeClasses} ${ringClass} flex flex-col justify-between p-2.5 sm:p-3 transition-transform duration-200`}
    >
      <div className={`flex flex-col items-center leading-none self-start ${colorClass}`}>
        <span className="font-mono text-lg sm:text-xl font-bold tracking-tight tabular-nums">
          {label}
        </span>
        <span className="text-base sm:text-lg leading-none">{symbol}</span>
      </div>

      <div className={`flex flex-col items-center justify-center ${colorClass}`}>
        {card.rank >= 11 && card.rank <= 13 ? (
          <div className="flex flex-col items-center justify-center rounded-md border border-current/20 px-3 py-2">
            <span className="font-display text-3xl sm:text-4xl font-bold leading-none">
              {label}
            </span>
            <span className="text-xl sm:text-2xl leading-none mt-0.5">
              {symbol}
            </span>
          </div>
        ) : (
          <span className="text-5xl sm:text-6xl leading-none">{symbol}</span>
        )}
      </div>

      <div
        className={`flex flex-col items-center leading-none self-end rotate-180 ${colorClass}`}
      >
        <span className="font-mono text-lg sm:text-xl font-bold tracking-tight tabular-nums">
          {label}
        </span>
        <span className="text-base sm:text-lg leading-none">{symbol}</span>
      </div>
    </div>
  );
}

interface CardBackProps {
  size?: 'sm' | 'md' | 'lg';
  stackedCount?: number;
}

export function CardBack({ size = 'lg', stackedCount = 0 }: CardBackProps) {
  const sizeClasses =
    size === 'lg'
      ? 'w-32 h-44 sm:w-36 sm:h-52 rounded-xl'
      : size === 'md'
        ? 'w-24 h-36 rounded-lg'
        : 'w-16 h-24 rounded-md';

  const layerCount = Math.min(3, Math.max(0, stackedCount));

  return (
    <div className="relative inline-block">
      {layerCount >= 3 && (
        <div
          aria-hidden="true"
          className={`absolute -top-2 -left-2 ${sizeClasses} bg-[#EAE4D7] border border-black/15 shadow-sm`}
        />
      )}
      {layerCount >= 2 && (
        <div
          aria-hidden="true"
          className={`absolute -top-1 -left-1 ${sizeClasses} bg-[#F3EFE6] border border-black/15 shadow-sm`}
        />
      )}
      <div
        className={`relative overflow-hidden bg-[#FFFEFA] p-1.5 shadow-md ring-1 ring-black/20 ${sizeClasses}`}
      >
        <div className="h-full w-full rounded-[7px] border border-[#991B1B]/40 bg-[#7F1D1D] relative overflow-hidden flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 140"
            className="h-full w-full opacity-90"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id="parlor-lattice"
                width="16"
                height="16"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M8 0 L16 8 L8 16 L0 8 Z"
                  fill="none"
                  stroke="#D4AF37"
                  strokeWidth="0.9"
                  strokeOpacity="0.65"
                />
                <circle cx="8" cy="8" r="1.4" fill="#D4AF37" fillOpacity="0.7" />
              </pattern>
            </defs>
            <rect width="100" height="140" fill="url(#parlor-lattice)" />
            <rect
              x="6"
              y="6"
              width="88"
              height="128"
              rx="4"
              fill="none"
              stroke="#E5C158"
              strokeWidth="1.2"
              strokeOpacity="0.8"
            />
            <polygon
              points="50,48 64,70 50,92 36,70"
              fill="#7F1D1D"
              stroke="#E5C158"
              strokeWidth="1.4"
            />
            <circle cx="50" cy="70" r="5" fill="#E5C158" fillOpacity="0.85" />
          </svg>
        </div>
      </div>
    </div>
  );
}
