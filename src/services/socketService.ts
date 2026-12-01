// Client Socket.IO Service for ToonMela Multiplayer Gaming
import { io, Socket } from 'socket.io-client';
import { GameRoom, GameType, ChatMessage } from '../types';

class SocketService {
  private socket: Socket | null = null;
  private serverUrl: string = 'http://localhost:3001';
  public isConnected: boolean = false;

  public init(): Socket {
    if (!this.socket) {
      // Connect to local server or current host
      const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
      this.serverUrl = `http://${host}:3001`;

      this.socket = io(this.serverUrl, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        timeout: 10000,
      });

      this.socket.on('connect', () => {
        this.isConnected = true;
        console.log('✅ Connected to ToonMela Multiplayer Server! Socket ID:', this.socket?.id);
      });

      this.socket.on('disconnect', (reason) => {
        this.isConnected = false;
        console.warn('⚠️ Disconnected from multiplayer server:', reason);
      });

      this.socket.on('connect_error', (err) => {
        this.isConnected = false;
        console.warn('Multiplayer connection attempt:', err.message);
      });
    }
    return this.socket;
  }

  public getSocket(): Socket | null {
    return this.socket;
  }

  public getSocketId(): string | undefined {
    return this.socket?.id;
  }

  // Room Management
  public createRoom(player: any, gameType: GameType, maxPlayers: number = 4, isPrivate: boolean = false) {
    this.init().emit('create_room', { player, gameType, maxPlayers, isPrivate });
  }

  public joinRoom(code: string, player: any) {
    this.init().emit('join_room', { code, player });
  }

  public findMatch(gameType: GameType, player: any) {
    this.init().emit('find_match', { gameType, player });
  }

  public addBot() {
    this.init().emit('add_bot_to_room');
  }

  public startGame() {
    this.init().emit('start_game');
  }

  // In-Game Inputs
  public sendPlayerMove(x: number, y: number) {
    this.init().emit('player_move', { x, y });
  }

  public sendCricketAction(action: 'bowl' | 'bat', data: any) {
    this.init().emit('cricket_action', { action, ...data });
  }

  public sendArenaAction(action: 'gada_smash' | 'shoot_gulel', data?: any) {
    this.init().emit('arena_action', { action, ...data });
  }

  public sendChat(text: string, type: 'text' | 'emote' = 'text', emoteId?: string) {
    this.init().emit('send_chat', { text, type, emoteId });
  }

  public disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
      this.isConnected = false;
    }
  }
}

export const socketService = new SocketService();
export default socketService;
