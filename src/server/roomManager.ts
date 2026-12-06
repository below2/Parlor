import { randomInt, randomUUID } from 'node:crypto';
import type { Server, Socket } from 'socket.io';
import { getGameById } from '../shared/games.ts';
import type {
  ChatMessage,
  ErsConfig,
  GameId,
  PlayerSeat,
  PublicTableSummary,
  RoomStatus,
  RoomView,
  RoomVisibility,
  WarConfig,
} from '../shared/types.ts';
import {
  collectErsChallengePile,
  createErsMatch,
  playErsCard,
  resolveEmptyDeckTimeout,
  slapErsPile,
  toErsStateView,
  type ErsEngineState,
} from './ersEngine.ts';
import {
  advanceAfterWarReveal,
  commitWarFlip,
  createWarMatch,
  toWarStateView,
  type WarEngineState,
} from './warEngine.ts';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

interface InternalPlayer {
  seat: 1 | 2;
  token: string;
  socketId: string | null;
  name: string;
  connected: boolean;
  ready: boolean;
  isHost: boolean;
}

interface InternalRoom {
  code: string;
  visibility: RoomVisibility;
  status: RoomStatus;
  selectedGameId: GameId;
  warConfig: WarConfig;
  ersConfig: ErsConfig;
  players: [InternalPlayer | null, InternalPlayer | null];
  warEngine: WarEngineState | null;
  ersEngine: ErsEngineState | null;
  chat: ChatMessage[];
  revealTimer: ReturnType<typeof setTimeout> | null;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
  createdAt: number;
}

function sanitizeName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/\s+/g, ' ').slice(0, 24);
  return cleaned.length > 0 ? cleaned : fallback;
}

function sanitizeCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export class RoomManager {
  private rooms = new Map<string, InternalRoom>();
  private socketToSession = new Map<
    string,
    { code: string; token: string; seat: 1 | 2 }
  >();
  private io: Server;

  constructor(io: Server) {
    this.io = io;
  }

  private generateRoomCode(): string {
    for (let attempt = 0; attempt < 25; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_CHARS[randomInt(CODE_CHARS.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    return randomUUID().slice(0, 6).toUpperCase();
  }

  public getPublicTables(): PublicTableSummary[] {
    const tables: PublicTableSummary[] = [];
    for (const room of this.rooms.values()) {
      const seat1 = room.players[0];
      const seat2 = room.players[1];
      const count = (seat1 ? 1 : 0) + (seat2 ? 1 : 0);
      if (
        room.visibility === 'public' &&
        room.status === 'LOBBY' &&
        count === 1 &&
        seat1?.connected
      ) {
        tables.push({
          code: room.code,
          hostName: seat1.name,
          selectedGameId: room.selectedGameId,
          playerCount: count,
          status: room.status,
          createdAt: room.createdAt,
        });
      }
    }
    return tables.sort((a, b) => b.createdAt - a.createdAt);
  }

  private broadcastPublicTables(): void {
    this.io.to('directory').emit('directory:tables', this.getPublicTables());
  }

  private buildRoomView(room: InternalRoom, mySeat: 1 | 2 | null): RoomView {
    const toSeatView = (p: InternalPlayer | null): PlayerSeat | null => {
      if (!p) return null;
      return {
        seat: p.seat,
        name: p.name,
        connected: p.connected,
        ready: p.ready,
        isHost: p.isHost,
      };
    };

    return {
      code: room.code,
      visibility: room.visibility,
      status: room.status,
      selectedGameId: room.selectedGameId,
      warConfig: { ...room.warConfig },
      ersConfig: { ...room.ersConfig },
      players: [toSeatView(room.players[0]), toSeatView(room.players[1])],
      mySeat,
      warState: room.warEngine ? toWarStateView(room.warEngine) : null,
      ersState: room.ersEngine ? toErsStateView(room.ersEngine) : null,
      chat: [...room.chat],
      createdAt: room.createdAt,
    };
  }

  private broadcastRoom(room: InternalRoom): void {
    for (const player of room.players) {
      if (player && player.socketId && player.connected) {
        this.io
          .to(player.socketId)
          .emit('room:state', this.buildRoomView(room, player.seat));
      }
    }
    this.broadcastPublicTables();
  }

  private addSystemMessage(room: InternalRoom, text: string): void {
    room.chat.push({
      id: randomUUID(),
      senderSeat: 'system',
      senderName: 'Table',
      text,
      timestamp: Date.now(),
    });
    if (room.chat.length > 50) {
      room.chat = room.chat.slice(-50);
    }
  }

  private clearRoomTimers(room: InternalRoom): void {
    if (room.revealTimer) {
      clearTimeout(room.revealTimer);
      room.revealTimer = null;
    }
    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
      room.cleanupTimer = null;
    }
  }

  private scheduleEmptyRoomCleanup(room: InternalRoom): void {
    if (room.cleanupTimer) {
      clearTimeout(room.cleanupTimer);
    }
    const anyConnected = room.players.some((p) => p?.connected);
    if (anyConnected) return;

    room.cleanupTimer = setTimeout(() => {
      const stillDisconnected = !room.players.some((p) => p?.connected);
      if (stillDisconnected) {
        this.clearRoomTimers(room);
        this.rooms.delete(room.code);
        this.broadcastPublicTables();
      }
    }, 10 * 60 * 1000);
  }

  public registerSocket(socket: Socket): void {
    socket.join('directory');
    socket.emit('directory:tables', this.getPublicTables());

    socket.on(
      'directory:subscribe',
      (cb?: (tables: PublicTableSummary[]) => void) => {
        socket.join('directory');
        if (typeof cb === 'function') {
          cb(this.getPublicTables());
        }
      }
    );

    socket.on(
      'room:create',
      (
        payload: {
          playerName?: string;
          playerToken?: string;
          visibility?: RoomVisibility;
          initialGameId?: GameId;
        },
        cb?: (res: {
          ok: boolean;
          room?: RoomView;
          assignedToken?: string;
          error?: string;
        }) => void
      ) => {
        const token =
          typeof payload?.playerToken === 'string' && payload.playerToken.trim()
            ? payload.playerToken.trim().slice(0, 64)
            : randomUUID();
        const name = sanitizeName(payload?.playerName, 'Player 1');
        const visibility: RoomVisibility =
          payload?.visibility === 'private' ? 'private' : 'public';
        const initialGame = getGameById(payload?.initialGameId ?? 'war');
        const selectedGameId: GameId =
          initialGame.status === 'available' ? initialGame.id : 'war';

        // Leave any previous room this socket was attached to
        this.detachSocketFromRoom(socket, false);

        const code = this.generateRoomCode();
        const host: InternalPlayer = {
          seat: 1,
          token,
          socketId: socket.id,
          name,
          connected: true,
          ready: true,
          isHost: true,
        };

        const room: InternalRoom = {
          code,
          visibility,
          status: 'LOBBY',
          selectedGameId,
          warConfig: {
            deckMode: 'standard',
            warBurnCount: 3,
          },
          ersConfig: {
            tens: false,
            marriage: false,
            burnCount: 1,
          },
          players: [host, null],
          warEngine: null,
          ersEngine: null,
          chat: [],
          revealTimer: null,
          cleanupTimer: null,
          createdAt: Date.now(),
        };

        this.addSystemMessage(
          room,
          `${name} kicked the door open at table ${code}.`
        );
        this.rooms.set(code, room);
        this.socketToSession.set(socket.id, { code, token, seat: 1 });
        socket.join(`room:${code}`);

        const view = this.buildRoomView(room, 1);
        this.broadcastPublicTables();
        if (typeof cb === 'function')
          cb({ ok: true, room: view, assignedToken: token });
      }
    );

    socket.on(
      'room:join',
      (
        payload: {
          code?: string;
          playerName?: string;
          playerToken?: string;
        },
        cb?: (res: {
          ok: boolean;
          room?: RoomView;
          assignedToken?: string;
          error?: string;
        }) => void
      ) => {
        const code = sanitizeCode(payload?.code);
        if (!code) {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Enter a valid 6-character table code.' });
          return;
        }

        const room = this.rooms.get(code);
        if (!room) {
          if (typeof cb === 'function')
            cb({
              ok: false,
              error: `Table ${code} was not found or has closed.`,
            });
          return;
        }

        let token =
          typeof payload?.playerToken === 'string' && payload.playerToken.trim()
            ? payload.playerToken.trim().slice(0, 64)
            : randomUUID();

        // Check if player token is rejoining an existing seat that is NOT currently occupied by another live socket
        const existingIndex = room.players.findIndex((p) => p?.token === token);
        if (existingIndex !== -1) {
          const existing = room.players[existingIndex]!;
          const otherLiveSocket =
            existing.connected &&
            existing.socketId !== null &&
            existing.socketId !== socket.id &&
            this.io.sockets.sockets.has(existing.socketId);

          if (otherLiveSocket) {
            // Token collision from another live tab (e.g. duplicated tab): issue a fresh token so this tab takes the open seat instead of hijacking Seat 1
            token = randomUUID();
          } else {
            this.detachSocketFromRoom(socket, false);
            if (payload?.playerName) {
              existing.name = sanitizeName(payload.playerName, existing.name);
            }
            existing.socketId = socket.id;
            existing.connected = true;
            if (room.cleanupTimer) {
              clearTimeout(room.cleanupTimer);
              room.cleanupTimer = null;
            }
            this.socketToSession.set(socket.id, {
              code,
              token,
              seat: existing.seat,
            });
            socket.join(`room:${code}`);
            this.broadcastRoom(room);
            if (typeof cb === 'function')
              cb({
                ok: true,
                room: this.buildRoomView(room, existing.seat),
                assignedToken: token,
              });
            return;
          }
        }

        // Otherwise assign open seat
        const openIndex = room.players.findIndex((p) => p === null);
        if (openIndex === -1) {
          if (typeof cb === 'function')
            cb({ ok: false, error: `Table ${code} already has 2 players.` });
          return;
        }

        const seat: 1 | 2 = openIndex === 0 ? 1 : 2;
        const name = sanitizeName(payload?.playerName, `Player ${seat}`);
        const newPlayer: InternalPlayer = {
          seat,
          token,
          socketId: socket.id,
          name,
          connected: true,
          ready: seat === 1,
          isHost: seat === 1,
        };

        if (room.cleanupTimer) {
          clearTimeout(room.cleanupTimer);
          room.cleanupTimer = null;
        }

        this.detachSocketFromRoom(socket, false);
        room.players[openIndex] = newPlayer;
        this.socketToSession.set(socket.id, { code, token, seat });
        socket.join(`room:${code}`);
        this.addSystemMessage(room, `${name} pulled up a folding chair.`);

        this.broadcastRoom(room);
        if (typeof cb === 'function')
          cb({
            ok: true,
            room: this.buildRoomView(room, seat),
            assignedToken: token,
          });
      }
    );

    socket.on(
      'room:reconnect',
      (
        payload: { code?: string; playerToken?: string },
        cb?: (res: { ok: boolean; room?: RoomView; error?: string }) => void
      ) => {
        const code = sanitizeCode(payload?.code);
        const token =
          typeof payload?.playerToken === 'string'
            ? payload.playerToken.trim()
            : '';
        const room = this.rooms.get(code);
        if (!room || !token) {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Session expired.' });
          return;
        }

        const player = room.players.find((p) => p?.token === token);
        if (!player) {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Seat no longer reserved.' });
          return;
        }

        const otherLiveSocket =
          player.connected &&
          player.socketId !== null &&
          player.socketId !== socket.id &&
          this.io.sockets.sockets.has(player.socketId);
        if (otherLiveSocket) {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Seat active in another tab.' });
          return;
        }

        if (room.cleanupTimer) {
          clearTimeout(room.cleanupTimer);
          room.cleanupTimer = null;
        }

        this.detachSocketFromRoom(socket, false);
        player.socketId = socket.id;
        player.connected = true;
        this.socketToSession.set(socket.id, {
          code,
          token,
          seat: player.seat,
        });
        socket.join(`room:${code}`);

        this.broadcastRoom(room);
        if (typeof cb === 'function')
          cb({ ok: true, room: this.buildRoomView(room, player.seat) });
      }
    );

    socket.on('room:leave', (cb?: () => void) => {
      this.detachSocketFromRoom(socket, true);
      if (typeof cb === 'function') cb();
    });

    socket.on(
      'lobby:selectGame',
      (
        payload: { gameId?: GameId },
        cb?: (res: { ok: boolean; error?: string }) => void
      ) => {
        const ctx = this.getRoomContext(socket);
        if (!ctx) return;
        const { room, player } = ctx;
        if (!player.isHost || room.status !== 'LOBBY') {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Only the host can change the game.' });
          return;
        }
        const game = getGameById(payload?.gameId ?? 'war');
        if (game.status !== 'available') {
          if (typeof cb === 'function')
            cb({
              ok: false,
              error: `${game.name} isn't baked yet! Pick War or Egyptian Ratscrew.`,
            });
          return;
        }
        room.selectedGameId = game.id;
        this.addSystemMessage(room, `${player.name} picked ${game.name}!`);
        this.broadcastRoom(room);
        if (typeof cb === 'function') cb({ ok: true });
      }
    );

    socket.on(
      'lobby:updateWarConfig',
      (payload: Partial<WarConfig>) => {
        const ctx = this.getRoomContext(socket);
        if (!ctx) return;
        const { room, player } = ctx;
        if (!player.isHost || room.status !== 'LOBBY') return;

        if (
          payload.deckMode === 'standard' ||
          payload.deckMode === 'brisk'
        ) {
          room.warConfig.deckMode = payload.deckMode;
        }
        if (payload.warBurnCount === 3 || payload.warBurnCount === 1) {
          room.warConfig.warBurnCount = payload.warBurnCount;
        }
        this.broadcastRoom(room);
      }
    );

    socket.on(
      'lobby:updateErsConfig',
      (payload: Partial<ErsConfig>) => {
        const ctx = this.getRoomContext(socket);
        if (!ctx) return;
        const { room, player } = ctx;
        if (!player.isHost || room.status !== 'LOBBY') return;

        if (typeof payload.tens === 'boolean') {
          room.ersConfig.tens = payload.tens;
        }
        if (typeof payload.marriage === 'boolean') {
          room.ersConfig.marriage = payload.marriage;
        }
        if (payload.burnCount === 1 || payload.burnCount === 2) {
          room.ersConfig.burnCount = payload.burnCount;
        }
        this.broadcastRoom(room);
      }
    );

    socket.on('lobby:toggleVisibility', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (!player.isHost || room.status !== 'LOBBY') return;
      room.visibility = room.visibility === 'public' ? 'private' : 'public';
      this.broadcastRoom(room);
    });

    socket.on('lobby:toggleReady', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.status !== 'LOBBY') return;
      player.ready = !player.ready;
      this.broadcastRoom(room);
    });

    socket.on(
      'lobby:startGame',
      (cb?: (res: { ok: boolean; error?: string }) => void) => {
        const ctx = this.getRoomContext(socket);
        if (!ctx) return;
        const { room, player } = ctx;
        if (!player.isHost) {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Only the table host can deal the cards.' });
          return;
        }
        const p1 = room.players[0];
        const p2 = room.players[1];
        if (!p1 || !p2) {
          if (typeof cb === 'function')
            cb({ ok: false, error: 'Need a second victim—er, friend—at the table first!' });
          return;
        }
        if (!p2.ready || !p1.ready) {
          if (typeof cb === 'function')
            cb({
              ok: false,
              error: 'Both players must hit Ready before dealing.',
            });
          return;
        }
        if (
          room.selectedGameId !== 'war' &&
          room.selectedGameId !== 'egyptian-ratscrew'
        ) {
          if (typeof cb === 'function')
            cb({
              ok: false,
              error: 'Pick War or Egyptian Ratscrew to play right now!',
            });
          return;
        }

        if (room.revealTimer) {
          clearTimeout(room.revealTimer);
          room.revealTimer = null;
        }
        room.status = 'PLAYING';
        if (room.selectedGameId === 'war') {
          room.warEngine = createWarMatch(room.warConfig);
          room.ersEngine = null;
          this.addSystemMessage(
            room,
            `Dealt a chaotic game of War (${room.warConfig.deckMode === 'brisk' ? 'Brisk 26-Card' : 'Full 52-Card'})!`
          );
        } else {
          room.ersEngine = createErsMatch(room.ersConfig);
          room.warEngine = null;
          this.addSystemMessage(
            room,
            'Dealt Egyptian Ratscrew! Fingers on the slap button!'
          );
        }
        this.broadcastRoom(room);
        if (typeof cb === 'function') cb({ ok: true });
      }
    );

    socket.on('war:flip', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.status !== 'PLAYING' || !room.warEngine) return;
      const p1 = room.players[0];
      const p2 = room.players[1];
      if (!p1 || !p2) return;

      const result = commitWarFlip(
        room.warEngine,
        player.seat,
        p1.name,
        p2.name
      );
      if (!result.changed) return;

      this.broadcastRoom(room);

      if (result.needsRevealTimer) {
        if (room.revealTimer) {
          clearTimeout(room.revealTimer);
        }
        const delayMs =
          room.warEngine.roundWinnerSeat === 'tie' ? 1400 : 1500;
        room.revealTimer = setTimeout(() => {
          room.revealTimer = null;
          if (!room.warEngine || room.status !== 'PLAYING') return;
          const latestP1 = room.players[0];
          const latestP2 = room.players[1];
          if (!latestP1 || !latestP2) return;
          const advanced = advanceAfterWarReveal(
            room.warEngine,
            latestP1.name,
            latestP2.name
          );
          if (advanced) {
            this.broadcastRoom(room);
          }
        }, delayMs);
      }
    });

    socket.on('war:rematchVote', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (
        room.status !== 'PLAYING' ||
        !room.warEngine ||
        room.warEngine.phase !== 'GAME_OVER'
      ) {
        return;
      }

      room.warEngine.rematchVotes[player.seat] =
        !room.warEngine.rematchVotes[player.seat];

      if (
        room.warEngine.rematchVotes[1] &&
        room.warEngine.rematchVotes[2]
      ) {
        if (room.revealTimer) {
          clearTimeout(room.revealTimer);
          room.revealTimer = null;
        }
        room.warEngine = createWarMatch(room.warConfig);
        this.addSystemMessage(room, 'Run it back! Fresh War deck dealt!');
      }
      this.broadcastRoom(room);
    });

    socket.on('ers:play', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.status !== 'PLAYING' || !room.ersEngine) return;
      const p1 = room.players[0];
      const p2 = room.players[1];
      if (!p1 || !p2) return;

      const result = playErsCard(
        room.ersEngine,
        player.seat,
        p1.name,
        p2.name
      );
      if (!result.changed) return;

      this.broadcastRoom(room);

      if (result.scheduleChallengeCollect || result.scheduleEmptyDeckWin) {
        if (room.revealTimer) {
          clearTimeout(room.revealTimer);
        }
        const delayMs = result.scheduleChallengeCollect ? 1400 : 1800;
        room.revealTimer = setTimeout(() => {
          room.revealTimer = null;
          if (!room.ersEngine || room.status !== 'PLAYING') return;
          const latestP1 = room.players[0];
          const latestP2 = room.players[1];
          if (!latestP1 || !latestP2) return;

          const updated = result.scheduleChallengeCollect
            ? collectErsChallengePile(
                room.ersEngine,
                latestP1.name,
                latestP2.name
              )
            : resolveEmptyDeckTimeout(
                room.ersEngine,
                latestP1.name,
                latestP2.name
              );
          if (updated) {
            this.broadcastRoom(room);
          }
        }, delayMs);
      }
    });

    socket.on('ers:slap', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.status !== 'PLAYING' || !room.ersEngine) return;
      const p1 = room.players[0];
      const p2 = room.players[1];
      if (!p1 || !p2) return;

      const result = slapErsPile(
        room.ersEngine,
        player.seat,
        p1.name,
        p2.name
      );
      if (!result.changed) return;

      if (result.clearTimers && room.revealTimer) {
        clearTimeout(room.revealTimer);
        room.revealTimer = null;
      }

      this.broadcastRoom(room);
    });

    socket.on('ers:rematchVote', () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (
        room.status !== 'PLAYING' ||
        !room.ersEngine ||
        room.ersEngine.phase !== 'GAME_OVER'
      ) {
        return;
      }

      room.ersEngine.rematchVotes[player.seat] =
        !room.ersEngine.rematchVotes[player.seat];

      if (
        room.ersEngine.rematchVotes[1] &&
        room.ersEngine.rematchVotes[2]
      ) {
        if (room.revealTimer) {
          clearTimeout(room.revealTimer);
          room.revealTimer = null;
        }
        room.ersEngine = createErsMatch(room.ersConfig);
        this.addSystemMessage(room, 'Run it back! Fresh Ratscrew deck dealt!');
      }
      this.broadcastRoom(room);
    });

    const handleReturnToLobby = () => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (room.revealTimer) {
        clearTimeout(room.revealTimer);
        room.revealTimer = null;
      }
      room.status = 'LOBBY';
      room.warEngine = null;
      room.ersEngine = null;
      if (room.players[0]) room.players[0].ready = true;
      if (room.players[1]) room.players[1].ready = false;
      this.addSystemMessage(
        room,
        `${player.name} dragged everyone back to the lobby.`
      );
      this.broadcastRoom(room);
    };

    socket.on('war:returnToLobby', handleReturnToLobby);
    socket.on('ers:returnToLobby', handleReturnToLobby);

    socket.on('room:chat', (payload: { text?: string }) => {
      const ctx = this.getRoomContext(socket);
      if (!ctx) return;
      const { room, player } = ctx;
      if (typeof payload?.text !== 'string') return;
      const text = payload.text.trim().slice(0, 240);
      if (!text) return;

      room.chat.push({
        id: randomUUID(),
        senderSeat: player.seat,
        senderName: player.name,
        text,
        timestamp: Date.now(),
      });
      if (room.chat.length > 50) {
        room.chat = room.chat.slice(-50);
      }
      this.broadcastRoom(room);
    });

    socket.on('disconnect', () => {
      this.detachSocketFromRoom(socket, false);
    });
  }

  private getRoomContext(socket: Socket): {
    room: InternalRoom;
    player: InternalPlayer;
  } | null {
    const session = this.socketToSession.get(socket.id);
    if (!session) return null;
    const room = this.rooms.get(session.code);
    if (!room) return null;
    const player = room.players.find((p) => p?.token === session.token);
    if (!player) return null;
    return { room, player };
  }

  private detachSocketFromRoom(socket: Socket, explicitLeave: boolean): void {
    const session = this.socketToSession.get(socket.id);
    if (!session) return;
    this.socketToSession.delete(socket.id);
    socket.leave(`room:${session.code}`);

    const room = this.rooms.get(session.code);
    if (!room) return;

    const index = room.players.findIndex((p) => p?.token === session.token);
    if (index === -1) return;
    const player = room.players[index]!;

    if (explicitLeave) {
      const leavingName = player.name;
      room.players[index] = null;

      // If seat 1 left and seat 2 remains, shift/promote seat 2 to seat 1 host when in lobby, or keep seat 2 as host
      if (room.status === 'PLAYING') {
        if (room.revealTimer) {
          clearTimeout(room.revealTimer);
          room.revealTimer = null;
        }
        room.status = 'LOBBY';
        room.warEngine = null;
        room.ersEngine = null;
      }

      if (index === 0 && room.players[1]) {
        const remaining = room.players[1];
        remaining.seat = 1;
        remaining.isHost = true;
        remaining.ready = true;
        room.players[0] = remaining;
        room.players[1] = null;
        if (remaining.socketId) {
          this.socketToSession.set(remaining.socketId, {
            code: room.code,
            token: remaining.token,
            seat: 1,
          });
        }
        this.addSystemMessage(
          room,
          `${leavingName} chickened out! ${remaining.name} is boss now.`
        );
      } else {
        this.addSystemMessage(room, `${leavingName} bounced from the table.`);
      }

      const anyRemaining = room.players.some((p) => p !== null);
      if (!anyRemaining) {
        this.clearRoomTimers(room);
        this.rooms.delete(room.code);
        this.broadcastPublicTables();
        return;
      }

      this.broadcastRoom(room);
      return;
    }

    // Accidental disconnect: keep seat reserved for reconnection
    if (player.socketId === socket.id) {
      player.connected = false;
      player.socketId = null;
      this.broadcastRoom(room);
      this.scheduleEmptyRoomCleanup(room);
    }
  }
}
