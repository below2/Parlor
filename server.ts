import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import {
  ANOMALOUS_CARDS,
  ARCHIVE_04_LOGS,
  ARCHIVE_STILLS,
  AUDIO_TRANSCRIPT,
  PERSONNEL_MEMO,
  PHONE_CALL_TRANSCRIPTS,
  POST_SEAL_TRANSCRIPT,
  RESOLVED_ORIGIN_DOSSIER,
} from './src/server/argArchive.ts';
import { RoomManager } from './src/server/roomManager.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer(): Promise<void> {
  const app = express();
  const httpServer = createServer(app);

  const io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST'],
    },
    transports: ['websocket', 'polling'],
    destroyUpgrade: false,
  });

  const roomManager = new RoomManager(io);

  io.on('connection', (socket) => {
    roomManager.registerSocket(socket);
  });

  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send(
      [
        'User-agent: *',
        'Disallow: /api/ledger/',
        'Disallow: /archive/040404',
        'Disallow: /sublevel-b/',
      ].join('\n')
    );
  });

  app.get('/api/health', (_req, res) => {
    res.setHeader('X-Parlor-Unit', 'Sublevel-B');
    res.json({ ok: true });
  });

  app.get('/api/tables', (_req, res) => {
    res.json({ tables: roomManager.getPublicTables() });
  });

  app.get('/api/ledger/status', (_req, res) => {
    res.setHeader('X-Parlor-Unit', 'Sublevel-B');
    res.json({
      unit: 'Sublevel-B',
      table04: 'SEALED — USE CODE 040404',
      coverTablesOpen: roomManager.getPublicTables().length,
    });
  });

  app.get('/api/ledger/040404', (_req, res) => {
    res.setHeader('X-Parlor-Unit', 'Sublevel-B');
    res.json({
      unit: 'Sublevel-B / Table 04',
      sealCode: '040404',
      status: 'CONTINUOUS SESSION (DAY 2,584)',
      coverTrafficTables: roomManager.getPublicTables().length,
      logs: ARCHIVE_04_LOGS,
      artifacts: ANOMALOUS_CARDS,
      transcript: AUDIO_TRANSCRIPT,
      postSealTranscript: POST_SEAL_TRANSCRIPT,
      stills: ARCHIVE_STILLS,
      memo: PERSONNEL_MEMO,
      phoneTranscripts: PHONE_CALL_TRANSCRIPTS,
    });
  });

  app.post('/api/ledger/040404/command', express.json(), (req, res) => {
    res.setHeader('X-Parlor-Unit', 'Sublevel-B');
    const cmd = typeof req.body?.command === 'string' ? req.body.command : '';
    const note =
      typeof req.body?.note === 'string'
        ? req.body.note.trim().slice(0, 120)
        : '';

    const normalizedSequence = note.toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (
      (cmd === 'query_line' || cmd === 'ping_intercom') &&
      normalizedSequence === RESOLVED_ORIGIN_DOSSIER.code
    ) {
      res.json({
        ok: true,
        code: 'TRUNK_KL4_UNSEALED',
        output: 'CHECKSUM ACCEPTED. DISPATCH SPOOL 00-A ATTACHED BELOW.',
        resolvedDossier: RESOLVED_ORIGIN_DOSSIER,
      });
      return;
    }

    if (cmd === 'query_line') {
      res.json({
        ok: false,
        code: 'ERR_NULL_TRUNK',
        output: normalizedSequence
          ? `SEQUENCE "${normalizedSequence}" REJECTED BY KL4 RELAY.`
          : 'NO CARRIER SEQUENCE PROVIDED.',
      });
      return;
    }

    if (cmd === 'unlock_latch') {
      res.json({
        ok: false,
        code: 'ERR_SOLENOID_INTERLOCK',
        output:
          'CORRIDOR LATCH OVERRIDE DENIED: ROUND #14,912 IS STILL ACTIVE AT TABLE 04. BOTH SEATS REPORT HOLDING ONE CARD.',
      });
      return;
    }

    if (cmd === 'cut_breaker') {
      const openCount = roomManager.getPublicTables().length;
      res.json({
        ok: false,
        code: 'ERR_SHARED_BUS',
        output: `BREAKER ISOLATION BLOCKED: PARLOR PUBLIC WRAPPER (${openCount} ACTIVE TABLES) DRAWS FROM RELAY NODE 04. SHUTTING DOWN PORT 3000 VIOLATES CONTAINMENT.`,
      });
      return;
    }

    if (cmd === 'ping_intercom') {
      if (!note) {
        res.json({
          ok: true,
          code: 'INTERCOM_OPEN_CARRIER',
          output:
            'CARRIER SENT TO SUBLEVEL B SPEAKER (180MS). MICROPHONE RETURN: [55HZ HUM] ...TWO TAPS ON LAMINATE SURFACE.',
        });
        return;
      }
      res.json({
        ok: true,
        code: 'INTERCOM_PACKET_LOGGED',
        output: `TRANSMITTED "${note.toUpperCase()}" TO TABLE 04 SPEAKER. RETURN BUFFER (00:03): "WE HEARD YOU WALK OVERHEAD. KEEP DEALING."`,
      });
      return;
    }

    res.status(400).json({
      ok: false,
      code: 'UNKNOWN_DIRECTIVE',
      output: 'CGI RELAY DID NOT RECOGNIZE DIRECTIVE.',
    });
  });

  const isProduction = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ws: {
          server: httpServer,
          path: '/__vite_hmr',
        },
        hmr:
          process.env.DISABLE_HMR === 'true'
            ? false
            : {
                server: httpServer,
                path: '/__vite_hmr',
              },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Parlor card room listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
