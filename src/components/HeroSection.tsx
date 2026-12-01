import React from 'react';
import { GameType } from '../types';
import soundManager from '../audio/SoundEffectsManager';
import { Play, Users, Swords, Sparkles, Flame, Shield, ArrowRight } from 'lucide-react';

interface HeroSectionProps {
  onSelectGame: (gameType: GameType) => void;
  onOpenMultiplayer: (gameType?: GameType) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onSelectGame, onOpenMultiplayer }) => {
  return (
    <section className="relative w-full overflow-hidden pt-6 pb-12 px-4">
      {/* Decorative Floating Indian Cartoon Props in Background */}
      <div className="absolute top-8 left-6 text-4xl animate-float opacity-30 select-none pointer-events-none">
        🍬
      </div>
      <div className="absolute top-16 right-10 text-4xl animate-float opacity-30 select-none pointer-events-none delay-300">
        🏏
      </div>
      <div className="absolute bottom-6 left-1/4 text-3xl animate-wiggle opacity-20 select-none pointer-events-none">
        🦚
      </div>
      <div className="absolute top-1/2 right-4 text-4xl animate-float opacity-25 select-none pointer-events-none delay-700">
        🏺
      </div>

      <div className="max-w-7xl mx-auto">
        <div className="relative rounded-3xl bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 border-4 border-slate-950 p-6 sm:p-10 shadow-2xl overflow-hidden cartoon-card">
          {/* Subtle Halftone Pattern Overlay */}
          <div className="absolute inset-0 bg-mela-pattern opacity-15 pointer-events-none"></div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Content Column */}
            <div className="lg:col-span-7 text-center lg:text-left">
              {/* Online Live Badge */}
              <div className="inline-flex items-center gap-2 bg-slate-950/80 backdrop-blur-md text-amber-300 px-4 py-1.5 rounded-full border-2 border-amber-400 text-xs font-black mb-4 shadow">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
                <span>OVER 1,480 DESI PLAYERS BATTLING RIGHT NOW</span>
              </div>

              <h1 className="text-4xl sm:text-6xl font-black text-white tracking-tight leading-none mb-3 cartoon-text-stroke">
                ANANDPUR KI <br />
                <span className="text-amber-300">MAHA DANGAL!</span>
              </h1>

              <p className="text-white font-bold text-base sm:text-lg max-w-xl mx-auto lg:mx-0 drop-shadow mb-6 text-amber-100">
                Join Veer, Tara, Gajraj, and Chotu in India’s most colorful multiplayer gaming universe! Sprint for golden motichoor laddoos, smash sixers in gully cricket, and battle friends in real-time rooms!
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onOpenMultiplayer('laddoo-dash');
                  }}
                  className="px-7 py-3.5 bg-slate-950 hover:bg-slate-900 text-amber-300 hover:text-white font-black text-base rounded-2xl border-4 border-amber-300 cartoon-btn flex items-center gap-2 shadow-xl"
                >
                  <Users className="w-5 h-5 text-emerald-400" /> MULTIPLAYER ROOMS
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onSelectGame('laddoo-dash');
                  }}
                  className="px-7 py-3.5 bg-amber-300 hover:bg-amber-200 text-slate-950 font-black text-base rounded-2xl border-4 border-slate-950 cartoon-btn flex items-center gap-2 shadow-xl"
                >
                  <Play className="w-5 h-5 fill-slate-950" /> PLAY LADDOO DASH
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onSelectGame('village-cricket');
                  }}
                  className="px-5 py-3.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-base rounded-2xl border-4 border-slate-950 cartoon-btn flex items-center gap-2 shadow-xl"
                >
                  🏏 GULLY CRICKET
                </button>
              </div>

              {/* Quick Perks */}
              <div className="flex items-center justify-center lg:justify-start gap-4 mt-6 text-xs font-black text-amber-950">
                <span className="flex items-center gap-1">✨ 100% Free to Play</span>
                <span>•</span>
                <span className="flex items-center gap-1">⚡ Instant Matchmaking</span>
                <span>•</span>
                <span className="flex items-center gap-1">📱 Mobile Friendly</span>
              </div>
            </div>

            {/* Right Character Mascot Showcase Card */}
            <div className="lg:col-span-5 flex justify-center">
              <div className="relative w-72 sm:w-80 p-6 bg-gradient-to-b from-amber-300 to-amber-500 rounded-3xl border-4 border-slate-950 shadow-2xl cartoon-card text-center select-none">
                {/* Character Badge */}
                <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-red-600 text-white font-black text-xs px-4 py-1 rounded-full border-2 border-slate-950 shadow uppercase tracking-wider">
                  Featured Champion
                </div>

                {/* Animated Character Avatar SVG / Canvas */}
                <div className="w-40 h-40 mx-auto my-3 relative flex items-center justify-center">
                  <div className="w-36 h-36 rounded-full bg-gradient-to-tr from-orange-400 to-amber-200 border-4 border-slate-950 shadow-inner flex items-center justify-center text-7xl animate-float">
                    🦁
                  </div>
                  {/* Floating Laddoo */}
                  <div className="absolute bottom-2 right-2 w-12 h-12 rounded-full bg-amber-400 border-2 border-slate-950 flex items-center justify-center text-2xl shadow animate-bounce">
                    🍬
                  </div>
                </div>

                <h3 className="text-2xl font-black text-slate-950 uppercase tracking-tight">
                  Veer (वीर)
                </h3>
                <span className="text-xs font-black text-orange-950 uppercase tracking-widest block mb-2">
                  The Golden Laddoo Champion
                </span>

                <p className="text-xs text-slate-900 font-bold italic mb-4">
                  "Garama-garam laddoo ho toh jeet pakki hai!"
                </p>

                {/* Stat meters */}
                <div className="space-y-1.5 text-left bg-amber-200/80 p-3 rounded-2xl border-2 border-slate-950/20 text-xs font-black text-slate-900 mb-4">
                  <div className="flex justify-between items-center">
                    <span>Speed</span>
                    <span className="text-orange-700">8 / 10 ⚡</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span>Gada Power</span>
                    <span className="text-orange-700">9 / 10 💥</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onOpenMultiplayer('battle-arena');
                  }}
                  className="w-full py-2.5 bg-slate-950 hover:bg-slate-900 text-amber-300 font-black rounded-xl cartoon-btn text-xs flex items-center justify-center gap-1.5"
                >
                  <Swords className="w-4 h-4" /> BATTLE IN ARENA
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
