import React, { useState } from 'react';
import { Check, Copy, Link2, RotateCcw, Sparkles, Trophy, UserPlus } from 'lucide-react';
import { PowerCard } from './PowerCard';
import { jamApi, type ApiResult } from '../services/api';
import { getRarityForOutcome } from '../characters/roster';

interface AfterGameScreenProps {
  playerName: string;
  levelReached: number;
  score: number;
  successfulHits: number;
  villainsDefeated: number;
  outcome: 'won' | 'lost';
  savedResult: ApiResult | null;
  savingResult: boolean;
  onReplay: () => void;
  onOpenLeaderboard: () => void;
}

export const AfterGameScreen: React.FC<AfterGameScreenProps> = ({
  playerName,
  levelReached,
  score,
  successfulHits,
  villainsDefeated,
  outcome,
  savedResult,
  savingResult,
  onReplay,
  onOpenLeaderboard,
}) => {
  const rarity = savedResult?.cardRarity ?? getRarityForOutcome(levelReached, outcome);
  const isVictory = outcome === 'won' && levelReached >= 5;

  const [feedback, setFeedback] = useState<string | null>(null);
  const [challengeUrl, setChallengeUrl] = useState<string | null>(null);
  const [challengeBusy, setChallengeBusy] = useState(false);
  const [copiedChallenge, setCopiedChallenge] = useState(false);

  const [waitlistOpen, setWaitlistOpen] = useState(false);
  const [waitlistName, setWaitlistName] = useState(playerName === 'Jammer' ? '' : playerName);
  const [waitlistEmail, setWaitlistEmail] = useState('');
  const [waitlistBusy, setWaitlistBusy] = useState(false);
  const [waitlistStatus, setWaitlistStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const showToast = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => {
      setFeedback((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleChallengeFriend = async () => {
    if (challengeBusy) return;
    setChallengeBusy(true);
    try {
      const { challenge } = await jamApi.createChallenge({
        resultId: savedResult?.id ?? null,
        challengerName: playerName,
        targetScore: score,
        levelReached,
        founderReached: savedResult?.founderReached ?? 'Mark Zuckerberg',
        cardRarity: rarity,
      });

      const url = `${window.location.origin}/?challenge=${encodeURIComponent(challenge.id)}`;
      setChallengeUrl(url);

      if (navigator.share) {
        try {
          await navigator.share({
            title: "Let's Jam — Challenge",
            text: `Can you beat ${playerName}'s score of ${score.toLocaleString()} pts in Let's Jam?`,
            url,
          });
          showToast('Challenge link shared!');
          return;
        } catch {
          // Fall through to clipboard copy
        }
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(url).catch(() => {});
        setCopiedChallenge(true);
        showToast('Challenge link copied to clipboard!');
        window.setTimeout(() => setCopiedChallenge(false), 2200);
      }
    } finally {
      setChallengeBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!challengeUrl) return;
    await navigator.clipboard?.writeText(challengeUrl).catch(() => {});
    setCopiedChallenge(true);
    showToast('Challenge link copied!');
    window.setTimeout(() => setCopiedChallenge(false), 2000);
  };

  const handleWaitlistSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (waitlistBusy) return;
    setWaitlistBusy(true);
    setWaitlistStatus(null);
    try {
      const res = await jamApi.joinWaitlist({
        name: waitlistName.trim() || playerName,
        email: waitlistEmail.trim(),
        sourceResultId: savedResult?.id ?? null,
      });
      setWaitlistStatus({ ok: res.ok, msg: res.message });
      if (res.ok) {
        setWaitlistEmail('');
      }
    } finally {
      setWaitlistBusy(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-black text-white bg-arcade-dots flex flex-col">
      <header className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between border-b border-white/15">
        <span className="font-display text-2xl font-extrabold tracking-tight">JAMMIE.AI</span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-white/30 text-xs sm:text-sm font-semibold hover:bg-white hover:text-black transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Trophy className="w-4 h-4" />
            <span>Leaderboard</span>
          </button>
          <button
            type="button"
            onClick={onReplay}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-white text-black text-xs sm:text-sm font-bold hover:bg-neutral-200 transition-colors inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>REPLAY</span>
          </button>
        </div>
      </header>

      <main className="w-full max-w-4xl mx-auto px-4 sm:px-6 py-8 flex-1 flex flex-col items-center gap-7">
        {/* Outcome Headline */}
        <section className="text-center max-w-xl flex flex-col items-center gap-2">
          {isVictory ? (
            <>
              <span className="inline-flex items-center gap-1.5 font-mono-num text-xs font-bold tracking-[0.2em] text-[#faf0ca]">
                <Sparkles className="w-4 h-4" />
                ALL 5 LEVELS CLEARED
              </span>
              <h1 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight text-[#faf0ca]">
                YOU ARE THE ULTIMATE JAMMER!
              </h1>
            </>
          ) : (
            <>
              <span className="font-mono-num text-xs font-bold tracking-[0.2em] text-neutral-400">
                LEVEL {levelReached} · {villainsDefeated} VILLAINS DEFEATED
              </span>
              <h1 className="font-display text-6xl sm:text-7xl font-extrabold tracking-tight text-white">
                GAME OVER
              </h1>
            </>
          )}

          {/* Compact Run Metrics */}
          <div className="mt-2 flex items-center justify-center gap-4 text-sm font-mono-num text-neutral-300">
            <span>Score: {score.toLocaleString()} / 10,000</span>
            <span aria-hidden="true">·</span>
            <span>Hits: {successfulHits}</span>
            {savingResult && <span className="text-neutral-500">· Saving...</span>}
          </div>
        </section>

        {/* Level 1 Defeat: Strictly NO Power Card */}
        {rarity === null ? (
          <section className="w-full max-w-md rounded-2xl bg-neutral-950 border border-white/25 p-6 text-center flex flex-col items-center gap-4">
            <h2 className="font-display text-3xl font-bold">LEVEL 1 KNOCKOUT</h2>
            <p className="text-sm text-neutral-300 leading-relaxed">
              The Attention Thief caught you early. Reach Level 2 or higher to unlock your personalised Founder Power Card!
            </p>
            <button
              type="button"
              onClick={onReplay}
              className="w-full min-h-[52px] rounded-xl bg-white text-black font-display text-2xl font-extrabold tracking-wide hover:bg-neutral-200 active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-5 h-5" />
              <span>REPLAY</span>
            </button>
          </section>
        ) : (
          /* Level 2-5 Defeat OR Level 5 Victory: Full Shareable Power Card */
          <PowerCard
            playerName={playerName}
            levelReached={levelReached}
            score={score}
            outcome={outcome}
            rarity={rarity}
            onFeedback={showToast}
          />
        )}

        {/* After-Game Secondary Actions (Challenge a Friend + Join Waitlist) */}
        <section className="w-full max-w-md flex flex-col gap-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleChallengeFriend}
              disabled={challengeBusy}
              className="min-h-[48px] px-4 py-3 rounded-xl border-2 border-white text-white font-semibold text-sm hover:bg-white hover:text-black active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Link2 className="w-4 h-4 shrink-0" />
              <span>{challengeBusy ? 'Creating Link...' : 'Challenge a Friend'}</span>
            </button>

            <button
              type="button"
              onClick={() => setWaitlistOpen((v) => !v)}
              className="min-h-[48px] px-4 py-3 rounded-xl border-2 border-white/40 bg-neutral-950 text-white font-semibold text-sm hover:border-white active:scale-[0.98] transition-all inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Join Jammie Waitlist</span>
            </button>
          </div>

          {challengeUrl && (
            <div className="rounded-xl bg-neutral-950 border border-white/25 p-3 flex items-center justify-between gap-2">
              <span className="font-mono-num text-xs text-neutral-300 truncate">{challengeUrl}</span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="min-h-[36px] px-3 rounded-lg bg-white text-black text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                {copiedChallenge ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedChallenge ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}

          {waitlistOpen && (
            <form
              onSubmit={handleWaitlistSubmit}
              className="rounded-2xl bg-neutral-950 border border-white/30 p-5 flex flex-col gap-3"
            >
              <div>
                <h3 className="font-display text-2xl font-bold">JOIN THE JAMMIE.AI WAITLIST</h3>
                <p className="text-xs text-neutral-400">
                  Get early access when Jammie drops.
                </p>
              </div>

              <input
                type="text"
                required
                maxLength={80}
                value={waitlistName}
                onChange={(e) => setWaitlistName(e.target.value)}
                placeholder="Your name"
                className="min-h-[46px] px-3.5 rounded-lg bg-black border border-white/30 text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-white"
              />
              <input
                type="email"
                required
                maxLength={160}
                value={waitlistEmail}
                onChange={(e) => setWaitlistEmail(e.target.value)}
                placeholder="you@domain.com"
                className="min-h-[46px] px-3.5 rounded-lg bg-black border border-white/30 text-white text-sm placeholder:text-neutral-500 focus:outline-none focus:border-white"
              />

              <button
                type="submit"
                disabled={waitlistBusy}
                className="min-h-[46px] rounded-lg bg-white text-black font-bold text-sm hover:bg-neutral-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                {waitlistBusy ? 'Submitting...' : 'Reserve My Spot'}
              </button>

              {waitlistStatus && (
                <p
                  role="status"
                  className={`text-xs font-medium ${
                    waitlistStatus.ok ? 'text-white' : 'text-red-400'
                  }`}
                >
                  {waitlistStatus.msg}
                </p>
              )}
            </form>
          )}

          {feedback && (
            <p role="status" className="text-center font-mono-num text-xs text-neutral-300">
              {feedback}
            </p>
          )}
        </section>
      </main>
    </div>
  );
};
