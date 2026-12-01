import React, { useRef, useEffect, useState } from 'react';
import { GameRoom } from '../../types';
import { useAuth } from '../../context/AuthContext';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { ArrowLeft, Key, Sparkles, Clock } from 'lucide-react';

interface TreasureHuntProps {
  onExit: () => void;
}

interface TileItem {
  type: 'ruby' | 'emerald' | 'sapphire' | 'key' | 'chest' | 'trap';
  collected?: boolean;
}

export const TreasureHuntGame: React.FC<TreasureHuntProps> = ({ onExit }) => {
  const { rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [timeLeft, setTimeLeft] = useState(75);
  const [gemsCollected, setGemsCollected] = useState<{ ruby: boolean; emerald: boolean; sapphire: boolean }>({
    ruby: false,
    emerald: false,
    sapphire: false,
  });
  const [hasKey, setHasKey] = useState(false);
  const [isWon, setIsWon] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // Player position in grid (16 cols x 10 rows)
  const player = useRef({ x: 2, y: 2, px: 100, py: 100 });
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // 16x10 Maze Layout (1 = Wall, 0 = Floor)
  const maze = [
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
    [1,0,0,0,1,0,0,0,0,1,0,0,0,0,0,1],
    [1,0,1,0,1,0,1,1,0,1,0,1,1,1,0,1],
    [1,0,1,0,0,0,0,1,0,0,0,0,0,1,0,1],
    [1,0,1,1,1,1,0,1,1,1,1,1,0,1,0,1],
    [1,0,0,0,0,1,0,0,0,0,0,1,0,0,0,1],
    [1,1,1,0,0,1,1,1,0,1,0,1,1,1,0,1],
    [1,0,0,0,1,0,0,0,0,1,0,0,0,1,0,1],
    [1,0,1,0,0,0,1,1,0,0,0,1,0,0,0,1],
    [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  ];

  // Specific items on grid coordinates
  const itemsRef = useRef<{ [key: string]: TileItem }>({
    '13,1': { type: 'ruby' },
    '1,7': { type: 'emerald' },
    '14,8': { type: 'sapphire' },
    '7,3': { type: 'key' },
    '7,7': { type: 'chest' },
    '4,5': { type: 'trap' },
    '10,5': { type: 'trap' },
  });

  // Countdown timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsGameOver(true);
          soundManager.playDefeat();
          rewardGameEnd(60, 40, false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [rewardGameEnd]);

  // Movement input
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Main 60fps Maze Render Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;
    const tileSize = 50;

    const loop = () => {
      tick++;
      const p = player.current;

      // Smooth Movement
      let dx = 0;
      let dy = 0;
      if (keysPressed.current['arrowleft'] || keysPressed.current['a']) dx -= 1;
      if (keysPressed.current['arrowright'] || keysPressed.current['d']) dx += 1;
      if (keysPressed.current['arrowup'] || keysPressed.current['w']) dy -= 1;
      if (keysPressed.current['arrowdown'] || keysPressed.current['s']) dy += 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.707;
        dy *= 0.707;
      }

      const speed = 3.6;
      const nextX = p.px + dx * speed;
      const nextY = p.py + dy * speed;

      // Check grid tile collision with walls
      const checkWall = (x: number, y: number) => {
        const tx = Math.floor(x / tileSize);
        const ty = Math.floor(y / tileSize);
        return maze[ty] && maze[ty][tx] === 1;
      };

      const pad = 14;
      if (!checkWall(nextX - pad, p.py) && !checkWall(nextX + pad, p.py)) {
        p.px = nextX;
      }
      if (!checkWall(p.px, nextY - pad) && !checkWall(p.px, nextY + pad)) {
        p.py = nextY;
      }

      // Check item tile interaction
      const curTileX = Math.floor(p.px / tileSize);
      const curTileY = Math.floor(p.py / tileSize);
      const itemKey = `${curTileX},${curTileY}`;
      const item = itemsRef.current[itemKey];

      if (item && !item.collected) {
        if (item.type === 'ruby') {
          item.collected = true;
          soundManager.playPowerup();
          setGemsCollected(g => ({ ...g, ruby: true }));
        } else if (item.type === 'emerald') {
          item.collected = true;
          soundManager.playPowerup();
          setGemsCollected(g => ({ ...g, emerald: true }));
        } else if (item.type === 'sapphire') {
          item.collected = true;
          soundManager.playPowerup();
          setGemsCollected(g => ({ ...g, sapphire: true }));
        } else if (item.type === 'key') {
          item.collected = true;
          soundManager.playVictory();
          setHasKey(true);
        } else if (item.type === 'trap') {
          soundManager.playHurt();
          setTimeLeft(t => Math.max(0, t - 5)); // trap costs 5 seconds
        } else if (item.type === 'chest') {
          // Can only open chest if player has key + 3 gems!
          if (hasKey && gemsCollected.ruby && gemsCollected.emerald && gemsCollected.sapphire) {
            item.collected = true;
            setIsWon(true);
            setIsGameOver(true);
            soundManager.playVictory();
            confetti({ particleCount: 180, spread: 90 });
            rewardGameEnd(350, 300, true);
          }
        }
      }

      // -------------------------------------------------------------
      // DRAW ANCIENT TEMPLE MAZE
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // Floor stone tiles
      ctx.fillStyle = '#292524';
      ctx.fillRect(0, 0, 800, 520);

      for (let r = 0; r < 10; r++) {
        for (let c = 0; c < 16; c++) {
          const isWall = maze[r][c] === 1;
          const x = c * tileSize;
          const y = r * tileSize;

          if (isWall) {
            // Carved Temple Stone Block
            ctx.fillStyle = '#44403C';
            ctx.fillRect(x, y, tileSize, tileSize);
            ctx.strokeStyle = '#1C1917';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, y, tileSize, tileSize);
            // Ancient glyph etching
            ctx.fillStyle = '#78716C';
            ctx.fillRect(x + 10, y + 10, 30, 4);
            ctx.fillRect(x + 20, y + 10, 4, 30);
          } else {
            // Sandstone chamber floor
            ctx.fillStyle = '#78350F';
            ctx.fillRect(x, y, tileSize, tileSize);
            ctx.strokeStyle = '#92400E';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, tileSize, tileSize);
          }
        }
      }

      // Draw Items & Chest
      Object.entries(itemsRef.current).forEach(([k, it]) => {
        if (it.collected) return;
        const [cx, cy] = k.split(',').map(Number);
        const ix = cx * tileSize + 25;
        const iy = cy * tileSize + 25;

        ctx.save();
        ctx.translate(ix, iy);

        if (it.type === 'ruby') {
          ctx.font = '24px sans-serif';
          ctx.fillText('💎', -12, 8);
        } else if (it.type === 'emerald') {
          ctx.font = '24px sans-serif';
          ctx.fillText('🟢', -12, 8);
        } else if (it.type === 'sapphire') {
          ctx.font = '24px sans-serif';
          ctx.fillText('🔷', -12, 8);
        } else if (it.type === 'key') {
          ctx.font = '26px sans-serif';
          ctx.fillText('🗝️', -12, 8);
        } else if (it.type === 'chest') {
          ctx.font = '30px sans-serif';
          ctx.fillText('🏺', -15, 10);
        } else if (it.type === 'trap') {
          ctx.font = '20px sans-serif';
          ctx.fillText('⚠️', -10, 6);
        }

        ctx.restore();
      });

      // Draw Player Hero (Kavya / Veer) with flickering torch lantern light
      const lx = p.px;
      const ly = p.py;

      // Torch Light Radius Radial Gradient
      const torchGrad = ctx.createRadialGradient(lx, ly, 20, lx, ly, 160 + Math.sin(tick * 0.2) * 8);
      torchGrad.addColorStop(0, 'rgba(251, 191, 36, 0.25)');
      torchGrad.addColorStop(0.7, 'rgba(245, 158, 11, 0.08)');
      torchGrad.addColorStop(1, 'rgba(0, 0, 0, 0.55)');
      ctx.fillStyle = torchGrad;
      ctx.fillRect(0, 0, 800, 520);

      // Hero Sprite
      ctx.save();
      ctx.translate(lx, ly);
      ctx.beginPath();
      ctx.arc(0, 0, 15, 0, Math.PI * 2);
      ctx.fillStyle = '#3B82F6';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#FFFFFF';
      ctx.stroke();

      // Torch in hand
      ctx.fillStyle = '#F59E0B';
      ctx.beginPath();
      ctx.arc(12, -6, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (!isGameOver) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [hasKey, gemsCollected, isGameOver, rewardGameEnd]);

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

        {/* 3 Navratna Gems Status */}
        <div className="flex items-center gap-2 bg-slate-800 px-4 py-1.5 rounded-xl border border-slate-700">
          <span className="text-xs font-bold text-slate-300">Gems:</span>
          <span className={`text-base ${gemsCollected.ruby ? 'opacity-100' : 'opacity-25'}`}>💎</span>
          <span className={`text-base ${gemsCollected.emerald ? 'opacity-100' : 'opacity-25'}`}>🟢</span>
          <span className={`text-base ${gemsCollected.sapphire ? 'opacity-100' : 'opacity-25'}`}>🔷</span>
          <span className="border-r border-slate-600 h-4 mx-1"></span>
          <span className={`text-base ${hasKey ? 'opacity-100' : 'opacity-25'}`}>🗝️</span>
        </div>

        {/* Countdown */}
        <div className="flex items-center gap-1.5 bg-slate-800 px-4 py-1.5 rounded-xl border border-slate-700">
          <Clock className="w-4 h-4 text-amber-400" />
          <span className="text-xl font-black text-amber-300">{timeLeft}s</span>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full aspect-[800/500] max-h-[65vh] bg-stone-900 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={500}
          className="w-full h-full object-contain"
        />

        {/* Game Over Dialog */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 z-30">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="text-5xl mb-2">{isWon ? '🏺' : '⏳'}</div>
              <h2 className="text-3xl font-black text-slate-950 uppercase mb-1">
                {isWon ? 'VAULT UNLOCKED!' : 'TIME RAN OUT!'}
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                {isWon
                  ? 'You collected all 3 Sacred Jewels, the Golden Key, and unlocked the Vikramaditya Vault!'
                  : 'The temple passage sealed shut! Try again!'}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsGameOver(false);
                    setIsWon(false);
                    setTimeLeft(75);
                    setGemsCollected({ ruby: false, emerald: false, sapphire: false });
                    setHasKey(false);
                    player.current = { x: 2, y: 2, px: 100, py: 100 };
                    Object.values(itemsRef.current).forEach(it => { it.collected = false; });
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

      <div className="text-xs text-slate-600 font-bold mt-2">
        Controls: Arrow Keys or W-A-S-D to Navigate Maze | Find 3 Gems (💎🟢🔷) + Key (🗝️) to open Vault (🏺)!
      </div>
    </div>
  );
};

export default TreasureHuntGame;
