import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import { Volume2, VolumeX, Music, Trophy, ShoppingBag, Gift, ShieldAlert, User, LogIn, Menu, X } from 'lucide-react';

interface NavbarProps {
  onOpenProfile: () => void;
  onOpenDaily: () => void;
  onOpenShop: () => void;
  onOpenAdmin: () => void;
  onOpenAuth: () => void;
  onGoHome: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenProfile,
  onOpenDaily,
  onOpenShop,
  onOpenAdmin,
  onOpenAuth,
  onGoHome,
}) => {
  const { user, isLoggedIn } = useAuth();
  const [isMuted, setIsMuted] = useState(soundManager.getMuted());
  const [isMusicOn, setIsMusicOn] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const toggleSound = () => {
    const next = !isMuted;
    soundManager.setMuted(next);
    setIsMuted(next);
  };

  const toggleMusic = () => {
    const playing = soundManager.toggleBGM();
    setIsMusicOn(playing);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-amber-500/95 backdrop-blur-md border-b-4 border-slate-900 shadow-lg px-4 py-2.5">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        {/* Brand Logo */}
        <div
          onClick={() => {
            soundManager.playClick();
            onGoHome();
          }}
          className="flex items-center gap-2 cursor-pointer group select-none"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-amber-400 to-orange-600 border-2 border-slate-950 shadow-md flex items-center justify-center text-2xl group-hover:rotate-12 transition-transform">
            🍬
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-950 tracking-tight leading-none cartoon-text-stroke text-amber-300">
              TOON<span className="text-white">MELA</span>
            </h1>
            <span className="text-[10px] font-black text-amber-950 uppercase tracking-widest block -mt-0.5">
              Desi Cartoon Arena
            </span>
          </div>
        </div>

        {/* Currency & Rewards Bar */}
        <div className="hidden md:flex items-center gap-3">
          {/* Sikke (Coins) */}
          <div className="flex items-center gap-1.5 bg-amber-100 border-2 border-slate-900 px-3 py-1 rounded-xl shadow-sm">
            <span className="text-base">🪙</span>
            <span className="text-sm font-black text-slate-900">{user.coins.toLocaleString()}</span>
          </div>

          {/* Neelam (Gems) */}
          <div className="flex items-center gap-1.5 bg-blue-100 border-2 border-slate-900 px-3 py-1 rounded-xl shadow-sm">
            <span className="text-base">💎</span>
            <span className="text-sm font-black text-slate-900">{user.gems}</span>
          </div>

          {/* Daily Reward Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenDaily();
            }}
            className="flex items-center gap-1 bg-gradient-to-r from-red-500 to-pink-500 text-white font-black px-3 py-1 rounded-xl cartoon-btn text-xs animate-pulse"
          >
            <Gift className="w-3.5 h-3.5" /> Daily Gift
          </button>

          {/* Shop */}
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
            }}
            className="flex items-center gap-1 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-3 py-1 rounded-xl cartoon-btn text-xs"
          >
            <ShoppingBag className="w-3.5 h-3.5" /> Toon Bazaar
          </button>
        </div>

        {/* Audio Controls & Profile */}
        <div className="flex items-center gap-2">
          {/* Background Music Toggle */}
          <button
            onClick={toggleMusic}
            title={isMusicOn ? 'Mute Desi BGM' : 'Play Desi Folk BGM'}
            className={`w-9 h-9 rounded-xl border-2 border-slate-900 flex items-center justify-center cartoon-btn ${
              isMusicOn ? 'bg-emerald-400 text-slate-950 animate-wiggle' : 'bg-amber-200 text-slate-700'
            }`}
          >
            <Music className="w-4 h-4" />
          </button>

          {/* SFX Sound Toggle */}
          <button
            onClick={toggleSound}
            title={isMuted ? 'Unmute SFX' : 'Mute SFX'}
            className="w-9 h-9 rounded-xl border-2 border-slate-900 bg-amber-200 text-slate-900 flex items-center justify-center cartoon-btn"
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {/* Admin Panel Button */}
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenAdmin();
            }}
            title="Admin Dashboard"
            className="w-9 h-9 rounded-xl border-2 border-slate-900 bg-slate-800 text-amber-400 flex items-center justify-center cartoon-btn"
          >
            <ShieldAlert className="w-4 h-4" />
          </button>

          {/* User Profile / Login */}
          <button
            onClick={() => {
              soundManager.playClick();
              if (isLoggedIn) {
                onOpenProfile();
              } else {
                onOpenAuth();
              }
            }}
            className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white font-black px-3.5 py-1.5 rounded-xl border-2 border-slate-900 cartoon-btn text-xs"
          >
            <div className="w-5 h-5 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center text-[10px] font-black">
              {user.displayName.charAt(0)}
            </div>
            <span className="hidden sm:inline max-w-[90px] truncate">{user.displayName}</span>
            <span className="bg-amber-500 text-slate-950 px-1 rounded text-[10px] font-black">
              Lvl {user.level}
            </span>
          </button>

          {/* Mobile menu trigger */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden w-9 h-9 rounded-xl border-2 border-slate-900 bg-amber-300 text-slate-900 flex items-center justify-center"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden mt-2 pt-2 border-t border-amber-600/40 flex flex-wrap items-center justify-around gap-2 animate-fade-in pb-1">
          <div className="flex items-center gap-1 bg-amber-100 border border-slate-900 px-2.5 py-1 rounded-lg text-xs font-black">
            🪙 {user.coins}
          </div>
          <div className="flex items-center gap-1 bg-blue-100 border border-slate-900 px-2.5 py-1 rounded-lg text-xs font-black">
            💎 {user.gems}
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenDaily();
              setMobileMenuOpen(false);
            }}
            className="bg-red-500 text-white font-black px-3 py-1 rounded-lg text-xs cartoon-btn"
          >
            🎁 Daily
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenShop();
              setMobileMenuOpen(false);
            }}
            className="bg-emerald-500 text-slate-950 font-black px-3 py-1 rounded-lg text-xs cartoon-btn"
          >
            🛍️ Bazaar
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
