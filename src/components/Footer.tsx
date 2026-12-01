import React from 'react';
import soundManager from '../audio/SoundEffectsManager';
import { Heart, ShieldCheck, Sparkles } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="w-full bg-slate-950 text-white border-t-4 border-amber-500 pt-12 pb-8 px-4 mt-16 select-none">
      <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-8 mb-8">
        {/* Brand & Lore */}
        <div className="md:col-span-5">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-400 to-orange-600 flex items-center justify-center text-xl shadow">
              🍬
            </div>
            <h2 className="text-2xl font-black text-amber-400 cartoon-text-stroke">
              TOON<span className="text-white">MELA</span>
            </h2>
          </div>
          <p className="text-xs text-slate-400 font-medium leading-relaxed mb-4 max-w-sm">
            Step into the magical realm of Anandpur, Sundarvan, and King Vikramaditya’s ancient ruins! An original Indian cartoon multiplayer adventure celebrating courage, laughter, and true friendship.
          </p>
          <div className="flex items-center gap-2 text-xs font-black text-emerald-400">
            <ShieldCheck className="w-4 h-4" /> 100% Ethical Gaming • Kid-Safe • No Forced Ads
          </div>
        </div>

        {/* Playable Games Quick Links */}
        <div className="md:col-span-4">
          <h4 className="text-sm font-black text-amber-300 uppercase mb-3">
            Playable Mini-Games
          </h4>
          <ul className="space-y-1.5 text-xs font-bold text-slate-300">
            <li>🍬 Laddoo Dash (Multiplayer Sprint)</li>
            <li>🏏 Village Cricket (1v1 Gully Tournament)</li>
            <li>🌴 Jungle Adventure (Sundarvan Runner)</li>
            <li>⚔️ Battle Arena (Royal Akhada Brawl)</li>
            <li>🏺 Treasure Hunt (Vikramaditya Maze)</li>
            <li>🏎️ Dholpur Racing (Kart Grand Prix)</li>
            <li>🔥 Forest Escape (Night Survival)</li>
          </ul>
        </div>

        {/* Platform Info */}
        <div className="md:col-span-3">
          <h4 className="text-sm font-black text-amber-300 uppercase mb-3">
            Multiplayer Tech
          </h4>
          <p className="text-xs text-slate-400 font-medium leading-relaxed mb-3">
            Engineered with React 19, TypeScript, Vite, Tailwind CSS, Node.js Socket.IO server-authoritative ticks, and procedural Web Audio API synthesis.
          </p>
          <div className="p-3 bg-slate-900 rounded-xl border border-slate-800 text-[11px] text-amber-400 font-mono">
            ⚡ 30Hz Server Tick Rate <br />
            🛡️ Anti-Cheat Sanitized
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 font-bold gap-2">
        <span>© 2026 ToonMela Arena. Inspired by Indian cartoon folklore. All rights reserved.</span>
        <span className="flex items-center gap-1 text-slate-400">
          Crafted with <Heart className="w-3.5 h-3.5 text-red-500 fill-red-500" /> for Indian Cartoon Fans
        </span>
      </div>
    </footer>
  );
};

export default Footer;
