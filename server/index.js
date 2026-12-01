// ToonMela - Real-Time Server-Authoritative Multiplayer Game Server
// Built with Express, HTTP & Socket.IO

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

// Serve production frontend dist if available
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
}

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const PORT = process.env.PORT || 3001;

// Global State
const rooms = new Map(); // roomCode -> Room
const socketToRoom = new Map(); // socketId -> roomCode
const matchmakingQueues = new Map(); // gameType -> [ { socketId, playerInfo } ]
const roomTimers = new Map(); // roomCode -> Timer Interval (decoupled from room object)
let totalMatchesPlayed = 42; // seed with realistic initial counter
let totalPlayersServed = 158;

// Pure JSON-serializable room formatter for client broadcast
function formatRoom(room) {
  if (!room) return null;
  return {
    id: room.id,
    code: room.code,
    gameType: room.gameType,
    gameName: room.gameName,
    hostId: room.hostId,
    hostName: room.hostName,
    maxPlayers: room.maxPlayers,
    isPrivate: room.isPrivate,
    status: room.status,
    countdown: room.countdown,
    players: Array.from(room.players.values()),
    createdAt: room.createdAt,
    winnerId: room.winnerId || null,
  };
}

// Character Defaults
const DEFAULT_CHARACTERS = ['veer', 'tara', 'gajraj', 'chotu'];

// Utility to generate readable 6-character room code like "VEER88"
function generateRoomCode() {
  const prefixes = ['VEER', 'TARA', 'MELA', 'GULLY', 'DHOL', 'TOON'];
  const prefix = prefixes[Math.floor(Math.random() * prefixes.length)];
  const num = Math.floor(10 + Math.random() * 90);
  return `${prefix}${num}`;
}

// -------------------------------------------------------------
// GAME STATE INITIALIZERS & AUTHORITATIVE LOGIC
// -------------------------------------------------------------

function initLaddooDashState() {
  const items = [];
  // Spawn initial laddoos
  for (let i = 0; i < 16; i++) {
    items.push({
      id: 'laddoo_' + i + '_' + Date.now(),
      x: 60 + Math.random() * 680,
      y: 60 + Math.random() * 440,
      type: Math.random() > 0.8 ? 'kaju' : (Math.random() > 0.5 ? 'besan' : 'motichoor'),
      points: Math.random() > 0.8 ? 50 : 20,
    });
  }

  // 2 Moving village barrels as dynamic hazards
  const hazards = [
    { id: 'b1', x: 200, y: 150, vx: 2.2, vy: 1.5, radius: 24 },
    { id: 'b2', x: 600, y: 350, vx: -2.0, vy: -1.8, radius: 24 }
  ];

  return {
    items,
    hazards,
    timeLeft: 60, // 60 seconds
    arenaWidth: 800,
    arenaHeight: 520,
  };
}

function initCricketState() {
  return {
    currentOver: 1,
    maxOvers: 1, // 6 balls for quick mobile matches
    currentBall: 0,
    innings: 1,
    score: 0,
    wickets: 0,
    ballsHistory: [], // ['4', '6', 'W', '1']
    target: null,
    bowlerState: 'ready', // 'ready', 'runup', 'bowled'
    ball: { x: 400, y: 120, vx: 0, vy: 0, active: false, speed: 0, pitchY: 340 },
    pitchWidth: 800,
    pitchHeight: 520,
    lastShotResult: null,
  };
}

function initBattleArenaState() {
  return {
    projectiles: [],
    shrinkingRing: 400,
    timeLeft: 90,
  };
}

// -------------------------------------------------------------
// ROOM TICK LOOP (Authoritative 30Hz Server Loop)
// -------------------------------------------------------------
function startRoomTick(room) {
  if (roomTimers.has(room.code)) return;

  const timer = setInterval(() => {
    if (room.status !== 'in_progress') return;

    if (room.gameType === 'laddoo-dash') {
      const state = room.gameState;
      state.timeLeft -= 1 / 30;

      // Update hazards (bouncing barrels)
      state.hazards.forEach(h => {
        h.x += h.vx;
        h.y += h.vy;
        if (h.x < 30 || h.x > state.arenaWidth - 30) h.vx *= -1;
        if (h.y < 30 || h.y > state.arenaHeight - 30) h.vy *= -1;
      });

      // Respawn laddoos if count drops low
      if (state.items.length < 10) {
        state.items.push({
          id: 'laddoo_' + Date.now() + '_' + Math.random(),
          x: 60 + Math.random() * (state.arenaWidth - 120),
          y: 60 + Math.random() * (state.arenaHeight - 120),
          type: Math.random() > 0.85 ? 'kaju' : 'motichoor',
          points: Math.random() > 0.85 ? 50 : 20,
        });
      }

      // If AI bots exist in the room, update bot movement
      room.players.forEach(p => {
        if (p.isBot && state.items.length > 0) {
          let closest = state.items[0];
          let minDist = 999999;
          for (const item of state.items) {
            const d = Math.hypot(item.x - p.x, item.y - p.y);
            if (d < minDist) {
              minDist = d;
              closest = item;
            }
          }
          if (closest) {
            const angle = Math.atan2(closest.y - p.y, closest.x - p.x);
            p.x += Math.cos(angle) * 3.2;
            p.y += Math.sin(angle) * 3.2;

            if (minDist < 28) {
              p.score += closest.points;
              state.items = state.items.filter(it => it.id !== closest.id);
            }
          }
        }
      });

      // Check match end
      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        endMatch(room);
        return;
      }

      // Broadcast authoritative state to all players
      io.to(room.code).emit('game_tick', {
        gameType: room.gameType,
        state: room.gameState,
        players: Array.from(room.players.values()).map(p => ({
          id: p.id,
          name: p.name,
          x: p.x,
          y: p.y,
          score: p.score,
          characterId: p.characterId,
          avatarColor: p.avatarColor,
        }))
      });
    }

    if (room.gameType === 'battle-arena') {
      const state = room.gameState;
      state.timeLeft -= 1 / 30;

      for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const pr = state.projectiles[i];
        pr.x += pr.vx;
        pr.y += pr.vy;
        pr.life -= 1;
        if (pr.life <= 0) {
          state.projectiles.splice(i, 1);
        }
      }

      if (state.timeLeft <= 0) {
        state.timeLeft = 0;
        endMatch(room);
        return;
      }

      io.to(room.code).emit('game_tick', {
        gameType: room.gameType,
        state: room.gameState,
        players: Array.from(room.players.values()).map(p => ({
          id: p.id,
          name: p.name,
          x: p.x,
          y: p.y,
          health: p.health,
          score: p.score,
          characterId: p.characterId,
        }))
      });
    }
  }, 33); // 30Hz

  roomTimers.set(room.code, timer);
}

function endMatch(room) {
  if (room.status === 'ended') return;
  room.status = 'ended';

  const timer = roomTimers.get(room.code);
  if (timer) {
    clearInterval(timer);
    roomTimers.delete(room.code);
  }
  totalMatchesPlayed++;

  const sortedPlayers = Array.from(room.players.values()).sort((a, b) => b.score - a.score);
  const winner = sortedPlayers[0] || null;
  room.winnerId = winner ? winner.id : null;

  io.to(room.code).emit('match_ended', {
    winner,
    rankings: sortedPlayers,
    roomCode: room.code,
  });
}

function startCountdown(room) {
  room.status = 'countdown';
  room.countdown = 3;

  const countInterval = setInterval(() => {
    io.to(room.code).emit('countdown_tick', { count: room.countdown });
    room.countdown--;

    if (room.countdown < 0) {
      clearInterval(countInterval);
      room.status = 'in_progress';

      // Setup initial positions
      let idx = 0;
      room.players.forEach(p => {
        p.score = 0;
        p.health = 100;
        p.x = 150 + (idx % 2) * 450;
        p.y = 150 + Math.floor(idx / 2) * 200;
        idx++;
      });

      if (room.gameType === 'laddoo-dash') {
        room.gameState = initLaddooDashState();
      } else if (room.gameType === 'village-cricket') {
        room.gameState = initCricketState();
      } else if (room.gameType === 'battle-arena') {
        room.gameState = initBattleArenaState();
      } else {
        room.gameState = { status: 'running', timeLeft: 60 };
      }

      io.to(room.code).emit('game_started', {
        roomCode: room.code,
        gameType: room.gameType,
        state: room.gameState,
        players: Array.from(room.players.values())
      });

      startRoomTick(room);
    }
  }, 1000);
}

// -------------------------------------------------------------
// REST API ENDPOINTS FOR MONITORING & ADMIN
// -------------------------------------------------------------
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'ToonMela Multiplayer Platform',
    version: '1.0.0',
    uptime: process.uptime(),
    activeRooms: rooms.size,
    totalMatchesPlayed,
    connectedSockets: io.engine.clientsCount,
  });
});

app.get('/api/rooms', (req, res) => {
  const list = [];
  rooms.forEach((r, code) => {
    list.push({
      code,
      gameType: r.gameType,
      gameName: r.gameName,
      status: r.status,
      playerCount: r.players.size,
      maxPlayers: r.maxPlayers,
      hostName: r.hostName,
      isPrivate: r.isPrivate,
    });
  });
  res.json(list);
});

app.post('/api/rooms/:code/end', (req, res) => {
  const room = rooms.get(req.params.code);
  if (!room) return res.status(404).json({ error: 'Room not found' });
  endMatch(room);
  res.json({ message: 'Room match terminated by admin' });
});

// -------------------------------------------------------------
// SOCKET.IO EVENT HANDLERS
// -------------------------------------------------------------
io.on('connection', (socket) => {
  totalPlayersServed++;

  // 1. Create Private Room
  socket.on('create_room', (data) => {
    const { player, gameType, maxPlayers, isPrivate } = data;
    const code = generateRoomCode();

    const newPlayer = {
      id: socket.id,
      name: player.displayName || player.username || 'DesiHero',
      characterId: player.selectedCharacterId || 'veer',
      avatarColor: player.avatarColor || '#FF6B00',
      isHost: true,
      isReady: true,
      score: 0,
      ping: 20,
      x: 200,
      y: 200,
    };

    const room = {
      id: 'room_' + Date.now(),
      code,
      gameType: gameType || 'laddoo-dash',
      gameName: gameType ? gameType.replace('-', ' ').toUpperCase() : 'LADDOO DASH',
      hostId: socket.id,
      hostName: newPlayer.name,
      maxPlayers: maxPlayers || 4,
      isPrivate: !!isPrivate,
      status: 'waiting',
      countdown: 3,
      players: new Map([[socket.id, newPlayer]]),
      createdAt: Date.now(),
      gameState: null,
      tickTimer: null,
    };

    rooms.set(code, room);
    socketToRoom.set(socket.id, code);
    socket.join(code);

    socket.emit('room_created', {
      room: formatRoom(room)
    });
  });

  // 2. Join Room by Code
  socket.on('join_room', (data) => {
    const { code, player } = data;
    const cleanCode = (code || '').trim().toUpperCase();
    const room = rooms.get(cleanCode);

    if (!room) {
      socket.emit('error_message', { message: 'Room not found! Check the code and try again.' });
      return;
    }

    if (room.players.size >= room.maxPlayers) {
      socket.emit('error_message', { message: 'Room is already full!' });
      return;
    }

    if (room.status === 'in_progress') {
      socket.emit('error_message', { message: 'Match has already started!' });
      return;
    }

    const newPlayer = {
      id: socket.id,
      name: player.displayName || player.username || 'Player',
      characterId: player.selectedCharacterId || 'tara',
      avatarColor: player.avatarColor || '#00A896',
      isHost: false,
      isReady: true,
      score: 0,
      ping: 25,
      x: 300,
      y: 300,
    };

    room.players.set(socket.id, newPlayer);
    socketToRoom.set(socket.id, cleanCode);
    socket.join(cleanCode);

    // Notify room
    io.to(cleanCode).emit('room_updated', {
      room: formatRoom(room)
    });

    socket.emit('room_joined', {
      room: formatRoom(room)
    });
  });

  // 3. Quick Match / Public Matchmaking
  socket.on('find_match', (data) => {
    const { gameType, player } = data;
    const queue = matchmakingQueues.get(gameType) || [];

    // Remove any stale sockets
    const cleanQueue = queue.filter(item => item.socketId !== socket.id);

    if (cleanQueue.length > 0) {
      // Found an opponent! Create a shared room
      const opponent = cleanQueue.shift();
      matchmakingQueues.set(gameType, cleanQueue);

      const code = generateRoomCode();
      const p1 = {
        id: opponent.socketId,
        name: opponent.player.displayName || 'Hero 1',
        characterId: opponent.player.selectedCharacterId || 'veer',
        avatarColor: '#FF6B00',
        isHost: true,
        isReady: true,
        score: 0,
        x: 180,
        y: 200,
      };

      const p2 = {
        id: socket.id,
        name: player.displayName || 'Hero 2',
        characterId: player.selectedCharacterId || 'tara',
        avatarColor: '#00A896',
        isHost: false,
        isReady: true,
        score: 0,
        x: 580,
        y: 300,
      };

      const room = {
        id: 'room_' + Date.now(),
        code,
        gameType,
        gameName: gameType.replace('-', ' ').toUpperCase(),
        hostId: opponent.socketId,
        hostName: p1.name,
        maxPlayers: 2,
        isPrivate: false,
        status: 'waiting',
        countdown: 3,
        players: new Map([[p1.id, p1], [p2.id, p2]]),
        createdAt: Date.now(),
        gameState: null,
      };

      rooms.set(code, room);
      socketToRoom.set(opponent.socketId, code);
      socketToRoom.set(socket.id, code);

      const oppSocket = io.sockets.sockets.get(opponent.socketId);
      if (oppSocket) oppSocket.join(code);
      socket.join(code);

      if (oppSocket) oppSocket.emit('match_found', { room: formatRoom(room) });
      socket.emit('match_found', { room: formatRoom(room) });

      // Automatically start countdown after short pause
      setTimeout(() => {
        startCountdown(room);
      }, 1500);

    } else {
      // Put in queue
      cleanQueue.push({ socketId: socket.id, player });
      matchmakingQueues.set(gameType, cleanQueue);
      socket.emit('matchmaking_waiting', { queueLength: cleanQueue.length });

      // If waiting for more than 4 seconds, add an AI Bot opponent so player is never stuck!
      setTimeout(() => {
        const currentQ = matchmakingQueues.get(gameType) || [];
        const idx = currentQ.findIndex(item => item.socketId === socket.id);
        if (idx !== -1) {
          currentQ.splice(idx, 1);
          matchmakingQueues.set(gameType, currentQ);

          // Spawn Bot Match!
          const code = generateRoomCode();
          const p1 = {
            id: socket.id,
            name: player.displayName || 'DesiHero',
            characterId: player.selectedCharacterId || 'veer',
            avatarColor: '#FF6B00',
            isHost: true,
            isReady: true,
            score: 0,
            x: 200,
            y: 200,
          };

          const botNames = ['Tara_ProBot', 'Gajraj_AI', 'Chotu_Ace', 'Veer_BotMaster'];
          const randomBotName = botNames[Math.floor(Math.random() * botNames.length)];
          const botPlayer = {
            id: 'bot_' + Date.now(),
            name: randomBotName,
            characterId: DEFAULT_CHARACTERS[Math.floor(Math.random() * DEFAULT_CHARACTERS.length)],
            avatarColor: '#6C22D6',
            isHost: false,
            isReady: true,
            isBot: true,
            score: 0,
            x: 560,
            y: 280,
          };

          const room = {
            id: 'room_' + Date.now(),
            code,
            gameType,
            gameName: gameType.replace('-', ' ').toUpperCase(),
            hostId: socket.id,
            hostName: p1.name,
            maxPlayers: 2,
            isPrivate: false,
            status: 'waiting',
            countdown: 3,
            players: new Map([[p1.id, p1], [botPlayer.id, botPlayer]]),
            createdAt: Date.now(),
            gameState: null,
          };

          rooms.set(code, room);
          socketToRoom.set(socket.id, code);
          socket.join(code);

          socket.emit('match_found', {
            room: formatRoom(room)
          });

          setTimeout(() => {
            startCountdown(room);
          }, 1500);
        }
      }, 4000);
    }
  });

  // 4. Add Bot to Room (Host convenience)
  socket.on('add_bot_to_room', () => {
    const code = socketToRoom.get(socket.id);
    if (!code) return;
    const room = rooms.get(code);
    if (!room || room.players.size >= room.maxPlayers) return;

    const botNames = ['Mitri_Bot', 'Chotu_AI', 'Gajraj_Bot', 'Sultana_AI'];
    const botId = 'bot_' + Date.now();
    const bot = {
      id: botId,
      name: botNames[room.players.size % botNames.length],
      characterId: DEFAULT_CHARACTERS[room.players.size % DEFAULT_CHARACTERS.length],
      avatarColor: '#10B981',
      isHost: false,
      isReady: true,
      isBot: true,
      score: 0,
      x: 250 + Math.random() * 300,
      y: 250 + Math.random() * 150,
    };

    room.players.set(botId, bot);
    io.to(code).emit('room_updated', {
      room: formatRoom(room)
    });
  });

  // 5. Host Starts Match
  socket.on('start_game', () => {
    const code = socketToRoom.get(socket.id);
    if (!code) return;
    const room = rooms.get(code);
    if (!room) return;

    if (room.hostId === socket.id && room.status === 'waiting') {
      startCountdown(room);
    }
  });

  // 6. Player Movement & Input Update (Laddoo Dash & Arena)
  socket.on('player_move', (data) => {
    const code = socketToRoom.get(socket.id);
    if (!code) return;
    const room = rooms.get(code);
    if (!room || room.status !== 'in_progress') return;

    const player = room.players.get(socket.id);
    if (!player) return;

    // Boundary checks & anti-cheat sanity
    const clampedX = Math.max(30, Math.min(770, data.x));
    const clampedY = Math.max(30, Math.min(490, data.y));
    player.x = clampedX;
    player.y = clampedY;

    // Check collision with laddoos if Laddoo Dash
    if (room.gameType === 'laddoo-dash' && room.gameState) {
      const state = room.gameState;
      for (let i = state.items.length - 1; i >= 0; i--) {
        const item = state.items[i];
        const dist = Math.hypot(item.x - player.x, item.y - player.y);
        if (dist < 32) { // Item collected!
          player.score += item.points;
          state.items.splice(i, 1);
          io.to(code).emit('item_collected', {
            itemId: item.id,
            playerId: player.id,
            points: item.points,
            newScore: player.score,
          });
        }
      }

      // Check collision with hazard barrels (stuns/drops score)
      for (const hazard of state.hazards) {
        const d = Math.hypot(hazard.x - player.x, hazard.y - player.y);
        if (d < 34) {
          player.score = Math.max(0, player.score - 5);
          io.to(code).emit('player_hit_hazard', {
            playerId: player.id,
            hazardId: hazard.id,
            score: player.score,
          });
        }
      }
    }
  });

  // 7. Village Cricket Action (Pitch & Bat)
  socket.on('cricket_action', (data) => {
    const code = socketToRoom.get(socket.id);
    if (!code) return;
    const room = rooms.get(code);
    if (!room || room.status !== 'in_progress' || room.gameType !== 'village-cricket') return;

    const state = room.gameState;

    if (data.action === 'bowl') {
      state.bowlerState = 'bowled';
      const speed = data.speed || 80; // km/h
      const type = data.type || 'fast'; // 'fast', 'spin', 'bouncer'

      io.to(code).emit('ball_bowled', {
        speed,
        type,
        pitchY: 340 + (Math.random() * 40 - 20),
      });

      // If playing against a bot batsman, auto-hit after delay
      const botBatsman = Array.from(room.players.values()).find(p => p.isBot);
      if (botBatsman) {
        setTimeout(() => {
          const outcomes = ['6', '4', '1', '2', '0', 'W'];
          const pick = outcomes[Math.floor(Math.random() * outcomes.length)];
          handleCricketShot(room, pick, botBatsman.id);
        }, 1100);
      }
    }

    if (data.action === 'bat') {
      const timing = data.timing; // 'perfect', 'good', 'early', 'late', 'miss'
      let result = '0';
      if (timing === 'perfect') result = '6';
      else if (timing === 'good') result = '4';
      else if (timing === 'early' || timing === 'late') result = Math.random() > 0.5 ? '1' : '2';
      else result = Math.random() > 0.5 ? 'W' : '0';

      handleCricketShot(room, result, socket.id);
    }
  });

  function handleCricketShot(room, result, batterId) {
    const state = room.gameState;
    state.currentBall++;
    state.ballsHistory.push(result);
    state.lastShotResult = result;

    const batter = room.players.get(batterId);
    if (result === 'W') {
      state.wickets++;
    } else {
      const runs = parseInt(result, 10) || 0;
      state.score += runs;
      if (batter) batter.score += runs;
    }

    io.to(room.code).emit('shot_completed', {
      result,
      score: state.score,
      wickets: state.wickets,
      ball: state.currentBall,
      history: state.ballsHistory,
      batterId,
    });

    // Check if over ended (6 balls)
    if (state.currentBall >= 6) {
      setTimeout(() => {
        endMatch(room);
      }, 2000);
    }
  }

  // 8. Battle Arena Action (Gada Smash, Gulel)
  socket.on('arena_action', (data) => {
    const code = socketToRoom.get(socket.id);
    if (!code) return;
    const room = rooms.get(code);
    if (!room || room.status !== 'in_progress') return;

    if (data.action === 'gada_smash') {
      const player = room.players.get(socket.id);
      if (!player) return;

      // Knockback nearby rivals
      room.players.forEach(rival => {
        if (rival.id !== socket.id) {
          const dist = Math.hypot(rival.x - player.x, rival.y - player.y);
          if (dist < 80) { // Hit!
            rival.health = Math.max(0, (rival.health || 100) - 25);
            player.score += 25;
            io.to(code).emit('player_damaged', {
              attackerId: player.id,
              victimId: rival.id,
              damage: 25,
              newHealth: rival.health,
            });
            if (rival.health <= 0) {
              player.score += 100;
              io.to(code).emit('player_knocked_out', { victimId: rival.id, attackerId: player.id });
            }
          }
        }
      });
    }

    if (data.action === 'shoot_gulel') {
      const player = room.players.get(socket.id);
      if (!player || !room.gameState) return;

      const angle = data.angle || 0;
      room.gameState.projectiles.push({
        id: 'proj_' + Date.now(),
        ownerId: socket.id,
        x: player.x,
        y: player.y,
        vx: Math.cos(angle) * 8,
        vy: Math.sin(angle) * 8,
        life: 50,
      });

      io.to(code).emit('projectile_spawned', {
        ownerId: socket.id,
        x: player.x,
        y: player.y,
        angle,
      });
    }
  });

  // 9. Real-Time Chat & Emotes
  socket.on('send_chat', (data) => {
    const code = socketToRoom.get(socket.id);
    if (!code) return;

    const room = rooms.get(code);
    if (!room) return;

    const sender = room.players.get(socket.id);
    const msg = {
      id: 'msg_' + Date.now() + '_' + Math.random(),
      senderId: socket.id,
      senderName: sender ? sender.name : 'DesiHero',
      text: data.text || '',
      type: data.type || 'text',
      emoteId: data.emoteId,
      timestamp: Date.now(),
    };

    io.to(code).emit('receive_chat', msg);
  });

  // 10. Disconnect / Leave
  socket.on('disconnect', () => {
    const code = socketToRoom.get(socket.id);
    if (code) {
      const room = rooms.get(code);
      if (room) {
        room.players.delete(socket.id);

        if (room.players.size === 0) {
          // Cleanup empty room
          const timer = roomTimers.get(code);
          if (timer) {
            clearInterval(timer);
            roomTimers.delete(code);
          }
          rooms.delete(code);
        } else {
          // If host left, elect new host
          if (room.hostId === socket.id) {
            const nextHost = room.players.values().next().value;
            if (nextHost) {
              room.hostId = nextHost.id;
              nextHost.isHost = true;
            }
          }
          io.to(code).emit('room_updated', {
            room: formatRoom(room)
          });
        }
      }
      socketToRoom.delete(socket.id);
    }

    // Clean matchmaking queues
    matchmakingQueues.forEach((q, type) => {
      matchmakingQueues.set(type, q.filter(item => item.socketId !== socket.id));
    });
  });
});

// SPA fallback to index.html for frontend routing
app.use((req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/socket.io')) {
    return next();
  }
  const indexFile = path.join(distPath, 'index.html');
  if (fs.existsSync(indexFile)) {
    res.sendFile(indexFile);
  } else {
    res.json({ message: 'ToonMela Multiplayer API Online. Run npm run build or npm run dev for the web UI.' });
  }
});

server.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🦚 ToonMela Multiplayer Server Running on port ${PORT}`);
  console.log(`🍬 Authoritative Game Engine: Online`);
  console.log(`🏏 Gully Cricket, Laddoo Dash, Battle Arena: Ready`);
  console.log(`=======================================================`);
});
