// Type definitions for ToonMela Indian Cartoon Gaming Platform

export type GameType =
  | 'laddoo-dash'
  | 'village-cricket'
  | 'jungle-adventure'
  | 'battle-arena'
  | 'treasure-hunt'
  | 'dholpur-racing'
  | 'forest-escape';

export interface Character {
  id: string;
  name: string;
  title: string;
  description: string;
  avatarColor: string;
  secondaryColor: string;
  role: 'Striker' | 'Runner' | 'Tank' | 'Scout' | 'Trickster';
  stats: {
    speed: number;    // 1-10
    power: number;    // 1-10
    agility: number;  // 1-10
    stamina: number;  // 1-10
  };
  specialMove: string;
  specialDescription: string;
  quote: string;
  emoji: string;
  isUnlocked: boolean;
  costCoins?: number;
}

export interface UserProfile {
  id: string;
  username: string;
  displayName: string;
  email?: string;
  avatarId: string;
  selectedCharacterId: string;
  level: number;
  xp: number;
  xpToNextLevel: number;
  coins: number;
  gems: number;
  victories: number;
  matchesPlayed: number;
  winRate: number;
  rankTitle: string;
  dailyStreak: number;
  lastDailyClaim: string | null;
  achievements: string[];
  friends: string[];
  inventory: string[];
  createdAt: string;
}

export interface RoomPlayer {
  id: string;
  name: string;
  characterId: string;
  avatarColor: string;
  isHost: boolean;
  isReady: boolean;
  score: number;
  ping: number;
  isBot?: boolean;
  x?: number;
  y?: number;
  health?: number;
  state?: any;
}

export interface GameRoom {
  id: string;
  code: string;
  gameType: GameType;
  gameName: string;
  hostId: string;
  hostName: string;
  maxPlayers: number;
  isPrivate: boolean;
  status: 'waiting' | 'countdown' | 'in_progress' | 'ended';
  countdown: number;
  players: RoomPlayer[];
  createdAt: number;
  mapId?: string;
  winnerId?: string | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  type: 'text' | 'emote' | 'system';
  emoteId?: string;
  timestamp: number;
}

export interface LeaderboardEntry {
  id: string;
  rank: number;
  playerName: string;
  characterId: string;
  avatarColor: string;
  title: string;
  score: number;
  victories: number;
  matches: number;
  winPercentage: number;
  xp: number;
  isCurrentPlayer?: boolean;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  category: 'racing' | 'cricket' | 'collection' | 'social' | 'combat';
  icon: string;
  rewardCoins: number;
  rewardXp: number;
  progress: number;
  maxProgress: number;
  unlocked: boolean;
}

export interface ShopItem {
  id: string;
  name: string;
  type: 'skin' | 'kart' | 'bat' | 'emote' | 'title';
  description: string;
  price: number;
  currency: 'coins' | 'gems';
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  characterId?: string;
  icon: string;
  previewColor?: string;
  owned: boolean;
}
