import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { SHOP_ITEMS } from '../data/gameData';
import soundManager from '../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { X, ShoppingBag, Sparkles, Check, Lock } from 'lucide-react';

interface CosmeticShopProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CosmeticShop: React.FC<CosmeticShopProps> = ({ isOpen, onClose }) => {
  const { user, purchaseItem } = useAuth();
  const [activeCategory, setActiveCategory] = useState<'all' | 'skin' | 'bat' | 'kart' | 'emote'>('all');
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const filteredItems = SHOP_ITEMS.filter(it =>
    activeCategory === 'all' ? true : it.type === activeCategory
  );

  const handleBuy = (item: any) => {
    soundManager.playClick();
    if (user.inventory.includes(item.id)) return;

    const ok = purchaseItem(item.id, item.price, item.currency);
    if (ok) {
      soundManager.playPowerup();
      confetti({ particleCount: 100, spread: 60 });
      setToastMsg(`Successfully acquired ${item.name}!`);
    } else {
      soundManager.playHurt();
      setToastMsg(`Not enough ${item.currency === 'coins' ? 'Coins 🪙' : 'Gems 💎'}! Win more matches to earn!`);
    }
    setTimeout(() => setToastMsg(null), 3000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-gradient-to-b from-amber-300 via-orange-400 to-amber-500 rounded-3xl border-4 border-slate-950 p-6 max-w-3xl w-full shadow-2xl cartoon-card relative max-h-[90vh] overflow-y-auto no-scrollbar">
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

        {/* Shop Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-amber-200 border-3 border-slate-950 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-2 shadow animate-bounce">
            🛍️
          </div>
          <h3 className="text-2xl sm:text-4xl font-black text-slate-950 uppercase tracking-tight">
            Anandpur Toon Bazaar
          </h3>
          <p className="text-xs text-slate-950 font-black">
            100% Ethical Cosmetic Shop • Unlock with earned gameplay coins • No pay-to-win!
          </p>

          {/* User Currency Balance */}
          <div className="flex items-center justify-center gap-4 mt-3">
            <span className="bg-amber-100 border-2 border-slate-950 px-3.5 py-1 rounded-xl text-xs font-black shadow-sm">
              🪙 Your Balance: {user.coins.toLocaleString()}
            </span>
            <span className="bg-blue-100 border-2 border-slate-950 px-3.5 py-1 rounded-xl text-xs font-black shadow-sm">
              💎 Gems: {user.gems}
            </span>
          </div>
        </div>

        {/* Feedback Toast */}
        {toastMsg && (
          <div className="mb-4 p-3 bg-slate-950 text-amber-300 rounded-xl text-center text-xs font-black border border-amber-400">
            {toastMsg}
          </div>
        )}

        {/* Categories Bar */}
        <div className="flex flex-wrap justify-center gap-2 mb-6">
          {[
            { id: 'all', label: 'All Items' },
            { id: 'skin', label: 'Hero Skins 👘' },
            { id: 'bat', label: 'Cricket Bats 🏏' },
            { id: 'kart', label: 'Karts 🏎️' },
            { id: 'emote', label: 'Emotes 💃' },
          ].map(cat => (
            <button
              key={cat.id}
              onClick={() => {
                soundManager.playClick();
                setActiveCategory(cat.id as any);
              }}
              className={`px-4 py-1.5 rounded-xl text-xs font-black cartoon-btn ${
                activeCategory === cat.id
                  ? 'bg-slate-950 text-amber-300 border-2 border-amber-300'
                  : 'bg-white text-slate-800 border-2 border-slate-950'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {filteredItems.map(item => {
            const isOwned = user.inventory.includes(item.id) || item.owned;

            return (
              <div
                key={item.id}
                className="bg-white rounded-2xl border-3 border-slate-950 p-4 shadow-md flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300">
                      {item.rarity}
                    </span>
                    <span className="text-2xl">{item.icon}</span>
                  </div>

                  <h4 className="font-black text-slate-950 text-sm mb-1">{item.name}</h4>
                  <p className="text-[11px] font-bold text-slate-600 mb-3">{item.description}</p>
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900">
                    {item.price} {item.currency === 'coins' ? '🪙' : '💎'}
                  </span>

                  <button
                    onClick={() => handleBuy(item)}
                    disabled={isOwned}
                    className={`px-3 py-1.5 rounded-xl font-black text-xs cartoon-btn ${
                      isOwned
                        ? 'bg-emerald-100 text-emerald-800 border-2 border-emerald-500 cursor-not-allowed'
                        : user.coins >= item.price
                        ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 border-2 border-slate-950'
                        : 'bg-slate-200 text-slate-500 border border-slate-400 cursor-not-allowed'
                    }`}
                  >
                    {isOwned ? 'OWNED ✅' : 'BUY'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CosmeticShop;
