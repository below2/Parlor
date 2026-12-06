import type { Card, Rank, Suit } from '../shared/types.ts';

export function rankLabel(rank: Rank): string {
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

export function suitChar(suit: Suit): string {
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

export function suitName(suit: Suit): string {
  return suit.charAt(0).toUpperCase() + suit.slice(1);
}

interface PlayingCardProps {
  card: Card;
  highlight?: 'winner' | 'tie' | 'selected' | 'neutral';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  onClick?: () => void;
  disabled?: boolean;
  dimmed?: boolean;
}

export function PlayingCard({
  card,
  highlight = 'neutral',
  size = 'lg',
  onClick,
  disabled = false,
  dimmed = false,
}: PlayingCardProps) {
  const isRed = card.suit === 'hearts' || card.suit === 'diamonds';
  const colorClass = isRed ? 'text-[#DC2626]' : 'text-[#18181B]';
  const label = rankLabel(card.rank);
  const symbol = suitChar(card.suit);

  const sizeClasses =
    size === 'lg'
      ? 'w-32 h-44 sm:w-36 sm:h-52 rounded-2xl p-2.5 sm:p-3'
      : size === 'md'
        ? 'w-24 h-36 rounded-xl p-2'
        : size === 'sm'
          ? 'w-[72px] h-[104px] sm:w-20 sm:h-28 rounded-xl p-1.5'
          : 'w-14 h-20 rounded-lg p-1';

  const ringClass =
    highlight === 'winner'
      ? 'border-3 border-[#18181B] ring-4 ring-[#FACC15] shadow-[6px_6px_0_#18181B]'
      : highlight === 'selected'
        ? 'border-3 border-[#18181B] ring-4 ring-[#38BDF8] -translate-y-2 shadow-[4px_6px_0_#18181B]'
        : highlight === 'tie'
          ? 'border-3 border-[#18181B] ring-4 ring-[#EF4444] shadow-[6px_6px_0_#18181B]'
          : 'border-2 border-[#18181B] shadow-[3px_3px_0_#18181B]';

  const interactiveClass = onClick
    ? disabled
      ? 'cursor-not-allowed'
      : 'cursor-pointer hover:-translate-y-1 active:translate-y-0'
    : '';

  const content = (
    <>
      <div
        className={`flex flex-col items-center leading-none self-start ${colorClass}`}
      >
        <span
          className={`font-mono font-bold tracking-tight tabular-nums ${
            size === 'xs'
              ? 'text-xs'
              : size === 'sm'
                ? 'text-sm'
                : 'text-lg sm:text-xl'
          }`}
        >
          {label}
        </span>
        <span
          className={`leading-none ${
            size === 'xs'
              ? 'text-xs'
              : size === 'sm'
                ? 'text-xs'
                : 'text-base sm:text-lg'
          }`}
        >
          {symbol}
        </span>
      </div>

      <div className={`flex flex-col items-center justify-center ${colorClass}`}>
        {size === 'lg' && card.rank >= 11 && card.rank <= 13 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border-2 border-[#18181B]/20 bg-[#FFF9DB] px-3 py-2">
            <span className="font-display text-3xl sm:text-4xl font-bold leading-none">
              {label}
            </span>
            <span className="text-xl sm:text-2xl leading-none mt-0.5">
              {symbol}
            </span>
          </div>
        ) : (
          <span
            className={`leading-none ${
              size === 'xs'
                ? 'text-xl'
                : size === 'sm'
                  ? 'text-2xl'
                  : size === 'md'
                    ? 'text-4xl'
                    : 'text-5xl sm:text-6xl'
            }`}
          >
            {symbol}
          </span>
        )}
      </div>

      <div
        className={`flex flex-col items-center leading-none self-end rotate-180 ${colorClass}`}
      >
        <span
          className={`font-mono font-bold tracking-tight tabular-nums ${
            size === 'xs'
              ? 'text-xs'
              : size === 'sm'
                ? 'text-sm'
                : 'text-lg sm:text-xl'
          }`}
        >
          {label}
        </span>
        <span
          className={`leading-none ${
            size === 'xs'
              ? 'text-xs'
              : size === 'sm'
                ? 'text-xs'
                : 'text-base sm:text-lg'
          }`}
        >
          {symbol}
        </span>
      </div>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={`${label} of ${suitName(card.suit)}`}
        className={`relative select-none bg-[#FFFEFA] text-left ${sizeClasses} ${ringClass} ${interactiveClass} ${
          dimmed ? 'opacity-50' : ''
        } flex flex-col justify-between transition-transform duration-150 shrink-0`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      aria-label={`${label} of ${suitName(card.suit)}`}
      className={`relative select-none bg-[#FFFEFA] ${sizeClasses} ${ringClass} ${
        dimmed ? 'opacity-50' : ''
      } flex flex-col justify-between transition-transform duration-150 shrink-0`}
    >
      {content}
    </div>
  );
}

interface CardBackProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  stackedCount?: number;
  onClick?: () => void;
  disabled?: boolean;
  label?: string;
}

export function CardBack({
  size = 'lg',
  stackedCount = 0,
  onClick,
  disabled = false,
  label = 'Face-down card',
}: CardBackProps) {
  const sizeClasses =
    size === 'lg'
      ? 'w-32 h-44 sm:w-36 sm:h-52 rounded-2xl'
      : size === 'md'
        ? 'w-24 h-36 rounded-xl'
        : size === 'sm'
          ? 'w-[72px] h-[104px] sm:w-20 sm:h-28 rounded-xl'
          : 'w-14 h-20 rounded-lg';

  const layerCount = Math.min(3, Math.max(0, stackedCount));

  const body = (
    <div className="relative inline-block shrink-0">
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
        className={`relative overflow-hidden bg-[#FFFEFA] p-1 border-2 border-[#18181B] shadow-[3px_3px_0_#18181B] ${sizeClasses}`}
      >
        <div className="h-full w-full rounded-[8px] border-2 border-[#18181B] bg-[#7C3AED] relative overflow-hidden flex items-center justify-center">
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

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label={label}
        className={`transition-transform duration-150 ${
          disabled
            ? 'opacity-50 cursor-not-allowed'
            : 'cursor-pointer hover:-translate-y-1 active:translate-y-0'
        }`}
      >
        {body}
      </button>
    );
  }

  return body;
}
