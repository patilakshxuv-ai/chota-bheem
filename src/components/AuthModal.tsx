import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import { X, Mail, Lock, User, LogIn, Sparkles } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { loginWithGoogle, loginWithEmail, registerWithEmail } = useAuth();
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError('Please fill in email and password!');
      return;
    }

    try {
      if (isRegister) {
        await registerWithEmail(email, password, name || 'DesiHero');
      } else {
        await loginWithEmail(email, password);
      }
      onClose();
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    }
  };

  const handleGoogle = async () => {
    try {
      await loginWithGoogle();
      onClose();
    } catch (err: any) {
      setError('Google Sign-in failed');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in select-none">
      <div className="bg-gradient-to-b from-amber-300 via-orange-400 to-amber-500 rounded-3xl border-4 border-slate-950 p-6 max-w-md w-full shadow-2xl cartoon-card relative">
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

        {/* Modal Header */}
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-amber-200 border-3 border-slate-950 rounded-2xl mx-auto flex items-center justify-center text-3xl mb-2 shadow animate-bounce">
            🦁
          </div>
          <h3 className="text-2xl sm:text-3xl font-black text-slate-950 uppercase tracking-tight">
            {isRegister ? 'Join ToonMela Arena' : 'Welcome Back Hero'}
          </h3>
          <p className="text-xs text-slate-950 font-black">
            Sync your multiplayer trophies, rank titles, and coins across devices!
          </p>
        </div>

        {error && (
          <div className="mb-4 p-2.5 bg-red-600 text-white text-xs font-black rounded-xl text-center border-2 border-slate-950">
            {error}
          </div>
        )}

        {/* 1-Click Google Login Button */}
        <button
          onClick={handleGoogle}
          className="w-full py-3 bg-white hover:bg-slate-50 text-slate-900 font-black rounded-xl border-3 border-slate-950 cartoon-btn text-sm flex items-center justify-center gap-2 shadow-md mb-4"
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          CONTINUE WITH GOOGLE
        </button>

        <div className="flex items-center gap-2 my-4">
          <div className="flex-1 border-t-2 border-slate-950/20"></div>
          <span className="text-[10px] font-black text-slate-900 uppercase">Or with Email</span>
          <div className="flex-1 border-t-2 border-slate-950/20"></div>
        </div>

        {/* Email Form */}
        <form onSubmit={handleSubmit} className="space-y-3">
          {isRegister && (
            <div>
              <label className="text-[11px] font-black text-slate-950 uppercase block mb-1">
                Player Display Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. VeerWarrior"
                  className="w-full bg-white border-2 border-slate-950 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="text-[11px] font-black text-slate-950 uppercase block mb-1">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="hero@anandpur.com"
                className="w-full bg-white border-2 border-slate-950 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-black text-slate-950 uppercase block mb-1">
              Secret Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white border-2 border-slate-950 rounded-xl pl-9 pr-3 py-2 text-xs font-bold text-slate-900 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 bg-slate-950 hover:bg-slate-900 text-amber-300 font-black rounded-xl border-3 border-amber-300 cartoon-btn text-sm flex items-center justify-center gap-2 shadow-lg mt-2"
          >
            <LogIn className="w-4 h-4" />
            {isRegister ? 'CREATE HERO ACCOUNT' : 'LOGIN TO ARENA'}
          </button>
        </form>

        {/* Toggle Register / Login */}
        <div className="mt-4 text-center">
          <button
            onClick={() => {
              soundManager.playClick();
              setIsRegister(!isRegister);
            }}
            className="text-xs font-black text-slate-950 underline hover:text-orange-950"
          >
            {isRegister ? 'Already have an account? Sign In' : 'New Hero? Create an Account (+300 🪙 Bonus)'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AuthModal;
