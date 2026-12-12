import React, { useState } from 'react';
import { Trophy, Volume2, VolumeX, ArrowRight, Swords } from 'lucide-react';
import { JamJarMascot } from '../characters/FounderPortraits';
import { LEVELS } from '../characters/roster';
import type { ApiChallenge } from '../services/api';

interface LandingScreenProps {
  initialName: string;
  challenge: ApiChallenge | null;
  muted: boolean;
  onToggleMute: () => void;
  onStartGame: (playerName: string) => void;
  onOpenLeaderboard: () => void;
}

export const LandingScreen: React.FC<LandingScreenProps> = ({
  initialName,
  challenge,
  muted,
  onToggleMute,
  onStartGame,
  onOpenLeaderboard,
}) => {
  const [name, setName] = useState(initialName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartGame(name.trim() || 'Jammer');
  };

  return (
    <div className="min-h-[100dvh] bg-black text-white bg-arcade-dots flex flex-col justify-between">
      {/* Compact Header */}
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between gap-4 border-b border-white/15">
        <span className="font-display text-2xl sm:text-3xl tracking-tight font-extrabold whitespace-nowrap shrink-0">
          JAMMIE.AI
        </span>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[44px] px-4 py-2 rounded-lg border border-white/30 text-sm font-semibold hover:bg-white hover:text-black transition-colors inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>Leaderboard</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute arcade audio' : 'Mute arcade audio'}
            className="min-h-[44px] min-w-[44px] rounded-lg border border-white/30 flex items-center justify-center hover:bg-white hover:text-black transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Focal Hero */}
      <main className="w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 sm:py-12 flex-1 flex flex-col justify-center">
        {challenge && (
          <div className="mb-6 mx-auto w-full max-w-xl rounded-2xl bg-white text-black px-5 py-4 border-2 border-white flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Swords className="w-6 h-6 shrink-0" />
              <div>
                <p className="font-bold text-base leading-tight">
                  Can you beat {challenge.challengerName}&apos;s score?
                </p>
                <p className="text-xs text-neutral-700 font-mono-num">
                  Target: {challenge.targetScore.toLocaleString()} pts · Level {challenge.levelReached} ({challenge.founderReached})
                </p>
              </div>
            </div>
            <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded bg-black text-white whitespace-nowrap shrink-0">
              CHALLENGE ACTIVE
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* Left Hero Typography & CTA */}
          <div className="lg:col-span-7 flex flex-col items-center lg:items-start text-center lg:text-left">
            <p className="font-mono-num text-xs sm:text-sm tracking-[0.22em] text-neutral-400 uppercase mb-2">
              JAMMIE PRESENTS
            </p>

            <h1 className="font-display text-6xl sm:text-7xl lg:text-8xl font-extrabold tracking-tight leading-[0.9] text-white">
              LET&apos;S JAM!
            </h1>

            <p className="font-display text-2xl sm:text-3xl tracking-wide text-neutral-300 mt-2">
              THE FOUNDERS&apos; BATTLE
            </p>

            <p className="text-base sm:text-lg text-neutral-300 max-w-md mt-4 leading-relaxed">
              Five founders. Five villains. One ultimate jam.
            </p>

            {/* Player Name + Start Form */}
            <form onSubmit={handleSubmit} className="w-full max-w-md mt-7 flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <label htmlFor="player-name-input" className="sr-only">
                  Your fighter name
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={32}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name (optional)"
                  className="flex-1 min-h-[52px] px-4 rounded-xl bg-neutral-950 border-2 border-white/30 text-white placeholder:text-neutral-500 text-base focus:outline-none focus:border-white transition-colors"
                />

                <button
                  type="submit"
                  className="min-h-[52px] px-7 py-3 rounded-xl bg-white text-black font-display text-2xl font-extrabold tracking-wide hover:bg-neutral-200 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer shadow-[0_0_0_1px_rgba(255,255,255,0.4)]"
                >
                  <span>LET&apos;S JAM</span>
                  <ArrowRight className="w-5 h-5" />
                </button>
              </div>
              <p className="text-xs text-neutral-400 font-mono-num">
                Controls: J = Punch · K = Kick · L = Special · Tap buttons on mobile
              </p>
            </form>
          </div>

          {/* Right Mascot Card + 5-Round Ladder */}
          <div className="lg:col-span-5 bg-neutral-950 border border-white/25 rounded-2xl p-6 flex flex-col gap-5">
            <div className="flex items-center gap-4 pb-4 border-b border-white/15">
              <div className="w-20 h-20 rounded-xl bg-white flex items-center justify-center shrink-0 p-1.5">
                <JamJarMascot size={70} />
              </div>
              <div>
                <p className="font-bold text-lg text-white">Ready to make some noise?</p>
                <p className="text-sm text-neutral-400 mt-0.5">
                  Defeat all 5 villains to unlock your Golden Legendary Power Card.
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-xs font-mono-num text-neutral-400 uppercase tracking-wider">
                5-LEVEL TOURNAMENT LADDER
              </p>
              <ul className="divide-y divide-white/10">
                {LEVELS.map((lvl) => (
                  <li key={lvl.level} className="py-2 flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-white">
                      {lvl.level}. {lvl.founder.name}
                    </span>
                    <span className="text-neutral-400 text-xs truncate">
                      vs {lvl.villain.name}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </main>

      <footer className="w-full max-w-6xl mx-auto px-4 sm:px-8 py-4 border-t border-white/15 flex items-center justify-between text-xs text-neutral-400">
        <span>Jammie.ai Interactive Arcade</span>
        <span className="font-mono-num">Max Score: 10,000</span>
      </footer>
    </div>
  );
};
