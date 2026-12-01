import React, { useState } from 'react';
import { GameType, GameRoom } from './types';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import GameCatalogSection from './components/GameCatalogSection';
import CharacterShowcase from './components/CharacterShowcase';
import LeaderboardSection from './components/LeaderboardSection';
import MultiplayerLobby from './components/MultiplayerLobby';
import DailyRewardsModal from './components/DailyRewardsModal';
import ProfileModal from './components/ProfileModal';
import CosmeticShop from './components/CosmeticShop';
import AdminDashboard from './components/AdminDashboard';
import AuthModal from './components/AuthModal';
import AdSenseBanner from './components/AdSenseBanner';
import Footer from './components/Footer';

// Games
import LaddooDashGame from './games/LaddooDash/LaddooDashGame';
import VillageCricketGame from './games/VillageCricket/VillageCricketGame';
import JungleAdventureGame from './games/JungleAdventure/JungleAdventureGame';
import BattleArenaGame from './games/BattleArena/BattleArenaGame';
import TreasureHuntGame from './games/TreasureHunt/TreasureHuntGame';
import DholpurRacingGame from './games/DholpurRacing/DholpurRacingGame';
import ForestEscapeGame from './games/ForestEscape/ForestEscapeGame';

export const MainApp: React.FC = () => {
  // Navigation State
  const [currentView, setCurrentView] = useState<'home' | 'game' | 'multiplayer-lobby'>('home');
  const [activeGameType, setActiveGameType] = useState<GameType | null>(null);
  const [activeRoom, setActiveRoom] = useState<GameRoom | null>(null);

  // Modals
  const [dailyModalOpen, setDailyModalOpen] = useState(false);
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [shopModalOpen, setShopModalOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const handlePlaySoloGame = (gameType: GameType) => {
    setActiveGameType(gameType);
    setActiveRoom(null);
    setCurrentView('game');
  };

  const handleOpenMultiplayer = (gameType: GameType = 'laddoo-dash') => {
    setActiveGameType(gameType);
    setCurrentView('multiplayer-lobby');
  };

  const handleStartMultiplayerMatch = (room: GameRoom) => {
    setActiveRoom(room);
    setActiveGameType(room.gameType);
    setCurrentView('game');
  };

  const handleExitGame = () => {
    setActiveGameType(null);
    setActiveRoom(null);
    setCurrentView('home');
  };

  return (
    <div className="min-h-screen bg-mela-pattern flex flex-col font-sans">
      {/* Top Navbar */}
      <Navbar
        onOpenProfile={() => setProfileModalOpen(true)}
        onOpenDaily={() => setDailyModalOpen(true)}
        onOpenShop={() => setShopModalOpen(true)}
        onOpenAdmin={() => setAdminModalOpen(true)}
        onOpenAuth={() => setAuthModalOpen(true)}
        onGoHome={handleExitGame}
      />

      {/* Main Content Area */}
      <main className="flex-1 w-full flex flex-col">
        {currentView === 'home' && (
          <>
            <HeroSection
              onSelectGame={handlePlaySoloGame}
              onOpenMultiplayer={handleOpenMultiplayer}
            />

            {/* Rewarded Video Card */}
            <div className="max-w-7xl mx-auto w-full px-4">
              <AdSenseBanner slotType="rewarded-video-card" />
            </div>

            {/* 7 Playable Games Catalog */}
            <GameCatalogSection
              onPlayGame={handlePlaySoloGame}
              onOpenMultiplayer={handleOpenMultiplayer}
            />

            {/* Character Showcase */}
            <CharacterShowcase />

            {/* Global & Friends Leaderboards */}
            <LeaderboardSection />

            {/* Horizontal AdSense Banner */}
            <div className="max-w-7xl mx-auto w-full px-4">
              <AdSenseBanner slotType="horizontal-leaderboard" />
            </div>
          </>
        )}

        {currentView === 'multiplayer-lobby' && (
          <MultiplayerLobby
            initialGameType={activeGameType || 'laddoo-dash'}
            onStartGame={handleStartMultiplayerMatch}
            onBack={handleExitGame}
          />
        )}

        {currentView === 'game' && activeGameType && (
          <div className="flex-1 flex flex-col items-center justify-center p-2 sm:p-4 animate-fade-in">
            {activeGameType === 'laddoo-dash' && (
              <LaddooDashGame
                room={activeRoom}
                isSolo={!activeRoom}
                onExit={handleExitGame}
              />
            )}
            {activeGameType === 'village-cricket' && (
              <VillageCricketGame
                room={activeRoom}
                isSolo={!activeRoom}
                onExit={handleExitGame}
              />
            )}
            {activeGameType === 'jungle-adventure' && (
              <JungleAdventureGame
                room={activeRoom}
                isSolo={!activeRoom}
                onExit={handleExitGame}
              />
            )}
            {activeGameType === 'battle-arena' && (
              <BattleArenaGame
                room={activeRoom}
                isSolo={!activeRoom}
                onExit={handleExitGame}
              />
            )}
            {activeGameType === 'treasure-hunt' && (
              <TreasureHuntGame
                onExit={handleExitGame}
              />
            )}
            {activeGameType === 'dholpur-racing' && (
              <DholpurRacingGame
                onExit={handleExitGame}
              />
            )}
            {activeGameType === 'forest-escape' && (
              <ForestEscapeGame
                onExit={handleExitGame}
              />
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      {currentView === 'home' && <Footer />}

      {/* Modals */}
      <DailyRewardsModal
        isOpen={dailyModalOpen}
        onClose={() => setDailyModalOpen(false)}
      />
      <ProfileModal
        isOpen={profileModalOpen}
        onClose={() => setProfileModalOpen(false)}
      />
      <CosmeticShop
        isOpen={shopModalOpen}
        onClose={() => setShopModalOpen(false)}
      />
      <AdminDashboard
        isOpen={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
      />
      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
      />
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <MainApp />
    </AuthProvider>
  );
};

export default App;
