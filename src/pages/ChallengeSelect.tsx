// ===========================================================================
// ChallengeSelect — 挑戰關卡表（次要）
// ===========================================================================

import { CHALLENGE_LEVELS } from '../config/levels';
import { unlockSpeech } from '../lib/tts';

interface ChallengeSelectProps {
  unlocked: number;
  starsByLevel: Record<number, 0 | 1 | 2 | 3>;
  onSelectLevel: (levelId: number) => void;
  onBack: () => void;
}

export function ChallengeSelect({
  unlocked,
  starsByLevel,
  onSelectLevel,
  onBack,
}: ChallengeSelectProps) {
  const levels = CHALLENGE_LEVELS.filter((l) => l.id >= 1);

  return (
    <div className="scene h-full w-full flex flex-col p-5 overflow-y-auto">
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <button type="button" className="btn-ghost text-sm" onClick={onBack}>
          ← 主頁
        </button>
        <h2 className="font-serif text-xl" style={{ color: 'var(--color-pirate-gold)' }}>
          挑戰
        </h2>
        <div className="w-16" />
      </div>

      <p className="text-sm mb-4 text-center" style={{ color: 'var(--color-pirate-ink-mute)' }}>
        較難 · 適合熟練習後
      </p>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-w-2xl mx-auto w-full">
        {levels.map((level) => {
          const isOpen = level.id <= unlocked;
          const stars = starsByLevel[level.id] ?? 0;
          return (
            <button
              key={level.id}
              type="button"
              disabled={!isOpen}
              onClick={() => {
                if (!isOpen) return;
                unlockSpeech();
                onSelectLevel(level.id);
              }}
              className="rounded-xl px-3 py-3 text-left"
              style={{
                background: 'rgba(20, 42, 64, 0.85)',
                border: '1px solid var(--color-pirate-line)',
                opacity: isOpen ? 1 : 0.4,
                minHeight: 64,
              }}
            >
              <div className="text-xs" style={{ color: 'var(--color-pirate-ink-mute)' }}>
                {isOpen ? `Lv${level.id}` : '🔒'}
              </div>
              <div className="font-semibold text-sm mt-1">{level.name}</div>
              {isOpen && stars > 0 && (
                <div className="text-xs mt-1" style={{ color: 'var(--color-pirate-gold)' }}>
                  {'★'.repeat(stars)}
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
