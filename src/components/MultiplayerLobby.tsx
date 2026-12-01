import React, { useState, useEffect } from 'react';
import { GameRoom, GameType, ChatMessage } from '../types';
import { useAuth } from '../context/AuthContext';
import socketService from '../services/socketService';
import soundManager from '../audio/SoundEffectsManager';
import { Copy, Users, Bot, Send, ArrowLeft, Play, Sparkles, Check, Flame, Zap } from 'lucide-react';

interface MultiplayerLobbyProps {
  initialGameType?: GameType;
  onStartGame: (room: GameRoom) => void;
  onBack: () => void;
}

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  initialGameType = 'laddoo-dash',
  onStartGame,
  onBack,
}) => {
  const { user } = useAuth();
  const [selectedGame, setSelectedGame] = useState<GameType>(initialGameType);
  const [activeRoom, setActiveRoom] = useState<GameRoom | null>(null);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [isSearchingMatch, setIsSearchingMatch] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');

  // Countdown state
  const [countdown, setCountdown] = useState<number | null>(null);

  // Socket listener setup
  useEffect(() => {
    const socket = socketService.init();

    socket.on('room_created', (data: { room: GameRoom }) => {
      setActiveRoom(data.room);
      soundManager.playPowerup();
    });

    socket.on('room_joined', (data: { room: GameRoom }) => {
      setActiveRoom(data.room);
      soundManager.playPowerup();
    });

    socket.on('room_updated', (data: { room: GameRoom }) => {
      setActiveRoom(data.room);
    });

    socket.on('match_found', (data: { room: GameRoom }) => {
      setIsSearchingMatch(false);
      setActiveRoom(data.room);
      soundManager.playVictory();
    });

    socket.on('countdown_tick', (data: { count: number }) => {
      setCountdown(data.count);
      soundManager.playCountdown(data.count === 0);
    });

    socket.on('game_started', (data: { roomCode: string; gameType: GameType; state: any }) => {
      setCountdown(null);
      if (activeRoom) {
        onStartGame(activeRoom);
      }
    });

    socket.on('receive_chat', (msg: ChatMessage) => {
      setChatMessages(prev => [...prev.slice(-25), msg]);
      if (msg.type === 'emote') {
        soundManager.playEmote('ladoo');
      } else {
        soundManager.playClick();
      }
    });

    socket.on('error_message', (data: { message: string }) => {
      setErrorMessage(data.message);
      soundManager.playHurt();
      setTimeout(() => setErrorMessage(null), 4000);
    });

    return () => {
      socket.off('room_created');
      socket.off('room_joined');
      socket.off('room_updated');
      socket.off('match_found');
      socket.off('countdown_tick');
      socket.off('game_started');
      socket.off('receive_chat');
      socket.off('error_message');
    };
  }, [activeRoom, onStartGame]);

  const handleCreateRoom = (isPrivate: boolean = true) => {
    soundManager.playClick();
    socketService.createRoom(
      {
        displayName: user.displayName,
        username: user.username,
        selectedCharacterId: user.selectedCharacterId,
        avatarColor: '#FF6B00',
      },
      selectedGame,
      4,
      isPrivate
    );
  };

  const handleJoinByCode = () => {
    if (!joinCodeInput.trim()) return;
    soundManager.playClick();
    socketService.joinRoom(joinCodeInput.trim().toUpperCase(), {
      displayName: user.displayName,
      username: user.username,
      selectedCharacterId: user.selectedCharacterId,
      avatarColor: '#00A896',
    });
  };

  const handleQuickMatch = () => {
    soundManager.playClick();
    setIsSearchingMatch(true);
    socketService.findMatch(selectedGame, {
      displayName: user.displayName,
      username: user.username,
      selectedCharacterId: user.selectedCharacterId,
    });
  };

  const handleAddBot = () => {
    soundManager.playClick();
    socketService.addBot();
  };

  const handleStartGame = () => {
    soundManager.playCountdown(true);
    socketService.startGame();
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    socketService.sendChat(chatInput.trim(), 'text');
    setChatInput('');
  };

  const handleSendEmote = (em: string) => {
    socketService.sendChat(em, 'emote');
  };

  const copyRoomCode = () => {
    if (!activeRoom) return;
    navigator.clipboard.writeText(activeRoom.code);
    setCopiedCode(true);
    soundManager.playClick();
    setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="w-full max-w-5xl mx-auto py-6 px-4">
      {/* Top Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => {
            soundManager.playClick();
            onBack();
          }}
          className="flex items-center gap-1.5 px-4 py-2 bg-slate-900 text-amber-300 font-black rounded-xl cartoon-btn text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Hub
        </button>
        <div className="text-center">
          <h2 className="text-2xl sm:text-4xl font-black text-slate-950 uppercase cartoon-text-stroke text-amber-400">
            MULTIPLAYER ARENA
          </h2>
          <span className="text-xs font-black text-amber-950 uppercase tracking-widest block">
            Real-Time Socket.IO Synchronization
          </span>
        </div>
        <div className="w-20"></div>
      </div>

      {/* Error Banner */}
      {errorMessage && (
        <div className="w-full bg-red-500 text-white font-black p-3 rounded-2xl border-4 border-slate-950 mb-4 text-center animate-bounce shadow">
          ⚠️ {errorMessage}
        </div>
      )}

      {/* VIEW A: Room Matchmaking / Setup (When not inside a room) */}
      {!activeRoom && (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          {/* Left: Game Selection Cards */}
          <div className="md:col-span-7 bg-amber-100 p-6 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl">
            <h3 className="text-lg font-black text-slate-950 uppercase mb-3 flex items-center gap-2">
              <span>🎮</span> Select Multiplayer Game
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6">
              {[
                { id: 'laddoo-dash', name: 'Laddoo Dash', desc: '1-4P Sprint & Feasting Arena', icon: '🍬' },
                { id: 'village-cricket', name: 'Village Cricket', desc: '1v1 Bat & Bowl Tournament', icon: '🏏' },
                { id: 'battle-arena', name: 'Battle Arena', desc: '4P Royal Akhada Brawl', icon: '⚔️' },
                { id: 'dholpur-racing', name: 'Dholpur Racing', desc: '4P Village Kart Racing', icon: '🏎️' },
              ].map(g => (
                <div
                  key={g.id}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedGame(g.id as GameType);
                  }}
                  className={`p-4 rounded-2xl border-4 border-slate-950 cursor-pointer transition-all ${
                    selectedGame === g.id
                      ? 'bg-amber-400 scale-[1.02] shadow-lg ring-4 ring-amber-300'
                      : 'bg-white hover:bg-amber-50'
                  }`}
                >
                  <div className="text-3xl mb-1">{g.icon}</div>
                  <h4 className="font-black text-slate-950 text-sm">{g.name}</h4>
                  <p className="text-[11px] font-bold text-slate-600">{g.desc}</p>
                </div>
              ))}
            </div>

            {/* Quick Public Matchmaking Button */}
            <div className="bg-slate-950 p-5 rounded-2xl border-2 border-amber-400 text-center">
              <h4 className="text-amber-300 font-black text-sm uppercase mb-1">
                Public Matchmaking Queue
              </h4>
              <p className="text-slate-300 text-xs font-medium mb-3">
                Jump straight into a live match with players across India or an AI practice champion!
              </p>
              <button
                onClick={handleQuickMatch}
                disabled={isSearchingMatch}
                className={`w-full py-3.5 font-black text-base rounded-xl cartoon-btn flex items-center justify-center gap-2 ${
                  isSearchingMatch
                    ? 'bg-amber-400 text-slate-950 animate-pulse cursor-wait'
                    : 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 hover:from-emerald-400 hover:to-teal-400'
                }`}
              >
                {isSearchingMatch ? (
                  <>
                    <div className="w-5 h-5 border-3 border-slate-950 border-t-transparent rounded-full animate-spin"></div>
                    SEARCHING FOR DESI HEROES...
                  </>
                ) : (
                  <>
                    <Zap className="w-5 h-5 fill-slate-950" /> QUICK MATCH (FIND OPPONENT)
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Right: Private Rooms & Join Code */}
          <div className="md:col-span-5 flex flex-col gap-5">
            {/* Create Private Room Card */}
            <div className="bg-gradient-to-b from-orange-400 to-amber-500 p-6 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl text-center">
              <div className="w-14 h-14 bg-amber-200 border-2 border-slate-950 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-2 shadow">
                🏰
              </div>
              <h3 className="text-xl font-black text-slate-950 uppercase tracking-tight mb-1">
                Create Private Room
              </h3>
              <p className="text-xs text-slate-900 font-bold mb-4">
                Host a private battle room, invite WhatsApp & Discord friends with a custom 6-letter room code!
              </p>
              <button
                onClick={() => handleCreateRoom(true)}
                className="w-full py-3 bg-slate-950 hover:bg-slate-900 text-amber-300 font-black rounded-xl border-2 border-amber-300 cartoon-btn text-sm flex items-center justify-center gap-2 shadow"
              >
                <Users className="w-4 h-4 text-emerald-400" /> CREATE PRIVATE ROOM
              </button>
            </div>

            {/* Join Room by Code */}
            <div className="bg-amber-100 p-6 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl">
              <h4 className="text-sm font-black text-slate-950 uppercase mb-2">
                Join with Room Code
              </h4>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. VEER88"
                  className="flex-1 bg-white border-3 border-slate-950 rounded-xl px-4 py-2.5 font-black uppercase text-base text-slate-950 tracking-widest placeholder:normal-case placeholder:font-normal placeholder:tracking-normal focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
                <button
                  onClick={handleJoinByCode}
                  className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl border-3 border-slate-950 cartoon-btn text-sm"
                >
                  JOIN
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW B: Active Room Lobby (Players Gathered) */}
      {activeRoom && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in">
          {/* Left Column: Room Info & Players Roster */}
          <div className="lg:col-span-7 bg-amber-100 p-6 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl">
            {/* Room Code Share Bar */}
            <div className="flex items-center justify-between bg-slate-950 text-white p-4 rounded-2xl border-2 border-amber-400 mb-6">
              <div>
                <span className="text-[10px] text-amber-400 font-black uppercase tracking-widest block">
                  Invite Friends With Code
                </span>
                <span className="text-3xl font-black text-amber-300 tracking-wider">
                  #{activeRoom.code}
                </span>
              </div>
              <button
                onClick={copyRoomCode}
                className="flex items-center gap-1.5 px-4 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl cartoon-btn text-xs shadow"
              >
                {copiedCode ? <Check className="w-4 h-4 text-emerald-800" /> : <Copy className="w-4 h-4" />}
                {copiedCode ? 'COPIED!' : 'COPY CODE'}
              </button>
            </div>

            {/* Players List Roster */}
            <div className="mb-6">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-sm font-black text-slate-950 uppercase flex items-center gap-2">
                  <Users className="w-4 h-4 text-orange-600" />
                  Players Joined ({activeRoom.players.length} / {activeRoom.maxPlayers})
                </h4>
                {activeRoom.hostId === socketService.getSocketId() && activeRoom.players.length < activeRoom.maxPlayers && (
                  <button
                    onClick={handleAddBot}
                    className="flex items-center gap-1 px-3 py-1 bg-purple-600 hover:bg-purple-500 text-white font-black rounded-lg text-xs cartoon-btn"
                  >
                    <Bot className="w-3.5 h-3.5" /> + Add AI Opponent
                  </button>
                )}
              </div>

              <div className="space-y-2.5">
                {activeRoom.players.map((p, idx) => (
                  <div
                    key={p.id || idx}
                    className="flex items-center justify-between bg-white p-3 rounded-2xl border-3 border-slate-950 shadow-sm"
                  >
                    <div className="flex items-center gap-3">
                      <div
                        className="w-10 h-10 rounded-xl border-2 border-slate-950 flex items-center justify-center text-xl shadow"
                        style={{ backgroundColor: p.avatarColor || '#FF6B00' }}
                      >
                        {p.isBot ? '🤖' : '🦁'}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-black text-slate-950 text-sm">{p.name}</span>
                          {p.isHost && (
                            <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-1.5 py-0.5 rounded border border-slate-950">
                              HOST 👑
                            </span>
                          )}
                          {p.isBot && (
                            <span className="bg-purple-200 text-purple-900 text-[10px] font-black px-1.5 py-0.5 rounded">
                              AI BOT
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-slate-500 uppercase">
                          Hero: {p.characterId || 'Veer'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-emerald-600 bg-emerald-100 px-2.5 py-1 rounded-full border border-emerald-300">
                        READY ✅
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Host Start Game Action */}
            {activeRoom.hostId === socketService.getSocketId() ? (
              <button
                onClick={handleStartGame}
                className="w-full py-4 bg-gradient-to-r from-emerald-500 via-teal-500 to-green-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black text-lg rounded-2xl border-4 border-slate-950 cartoon-btn shadow-2xl flex items-center justify-center gap-2 animate-pulse"
              >
                <Play className="w-6 h-6 fill-slate-950" /> START MATCH NOW! (KHEL SHURU)
              </button>
            ) : (
              <div className="p-4 bg-amber-200 rounded-2xl border-2 border-slate-950 text-center font-bold text-slate-800 text-sm animate-pulse">
                ⏳ Waiting for the room host to start the match...
              </div>
            )}
          </div>

          {/* Right Column: Live In-Room Chat & Emote Box */}
          <div className="lg:col-span-5 bg-white p-5 rounded-3xl border-4 border-slate-950 cartoon-card shadow-xl flex flex-col h-[480px]">
            <h4 className="text-sm font-black text-slate-950 uppercase mb-3 flex items-center gap-2">
              <span>💬</span> Room Chat & Desi Emotes
            </h4>

            {/* Emote Quick Bar */}
            <div className="flex items-center justify-around bg-amber-100 p-2 rounded-2xl border-2 border-slate-950 mb-3">
              {[
                { label: '🍬 Laddoo', em: '🍬' },
                { label: '🔥 Fire', em: '🔥' },
                { label: '🦁 Lion', em: '🦁' },
                { label: '👏 Clap', em: '👏' },
                { label: '🏏 Cricket', em: '🏏' },
                { label: '😂 Laugh', em: '😂' },
              ].map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleSendEmote(item.em)}
                  className="w-9 h-9 bg-white hover:bg-amber-200 rounded-xl text-lg flex items-center justify-center border-2 border-slate-950 cartoon-btn"
                >
                  {item.em}
                </button>
              ))}
            </div>

            {/* Messages Feed */}
            <div className="flex-1 overflow-y-auto space-y-2 p-2 bg-slate-50 rounded-2xl border-2 border-slate-200 mb-3 text-xs">
              {chatMessages.length === 0 ? (
                <p className="text-slate-400 italic text-center py-8">
                  Say Namaste to your opponents or toss a laddoo emote!
                </p>
              ) : (
                chatMessages.map((m) => (
                  <div key={m.id} className="flex flex-col">
                    <span className="font-black text-slate-700 text-[10px]">
                      {m.senderName}:
                    </span>
                    <div
                      className={`p-2 rounded-xl border max-w-[85%] font-bold ${
                        m.type === 'emote'
                          ? 'text-2xl bg-amber-100 border-amber-300 inline-block w-fit'
                          : 'bg-white border-slate-300 text-slate-900'
                      }`}
                    >
                      {m.text}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Chat Input */}
            <form onSubmit={handleSendChat} className="flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Type in Hindi / English..."
                className="flex-1 bg-amber-50 border-2 border-slate-950 rounded-xl px-3 py-2 text-xs font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              <button
                type="submit"
                className="px-4 bg-amber-400 hover:bg-amber-300 text-slate-950 font-black rounded-xl border-2 border-slate-950 cartoon-btn"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Fullscreen Countdown Overlay */}
      {countdown !== null && (
        <div className="fixed inset-0 bg-slate-950/90 backdrop-blur-md z-50 flex flex-col items-center justify-center animate-fade-in select-none">
          <div className="text-9xl font-black text-amber-400 cartoon-text-stroke animate-bounce">
            {countdown === 0 ? 'KHEL SHURU!' : countdown}
          </div>
          <span className="text-2xl font-black text-white mt-4 tracking-widest uppercase">
            GET READY FOR ACTION!
          </span>
        </div>
      )}
    </div>
  );
};

export default MultiplayerLobby;
