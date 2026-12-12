import { useCallback, useEffect, useState } from 'react';
import { LandingScreen } from './components/LandingScreen';
import { ArenaScreen } from './components/ArenaScreen';
import { JamTransitionOverlay } from './components/JamTransitionOverlay';
import { AfterGameScreen } from './components/AfterGameScreen';
import { LeaderboardModal } from './components/LeaderboardModal';
import { jamApi, type ApiChallenge, type ApiResult } from './services/api';
import { arcadeSound } from './game/sound';

type ScreenState = 'landing' | 'playing' | 'after';

interface ActiveTransition {
  completedLevel: number;
  nextLevel: number;
  onContinue: () => void;
}

interface CompletedRun {
  levelReached: number;
  score: number;
  successfulHits: number;
  villainsDefeated: number;
  outcome: 'won' | 'lost';
}

export default function App() {
  const [screen, setScreen] = useState<ScreenState>('landing');
  const [playerName, setPlayerName] = useState('Jammer');
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);

  const [challenge, setChallenge] = useState<ApiChallenge | null>(null);
  const [transition, setTransition] = useState<ActiveTransition | null>(null);
  const [completedRun, setCompletedRun] = useState<CompletedRun | null>(null);
  const [savedResult, setSavedResult] = useState<ApiResult | null>(null);
  const [savingResult, setSavingResult] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);

  // Read challenge ID or saved result ID from URL query params on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const challengeId = params.get('challenge');
    if (challengeId) {
      jamApi.getChallenge(challengeId).then((found) => {
        if (found) setChallenge(found);
      });
    }
  }, []);

  const toggleMute = () => {
    setMuted((prev) => {
      const next = !prev;
      arcadeSound.muted = next;
      return next;
    });
  };

  const startRun = async (chosenName: string) => {
    const clean = chosenName.trim() || 'Jammer';
    setPlayerName(clean);
    setCompletedRun(null);
    setSavedResult(null);
    setTransition(null);
    setScreen('playing');

    const { player } = await jamApi.createPlayer(clean);
    setPlayerId(player.id);
  };

  const handleReplay = () => {
    setCompletedRun(null);
    setSavedResult(null);
    setTransition(null);
    setScreen('playing');
  };

  const handleShowJamTransition = useCallback(
    (completedLevel: number, nextLevel: number, onContinue: () => void) => {
      setTransition({ completedLevel, nextLevel, onContinue });
    },
    [],
  );

  const handleTransitionComplete = useCallback(() => {
    const active = transition;
    setTransition(null);
    if (active) {
      active.onContinue();
    }
  }, [transition]);

  const handleFinishRun = useCallback(
    async (run: CompletedRun) => {
      setCompletedRun(run);
      setScreen('after');
      setSavingResult(true);
      try {
        const { result } = await jamApi.saveResult({
          playerId,
          playerName,
          levelReached: run.levelReached,
          totalScore: run.score,
          villainsDefeated: run.villainsDefeated,
          successfulHits: run.successfulHits,
          outcome: run.outcome,
        });
        setSavedResult(result);
      } finally {
        setSavingResult(false);
      }
    },
    [playerId, playerName],
  );

  return (
    <>
      {screen === 'landing' && (
        <LandingScreen
          initialName={playerName === 'Jammer' ? '' : playerName}
          challenge={challenge}
          muted={muted}
          onToggleMute={toggleMute}
          onStartGame={startRun}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
        />
      )}

      {screen === 'playing' && (
        <ArenaScreen
          playerName={playerName}
          challengeTargetScore={challenge?.targetScore ?? null}
          muted={muted}
          onToggleMute={toggleMute}
          onFinishRun={handleFinishRun}
          onShowJamTransition={handleShowJamTransition}
        />
      )}

      {screen === 'after' && completedRun && (
        <AfterGameScreen
          playerName={playerName}
          levelReached={completedRun.levelReached}
          score={completedRun.score}
          successfulHits={completedRun.successfulHits}
          villainsDefeated={completedRun.villainsDefeated}
          outcome={completedRun.outcome}
          savedResult={savedResult}
          savingResult={savingResult}
          onReplay={handleReplay}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
        />
      )}

      {transition && (
        <JamTransitionOverlay
          completedLevel={transition.completedLevel}
          nextLevel={transition.nextLevel}
          onComplete={handleTransitionComplete}
        />
      )}

      <LeaderboardModal open={leaderboardOpen} onClose={() => setLeaderboardOpen(false)} />
    </>
  );
}
