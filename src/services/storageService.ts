// Persistent Storage & Firebase-Ready State Layer
import { UserProfile } from '../types';

const STORAGE_KEY = 'toondb_user_profile_v1';
const GUEST_ID_KEY = 'toondb_guest_id_v1';

export const createDefaultProfile = (customName?: string): UserProfile => {
  const guestNum = Math.floor(1000 + Math.random() * 9000);
  return {
    id: 'user_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 6),
    username: customName || `DesiHero_${guestNum}`,
    displayName: customName || `Veer Fans ${guestNum}`,
    email: undefined,
    avatarId: 'veer',
    selectedCharacterId: 'veer',
    level: 1,
    xp: 120,
    xpToNextLevel: 300,
    coins: 500, // Starter bonus!
    gems: 25,
    victories: 3,
    matchesPlayed: 5,
    winRate: 60,
    rankTitle: 'Village Cadet',
    dailyStreak: 1,
    lastDailyClaim: null,
    achievements: ['first_laddoo', 'first_multiplayer_win'],
    friends: ['DesiRacer_Bunty', 'TaraJungleQueen'],
    inventory: ['bat_golden_willow', 'emote_bhangra'],
    createdAt: new Date().toISOString(),
  };
};

export const loadStoredProfile = (): UserProfile => {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      return JSON.parse(data);
    }
  } catch (err) {
    console.warn('Could not read user profile from localStorage:', err);
  }
  const defaultProf = createDefaultProfile();
  saveStoredProfile(defaultProf);
  return defaultProf;
};

export const saveStoredProfile = (profile: UserProfile): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (err) {
    console.error('Failed to save profile to localStorage:', err);
  }
};

// Calculate level and rank based on XP
export const addXpAndCoins = (
  current: UserProfile,
  xpEarned: number,
  coinsEarned: number,
  isVictory: boolean = false
): UserProfile => {
  let newXp = current.xp + xpEarned;
  let newLevel = current.level;
  let xpReq = current.xpToNextLevel;

  while (newXp >= xpReq) {
    newXp -= xpReq;
    newLevel += 1;
    xpReq = Math.floor(xpReq * 1.35);
  }

  const newCoins = current.coins + coinsEarned;
  const newVictories = current.victories + (isVictory ? 1 : 0);
  const newMatches = current.matchesPlayed + 1;
  const newWinRate = Math.round((newVictories / newMatches) * 100);

  // Dynamic rank titles based on level
  let rankTitle = 'Village Cadet';
  if (newLevel >= 15) rankTitle = 'Maharaja of Games';
  else if (newLevel >= 10) rankTitle = 'Toon Samrat';
  else if (newLevel >= 7) rankTitle = 'Akhada Baahubali';
  else if (newLevel >= 4) rankTitle = 'Gully Champion';
  else if (newLevel >= 2) rankTitle = 'Sundarvan Scout';

  const updated: UserProfile = {
    ...current,
    level: newLevel,
    xp: newXp,
    xpToNextLevel: xpReq,
    coins: newCoins,
    victories: newVictories,
    matchesPlayed: newMatches,
    winRate: newWinRate,
    rankTitle,
  };

  saveStoredProfile(updated);
  return updated;
};
