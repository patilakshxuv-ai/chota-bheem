import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ACHIEVEMENTS } from '../data/gameData';
import soundManager from '../audio/SoundEffectsManager';
import { X, Trophy, Award, Users, UserPlus, Edit2, LogOut, Check } from 'lucide-react';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ isOpen, onClose }) => {
  const { user, updateProfileName, addFriend, logout } = useAuth();
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(user.displayName);
  const [friendInput, setFriendInput] = useState('');
  const [friendToast, setFriendToast] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSaveName = () => {
    updateProfileName(nameInput);
    setIsEditingName(false);
    soundManager.playClick();
  };

  const handleAddFriend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!friendInput.trim()) return;
    const ok = addFriend(friendInput.trim());
    if (ok) {
      setFriendToast(`Added ${friendInput.trim()} to your friends!`);
      setFriendInput('');
    } else {
      setFriendToast('Friend already added or invalid name!');
    }
    setTimeout(() => setFriendToast(null), 3000);
  };

  const progressPercent = Math.min(100, Math.round((user.xp / user.xpToNextLevel) * 100));

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-amber-100 rounded-3xl border-4 border-slate-950 p-6 max-w-2xl w-full shadow-2xl cartoon-card relative max-h-[90vh] overflow-y-auto no-scrollbar">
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

        {/* Profile Card Header */}
        <div className="flex flex-col sm:flex-row items-center gap-4 bg-gradient-to-r from-amber-400 to-orange-400 p-5 rounded-3xl border-4 border-slate-950 shadow-md mb-6">
          <div className="w-20 h-20 rounded-2xl bg-amber-200 border-3 border-slate-950 flex items-center justify-center text-4xl shadow-inner">
            🦁
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex items-center justify-center sm:justify-start gap-2 mb-1">
              {isEditingName ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    className="bg-white border-2 border-slate-950 rounded-lg px-2 py-0.5 text-sm font-black text-slate-900"
                  />
                  <button
                    onClick={handleSaveName}
                    className="bg-emerald-500 text-white px-2 py-0.5 rounded-lg text-xs font-black cartoon-btn"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <>
                  <h3 className="text-xl font-black text-slate-950 uppercase">{user.displayName}</h3>
                  <button
                    onClick={() => setIsEditingName(true)}
                    className="text-slate-800 hover:text-slate-950 p-1"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-black">
              <span className="bg-slate-950 text-amber-300 px-2.5 py-0.5 rounded-md border border-amber-400">
                {user.rankTitle}
              </span>
              <span className="bg-amber-200 text-slate-950 px-2.5 py-0.5 rounded-md border border-slate-950">
                Level {user.level}
              </span>
              <span className="text-slate-800 font-bold">
                @{user.username}
              </span>
            </div>

            {/* XP Progress Bar */}
            <div className="mt-3">
              <div className="flex justify-between text-[11px] font-black text-slate-900 mb-1">
                <span>XP Progress</span>
                <span>{user.xp} / {user.xpToNextLevel} XP</span>
              </div>
              <div className="w-full bg-slate-900/30 h-3 rounded-full overflow-hidden border border-slate-950/40">
                <div
                  className="h-full bg-gradient-to-r from-amber-300 to-emerald-400 rounded-full"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-white p-3 rounded-2xl border-3 border-slate-950 text-center shadow-sm">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Victories</span>
            <span className="text-2xl font-black text-emerald-600">{user.victories} 🏆</span>
          </div>
          <div className="bg-white p-3 rounded-2xl border-3 border-slate-950 text-center shadow-sm">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Matches</span>
            <span className="text-2xl font-black text-blue-600">{user.matchesPlayed} 🎮</span>
          </div>
          <div className="bg-white p-3 rounded-2xl border-3 border-slate-950 text-center shadow-sm">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Win Rate</span>
            <span className="text-2xl font-black text-purple-600">{user.winRate}% ⚡</span>
          </div>
          <div className="bg-white p-3 rounded-2xl border-3 border-slate-950 text-center shadow-sm">
            <span className="text-[10px] text-slate-500 font-bold uppercase block">Streak</span>
            <span className="text-2xl font-black text-orange-600">Day {user.dailyStreak} 🔥</span>
          </div>
        </div>

        {/* Achievements Showcase */}
        <div className="mb-6">
          <h4 className="text-sm font-black text-slate-950 uppercase mb-3 flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-600" /> Unlockable Achievements
          </h4>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {ACHIEVEMENTS.slice(0, 4).map((ach) => {
              const isUnlocked = user.achievements.includes(ach.id) || ach.unlocked;
              return (
                <div
                  key={ach.id}
                  className={`p-3 rounded-2xl border-3 border-slate-950 flex items-center gap-3 ${
                    isUnlocked ? 'bg-amber-200/90' : 'bg-white opacity-70'
                  }`}
                >
                  <div className="text-2xl">{ach.icon}</div>
                  <div className="flex-1">
                    <h5 className="font-black text-xs text-slate-950">{ach.title}</h5>
                    <p className="text-[10px] font-bold text-slate-600 leading-tight">{ach.description}</p>
                    <span className="text-[10px] font-black text-amber-800">
                      Reward: +{ach.rewardCoins} 🪙
                    </span>
                  </div>
                  {isUnlocked && (
                    <span className="text-xs bg-emerald-600 text-white font-black px-2 py-0.5 rounded-full">
                      DONE
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Friends List & Add Friend */}
        <div className="bg-white p-4 rounded-3xl border-3 border-slate-950 shadow-sm mb-6">
          <h4 className="text-sm font-black text-slate-950 uppercase mb-2 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-blue-600" /> Friends Circle ({user.friends.length})
          </h4>

          {friendToast && (
            <div className="text-xs font-black text-emerald-700 bg-emerald-100 p-2 rounded-xl mb-2 text-center">
              {friendToast}
            </div>
          )}

          <div className="flex flex-wrap gap-2 mb-3">
            {user.friends.map((friend, idx) => (
              <span
                key={idx}
                className="bg-amber-100 text-slate-900 border-2 border-slate-900 font-black text-xs px-3 py-1 rounded-xl shadow-xs"
              >
                🎮 {friend}
              </span>
            ))}
          </div>

          <form onSubmit={handleAddFriend} className="flex gap-2">
            <input
              type="text"
              value={friendInput}
              onChange={(e) => setFriendInput(e.target.value)}
              placeholder="Enter Friend Player Tag..."
              className="flex-1 bg-amber-50 border-2 border-slate-950 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-900 focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-black text-xs rounded-xl cartoon-btn flex items-center gap-1"
            >
              <UserPlus className="w-3.5 h-3.5" /> Add Friend
            </button>
          </form>
        </div>

        {/* Logout */}
        <div className="flex justify-end">
          <button
            onClick={() => {
              logout();
              onClose();
            }}
            className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-red-400 font-black text-xs rounded-xl cartoon-btn"
          >
            <LogOut className="w-4 h-4" /> Reset / Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProfileModal;
