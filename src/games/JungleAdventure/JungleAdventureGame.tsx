import React, { useRef, useEffect, useState } from 'react';
import { GameRoom } from '../../types';
import { useAuth } from '../../context/AuthContext';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { ArrowLeft, Heart, Zap, Sparkles, Trophy } from 'lucide-react';

interface JungleAdventureProps {
  room?: GameRoom | null;
  onExit: () => void;
  isSolo?: boolean;
}

interface Obstacle {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'spike' | 'croc' | 'bamboo';
  passed?: boolean;
}

interface Collectible {
  x: number;
  y: number;
  type: 'coin' | 'laddoo' | 'feather';
  collected?: boolean;
}

export const JungleAdventureGame: React.FC<JungleAdventureProps> = ({ onExit }) => {
  const { rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [score, setScore] = useState(0);
  const [distance, setDistance] = useState(0);
  const [lives, setLives] = useState(3);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isInvincible, setIsInvincible] = useState(false);

  // Player physics
  const player = useRef({
    x: 120,
    y: 360,
    vy: 0,
    width: 36,
    height: 48,
    isGrounded: true,
    isSliding: false,
    jumpCount: 0,
    invincibleTimer: 0,
  });

  const obstaclesRef = useRef<Obstacle[]>([]);
  const collectiblesRef = useRef<Collectible[]>([]);
  const ghostRivalRef = useRef({ x: 120, y: 360, distance: 0 });

  // Handle Jump & Slide
  const handleJump = () => {
    const p = player.current;
    if (p.jumpCount < 2) {
      soundManager.playJump();
      p.vy = -12.5;
      p.isGrounded = false;
      p.jumpCount++;
      p.isSliding = false;
    }
  };

  const handleSlide = () => {
    const p = player.current;
    if (p.isGrounded) {
      p.isSliding = true;
      setTimeout(() => {
        p.isSliding = false;
      }, 600);
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        handleJump();
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        handleSlide();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Main 60fps Runner Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;
    let groundY = 380;
    let gameSpeed = 5.8;

    const loop = () => {
      tick++;
      const p = player.current;
      const ghost = ghostRivalRef.current;

      // Update distance & game speed progression
      setDistance(prev => prev + 1);
      gameSpeed = 5.8 + Math.min(4, tick / 2500);

      // Ghost rival pace
      ghost.distance += gameSpeed * (0.95 + Math.sin(tick * 0.05) * 0.1);

      // Player Gravity & Jump Physics
      p.y += p.vy;
      p.vy += 0.65; // gravity

      if (p.y >= groundY - (p.isSliding ? 24 : 48)) {
        p.y = groundY - (p.isSliding ? 24 : 48);
        p.vy = 0;
        p.isGrounded = true;
        p.jumpCount = 0;
      }

      // Invincibility countdown
      if (p.invincibleTimer > 0) {
        p.invincibleTimer--;
        if (p.invincibleTimer <= 0) setIsInvincible(false);
      }

      // Spawn Obstacles
      if (tick % 110 === 0) {
        const types: Array<'spike' | 'croc' | 'bamboo'> = ['spike', 'croc', 'bamboo'];
        const pick = types[Math.floor(Math.random() * types.length)];
        obstaclesRef.current.push({
          x: 820,
          y: pick === 'bamboo' ? groundY - 70 : groundY - 32,
          width: pick === 'croc' ? 48 : 32,
          height: pick === 'bamboo' ? 38 : 32,
          type: pick,
        });
      }

      // Spawn Collectibles
      if (tick % 70 === 0) {
        collectiblesRef.current.push({
          x: 820,
          y: groundY - (Math.random() > 0.5 ? 40 : 100),
          type: Math.random() > 0.85 ? 'feather' : (Math.random() > 0.5 ? 'laddoo' : 'coin'),
        });
      }

      // Move & filter obstacles
      for (let i = obstaclesRef.current.length - 1; i >= 0; i--) {
        const obs = obstaclesRef.current[i];
        obs.x -= gameSpeed;

        // Collision check with player
        const hitX = p.x + 30 > obs.x && p.x < obs.x + obs.width;
        let hitY = false;

        if (obs.type === 'bamboo') {
          // Can slide under bamboo!
          hitY = !p.isSliding && p.y < obs.y + obs.height;
        } else {
          hitY = p.y + (p.isSliding ? 24 : 48) > obs.y + 6;
        }

        if (hitX && hitY && !obs.passed) {
          obs.passed = true;
          if (p.invincibleTimer > 0) {
            // Shatter obstacle
            soundManager.playPowerup();
            setScore(s => s + 50);
          } else {
            soundManager.playHurt();
            setLives(l => {
              const newL = l - 1;
              if (newL <= 0) {
                setIsGameOver(true);
                soundManager.playDefeat();
                rewardGameEnd(80, 50, false);
              }
              return newL;
            });
          }
        }

        if (obs.x < -60) obstaclesRef.current.splice(i, 1);
      }

      // Move & filter collectibles
      for (let i = collectiblesRef.current.length - 1; i >= 0; i--) {
        const item = collectiblesRef.current[i];
        item.x -= gameSpeed;

        const d = Math.hypot(item.x - p.x, item.y - (p.y - 15));
        if (d < 36 && !item.collected) {
          item.collected = true;
          if (item.type === 'feather') {
            soundManager.playPowerup();
            p.invincibleTimer = 300; // 5 seconds
            setIsInvincible(true);
            setScore(s => s + 100);
          } else if (item.type === 'laddoo') {
            soundManager.playLaddooCollect();
            setScore(s => s + 30);
          } else {
            soundManager.playClick();
            setScore(s => s + 10);
          }
          collectiblesRef.current.splice(i, 1);
        }

        if (item.x < -40) collectiblesRef.current.splice(i, 1);
      }

      // -------------------------------------------------------------
      // DRAW PARALLAX SUNDARVAN JUNGLE
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // Sky
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 300);
      skyGrad.addColorStop(0, '#0284C7');
      skyGrad.addColorStop(1, '#6EE7B7');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 800, 520);

      // Distant Hills (Slow Parallax)
      ctx.fillStyle = '#059669';
      for (let h = 0; h < 3; h++) {
        const hOffset = ((tick * 0.5 + h * 300) % 900) - 100;
        ctx.beginPath();
        ctx.arc(800 - hOffset, 320, 180, Math.PI, 0);
        ctx.fill();
      }

      // Sundarvan Banyan Trees (Mid Parallax)
      ctx.fillStyle = '#047857';
      for (let t = 0; t < 5; t++) {
        const tOffset = ((tick * 2 + t * 200) % 1000) - 100;
        ctx.fillRect(800 - tOffset, 180, 24, 200);
        ctx.beginPath();
        ctx.arc(800 - tOffset + 12, 180, 60, 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground (Lush Moss & Earth)
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, groundY, 800, 140);
      ctx.fillStyle = '#78350F';
      ctx.fillRect(0, groundY + 16, 800, 124);

      // Ground stones/grass tufts moving fast
      ctx.fillStyle = '#4ADE80';
      for (let g = 0; g < 12; g++) {
        const gX = ((tick * gameSpeed + g * 80) % 860) - 30;
        ctx.fillRect(800 - gX, groundY, 14, 6);
      }

      // Render Obstacles
      obstaclesRef.current.forEach(obs => {
        if (obs.type === 'croc') {
          // Marsh Crocodile snapping!
          ctx.fillStyle = '#166534';
          ctx.beginPath();
          ctx.roundRect(obs.x, obs.y, obs.width, obs.height, 8);
          ctx.fill();
          ctx.fillStyle = '#FEF08A';
          ctx.font = 'bold 20px sans-serif';
          ctx.fillText('🐊', obs.x + 6, obs.y + 24);
        } else if (obs.type === 'bamboo') {
          // Hanging Thorny Bamboo
          ctx.fillStyle = '#854D0E';
          ctx.fillRect(obs.x, obs.y, obs.width, obs.height);
          ctx.fillStyle = '#15803D';
          ctx.beginPath();
          ctx.moveTo(obs.x + 8, obs.y + obs.height);
          ctx.lineTo(obs.x + 16, obs.y + obs.height + 14);
          ctx.lineTo(obs.x + 24, obs.y + obs.height);
          ctx.fill();
        } else {
          // Sharp Spikes
          ctx.fillStyle = '#475569';
          for (let s = 0; s < 3; s++) {
            ctx.beginPath();
            ctx.moveTo(obs.x + s * 11, obs.y + obs.height);
            ctx.lineTo(obs.x + s * 11 + 5.5, obs.y);
            ctx.lineTo(obs.x + s * 11 + 11, obs.y + obs.height);
            ctx.fill();
          }
        }
      });

      // Render Collectibles
      collectiblesRef.current.forEach(it => {
        ctx.save();
        ctx.translate(it.x, it.y);
        if (it.type === 'feather') {
          ctx.font = '24px sans-serif';
          ctx.fillText('🪶', -12, 10);
        } else if (it.type === 'laddoo') {
          ctx.beginPath();
          ctx.arc(0, 0, 13, 0, Math.PI * 2);
          ctx.fillStyle = '#FF6B00';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#7C2D12';
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.fillRect(-2, -6, 4, 3);
        } else {
          // Gold Coin
          ctx.beginPath();
          ctx.arc(0, 0, 10, 0, Math.PI * 2);
          ctx.fillStyle = '#F59E0B';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#B45309';
          ctx.stroke();
          ctx.fillStyle = '#FFFFFF';
          ctx.font = 'bold 10px sans-serif';
          ctx.fillText('₹', -3, 3);
        }
        ctx.restore();
      });

      // Render Tara Hero Runner
      ctx.save();
      ctx.translate(p.x, p.y);

      if (isInvincible) {
        ctx.beginPath();
        ctx.arc(18, p.isSliding ? 12 : 24, 34, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(56, 189, 248, 0.4)';
        ctx.fill();
        ctx.strokeStyle = '#0284C7';
        ctx.lineWidth = 3;
        ctx.stroke();
      }

      if (p.isSliding) {
        // Sliding posture
        ctx.fillStyle = '#00A896';
        ctx.beginPath();
        ctx.roundRect(0, 6, 44, 20, 10);
        ctx.fill();
        ctx.fillStyle = '#FED7AA';
        ctx.beginPath();
        ctx.arc(38, 14, 10, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Running / Jumping posture
        const legSwing = Math.sin(tick * 0.3) * 8;
        // Legs
        ctx.strokeStyle = '#78350F';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(14, 40);
        ctx.lineTo(14 - legSwing, 48);
        ctx.moveTo(22, 40);
        ctx.lineTo(22 + legSwing, 48);
        ctx.stroke();

        // Torso
        ctx.fillStyle = '#00A896';
        ctx.beginPath();
        ctx.roundRect(8, 14, 22, 26, 6);
        ctx.fill();

        // Head & Archer Braids
        ctx.fillStyle = '#FED7AA';
        ctx.beginPath();
        ctx.arc(19, 8, 12, 0, Math.PI * 2);
        ctx.fill();

        // Archer Quiver & Bow
        ctx.strokeStyle = '#B45309';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(28, 18, 14, -Math.PI / 3, Math.PI / 3);
        ctx.stroke();
      }

      ctx.restore();

      if (!isGameOver) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isGameOver, isInvincible, rewardGameEnd]);

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none">
      {/* Top HUD */}
      <div className="w-full bg-slate-900/90 text-white px-5 py-3 rounded-2xl border-4 border-slate-900 shadow-xl mb-3 flex items-center justify-between">
        <button
          onClick={() => {
            soundManager.playClick();
            onExit();
          }}
          className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl cartoon-btn text-xs"
        >
          <ArrowLeft className="w-4 h-4" /> Exit
        </button>

        {/* Health Hearts */}
        <div className="flex items-center gap-1.5">
          {[1, 2, 3].map(h => (
            <Heart
              key={h}
              className={`w-6 h-6 ${h <= lives ? 'text-red-500 fill-red-500 animate-pulse' : 'text-slate-600'}`}
            />
          ))}
        </div>

        {/* Score & Meters */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Distance</span>
            <span className="text-xl font-black text-emerald-400">{Math.floor(distance / 10)}m</span>
          </div>
          <div className="bg-amber-500 text-slate-950 px-3 py-1 rounded-xl font-black text-xl border-2 border-amber-300">
            {score} 🪙
          </div>
        </div>
      </div>

      {/* Game Canvas */}
      <div className="relative w-full aspect-[800/520] max-h-[65vh] bg-emerald-950 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-full object-contain"
          onClick={handleJump}
        />

        {/* Mobile On-Screen Action Buttons */}
        <div className="md:hidden absolute bottom-4 right-4 flex gap-3 z-20">
          <button
            onTouchStart={handleSlide}
            className="w-16 h-16 bg-blue-600 active:bg-blue-700 text-white font-black rounded-2xl cartoon-btn flex flex-col items-center justify-center text-xs shadow-lg"
          >
            <span>⬇️</span> SLIDE
          </button>
          <button
            onTouchStart={handleJump}
            className="w-16 h-16 bg-amber-500 active:bg-amber-600 text-slate-950 font-black rounded-2xl cartoon-btn flex flex-col items-center justify-center text-xs shadow-lg"
          >
            <span>⬆️</span> JUMP
          </button>
        </div>

        {/* Game Over Dialog */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 z-30">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="text-5xl mb-2">🌴</div>
              <h2 className="text-3xl font-black text-slate-950 uppercase mb-1">
                Jungle Run Complete!
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                You reached {Math.floor(distance / 10)} meters through Sundarvan!
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setScore(0);
                    setDistance(0);
                    setLives(3);
                    setIsGameOver(false);
                  }}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-xl cartoon-btn"
                >
                  Run Again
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
        Controls: Spacebar / Up Arrow to Jump (Double Jump supported!) | Down Arrow to Slide under bamboo
      </div>
    </div>
  );
};

export default JungleAdventureGame;
