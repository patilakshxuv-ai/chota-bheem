import React, { useState } from 'react';
import { Character } from '../types';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import { Shield, Zap, Sparkles, Lock, CheckCircle2, Volume2 } from 'lucide-react';

export const CharacterShowcase: React.FC = () => {
  const { characters, user, selectCharacter, unlockCharacter } = useAuth();
  const [selectedCharId, setSelectedCharId] = useState<string>(user.selectedCharacterId || 'veer');

  const activeChar = characters.find(c => c.id === selectedCharId) || characters[0];
  const isEquipped = user.selectedCharacterId === activeChar.id;

  const handleSelect = (charId: string) => {
    setSelectedCharId(charId);
    soundManager.playClick();
  };

  const handleEquip = () => {
    if (!activeChar.isUnlocked) {
      if (activeChar.costCoins && user.coins >= activeChar.costCoins) {
        unlockCharacter(activeChar.id, activeChar.costCoins);
      } else {
        soundManager.playHurt();
      }
      return;
    }
    selectCharacter(activeChar.id);
  };

  const playHeroVoice = () => {
    soundManager.playVictory();
  };

  return (
    <section className="w-full py-10 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-8">
        <span className="text-xs font-black text-amber-600 bg-amber-100 border-2 border-slate-900 px-4 py-1 rounded-full uppercase tracking-widest inline-block mb-2 shadow-sm">
          Original Indian Cartoon Heroes
        </span>
        <h2 className="text-3xl sm:text-5xl font-black text-slate-950 uppercase tracking-tight cartoon-text-stroke text-amber-400">
          CHOOSE YOUR <span className="text-white">HERO</span>
        </h2>
        <p className="text-slate-700 font-bold max-w-lg mx-auto text-sm">
          Every hero brings unique strengths to the arena: agility, raw gada power, lightning running speed, or ancient temple magic!
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Character Grid Selection */}
        <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-3.5">
          {characters.map((char) => {
            const isCurrent = char.id === selectedCharId;
            const isUserEquipped = char.id === user.selectedCharacterId;

            return (
              <div
                key={char.id}
                onClick={() => handleSelect(char.id)}
                className={`relative p-4 rounded-3xl border-4 border-slate-950 cursor-pointer transition-all cartoon-card ${
                  isCurrent
                    ? 'bg-gradient-to-b from-amber-300 to-orange-400 scale-105 shadow-xl ring-4 ring-amber-400'
                    : 'bg-amber-100 hover:bg-amber-200'
                }`}
              >
                {/* Equipped Badge */}
                {isUserEquipped && (
                  <div className="absolute -top-2 -right-2 bg-emerald-500 text-white p-1 rounded-full border-2 border-slate-950 shadow">
                    <CheckCircle2 className="w-4 h-4" />
                  </div>
                )}

                {/* Locked Badge */}
                {!char.isUnlocked && (
                  <div className="absolute top-2 left-2 bg-slate-900/80 text-amber-300 px-2 py-0.5 rounded-full border border-amber-400 text-[10px] font-black flex items-center gap-1">
                    <Lock className="w-3 h-3" /> {char.costCoins} 🪙
                  </div>
                )}

                {/* Emoji Avatar */}
                <div
                  className="w-16 h-16 rounded-2xl mx-auto mb-2 flex items-center justify-center text-3xl border-2 border-slate-950 shadow-md"
                  style={{ backgroundColor: char.avatarColor }}
                >
                  {char.emoji}
                </div>

                <h4 className="font-black text-slate-950 text-sm text-center truncate">
                  {char.name}
                </h4>
                <span className="text-[10px] font-black text-amber-900 uppercase block text-center truncate">
                  {char.role}
                </span>
              </div>
            );
          })}
        </div>

        {/* Right Column: Hero Spotlight Card */}
        <div className="lg:col-span-5 bg-gradient-to-b from-amber-400 via-orange-400 to-amber-500 rounded-3xl border-4 border-slate-950 p-6 shadow-2xl cartoon-card text-center">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-black uppercase bg-slate-950 text-amber-300 px-3 py-1 rounded-full border border-amber-300">
              Role: {activeChar.role}
            </span>
            <button
              onClick={playHeroVoice}
              title="Hear Hero Battle Cry"
              className="w-9 h-9 bg-amber-200 hover:bg-white rounded-xl border-2 border-slate-950 flex items-center justify-center cartoon-btn shadow"
            >
              <Volume2 className="w-4 h-4 text-slate-950" />
            </button>
          </div>

          {/* Big Mascot Circle */}
          <div
            className="w-28 h-28 mx-auto my-3 rounded-full border-4 border-slate-950 shadow-xl flex items-center justify-center text-6xl animate-float"
            style={{ backgroundColor: activeChar.avatarColor }}
          >
            {activeChar.emoji}
          </div>

          <h3 className="text-2xl font-black text-slate-950 tracking-tight">
            {activeChar.name}
          </h3>
          <span className="text-xs font-black text-amber-950 uppercase tracking-widest block mb-2">
            {activeChar.title}
          </span>

          <p className="text-xs font-bold text-slate-900 bg-white/40 p-2.5 rounded-2xl border border-slate-950/20 mb-4 italic">
            "{activeChar.quote}"
          </p>

          {/* Special Move Card */}
          <div className="bg-slate-950 text-white p-3 rounded-2xl border-2 border-amber-400 text-left mb-4 shadow-md">
            <div className="flex items-center gap-1.5 text-amber-300 text-xs font-black mb-1">
              <Zap className="w-4 h-4 text-amber-400" />
              <span>SPECIAL: {activeChar.specialMove}</span>
            </div>
            <p className="text-[11px] text-slate-300 leading-snug">
              {activeChar.specialDescription}
            </p>
          </div>

          {/* Stats Bars */}
          <div className="space-y-2 text-left bg-amber-200/80 p-3.5 rounded-2xl border-2 border-slate-950/20 text-xs font-black text-slate-900 mb-5">
            <div>
              <div className="flex justify-between mb-0.5">
                <span>Speed</span>
                <span className="text-orange-700">{activeChar.stats.speed} / 10</span>
              </div>
              <div className="w-full bg-slate-900/20 h-2.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-orange-600 rounded-full"
                  style={{ width: `${activeChar.stats.speed * 10}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-0.5">
                <span>Power</span>
                <span className="text-orange-700">{activeChar.stats.power} / 10</span>
              </div>
              <div className="w-full bg-slate-900/20 h-2.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-red-500 to-rose-600 rounded-full"
                  style={{ width: `${activeChar.stats.power * 10}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between mb-0.5">
                <span>Agility</span>
                <span className="text-orange-700">{activeChar.stats.agility} / 10</span>
              </div>
              <div className="w-full bg-slate-900/20 h-2.5 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-teal-600 rounded-full"
                  style={{ width: `${activeChar.stats.agility * 10}%` }}
                />
              </div>
            </div>
          </div>

          {/* Equip or Unlock Button */}
          <button
            onClick={handleEquip}
            disabled={isEquipped}
            className={`w-full py-3 rounded-2xl border-4 border-slate-950 font-black text-sm cartoon-btn shadow-xl flex items-center justify-center gap-2 ${
              isEquipped
                ? 'bg-slate-300 text-slate-600 cursor-not-allowed border-slate-400'
                : activeChar.isUnlocked
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
                : user.coins >= (activeChar.costCoins || 9999)
                ? 'bg-amber-300 hover:bg-amber-200 text-slate-950'
                : 'bg-red-400 text-white cursor-not-allowed'
            }`}
          >
            {isEquipped
              ? 'ACTIVE HERO IN USE ✅'
              : activeChar.isUnlocked
              ? 'SELECT AS MY HERO'
              : `UNLOCK WITH ${activeChar.costCoins} 🪙`}
          </button>
        </div>
      </div>
    </section>
  );
};

export default CharacterShowcase;
