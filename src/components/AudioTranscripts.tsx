import { useState } from 'react';
import type { PhoneTranscriptFragment } from '../server/argArchive.ts';

interface AudioTranscriptsProps {
  fragments: PhoneTranscriptFragment[];
}

export function AudioTranscripts({ fragments }: AudioTranscriptsProps) {
  const [selectedId, setSelectedId] = useState<string>('all');

  if (fragments.length === 0) return null;

  const visibleFragments =
    selectedId === 'all'
      ? fragments
      : fragments.filter((f) => f.id === selectedId);

  return (
    <section
      aria-label="1950s telephone switchboard transcripts"
      style={{
        fontFamily: '"Courier Prime", "Courier New", Courier, monospace',
      }}
      className="rounded-none border-2 border-white bg-black text-white p-4 sm:p-6 space-y-5"
    >
      {/* Pure High-Contrast B&W Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-white pb-3">
        <div>
          <p className="text-[11px] tracking-[0.18em] uppercase text-white/75">
            BELL NIGHT-BOARD MONITORING · REEL TRANSFER 1954–1959
          </p>
          <h2 className="mt-1 text-lg sm:text-xl font-bold tracking-tight uppercase text-white">
            UNCATALOGUED TELEPHONE TRANSCRIPTS (SUB-BOARD 04)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedId('all')}
            className={`rounded-none border border-white px-2.5 py-1 text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap ${
              selectedId === 'all'
                ? 'bg-white text-black'
                : 'bg-black text-white hover:bg-white/15'
            }`}
          >
            ALL ({fragments.length})
          </button>
          {fragments.map((frag) => (
            <button
              key={frag.id}
              type="button"
              onClick={() => setSelectedId(frag.id)}
              className={`rounded-none border border-white px-2.5 py-1 text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap tabular-nums ${
                selectedId === frag.id
                  ? 'bg-white text-black'
                  : 'bg-black text-white hover:bg-white/15'
              }`}
            >
              {frag.recordedDate.slice(0, 4)}
            </button>
          ))}
        </div>
      </div>

      {/* Fragmented Typewriter Transcript Sheets */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {visibleFragments.map((frag) => (
          <article
            key={frag.id}
            className="rounded-none border border-white bg-black p-4 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/50 pb-2 text-[11px]">
              <span className="bg-white text-black px-1.5 py-0.5 font-bold">
                {frag.spoolTag}
              </span>
              <span className="tabular-nums text-white/85">
                {frag.recordedDate}
              </span>
            </div>

            <div className="text-[11px] uppercase tracking-wider text-white/75">
              {frag.exchange}
            </div>

            <div className="space-y-2 text-xs leading-relaxed">
              {frag.lines.map((line, i) => (
                <div
                  key={`${frag.id}-${i}`}
                  className={`flex gap-2.5 ${
                    line.degraded ? 'text-white/70 italic' : 'text-white'
                  }`}
                >
                  <span className="shrink-0 font-bold text-white">
                    {line.prefix}
                  </span>
                  <span>{line.body}</span>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      <p className="border-t border-white/40 pt-3 text-[11px] text-white/75">
        TRANSCRIPTION NOTE: FRAGMENTS RE-KEYED VERBATIM FROM DAMAGED CELLULOSE STRIPS. MISSING SEGMENTS INDICATE CARRIER SILENCE OR PHYSICAL LINE DISCONNECT.
      </p>
    </section>
  );
}
