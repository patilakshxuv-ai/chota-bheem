import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import soundManager from '../audio/SoundEffectsManager';
import confetti from 'canvas-confetti';
import { Sparkles, Video, CheckCircle2 } from 'lucide-react';

interface AdSenseBannerProps {
  slotType: 'horizontal-leaderboard' | 'side-banner' | 'rewarded-video-card';
}

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({ slotType }) => {
  const { rewardGameEnd } = useAuth();
  const [isPlayingRewarded, setIsPlayingRewarded] = useState(false);
  const [rewardClaimed, setRewardClaimed] = useState(false);
  const [adTimer, setAdTimer] = useState(3);

  useEffect(() => {
    if (!isPlayingRewarded) return;

    const timeout = window.setTimeout(() => {
      if (adTimer > 1) {
        setAdTimer(adTimer - 1);
        return;
      }

      setAdTimer(0);
      setIsPlayingRewarded(false);
      setRewardClaimed(true);
      soundManager.playVictory();
      confetti({ particleCount: 120, spread: 70 });
      rewardGameEnd(50, 100, false);
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [adTimer, isPlayingRewarded, rewardGameEnd]);

  const handleWatchRewardedAd = () => {
    if (isPlayingRewarded || rewardClaimed) return;

    soundManager.playClick();
    setAdTimer(3);
    setIsPlayingRewarded(true);
  };

  if (slotType === 'rewarded-video-card') {
    return (
      <div className="w-full bg-gradient-to-r from-amber-400 to-orange-500 rounded-3xl border-4 border-slate-950 p-4 shadow-xl cartoon-card my-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-slate-950 text-amber-300 flex items-center justify-center text-2xl shadow">
              🎬
            </div>
            <div>
              <span className="text-[10px] font-black uppercase bg-slate-950 text-amber-300 px-2 py-0.5 rounded border border-amber-400">
                Optional Rewarded Sponsor
              </span>
              <h4 className="text-base font-black text-slate-950 uppercase mt-0.5">
                Watch 3-Second Toon Clip for +100 Bonus Coins!
              </h4>
              <p className="text-xs text-slate-900 font-bold">
                100% voluntary • Never interrupts active matches
              </p>
            </div>

            {isPlayingRewarded && (
              <div
                role="img"
                aria-label={`Animated toon clip playing, ${adTimer} seconds remaining`}
                className="relative mt-4 h-36 overflow-hidden rounded-2xl border-4 border-slate-950 bg-gradient-to-b from-sky-300 via-sky-100 to-emerald-500"
              >
                <div className="absolute left-4 top-2 text-3xl" aria-hidden="true">☀️</div>
                <div className="absolute left-1/2 top-2 -translate-x-1/2 rounded-full bg-slate-950/80 px-3 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
                  A Laddoo Dash!
                </div>
                <div className="absolute bottom-5 left-0 text-5xl toon-clip-hero" aria-hidden="true">🦁</div>
                <div className="absolute bottom-8 left-[42%] text-3xl toon-clip-laddoo" aria-hidden="true">🍬</div>
                <div className="absolute bottom-0 h-5 w-full bg-emerald-600" aria-hidden="true" />
                <div className="absolute bottom-0 right-4 text-2xl" aria-hidden="true">🏁</div>
                <span className="absolute bottom-1 left-2 rounded bg-slate-950/80 px-2 py-0.5 text-[10px] font-bold text-white">
                  Clip ends in {adTimer}s
                </span>
              </div>
            )}
          </div>

          <button
            onClick={handleWatchRewardedAd}
            disabled={isPlayingRewarded || rewardClaimed}
            className={`px-5 py-2.5 rounded-xl font-black text-xs cartoon-btn shadow flex items-center gap-1.5 ${
              rewardClaimed
                ? 'bg-emerald-600 text-white cursor-default'
                : isPlayingRewarded
                ? 'bg-slate-900 text-amber-300 cursor-wait'
                : 'bg-slate-950 hover:bg-slate-900 text-amber-300'
            }`}
          >
            {rewardClaimed ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> REWARD CLAIMED (+100 🪙)
              </>
            ) : isPlayingRewarded ? (
              <>
                <Video className="w-4 h-4 animate-spin" /> SPONSOR PLAYING ({adTimer}s)...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-amber-400" /> WATCH & EARN 100 🪙
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Standard Compliant Horizontal Banner (Placed away from controls)
  return (
    <div className="w-full max-w-4xl mx-auto my-6 p-3 bg-amber-100 rounded-2xl border-2 border-slate-400 text-center select-none">
      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block mb-1">
        Sponsored Advertisement • Kid-Safe Gaming Network
      </span>
      <div className="w-full h-16 sm:h-20 bg-gradient-to-r from-slate-200 via-amber-200 to-slate-200 rounded-xl border border-slate-300 flex items-center justify-around px-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🦁</span>
          <div className="text-left">
            <span className="text-xs font-black text-slate-900 block">Anandpur Cartoon Comics & Merchandise</span>
            <span className="text-[10px] text-slate-600 font-bold">Official storybooks and collectible action figures!</span>
          </div>
        </div>
        <span className="hidden sm:inline px-3 py-1 bg-slate-900 text-white text-[11px] font-black rounded-lg">
          Learn More
        </span>
      </div>
    </div>
  );
};

export default AdSenseBanner;
