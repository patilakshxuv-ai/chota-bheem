import React, { useState } from 'react';
import { MOCK_LEADERBOARD_DATA } from '../data/gameData';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import { Trophy, Medal, Flame, Crown, Users, Calendar } from 'lucide-react';

export const LeaderboardSection: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'global' | 'weekly' | 'daily' | 'friends'>('global');

  // Inject current user into leaderboard
  const enrichedLeaderboard = [
    ...MOCK_LEADERBOARD_DATA,
    {
      id: user.id,
      rank: 4,
      playerName: user.displayName + ' (You)',
      characterId: user.selectedCharacterId,
      avatarColor: '#FF6B00',
      title: user.rankTitle,
      score: user.xp,
      victories: user.victories,
      matches: user.matchesPlayed,
      winPercentage: user.winRate,
      xp: user.xp,
      isCurrentPlayer: true,
    }
  ].sort((a, b) => b.score - a.score).map((entry, idx) => ({ ...entry, rank: idx + 1 }));

  return (
    <section className="w-full py-12 px-4 max-w-7xl mx-auto">
      <div className="text-center mb-8">
        <span className="text-xs font-black text-amber-600 bg-amber-100 border-2 border-slate-950 px-4 py-1 rounded-full uppercase tracking-widest inline-block mb-2 shadow-sm">
          Hall of Fame
        </span>
        <h2 className="text-3xl sm:text-5xl font-black text-slate-950 uppercase tracking-tight cartoon-text-stroke text-amber-400">
          DESI <span className="text-white">LEADERBOARD</span>
        </h2>
        <p className="text-slate-700 font-bold max-w-lg mx-auto text-sm">
          Compete in multiplayer battles and claim your spot among the legendary champions of Anandpur!
        </p>
      </div>

      {/* Tabs */}
      <div className="flex justify-center mb-8">
        <div className="inline-flex bg-amber-100 p-1.5 rounded-2xl border-4 border-slate-950 shadow-md">
          {[
            { id: 'global', label: 'All-Time Global', icon: Trophy },
            { id: 'weekly', label: 'Weekly Cup', icon: Flame },
            { id: 'daily', label: 'Daily Rush', icon: Calendar },
            { id: 'friends', label: 'Friends Circle', icon: Users },
          ].map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  soundManager.playClick();
                  setActiveTab(tab.id as any);
                }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl font-black text-xs sm:text-sm cartoon-btn ${
                  isActive
                    ? 'bg-amber-400 text-slate-950 border-2 border-slate-950 shadow'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Podium Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8 items-end max-w-4xl mx-auto">
        {/* #2 Rank Silver */}
        {enrichedLeaderboard[1] && (
          <div className="bg-gradient-to-b from-slate-200 to-slate-400 p-5 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl text-center order-2 sm:order-1 h-56 flex flex-col justify-between">
            <div className="w-10 h-10 bg-slate-300 border-2 border-slate-950 rounded-full mx-auto flex items-center justify-center font-black text-slate-900 text-lg shadow">
              2
            </div>
            <div>
              <div className="text-3xl mb-1">🥈</div>
              <h4 className="font-black text-slate-950 text-base truncate">
                {enrichedLeaderboard[1].playerName}
              </h4>
              <span className="text-xs font-bold text-slate-700 block">
                {enrichedLeaderboard[1].title}
              </span>
            </div>
            <div className="bg-slate-100 p-2 rounded-xl border border-slate-950 text-xs font-black text-slate-900">
              {enrichedLeaderboard[1].victories} Wins • {enrichedLeaderboard[1].score} XP
            </div>
          </div>
        )}

        {/* #1 Rank Gold Crown */}
        {enrichedLeaderboard[0] && (
          <div className="bg-gradient-to-b from-amber-300 via-amber-400 to-orange-400 p-6 rounded-3xl border-4 border-slate-950 cartoon-card shadow-2xl text-center order-1 sm:order-2 h-68 flex flex-col justify-between ring-4 ring-amber-400">
            <div className="w-12 h-12 bg-amber-200 border-3 border-slate-950 rounded-full mx-auto flex items-center justify-center font-black text-slate-950 text-xl shadow">
              👑
            </div>
            <div>
              <div className="text-4xl mb-1 animate-bounce">🏆</div>
              <h3 className="font-black text-slate-950 text-lg uppercase truncate">
                {enrichedLeaderboard[0].playerName}
              </h3>
              <span className="text-xs font-black text-orange-950 uppercase block">
                {enrichedLeaderboard[0].title}
              </span>
            </div>
            <div className="bg-amber-100 p-2.5 rounded-xl border-2 border-slate-950 text-sm font-black text-slate-950 shadow-inner">
              {enrichedLeaderboard[0].victories} Wins • {enrichedLeaderboard[0].score} XP
            </div>
          </div>
        )}

        {/* #3 Rank Bronze */}
        {enrichedLeaderboard[2] && (
          <div className="bg-gradient-to-b from-amber-600 to-amber-800 p-5 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl text-center text-white order-3 sm:order-3 h-52 flex flex-col justify-between">
            <div className="w-10 h-10 bg-amber-700 border-2 border-slate-950 rounded-full mx-auto flex items-center justify-center font-black text-white text-lg shadow">
              3
            </div>
            <div>
              <div className="text-3xl mb-1">🥉</div>
              <h4 className="font-black text-white text-base truncate">
                {enrichedLeaderboard[2].playerName}
              </h4>
              <span className="text-xs font-bold text-amber-200 block">
                {enrichedLeaderboard[2].title}
              </span>
            </div>
            <div className="bg-amber-900/60 p-2 rounded-xl border border-amber-950 text-xs font-black text-amber-200">
              {enrichedLeaderboard[2].victories} Wins • {enrichedLeaderboard[2].score} XP
            </div>
          </div>
        )}
      </div>

      {/* Leaderboard Table */}
      <div className="max-w-4xl mx-auto bg-white rounded-3xl border-4 border-slate-950 shadow-2xl overflow-hidden cartoon-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-amber-400 border-b-4 border-slate-950 text-slate-950 text-xs font-black uppercase tracking-wider">
                <th className="py-3 px-4">Rank</th>
                <th className="py-3 px-4">Player</th>
                <th className="py-3 px-4 text-center">Title</th>
                <th className="py-3 px-4 text-center">Wins</th>
                <th className="py-3 px-4 text-center">Win %</th>
                <th className="py-3 px-4 text-right">Total XP</th>
              </tr>
            </thead>
            <tbody className="divide-y-2 divide-slate-200 text-sm font-bold text-slate-800">
              {enrichedLeaderboard.slice(0, 10).map((player) => (
                <tr
                  key={player.id}
                  className={`hover:bg-amber-50 transition-colors ${
                    player.isCurrentPlayer ? 'bg-amber-100 font-black ring-2 ring-amber-500' : ''
                  }`}
                >
                  <td className="py-3 px-4 font-black">
                    <span className={`inline-flex items-center justify-center w-7 h-7 rounded-full text-xs ${
                      player.rank === 1 ? 'bg-amber-400 text-slate-950 border border-slate-950 font-black' :
                      player.rank === 2 ? 'bg-slate-300 text-slate-900 border border-slate-950 font-black' :
                      player.rank === 3 ? 'bg-amber-700 text-white font-black' : 'text-slate-600'
                    }`}>
                      #{player.rank}
                    </span>
                  </td>
                  <td className="py-3 px-4 flex items-center gap-2">
                    <div
                      className="w-7 h-7 rounded-lg border border-slate-950 flex items-center justify-center text-xs"
                      style={{ backgroundColor: player.avatarColor }}
                    >
                      🦁
                    </div>
                    <span>{player.playerName}</span>
                  </td>
                  <td className="py-3 px-4 text-center text-xs text-slate-600">
                    {player.title}
                  </td>
                  <td className="py-3 px-4 text-center font-black text-emerald-600">
                    {player.victories}
                  </td>
                  <td className="py-3 px-4 text-center text-xs">
                    {player.winPercentage}%
                  </td>
                  <td className="py-3 px-4 text-right font-black text-amber-600">
                    {player.score.toLocaleString()} XP
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
};

export default LeaderboardSection;
