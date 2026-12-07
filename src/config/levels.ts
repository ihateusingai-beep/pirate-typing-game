// ===========================================================================
// Level configuration — SEN 練習主線 + 挑戰保留
// Practice: 家鍵 → 上排 → 形狀；大寫→小寫→混合；無限時、準確優先
// ===========================================================================

import type { CaseMode, Level, Spell } from '../types';

function expandSpells(
  levelId: number,
  letters: string[],
  caseMode: CaseMode,
  rounds = 8,
): Spell[] {
  const pool = letters.map((L) => {
    if (caseMode === 'upper') return L.toUpperCase();
    if (caseMode === 'lower') return L.toLowerCase();
    return L; // mixed caller passes mixed already
  });

  const spells: Spell[] = [];
  for (let i = 0; i < rounds; i++) {
    const ch = pool[i % pool.length];
    // mild shuffle: rotate by round
    const pick = pool[(i * 3 + 1) % pool.length] ?? ch;
    spells.push({
      id: `p${levelId}-${i}-${pick}`,
      name: pick,
      tokens: [{ kind: 'char', value: pick }],
    });
  }
  return spells;
}

function mixedPool(letters: string[]): string[] {
  // alternate upper/lower across letters for mixed drills
  const out: string[] = [];
  letters.forEach((L, i) => {
    out.push(i % 2 === 0 ? L.toUpperCase() : L.toLowerCase());
  });
  // second pass flip
  letters.forEach((L, i) => {
    out.push(i % 2 === 0 ? L.toLowerCase() : L.toUpperCase());
  });
  return out;
}

function practiceLevel(opts: {
  id: number;
  name: string;
  letters: string[];
  caseMode: CaseMode;
  keysLabel: string;
  description: string;
  rounds?: number;
}): Level {
  const { id, name, letters, caseMode, keysLabel, description, rounds = 8 } = opts;
  const allowed = letters.map((l) => l.toLowerCase());
  const spells =
    caseMode === 'mixed'
      ? expandSpells(id, mixedPool(letters), 'mixed', rounds)
      : expandSpells(id, letters, caseMode, rounds);

  return {
    id,
    name,
    tier: 'apprentice',
    description,
    spells,
    enemiesPerWave: 1,
    timeLimit: 0,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: caseMode !== 'lower',
    track: 'practice',
    caseMode,
    allowedKeys: allowed,
    softFail: true,
    caseInsensitive: caseMode !== 'mixed',
    keysLabel,
  };
}

/** SEN 練習主線（逐步解鎖） */
export const PRACTICE_LEVELS: Level[] = [
  // —— 家鍵左 ASDF ——
  practiceLevel({
    id: 1,
    name: '家鍵左 · 大寫',
    letters: ['A', 'S', 'D', 'F'],
    caseMode: 'upper',
    keysLabel: 'A S D F',
    description: '左手家鍵大寫。撳啱就開炮。',
  }),
  practiceLevel({
    id: 2,
    name: '家鍵左 · 小寫',
    letters: ['A', 'S', 'D', 'F'],
    caseMode: 'lower',
    keysLabel: 'a s d f',
    description: '左手家鍵小寫。',
  }),
  practiceLevel({
    id: 3,
    name: '家鍵左 · 混合',
    letters: ['A', 'S', 'D', 'F'],
    caseMode: 'mixed',
    keysLabel: 'A a S s',
    description: '大寫同小寫一齊練。',
  }),

  // —— 家鍵右 JKL ——
  practiceLevel({
    id: 4,
    name: '家鍵右 · 大寫',
    letters: ['J', 'K', 'L'],
    caseMode: 'upper',
    keysLabel: 'J K L',
    description: '右手家鍵大寫。',
  }),
  practiceLevel({
    id: 5,
    name: '家鍵右 · 小寫',
    letters: ['J', 'K', 'L'],
    caseMode: 'lower',
    keysLabel: 'j k l',
    description: '右手家鍵小寫。',
  }),
  practiceLevel({
    id: 6,
    name: '家鍵右 · 混合',
    letters: ['J', 'K', 'L'],
    caseMode: 'mixed',
    keysLabel: 'J j K k',
    description: '右手大細階混合。',
  }),

  // —— 上排 QWER ——
  practiceLevel({
    id: 7,
    name: '上排 · 大寫',
    letters: ['Q', 'W', 'E', 'R'],
    caseMode: 'upper',
    keysLabel: 'Q W E R',
    description: '鍵盤上排左邊。',
  }),
  practiceLevel({
    id: 8,
    name: '上排 · 小寫',
    letters: ['Q', 'W', 'E', 'R'],
    caseMode: 'lower',
    keysLabel: 'q w e r',
    description: '上排小寫。',
  }),

  // —— 形狀：直筆 I L T ——
  practiceLevel({
    id: 9,
    name: '直筆 · 大寫',
    letters: ['I', 'L', 'T'],
    caseMode: 'upper',
    keysLabel: 'I L T',
    description: '直筆形狀：I L T。',
  }),
  practiceLevel({
    id: 10,
    name: '直筆 · 小寫',
    letters: ['I', 'L', 'T'],
    caseMode: 'lower',
    keysLabel: 'i l t',
    description: '直筆小寫。',
  }),

  // —— 形狀：圓形 O C G ——
  practiceLevel({
    id: 11,
    name: '圓形 · 大寫',
    letters: ['O', 'C', 'G'],
    caseMode: 'upper',
    keysLabel: 'O C G',
    description: '圓形字母：O C G。',
  }),
  practiceLevel({
    id: 12,
    name: '圓形 · 小寫',
    letters: ['O', 'C', 'G'],
    caseMode: 'lower',
    keysLabel: 'o c g',
    description: '圓形小寫。',
  }),
];

/** 挑戰模式：保留原 16 級（id 0–15），較難／可有計時 */
export const CHALLENGE_LEVELS: Level[] = [
  {
    id: 0,
    name: '航海圖',
    tier: 'tutorial',
    description: '歡迎來到海盜船長訓練！首先認識你的鍵盤 3 大區域。',
    spells: [],
    enemiesPerWave: 0,
    timeLimit: 0,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
  },
  {
    id: 1,
    name: '小巡邏艇',
    tier: 'apprentice',
    description: '單字符射擊：A S D F',
    spells: [
      { id: 'c1-a', name: '左舷巡邏艇', tokens: [{ kind: 'char', value: 'a' }] },
      { id: 'c1-s', name: '中巡邏艇', tokens: [{ kind: 'char', value: 's' }] },
      { id: 'c1-d', name: '右巡邏艇', tokens: [{ kind: 'char', value: 'd' }] },
      { id: 'c1-f', name: '護衛艇', tokens: [{ kind: 'char', value: 'f' }] },
    ],
    enemiesPerWave: 1,
    timeLimit: 0,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    softFail: false,
    caseInsensitive: true,
    allowedKeys: ['a', 's', 'd', 'f'],
  },
  {
    id: 2,
    name: '商船隊',
    tier: 'apprentice',
    description: '右手家鍵 J K L',
    spells: [
      { id: 'c2-j', name: '小型商船', tokens: [{ kind: 'char', value: 'j' }] },
      { id: 'c2-k', name: '中型商船', tokens: [{ kind: 'char', value: 'k' }] },
      { id: 'c2-l', name: '大型商船', tokens: [{ kind: 'char', value: 'l' }] },
    ],
    enemiesPerWave: 1,
    timeLimit: 0,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    softFail: false,
    caseInsensitive: true,
    allowedKeys: ['j', 'k', 'l'],
  },
  {
    id: 3,
    name: '漁船隊',
    tier: 'apprentice',
    description: '數字 1 2 3',
    spells: [
      { id: 'c3-1', name: '漁船 1 號', tokens: [{ kind: 'char', value: '1' }] },
      { id: 'c3-2', name: '漁船 2 號', tokens: [{ kind: 'char', value: '2' }] },
      { id: 'c3-3', name: '漁船 3 號', tokens: [{ kind: 'char', value: '3' }] },
    ],
    enemiesPerWave: 1,
    timeLimit: 0,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
  },
  {
    id: 4,
    name: '海盜斥侯',
    tier: 'apprentice',
    description: '數字 4 5 6 · 有限時',
    spells: [
      { id: 'c4-4', name: '斥侯 4 號', tokens: [{ kind: 'char', value: '4' }] },
      { id: 'c4-5', name: '斥侯 5 號', tokens: [{ kind: 'char', value: '5' }] },
      { id: 'c4-6', name: '斥侯 6 號', tokens: [{ kind: 'char', value: '6' }] },
    ],
    enemiesPerWave: 1,
    timeLimit: 25,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
  },
  {
    id: 5,
    name: '入港申請',
    tier: 'apprentice',
    description: '字母 + Enter',
    spells: [
      {
        id: 'c5-ab',
        name: '兩艦隊',
        tokens: [
          { kind: 'char', value: 'a' },
          { kind: 'char', value: 'b' },
          { kind: 'enter' },
        ],
      },
    ],
    enemiesPerWave: 1,
    timeLimit: 0,
    comboEnabled: false,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    caseInsensitive: true,
  },
  {
    id: 6,
    name: '護衛艦隊',
    tier: 'journeyman',
    description: '連續 abc',
    spells: [
      {
        id: 'c6-abc',
        name: '三連艦隊',
        tokens: [
          { kind: 'char', value: 'a' },
          { kind: 'char', value: 'b' },
          { kind: 'char', value: 'c' },
        ],
      },
      {
        id: 'c6-def',
        name: '另一艦隊',
        tokens: [
          { kind: 'char', value: 'd' },
          { kind: 'char', value: 'e' },
          { kind: 'char', value: 'f' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    caseInsensitive: true,
  },
  {
    id: 7,
    name: '海盜同盟',
    tier: 'journeyman',
    description: '跳躍 ajk',
    spells: [
      {
        id: 'c7-ajk',
        name: '跳躍艦隊',
        tokens: [
          { kind: 'char', value: 'a' },
          { kind: 'char', value: 'j' },
          { kind: 'char', value: 'k' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: false,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    caseInsensitive: true,
  },
  {
    id: 8,
    name: '修正射擊',
    tier: 'journeyman',
    description: '可用 Backspace',
    spells: [
      {
        id: 'c8-asd',
        name: '修正射擊',
        tokens: [
          { kind: 'char', value: 'a' },
          { kind: 'char', value: 's' },
          { kind: 'char', value: 'd' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    caseInsensitive: true,
  },
  {
    id: 9,
    name: '全數字艦隊',
    tier: 'journeyman',
    description: '頂排數字',
    spells: [
      {
        id: 'c9-789',
        name: '頂排一段',
        tokens: [
          { kind: 'char', value: '7' },
          { kind: 'char', value: '8' },
          { kind: 'char', value: '9' },
        ],
      },
      {
        id: 'c9-456',
        name: '頂排二段',
        tokens: [
          { kind: 'char', value: '4' },
          { kind: 'char', value: '5' },
          { kind: 'char', value: '6' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
  },
  {
    id: 10,
    name: '二段砲擊',
    tier: 'journeyman',
    description: '字母 + Enter 序列',
    spells: [
      {
        id: 'c10-ab',
        name: '二段砲擊',
        tokens: [
          { kind: 'char', value: 'a' },
          { kind: 'enter' },
          { kind: 'char', value: 'b' },
          { kind: 'enter' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: true,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: false,
    track: 'challenge',
    caseInsensitive: true,
  },
  {
    id: 11,
    name: '敵軍旗艦',
    tier: 'mage',
    description: '大階 ASD',
    spells: [
      {
        id: 'c11-asd',
        name: '敵軍旗艦',
        tokens: [
          { kind: 'char', value: 'A' },
          { kind: 'char', value: 'S' },
          { kind: 'char', value: 'D' },
        ],
        requiresCapsLock: true,
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: true,
    track: 'challenge',
    caseInsensitive: false,
  },
  {
    id: 12,
    name: '海軍上將',
    tier: 'mage',
    description: '混合大細階',
    spells: [
      {
        id: 'c12-mix',
        name: '上將旗',
        tokens: [
          { kind: 'char', value: 'F' },
          { kind: 'char', value: 'i' },
          { kind: 'char', value: 'R' },
          { kind: 'char', value: 'e' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: true,
    track: 'challenge',
    caseInsensitive: false,
  },
  {
    id: 13,
    name: '冰山清除',
    tier: 'mage',
    description: 'Delete + 字母',
    spells: [
      {
        id: 'c13-clear',
        name: '清除冰山',
        tokens: [
          { kind: 'delete' },
          { kind: 'char', value: 'a' },
          { kind: 'char', value: 'b' },
        ],
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: true,
    capsLockEnabled: false,
    track: 'challenge',
    caseInsensitive: true,
  },
  {
    id: 14,
    name: '求救訊號',
    tier: 'archmage',
    description: 'HELP + Enter',
    spells: [
      {
        id: 'c14-help',
        name: 'HELP',
        tokens: [
          { kind: 'char', value: 'H' },
          { kind: 'char', value: 'E' },
          { kind: 'char', value: 'L' },
          { kind: 'char', value: 'P' },
          { kind: 'enter' },
        ],
        requiresCapsLock: true,
      },
    ],
    enemiesPerWave: 2,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: true,
    track: 'challenge',
  },
  {
    id: 15,
    name: '黑珍珠號',
    tier: 'boss',
    description: 'BOSS：BLACKPEARL',
    spells: [
      {
        id: 'c15-boss',
        name: 'BLACK PEARL!',
        tokens: [
          { kind: 'char', value: 'B' },
          { kind: 'char', value: 'L' },
          { kind: 'char', value: 'A' },
          { kind: 'char', value: 'C' },
          { kind: 'char', value: 'K' },
          { kind: 'char', value: 'P' },
          { kind: 'char', value: 'E' },
          { kind: 'char', value: 'A' },
          { kind: 'char', value: 'R' },
          { kind: 'char', value: 'L' },
          { kind: 'enter' },
        ],
        requiresCapsLock: true,
      },
    ],
    enemiesPerWave: 1,
    timeLimit: 0,
    comboEnabled: true,
    spellPowerEnabled: false,
    backspaceEnabled: true,
    deleteEnabled: false,
    capsLockEnabled: true,
    track: 'challenge',
  },
];

/** 預設導出 = 練習主線（相容舊 import） */
export const LEVELS = PRACTICE_LEVELS;

export const PRACTICE_MAX = PRACTICE_LEVELS[PRACTICE_LEVELS.length - 1]?.id ?? 12;
export const CHALLENGE_MAX = 15;

export function getLevel(id: number): Level {
  const level = PRACTICE_LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Practice level ${id} not found`);
  return level;
}

export function getChallengeLevel(id: number): Level {
  const level = CHALLENGE_LEVELS.find((l) => l.id === id);
  if (!level) throw new Error(`Challenge level ${id} not found`);
  return level;
}

export function getLevelByTrack(track: 'practice' | 'challenge', id: number): Level {
  return track === 'challenge' ? getChallengeLevel(id) : getLevel(id);
}
