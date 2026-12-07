// ===========================================================================
// Core game types — Pirate Captain's Cannon (SEN 中度)
// ===========================================================================

/** A single key that can appear on a spell / cannon command */
export type KeyToken =
  | { kind: 'char'; value: string }
  | { kind: 'enter' }
  | { kind: 'backspace' }
  | { kind: 'delete' }
  | { kind: 'capslock' }
  | { kind: 'arrow'; direction: 'up' | 'down' | 'left' | 'right' };

export interface Spell {
  id: string;
  name: string;
  tokens: KeyToken[];
  requiresCapsLock?: boolean;
}

export interface Enemy {
  id: string;
  rune: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
  isTarget?: boolean;
}

export type CaseMode = 'upper' | 'lower' | 'mixed';
export type LevelTrack = 'practice' | 'challenge';
export type KbMode = 'big' | 'qwerty';

export interface Level {
  id: number;
  name: string;
  tier: 'tutorial' | 'apprentice' | 'journeyman' | 'mage' | 'archmage' | 'boss';
  description: string;
  spells: Spell[];
  enemiesPerWave: number;
  timeLimit: number;
  comboEnabled: boolean;
  spellPowerEnabled: boolean;
  backspaceEnabled: boolean;
  deleteEnabled: boolean;
  capsLockEnabled: boolean;
  track?: LevelTrack;
  caseMode?: CaseMode;
  allowedKeys?: string[];
  softFail?: boolean;
  caseInsensitive?: boolean;
  keysLabel?: string;
}

export interface Progress {
  highestLevelUnlocked: number;
  starsByLevel: Record<number, 0 | 1 | 2 | 3>;
  totalLevelsCompleted: number;
  bestCombo: number;
  challengeUnlocked?: number;
  challengeStars?: Record<number, 0 | 1 | 2 | 3>;
  kbMode?: KbMode;
}

export interface GameState {
  hp: number;
  maxHp: number;
  score: number;
  combo: number;
  currentLevelId: number;
  currentWave: number;
  totalWaves: number;
  remainingSeconds: number;
  capLockOn: boolean;
  gameStatus: 'idle' | 'playing' | 'won' | 'lost';
  cannonType: 'normal' | 'fire' | 'ultimate';
}

export function tokenToKey(token: KeyToken): string {
  switch (token.kind) {
    case 'char': return token.value;
    case 'enter': return 'Enter';
    case 'backspace': return 'Backspace';
    case 'delete': return 'Delete';
    case 'capslock': return 'CapsLock';
    case 'arrow': return `Arrow${token.direction[0].toUpperCase()}${token.direction.slice(1)}`;
  }
}

/**
 * Map KeyboardEvent.key → KeyToken.
 * - Keep Shift-produced case as-is (A stays A).
 * - When capsLockOn and letter is lowercase, force upper.
 * - Digits / symbols pass through.
 */
export function keyEventToChar(key: string, capsLockOn: boolean): KeyToken | null {
  if (key === 'Enter') return { kind: 'enter' };
  if (key === 'Backspace') return { kind: 'backspace' };
  if (key === 'Delete') return { kind: 'delete' };
  if (key === 'CapsLock') return { kind: 'capslock' };
  if (key.startsWith('Arrow')) {
    const dir = key.slice(5).toLowerCase() as 'up' | 'down' | 'left' | 'right';
    return { kind: 'arrow', direction: dir };
  }
  if (key.length === 1) {
    if (/[a-zA-Z]/.test(key)) {
      if (capsLockOn) {
        return { kind: 'char', value: key.toUpperCase() };
      }
      // Preserve actual typed case (Shift+a → 'A' from browser)
      return { kind: 'char', value: key };
    }
    return { kind: 'char', value: key };
  }
  return null;
}
