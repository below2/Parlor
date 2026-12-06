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
  const colorClass = isRed ? 'text-[#DC2626]' : 'text-[#18181B]';
  const label = rankLabel(card.rank);
  const symbol = suitChar(card.suit);

  const sizeClasses =
    size === 'lg'
      ? 'w-32 h-44 sm:w-36 sm:h-52 rounded-2xl'
      : 'w-24 h-36 rounded-xl';

  const ringClass =
    highlight === 'winner'
      ? 'border-3 border-[#18181B] ring-4 ring-[#FACC15] shadow-[6px_6px_0_#18181B]'
      : highlight === 'tie'
        ? 'border-3 border-[#18181B] ring-4 ring-[#EF4444] shadow-[6px_6px_0_#18181B]'
        : 'border-2 border-[#18181B] shadow-[4px_4px_0_#18181B]';

  return (
    <div
      aria-label={`${label} of ${suitName(card.suit)}`}
      className={`relative select-none bg-[#FFFEFA] ${sizeClasses} ${ringClass} flex flex-col justify-between p-2.5 sm:p-3 transition-transform duration-150`}
    >
      <div className={`flex flex-col items-center leading-none self-start ${colorClass}`}>
        <span className="font-mono text-lg sm:text-xl font-bold tracking-tight tabular-nums">
          {label}
        </span>
        <span className="text-base sm:text-lg leading-none">{symbol}</span>
      </div>

      <div className={`flex flex-col items-center justify-center ${colorClass}`}>
        {card.rank >= 11 && card.rank <= 13 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-[#18181B]/20 bg-[#FFF9DB] px-3 py-2">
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
      ? 'w-32 h-44 sm:w-36 sm:h-52 rounded-2xl'
      : size === 'md'
        ? 'w-24 h-36 rounded-xl'
        : 'w-16 h-24 rounded-lg';

  const layerCount = Math.min(3, Math.max(0, stackedCount));

  return (
    <div className="relative inline-block">
      {layerCount >= 3 && (
        <div
          aria-hidden="true"
          className={`absolute -top-2 -left-2 ${sizeClasses} bg-[#FEF08A] border-2 border-[#18181B]`}
        />
      )}
      {layerCount >= 2 && (
        <div
          aria-hidden="true"
          className={`absolute -top-1 -left-1 ${sizeClasses} bg-[#FFFDF2] border-2 border-[#18181B]`}
        />
      )}
      <div
        className={`relative overflow-hidden bg-[#FFFEFA] p-1.5 border-2 border-[#18181B] shadow-[3px_3px_0_#18181B] ${sizeClasses}`}
      >
        <div className="h-full w-full rounded-[9px] border-2 border-[#18181B] bg-[#7C3AED] relative overflow-hidden flex items-center justify-center">
          <svg
            aria-hidden="true"
            viewBox="0 0 100 140"
            className="h-full w-full"
            preserveAspectRatio="none"
          >
            <defs>
              <pattern
                id="goofy-zig"
                width="20"
                height="20"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M0 10 L10 0 L20 10 L10 20 Z"
                  fill="none"
                  stroke="#FDE047"
                  strokeWidth="1.6"
                  strokeOpacity="0.6"
                />
                <circle cx="10" cy="10" r="2" fill="#EC4899" />
              </pattern>
            </defs>
            <rect width="100" height="140" fill="url(#goofy-zig)" />
            <circle
              cx="50"
              cy="70"
              r="18"
              fill="#FDE047"
              stroke="#18181B"
              strokeWidth="3"
            />
            <circle cx="44" cy="66" r="3" fill="#18181B" />
            <circle cx="56" cy="66" r="3" fill="#18181B" />
            <path
              d="M42 75 Q50 83 58 75"
              fill="none"
              stroke="#18181B"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
