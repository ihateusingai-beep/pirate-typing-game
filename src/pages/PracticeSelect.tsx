// ===========================================================================
// PracticeSelect — 階段式解鎖：只顯示已開 + 下一關
// ===========================================================================

import { PRACTICE_LEVELS } from '../config/levels';
import { unlockSpeech } from '../lib/tts';

interface PracticeSelectProps {
  highestLevelUnlocked: number;
  starsByLevel: Record<number, 0 | 1 | 2 | 3>;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export function PracticeSelect({
  highestLevelUnlocked,
  starsByLevel,
  onSelectLevel,
  onBack,
}: PracticeSelectProps) {
  // Show unlocked + the next locked teaser only (low cognitive load)
  const visible = PRACTICE_LEVELS.filter(
    (l) => l.id <= highestLevelUnlocked + 0, // unlocked only
  );
  // Always include next locked as dimmed if any
  const nextLocked = PRACTICE_LEVELS.find((l) => l.id === highestLevelUnlocked + 1);

  return (
    <div className="scene h-full w-full flex flex-col p-5 overflow-y-auto">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <button type="button" className="btn-ghost text-sm" onClick={onBack}>
          ← 主頁
        </button>
        <h2 className="font-serif text-xl" style={{ color: 'var(--color-pirate-gold)' }}>
          練習
        </h2>
        <div className="w-16" />
      </div>

      <p className="text-sm mb-4 text-center" style={{ color: 'var(--color-pirate-ink-mute)' }}>
        完成一關，先開下一關
      </p>

      <div className="flex flex-col gap-3 max-w-md mx-auto w-full">
        {visible.map((level) => {
          const stars = starsByLevel[level.id] ?? 0;
          const isCurrent = level.id === highestLevelUnlocked;
          return (
            <button
              key={level.id}
              type="button"
              onClick={() => {
                unlockSpeech();
                onSelectLevel(level.id);
              }}
              className="text-left rounded-xl px-4 py-4"
              style={{
                background: isCurrent
                  ? 'rgba(251, 191, 36, 0.12)'
                  : 'rgba(20, 42, 64, 0.85)',
                border: `2px solid ${
                  isCurrent ? 'var(--color-pirate-gold)' : 'var(--color-pirate-line)'
                }`,
                minHeight: 72,
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="font-semibold text-base" style={{ color: 'var(--color-pirate-ink)' }}>
                    {level.id}. {level.name}
                  </div>
                  <div className="text-sm mt-1 font-mono" style={{ color: 'var(--color-pirate-cyan)' }}>
                    {level.keysLabel}
                  </div>
                </div>
                <div className="flex gap-0.5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} style={{ color: i < stars ? 'var(--color-pirate-gold)' : 'var(--color-pirate-line)' }}>
                      ★
                    </span>
                  ))}
                </div>
              </div>
            </button>
          );
        })}

        {nextLocked && (
          <div
            className="rounded-xl px-4 py-4 opacity-50"
            style={{
              background: 'rgba(20, 42, 64, 0.5)',
              border: '2px dashed var(--color-pirate-line)',
              minHeight: 72,
            }}
          >
            <div className="font-semibold text-base" style={{ color: 'var(--color-pirate-ink-mute)' }}>
              🔒 {nextLocked.id}. {nextLocked.name}
            </div>
            <div className="text-sm mt-1">過關後解鎖</div>
          </div>
        )}
      </div>
    </div>
  );
}
