import React, { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Zap } from 'lucide-react';
import { createJamGame, type JamGameController } from '../game/createJamGame';
import type { AttackKind, FightHudSnapshot } from '../scenes/FightScene';
import { getLevelConfig } from '../characters/roster';

interface ArenaScreenProps {
  playerName: string;
  challengeTargetScore?: number | null;
  muted: boolean;
  onToggleMute: () => void;
  onFinishRun: (result: {
    levelReached: number;
    score: number;
    successfulHits: number;
    villainsDefeated: number;
    outcome: 'won' | 'lost';
  }) => void;
  onShowJamTransition: (completedLevel: number, nextLevel: number, onContinue: () => void) => void;
}

export const ArenaScreen: React.FC<ArenaScreenProps> = ({
  playerName,
  challengeTargetScore,
  muted,
  onToggleMute,
  onFinishRun,
  onShowJamTransition,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<JamGameController | null>(null);

  const initialCfg = getLevelConfig(1);
  const [hud, setHud] = useState<FightHudSnapshot>({
    level: 1,
    founderName: initialCfg.founder.name,
    villainName: initialCfg.villain.name,
    villainSubtitle: initialCfg.villain.subtitle,
    specialName: initialCfg.founder.specialName,
    playerHp: 100,
    playerMaxHp: 100,
    villainHp: initialCfg.villain.maxHp,
    villainMaxHp: initialCfg.villain.maxHp,
    score: 0,
    successfulHits: 0,
    villainsDefeated: 0,
    specialCooldownMs: 0,
    specialCooldownTotalMs: 4500,
    comboCount: 0,
  });

  // Keep latest callbacks in refs so Phaser instance never restarts mid-run
  const finishRef = useRef(onFinishRun);
  const transitionRef = useRef(onShowJamTransition);
  finishRef.current = onFinishRun;
  transitionRef.current = onShowJamTransition;

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const controller = createJamGame(el, 1, {
      onHudUpdate: (snap) => setHud(snap),
      onLevelWon: ({ level, score, successfulHits, villainsDefeated }) => {
        if (level >= 5) {
          // Final boss defeated -> show Jam Jar transition then Victory!
          transitionRef.current(level, 6, () => {
            finishRef.current({
              levelReached: 5,
              score,
              successfulHits,
              villainsDefeated,
              outcome: 'won',
            });
          });
        } else {
          const nextLevel = level + 1;
          transitionRef.current(level, nextLevel, () => {
            controllerRef.current?.startLevel(nextLevel, score, successfulHits, villainsDefeated);
          });
        }
      },
      onGameLost: ({ level, score, successfulHits, villainsDefeated }) => {
        finishRef.current({
          levelReached: level,
          score,
          successfulHits,
          villainsDefeated,
          outcome: 'lost',
        });
      },
    });

    controllerRef.current = controller;

    return () => {
      controller.destroy();
      controllerRef.current = null;
    };
  }, []);

  const [pressedAttack, setPressedAttack] = useState<AttackKind | null>(null);

  const handleAttack = (kind: AttackKind) => {
    // Tactile haptic feedback on supported Android mobile browsers
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'special' ? [22, 18, 28] : 16);
    }
    setPressedAttack(kind);
    window.setTimeout(() => {
      setPressedAttack((curr) => (curr === kind ? null : curr));
    }, 110);
    controllerRef.current?.attack(kind);
  };

  const playerPct = Math.max(0, Math.min(100, (hud.playerHp / hud.playerMaxHp) * 100));
  const villainPct = Math.max(0, Math.min(100, (hud.villainHp / hud.villainMaxHp) * 100));
  const specialReady = hud.specialCooldownMs <= 0;
  const specialSeconds = (hud.specialCooldownMs / 1000).toFixed(1);

  return (
    <div
      className="min-h-[100dvh] bg-black text-white flex flex-col justify-between select-none touch-manipulation overflow-hidden"
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Compact Arcade Top HUD */}
      <header className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-2 flex flex-col gap-1.5 sm:gap-2">
        <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-mono-num">
            <span className="font-bold text-white">LVL {hud.level}/5</span>
            <span className="text-neutral-500">·</span>
            <span className="text-neutral-300 truncate max-w-[120px] sm:max-w-none">{playerName}</span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 font-mono-num">
            {typeof challengeTargetScore === 'number' && (
              <span className="hidden sm:inline text-xs text-neutral-400">
                Target: {challengeTargetScore.toLocaleString()}
              </span>
            )}
            <span className="font-bold text-base sm:text-lg text-white">
              {hud.score.toLocaleString()} PTS
            </span>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Unmute audio' : 'Mute audio'}
              className="min-h-[44px] min-w-[44px] rounded-lg border border-white/25 flex items-center justify-center hover:bg-white hover:text-black active:scale-95 transition-all cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Dual Health Bars */}
        <div className="grid grid-cols-2 gap-3 sm:gap-5 items-center">
          {/* Player Health */}
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight truncate">
                {hud.founderName}
              </span>
              <span className="font-mono-num text-[11px] sm:text-xs text-neutral-300 shrink-0">
                {hud.playerHp}/{hud.playerMaxHp} HP
              </span>
            </div>
            <div className="h-4 sm:h-5 w-full rounded bg-neutral-900 border border-white/40 overflow-hidden p-0.5">
              <div
                className="h-full bg-white rounded-xs transition-all duration-150"
                style={{ width: `${playerPct}%` }}
              />
            </div>
          </div>

          {/* Villain Health */}
          <div className="flex flex-col gap-1">
            <div className="flex items-baseline justify-between gap-1">
              <span className="font-mono-num text-[11px] sm:text-xs text-neutral-300 shrink-0">
                {hud.villainHp}/{hud.villainMaxHp} HP
              </span>
              <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-right truncate">
                {hud.villainName}
              </span>
            </div>
            <div className="h-4 sm:h-5 w-full rounded bg-neutral-900 border border-white/40 overflow-hidden p-0.5 flex justify-end">
              <div
                className="h-full bg-white/85 rounded-xs transition-all duration-150"
                style={{ width: `${villainPct}%` }}
              />
            </div>
          </div>
        </div>
      </header>

      {/* Phaser 2D Arena Stage */}
      <main className="w-full max-w-5xl mx-auto px-2 sm:px-6 flex-1 flex items-center justify-center min-h-0 py-1">
        <div className="w-full h-full max-h-[54dvh] min-h-[210px] rounded-2xl border-2 border-white/25 bg-[#050505] overflow-hidden shadow-2xl flex items-center justify-center touch-none">
          <div ref={containerRef} className="w-full h-full touch-none" />
        </div>
      </main>

      {/* Mobile-First Thumb Controls + Keyboard Hints */}
      <footer className="w-full max-w-5xl mx-auto px-3 sm:px-6 pt-2 pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleAttack('punch');
            }}
            onClick={(e) => {
              if (e.detail === 0) handleAttack('punch');
            }}
            className={`min-h-[72px] sm:min-h-[76px] rounded-xl bg-white text-black font-display text-2xl font-extrabold tracking-wide transition-transform flex flex-col items-center justify-center cursor-pointer touch-manipulation select-none ${
              pressedAttack === 'punch' ? 'scale-95 bg-neutral-200' : 'active:scale-95'
            }`}
          >
            <span>PUNCH</span>
            <span className="font-mono-num text-[11px] font-semibold text-neutral-600">
              TAP · [J]
            </span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => {
              e.preventDefault();
              handleAttack('kick');
            }}
            onClick={(e) => {
              if (e.detail === 0) handleAttack('kick');
            }}
            className={`min-h-[72px] sm:min-h-[76px] rounded-xl bg-white text-black font-display text-2xl font-extrabold tracking-wide transition-transform flex flex-col items-center justify-center cursor-pointer touch-manipulation select-none ${
              pressedAttack === 'kick' ? 'scale-95 bg-neutral-200' : 'active:scale-95'
            }`}
          >
            <span>KICK</span>
            <span className="font-mono-num text-[11px] font-semibold text-neutral-600">
              TAP · [K]
            </span>
          </button>

          <button
            type="button"
            disabled={!specialReady}
            onPointerDown={(e) => {
              e.preventDefault();
              handleAttack('special');
            }}
            onClick={(e) => {
              if (e.detail === 0) handleAttack('special');
            }}
            className={`min-h-[72px] sm:min-h-[76px] rounded-xl border-2 font-display text-2xl font-extrabold tracking-wide transition-all flex flex-col items-center justify-center touch-manipulation select-none ${
              specialReady
                ? pressedAttack === 'special'
                  ? 'bg-neutral-200 text-black border-white scale-95 cursor-pointer'
                  : 'bg-white text-black border-white active:scale-95 cursor-pointer'
                : 'bg-neutral-900 text-neutral-400 border-white/25 cursor-not-allowed'
            }`}
          >
            <span className="inline-flex items-center gap-1">
              <Zap className="w-4 h-4 shrink-0" />
              <span>SPECIAL</span>
            </span>
            <span className="font-mono-num text-[11px] font-semibold">
              {specialReady ? `${hud.specialName.split(' ')[0]} · [L]` : `${specialSeconds}s`}
            </span>
          </button>
        </div>

        <div className="flex items-center justify-between text-xs text-neutral-400 font-mono-num px-1">
          <span>KEEP JAMMING! · Hits: {hud.successfulHits}</span>
          <span>Combo: {hud.comboCount}x</span>
        </div>
      </footer>
    </div>
  );
};
