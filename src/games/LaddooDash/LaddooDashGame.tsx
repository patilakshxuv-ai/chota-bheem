import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameRoom, RoomPlayer } from '../../types';
import { useAuth } from '../../context/AuthContext';
import socketService from '../../services/socketService';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { Trophy, Clock, Zap, ArrowLeft, Send, Sparkles } from 'lucide-react';

interface LaddooDashGameProps {
  room?: GameRoom | null;
  onExit: () => void;
  isSolo?: boolean;
}

interface LaddooItem {
  id: string;
  x: number;
  y: number;
  type: 'motichoor' | 'besan' | 'kaju';
  points: number;
  rotation?: number;
  scale?: number;
}

interface BarrelHazard {
  id: string;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export const LaddooDashGame: React.FC<LaddooDashGameProps> = ({ room, onExit, isSolo = false }) => {
  const { user, rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Game State
  const [timeLeft, setTimeLeft] = useState(60);
  const [myScore, setMyScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [isGameOver, setIsGameOver] = useState(false);
  const [winnerInfo, setWinnerInfo] = useState<any>(null);
  const [floatingTexts, setFloatingTexts] = useState<Array<{ id: number; text: string; x: number; y: number; color: string }>>([]);

  // Player positions & controls
  const playerRef = useRef({
    x: 400,
    y: 260,
    vx: 0,
    vy: 0,
    speed: 5.5,
    boost: 1,
    boostTimer: 0,
    characterId: user.selectedCharacterId || 'veer',
    name: user.displayName || 'Veer',
  });

  const keysPressed = useRef<{ [key: string]: boolean }>({});
  const touchJoystick = useRef<{ active: boolean; dx: number; dy: number }>({ active: false, dx: 0, dy: 0 });

  // Multiplayer peers
  const peersRef = useRef<Map<string, { x: number; y: number; score: number; name: string; characterId: string; avatarColor: string }>>(new Map());

  // In-Game Items & Hazards
  const itemsRef = useRef<LaddooItem[]>([]);
  const hazardsRef = useRef<BarrelHazard[]>([]);

  // Initialize items for solo mode or local client
  useEffect(() => {
    const items: LaddooItem[] = [];
    for (let i = 0; i < 18; i++) {
      items.push({
        id: 'l_' + i,
        x: 60 + Math.random() * 680,
        y: 60 + Math.random() * 400,
        type: Math.random() > 0.8 ? 'kaju' : (Math.random() > 0.4 ? 'besan' : 'motichoor'),
        points: Math.random() > 0.8 ? 50 : 20,
        scale: 1,
      });
    }
    itemsRef.current = items;

    hazardsRef.current = [
      { id: 'b1', x: 200, y: 150, vx: 2.2, vy: 1.5, radius: 24 },
      { id: 'b2', x: 600, y: 350, vx: -2.0, vy: -1.8, radius: 24 }
    ];

    soundManager.playCountdown(true);
  }, []);

  // Socket Events for Multiplayer Mode
  useEffect(() => {
    if (isSolo) return;
    const socket = socketService.getSocket();
    if (!socket) return;

    socket.on('game_tick', (data: any) => {
      if (data.gameType === 'laddoo-dash') {
        if (data.state && typeof data.state.timeLeft === 'number') {
          setTimeLeft(Math.ceil(data.state.timeLeft));
        }
        if (data.state && data.state.items) {
          itemsRef.current = data.state.items;
        }
        if (data.state && data.state.hazards) {
          hazardsRef.current = data.state.hazards;
        }

        // Sync peers
        const myId = socket.id;
        data.players.forEach((p: any) => {
          if (p.id === myId) {
            setMyScore(p.score);
          } else {
            peersRef.current.set(p.id, {
              x: p.x,
              y: p.y,
              score: p.score,
              name: p.name,
              characterId: p.characterId,
              avatarColor: p.avatarColor || '#00A896',
            });
          }
        });
      }
    });

    socket.on('item_collected', (data: any) => {
      soundManager.playLaddooCollect();
      if (data.playerId === socket.id) {
        setCombo(prev => prev + 1);
      }
    });

    socket.on('player_hit_hazard', (data: any) => {
      if (data.playerId === socket.id) {
        soundManager.playHurt();
        setCombo(0);
      }
    });

    socket.on('match_ended', (data: any) => {
      setIsGameOver(true);
      setWinnerInfo(data.winner);
      const won = data.winner && data.winner.id === socket.id;
      if (won) {
        soundManager.playVictory();
        confetti({ particleCount: 150, spread: 80, origin: { y: 0.6 } });
        rewardGameEnd(200, 150, true);
      } else {
        soundManager.playDefeat();
        rewardGameEnd(80, 50, false);
      }
    });

    return () => {
      socket.off('game_tick');
      socket.off('item_collected');
      socket.off('player_hit_hazard');
      socket.off('match_ended');
    };
  }, [isSolo, rewardGameEnd]);

  // Solo mode timer & AI bot runner
  useEffect(() => {
    if (!isSolo) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          setIsGameOver(true);
          soundManager.playVictory();
          confetti({ particleCount: 120, spread: 70 });
          rewardGameEnd(150, 100, true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    // Add solo AI Rival "Tara Bot"
    peersRef.current.set('solo_bot', {
      x: 600,
      y: 350,
      score: 0,
      name: 'Tara (AI Rival)',
      characterId: 'tara',
      avatarColor: '#00A896',
    });

    return () => clearInterval(timer);
  }, [isSolo, rewardGameEnd]);

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysPressed.current[e.key.toLowerCase()] = true;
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

  // Main 60fps Game Render & Physics Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    const gameLoop = () => {
      tick++;
      const p = playerRef.current;

      // Handle Input (Keyboard + Touch Joystick)
      let dx = 0;
      let dy = 0;

      if (keysPressed.current['arrowleft'] || keysPressed.current['a']) dx -= 1;
      if (keysPressed.current['arrowright'] || keysPressed.current['d']) dx += 1;
      if (keysPressed.current['arrowup'] || keysPressed.current['w']) dy -= 1;
      if (keysPressed.current['arrowdown'] || keysPressed.current['s']) dy += 1;

      if (touchJoystick.current.active) {
        dx = touchJoystick.current.dx;
        dy = touchJoystick.current.dy;
      }

      // Normalize speed
      if (dx !== 0 && dy !== 0) {
        const len = Math.hypot(dx, dy);
        dx /= len;
        dy /= len;
      }

      // Boost calculation
      let currentSpeed = p.speed * p.boost;
      if (p.boostTimer > 0) {
        p.boostTimer -= 1;
        if (p.boostTimer <= 0) p.boost = 1;
      }

      p.x += dx * currentSpeed;
      p.y += dy * currentSpeed;

      // Clamp inside arena boundary (800 x 520)
      p.x = Math.max(35, Math.min(765, p.x));
      p.y = Math.max(35, Math.min(485, p.y));

      // Emit movement to multiplayer server
      if (!isSolo && (dx !== 0 || dy !== 0)) {
        socketService.sendPlayerMove(p.x, p.y);
      }

      // Solo mode item collection & bot physics
      if (isSolo) {
        // Collect items
        for (let i = itemsRef.current.length - 1; i >= 0; i--) {
          const item = itemsRef.current[i];
          const dist = Math.hypot(item.x - p.x, item.y - p.y);
          if (dist < 32) {
            soundManager.playLaddooCollect();
            setMyScore(prev => prev + item.points);
            setCombo(prev => prev + 1);

            if (item.type === 'kaju') {
              p.boost = 1.7;
              p.boostTimer = 180; // 3 seconds at 60fps
              soundManager.playPowerup();
            }

            itemsRef.current.splice(i, 1);
            // Respawn new laddoo
            itemsRef.current.push({
              id: 'l_' + Date.now() + '_' + Math.random(),
              x: 60 + Math.random() * 680,
              y: 60 + Math.random() * 400,
              type: Math.random() > 0.85 ? 'kaju' : 'motichoor',
              points: Math.random() > 0.85 ? 50 : 20,
              scale: 1,
            });
          }
        }

        // Solo bot AI movement
        const bot = peersRef.current.get('solo_bot');
        if (bot && itemsRef.current.length > 0) {
          let closest = itemsRef.current[0];
          let minDist = 999999;
          itemsRef.current.forEach(it => {
            const d = Math.hypot(it.x - bot.x, it.y - bot.y);
            if (d < minDist) {
              minDist = d;
              closest = it;
            }
          });
          const bAngle = Math.atan2(closest.y - bot.y, closest.x - bot.x);
          bot.x += Math.cos(bAngle) * 3.4;
          bot.y += Math.sin(bAngle) * 3.4;

          if (minDist < 30) {
            bot.score += closest.points;
            itemsRef.current = itemsRef.current.filter(it => it.id !== closest.id);
          }
        }

        // Hazards movement (bouncing barrels)
        hazardsRef.current.forEach(h => {
          h.x += h.vx;
          h.y += h.vy;
          if (h.x < 30 || h.x > 770) h.vx *= -1;
          if (h.y < 30 || h.y > 490) h.vy *= -1;

          // Check hit with player
          const d = Math.hypot(h.x - p.x, h.y - p.y);
          if (d < 34) {
            soundManager.playHurt();
            setMyScore(prev => Math.max(0, prev - 10));
            setCombo(0);
            p.x += h.vx * 15;
            p.y += h.vy * 15;
          }
        });
      }

      // ---------------------------------------------------------
      // CANVAS RENDERING
      // ---------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // 1. Village Square Background
      const bgGrad = ctx.createRadialGradient(400, 260, 50, 400, 260, 450);
      bgGrad.addColorStop(0, '#FFFBEB');
      bgGrad.addColorStop(0.7, '#FEF3C7');
      bgGrad.addColorStop(1, '#FDE68A');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 800, 520);

      // Village Paver Grid Pattern
      ctx.strokeStyle = '#FCD34D';
      ctx.lineWidth = 1.5;
      for (let x = 40; x < 800; x += 60) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 520);
        ctx.stroke();
      }
      for (let y = 40; y < 520; y += 60) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(800, y);
        ctx.stroke();
      }

      // Decorative Anandpur Rangoli in Center
      ctx.save();
      ctx.translate(400, 260);
      ctx.beginPath();
      ctx.arc(0, 0, 75, 0, Math.PI * 2);
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 8]);
      ctx.stroke();
      ctx.setLineDash([]);
      // Inner flower petals
      for (let i = 0; i < 8; i++) {
        ctx.rotate((Math.PI * 2) / 8);
        ctx.beginPath();
        ctx.ellipse(0, 40, 12, 22, 0, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(239, 68, 68, 0.25)' : 'rgba(245, 158, 11, 0.25)';
        ctx.fill();
      }
      ctx.restore();

      // Arena Wooden Fence Border
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 14;
      ctx.strokeRect(10, 10, 780, 500);

      // Festive Toran / Marigold Bunting along top fence
      ctx.fillStyle = '#FF6B00';
      for (let fx = 30; fx < 770; fx += 35) {
        ctx.beginPath();
        ctx.arc(fx, 20, 9, 0, Math.PI);
        ctx.fill();
      }

      // 2. Render Laddoo Items
      itemsRef.current.forEach(item => {
        ctx.save();
        ctx.translate(item.x, item.y);

        // Subtle floating bounce
        const bob = Math.sin((tick + item.x) * 0.08) * 3;
        ctx.translate(0, bob);

        // Shadow
        ctx.beginPath();
        ctx.ellipse(0, 16 - bob, 14, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.fill();

        if (item.type === 'kaju') {
          // Diamond shaped Silver Kaju Katli
          ctx.beginPath();
          ctx.moveTo(0, -14);
          ctx.lineTo(14, 0);
          ctx.lineTo(0, 14);
          ctx.lineTo(-14, 0);
          ctx.closePath();
          ctx.fillStyle = '#E2E8F0';
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.strokeStyle = '#94A3B8';
          ctx.stroke();

          // Sparkle star
          ctx.fillStyle = '#38BDF8';
          ctx.font = '14px Arial';
          ctx.fillText('✨', -8, 5);
        } else {
          // Round Motichoor / Besan Laddoo with boondi texture
          const isBesan = item.type === 'besan';
          ctx.beginPath();
          ctx.arc(0, 0, 16, 0, Math.PI * 2);
          ctx.fillStyle = isBesan ? '#F59E0B' : '#FF6B00';
          ctx.fill();
          ctx.lineWidth = 2.5;
          ctx.strokeStyle = '#9A3412';
          ctx.stroke();

          // Boondi speckles
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(-4, -5, 2.5, 0, Math.PI * 2);
          ctx.arc(5, -2, 2.5, 0, Math.PI * 2);
          ctx.arc(-2, 6, 2.5, 0, Math.PI * 2);
          ctx.fill();

          // Pistachio sliver on top
          ctx.fillStyle = '#15803D';
          ctx.fillRect(-2, -9, 4, 3);
        }
        ctx.restore();
      });

      // 3. Render Hazards (Rolling Barrels)
      hazardsRef.current.forEach(h => {
        ctx.save();
        ctx.translate(h.x, h.y);
        ctx.rotate((tick * 0.08 * h.vx));

        // Barrel Shadow
        ctx.beginPath();
        ctx.ellipse(0, 20, 22, 8, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.fill();

        // Wooden Barrel Body
        ctx.beginPath();
        ctx.arc(0, 0, h.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#854D0E';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = '#1E293B';
        ctx.stroke();

        // Steel barrel hoops
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, h.radius - 5, 0, Math.PI * 2);
        ctx.stroke();

        // Danger skull / warning mark
        ctx.fillStyle = '#FEF08A';
        ctx.font = 'bold 13px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('⚠️', 0, 5);

        ctx.restore();
      });

      // 4. Render Multiplayer Peer Players
      peersRef.current.forEach((peer) => {
        renderCartoonHero(ctx, peer.x, peer.y, peer.characterId, peer.avatarColor, peer.name, peer.score, tick, false);
      });

      // 5. Render Main Player
      renderCartoonHero(ctx, p.x, p.y, p.characterId, '#FF6B00', p.name + ' (You)', myScore, tick, p.boost > 1);

      animId = requestAnimationFrame(gameLoop);
    };

    animId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animId);
  }, [isSolo, myScore]);

  // Helper function to render lively cartoon hero sprite on canvas
  const renderCartoonHero = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    charId: string,
    color: string,
    name: string,
    score: number,
    tick: number,
    isSuper: boolean
  ) => {
    ctx.save();
    ctx.translate(x, y);

    // Speed boost aura
    if (isSuper) {
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
      ctx.fill();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 3;
      ctx.setLineDash([4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Shadow
    ctx.beginPath();
    ctx.ellipse(0, 22, 18, 7, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.fill();

    // Body Bobbing running cycle
    const runBob = Math.sin(tick * 0.25) * 3;
    ctx.translate(0, runBob);

    // Cartoon Hero Torso & Dhoti / Clothes
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#1E293B';
    ctx.stroke();

    // Head / Face
    ctx.beginPath();
    ctx.arc(0, -15, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#FED7AA'; // Skin tone
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#1E293B';
    ctx.stroke();

    // Tilak / Headwear
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(-2, -26, 4, 8);

    // Eyes
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-4, -14, 2.5, 0, Math.PI * 2);
    ctx.arc(4, -14, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.beginPath();
    ctx.arc(0, -11, 4, 0, Math.PI);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // Character Weapon / Prop (Veer's Gada or Tara's Bow)
    if (charId === 'veer' || charId === 'gajraj') {
      ctx.save();
      ctx.translate(16, 2);
      ctx.rotate(0.3);
      ctx.fillStyle = '#B45309';
      ctx.fillRect(-3, -12, 6, 24);
      ctx.beginPath();
      ctx.arc(0, -12, 8, 0, Math.PI * 2);
      ctx.fillStyle = '#F59E0B';
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Name & Score Tag
    ctx.restore(); // Undo runBob
    ctx.font = 'bold 12px "Baloo 2", sans-serif';
    ctx.textAlign = 'center';

    // Badge pill
    const tagText = `${name}: ${score} 🍬`;
    const textWidth = ctx.measureText(tagText).width;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.beginPath();
    ctx.roundRect(x - textWidth / 2 - 8, y - 48, textWidth + 16, 20, 6);
    ctx.fill();

    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(tagText, x, y - 34);
  };

  // Virtual On-Screen Joystick Handlers for Mobile Browsers
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    updateJoystick(touch.clientX - centerX, touch.clientY - centerY);
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const touch = e.touches[0];
    const rect = e.currentTarget.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    updateJoystick(touch.clientX - centerX, touch.clientY - centerY);
  };

  const handleTouchEnd = () => {
    touchJoystick.current = { active: false, dx: 0, dy: 0 };
  };

  const updateJoystick = (dx: number, dy: number) => {
    const maxDist = 45;
    const dist = Math.hypot(dx, dy);
    if (dist > 5) {
      touchJoystick.current = {
        active: true,
        dx: dx / Math.max(dist, maxDist),
        dy: dy / Math.max(dist, maxDist),
      };
    } else {
      touchJoystick.current = { active: false, dx: 0, dy: 0 };
    }
  };

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none">
      {/* Top Game HUD Bar */}
      <div className="w-full flex items-center justify-between bg-slate-900/90 text-white px-4 py-3 rounded-2xl border-4 border-slate-900 shadow-xl mb-3 backdrop-blur-md">
        <button
          onClick={() => {
            soundManager.playClick();
            onExit();
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl cartoon-btn text-sm"
        >
          <ArrowLeft className="w-4 h-4" /> Exit
        </button>

        {/* Match Timer */}
        <div className="flex items-center gap-2 bg-slate-800 px-4 py-1.5 rounded-xl border-2 border-slate-700">
          <Clock className={`w-5 h-5 ${timeLeft <= 10 ? 'text-red-500 animate-pulse' : 'text-amber-400'}`} />
          <span className={`text-2xl font-black ${timeLeft <= 10 ? 'text-red-400 animate-wiggle' : 'text-amber-300'}`}>
            0:{timeLeft < 10 ? `0${timeLeft}` : timeLeft}
          </span>
        </div>

        {/* Live Score & Combo Multiplier */}
        <div className="flex items-center gap-3">
          {combo > 2 && (
            <div className="hidden sm:flex items-center gap-1 bg-gradient-to-r from-red-600 to-orange-500 text-white px-3 py-1 rounded-full text-xs font-black animate-bounce shadow">
              <Sparkles className="w-3.5 h-3.5" /> STREAK x{combo}!
            </div>
          )}
          <div className="bg-amber-500 text-slate-950 font-black px-4 py-1.5 rounded-xl border-2 border-amber-300 shadow flex items-center gap-1.5">
            <span className="text-xl">🍬</span>
            <span className="text-2xl">{myScore}</span>
          </div>
        </div>
      </div>

      {/* Main Responsive Game Canvas Box */}
      <div className="relative w-full aspect-[800/520] max-h-[70vh] bg-amber-100 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-full object-contain"
        />

        {/* On-Screen Mobile Virtual Joystick */}
        <div className="md:hidden absolute bottom-4 left-4 z-20">
          <div
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="w-28 h-28 rounded-full bg-slate-900/60 border-4 border-amber-400 backdrop-blur-sm flex items-center justify-center active:scale-95 transition-transform"
          >
            <div className="w-12 h-12 rounded-full bg-amber-400 border-2 border-slate-900 shadow-lg flex items-center justify-center text-slate-950 font-black text-xs">
              🕹️
            </div>
          </div>
          <span className="block text-center text-[10px] font-black text-slate-800 bg-white/70 rounded-full mt-1 px-1">
            TOUCH TO MOVE
          </span>
        </div>

        {/* Quick In-Game Emote Bar */}
        <div className="absolute top-3 right-3 z-20 flex gap-1.5 bg-slate-900/70 p-1.5 rounded-2xl backdrop-blur-sm">
          {['🍬', '🔥', '🦁', '👏'].map((em, idx) => (
            <button
              key={idx}
              onClick={() => {
                soundManager.playEmote('ladoo');
                socketService.sendChat(em, 'emote');
              }}
              className="w-9 h-9 bg-amber-400 hover:bg-amber-300 rounded-xl text-lg flex items-center justify-center cartoon-btn shadow"
            >
              {em}
            </button>
          ))}
        </div>

        {/* Game Over Dialog */}
        {isGameOver && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex flex-col items-center justify-center p-6 z-30 animate-fade-in">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="w-20 h-20 bg-amber-200 border-4 border-slate-950 rounded-full mx-auto flex items-center justify-center text-4xl mb-3 shadow animate-bounce">
                🏆
              </div>
              <h2 className="text-3xl font-black text-slate-950 uppercase tracking-wider mb-1">
                Khel Khatam!
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                {winnerInfo ? `${winnerInfo.name} Won the Laddoo Dash!` : `Spectacular Match! Score: ${myScore}`}
              </p>

              <div className="bg-amber-100 border-2 border-slate-900 rounded-2xl p-4 mb-4 flex justify-around">
                <div>
                  <span className="text-xs text-slate-600 font-bold block uppercase">Your Laddoos</span>
                  <span className="text-2xl font-black text-orange-600">{myScore} 🍬</span>
                </div>
                <div className="border-r border-slate-300"></div>
                <div>
                  <span className="text-xs text-slate-600 font-bold block uppercase">Reward</span>
                  <span className="text-2xl font-black text-emerald-600">+150 🪙</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsGameOver(false);
                    setTimeLeft(60);
                    setMyScore(0);
                  }}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-xl cartoon-btn"
                >
                  Play Again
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

      {/* Control Instructions */}
      <div className="w-full flex items-center justify-between text-xs text-slate-600 font-bold px-2 py-2">
        <span className="hidden sm:inline">Controls: Arrow Keys or W-A-S-D to Move | Touch Joystick on Mobile</span>
        <span className="text-amber-700">Tip: Kaju Katli gives 3s Super Speed Boost! ✨</span>
      </div>
    </div>
  );
};

export default LaddooDashGame;
