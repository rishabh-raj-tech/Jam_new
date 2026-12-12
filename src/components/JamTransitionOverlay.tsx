import React, { useEffect, useState } from 'react';
import { JamJarMascot } from '../characters/FounderPortraits';
import { getLevelConfig } from '../characters/roster';

interface JamTransitionOverlayProps {
  completedLevel: number;
  nextLevel: number;
  onComplete: () => void;
}

export const JamTransitionOverlay: React.FC<JamTransitionOverlayProps> = ({
  completedLevel,
  nextLevel,
  onComplete,
}) => {
  const [stage, setStage] = useState<'absorbing' | 'preview'>('absorbing');
  const defeatedCfg = getLevelConfig(completedLevel);
  const nextCfg = nextLevel <= 5 ? getLevelConfig(nextLevel) : null;
  const onCompleteRef = React.useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage('preview'), 1650);
    const t2 = window.setTimeout(() => onCompleteRef.current(), nextLevel <= 5 ? 3200 : 2100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [nextLevel]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/95 backdrop-blur-sm text-white flex flex-col items-center justify-center p-6 text-center"
      role="dialog"
      aria-live="assertive"
      aria-label="Level transition"
    >
      {stage === 'absorbing' ? (
        <div className="flex flex-col items-center gap-6 max-w-md animate-jam-pop">
          <p className="font-mono-num text-xs uppercase tracking-[0.22em] text-neutral-400">
            {defeatedCfg.villain.name} DEFEATED
          </p>

          {/* Animated Villain being sucked into the opening Jammie Jar */}
          <div className="relative w-48 h-48 flex items-end justify-center">
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-16 h-16 rounded-xl bg-white text-black border-2 border-white flex items-center justify-center font-display font-extrabold text-xl animate-villain-absorb z-10">
              KO
            </div>
            <JamJarMascot lidOpen size={136} />
          </div>

          <h2 className="font-display text-6xl sm:text-7xl font-extrabold tracking-tight text-white">
            IT&apos;S A JAM!
          </h2>
          <p className="text-sm text-neutral-300">
            {defeatedCfg.villain.name} was sealed into the Jammie jar.
          </p>
        </div>
      ) : nextCfg ? (
        <div className="flex flex-col items-center gap-4 max-w-md animate-jam-pop">
          <p className="font-mono-num text-xs uppercase tracking-[0.2em] text-neutral-400">
            {nextLevel === 5 ? 'ONE LAST JAM!' : `LEVEL ${nextLevel} INCOMING`}
          </p>
          <h2 className="font-display text-5xl sm:text-6xl font-extrabold tracking-tight">
            {nextCfg.founder.name}
          </h2>
          <p className="font-display text-2xl text-neutral-300">
            VS {nextCfg.villain.name}
          </p>
          <p className="text-xs font-mono-num text-neutral-400 mt-1">
            Special: {nextCfg.founder.specialName}
          </p>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 max-w-md animate-jam-pop">
          <h2 className="font-display text-6xl font-extrabold tracking-tight">
            ALL VILLAINS JAMMED!
          </h2>
        </div>
      )}
    </div>
  );
};
