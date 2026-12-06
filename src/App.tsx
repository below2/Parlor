import { useRef, useState } from 'react';
import { ErsTableView } from './components/ErsTableView.tsx';
import { HomeView } from './components/HomeView.tsx';
import { LobbyView } from './components/LobbyView.tsx';
import { RulesModal } from './components/RulesModal.tsx';
import { TopBar } from './components/TopBar.tsx';
import { WarTableView } from './components/WarTableView.tsx';
import {
  getInviteCodeFromUrl,
  getSavedPlayerName,
  useParlorSocket,
} from './hooks/useParlorSocket.ts';
import type { GameId } from './shared/types.ts';

export default function App() {
  const {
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
    returnToLobby,
    sendChat,
  } = useParlorSocket();

  const [rulesGameId, setRulesGameId] = useState<GameId | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const initialInviteCode = getInviteCodeFromUrl();
  const initialName = getSavedPlayerName();

  const handleNavigateSection = (sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleTopBarPrimaryAction = () => {
    if (room) {
      leaveRoom();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => nameInputRef.current?.focus(), 180);
  };

  return (
    <div className="min-h-screen bg-[#FFF9DB] text-[#18181B]">
      <TopBar
        inRoom={room !== null}
        onNavigateSection={handleNavigateSection}
        onOpenRules={() => setRulesGameId(room?.selectedGameId ?? 'war')}
        onPrimaryAction={handleTopBarPrimaryAction}
      />

      {room === null ? (
        <HomeView
          connected={connected}
          initialName={initialName}
          initialInviteCode={initialInviteCode}
          publicTables={publicTables}
          busy={busy}
          errorMsg={errorMsg}
          onClearError={clearError}
          onCreateRoom={createRoom}
          onJoinRoom={joinRoom}
          onOpenRules={(gameId) => setRulesGameId(gameId)}
          nameInputRef={nameInputRef}
        />
      ) : room.status === 'LOBBY' ? (
        <LobbyView
          room={room}
          errorMsg={errorMsg}
          onClearError={clearError}
          onSelectGame={selectGame}
          onUpdateWarConfig={updateWarConfig}
          onUpdateErsConfig={updateErsConfig}
          onToggleVisibility={toggleVisibility}
          onToggleReady={toggleReady}
          onStartGame={startGame}
          onSendChat={sendChat}
          onOpenRules={(gameId) => setRulesGameId(gameId)}
        />
      ) : room.selectedGameId === 'egyptian-ratscrew' ? (
        <ErsTableView
          room={room}
          onPlayCard={playErsCard}
          onSlap={slapErsPile}
          onVoteRematch={voteErsRematch}
          onReturnToLobby={returnToLobby}
          onSendChat={sendChat}
          onOpenRules={() => setRulesGameId('egyptian-ratscrew')}
        />
      ) : (
        <WarTableView
          room={room}
          onFlip={flipWarCard}
          onVoteRematch={voteWarRematch}
          onReturnToLobby={returnToLobby}
          onSendChat={sendChat}
          onOpenRules={() => setRulesGameId('war')}
        />
      )}

      <RulesModal
        open={rulesGameId !== null}
        gameId={rulesGameId ?? 'war'}
        onClose={() => setRulesGameId(null)}
      />
    </div>
  );
}
