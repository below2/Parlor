import { useEffect, useRef, useState } from 'react';
import type {
  AnomalousCardArtifact,
  ArchiveLogEntry,
  ArchivePhotoEvidence,
  AudioTranscriptLine,
  PersonnelMemo,
  PhoneTranscriptFragment,
  ResolvedOriginDossier,
} from '../server/argArchive.ts';
import { AudioTranscripts } from './AudioTranscripts.tsx';

interface ArchivePayload {
  unit: string;
  sealCode: string;
  status: string;
  coverTrafficTables: number;
  logs: ArchiveLogEntry[];
  artifacts: AnomalousCardArtifact[];
  transcript: AudioTranscriptLine[];
  postSealTranscript: AudioTranscriptLine[];
  stills: ArchivePhotoEvidence[];
  memo: PersonnelMemo;
  phoneTranscripts: PhoneTranscriptFragment[];
}

interface Archive04ViewProps {
  onExit: () => void;
}

type DirectoryFileId =
  | 'stills'
  | 'audio'
  | 'exhibits'
  | 'logs'
  | 'control';

interface DirectoryEntry {
  id: DirectoryFileId;
  name: string;
  modified: string;
  size: string;
  note: string;
}

const DIRECTORY_ENTRIES: DirectoryEntry[] = [
  {
    id: 'stills',
    name: 'cam_04b_stills.htm',
    modified: '2022-03-19 06:15',
    size: '418K',
    note: 'Recovered CCTV & 35mm corridor frames (4)',
  },
  {
    id: 'audio',
    name: 'intercom_reels.wav',
    modified: '2023-11-22 03:11',
    size: '912K',
    note: 'Audio splices #441-B & #889-C (55 Hz line)',
  },
  {
    id: 'exhibits',
    name: 'exhibits_tray04.dat',
    modified: '2019-11-17 04:40',
    size: '64K',
    note: 'Physical card anomalies removed before weld',
  },
  {
    id: 'logs',
    name: 'logs_2019_2022.txt',
    modified: '2022-03-19 06:01',
    size: '28K',
    note: 'Intake logs + unsent draft memo (H. Mercer)',
  },
  {
    id: 'control',
    name: 'latch_ctl.cgi',
    modified: 'LIVE',
    size: 'CGI-BIN',
    note: 'Sublevel B door solenoid & intercom relay',
  },
];

const WIN_BTN =
  'rounded-none border-2 border-t-[#FFFFFF] border-l-[#FFFFFF] border-b-[#404040] border-r-[#404040] bg-[#C4C4BC] px-3 py-1.5 font-mono text-xs font-bold text-[#111111] hover:bg-[#D2D2CA] active:border-t-[#404040] active:border-l-[#404040] active:border-b-[#FFFFFF] active:border-r-[#FFFFFF] cursor-pointer whitespace-nowrap';

export function Archive04View({ onExit }: Archive04ViewProps) {
  const [data, setData] = useState<ArchivePayload | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [activeFile, setActiveFile] = useState<DirectoryFileId>('stills');

  // Photo viewer state
  const [selectedStillId, setSelectedStillId] = useState<string>('still-cctv');
  const [highContrast, setHighContrast] = useState(false);
  const [invertPhoto, setInvertPhoto] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Artifact state
  const [selectedArtifactId, setSelectedArtifactId] = useState<string>('card-00');
  const [showBackDiagram, setShowBackDiagram] = useState(false);

  // Audio playback state
  const [activeTape, setActiveTape] = useState<'441b' | '889c'>('441b');
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const audioNodesRef = useRef<{
    ctx: AudioContext;
    osc: OscillatorNode;
    osc2: OscillatorNode;
    noiseSource: AudioBufferSourceNode | null;
    gain: GainNode;
  } | null>(null);

  // Hardware command console state
  const [intercomNote, setIntercomNote] = useState('');
  const [lineReturnInput, setLineReturnInput] = useState('');
  const [lineReturnStatus, setLineReturnStatus] = useState<string | null>(null);
  const [resolvedDossier, setResolvedDossier] =
    useState<ResolvedOriginDossier | null>(null);
  const [cmdBusy, setCmdBusy] = useState(false);
  const [cmdHistory, setCmdHistory] = useState<
    { id: string; stamp: string; code: string; output: string; ok: boolean }[]
  >([
    {
      id: 'init-0',
      stamp: 'BOOT',
      code: 'SOLENOID_CHECK',
      output:
        'CORRIDOR LATCH 04B READING LOCKED (ROUND #14,912 UNRESOLVED). OVERHEAD FLUORESCENT DRAW: 41.2W.',
      ok: false,
    },
  ]);

  useEffect(() => {
    let active = true;
    fetch('/api/ledger/040404')
      .then((res) => {
        if (!res.ok) throw new Error('Archive unreachable');
        return res.json() as Promise<ArchivePayload>;
      })
      .then((payload) => {
        if (active) setData(payload);
      })
      .catch(() => {
        if (active) setLoadErr('ERR_RELAY_TIMEOUT: SUBLEVEL B NODE DID NOT RESPOND.');
      });
    return () => {
      active = false;
    };
  }, []);

  const stopAmbientAudio = () => {
    const nodes = audioNodesRef.current;
    if (nodes) {
      try {
        nodes.osc.stop();
        nodes.osc2.stop();
        nodes.noiseSource?.stop();
        void nodes.ctx.close();
      } catch {
        // ignore cleanup errors
      }
      audioNodesRef.current = null;
    }
    setAudioPlaying(false);
  };

  useEffect(() => {
    return () => {
      stopAmbientAudio();
    };
  }, []);

  const tapeDuration = activeTape === '441b' ? 38 : 44;

  const triggerSubtleKnock = () => {
    const nodes = audioNodesRef.current;
    if (!nodes) return;
    try {
      const { ctx } = nodes;
      const now = ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(78, now + i * 0.24);
        osc.frequency.exponentialRampToValueAtTime(34, now + i * 0.24 + 0.08);
        g.gain.setValueAtTime(0.08, now + i * 0.24);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.24 + 0.11);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.24);
        osc.stop(now + i * 0.24 + 0.12);
      }
    } catch {
      // ignore audio knock errors
    }
  };

  useEffect(() => {
    if (!audioPlaying) return;
    const timer = setInterval(() => {
      setElapsedSec((prev) => {
        const next = prev + 1;
        if ((activeTape === '441b' && next === 24) || (activeTape === '889c' && next === 7)) {
          triggerSubtleKnock();
        }
        if (next >= tapeDuration) {
          stopAmbientAudio();
          return tapeDuration;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [audioPlaying, activeTape, tapeDuration]);

  const toggleAudio = () => {
    if (audioPlaying) {
      stopAmbientAudio();
      return;
    }

    if (elapsedSec >= tapeDuration) {
      setElapsedSec(0);
    }

    try {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctor) {
        const ctx = new Ctor();
        const osc = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(activeTape === '441b' ? 55 : 53.5, ctx.currentTime);
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(activeTape === '441b' ? 110 : 107, ctx.currentTime);
        gain.gain.setValueAtTime(0.032, ctx.currentTime);

        osc.connect(gain);
        osc2.connect(gain);

        // Faint analog tape hiss
        let noiseSource: AudioBufferSourceNode | null = null;
        const bufferSize = ctx.sampleRate * 2;
        const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          output[i] = (Math.random() * 2 - 1) * 0.08;
        }
        noiseSource = ctx.createBufferSource();
        noiseSource.buffer = noiseBuffer;
        noiseSource.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 1400;
        const noiseGain = ctx.createGain();
        noiseGain.gain.value = 0.015;

        noiseSource.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(ctx.destination);

        gain.connect(ctx.destination);
        osc.start();
        osc2.start();
        noiseSource.start();

        audioNodesRef.current = { ctx, osc, osc2, noiseSource, gain };
      }
    } catch {
      // allow transcript playback even if audio fails
    }
    setAudioPlaying(true);
  };

  const handleSelectTape = (tape: '441b' | '889c') => {
    stopAmbientAudio();
    setActiveTape(tape);
    setElapsedSec(0);
  };

  const runRelayCommand = async (
    command: 'unlock_latch' | 'cut_breaker' | 'ping_intercom' | 'query_line',
    noteText?: string
  ) => {
    setCmdBusy(true);
    try {
      const res = await fetch('/api/ledger/040404/command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, note: noteText ?? '' }),
      });
      const json = (await res.json()) as {
        ok: boolean;
        code: string;
        output: string;
        resolvedDossier?: ResolvedOriginDossier;
      };
      if (json.resolvedDossier) {
        setResolvedDossier(json.resolvedDossier);
      }
      if (command === 'query_line') {
        setLineReturnStatus(`${json.code} // ${json.output}`);
        setLineReturnInput('');
      } else {
        const nowStr = new Date().toTimeString().slice(0, 8);
        setCmdHistory((prev) => [
          {
            id: `${Date.now()}-${Math.random()}`,
            stamp: nowStr,
            code: json.code,
            output: json.output,
            ok: json.ok,
          },
          ...prev,
        ]);
        if (command === 'ping_intercom') {
          setIntercomNote('');
        }
      }
    } catch {
      if (command === 'query_line') {
        setLineReturnStatus('ERR_NO_CARRIER');
      } else {
        const nowStr = new Date().toTimeString().slice(0, 8);
        setCmdHistory((prev) => [
          {
            id: `${Date.now()}-err`,
            stamp: nowStr,
            code: 'ERR_PIPE_BROKEN',
            output: 'NO RESPONSE FROM CORRIDOR RELAY NODE 04.',
            ok: false,
          },
          ...prev,
        ]);
      }
    } finally {
      setCmdBusy(false);
    }
  };

  const selectedStill =
    data?.stills.find((s) => s.id === selectedStillId) ??
    data?.stills[0] ??
    null;

  const selectedArtifact =
    data?.artifacts.find((a) => a.id === selectedArtifactId) ??
    data?.artifacts[0] ??
    null;

  const activeTranscript =
    activeTape === '441b'
      ? data?.transcript ?? []
      : data?.postSealTranscript ?? [];

  return (
    <main
      style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
      className="min-h-screen bg-[#060706] text-[#D8DAD3] selection:bg-[#9B1C1C] selection:text-white"
    >
      <div className="mx-auto max-w-[1020px] px-4 sm:px-6 py-6 space-y-5">
        {/* Raw Old-School Top Header */}
        <header className="border border-[#3D423B] bg-[#0B0C0B] p-4 space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono text-[11px] tracking-wider text-[#9E9F96] uppercase">
                INTERNAL NODE 127.0.0.1:3000 · {data?.unit ?? 'SUBLEVEL-B / TABLE 04'}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#F0F1EC] tracking-tight">
                Index of /sublevel-b/04/
              </h1>
              <p className="font-mono text-xs text-[#A9ABA2] tabular-nums">
                {data
                  ? `SEAL ${data.sealCode} · ${data.status} · UPSTAIRS COVER TABLES: ${data.coverTrafficTables}`
                  : 'POLLING RELAY NODE 04...'}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                stopAmbientAudio();
                onExit();
              }}
              className={WIN_BTN}
            >
              [ Return to Parlor ]
            </button>
          </div>

          <hr className="border-0 border-t border-[#323630]" />

          <p className="font-mono text-xs text-[#DC4C4C]">
            NOTICE: DIRECTORY EXPOSED VIA LEGACY DIAGNOSTIC CODE 040404. DO NOT DISCONNECT PORT 3000 OR ATTEMPT PHYSICAL ENTRY PAST BULKHEAD 04.
          </p>
        </header>

        {loadErr && (
          <div className="border border-[#8F2424] bg-[#160909] p-3 font-mono text-xs text-[#F2B8B8]">
            {loadErr}
          </div>
        )}

        {/* Classic Raw HTML Directory Table */}
        <section aria-label="Directory listing" className="border border-[#3D423B] bg-[#0A0B0A]">
          <div className="border-b border-[#3D423B] bg-[#131513] px-3 py-1.5 font-mono text-[11px] font-bold text-[#B8BBB2]">
            FILE DIRECTORY — SELECT AN ITEM TO INSPECT
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono text-xs text-left">
              <thead>
                <tr className="border-b border-[#2D312C] bg-[#0E100E] text-[#8E9288]">
                  <th className="py-2 px-3 font-bold">Name</th>
                  <th className="py-2 px-3 font-bold whitespace-nowrap">Last Modified</th>
                  <th className="py-2 px-3 font-bold whitespace-nowrap">Size</th>
                  <th className="py-2 px-3 font-bold">Annotation</th>
                </tr>
              </thead>
              <tbody>
                {DIRECTORY_ENTRIES.map((entry) => {
                  const selected = activeFile === entry.id;
                  return (
                    <tr
                      key={entry.id}
                      className={`border-b border-[#1E211D] last:border-b-0 ${
                        selected ? 'bg-[#191C18]' : 'hover:bg-[#111311]'
                      }`}
                    >
                      <td className="py-2 px-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setActiveFile(entry.id)}
                          className={`underline cursor-pointer font-bold ${
                            selected
                              ? 'text-[#F87171]'
                              : 'text-[#89B4F8] hover:text-[#BDD6FF]'
                          }`}
                        >
                          {entry.name}
                        </button>
                      </td>
                      <td className="py-2 px-3 text-[#969A90] tabular-nums whitespace-nowrap">
                        {entry.modified}
                      </td>
                      <td className="py-2 px-3 text-[#969A90] tabular-nums whitespace-nowrap">
                        {entry.size}
                      </td>
                      <td className="py-2 px-3 text-[#C2C4BC]">
                        {entry.note}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Active File View */}
        {data && (
          <>
            <section className="border border-[#3D423B] bg-[#0B0C0B] p-4 sm:p-5 space-y-5">
            {/* 1. CAM_04B_STILLS.HTM — PHOTOGRAPHIC EVIDENCE */}
            {activeFile === 'stills' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2F332E] pb-3">
                  <div>
                    <h2 className="text-xl font-bold text-[#F0F1EC]">
                      cam_04b_stills.htm — Recovered Photographic Frames
                    </h2>
                    <p className="font-mono text-xs text-[#92968C]">
                      Images pulled from Sublevel B tape cache &amp; facilities film strip (1999–2022).
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 font-mono text-xs">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={highContrast}
                        onChange={(e) => setHighContrast(e.target.checked)}
                      />
                      <span>Boost Contrast</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={invertPhoto}
                        onChange={(e) => setInvertPhoto(e.target.checked)}
                      />
                      <span>Negative Invert</span>
                    </label>
                  </div>
                </div>

                {/* Sharp 4-Button Frame Selector */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {data.stills.map((still) => {
                    const active = still.id === selectedStill?.id;
                    return (
                      <button
                        key={still.id}
                        type="button"
                        onClick={() => setSelectedStillId(still.id)}
                        className={`border p-2 text-left font-mono text-xs cursor-pointer ${
                          active
                            ? 'border-[#DC4C4C] bg-[#181111] text-[#F5ECEC]'
                            : 'border-[#313530] bg-[#070807] text-[#A2A69C] hover:border-[#5D635A]'
                        }`}
                      >
                        <div className="font-bold truncate">{still.filename}</div>
                        <div className="mt-0.5 text-[10px] text-[#7E8279] truncate">
                          {still.title}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedStill && (
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                    <div className="lg:col-span-7 border border-[#3D423B] bg-black p-2 space-y-2">
                      {!failedImages[selectedStill.id] ? (
                        <div className="relative overflow-hidden border border-[#262925] bg-black">
                          <img
                            src={selectedStill.imagePath}
                            alt={selectedStill.alt}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedImages((prev) => ({
                                ...prev,
                                [selectedStill.id]: true,
                              }))
                            }
                            style={{
                              filter: [
                                highContrast ? 'contrast(1.45) brightness(0.95)' : '',
                                invertPhoto ? 'invert(1)' : '',
                              ]
                                .filter(Boolean)
                                .join(' ') || undefined,
                            }}
                            className="w-full h-auto block object-cover"
                          />
                        </div>
                      ) : (
                        <div className="flex h-64 items-center justify-center border border-[#4A2020] bg-[#0D0606] font-mono text-xs text-[#D68989]">
                          [ ERR_FRAME_DECODE: {selectedStill.filename} UNREADABLE ]
                        </div>
                      )}
                      <p className="font-mono text-[11px] text-[#9A9E94] px-1">
                        {selectedStill.caption}
                      </p>
                    </div>

                    <div className="lg:col-span-5 border border-[#313530] bg-[#080908] p-4 space-y-4 font-mono text-xs">
                      <div className="space-y-1 border-b border-[#262925] pb-3">
                        <div className="text-[#8E9288]">FILE IDENTIFIER</div>
                        <div className="text-sm font-bold text-[#F0F1EC]">
                          {selectedStill.filename}
                        </div>
                      </div>

                      <div className="space-y-1 border-b border-[#262925] pb-3">
                        <div className="text-[#8E9288]">TIMESTAMP</div>
                        <div className="text-[#DC4C4C] tabular-nums">
                          {selectedStill.capturedAt}
                        </div>
                      </div>

                      <div className="space-y-1 border-b border-[#262925] pb-3">
                        <div className="text-[#8E9288]">DEVICE / SOURCE</div>
                        <div className="text-[#C8CAC2]">{selectedStill.cameraSpec}</div>
                      </div>

                      <div className="space-y-1">
                        <div className="text-[#8E9288]">EXAMINER FIELD NOTE</div>
                        <p className="leading-relaxed text-[#D5D7CF]">
                          {selectedStill.fieldNote}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 2. INTERCOM_REELS.WAV — AUDIO SPLICES */}
            {activeFile === 'audio' && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#2F332E] pb-3">
                  <div>
                    <h2 className="text-xl font-bold text-[#F0F1EC]">
                      intercom_reels.wav — Overhead Microphone Captures
                    </h2>
                    <p className="font-mono text-xs text-[#92968C]">
                      Select reel below. Playback drives local 55 Hz line monitor + analog hiss.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleSelectTape('441b')}
                      className={`border px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
                        activeTape === '441b'
                          ? 'border-[#DC4C4C] bg-[#1A1010] text-white'
                          : 'border-[#3A3F38] bg-[#090A09] text-[#9A9E94]'
                      }`}
                    >
                      Reel #441-B (Pre-Seal)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectTape('889c')}
                      className={`border px-3 py-1.5 font-mono text-xs font-bold cursor-pointer ${
                        activeTape === '889c'
                          ? 'border-[#DC4C4C] bg-[#1A1010] text-white'
                          : 'border-[#3A3F38] bg-[#090A09] text-[#9A9E94]'
                      }`}
                    >
                      Reel #889-C (Post-Weld)
                    </button>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border border-[#313530] bg-[#080908] px-4 py-3 font-mono text-xs">
                  <div className="space-y-0.5">
                    <div className="font-bold text-[#F0F1EC]">
                      {activeTape === '441b'
                        ? 'SPLICE #441-B · RECORDED 2020-02-02 · GAIN +18 DB'
                        : 'SPLICE #889-C · RECORDED 614 DAYS AFTER CORRIDOR WELD · GAIN +30 DB'}
                    </div>
                    <div className="text-[#92968C] tabular-nums">
                      POSITION: 00:{elapsedSec.toString().padStart(2, '0')} / 00:{tapeDuration}
                      {audioPlaying ? ' · [55HZ LINE ACTIVE]' : ' · [STOPPED]'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={toggleAudio}
                    className={WIN_BTN}
                  >
                    {audioPlaying ? 'STOP TAPE' : 'PLAY AUDIO TAPE'}
                  </button>
                </div>

                <div className="border border-[#2A2E29] bg-[#050605] p-4 font-mono text-xs space-y-2.5">
                  {activeTranscript.map((line) => {
                    const isVisible = !audioPlaying || elapsedSec >= line.atSeconds;
                    return (
                      <div
                        key={`${activeTape}-${line.time}`}
                        className={`flex flex-col sm:flex-row sm:gap-4 transition-opacity ${
                          isVisible ? 'opacity-100' : 'opacity-25'
                        }`}
                      >
                        <span className="shrink-0 text-[#7A7E75] tabular-nums">
                          [{line.time}]
                        </span>
                        <span className="w-24 shrink-0 font-bold text-[#B89090]">
                          {line.speaker}:
                        </span>
                        <span
                          className={
                            line.speaker === 'ROOM' || line.speaker === 'RELAY'
                              ? 'text-[#898D84] italic'
                              : 'text-[#E7E9E2]'
                          }
                        >
                          {line.text}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 3. EXHIBITS_TRAY04.DAT — PHYSICAL CARDS */}
            {activeFile === 'exhibits' && (
              <div className="space-y-5">
                <div className="border-b border-[#2F332E] pb-3">
                  <h2 className="text-xl font-bold text-[#F0F1EC]">
                    exhibits_tray04.dat — Anomalous Card Stock
                  </h2>
                  <p className="font-mono text-xs text-[#92968C]">
                    Removed from Table 04 discard tray prior to March 2022 bulkhead weld. Click face to inspect reverse marking.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                  <div className="md:col-span-5 grid grid-cols-1 gap-2 font-mono text-xs">
                    {data.artifacts.map((art) => {
                      const active = art.id === selectedArtifact?.id;
                      return (
                        <button
                          key={art.id}
                          type="button"
                          onClick={() => {
                            setSelectedArtifactId(art.id);
                            setShowBackDiagram(false);
                          }}
                          className={`border p-3 text-left cursor-pointer ${
                            active
                              ? 'border-[#DC4C4C] bg-[#181111] text-white'
                              : 'border-[#313530] bg-[#070807] text-[#A2A69C] hover:border-[#5D635A]'
                          }`}
                        >
                          <div className="text-[10px] text-[#8A8E84]">
                            {art.catalogTag}
                          </div>
                          <div className="mt-0.5 font-bold">{art.caption}</div>
                        </button>
                      );
                    })}
                  </div>

                  {selectedArtifact && (
                    <div className="md:col-span-7 border border-[#313530] bg-[#080908] p-5 flex flex-col sm:flex-row gap-5 items-center sm:items-start">
                      <button
                        type="button"
                        onClick={() => setShowBackDiagram((b) => !b)}
                        title="Turn card over"
                        className="flex h-56 w-40 shrink-0 flex-col justify-between border-2 border-[#6B6E64] bg-[#DFDBD0] p-3 text-left cursor-pointer"
                      >
                        {!showBackDiagram ? (
                          <>
                            <div
                              className={`flex flex-col items-center self-start font-mono leading-none ${
                                selectedArtifact.isRed
                                  ? 'text-[#7F1D1D]'
                                  : 'text-[#111111]'
                              }`}
                            >
                              <span className="text-lg font-bold tabular-nums">
                                {selectedArtifact.rankDisplay}
                              </span>
                              <span className="text-base">
                                {selectedArtifact.suitSymbol}
                              </span>
                            </div>
                            <div
                              className={`self-center text-5xl ${
                                selectedArtifact.isRed
                                  ? 'text-[#7F1D1D]'
                                  : 'text-[#111111]'
                              }`}
                            >
                              {selectedArtifact.suitSymbol}
                            </div>
                            <div className="font-mono text-[10px] text-[#4C4C45] self-center underline">
                              [ turn over ]
                            </div>
                          </>
                        ) : (
                          <div className="flex h-full w-full flex-col items-center justify-between border border-[#5A5E56] bg-[#141614] p-3 font-mono text-[#C7CCC5]">
                            <span className="text-[9px] tracking-widest uppercase">
                              SUBLEVEL B
                            </span>
                            <svg
                              viewBox="0 0 80 100"
                              className="h-24 w-20"
                              aria-hidden="true"
                            >
                              <rect
                                x="10"
                                y="10"
                                width="60"
                                height="80"
                                fill="none"
                                stroke="#8F968E"
                                strokeWidth="1.5"
                              />
                              <rect
                                x="26"
                                y="24"
                                width="28"
                                height="52"
                                fill="none"
                                stroke="#8F968E"
                                strokeWidth="1.2"
                              />
                              <circle cx="48" cy="50" r="2" fill="#8F968E" />
                            </svg>
                            <span className="text-[9px] tracking-wider text-[#DC4C4C]">
                              WAIT FOR THE CLICK
                            </span>
                          </div>
                        )}
                      </button>

                      <div className="font-mono text-xs space-y-3">
                        <div>
                          <div className="text-[#8E9288]">
                            {selectedArtifact.catalogTag}
                          </div>
                          <div className="text-base font-bold text-[#F0F1EC]">
                            {selectedArtifact.caption}
                          </div>
                        </div>
                        <p className="leading-relaxed text-[#C6C9C0]">
                          {selectedArtifact.recoveryNote}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 4. LOGS_2019_2022.TXT — FACILITY LOGS + UNSENT MEMO */}
            {activeFile === 'logs' && (
              <div className="space-y-6">
                <div className="border-b border-[#2F332E] pb-3">
                  <h2 className="text-xl font-bold text-[#F0F1EC]">
                    logs_2019_2022.txt &amp; /var/spool/draft/mercer.eml
                  </h2>
                  <p className="font-mono text-xs text-[#92968C]">
                    Unedited ledger entries recovered from local relay drive.
                  </p>
                </div>

                {/* Unsent Email Draft */}
                <div className="border border-[#6B2D2D] bg-[#120A0A] p-4 font-mono text-xs space-y-3">
                  <div className="border-b border-[#401E1E] pb-2 space-y-1 text-[#E3BBBB]">
                    <div>FROM: {data.memo.from}</div>
                    <div>TO: {data.memo.to}</div>
                    <div>DATE: {data.memo.date}</div>
                    <div>SUBJ: {data.memo.subject}</div>
                    <div className="font-bold text-[#F87171]">
                      FLAG: {data.memo.status}
                    </div>
                  </div>
                  <div className="space-y-2.5 leading-relaxed text-[#E7D8D8]">
                    {data.memo.paragraphs.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </div>

                {/* Chronological Entries */}
                <div className="space-y-5 font-mono text-xs">
                  {data.logs.map((entry) => (
                    <article
                      key={entry.id}
                      className="border border-[#2D312C] bg-[#080908] p-4 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#222521] pb-2">
                        <span className="font-bold text-[#F0F1EC]">
                          [{entry.date}] {entry.title}
                        </span>
                        <span className="text-[#8E9288]">{entry.author}</span>
                      </div>
                      <div className="space-y-2 leading-relaxed text-[#C2C5BC]">
                        {entry.body.map((para) => (
                          <p key={para}>{para}</p>
                        ))}
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* 5. LATCH_CTL.CGI — HARDWARE CONTROL & INTERCOM */}
            {activeFile === 'control' && (
              <div className="space-y-5">
                <div className="border-b border-[#2F332E] pb-3">
                  <h2 className="text-xl font-bold text-[#F0F1EC]">
                    latch_ctl.cgi — Sublevel B Hardware Interlock
                  </h2>
                  <p className="font-mono text-xs text-[#92968C]">
                    Direct CGI bridge to Corridor 04 Solenoid &amp; Table 04 Speaker Bus.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-mono text-xs">
                  <div className="border border-[#313530] bg-[#080908] p-4 space-y-3">
                    <div className="font-bold text-[#F0F1EC]">
                      PHYSICAL RELAY COMMANDS
                    </div>
                    <p className="text-[#A8ACA2] leading-relaxed">
                      Upstairs Parlor tables active right now:{' '}
                      <span className="font-bold text-[#F0F1EC] tabular-nums">
                        {data.coverTrafficTables}
                      </span>
                      . Solenoid 04B remains latched while Table 04 reports an unresolved hand.
                    </p>
                    <div className="flex flex-wrap gap-2.5 pt-1">
                      <button
                        type="button"
                        disabled={cmdBusy}
                        onClick={() => void runRelayCommand('unlock_latch')}
                        className={WIN_BTN}
                      >
                        OVERRIDE CORRIDOR LATCH
                      </button>
                      <button
                        type="button"
                        disabled={cmdBusy}
                        onClick={() => void runRelayCommand('cut_breaker')}
                        className={WIN_BTN}
                      >
                        ISOLATE MAIN BREAKER
                      </button>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void runRelayCommand('ping_intercom', intercomNote);
                    }}
                    className="border border-[#313530] bg-[#080908] p-4 space-y-3"
                  >
                    <div className="font-bold text-[#F0F1EC]">
                      TABLE 04 SPEAKER TRANSMIT
                    </div>
                    <p className="text-[#A8ACA2]">
                      Send a short ASCII carrier line down the Sublevel B speaker conduit:
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={120}
                        value={intercomNote}
                        onChange={(e) => setIntercomNote(e.target.value)}
                        placeholder="Type message or leave blank to ping..."
                        className="flex-1 min-w-0 rounded-none border border-[#4D524A] bg-black px-2.5 py-1.5 font-mono text-xs text-[#E7E9E2] placeholder:text-[#666A62] focus:outline-none focus:border-[#DC4C4C]"
                      />
                      <button
                        type="submit"
                        disabled={cmdBusy}
                        className={WIN_BTN}
                      >
                        TRANSMIT
                      </button>
                    </div>
                  </form>
                </div>

                {/* Raw CGI Output Console */}
                <div className="border border-[#2D312C] bg-black p-4 font-mono text-xs space-y-2">
                  <div className="text-[#7E8279] border-b border-[#1D201C] pb-1.5">
                    CGI STDERR / RETURN BUFFER
                  </div>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {cmdHistory.map((item) => (
                      <div key={item.id} className="leading-relaxed">
                        <span className="text-[#787C73] tabular-nums">
                          [{item.stamp}]
                        </span>{' '}
                        <span
                          className={
                            item.ok
                              ? 'font-bold text-[#D8DAD3]'
                              : 'font-bold text-[#F87171]'
                          }
                        >
                          {item.code}:
                        </span>{' '}
                        <span className="text-[#B8BBB2]">{item.output}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
            </section>

            {/* Detached High-Contrast 1950s Telephone Transcripts */}
            <AudioTranscripts fragments={data.phoneTranscripts ?? []} />

            {/* Unsealed Resolving Dossier (Visible Only Once Trunk Sequence Cleared) */}
            {resolvedDossier && (
              <section
                aria-label="Unsealed origin dispatch"
                style={{
                  fontFamily:
                    '"Courier Prime", "Courier New", Courier, monospace',
                }}
                className="rounded-none border-2 border-[#FFFFFF] bg-black p-5 text-white space-y-4"
              >
                <div className="border-b border-white pb-2 flex flex-wrap justify-between gap-2 text-xs">
                  <span className="font-bold">{resolvedDossier.header}</span>
                  <span className="text-white/75">
                    {resolvedDossier.recordedDate}
                  </span>
                </div>
                <div className="space-y-2.5 text-xs leading-relaxed">
                  {resolvedDossier.entries.map((entry) => (
                    <p key={entry}>{entry}</p>
                  ))}
                </div>
                <p className="border-t border-white/50 pt-3 text-xs font-bold uppercase tracking-wider">
                  {resolvedDossier.closingDirective}
                </p>
              </section>
            )}
          </>
        )}

        {/* Unobtrusive Cryptic Line Return Prompt + Legacy Footer */}
        <footer className="border-t border-[#2A2E28] pt-3 font-mono text-[11px] text-[#7A7E75] space-y-2">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void runRelayCommand('query_line', lineReturnInput);
            }}
            className="flex flex-wrap items-center gap-2"
          >
            <label
              htmlFor="kl4-line-ret"
              className="text-[#696D65] select-none shrink-0"
            >
              kl4:/04/ret$
            </label>
            <input
              id="kl4-line-ret"
              aria-label="Line return register"
              type="text"
              maxLength={48}
              value={lineReturnInput}
              onChange={(e) => setLineReturnInput(e.target.value)}
              autoComplete="off"
              spellCheck={false}
              className="w-56 bg-transparent border-b border-[#2F332D] px-1 py-0.5 font-mono text-[11px] text-[#C8CAC2] focus:outline-none focus:border-[#8F948A]"
            />
            {lineReturnStatus && (
              <span className="text-[#9E9F96]">{lineReturnStatus}</span>
            )}
          </form>

          <div className="flex flex-wrap justify-between gap-2">
            <span>Apache/1.3.27 Server at 127.0.0.1 Port 3000</span>
            <span>NODE 04 · DO NOT BOOKMARK</span>
          </div>
        </footer>
      </div>
    </main>
  );
}
