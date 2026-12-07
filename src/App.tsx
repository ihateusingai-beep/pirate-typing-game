// ===========================================================================
// App — SEN root: 練習主線 / 挑戰副線
// ===========================================================================

import { useCallback, useState } from 'react';
import { GameProvider } from './contexts/GameContext';
import { MainMenu } from './pages/MainMenu';
import { PracticeSelect } from './pages/PracticeSelect';
import { ChallengeSelect } from './pages/ChallengeSelect';
import { Tutorial } from './pages/Tutorial';
import { Battle } from './pages/Battle';
import {
  loadProgress,
  clearProgress,
  recordStars,
  setKbMode,
} from './lib/storage';
import {
  PRACTICE_LEVELS,
  CHALLENGE_LEVELS,
  PRACTICE_MAX,
  getLevelByTrack,
} from './config/levels';
import type { KbMode, LevelTrack, Progress } from './types';
import { unlockSpeech } from './lib/tts';

type Screen =
  | 'menu'
  | 'practice-select'
  | 'challenge-select'
  | 'tutorial'
  | 'battle'
  | 'gameover';

interface GameOverInfo {
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  levelId: number;
  track: LevelTrack;
}

function AppInner() {
  const [screen, setScreen] = useState<Screen>('menu');
  const [progress, setProgress] = useState<Progress>(() => loadProgress());
  const [activeLevelId, setActiveLevelId] = useState<number>(1);
  const [track, setTrack] = useState<LevelTrack>('practice');
  const [gameOver, setGameOver] = useState<GameOverInfo | null>(null);

  const kbMode: KbMode = progress.kbMode ?? 'big';

  const handleKbModeChange = useCallback((mode: KbMode) => {
    setProgress((p) => setKbMode(p, mode));
  }, []);

  const handleBattleExit = useCallback(
    (won: boolean, stars: 0 | 1 | 2 | 3) => {
      setGameOver({ won, stars, levelId: activeLevelId, track });
      if (won) {
        setProgress((p) => recordStars(p, activeLevelId, stars, track));
      }
      setScreen('gameover');
    },
    [activeLevelId, track],
  );

  const handleNextLevel = useCallback(() => {
    const list = track === 'practice' ? PRACTICE_LEVELS : CHALLENGE_LEVELS.filter((l) => l.id >= 1);
    const idx = list.findIndex((l) => l.id === activeLevelId);
    const next = list[idx + 1];
    if (!next) {
      setGameOver(null);
      setScreen('menu');
      return;
    }
    setActiveLevelId(next.id);
    setGameOver(null);
    setScreen('battle');
  }, [activeLevelId, track]);

  const handleBackToMenu = useCallback(() => {
    setGameOver(null);
    setScreen('menu');
  }, []);

  const handleResetProgress = useCallback(() => {
    if (confirm('確定重置進度？')) {
      clearProgress();
      setProgress(loadProgress());
    }
  }, []);

  const startBattle = (levelId: number, t: LevelTrack) => {
    unlockSpeech();
    setTrack(t);
    setActiveLevelId(levelId);
    setGameOver(null);
    if (t === 'challenge' && levelId === 0) {
      setActiveLevelId(1);
      setScreen('tutorial');
      return;
    }
    setScreen('battle');
  };

  const maxForTrack =
    track === 'practice' ? PRACTICE_MAX : 15;
  const hasNext =
    !!gameOver?.won && gameOver.levelId < maxForTrack;

  return (
    <>
      {screen === 'menu' && (
        <MainMenu
          onPractice={() => setScreen('practice-select')}
          onChallenge={() => setScreen('challenge-select')}
          onResetProgress={handleResetProgress}
          highestLevelUnlocked={progress.highestLevelUnlocked}
          practiceMax={PRACTICE_MAX}
          starsByLevel={progress.starsByLevel}
        />
      )}

      {screen === 'practice-select' && (
        <PracticeSelect
          highestLevelUnlocked={progress.highestLevelUnlocked}
          starsByLevel={progress.starsByLevel}
          onSelectLevel={(id) => startBattle(id, 'practice')}
          onBack={handleBackToMenu}
        />
      )}

      {screen === 'challenge-select' && (
        <ChallengeSelect
          unlocked={progress.challengeUnlocked ?? 1}
          starsByLevel={progress.challengeStars ?? {}}
          onSelectLevel={(id) => startBattle(id, 'challenge')}
          onBack={handleBackToMenu}
        />
      )}

      {screen === 'tutorial' && (
        <Tutorial
          onComplete={() => setScreen('battle')}
          onSkip={() => setScreen('battle')}
        />
      )}

      {screen === 'battle' && (
        <Battle
          levelId={activeLevelId}
          track={track}
          kbMode={kbMode}
          onKbModeChange={handleKbModeChange}
          onExit={handleBattleExit}
        />
      )}

      {screen === 'gameover' && gameOver && (
        <GameOverScreen
          won={gameOver.won}
          stars={gameOver.stars}
          levelId={gameOver.levelId}
          track={gameOver.track}
          hasNext={hasNext}
          onNext={handleNextLevel}
          onMenu={handleBackToMenu}
          onRetry={() => {
            setGameOver(null);
            setScreen('battle');
          }}
          onSelect={() => {
            setGameOver(null);
            setScreen(gameOver.track === 'practice' ? 'practice-select' : 'challenge-select');
          }}
        />
      )}
    </>
  );
}

export default function App() {
  return (
    <GameProvider>
      <AppInner />
    </GameProvider>
  );
}

interface GameOverScreenProps {
  won: boolean;
  stars: 0 | 1 | 2 | 3;
  levelId: number;
  track: LevelTrack;
  hasNext: boolean;
  onNext: () => void;
  onRetry: () => void;
  onMenu: () => void;
  onSelect: () => void;
}

function GameOverScreen({
  won,
  stars,
  levelId,
  track,
  hasNext,
  onNext,
  onRetry,
  onMenu,
  onSelect,
}: GameOverScreenProps) {
  let levelName = `Lv${levelId}`;
  try {
    levelName = getLevelByTrack(track, levelId).name;
  } catch {
    /* keep */
  }

  return (
    <div className="h-full w-full flex items-center justify-center scene">
      <div
        className="max-w-md w-full mx-4 p-8 rounded-2xl text-center"
        style={{
          background: 'var(--color-pirate-bg3)',
          border: `2px solid ${won ? 'var(--color-pirate-gold)' : 'var(--color-pirate-enemy)'}`,
          boxShadow: won
            ? '0 0 40px -4px var(--color-pirate-gold)'
            : '0 0 40px -4px var(--color-pirate-enemy)',
        }}
      >
        <div className="text-6xl mb-4">{won ? '✓' : '💀'}</div>
        <h2 className="font-serif text-3xl mb-2" style={{ color: 'var(--color-pirate-gold)' }}>
          {won ? '完成！' : '再嚟過'}
        </h2>
        <div className="text-sm mb-1" style={{ color: 'var(--color-pirate-ink-mute)' }}>
          {levelName}
        </div>
        {won && (
          <div className="flex justify-center gap-1 my-4">
            {[0, 1, 2].map((i) => (
              <span
                key={i}
                style={{
                  fontSize: 28,
                  color: i < stars ? 'var(--color-pirate-gold)' : 'var(--color-pirate-line)',
                }}
              >
                ★
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-3 justify-center mt-6 flex-wrap">
          {!won && (
            <button onClick={onRetry} className="btn-primary">
              再試
            </button>
          )}
          {won && hasNext && (
            <button onClick={onNext} className="btn-primary">
              下一關 →
            </button>
          )}
          {won && !hasNext && (
            <div className="text-sm w-full mb-2" style={{ color: 'var(--color-pirate-gold)' }}>
              🏆 全部完成！
            </div>
          )}
          <button onClick={onSelect} className="btn-ghost">
            選關
          </button>
          <button onClick={onMenu} className="btn-ghost">
            主頁
          </button>
        </div>
      </div>
    </div>
  );
}
