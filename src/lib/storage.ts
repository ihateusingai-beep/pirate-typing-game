// ===========================================================================
// LocalStorage wrapper — pirate SEN v2
// ===========================================================================

import type { KbMode, Progress } from '../types';
import { PRACTICE_MAX, CHALLENGE_MAX } from '../config/levels';

const STORAGE_KEY = 'pirate-typing-progress-v2';
/** Exposed for tests + future migrations */
export const STORAGE_KEY_PUBLIC = STORAGE_KEY;

const DEFAULT_PROGRESS: Progress = {
  highestLevelUnlocked: 1, // SEN: start with U1 visible
  starsByLevel: {},
  totalLevelsCompleted: 0,
  bestCombo: 0,
  challengeUnlocked: 1,
  challengeStars: {},
  kbMode: 'big',
};

export function loadProgress(): Progress {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // one-shot migrate from v1 if present
      const v1 = localStorage.getItem('pirate-typing-progress-v1');
      if (v1) {
        try {
          const old = JSON.parse(v1);
          const migrated: Progress = {
            ...DEFAULT_PROGRESS,
            // reset practice unlock to 1 for SEN curriculum change
            highestLevelUnlocked: 1,
            starsByLevel: {},
            challengeUnlocked: Math.max(1, Number(old.highestLevelUnlocked) || 1),
            challengeStars: old.starsByLevel ?? {},
            bestCombo: old.bestCombo ?? 0,
          };
          saveProgress(migrated);
          return migrated;
        } catch {
          /* fall through */
        }
      }
      return { ...DEFAULT_PROGRESS };
    }
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_PROGRESS, ...parsed };
  } catch {
    return { ...DEFAULT_PROGRESS };
  }
}

export function saveProgress(p: Progress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
  } catch {
    // ignore
  }
}

export function clearProgress(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function recordStars(
  progress: Progress,
  levelId: number,
  stars: 0 | 1 | 2 | 3,
  track: 'practice' | 'challenge' = 'practice',
): Progress {
  if (track === 'challenge') {
    const existing = progress.challengeStars?.[levelId] ?? 0;
    const next: Progress = {
      ...progress,
      challengeStars: {
        ...(progress.challengeStars ?? {}),
        [levelId]: Math.max(existing, stars) as 0 | 1 | 2 | 3,
      },
      challengeUnlocked: Math.min(
        CHALLENGE_MAX,
        Math.max(progress.challengeUnlocked ?? 1, levelId + 1),
      ),
      totalLevelsCompleted: progress.totalLevelsCompleted + 1,
    };
    saveProgress(next);
    return next;
  }

  const existing = progress.starsByLevel[levelId] ?? 0;
  const next: Progress = {
    ...progress,
    starsByLevel: {
      ...progress.starsByLevel,
      [levelId]: Math.max(existing, stars) as 0 | 1 | 2 | 3,
    },
    highestLevelUnlocked: Math.min(
      PRACTICE_MAX,
      Math.max(progress.highestLevelUnlocked, levelId + 1),
    ),
    totalLevelsCompleted: progress.totalLevelsCompleted + 1,
  };
  saveProgress(next);
  return next;
}

export function recordCombo(progress: Progress, combo: number): Progress {
  if (combo <= progress.bestCombo) return progress;
  const next: Progress = { ...progress, bestCombo: combo };
  saveProgress(next);
  return next;
}

export function setKbMode(progress: Progress, kbMode: KbMode): Progress {
  const next = { ...progress, kbMode };
  saveProgress(next);
  return next;
}
