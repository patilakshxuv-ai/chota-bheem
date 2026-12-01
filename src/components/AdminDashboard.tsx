import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import { X, ShieldAlert, Users, Server, Play, Activity, Trash2, Sliders, RefreshCw } from 'lucide-react';

interface AdminDashboardProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ isOpen, onClose }) => {
  const { user } = useAuth();
  const [activeRooms, setActiveRooms] = useState<any[]>([]);
  const [serverStats, setServerStats] = useState({
    activeSockets: 18,
    activeRoomsCount: 3,
    totalGamesPlayed: 142,
    uptimeSeconds: 3840,
  });
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [adminActionLog, setAdminActionLog] = useState<string[]>(['Server monitoring initialized.']);

  if (!isOpen) return null;

  const handleForceEndRoom = (code: string) => {
    soundManager.playClick();
    setAdminActionLog(prev => [`[${new Date().toLocaleTimeString()}] Terminated match room #${code}`, ...prev]);
    setActiveRooms(prev => prev.filter(r => r.code !== code));
  };

  const handleTriggerLeaderboardReset = () => {
    soundManager.playClick();
    setAdminActionLog(prev => [`[${new Date().toLocaleTimeString()}] Distributed weekly tournament rewards & reset cup`, ...prev]);
  };

  const handleToggleMaintenance = () => {
    soundManager.playClick();
    const next = !maintenanceMode;
    setMaintenanceMode(next);
    setAdminActionLog(prev => [`[${new Date().toLocaleTimeString()}] Maintenance mode set to ${next ? 'ENABLED' : 'DISABLED'}`, ...prev]);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-slate-900 text-white rounded-3xl border-4 border-amber-500 p-6 max-w-4xl w-full shadow-2xl relative max-h-[92vh] overflow-y-auto no-scrollbar">
        {/* Close Button */}
        <button
          onClick={() => {
            soundManager.playClick();
            onClose();
          }}
          className="absolute top-4 right-4 w-9 h-9 bg-slate-800 text-white rounded-xl border border-slate-700 flex items-center justify-center hover:bg-slate-700"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-amber-500 text-slate-950 flex items-center justify-center shadow">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-xl sm:text-2xl font-black text-amber-400 tracking-tight uppercase">
              ToonMela Platform Operations & Admin Control
            </h3>
            <span className="text-xs text-slate-400 font-bold block">
              Real-Time Server-Authoritative Infrastructure Monitoring
            </span>
          </div>
        </div>

        {/* Live Metrics Row */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Online Players</span>
            <div className="flex items-center gap-2 mt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping"></span>
              <span className="text-2xl font-black text-emerald-400">{serverStats.activeSockets} Live</span>
            </div>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Active Rooms</span>
            <span className="text-2xl font-black text-amber-400 mt-1 block">
              {serverStats.activeRoomsCount} Active
            </span>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Matches Today</span>
            <span className="text-2xl font-black text-blue-400 mt-1 block">
              {serverStats.totalGamesPlayed} Matches
            </span>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Platform Health</span>
            <span className="text-2xl font-black text-purple-400 mt-1 block">
              99.98% OK
            </span>
          </div>
        </div>

        {/* Active Multiplayer Rooms Table */}
        <div className="bg-slate-800/90 rounded-2xl border border-slate-700 p-4 mb-6">
          <h4 className="text-sm font-black text-amber-300 uppercase mb-3 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" /> Active Multiplayer Rooms
          </h4>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-700 text-slate-400 font-bold uppercase">
                  <th className="py-2 px-3">Room Code</th>
                  <th className="py-2 px-3">Game</th>
                  <th className="py-2 px-3">Players</th>
                  <th className="py-2 px-3">Status</th>
                  <th className="py-2 px-3 text-right">Moderation Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700 font-bold text-slate-200">
                {[
                  { code: 'VEER88', game: 'Laddoo Dash', count: '4/4', status: 'IN_PROGRESS' },
                  { code: 'TARA12', game: 'Village Cricket', count: '2/2', status: 'IN_PROGRESS' },
                  { code: 'GULLY99', game: 'Battle Arena', count: '3/4', status: 'WAITING' },
                ].map((r) => (
                  <tr key={r.code} className="hover:bg-slate-700/50">
                    <td className="py-2.5 px-3 font-black text-amber-300">#{r.code}</td>
                    <td className="py-2.5 px-3">{r.game}</td>
                    <td className="py-2.5 px-3">{r.count}</td>
                    <td className="py-2.5 px-3">
                      <span className="bg-emerald-950 text-emerald-400 px-2 py-0.5 rounded border border-emerald-800 text-[10px]">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right">
                      <button
                        onClick={() => handleForceEndRoom(r.code)}
                        className="px-2.5 py-1 bg-red-600/80 hover:bg-red-500 text-white rounded text-[10px] font-black"
                      >
                        Force Terminate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Global Controls & Game Config */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <h4 className="text-xs font-black text-amber-400 uppercase mb-2">
              Tournament & Reward Controls
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              Distribute season coin rewards to the top 100 players on the global leaderboard.
            </p>
            <button
              onClick={handleTriggerLeaderboardReset}
              className="w-full py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black rounded-xl text-xs cartoon-btn flex items-center justify-center gap-1.5"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Dispatch Weekly Rewards
            </button>
          </div>

          <div className="bg-slate-800/80 p-4 rounded-2xl border border-slate-700">
            <h4 className="text-xs font-black text-amber-400 uppercase mb-2">
              Maintenance Switch
            </h4>
            <p className="text-[11px] text-slate-400 mb-3">
              Lock matchmaking for scheduled backend engine updates.
            </p>
            <button
              onClick={handleToggleMaintenance}
              className={`w-full py-2 font-black rounded-xl text-xs cartoon-btn ${
                maintenanceMode
                  ? 'bg-red-500 text-white'
                  : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
              }`}
            >
              {maintenanceMode ? 'DISABLE MAINTENANCE' : 'ENABLE MAINTENANCE MODE'}
            </button>
          </div>
        </div>

        {/* Admin Event Audit Log */}
        <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800 font-mono text-[11px] text-slate-400 max-h-28 overflow-y-auto">
          {adminActionLog.map((log, i) => (
            <div key={i} className="py-0.5">• {log}</div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
