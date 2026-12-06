import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import type {
  GameId,
  PublicTableSummary,
  RoomView,
  RoomVisibility,
  WarConfig,
} from '../shared/types.ts';

const TOKEN_STORAGE_KEY = 'parlor_player_token';
const NAME_STORAGE_KEY = 'parlor_player_name';
const ROOM_STORAGE_KEY = 'parlor_active_room';

function generateClientToken(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function setTabToken(token: string): void {
  try {
    sessionStorage.setItem(TOKEN_STORAGE_KEY, token);
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined') {
    window.name = `parlor_tab:${token}`;
  }
}

function getOrCreatePlayerToken(): { token: string; isSameTabReload: boolean } {
  try {
    const existing = sessionStorage.getItem(TOKEN_STORAGE_KEY);
    const matchesTabName =
      typeof window !== 'undefined' &&
      Boolean(existing && window.name === `parlor_tab:${existing}`);

    if (existing && matchesTabName) {
      return { token: existing, isSameTabReload: true };
    }

    // Either a brand-new tab or a duplicated tab (whose window.name was reset by the browser)
    const generated = generateClientToken();
    sessionStorage.removeItem(ROOM_STORAGE_KEY);
    setTabToken(generated);
    return { token: generated, isSameTabReload: false };
  } catch {
    const generated = generateClientToken();
    return { token: generated, isSameTabReload: false };
  }
}

export function getSavedPlayerName(): string {
  try {
    return sessionStorage.getItem(NAME_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function savePlayerName(name: string): void {
  try {
    sessionStorage.setItem(NAME_STORAGE_KEY, name);
  } catch {
    // ignore storage errors
  }
}

export function getInviteCodeFromUrl(): string {
  if (typeof window === 'undefined') return '';
  const params = new URLSearchParams(window.location.search);
  const raw = params.get('room') || '';
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
}

function syncRoomUrl(code: string | null): void {
  if (typeof window === 'undefined') return;
  const url = new URL(window.location.href);
  if (code) {
    url.searchParams.set('room', code);
  } else {
    url.searchParams.delete('room');
  }
  window.history.replaceState({}, '', url.toString());
}

export function useParlorSocket() {
  const socketRef = useRef<Socket | null>(null);
  const initIdentityRef = useRef<{ token: string; isSameTabReload: boolean } | null>(
    null
  );
  if (!initIdentityRef.current) {
    initIdentityRef.current = getOrCreatePlayerToken();
  }
  const playerTokenRef = useRef<string>(initIdentityRef.current.token);
  const allowAutoReconnectRef = useRef<boolean>(
    initIdentityRef.current.isSameTabReload
  );

  const [connected, setConnected] = useState(false);
  const [room, setRoom] = useState<RoomView | null>(null);
  const [publicTables, setPublicTables] = useState<PublicTableSummary[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Extra cross-tab guard: if another open tab already owns this token, rotate immediately
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const channel = new BroadcastChannel('parlor_tab_guard');
    const tabInstanceId = generateClientToken();

    channel.onmessage = (event) => {
      const msg = event.data as
        | { type: 'ping'; token: string; sender: string }
        | { type: 'pong'; token: string; sender: string }
        | undefined;
      if (!msg || msg.sender === tabInstanceId) return;

      if (msg.type === 'ping' && msg.token === playerTokenRef.current) {
        channel.postMessage({
          type: 'pong',
          token: playerTokenRef.current,
          sender: tabInstanceId,
        });
      } else if (
        msg.type === 'pong' &&
        msg.token === playerTokenRef.current
      ) {
        const fresh = generateClientToken();
        playerTokenRef.current = fresh;
        allowAutoReconnectRef.current = false;
        setTabToken(fresh);
        try {
          sessionStorage.removeItem(ROOM_STORAGE_KEY);
        } catch {
          // ignore
        }
      }
    };

    channel.postMessage({
      type: 'ping',
      token: playerTokenRef.current,
      sender: tabInstanceId,
    });

    return () => channel.close();
  }, []);

  useEffect(() => {
    const socket = io({
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 12,
      reconnectionDelay: 800,
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      // Only attempt session recovery on a true same-tab reload (not duplicated tabs or fresh invite links)
      if (!allowAutoReconnectRef.current) return;
      try {
        const savedRoom = sessionStorage.getItem(ROOM_STORAGE_KEY);
        const urlInvite = getInviteCodeFromUrl();
        if (savedRoom && (!urlInvite || urlInvite === savedRoom)) {
          socket.emit(
            'room:reconnect',
            { code: savedRoom, playerToken: playerTokenRef.current },
            (res: { ok: boolean; room?: RoomView }) => {
              if (res?.ok && res.room) {
                setRoom(res.room);
                syncRoomUrl(res.room.code);
              } else {
                sessionStorage.removeItem(ROOM_STORAGE_KEY);
              }
            }
          );
        }
      } catch {
        // ignore
      }
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.on('directory:tables', (tables: PublicTableSummary[]) => {
      setPublicTables(tables);
    });

    socket.on('room:state', (nextRoom: RoomView) => {
      setRoom(nextRoom);
      allowAutoReconnectRef.current = true;
      try {
        sessionStorage.setItem(ROOM_STORAGE_KEY, nextRoom.code);
      } catch {
        // ignore
      }
      syncRoomUrl(nextRoom.code);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, []);

  const clearError = useCallback(() => setErrorMsg(null), []);

  const createRoom = useCallback(
    (
      playerName: string,
      visibility: RoomVisibility,
      initialGameId?: GameId
    ): Promise<boolean> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket) {
          setErrorMsg('Connection is still initializing. Please try again.');
          resolve(false);
          return;
        }
        setBusy(true);
        setErrorMsg(null);
        savePlayerName(playerName);
        socket.emit(
          'room:create',
          {
            playerName,
            playerToken: playerTokenRef.current,
            visibility,
            initialGameId,
          },
          (res: {
            ok: boolean;
            room?: RoomView;
            assignedToken?: string;
            error?: string;
          }) => {
            setBusy(false);
            if (res?.ok && res.room) {
              if (res.assignedToken) {
                playerTokenRef.current = res.assignedToken;
                setTabToken(res.assignedToken);
              }
              allowAutoReconnectRef.current = true;
              setRoom(res.room);
              try {
                sessionStorage.setItem(ROOM_STORAGE_KEY, res.room.code);
              } catch {
                // ignore
              }
              syncRoomUrl(res.room.code);
              resolve(true);
            } else {
              setErrorMsg(res?.error || 'Could not create table.');
              resolve(false);
            }
          }
        );
      });
    },
    []
  );

  const joinRoom = useCallback(
    (code: string, playerName: string): Promise<boolean> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket) {
          setErrorMsg('Connection is still initializing. Please try again.');
          resolve(false);
          return;
        }
        setBusy(true);
        setErrorMsg(null);
        savePlayerName(playerName);
        socket.emit(
          'room:join',
          {
            code,
            playerName,
            playerToken: playerTokenRef.current,
          },
          (res: {
            ok: boolean;
            room?: RoomView;
            assignedToken?: string;
            error?: string;
          }) => {
            setBusy(false);
            if (res?.ok && res.room) {
              if (res.assignedToken) {
                playerTokenRef.current = res.assignedToken;
                setTabToken(res.assignedToken);
              }
              allowAutoReconnectRef.current = true;
              setRoom(res.room);
              try {
                sessionStorage.setItem(ROOM_STORAGE_KEY, res.room.code);
              } catch {
                // ignore
              }
              syncRoomUrl(res.room.code);
              resolve(true);
            } else {
              setErrorMsg(res?.error || 'Could not join table.');
              resolve(false);
            }
          }
        );
      });
    },
    []
  );

  const leaveRoom = useCallback(() => {
    const socket = socketRef.current;
    try {
      sessionStorage.removeItem(ROOM_STORAGE_KEY);
    } catch {
      // ignore
    }
    syncRoomUrl(null);
    setRoom(null);
    setErrorMsg(null);
    if (socket) {
      socket.emit('room:leave');
    }
  }, []);

  const selectGame = useCallback((gameId: GameId) => {
    const socket = socketRef.current;
    if (!socket) return;
    socket.emit(
      'lobby:selectGame',
      { gameId },
      (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) {
          setErrorMsg(res.error);
        }
      }
    );
  }, []);

  const updateWarConfig = useCallback((config: Partial<WarConfig>) => {
    socketRef.current?.emit('lobby:updateWarConfig', config);
  }, []);

  const updateErsConfig = useCallback(
    (config: { tens?: boolean; marriage?: boolean; burnCount?: 1 | 2 }) => {
      socketRef.current?.emit('lobby:updateErsConfig', config);
    },
    []
  );

  const toggleVisibility = useCallback(() => {
    socketRef.current?.emit('lobby:toggleVisibility');
  }, []);

  const toggleReady = useCallback(() => {
    socketRef.current?.emit('lobby:toggleReady');
  }, []);

  const startGame = useCallback(() => {
    const socket = socketRef.current;
    if (!socket) return;
    setErrorMsg(null);
    socket.emit(
      'lobby:startGame',
      (res: { ok: boolean; error?: string }) => {
        if (!res?.ok && res?.error) {
          setErrorMsg(res.error);
        }
      }
    );
  }, []);

  const flipWarCard = useCallback(() => {
    socketRef.current?.emit('war:flip');
  }, []);

  const voteWarRematch = useCallback(() => {
    socketRef.current?.emit('war:rematchVote');
  }, []);

  const playErsCard = useCallback(() => {
    socketRef.current?.emit('ers:play');
  }, []);

  const slapErsPile = useCallback(() => {
    socketRef.current?.emit('ers:slap');
  }, []);

  const voteErsRematch = useCallback(() => {
    socketRef.current?.emit('ers:rematchVote');
  }, []);

  const returnToLobby = useCallback(() => {
    socketRef.current?.emit('game:returnToLobby');
  }, []);

  const sendGameAction = useCallback((action: string, payload?: unknown) => {
    socketRef.current?.emit('game:action', { action, payload });
  }, []);

  const voteGameRematch = useCallback(() => {
    socketRef.current?.emit('game:rematchVote');
  }, []);

  const sendChat = useCallback((text: string) => {
    socketRef.current?.emit('room:chat', { text });
  }, []);

  return {
    connected,
    room,
    publicTables,
    errorMsg,
    busy,
    clearError,
    createRoom,
    joinRoom,
    leaveRoom,
    selectGame,
    updateWarConfig,
    updateErsConfig,
    toggleVisibility,
    toggleReady,
    startGame,
    flipWarCard,
    voteWarRematch,
    playErsCard,
    slapErsPile,
    voteErsRematch,
    sendGameAction,
    voteGameRematch,
    returnToLobby,
    sendChat,
  };
}
