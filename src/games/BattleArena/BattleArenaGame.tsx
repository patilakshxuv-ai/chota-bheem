import React, { useRef, useEffect, useState } from 'react';
import { GameRoom } from '../../types';
import { useAuth } from '../../context/AuthContext';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { ArrowLeft, Shield, Swords, Zap, Crosshair } from 'lucide-react';

interface BattleArenaProps {
  room?: GameRoom | null;
  onExit: () => void;
  isSolo?: boolean;
}

interface Fighter {
  id: string;
  name: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  color: string;
  isPlayer: boolean;
  isShielded: boolean;
  shieldTimer: number;
  superGauge: number;
  swingAngle: number;
  isSwinging: boolean;
  swingTimer: number;
}

interface Projectile {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  ownerId: string;
}

export const BattleArenaGame: React.FC<BattleArenaProps> = ({ onExit }) => {
  const { user, rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [isGameOver, setIsGameOver] = useState(false);
  const [winnerName, setWinnerName] = useState<string | null>(null);
  const [playerHp, setPlayerHp] = useState(100);
  const [superCharge, setSuperCharge] = useState(0);

  const fightersRef = useRef<Fighter[]>([
    {
      id: 'p1',
      name: user.displayName || 'Veer',
      x: 200,
      y: 260,
      hp: 100,
      maxHp: 100,
      color: '#FF6B00',
      isPlayer: true,
      isShielded: false,
      shieldTimer: 0,
      superGauge: 0,
      swingAngle: 0,
      isSwinging: false,
      swingTimer: 0,
    },
    {
      id: 'bot1',
      name: 'Tara Archer',
      x: 600,
      y: 200,
      hp: 100,
      maxHp: 100,
      color: '#00A896',
      isPlayer: false,
      isShielded: false,
      shieldTimer: 0,
      superGauge: 0,
      swingAngle: 0,
      isSwinging: false,
      swingTimer: 0,
    },
    {
      id: 'bot2',
      name: 'Gajraj Pahalwan',
      x: 400,
      y: 400,
      hp: 100,
      maxHp: 100,
      color: '#6C22D6',
      isPlayer: false,
      isShielded: false,
      shieldTimer: 0,
      superGauge: 0,
      swingAngle: 0,
      isSwinging: false,
      swingTimer: 0,
    },
    {
      id: 'bot3',
      name: 'Badmash Billu',
      x: 400,
      y: 120,
      hp: 100,
      maxHp: 100,
      color: '#B45309',
      isPlayer: false,
      isShielded: false,
      shieldTimer: 0,
      superGauge: 0,
      swingAngle: 0,
      isSwinging: false,
      swingTimer: 0,
    },
  ]);

  const projectilesRef = useRef<Projectile[]>([]);
  const keysPressed = useRef<{ [key: string]: boolean }>({});

  // Input Listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
      if (e.code === 'Space') {
        e.preventDefault();
        triggerMeleeSwing();
      } else if (e.key.toLowerCase() === 'f') {
        triggerSlingshot();
      } else if (e.key.toLowerCase() === 'e') {
        triggerShield();
      } else if (e.key.toLowerCase() === 'q') {
        triggerSuperMahaSmash();
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = false;
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const triggerMeleeSwing = () => {
    const p = fightersRef.current[0];
    if (p.isSwinging || p.hp <= 0) return;
    soundManager.playCricketBat();
    p.isSwinging = true;
    p.swingTimer = 15;

    // Check hit on other fighters
    fightersRef.current.forEach((rival, idx) => {
      if (idx !== 0 && rival.hp > 0) {
        const d = Math.hypot(rival.x - p.x, rival.y - p.y);
        if (d < 85) {
          if (!rival.isShielded) {
            rival.hp = Math.max(0, rival.hp - 25);
            // Knockback
            const angle = Math.atan2(rival.y - p.y, rival.x - p.x);
            rival.x += Math.cos(angle) * 35;
            rival.y += Math.sin(angle) * 35;
            p.superGauge = Math.min(100, p.superGauge + 25);
            setSuperCharge(p.superGauge);
            soundManager.playHurt();
          }
        }
      }
    });
  };

  const triggerSlingshot = () => {
    const p = fightersRef.current[0];
    if (p.hp <= 0) return;
    soundManager.playPowerup();

    // Shoot in direction of nearest rival
    let target = fightersRef.current[1];
    let minDist = 9999;
    fightersRef.current.forEach((f, idx) => {
      if (idx !== 0 && f.hp > 0) {
        const d = Math.hypot(f.x - p.x, f.y - p.y);
        if (d < minDist) {
          minDist = d;
          target = f;
        }
      }
    });

    const angle = target ? Math.atan2(target.y - p.y, target.x - p.x) : 0;
    projectilesRef.current.push({
      id: 'pr_' + Date.now(),
      x: p.x,
      y: p.y,
      vx: Math.cos(angle) * 9,
      vy: Math.sin(angle) * 9,
      ownerId: 'p1',
    });
  };

  const triggerShield = () => {
    const p = fightersRef.current[0];
    if (p.isShielded || p.hp <= 0) return;
    soundManager.playClick();
    p.isShielded = true;
    p.shieldTimer = 120; // 2 seconds
  };

  const triggerSuperMahaSmash = () => {
    const p = fightersRef.current[0];
    if (p.superGauge < 100 || p.hp <= 0) return;
    soundManager.playDholakBoom();
    p.superGauge = 0;
    setSuperCharge(0);

    // Maha Smash hits all rivals
    fightersRef.current.forEach((rival, idx) => {
      if (idx !== 0 && rival.hp > 0) {
        rival.hp = Math.max(0, rival.hp - 45);
        const angle = Math.atan2(rival.y - p.y, rival.x - p.x);
        rival.x += Math.cos(angle) * 70;
        rival.y += Math.sin(angle) * 70;
      }
    });
  };

  // Main 60fps Battle Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    const loop = () => {
      tick++;
      const p = fightersRef.current[0];

      // Player Movement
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

      if (p.hp > 0) {
        p.x += dx * 4.8;
        p.y += dy * 4.8;
      }

      // Arena Ring Boundaries (Radius = 240 around 400, 260)
      const arenaCenter = { x: 400, y: 260 };
      const arenaRadius = 230;

      fightersRef.current.forEach(f => {
        // Clamp inside ring
        const distFromCenter = Math.hypot(f.x - arenaCenter.x, f.y - arenaCenter.y);
        if (distFromCenter > arenaRadius - 20) {
          const angle = Math.atan2(f.y - arenaCenter.y, f.x - arenaCenter.x);
          f.x = arenaCenter.x + Math.cos(angle) * (arenaRadius - 20);
          f.y = arenaCenter.y + Math.sin(angle) * (arenaRadius - 20);
        }

        // Shield countdown
        if (f.isShielded) {
          f.shieldTimer--;
          if (f.shieldTimer <= 0) f.isShielded = false;
        }

        // Swing countdown
        if (f.isSwinging) {
          f.swingAngle += 0.25;
          f.swingTimer--;
          if (f.swingTimer <= 0) {
            f.isSwinging = false;
            f.swingAngle = 0;
          }
        }

        // AI Bot Behaviors
        if (!f.isPlayer && f.hp > 0 && p.hp > 0) {
          // Wander or approach player
          const dToP = Math.hypot(p.x - f.x, p.y - f.y);
          if (dToP > 70) {
            const angle = Math.atan2(p.y - f.y, p.x - f.x);
            f.x += Math.cos(angle) * 2.2;
            f.y += Math.sin(angle) * 2.2;
          } else if (tick % 45 === 0 && !f.isSwinging) {
            // Bot attacks!
            f.isSwinging = true;
            f.swingTimer = 15;
            if (!p.isShielded) {
              p.hp = Math.max(0, p.hp - 15);
              setPlayerHp(p.hp);
              soundManager.playHurt();
              if (p.hp <= 0) {
                setIsGameOver(true);
                setWinnerName(f.name);
                soundManager.playDefeat();
                rewardGameEnd(60, 40, false);
              }
            }
          }
        }
      });

      // Update Projectiles
      for (let i = projectilesRef.current.length - 1; i >= 0; i--) {
        const pr = projectilesRef.current[i];
        pr.x += pr.vx;
        pr.y += pr.vy;

        // Check collision with fighters
        fightersRef.current.forEach((f, idx) => {
          if (f.id !== pr.ownerId && f.hp > 0) {
            const d = Math.hypot(f.x - pr.x, f.y - pr.y);
            if (d < 24) {
              if (!f.isShielded) {
                f.hp = Math.max(0, f.hp - 20);
                soundManager.playHurt();
                if (f.id === 'p1') setPlayerHp(f.hp);
              }
              projectilesRef.current.splice(i, 1);
            }
          }
        });

        // Out of bounds check
        if (pr.x < 100 || pr.x > 700 || pr.y < 20 || pr.y > 500) {
          projectilesRef.current.splice(i, 1);
        }
      }

      // Check Victory Condition
      const aliveBots = fightersRef.current.filter((f, idx) => idx !== 0 && f.hp > 0);
      if (aliveBots.length === 0 && p.hp > 0 && !isGameOver) {
        setIsGameOver(true);
        setWinnerName(p.name);
        soundManager.playVictory();
        confetti({ particleCount: 160, spread: 80 });
        rewardGameEnd(300, 250, true);
      }

      // -------------------------------------------------------------
      // DRAW ROYAL AKHADA RING
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // Arena Floor (Sand / Terracotta Mud)
      const floorGrad = ctx.createRadialGradient(400, 260, 40, 400, 260, 360);
      floorGrad.addColorStop(0, '#D97706');
      floorGrad.addColorStop(0.8, '#B45309');
      floorGrad.addColorStop(1, '#78350F');
      ctx.fillStyle = floorGrad;
      ctx.fillRect(0, 0, 800, 520);

      // Royal Akhada Wrestling Circle
      ctx.beginPath();
      ctx.arc(400, 260, arenaRadius, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();

      // Outer Rope Boundary Posts
      for (let i = 0; i < 8; i++) {
        const ang = (Math.PI * 2 / 8) * i;
        const px = 400 + Math.cos(ang) * (arenaRadius + 6);
        const py = 260 + Math.sin(ang) * (arenaRadius + 6);
        ctx.beginPath();
        ctx.arc(px, py, 10, 0, Math.PI * 2);
        ctx.fillStyle = '#DC2626';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#FFFFFF';
        ctx.stroke();
      }

      // Draw Projectiles (Clay Pellets)
      projectilesRef.current.forEach(pr => {
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, 6, 0, Math.PI * 2);
        ctx.fillStyle = '#E2E8F0';
        ctx.fill();
        ctx.lineWidth = 1.5;
        ctx.strokeStyle = '#0F172A';
        ctx.stroke();
      });

      // Draw Fighters
      fightersRef.current.forEach(f => {
        if (f.hp <= 0) {
          // KO Fallen Fighter with funny cartoon stars
          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.fillStyle = 'rgba(0,0,0,0.2)';
          ctx.beginPath();
          ctx.ellipse(0, 0, 20, 10, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.font = '20px sans-serif';
          ctx.fillText('💫', -10, -10);
          ctx.fillText('😵', -10, 8);
          ctx.restore();
          return;
        }

        ctx.save();
        ctx.translate(f.x, f.y);

        // Shield Aura
        if (f.isShielded) {
          ctx.beginPath();
          ctx.arc(0, 0, 36, 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(59, 130, 246, 0.4)';
          ctx.fill();
          ctx.strokeStyle = '#3B82F6';
          ctx.lineWidth = 3;
          ctx.stroke();
        }

        // Shadow
        ctx.beginPath();
        ctx.ellipse(0, 18, 16, 7, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fill();

        // Body
        ctx.beginPath();
        ctx.arc(0, 0, 18, 0, Math.PI * 2);
        ctx.fillStyle = f.color;
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#1E293B';
        ctx.stroke();

        // Head
        ctx.beginPath();
        ctx.arc(0, -14, 12, 0, Math.PI * 2);
        ctx.fillStyle = '#FED7AA';
        ctx.fill();
        ctx.stroke();

        // Gada Weapon Swing
        ctx.save();
        ctx.translate(14, 0);
        ctx.rotate(f.isSwinging ? f.swingAngle : 0.2);
        ctx.fillStyle = '#78350F';
        ctx.fillRect(-3, -16, 6, 26);
        ctx.beginPath();
        ctx.arc(0, -16, 8, 0, Math.PI * 2);
        ctx.fillStyle = '#F59E0B';
        ctx.fill();
        ctx.stroke();
        ctx.restore();

        // Health Bar above Fighter
        ctx.restore(); // Undo translate
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(f.x - 22, f.y - 38, 44, 7);
        ctx.fillStyle = f.hp > 40 ? '#22C55E' : '#EF4444';
        ctx.fillRect(f.x - 21, f.y - 37, (f.hp / f.maxHp) * 42, 5);

        // Name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(f.name, f.x, f.y - 42);
      });

      if (!isGameOver) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isGameOver, rewardGameEnd]);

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

        {/* Player HP & Super Gauge */}
        <div className="flex items-center gap-4">
          <div>
            <div className="text-[10px] text-slate-400 font-bold uppercase">Health</div>
            <div className="w-32 h-4 bg-slate-800 rounded-full border border-slate-600 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-red-500 to-emerald-500 transition-all"
                style={{ width: `${playerHp}%` }}
              />
            </div>
          </div>
          <div>
            <div className="text-[10px] text-amber-400 font-bold uppercase">Maha Super</div>
            <div className="w-24 h-4 bg-slate-800 rounded-full border border-amber-500 overflow-hidden">
              <div
                className="h-full bg-amber-400 transition-all animate-pulse"
                style={{ width: `${superCharge}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full aspect-[800/520] max-h-[65vh] bg-amber-900 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-full object-contain"
        />

        {/* Game Over Dialog */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 z-30">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="text-5xl mb-2">⚔️</div>
              <h2 className="text-3xl font-black text-slate-950 uppercase mb-1">
                {winnerName === (user.displayName || 'Veer') ? 'AKHADA CHAMPION!' : 'MATCH OVER!'}
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                {winnerName ? `${winnerName} ruled the Royal Akhada!` : 'Epic bout!'}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsGameOver(false);
                    setPlayerHp(100);
                    fightersRef.current.forEach(f => { f.hp = 100; });
                  }}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-xl cartoon-btn"
                >
                  Fight Again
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

      {/* Action Controls for Mobile / Desktop Buttons */}
      <div className="w-full bg-slate-900/90 p-3 rounded-2xl border-4 border-slate-900 mt-2 flex flex-wrap justify-center gap-3">
        <button
          onClick={triggerMeleeSwing}
          className="px-6 py-2.5 bg-orange-500 hover:bg-orange-400 text-slate-950 font-black rounded-xl cartoon-btn text-sm flex items-center gap-1.5"
        >
          <Swords className="w-4 h-4" /> Gada Smash [Space]
        </button>
        <button
          onClick={triggerSlingshot}
          className="px-6 py-2.5 bg-blue-500 hover:bg-blue-400 text-white font-black rounded-xl cartoon-btn text-sm flex items-center gap-1.5"
        >
          <Crosshair className="w-4 h-4" /> Slingshot [F]
        </button>
        <button
          onClick={triggerShield}
          className="px-6 py-2.5 bg-indigo-500 hover:bg-indigo-400 text-white font-black rounded-xl cartoon-btn text-sm flex items-center gap-1.5"
        >
          <Shield className="w-4 h-4" /> Shield [E]
        </button>
        <button
          onClick={triggerSuperMahaSmash}
          disabled={superCharge < 100}
          className={`px-6 py-2.5 ${superCharge >= 100 ? 'bg-amber-400 text-slate-950 animate-bounce' : 'bg-slate-700 text-slate-500'} font-black rounded-xl cartoon-btn text-sm flex items-center gap-1.5`}
        >
          <Zap className="w-4 h-4" /> Maha Smash [Q]
        </button>
      </div>
    </div>
  );
};

export default BattleArenaGame;
