import React, { useRef, useEffect, useState } from 'react';
import { GameRoom } from '../../types';
import { useAuth } from '../../context/AuthContext';
import socketService from '../../services/socketService';
import soundManager from '../../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { ArrowLeft, RefreshCw, Trophy, Flame, Volume2 } from 'lucide-react';

interface VillageCricketProps {
  room?: GameRoom | null;
  onExit: () => void;
  isSolo?: boolean;
}

export const VillageCricketGame: React.FC<VillageCricketProps> = ({ room, onExit, isSolo = true }) => {
  const { user, rewardGameEnd } = useAuth();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Cricket Match State
  const [targetScore, setTargetScore] = useState(24); // Chase 25 in 6 balls!
  const [totalScore, setTotalScore] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [ballsBowled, setBallsBowled] = useState(0);
  const [overHistory, setOverHistory] = useState<string[]>([]);
  const [commentary, setCommentary] = useState('Chotu steps up to bat! 25 runs needed from 6 balls!');
  const [matchStatus, setMatchStatus] = useState<'idle' | 'bowling' | 'hit' | 'wicket' | 'finished'>('idle');
  const [showCelebrationBanner, setShowCelebrationBanner] = useState<string | null>(null);

  // Ball & Batsman Physics Ref
  const ballRef = useRef({
    x: 400,
    y: 110,
    z: 0,
    vx: 0,
    vy: 0,
    active: false,
    radius: 9,
    pitchY: 340,
    hasBounced: false,
    speed: 7,
  });

  const batSwingRef = useRef({
    active: false,
    angle: 0,
    timer: 0,
    shotType: 'drive',
  });

  // Start a new ball delivery
  const bowlNextBall = () => {
    if (ballsBowled >= 6 || wickets >= 2 || totalScore >= targetScore) return;

    soundManager.playClick();
    setMatchStatus('bowling');
    setShowCelebrationBanner(null);

    // Reset ball position at bowler's hand
    ballRef.current = {
      x: 390 + (Math.random() * 20 - 10),
      y: 110,
      z: 0,
      vx: (Math.random() * 2 - 1) * 0.8, // slight swing
      vy: 6.5 + Math.random() * 2.5, // fast ball
      active: true,
      radius: 9,
      pitchY: 330 + Math.random() * 30,
      hasBounced: false,
      speed: 7,
    };

    setCommentary('Bowler runs in... Here comes the delivery!');
  };

  // Batting Action
  const triggerBatSwing = (shotType: 'sixer' | 'helicopter' | 'drive' | 'defend') => {
    if (!ballRef.current.active || batSwingRef.current.active) return;

    batSwingRef.current = {
      active: true,
      angle: -0.6,
      timer: 16,
      shotType,
    };

    // Calculate timing window: ball reaches batting crease around y=360 to 410
    const ballY = ballRef.current.y;
    const sweetSpot = 380;
    const diff = Math.abs(ballY - sweetSpot);

    let outcome = '0';
    let banner = '';

    if (diff < 22) {
      // PERFECT TIMING!
      soundManager.playCricketBat();
      setTimeout(() => soundManager.playVictory(), 200);

      if (shotType === 'sixer' || shotType === 'helicopter') {
        outcome = '6';
        banner = shotType === 'helicopter' ? '🚁 MAHA HELICOPTER SIXER! 6 RUNS!' : '🚀 OUT OF THE STADIUM! 6 RUNS!';
        confetti({ particleCount: 90, spread: 60, origin: { y: 0.7 } });
      } else {
        outcome = '4';
        banner = '⚡ ROCKET COVER DRIVE! 4 RUNS!';
      }
      ballRef.current.vy = -12; // ball flies into distance
      ballRef.current.vx = (Math.random() * 8 - 4);
    } else if (diff < 45) {
      // GOOD TIMING
      soundManager.playCricketBat();
      outcome = shotType === 'defend' ? '1' : (Math.random() > 0.4 ? '4' : '2');
      banner = outcome === '4' ? '🏏 BEAUTIFUL BOUNDARY! 4 RUNS!' : `⚡ QUICK ${outcome} RUNS!`;
      ballRef.current.vy = -7;
      ballRef.current.vx = (Math.random() * 6 - 3);
    } else if (diff < 75) {
      // EARLY / LATE
      soundManager.playCricketBat();
      outcome = Math.random() > 0.6 ? '1' : '0';
      banner = outcome === '1' ? 'Single taken on the edge!' : 'Straight to the fielder! Dot ball.';
      ballRef.current.vy = -3;
    } else {
      // MISS / WICKET
      soundManager.playWicket();
      outcome = Math.random() > 0.4 ? 'W' : '0';
      banner = outcome === 'W' ? '🔥 CLEAN BOWLED! TIMBER! ❌' : 'BEATEN BY PACE! Dot ball.';
    }

    ballRef.current.active = false;
    processShotOutcome(outcome, banner);
  };

  const processShotOutcome = (outcome: string, banner: string) => {
    setShowCelebrationBanner(banner);
    setCommentary(banner);

    const newBalls = ballsBowled + 1;
    setBallsBowled(newBalls);
    setOverHistory(prev => [...prev, outcome]);

    if (outcome === 'W') {
      const newWickets = wickets + 1;
      setWickets(newWickets);
      setMatchStatus('wicket');
      if (newWickets >= 2) {
        finishMatch(false, totalScore);
      }
    } else {
      const runs = parseInt(outcome, 10) || 0;
      const newTotal = totalScore + runs;
      setTotalScore(newTotal);
      setMatchStatus('hit');

      if (newTotal >= targetScore) {
        finishMatch(true, newTotal);
      } else if (newBalls >= 6) {
        finishMatch(newTotal >= targetScore, newTotal);
      }
    }
  };

  const finishMatch = (won: boolean, finalScore: number) => {
    setMatchStatus('finished');
    if (won) {
      soundManager.playVictory();
      confetti({ particleCount: 160, spread: 80 });
      rewardGameEnd(250, 200, true);
    } else {
      soundManager.playDefeat();
      rewardGameEnd(70, 40, false);
    }
  };

  // Main 60fps Cricket Pitch Render Loop
  useEffect(() => {
    let animId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let tick = 0;

    const render = () => {
      tick++;
      const ball = ballRef.current;
      const bat = batSwingRef.current;

      // Update ball physics
      if (ball.active) {
        ball.x += ball.vx;
        ball.y += ball.vy;

        // Ball bounce on pitch
        if (!ball.hasBounced && ball.y >= ball.pitchY) {
          ball.hasBounced = true;
          ball.vy *= 0.85; // slight deceleration after pitch
        }

        // Check if ball passes batsman into wickets
        if (ball.y > 425) {
          ball.active = false;
          // Clean bowled if missed!
          soundManager.playWicket();
          processShotOutcome('W', '🔥 CLEAN BOWLED! Stumps rattled!');
        }
      }

      // Update bat animation
      if (bat.active) {
        bat.angle += 0.12;
        bat.timer--;
        if (bat.timer <= 0) {
          bat.active = false;
          bat.angle = 0;
        }
      }

      // -------------------------------------------------------------
      // DRAW CRICKET SCENE
      // -------------------------------------------------------------
      ctx.clearRect(0, 0, 800, 520);

      // 1. Village Sky & Horizon
      const skyGrad = ctx.createLinearGradient(0, 0, 0, 200);
      skyGrad.addColorStop(0, '#38BDF8');
      skyGrad.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, 800, 200);

      // Sun
      ctx.beginPath();
      ctx.arc(680, 50, 36, 0, Math.PI * 2);
      ctx.fillStyle = '#FEF08A';
      ctx.fill();

      // Village Houses & Banyan Tree Backdrop
      ctx.fillStyle = '#15803D';
      ctx.beginPath();
      ctx.arc(120, 160, 90, 0, Math.PI, true);
      ctx.arc(230, 150, 70, 0, Math.PI, true);
      ctx.arc(680, 160, 100, 0, Math.PI, true);
      ctx.fill();

      // Village Brick Wall Boundary
      ctx.fillStyle = '#C2410C';
      ctx.fillRect(0, 170, 800, 25);
      ctx.fillStyle = '#EA580C';
      for (let bx = 0; bx < 800; bx += 30) {
        ctx.strokeRect(bx, 170, 30, 12);
        ctx.strokeRect(bx + 15, 182, 30, 13);
      }

      // Cheering Cartoon Village Spectators on wall
      ['👦', '👧', '👵', '👳‍♂️', '🐒', '🧒', '🧔', '👧'].forEach((spec, idx) => {
        ctx.font = '24px sans-serif';
        const bounce = Math.sin(tick * 0.1 + idx) * 4;
        ctx.fillText(spec, 40 + idx * 95, 165 + bounce);
      });

      // 2. Gully Cricket Outfield Grass
      const grassGrad = ctx.createLinearGradient(0, 195, 0, 520);
      grassGrad.addColorStop(0, '#4ADE80');
      grassGrad.addColorStop(1, '#22C55E');
      ctx.fillStyle = grassGrad;
      ctx.fillRect(0, 195, 800, 325);

      // 3. The Dirt / Clay Pitch
      ctx.beginPath();
      ctx.moveTo(330, 195);
      ctx.lineTo(470, 195);
      ctx.lineTo(540, 500);
      ctx.lineTo(260, 500);
      ctx.closePath();
      const pitchGrad = ctx.createLinearGradient(0, 195, 0, 500);
      pitchGrad.addColorStop(0, '#D97706');
      pitchGrad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = pitchGrad;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#92400E';
      ctx.stroke();

      // White Chalk Creases
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 4;
      // Bowler crease
      ctx.beginPath();
      ctx.moveTo(345, 230);
      ctx.lineTo(455, 230);
      ctx.stroke();

      // Batsman popping crease
      ctx.beginPath();
      ctx.moveTo(280, 430);
      ctx.lineTo(520, 430);
      ctx.stroke();

      // 4. Stumps & Bails
      // Batsman stumps (near foreground)
      ctx.fillStyle = '#FEF08A';
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 2;
      [-14, 0, 14].forEach(off => {
        ctx.fillRect(400 + off - 3, 410, 6, 42);
        ctx.strokeRect(400 + off - 3, 410, 6, 42);
      });
      // Wooden bails
      ctx.fillRect(382, 407, 36, 4);

      // 5. Bowler (Badmash Billu) at the far end
      ctx.save();
      ctx.translate(400, 160);
      ctx.fillStyle = '#B45309';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FED7AA';
      ctx.beginPath();
      ctx.arc(0, -12, 10, 0, Math.PI * 2);
      ctx.fill();
      // Turban
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(0, -18, 12, Math.PI, 0);
      ctx.fill();
      ctx.restore();

      // 6. The Ball with motion trail & shadow
      if (ball.y < 520) {
        // Shadow on ground
        ctx.beginPath();
        ctx.ellipse(ball.x, Math.min(480, ball.y + 12), ball.radius * 1.2, 5, 0, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fill();

        // Tennis Ball (Bright Neon Yellow/Green with white curved seam)
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
        ctx.fillStyle = '#CCFF00';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = '#65A30D';
        ctx.stroke();

        // Seam curve
        ctx.beginPath();
        ctx.arc(ball.x - 2, ball.y, ball.radius - 2, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // 7. Batsman (Chotu / Veer) in Foreground Crease
      ctx.save();
      ctx.translate(350, 420);

      // Hero Body
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fillStyle = '#FF6B00';
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#1E293B';
      ctx.stroke();

      // Batting Helmet / Head
      ctx.beginPath();
      ctx.arc(0, -26, 18, 0, Math.PI * 2);
      ctx.fillStyle = '#FED7AA';
      ctx.fill();
      ctx.stroke();

      // Royal Pagdi / Cap
      ctx.fillStyle = '#3B82F6';
      ctx.beginPath();
      ctx.arc(0, -32, 18, Math.PI, 0);
      ctx.fill();

      // Glowing Cricket Bat with Swing Animation
      ctx.save();
      ctx.translate(22, 5);
      ctx.rotate(bat.active ? bat.angle : 0.4);

      // Wooden Bat Handle & Blade
      ctx.fillStyle = '#F59E0B';
      ctx.fillRect(-6, -45, 12, 45);
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#78350F';
      ctx.strokeRect(-6, -45, 12, 45);
      // Red rubber grip
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-4, 0, 8, 20);

      ctx.restore();
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    animId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div className="relative w-full max-w-5xl mx-auto flex flex-col items-center select-none">
      {/* Top Cricket Scoreboard HUD */}
      <div className="w-full bg-slate-900/95 text-white p-4 rounded-3xl border-4 border-slate-900 shadow-2xl mb-3 backdrop-blur-md">
        <div className="flex items-center justify-between mb-2">
          <button
            onClick={() => {
              soundManager.playClick();
              onExit();
            }}
            className="flex items-center gap-1 px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold rounded-xl cartoon-btn text-xs"
          >
            <ArrowLeft className="w-4 h-4" /> Exit
          </button>

          <div className="text-center">
            <span className="text-xs text-amber-400 font-bold tracking-widest block uppercase">
              Anandpur Gully Championship
            </span>
            <div className="text-3xl font-black text-amber-300">
              {totalScore} / {wickets} <span className="text-base text-slate-400 font-medium">({ballsBowled}/6)</span>
            </div>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400 font-bold block uppercase">Target</span>
            <span className="text-2xl font-black text-emerald-400">{targetScore} Runs</span>
          </div>
        </div>

        {/* Over Ball History Badges */}
        <div className="flex items-center justify-center gap-2 pt-2 border-t border-slate-800">
          <span className="text-xs font-bold text-slate-400 uppercase">This Over:</span>
          {[0, 1, 2, 3, 4, 5].map((ballIdx) => {
            const val = overHistory[ballIdx];
            let badgeColor = 'bg-slate-800 text-slate-500 border-slate-700';
            if (val === '6') badgeColor = 'bg-purple-600 text-white border-purple-400 animate-bounce font-black';
            else if (val === '4') badgeColor = 'bg-blue-600 text-white border-blue-400 font-black';
            else if (val === 'W') badgeColor = 'bg-red-600 text-white border-red-400 font-black';
            else if (val) badgeColor = 'bg-amber-500 text-slate-950 border-amber-300 font-bold';

            return (
              <div
                key={ballIdx}
                className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-xs ${badgeColor} shadow`}
              >
                {val || '•'}
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Canvas Screen */}
      <div className="relative w-full aspect-[800/520] max-h-[65vh] bg-emerald-700 rounded-3xl overflow-hidden border-4 border-slate-900 shadow-2xl flex items-center justify-center">
        <canvas
          ref={canvasRef}
          width={800}
          height={520}
          className="w-full h-full object-contain"
        />

        {/* Live Commentary Toast */}
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-slate-950/80 backdrop-blur-md text-amber-300 px-5 py-2 rounded-2xl border-2 border-amber-500 shadow-lg text-sm font-bold flex items-center gap-2">
          <span>📢</span> {commentary}
        </div>

        {/* Celebration Banner Popup */}
        {showCelebrationBanner && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-gradient-to-r from-red-600 via-amber-500 to-red-600 text-white px-8 py-3 rounded-2xl border-4 border-slate-950 shadow-2xl font-black text-xl animate-bounce">
            {showCelebrationBanner}
          </div>
        )}

        {/* Match Finished Dialog */}
        {matchStatus === 'finished' && (
          <div className="absolute inset-0 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-6 z-30">
            <div className="bg-gradient-to-b from-amber-400 to-orange-500 border-4 border-slate-950 rounded-3xl p-6 text-center max-w-md w-full shadow-2xl cartoon-card">
              <div className="text-5xl mb-2">
                {totalScore >= targetScore ? '🏆' : '💔'}
              </div>
              <h2 className="text-3xl font-black text-slate-950 uppercase mb-1">
                {totalScore >= targetScore ? 'CHAMPION WINNER!' : 'BETTER LUCK NEXT TIME!'}
              </h2>
              <p className="text-slate-900 font-bold mb-4">
                {totalScore >= targetScore
                  ? `Chotu chased down ${targetScore} runs with incredible hitting!`
                  : `Fell short by ${targetScore - totalScore} runs!`}
              </p>

              <div className="bg-amber-100 border-2 border-slate-900 rounded-2xl p-4 mb-4 flex justify-around">
                <div>
                  <span className="text-xs text-slate-600 font-bold uppercase block">Final Score</span>
                  <span className="text-2xl font-black text-orange-600">{totalScore} / {wickets}</span>
                </div>
                <div className="border-r border-slate-300"></div>
                <div>
                  <span className="text-xs text-slate-600 font-bold uppercase block">Reward</span>
                  <span className="text-2xl font-black text-emerald-600">
                    {totalScore >= targetScore ? '+200 🪙' : '+50 🪙'}
                  </span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setTotalScore(0);
                    setWickets(0);
                    setBallsBowled(0);
                    setOverHistory([]);
                    setMatchStatus('idle');
                    setCommentary('Ready for a new over!');
                  }}
                  className="flex-1 py-3 bg-emerald-500 hover:bg-emerald-400 text-white font-black rounded-xl cartoon-btn"
                >
                  Play Next Match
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

      {/* Batting & Bowling In-Game Action Bar */}
      <div className="w-full bg-slate-900/90 p-4 rounded-3xl border-4 border-slate-900 shadow-xl mt-3 flex flex-wrap items-center justify-between gap-3">
        {matchStatus === 'idle' || matchStatus === 'hit' || matchStatus === 'wicket' ? (
          <button
            onClick={bowlNextBall}
            disabled={ballsBowled >= 6 || wickets >= 2 || totalScore >= targetScore}
            className="w-full sm:w-auto px-8 py-3 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black text-lg rounded-2xl cartoon-btn flex items-center justify-center gap-2 shadow-lg"
          >
            <RefreshCw className="w-5 h-5" /> BOWL NEXT BALL (Ball {ballsBowled + 1}/6)
          </button>
        ) : (
          <div className="w-full flex flex-wrap items-center justify-center gap-2 sm:gap-4">
            <button
              onClick={() => triggerBatSwing('helicopter')}
              className="flex-1 min-w-[120px] py-3 bg-gradient-to-b from-purple-500 to-indigo-600 text-white font-black text-sm rounded-2xl cartoon-btn shadow flex items-center justify-center gap-1.5"
            >
              🚁 Helicopter
            </button>
            <button
              onClick={() => triggerBatSwing('sixer')}
              className="flex-1 min-w-[120px] py-3 bg-gradient-to-b from-orange-500 to-red-600 text-white font-black text-sm rounded-2xl cartoon-btn shadow flex items-center justify-center gap-1.5"
            >
              🚀 Lofted Six
            </button>
            <button
              onClick={() => triggerBatSwing('drive')}
              className="flex-1 min-w-[120px] py-3 bg-gradient-to-b from-emerald-500 to-teal-600 text-white font-black text-sm rounded-2xl cartoon-btn shadow flex items-center justify-center gap-1.5"
            >
              ⚡ Cover Drive
            </button>
            <button
              onClick={() => triggerBatSwing('defend')}
              className="flex-1 min-w-[120px] py-3 bg-gradient-to-b from-slate-600 to-slate-800 text-white font-black text-sm rounded-2xl cartoon-btn shadow flex items-center justify-center gap-1.5"
            >
              🛡️ Block
            </button>
          </div>
        )}
      </div>

      <span className="text-xs text-slate-600 font-bold mt-2">
        Pro Tip: Time your swing right as the ball enters the green popping crease for maximum power!
      </span>
    </div>
  );
};

export default VillageCricketGame;
