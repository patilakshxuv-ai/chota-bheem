import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { X, Gift, Check, Sparkles, Flame } from 'lucide-react';

interface DailyRewardsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const DailyRewardsModal: React.FC<DailyRewardsModalProps> = ({ isOpen, onClose }) => {
  const { user, claimDailyReward } = useAuth();
  const [claimStatus, setClaimStatus] = useState<string | null>(null);

  if (!isOpen) return null;

  const today = new Date().toISOString().split('T')[0];
  const alreadyClaimed = user.lastDailyClaim === today;

  const handleClaim = () => {
    const res = claimDailyReward();
    if (res) {
      setClaimStatus(`Claimed ${res.coins} 🪙 and ${res.gems} 💎! Streak: Day ${res.streak}!`);
      confetti({ particleCount: 140, spread: 80 });
    } else {
      setClaimStatus('Already claimed today! Return tomorrow for your next reward!');
    }
  };

  const days = [
    { day: 1, coins: 100, gems: 2, icon: '🍬' },
    { day: 2, coins: 200, gems: 2, icon: '🪙' },
    { day: 3, coins: 300, gems: 4, icon: '🏏' },
    { day: 4, coins: 400, gems: 4, icon: '🏹' },
    { day: 5, coins: 500, gems: 6, icon: '⚔️' },
    { day: 6, coins: 600, gems: 8, icon: '👑' },
    { day: 7, coins: 1000, gems: 20, icon: '🏺', jackpot: true },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-gradient-to-b from-amber-400 to-orange-500 rounded-3xl border-4 border-slate-950 p-6 max-w-xl w-full shadow-2xl cartoon-card relative">
        {/* Close Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 w-9 h-9 bg-slate-950 text-white rounded-xl border-2 border-amber-300 flex items-center justify-center cartoon-btn"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-amber-200 border-3 border-slate-950 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-2 shadow animate-bounce">
            🎁
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-950 uppercase tracking-tight">
            7-Day Daily Login Rewards
          </h3>
          <p className="text-xs text-slate-900 font-bold">
            Log in daily to stack consecutive day streaks and claim the Day 7 Royal Treasure!
          </p>
        </div>

        {/* Status Toast */}
        {claimStatus && (
          <div className="mb-4 p-3 bg-slate-950 text-amber-300 rounded-xl text-center text-xs font-black border border-amber-400">
            {claimStatus}
          </div>
        )}

        {/* 7 Day Grid */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-2 mb-6">
          {days.map((item) => {
            const isCompleted = item.day <= user.dailyStreak && (alreadyClaimed || item.day < user.dailyStreak);
            const isCurrent = item.day === user.dailyStreak && !alreadyClaimed;

            return (
              <div
                key={item.day}
                className={`relative p-2 rounded-2xl border-3 border-slate-950 flex flex-col items-center justify-between text-center transition-all ${
                  item.jackpot
                    ? 'col-span-2 sm:col-span-1 bg-gradient-to-b from-red-500 to-amber-500 text-white'
                    : isCurrent
                    ? 'bg-amber-300 scale-105 ring-4 ring-white shadow-lg'
                    : isCompleted
                    ? 'bg-emerald-200 text-slate-800'
                    : 'bg-white/80 text-slate-900'
                }`}
              >
                {isCompleted && (
                  <div className="absolute top-1 right-1 bg-emerald-600 text-white rounded-full p-0.5">
                    <Check className="w-3 h-3" />
                  </div>
                )}

                <span className="text-[10px] font-black uppercase">Day {item.day}</span>
                <span className="text-2xl my-1">{item.icon}</span>
                <span className="text-[11px] font-black leading-tight">+{item.coins} 🪙</span>
                {item.gems > 0 && (
                  <span className="text-[10px] font-black text-blue-900">+{item.gems} 💎</span>
                )}
              </div>
            );
          })}
        </div>

        {/* Claim Action */}
        <button
          onClick={handleClaim}
          disabled={alreadyClaimed}
          className={`w-full py-3.5 rounded-2xl border-4 border-slate-950 font-black text-base cartoon-btn shadow-xl flex items-center justify-center gap-2 ${
            alreadyClaimed
              ? 'bg-slate-300 text-slate-600 cursor-not-allowed border-slate-400'
              : 'bg-slate-950 hover:bg-slate-900 text-amber-300 animate-pulse'
          }`}
        >
          {alreadyClaimed ? (
            'ALREADY CLAIMED TODAY! RETURN TOMORROW ⏰'
          ) : (
            <>
              <Sparkles className="w-5 h-5 text-amber-400" /> CLAIM TODAY’S REWARD (+{100 * user.dailyStreak} 🪙)
            </>
          )}
        </button>
      </div>
    </div>
  );
};

export default DailyRewardsModal;
