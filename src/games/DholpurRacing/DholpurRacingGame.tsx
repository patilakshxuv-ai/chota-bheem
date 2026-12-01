import React, { useRef, useEffect, useState } from 'react';
import { GameRoom } from '../../types';
import { useAuth } from '../../context/AuthContext';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { ArrowLeft, Flag, Gauge, Zap } from 'lucide-react';

interface DholpurRacingProps {
  onExit: () => void;
}

interface Kart {
  id: string;
  name: string;
  x: number;
  y: number;
  angle: number;
  speed: number;
  maxSpeed: number;
  color: string;
  lap: number;
  checkpoint: number;
  isPlayer: boolean;
  nitroTimer: number;
}

export const DholpurRacingGame: React.FC<DholpurRacingProps> = ({ onExit }) => {
  const { user, rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [currentLap, setCurrentLap] = useState(1);
  const [raceRank, setRaceRank] = useState(1);
  const [speedometer, setSpeedometer] = useState(0);
  const [isRaceFinished, setIsRaceFinished] = useState(false);
  const [podiumRank, setPodiumRank] = useState(1);

  // Karts in race
  const kartsRef = useRef<Kart[]>([
    {
      id: 'k1',
      name: user.displayName || 'Veer',
      x: 380,
      y: 430,
      angle: 0,
      speed: 0,
      maxSpeed: 6.2,
      color: '#FF6B00',
      lap: 1,
      checkpoint: 0,
      isPlayer: true,
      nitroTimer: 0,
    },
    {
      id: 'bot1',
      name: 'Tara Racer',
      x: 380,
      y: 460,
      angle: 0,
      speed: 0,
      maxSpeed: 5.6,
      color: '#00A896',
      lap: 1,
      checkpoint: 0,
      isPlayer: false,
      nitroTimer: 0,
    },
    {
      id: 'bot2',
      name: 'Gajraj Kart',
      x: 340,
      y: 430,
      angle: 0,
      speed: 0,
      maxSpeed: 5.4,
      color: '#6C22D6',
      lap: 1,
      checkpoint: 0,
      isPlayer: false,
      nitroTimer: 0,
    },
    {
      id: 'bot3',
      name: 'Billu Bandit',
      x: 340,
      y: 460,
      angle: 0,
      speed: 0,
      maxSpeed: 5.5,
      color: '#B45309',
      lap: 1,
      checkpoint: 0,
      isPlayer: false,
      nitroTimer: 0,
    },
  ]);

  const keys = useRef<{ [key: string]: boolean }>({});

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = true; };
    const onUp = (e: KeyboardEvent) => { keys.current[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  // Main 60fps Kart Racing Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    // Waypoints for AI karts around oval circuit
    const trackWaypoints = [
      { x: 620, y: 440 }, // turn 1
      { x: 680, y: 350 },
      { x: 680, y: 180 },
      { x: 620, y: 90 },  // turn 2
      { x: 400, y: 80 },  // back straight
      { x: 180, y: 90 },  // turn 3
      { x: 120, y: 180 },
      { x: 120, y: 350 },
      { x: 180, y: 440 }, // turn 4
      { x: 380, y: 445 }, // finish line
    ];

    const loop = () => {
      tick++;
      const player = kartsRef.current[0];

      // Player Kart Controls & Physics
      if (player.lap <= 3) {
        if (keys.current['arrowup'] || keys.current['w']) {
          player.speed = Math.min(player.maxSpeed * (player.nitroTimer > 0 ? 1.5 : 1), player.speed + 0.15);
        } else if (keys.current['arrowdown'] || keys.current['s']) {
          player.speed = Math.max(-2, player.speed - 0.2);
        } else {
          player.speed *= 0.96; // friction
        }

        if (Math.abs(player.speed) > 0.2) {
          const steerRate = 0.045;
          if (keys.current['arrowleft'] || keys.current['a']) {
            player.angle -= steerRate;
          }
          if (keys.current['arrowright'] || keys.current['d']) {
            player.angle += steerRate;
          }
        }

        // Nitro pad check (around 400, 80)
        if (Math.hypot(player.x - 400, player.y - 80) < 40 && player.nitroTimer <= 0) {
          player.nitroTimer = 90; // 1.5s boost
          soundManager.playPowerup();
        }
        if (player.nitroTimer > 0) player.nitroTimer--;

        player.x += Math.cos(player.angle) * player.speed;
        player.y += Math.sin(player.angle) * player.speed;

        setSpeedometer(Math.round(Math.abs(player.speed) * 18));
      }

      // Checkpoint & Lap Tracking
      kartsRef.current.forEach((k) => {
        // Simple track circuit progression
        // Finish line at x=380, y between 390 and 500, moving right (angle approx 0)
        if (k.x > 380 && k.x < 420 && k.y > 390 && k.y < 500 && k.checkpoint >= 5) {
          k.checkpoint = 0;
          k.lap++;
          if (k.isPlayer) {
            soundManager.playClick();
            setCurrentLap(Math.min(3, k.lap));
            if (k.lap > 3) {
              // Race Finished!
              setIsRaceFinished(true);
              const won = raceRank === 1;
              setPodiumRank(raceRank);
              if (won) {
                soundManager.playVictory();
                confetti({ particleCount: 160, spread: 80 });
                rewardGameEnd(300, 250, true);
              } else {
                soundManager.playDefeat();
                rewardGameEnd(100, 70, false);
              }
            }
          }
        }

        // Mid checkpoints
        if (k.x > 600 && k.y < 200) k.checkpoint = Math.max(k.checkpoint, 2);
        if (k.x < 400 && k.y < 150) k.checkpoint = Math.max(k.checkpoint, 5);
        if (k.x < 200 && k.y > 300) k.checkpoint = Math.max(k.checkpoint, 7);

        // AI Kart Movement towards next waypoint
        if (!k.isPlayer && k.lap <= 3) {
          const targetWp = trackWaypoints[(k.checkpoint + 1) % trackWaypoints.length];
          const targetAngle = Math.atan2(targetWp.y - k.y, targetWp.x - k.x);
          let diffAngle = targetAngle - k.angle;
          while (diffAngle < -Math.PI) diffAngle += Math.PI * 2;
          while (diffAngle > Math.PI) diffAngle -= Math.PI * 2;

          k.angle += Math.max(-0.05, Math.min(0.05, diffAngle));
          k.speed = Math.min(k.maxSpeed, k.speed + 0.1);
          k.x += Math.cos(k.angle) * k.speed;
          k.y += Math.sin(k.angle) * k.speed;

          if (Math.hypot(targetWp.x - k.x, targetWp.y - k.y) < 50) {
            k.checkpoint = (k.checkpoint + 1) % trackWaypoints.length;
          }
        }
      });

      // Compute Live Leaderboard Rank
      const sorted = [...kartsRef.current].sort((a, b) => {
        if (a.lap !== b.lap) return b.lap - a.lap;
        return b.checkpoint - a.checkpoint;
      });
      const myRank = sorted.findIndex(k => k.isPlayer) + 1;
      setRaceRank(myRank);

      // -------------------------------------------------------------
      // DRAW DHOLPUR VILLAGE RACING TRACK
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // Grass & Farmland
      ctx.fillStyle = '#15803D';
      ctx.fillRect(0, 0, 800, 520);

      // Track Outer Border (Dirt Track)
      ctx.beginPath();
      ctx.roundRect(80, 50, 640, 420, 140);
      ctx.fillStyle = '#D97706'; // Dirt Road
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();

      // Track Infield Green Island
      ctx.beginPath();
      ctx.roundRect(230, 160, 340, 200, 60);
      ctx.fillStyle = '#166534';
      ctx.fill();
      ctx.lineWidth = 8;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();

      // Infield Village Temple Pond
      ctx.beginPath();
      ctx.arc(400, 260, 45, 0, Math.PI * 2);
      ctx.fillStyle = '#0284C7';
      ctx.fill();
      ctx.strokeStyle = '#38BDF8';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Checkered Finish Line (around x=380, y=390 to 480)
      for (let y = 390; y < 480; y += 12) {
        ctx.fillStyle = (Math.floor(y / 12) % 2 === 0) ? '#FFFFFF' : '#0F172A';
        ctx.fillRect(380, y, 10, 12);
        ctx.fillStyle = (Math.floor(y / 12) % 2 === 0) ? '#0F172A' : '#FFFFFF';
        ctx.fillRect(390, y, 10, 12);
      }

      // Nitro Booster Pad (x=400, y=80)
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.roundRect(380, 65, 40, 30, 8);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 16px sans-serif';
      ctx.fillText('⚡', 392, 86);

      // Draw Karts
      kartsRef.current.forEach(k => {
        ctx.save();
        ctx.translate(k.x, k.y);
        ctx.rotate(k.angle);

        // Shadow
        ctx.beginPath();
        ctx.ellipse(0, 4, 18, 10, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fill();

        // Nitro exhaust flames
        if (k.nitroTimer > 0) {
          ctx.fillStyle = '#EF4444';
          ctx.beginPath();
          ctx.moveTo(-18, -4);
          ctx.lineTo(-32, 0);
          ctx.lineTo(-18, 4);
          ctx.fill();
        }

        // Kart Body (Wooden Cart / Chariot)
        ctx.fillStyle = k.color;
        ctx.beginPath();
        ctx.roundRect(-16, -10, 32, 20, 6);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#1E293B';
        ctx.stroke();

        // Wheels (4 black rubber tires)
        ctx.fillStyle = '#0F172A';
        ctx.fillRect(-14, -14, 8, 4);
        ctx.fillRect(6, -14, 8, 4);
        ctx.fillRect(-14, 10, 8, 4);
        ctx.fillRect(6, 10, 8, 4);

        // Driver Helmet
        ctx.fillStyle = '#FED7AA';
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();

        // Driver Name
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(k.name, k.x, k.y - 18);
      });

      if (!isRaceFinished) {
        animId = requestAnimationFrame(loop);
      }
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isRaceFinished, raceRank, rewardGameEnd]);

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none">
      {/* Top Racing HUD */}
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

        {/* Lap Counter */}
        <div className="flex items-center gap-2 bg-slate-800 px-4 py-1.5 rounded-xl border border-slate-700">
          <Flag className="w-4 h-4 text-amber-400" />
          <span className="text-lg font-black text-amber-300">LAP {currentLap} / 3</span>
        </div>

        {/* Position & Speed */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[10px] text-slate-400 font-bold uppercase block">Position</span>
            <span className="text-2xl font-black text-amber-400">
              {raceRank === 1 ? '1st 🥇' : raceRank === 2 ? '2nd 🥈' : raceRank === 3 ? '3rd 🥉' : '4th'}
            </span>
          </div>
          <div className="flex items-center gap-1 bg-amber-500 text-slate-950 px-3 py-1 rounded-xl font-black text-lg border-2 border-amber-300">
            <Gauge className="w-4 h-4" /> {speedometer} km/h
          </div>
        </div>
      </div>

      {/* Canvas */}
      <div className="relative w-full aspect-[800/520] max-h-[65vh] bg-emerald-900 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-full object-contain"
        />

        {/* Race Finished Dialog */}
        {isRaceFinished && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 z-30">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="text-5xl mb-2">{podiumRank === 1 ? '🏆' : '🏎️'}</div>
              <h2 className="text-3xl font-black text-slate-950 uppercase mb-1">
                {podiumRank === 1 ? 'GRAND PRIX WINNER!' : 'RACE FINISHED!'}
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                You crossed the finish line in {podiumRank === 1 ? '1st place!' : `${podiumRank}th place!`}
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setIsRaceFinished(false);
                    setCurrentLap(1);
                    kartsRef.current.forEach((k, idx) => {
                      k.x = 380;
                      k.y = 430 + idx * 25;
                      k.lap = 1;
                      k.checkpoint = 0;
                      k.speed = 0;
                    });
                  }}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-xl cartoon-btn"
                >
                  Race Again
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
        Controls: Up / W to Accelerate | Down / S to Reverse | Left & Right / A & D to Steer | Drive over ⚡ for Turbo!
      </div>
    </div>
  );
};

export default DholpurRacingGame;
