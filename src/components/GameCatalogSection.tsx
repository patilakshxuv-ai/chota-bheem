import React from 'react';
import { GAMES } from '../data/gameData';
import { GameType } from '../types';
import soundManager from '../audio/SoundEffectsManager';
import { Play, Users, Sparkles, Clock, Flame } from 'lucide-react';

interface GameCatalogSectionProps {
  onPlayGame: (gameType: GameType) => void;
  onOpenMultiplayer: (gameType: GameType) => void;
}

export const GameCatalogSection: React.FC<GameCatalogSectionProps> = ({
  onPlayGame,
  onOpenMultiplayer,
}) => {
  return (
    <section className="w-full py-12 px-4 max-w-7xl mx-auto">
      <div className="flex flex-col md:flex-row items-center justify-between mb-8 gap-4">
        <div>
          <span className="text-xs font-black text-amber-600 bg-amber-100 border-2 border-slate-950 px-4 py-1 rounded-full uppercase tracking-widest inline-block mb-2 shadow-sm">
            All 7 Action-Packed Games
          </span>
          <h2 className="text-3xl sm:text-5xl font-black text-slate-950 uppercase tracking-tight cartoon-text-stroke text-amber-400">
            POPULAR <span className="text-white">GAMES</span>
          </h2>
          <p className="text-slate-700 font-bold text-sm">
            Play solo for high scores or battle friends in real-time rooms with live synchronization!
          </p>
        </div>

        <div className="flex items-center gap-2 bg-amber-100 px-4 py-2 rounded-2xl border-3 border-slate-950 shadow-sm text-xs font-black text-slate-900">
          <Sparkles className="w-4 h-4 text-amber-600" />
          <span>7 / 7 Fully Playable & Synchronized</span>
        </div>
      </div>

      {/* Grid of 7 Playable Games */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {GAMES.map((game) => (
          <div
            key={game.id}
            className="group relative bg-white rounded-3xl border-4 border-slate-950 shadow-xl overflow-hidden cartoon-card flex flex-col justify-between"
          >
            {/* Card Header Banner */}
            <div className={`p-5 bg-gradient-to-r ${game.bgGradient} text-white border-b-4 border-slate-950 relative`}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-3xl p-2 bg-slate-950/40 rounded-2xl border border-white/20 shadow-inner group-hover:scale-110 transition-transform">
                  {game.icon}
                </span>
                <span className="bg-slate-950 text-amber-300 font-black text-[10px] px-2.5 py-1 rounded-full border border-amber-300 shadow uppercase">
                  {game.badge}
                </span>
              </div>

              <h3 className="text-2xl font-black text-white tracking-tight leading-none mb-0.5">
                {game.title}
              </h3>
              <span className="text-xs font-bold text-amber-100 block">
                {game.hindiTitle} • {game.category}
              </span>
            </div>

            {/* Card Body */}
            <div className="p-5 flex-1 flex flex-col justify-between">
              <p className="text-xs text-slate-700 font-bold mb-4 line-clamp-3">
                {game.description}
              </p>

              {/* Game Meta Pills */}
              <div className="flex items-center justify-between text-[11px] font-black text-slate-600 bg-amber-50 p-2.5 rounded-xl border border-slate-200 mb-4">
                <span className="flex items-center gap-1">
                  <Users className="w-3.5 h-3.5 text-orange-600" /> Max {game.maxPlayers}P
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-blue-600" /> {game.playTime}
                </span>
                <span className="flex items-center gap-1 text-emerald-700">
                  <Flame className="w-3.5 h-3.5 text-red-500" /> {game.difficulty}
                </span>
              </div>

              {/* Play Buttons */}
              <div className="flex gap-2.5">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onPlayGame(game.id);
                  }}
                  className="flex-1 py-3 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs rounded-xl border-3 border-slate-950 cartoon-btn flex items-center justify-center gap-1.5 shadow"
                >
                  <Play className="w-4 h-4 fill-slate-950" /> PLAY NOW
                </button>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onOpenMultiplayer(game.id);
                  }}
                  className="px-4 py-3 bg-slate-950 hover:bg-slate-900 text-amber-300 font-black text-xs rounded-xl border-3 border-amber-300 cartoon-btn flex items-center justify-center gap-1 shadow"
                >
                  <Users className="w-4 h-4 text-emerald-400" /> ROOM
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

export default GameCatalogSection;
