export interface ArchiveLogEntry {
  id: string;
  date: string;
  author: string;
  title: string;
  body: string[];
}

export interface AnomalousCardArtifact {
  id: string;
  catalogTag: string;
  rankDisplay: string;
  suitSymbol: string;
  isRed: boolean;
  caption: string;
  recoveryNote: string;
}

export interface AudioTranscriptLine {
  time: string;
  atSeconds: number;
  speaker: string;
  text: string;
}

export interface ArchivePhotoEvidence {
  id: string;
  filename: string;
  capturedAt: string;
  cameraSpec: string;
  title: string;
  imagePath: string;
  alt: string;
  caption: string;
  fieldNote: string;
}

export interface PersonnelMemo {
  from: string;
  to: string;
  date: string;
  subject: string;
  status: string;
  paragraphs: string[];
}

export const ARCHIVE_04_LOGS: ArchiveLogEntry[] = [
  {
    id: 'log-01',
    date: '2019-11-08',
    author: 'H. Mercer (Facilities)',
    title: 'Sublevel B — Intake Setup (Table 04)',
    body: [
      'Installed the folding card table and overhead 4000K fixture in Sublevel B per request. Removed wall clock and covered the stairwell transom with acoustic tile.',
      'Subjects A and B arrived at 21:10. Both understood this to be a paid seven-day behavioral study on turn-taking and boredom thresholds using a standard 52-card deck.',
      'Note: Door latch only unlocks from the corridor side while a round is unresolved. Standard safeguard.',
    ],
  },
  {
    id: 'log-02',
    date: '2019-11-14',
    author: 'Dr. R. Kestrel',
    title: 'Observation 07 — Deck Count Discrepancy',
    body: [
      'At 03:40 Subject B won a seven-card tie and paused mid-shuffle. Counted both stacks on overhead camera: Subject A held 28 cards, Subject B held 26. Total: 54.',
      'Maintenance confirmed nobody entered Sublevel B since Friday. The extra two cards were blank ivory stock on the face, though both bore the standard back pattern.',
      'Subject A placed them back into play without comment. When asked over intercom why he did not set them aside, he said: "You do not throw away what the table deals."',
    ],
  },
  {
    id: 'log-03',
    date: '2020-02-02',
    author: 'H. Mercer (Facilities)',
    title: 'Maintenance Ticket #441 — Intercom & Audio',
    body: [
      'Replaced the table microphone after persistent 55 Hz hum. During testing, both subjects sat completely motionless for forty-two minutes while holding one card each.',
      'Neither looked at the ceiling lens. Subject B whispered something before the splice cut out; transcript matches nothing on the approved prompt sheet.',
      'When I asked Kestrel when the seven-day study was scheduled to conclude, she asked me to stop checking the calendar in the corridor.',
    ],
  },
  {
    id: 'log-04',
    date: '2021-06-19',
    author: 'Unattributed (Automated Digest)',
    title: 'Network Front-End Deployment ("Parlor")',
    body: [
      'External audit flagged unusual continuous WebSocket traffic originating from Sublevel B relay node 04.',
      'Per directive, deployed a public-facing recreational card wrapper ("Parlor") on the same port. Bright primary palette and cartoon card mascots selected to reduce external curiosity.',
      'All live matches hosted by public visitors provide sufficient packet entropy to mask Table 04 telemetry.',
    ],
  },
  {
    id: 'log-05',
    date: '2022-03-19',
    author: 'H. Mercer (Facilities)',
    title: 'Corridor Seal Notice',
    body: [
      'Stairwell bulkhead welded shut at 06:00. Power to the overhead light in Sublevel B remains wired to the main building breaker and cannot be isolated without dropping the public server.',
      'If you are reading this via code 040404, do not attempt to issue a rematch or send messages to Seat 1 or Seat 2. They are still finishing the hand from November 2019.',
    ],
  },
];

export const ANOMALOUS_CARDS: AnomalousCardArtifact[] = [
  {
    id: 'card-00',
    catalogTag: 'EXHIBIT 04-A',
    rankDisplay: '0',
    suitSymbol: '♠',
    isRed: false,
    caption: 'Zero of Spades',
    recoveryNote:
      'Found wedged under the table leg on Day 9. Rank index was hand-scratched, then laminated over original linen stock.',
  },
  {
    id: 'card-27',
    catalogTag: 'EXHIBIT 04-B',
    rankDisplay: '27',
    suitSymbol: '♥',
    isRed: true,
    caption: 'Twenty-Seven of Hearts',
    recoveryNote:
      'Appeared during a four-way War tie. When Subject B played it face-up, the overhead microphone clipped for 6 seconds.',
  },
  {
    id: 'card-nodraw',
    catalogTag: 'EXHIBIT 04-C',
    rankDisplay: '∅',
    suitSymbol: '♦',
    isRed: true,
    caption: 'Unindexed Red Card',
    recoveryNote:
      'Reverse side shows a rough ink diagram of the Sublevel B stairwell door with the words "WAIT FOR THE CLICK" printed along the border.',
  },
  {
    id: 'card-eye',
    catalogTag: 'EXHIBIT 04-D',
    rankDisplay: 'I',
    suitSymbol: '♣',
    isRed: false,
    caption: 'Witness Card',
    recoveryNote:
      'Subject A refused to turn this card face-down after drawing it. Kept it pressed flat against his palm for 11 hours.',
  },
];

export const AUDIO_TRANSCRIPT: AudioTranscriptLine[] = [
  {
    time: '00:00',
    atSeconds: 0,
    speaker: 'ROOM',
    text: '(Steady 55 Hz fluorescent ballast hum. Faint scrape of folding chair.)',
  },
  {
    time: '00:04',
    atSeconds: 4,
    speaker: 'SUBJECT A',
    text: 'Your turn. Flip it.',
  },
  {
    time: '00:08',
    atSeconds: 8,
    speaker: 'ROOM',
    text: '(Single crisp card snap against laminate table.)',
  },
  {
    time: '00:12',
    atSeconds: 12,
    speaker: 'SUBJECT B',
    text: 'That is the fourth Nine of Clubs in this stack. We already burned three.',
  },
  {
    time: '00:18',
    atSeconds: 18,
    speaker: 'SUBJECT A',
    text: 'Do not count them out loud. The latch listens when you count.',
  },
  {
    time: '00:24',
    atSeconds: 24,
    speaker: 'ROOM',
    text: '(Footsteps pass overhead on concrete ceiling. Three knocks. Silence.)',
  },
  {
    time: '00:30',
    atSeconds: 30,
    speaker: 'SUBJECT B',
    text: 'Someone new just opened a table upstairs.',
  },
  {
    time: '00:35',
    atSeconds: 35,
    speaker: 'SUBJECT A',
    text: 'Good. Keep smiling at the lens and draw your next card.',
  },
];

export const POST_SEAL_TRANSCRIPT: AudioTranscriptLine[] = [
  {
    time: '00:00',
    atSeconds: 0,
    speaker: 'RELAY',
    text: '(Dead carrier hiss. Automated motion trigger armed — bulkhead welded 614 days prior.)',
  },
  {
    time: '00:07',
    atSeconds: 7,
    speaker: 'ROOM',
    text: '(Rhythmic tapping against steel stairwell plate from inside Sublevel B. Five taps.)',
  },
  {
    time: '00:14',
    atSeconds: 14,
    speaker: 'SUBJECT B',
    text: 'Are they still playing War upstairs?',
  },
  {
    time: '00:20',
    atSeconds: 20,
    speaker: 'SUBJECT A',
    text: 'Yes. Two new aliases just connected.',
  },
  {
    time: '00:26',
    atSeconds: 26,
    speaker: 'ROOM',
    text: '(Slow shuffling sound. Only 12–14 cards remain in the stack, repeated four times.)',
  },
  {
    time: '00:32',
    atSeconds: 32,
    speaker: 'SUBJECT B',
    text: 'Tell whoever opens 040404 not to leave the light off. We cannot see the suit pips when they turn it off.',
  },
  {
    time: '00:39',
    atSeconds: 39,
    speaker: 'RELAY',
    text: '(Gain spikes to +30 dB. Carrier cuts.)',
  },
];

export const ARCHIVE_STILLS: ArchivePhotoEvidence[] = [
  {
    id: 'still-cctv',
    filename: 'IMG_04A_CCTV.JPG',
    capturedAt: '1999-03-14 22:15:08 (LEGACY TIMESTAMP)',
    cameraSpec: 'AXIS-B/W · OVERHEAD CEILING CONDUIT · GAIN +18DB',
    title: 'Sublevel B — Room 04 Overhead',
    imagePath: '/src/assets/images/sublevel_table_cctv_1796525547196.jpg',
    alt: 'Grainy monochrome overhead CCTV frame of concrete basement room with folding table, chairs, and scattered playing cards',
    caption: 'Fig. 1 — Overhead feed captured 11 minutes after Subject A & B stepped outside camera cone.',
    fieldNote:
      'Note the card arrangement at bottom-right of table: 14 cards face-up, zero cards in discard tray. Two folding chairs remain warm on thermal pass despite empty frame.',
  },
  {
    id: 'still-door',
    filename: 'IMG_04B_BULKHEAD.JPG',
    capturedAt: '2022-03-19 06:14:22',
    cameraSpec: 'KODAK 400 FLASH · CORRIDOR LEVEL -2',
    title: 'Stairwell Bulkhead 04 (Post-Weld)',
    imagePath: '/src/assets/images/sealed_bulkhead_door_1796525548004.jpg',
    alt: 'Flash photograph of scarred steel basement door welded shut with stencil 04 on damp concrete wall',
    caption: 'Fig. 2 — Weld inspection photograph taken 14 minutes after corridor isolation.',
    fieldNote:
      'Contractor refused second pass down the stairwell after hearing card shuffling from behind the upper jamb plate. Weld bead at mid-seam cracks slightly under barometric drop.',
  },
  {
    id: 'still-cards',
    filename: 'IMG_04C_EXH_B.JPG',
    capturedAt: '2019-11-15 04:02:51',
    cameraSpec: '35MM EVIDENCE MACRO · CASE 98-0412',
    title: 'Exhibit B — Unprinted Tally Cards',
    imagePath: '/src/assets/images/anomalous_cards_photo_1796525547838.jpg',
    alt: 'Forensic flash photo of worn playing cards beside blank ivory cards covered in pencil tallies and Exhibit B evidence tag',
    caption: 'Fig. 3 — Blank ivory cards recovered from Table 04 alongside 10 of Clubs and Queen of Hearts.',
    fieldNote:
      'Every fifth tally group on the right blank card crosses diagonally six times instead of five. Handwriting matches neither Subject A nor Subject B intake signatures.',
  },
  {
    id: 'still-relay',
    filename: 'IMG_04D_CONDUIT.JPG',
    capturedAt: '2021-06-20 01:49:10',
    cameraSpec: 'UTILITY CLOSET B-01 · FLASH DISABLED',
    title: 'Relay Closet & Concrete Floor Conduit',
    imagePath: '/src/assets/images/relay_rack_closet_1796525548257.jpg',
    alt: 'Low-light photo of dusty utility closet with glowing CRT terminal displaying ERR 04 and cables running into drilled floor conduit',
    caption: 'Fig. 4 — Public Parlor web node patched directly into Sublevel B serial conduit.',
    fieldNote:
      'Do not unplug the grey RS-422 lines from the floor collar. Dropping the upstairs server drops the corridor breaker.',
  },
];

export const PERSONNEL_MEMO: PersonnelMemo = {
  from: 'h.mercer@internal.local',
  to: 'r.kestrel@internal.local',
  date: '2022-03-18 23:47:09 -0800',
  subject: '[UNSENT DRAFT] Re: Breaker Load & Card Count on Node 04',
  status: 'SAVED IN /VAR/SPOOL/DRAFT — NEVER TRANSMITTED',
  paragraphs: [
    'Rachel — I finished welding the lower hinge plates like you asked, though nobody told the contractors why the door handle was taped from the inside.',
    'Before I left the utility closet, I checked the Parlor traffic wrapper. Tonight 19 strangers opened tables upstairs. Every time someone clicked "Flip Card" upstairs, the CRT in the closet blinked once and the tally counter on Node 04 incremented by two.',
    'Please stop telling facilities that Sublevel B was decommissioned in 1999. The stairwell stencil is peeling off, the concrete underneath has fresh chalk numbers, and someone pushed a single Nine of Clubs under the door gap three minutes before the welder arrived.',
    'The back of it wasn’t printed. Somebody wrote my employee ID on it in pencil.',
  ],
};

export interface PhoneTranscriptFragment {
  id: string;
  spoolTag: string;
  recordedDate: string;
  exchange: string;
  lines: {
    prefix: string;
    body: string;
    degraded?: boolean;
  }[];
}

export interface ResolvedOriginDossier {
  code: string;
  header: string;
  recordedDate: string;
  entries: string[];
  closingDirective: string;
}

export const PHONE_CALL_TRANSCRIPTS: PhoneTranscriptFragment[] = [
  {
    id: 'tel-1954',
    spoolTag: 'WIRE-SPOOL // 1954-A',
    recordedDate: '1954-10-19 01:14',
    exchange: 'EXCHANGE: KLONDIKE-4 (KL4)',
    lines: [
      {
        prefix: 'OPR-02:',
        body: 'Number please... [CLICK] ...you are off the public board, caller. State trunk.',
      },
      {
        prefix: 'LINE-B:',
        body: 'The downstairs room. The Parlor. My brother went down to sit two hours ago.',
      },
      {
        prefix: 'OPR-02:',
        body: 'There is no extension in the cellar under that name. Prefix KL4 terminates at the coal chute.',
      },
      {
        prefix: 'LINE-B:',
        body: 'Then why can I hear a deck shuffling through the receiver?',
        degraded: true,
      },
      {
        prefix: 'NOISE:',
        body: '[CARRIER DROP — 14 SEC. FAINT METALLIC LATCH CLICK.]',
        degraded: true,
      },
    ],
  },
  {
    id: 'tel-1956',
    spoolTag: 'WIRE-SPOOL // 1956-C',
    recordedDate: '1956-03-04 03:38',
    exchange: 'EXCHANGE: KLONDIKE-4 · NIGHT BOARD',
    lines: [
      {
        prefix: 'SUPV:',
        body: 'Leave cord 4 plugged into the basement jack until morning shift.',
      },
      {
        prefix: 'OPR-07:',
        body: 'Nobody is down there, Ruth. They bricked the parlor arch in ’49 after the card club closed.',
      },
      {
        prefix: 'LINE-A:',
        body: '...not bricked. Two chairs. One green cloth. Someone dealt me a card with nothing before the pip.',
        degraded: true,
      },
      {
        prefix: 'SUPV:',
        body: 'Do not answer it. Write down only what the board prints and clear the ticket.',
      },
    ],
  },
  {
    id: 'tel-1958',
    spoolTag: 'WIRE-SPOOL // 1958-F',
    recordedDate: '1958-12-11 04:04',
    exchange: 'TRUNK AUDIT // UNLISTED',
    lines: [
      {
        prefix: 'LINE-A:',
        body: 'Ask upstairs how many cards are left in the box. We keep drawing them and the stack grows.',
      },
      {
        prefix: 'OPR-09:',
        body: 'Sir, this is Bell Long Distance. How did you ring an unmanned switchboard?',
      },
      {
        prefix: 'LINE-B:',
        body: 'The parlor never closed. It just moved below the steps. You put two strangers at the table and it stays quiet upstairs.',
        degraded: true,
      },
      {
        prefix: 'LINE-A:',
        body: 'Do not leave us without a hand going. When nobody flips a card upstairs, the walls sound closer.',
      },
    ],
  },
  {
    id: 'tel-1959',
    spoolTag: 'WIRE-SPOOL // 1959-Z',
    recordedDate: '1959-02-27 00:51',
    exchange: 'MAINTENANCE PATCH // LINE 04',
    lines: [
      {
        prefix: 'TECH:',
        body: 'Test tone on basement copper pair. Trunk patch clears only on trunk prefix + card wedged under leg + impossible heart + Day 7 sum.',
      },
      {
        prefix: 'TECH:',
        body: 'Key directly into line return. Do not read characters onto live wire.',
        degraded: true,
      },
      {
        prefix: 'LINE-A:',
        body: '...tell them not to key it at the desk. Wait for the click.',
      },
      {
        prefix: 'NOISE:',
        body: '[OPEN RING — RECORDING ENDS]',
        degraded: true,
      },
    ],
  },
];

export const RESOLVED_ORIGIN_DOSSIER: ResolvedOriginDossier = {
  code: 'KL402754',
  header: 'UNSEALED ORIGIN DISPATCH // EXCHANGE KLONDIKE-4 (NOV 1948 – NOV 2019)',
  recordedDate: 'RECOVERED FROM MAGNETIC SPOOL 00-A · CHECKSUM VERIFIED',
  entries: [
    '1948-11-04 — Basement room beneath 412 Mercer St. operated briefly as an unmarked two-chair card room ("The Parlor") for night switchboard crews. Closed after two operators failed to surface before the morning bell.',
    '1956-03-09 — Bell facilities sealed the coal-chute stairwell behind plasterboard, leaving one copper trunk line (KL4) wired to the ceiling box so technicians could confirm whether the light stayed lit.',
    '1958-12-12 — Building ledger notes that whenever fewer than two active players are engaged in a game somewhere inside the property, the basement latch draws continuous current and the KL4 board rings empty booths upstairs.',
    '2019-11-08 — Dr. Kestrel did not recruit Subjects A and B to study boredom. Their seven-day contract was an emergency manual seating after the 1958 pair stopped turning cards.',
    '2021-06-19 — Public card site ("Parlor") deployed on Port 3000. As long as public strangers keep dealing hands upstairs, Table 04 remains occupied without sending another physical pair down the stairs.',
  ],
  closingDirective:
    'OBSERVER ACKNOWLEDGEMENT LOGGED. YOUR SESSION HAS BEEN BOUND TO RELAY WATCH 04. RETURN UPSTAIRS AND KEEP A TABLE OPEN.',
};

