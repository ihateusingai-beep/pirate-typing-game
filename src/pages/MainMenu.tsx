// ===========================================================================
// MainMenu — SEN: 練習 / 挑戰 兩大掣
// ===========================================================================

import { unlockSpeech } from '../lib/tts';

interface MainMenuProps {
  onPractice: () => void;
  onChallenge: () => void;
  onResetProgress?: () => void;
  highestLevelUnlocked: number;
  practiceMax: number;
  starsByLevel: Record<number, 0 | 1 | 2 | 3>;
}

export function MainMenu({
  onPractice,
  onChallenge,
  onResetProgress,
  highestLevelUnlocked,
  practiceMax,
  starsByLevel,
}: MainMenuProps) {
  const totalStars = Object.values(starsByLevel).reduce<number>((a, b) => a + b, 0);
  const done = Math.max(0, highestLevelUnlocked - 1);

  return (
    <div className="scene h-full w-full flex flex-col p-6 md:p-8">
      <div className="flex items-center justify-between">
        <div
          className="font-serif text-xl md:text-2xl flex items-center gap-2"
          style={{ color: 'var(--color-pirate-gold)' }}
        >
          ⚓ 海盜船長炮台
        </div>
        <div className="text-sm" style={{ color: 'var(--color-pirate-ink-mute)' }}>
          完成 {done} / {practiceMax}
        </div>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center gap-6">
        <div className="text-center mb-2">
          <h1
            className="font-serif text-3xl md:text-5xl mb-3"
            style={{ color: 'var(--color-pirate-ink)' }}
          >
            撳鍵開炮
          </h1>
          <p className="text-base max-w-sm mx-auto" style={{ color: 'var(--color-pirate-ink-mute)' }}>
            睇字母 → 撳啱嘅鍵 → 擊沉敵艦
          </p>
        </div>

        <div className="flex flex-col gap-4 w-full max-w-sm">
          <button
            type="button"
            className="btn-primary w-full justify-center text-lg py-4"
            style={{ minHeight: 64, fontSize: 20 }}
            onClick={() => {
              unlockSpeech();
              onPractice();
            }}
          >
            🎮 練習
          </button>
          <button
            type="button"
            className="btn-ghost w-full justify-center text-base py-3"
            style={{ minHeight: 52 }}
            onClick={() => {
              unlockSpeech();
              onChallenge();
            }}
          >
            ⚔️ 挑戰
          </button>
        </div>

        <div
          className="flex items-center gap-3 px-4 py-2 rounded-lg text-sm"
          style={{
            background: 'rgba(20, 42, 64, 0.7)',
            border: '1px solid var(--color-pirate-line)',
          }}
        >
          <span style={{ color: 'var(--color-pirate-gold)' }}>⭐</span>
          <span style={{ color: 'var(--color-pirate-ink-mute)' }}>星星</span>
          <span className="font-semibold">{totalStars}</span>
        </div>
      </div>

      {onResetProgress && (
        <div className="flex justify-center">
          <button onClick={onResetProgress} className="btn-ghost text-xs">
            重置進度
          </button>
        </div>
      )}
    </div>
  );
}
