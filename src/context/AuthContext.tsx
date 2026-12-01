import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, Character } from '../types';
import { loadStoredProfile, saveStoredProfile, addXpAndCoins } from '../services/storageService';
import { CHARACTERS } from '../data/gameData';
import soundManager from '../audio/SoundEffectsManager';

interface AuthContextType {
  user: UserProfile;
  characters: Character[];
  isLoggedIn: boolean;
  loginWithGoogle: () => Promise<void>;
  loginWithEmail: (email: string, pass: string) => Promise<void>;
  registerWithEmail: (email: string, pass: string, name: string) => Promise<void>;
  logout: () => void;
  updateProfileName: (newName: string) => void;
  selectCharacter: (charId: string) => void;
  claimDailyReward: () => { coins: number; gems: number; streak: number } | null;
  rewardGameEnd: (xp: number, coins: number, won: boolean) => void;
  purchaseItem: (itemId: string, cost: number, currency: 'coins' | 'gems') => boolean;
  unlockCharacter: (charId: string, cost: number) => boolean;
  addFriend: (friendName: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile>(loadStoredProfile());
  const [characters, setCharacters] = useState<Character[]>(CHARACTERS);
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(!!user.email);

  useEffect(() => {
    saveStoredProfile(user);
  }, [user]);

  const loginWithGoogle = async () => {
    soundManager.playClick();
    // Simulated Google OAuth login with high-fidelity profile sync
    const randomSuffix = Math.floor(100 + Math.random() * 900);
    const googleProfile: UserProfile = {
      ...user,
      email: `gamer.${randomSuffix}@gmail.com`,
      displayName: `DesiHero_Google${randomSuffix}`,
      username: `veer_gamer_${randomSuffix}`,
      coins: user.coins + 200, // Google Sign-in bonus!
    };
    setUser(googleProfile);
    setIsLoggedIn(true);
    soundManager.playPowerup();
  };

  const loginWithEmail = async (email: string, pass: string) => {
    soundManager.playClick();
    const username = email.split('@')[0] || 'DesiHero';
    const updated: UserProfile = {
      ...user,
      email,
      username,
      displayName: username.toUpperCase(),
    };
    setUser(updated);
    setIsLoggedIn(true);
    soundManager.playPowerup();
  };

  const registerWithEmail = async (email: string, pass: string, name: string) => {
    soundManager.playClick();
    const updated: UserProfile = {
      ...user,
      email,
      displayName: name || 'Veer Hero',
      username: (name || 'hero').toLowerCase().replace(/\s+/g, '_'),
      coins: user.coins + 300, // Welcome gift coins
    };
    setUser(updated);
    setIsLoggedIn(true);
    soundManager.playPowerup();
  };

  const logout = () => {
    soundManager.playClick();
    const guestProfile: UserProfile = {
      ...user,
      email: undefined,
      username: `Guest_${Math.floor(1000 + Math.random() * 9000)}`,
      displayName: `Guest Player`,
    };
    setUser(guestProfile);
    setIsLoggedIn(false);
  };

  const updateProfileName = (newName: string) => {
    if (!newName.trim()) return;
    setUser(prev => ({
      ...prev,
      displayName: newName.trim(),
      username: newName.trim().toLowerCase().replace(/\s+/g, '_')
    }));
  };

  const selectCharacter = (charId: string) => {
    const char = characters.find(c => c.id === charId);
    if (!char || !char.isUnlocked) return;
    soundManager.playClick();
    setUser(prev => ({
      ...prev,
      selectedCharacterId: charId,
      avatarId: charId,
    }));
  };

  const claimDailyReward = () => {
    const today = new Date().toISOString().split('T')[0];
    if (user.lastDailyClaim === today) {
      return null; // Already claimed today
    }

    const streak = (user.dailyStreak % 7) + 1;
    const baseCoins = 100 * streak;
    const bonusGems = streak === 7 ? 15 : 2;

    const updated = {
      ...user,
      coins: user.coins + baseCoins,
      gems: user.gems + bonusGems,
      dailyStreak: streak,
      lastDailyClaim: today,
    };

    setUser(updated);
    soundManager.playVictory();
    return { coins: baseCoins, gems: bonusGems, streak };
  };

  const rewardGameEnd = (xp: number, coins: number, won: boolean) => {
    const updated = addXpAndCoins(user, xp, coins, won);
    setUser(updated);
  };

  const purchaseItem = (itemId: string, cost: number, currency: 'coins' | 'gems'): boolean => {
    if (currency === 'coins') {
      if (user.coins < cost) return false;
      setUser(prev => ({
        ...prev,
        coins: prev.coins - cost,
        inventory: [...prev.inventory, itemId],
      }));
    } else {
      if (user.gems < cost) return false;
      setUser(prev => ({
        ...prev,
        gems: prev.gems - cost,
        inventory: [...prev.inventory, itemId],
      }));
    }
    soundManager.playPowerup();
    return true;
  };

  const unlockCharacter = (charId: string, cost: number): boolean => {
    if (user.coins < cost) return false;
    setUser(prev => ({
      ...prev,
      coins: prev.coins - cost,
      selectedCharacterId: charId,
      avatarId: charId,
    }));
    setCharacters(prev =>
      prev.map(c => (c.id === charId ? { ...c, isUnlocked: true } : c))
    );
    soundManager.playPowerup();
    return true;
  };

  const addFriend = (friendName: string): boolean => {
    const clean = friendName.trim();
    if (!clean || user.friends.includes(clean)) return false;
    setUser(prev => ({
      ...prev,
      friends: [...prev.friends, clean]
    }));
    soundManager.playClick();
    return true;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        characters,
        isLoggedIn,
        loginWithGoogle,
        loginWithEmail,
        registerWithEmail,
        logout,
        updateProfileName,
        selectCharacter,
        claimDailyReward,
        rewardGameEnd,
        purchaseItem,
        unlockCharacter,
        addFriend,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};
