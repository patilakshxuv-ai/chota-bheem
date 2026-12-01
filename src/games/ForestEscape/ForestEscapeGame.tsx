import React, { useRef, useEffect, useState } from 'react';
import { GameRoom } from '../../types';
import { useAuth } from '../../context/AuthContext';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { ArrowLeft, Flame, Shield, Clock, Sparkles } from 'lucide-react';

interface ForestEscapeProps {
  onExit: () => void;
}

interface WoodLog {
  id: string;
  x: number;
  y: number;
  collected?: boolean;
}

interface ShadowBeast {
  id: string;
  x: number;
  y: number;
  hp: number;
  vx: number;
  vy: number;
}

export const ForestEscapeGame: React.FC<ForestEscapeProps> = ({ onExit }) => {
  const { rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [timeLeft, setTimeLeft] = useState(60); // 60s until dawn
  const [bonfireHealth, setBonfireHealth] = useState(100);
  const [woodCarried, setWoodCarried] = useState(0);
  const [raftProgress, setRaftProgress] = useState(0); // 0 to 4
  const [isGameOver, setIsGameOver] = useState(false);
  const [isWon, setIsWon] = useState(false);

  // Player position
  const player = useRef({ x: 400, y: 320 });
  const keys = useRef<{ [key: string]: boolean }>({});

  const logsRef = useRef<WoodLog[]>([
    { id: 'w1', x: 120, y: 120 },
    { id: 'w2', x: 680, y: 140 },
    { id: 'w3', x: 140, y: 420 },
    { id: 'w4', x: 690, y: 400 },
    { id: 'w5', x: 400, y: 100 },
  ]);

  const beastsRef = useRef<ShadowBeast[]>([]);

  // Timer countdown
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsGameOver(true);
          setIsWon(true);
          soundManager.playVictory();
          confetti({ particleCount: 160, spread: 80 });
          rewardGameEnd(350, 300, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [rewardGameEnd]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        throwFirecracker();
      }
    };
    const onUp = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const throwFirecracker = () => {
    soundManager.playPowerup();
    // Scares away nearest beast
    const p = player.current;
    beastsRef.current.forEach(b => {
      const d = Math.hypot(b.x - p.x, b.y - p.y);
      if (d < 140) {
        // Knock beast away
        const ang = Math.atan2(b.y - p.y, b.x - p.x);
        b.x += Math.cos(ang) * 120;
        b.y += Math.sin(ang) * 120;
        soundManager.playDholakBoom();
      }
    });
  };

  // Main 60fps Survival Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    const loop = () => {
      tick++;
      const p = player.current;

      // Player Movement
      let dx = 0;
      let dy = 0;
      if (keys.current['arrowleft'] || keys.current['a']) dx -= 1;
      if (keys.current['arrowright'] || keys.current['d']) dx += 1;
      if (keys.current['arrowup'] || keys.current['w']) dy -= 1;
      if (keys.current['arrowdown'] || keys.current['s']) dy += 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.707;
        dy *= 0.707;
      }

      p.x = Math.max(50, Math.min(750, p.x + dx * 4.2));
      p.y = Math.max(50, Math.min(470, p.y + dy * 4.2));

      // Deplete Bonfire slowly over time
      if (tick % 60 === 0) {
        setBonfireHealth(h => {
          const nextH = h - 2;
          if (nextH <= 0 && !isGameOver) {
            setIsGameOver(true);
            setIsWon(false);
            soundManager.playDefeat();
            rewardGameEnd(50, 30, false);
          }
          return Math.max(0, nextH);
        });
      }

      // Collect Firewood Logs
      logsRef.current.forEach(log => {
        if (!log.collected && Math.hypot(log.x - p.x, log.y - p.y) < 34) {
          log.collected = true;
          soundManager.playLaddooCollect();
          setWoodCarried(w => Math.min(3, w + 1));
        }
      });

      // Deposit Wood at Central Bonfire (around 400, 260)
      if (woodCarried > 0 && Math.hypot(p.x - 400, p.y - 260) < 55) {
        soundManager.playPowerup();
        setBonfireHealth(h => Math.min(100, h + woodCarried * 20));
        setRaftProgress(r => Math.min(4, r + woodCarried));
        setWoodCarried(0);

        // Respawn new wood logs in forest
        logsRef.current.push({
          id: 'w_' + Date.now(),
          x: 80 + Math.random() * 640,
          y: 80 + Math.random() * 360,
        });
      }

      // Spawn Shadow Beasts
      if (tick % 180 === 0 && beastsRef.current.length < 5) {
        const side = Math.floor(Math.random() * 4);
        let bx = 0, by = 0;
        if (side === 0) { bx = Math.random() * 800; by = 20; }
        else if (side === 1) { bx = Math.random() * 800; by = 500; }
        else if (side === 2) { bx = 20; by = Math.random() * 520; }
        else { bx = 780; by = Math.random() * 520; }

        beastsRef.current.push({
          id: 'b_' + Date.now(),
          x: bx,
          y: by,
          hp: 1,
          vx: 0,
          vy: 0,
        });
      }

      // Shadow beasts creep toward central bonfire
      beastsRef.current.forEach(b => {
        const ang = Math.atan2(260 - b.y, 400 - b.x);
        b.x += Math.cos(ang) * 1.4;
        b.y += Math.sin(ang) * 1.4;

        // If beast touches bonfire, it drains heat!
        if (Math.hypot(b.x - 400, b.y - 260) < 40) {
          setBonfireHealth(h => Math.max(0, h - 8));
          soundManager.playHurt();
          b.x = 20;
          b.y = 20;
        }
      });

      // -------------------------------------------------------------
      // DRAW SPOOKY JUNGLE & BONFIRE
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // Dark Forest Floor
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, 800, 520);

      // Spooky Sal Trees
      ctx.fillStyle = '#022C22';
      for (let tx = 60; tx < 800; tx += 120) {
        ctx.fillRect(tx, 0, 20, 520);
      }

      // Central Bonfire Light Radius
      const fireRad = 120 + (bonfireHealth / 100) * 100 + Math.sin(tick * 0.2) * 10;
      const fireGrad = ctx.createRadialGradient(400, 260, 20, 400, 260, fireRad);
      fireGrad.addColorStop(0, 'rgba(245, 158, 11, 0.45)');
      fireGrad.addColorStop(0.6, 'rgba(239, 68, 68, 0.15)');
      fireGrad.addColorStop(1, 'rgba(15, 23, 42, 0.85)');
      ctx.fillStyle = fireGrad;
      ctx.fillRect(0, 0, 800, 520);

      // Central Bonfire Embers & Flames
      ctx.beginPath();
      ctx.arc(400, 260, 28, 0, Math.PI * 2);
      ctx.fillStyle = '#78350F'; // Stone hearth
      ctx.fill();

      // Dancing Fire Flame
      ctx.fillStyle = '#FF6B00';
      ctx.beginPath();
      ctx.moveTo(385, 265);
      ctx.lineTo(400, 230 + Math.sin(tick * 0.3) * 8);
      ctx.lineTo(415, 265);
      ctx.fill();
      ctx.fillStyle = '#FEF08A';
      ctx.beginPath();
      ctx.arc(400, 258, 10, 0, Math.PI * 2);
      ctx.fill();

      // Draw Logs scattered
      logsRef.current.forEach(log => {
        if (log.collected) return;
        ctx.fillStyle = '#B45309';
        ctx.fillRect(log.x - 12, log.y - 6, 24, 12);
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#78350F';
        ctx.strokeRect(log.x - 12, log.y - 6, 24, 12);
      });

      // Draw Shadow Beasts (Glowing Red Eyes in dark)
      beastsRef.current.forEach(b => {
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = '#1E1B4B';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();
        // Red Eyes
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.arc(-5, -3, 3, 0, Math.PI * 2);
        ctx.arc(5, -3, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });

      // Draw Player Hero with Lantern
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fillStyle = '#FF6B00';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Show carried logs on back
      if (woodCarried > 0) {
        ctx.fillStyle = '#B45309';
        ctx.fillRect(-8, -26, 16, 8);
      }
      ctx.restore();

      if (!isGameOver) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [woodCarried, bonfireHealth, isGameOver, rewardGameEnd]);

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none">
      {/* Top HUD */}
      <div className="w-full bg-slate-900/95 text-white px-5 py-3 rounded-2xl border-4 border-slate-900 shadow-xl mb-3 flex items-center justify-between">
        <button
          onClick={() => {
            soundManager.playClick();
            onExit();
          }}
          className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl cartoon-btn text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Exit
        </button>

        {/* Bonfire Health Bar */}
        <div className="flex items-center gap-2">
          <Flame className="w-5 h-5 text-orange-500 animate-bounce" />
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase">Village Bonfire</div>
            <div className="w-36 h-4 bg-slate-800 rounded-full border border-orange-500 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-600 to-amber-400 transition-all"
                style={{ width: `${bonfireHealth}%` }}
              />
            </div>
          </div>
        </div>

        {/* Wood Carried & Time Until Dawn */}
        <div className="flex items-center gap-3">
          <div className="bg-slate-800 px-3 py-1 rounded-xl border border-slate-700 text-xs font-bold text-amber-300">
            🪵 Logs: {woodCarried}/3
          </div>
          <div className="flex items-center gap-1 bg-slate-800 px-3 py-1 rounded-xl border border-slate-700">
            <Clock className="w-4 h-4 text-amber-400" />
            <span className="text-lg font-black text-amber-300">{timeLeft}s to Dawn</span>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full aspect-[800/520] max-h-[65vh] bg-slate-950 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-full object-contain"
        />

        {/* Game Over / Win Dialog */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 z-30">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="text-5xl mb-2">{isWon ? '🌅' : '💀'}</div>
              <h2 className="text-3xl font-black text-slate-950 uppercase mb-1">
                {isWon ? 'SUNRISE! YOU ESCAPED!' : 'BONFIRE EXTINGUISHED!'}
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                {isWon
                  ? 'Dawn arrived! The shadow beasts retreated and the village raft sailed safely!'
                  : 'The darkness overtook the camp! Try again!'}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsGameOver(false);
                    setIsWon(false);
                    setTimeLeft(60);
                    setBonfireHealth(100);
                    setWoodCarried(0);
                    beastsRef.current = [];
                  }}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-xl cartoon-btn"
                >
                  Try Again
                </button>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    onExit();
                  }}
                  className="flex-1 py-3 bg-slate-800 hover:bg-slate-700 text-white font-black rounded-xl cartoon-btn"
                >
                  Back to Hub
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="w-full flex justify-between items-center text-xs text-slate-600 font-bold mt-2">
        <span>Controls: Arrow Keys or W-A-S-D to Move | Collect 🪵 Logs & Bring to Center 🔥 Bonfire</span>
        <button
          onClick={throwFirecracker}
          className="px-4 py-1.5 bg-red-600 text-white font-black rounded-xl cartoon-btn text-xs"
        >
          🎆 Throw Firecracker [Space]
        </button>
      </div>
    </div>
  );
};

export default ForestEscapeGame;
