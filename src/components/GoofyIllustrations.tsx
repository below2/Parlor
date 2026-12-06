export function GoofyWarArt() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-full w-full"
      aria-label="Two goofy playing cards glaring at each other"
    >
      <rect width="240" height="240" fill="#FF8A3D" />
      <circle cx="120" cy="120" r="96" fill="#FFE066" stroke="#18181B" strokeWidth="4" />
      {/* Left Grumpy Card */}
      <g transform="translate(32, 62) rotate(-9)">
        <rect
          x="0"
          y="0"
          width="74"
          height="108"
          rx="10"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="4"
        />
        {/* Tin helmet */}
        <path
          d="M6 12 C12 -14, 62 -14, 68 12 Z"
          fill="#94A3B8"
          stroke="#18181B"
          strokeWidth="4"
        />
        <line x1="37" y1="-8" x2="37" y2="-18" stroke="#18181B" strokeWidth="4" strokeLinecap="round" />
        {/* Googly eyes */}
        <circle cx="25" cy="40" r="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
        <circle cx="28" cy="40" r="4" fill="#18181B" />
        <circle cx="49" cy="40" r="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
        <circle cx="52" cy="40" r="4" fill="#18181B" />
        {/* Angry brow + frown */}
        <path d="M16 27 L34 33 M58 27 L40 33" stroke="#18181B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M25 65 Q37 56 49 65" fill="none" stroke="#18181B" strokeWidth="3.5" strokeLinecap="round" />
        <text x="10" y="94" fontSize="18" fontWeight="700" fill="#DC2626">
          ♥
        </text>
      </g>

      {/* Lightning spark */}
      <polygon
        points="123,68 112,102 124,102 115,134 134,94 122,94"
        fill="#EF4444"
        stroke="#18181B"
        strokeWidth="3"
        strokeLinejoin="round"
      />

      {/* Right Smug Card */}
      <g transform="translate(134, 66) rotate(9)">
        <rect
          x="0"
          y="0"
          width="74"
          height="108"
          rx="10"
          fill="#FFFFFF"
          stroke="#18181B"
          strokeWidth="4"
        />
        {/* Crooked pot lid helmet */}
        <path
          d="M8 10 C14 -12, 60 -12, 66 10 Z"
          fill="#64748B"
          stroke="#18181B"
          strokeWidth="4"
        />
        <circle cx="24" cy="40" r="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
        <circle cx="21" cy="40" r="4" fill="#18181B" />
        <circle cx="48" cy="40" r="10" fill="#FFFFFF" stroke="#18181B" strokeWidth="3" />
        <circle cx="45" cy="40" r="4" fill="#18181B" />
        <path d="M15 31 L33 27 M57 31 L39 27" stroke="#18181B" strokeWidth="3.5" strokeLinecap="round" />
        <path d="M24 62 Q37 72 50 60" fill="none" stroke="#18181B" strokeWidth="3.5" strokeLinecap="round" />
        <text x="48" y="94" fontSize="18" fontWeight="700" fill="#18181B">
          ♠
        </text>
      </g>
    </svg>
  );
}

export function GoofyRatscrewArt() {
  return (
    <svg
      viewBox="0 0 240 240"
      className="h-full w-full"
      aria-label="Goofy pharaoh rat with sunglasses slamming a pile of playing cards"
    >
      <rect width="240" height="240" fill="#2DD4BF" />
      <circle cx="120" cy="120" r="96" fill="#FEF08A" stroke="#18181B" strokeWidth="4" />

      {/* Pharaoh Nemes headdress */}
      <path
        d="M66 118 L82 48 L158 48 L174 118 L152 132 L88 132 Z"
        fill="#2563EB"
        stroke="#18181B"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M78 72 H162 M72 94 H168" stroke="#FACC15" strokeWidth="6" />

      {/* Big round rat ears */}
      <circle cx="78" cy="60" r="20" fill="#FDE047" stroke="#18181B" strokeWidth="4" />
      <circle cx="78" cy="60" r="10" fill="#F472B6" />
      <circle cx="162" cy="60" r="20" fill="#FDE047" stroke="#18181B" strokeWidth="4" />
      <circle cx="162" cy="60" r="10" fill="#F472B6" />

      {/* Rat face */}
      <ellipse cx="120" cy="98" rx="34" ry="30" fill="#FDE047" stroke="#18181B" strokeWidth="4" />
      {/* Cool sunglasses */}
      <rect x="92" y="80" width="24" height="14" rx="4" fill="#18181B" />
      <rect x="124" y="80" width="24" height="14" rx="4" fill="#18181B" />
      <line x1="116" y1="86" x2="124" y2="86" stroke="#18181B" strokeWidth="4" />
      <line x1="97" y1="84" x2="104" y2="84" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="129" y1="84" x2="136" y2="84" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />

      {/* Pink nose + buck teeth grin */}
      <circle cx="120" cy="103" r="6" fill="#EC4899" stroke="#18181B" strokeWidth="3" />
      <path d="M104 113 Q120 124 136 113" fill="none" stroke="#18181B" strokeWidth="3.5" strokeLinecap="round" />
      <rect x="114" y="116" width="6" height="8" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />
      <rect x="120" y="116" width="6" height="8" fill="#FFFFFF" stroke="#18181B" strokeWidth="2" />

      {/* Slammed Card Stack */}
      <g transform="translate(78, 152) rotate(-6)">
        <rect x="0" y="6" width="66" height="44" rx="6" fill="#FFFFFF" stroke="#18181B" strokeWidth="3.5" />
        <rect x="8" y="0" width="66" height="44" rx="6" fill="#FFFBEB" stroke="#18181B" strokeWidth="3.5" />
        <text x="16" y="28" fontSize="18" fontWeight="700" fill="#DC2626">
          7♥
        </text>
      </g>

      {/* Giant Cartoon Slap Hand */}
      <g transform="translate(110, 128) rotate(12)">
        <path
          d="M14 26 L14 6 C14 0 24 0 24 6 L24 22 L28 4 C28 -2 38 -2 38 4 L38 22 L43 8 C43 2 52 2 52 8 L50 28 C58 28 60 40 50 48 L22 48 C10 48 6 36 14 26 Z"
          fill="#FB7185"
          stroke="#18181B"
          strokeWidth="4"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}
