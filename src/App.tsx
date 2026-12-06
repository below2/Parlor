import { useEffect, useRef, useState } from 'react';
import { Archive04View } from './components/Archive04View.tsx';
import { CrazyEightsView } from './components/CrazyEightsView.tsx';
import { DurakView } from './components/DurakView.tsx';
import { ErsTableView } from './components/ErsTableView.tsx';
import { FuckTheDealerView } from './components/FuckTheDealerView.tsx';
import { GinRummyView } from './components/GinRummyView.tsx';
import { GoFishView } from './components/GoFishView.tsx';
import { GolfView } from './components/GolfView.tsx';
import { HomeView } from './components/HomeView.tsx';
import { IrishPokerView } from './components/IrishPokerView.tsx';
import { KingsCupView } from './components/KingsCupView.tsx';
import { LobbyView } from './components/LobbyView.tsx';
import { OldMaidView } from './components/OldMaidView.tsx';
import { RideTheBusView } from './components/RideTheBusView.tsx';
import { RulesModal } from './components/RulesModal.tsx';
import { RummyView } from './components/RummyView.tsx';
import { ShitheadView } from './components/ShitheadView.tsx';
import { SlapjackView } from './components/SlapjackView.tsx';
import { SpitView } from './components/SpitView.tsx';
import { TermsModal } from './components/TermsModal.tsx';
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
    sendGameAction,
    voteGameRematch,
    returnToLobby,
    sendChat,
  } = useParlorSocket();

  const [initialInviteCode, setInitialInviteCode] = useState(() =>
    getInviteCodeFromUrl()
  );
  const [archiveOpen, setArchiveOpen] = useState(
    () => getInviteCodeFromUrl() === '040404'
  );
  const [termsOpen, setTermsOpen] = useState(false);
  const [rulesGameId, setRulesGameId] = useState<GameId | null>(null);
  const nameInputRef = useRef<HTMLInputElement | null>(null);
  const initialName = getSavedPlayerName();

  useEffect(() => {
    console.info(
      '[parlor] lobby sync active. (unit 040404 sealed — do not route public tables)'
    );
  }, []);

  const handleJoinRoom = async (
    code: string,
    name: string
  ): Promise<boolean> => {
    const normalized = code.trim().toUpperCase();
    if (normalized === '040404') {
      clearError();
      setArchiveOpen(true);
      if (typeof window !== 'undefined') {
        const url = new URL(window.location.href);
        url.searchParams.set('room', '040404');
        window.history.replaceState({}, '', url.toString());
      }
      return true;
    }
    return joinRoom(code, name);
  };

  const handleExitArchive = () => {
    setArchiveOpen(false);
    setInitialInviteCode('');
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.get('room')?.toUpperCase() === '040404') {
        url.searchParams.delete('room');
        window.history.replaceState({}, '', url.toString());
      }
    }
  };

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

  if (room === null && archiveOpen) {
    return <Archive04View onExit={handleExitArchive} />;
  }

  const renderPlayingView = () => {
    if (!room) return null;
    const commonProps = {
      room,
      onAction: sendGameAction,
      onVoteRematch: voteGameRematch,
      onReturnToLobby: returnToLobby,
      onSendChat: sendChat,
      onOpenRules: () => setRulesGameId(room.selectedGameId),
    };

    switch (room.selectedGameId) {
      case 'egyptian-ratscrew':
        return (
          <ErsTableView
            room={room}
            onPlayCard={playErsCard}
            onSlap={slapErsPile}
            onVoteRematch={voteErsRematch}
            onReturnToLobby={returnToLobby}
            onSendChat={sendChat}
            onOpenRules={() => setRulesGameId('egyptian-ratscrew')}
          />
        );
      case 'crazy-eights':
        return <CrazyEightsView {...commonProps} />;
      case 'go-fish':
        return <GoFishView {...commonProps} />;
      case 'shithead':
        return <ShitheadView {...commonProps} />;
      case 'durak':
        return <DurakView {...commonProps} />;
      case 'slapjack':
        return <SlapjackView {...commonProps} />;
      case 'old-maid':
        return <OldMaidView {...commonProps} />;
      case 'gin-rummy':
        return <GinRummyView {...commonProps} />;
      case 'rummy':
        return <RummyView {...commonProps} />;
      case 'golf':
        return <GolfView {...commonProps} />;
      case 'spit':
        return <SpitView {...commonProps} />;
      case 'ride-the-bus':
        return <RideTheBusView {...commonProps} />;
      case 'kings-cup':
        return <KingsCupView {...commonProps} />;
      case 'fuck-the-dealer':
        return <FuckTheDealerView {...commonProps} />;
      case 'irish-poker':
        return <IrishPokerView {...commonProps} />;
      case 'war':
      default:
        return (
          <WarTableView
            room={room}
            onFlip={flipWarCard}
            onVoteRematch={voteWarRematch}
            onReturnToLobby={returnToLobby}
            onSendChat={sendChat}
            onOpenRules={() => setRulesGameId('war')}
          />
        );
    }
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
          onJoinRoom={handleJoinRoom}
          onOpenRules={(gameId) => setRulesGameId(gameId)}
          onOpenTerms={() => setTermsOpen(true)}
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
      ) : (
        renderPlayingView()
      )}

      <RulesModal
        open={rulesGameId !== null}
        gameId={rulesGameId ?? 'war'}
        onClose={() => setRulesGameId(null)}
      />

      <TermsModal open={termsOpen} onClose={() => setTermsOpen(false)} />
    </div>
  );
}
