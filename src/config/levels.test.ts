import { describe, it, expect } from 'vitest';
import { PRACTICE_LEVELS, CHALLENGE_LEVELS, getLevel, getChallengeLevel, LEVELS } from './levels';

describe('PRACTICE_LEVELS (SEN)', () => {
  it('has 12 practice levels id 1..12', () => {
    expect(PRACTICE_LEVELS).toHaveLength(12);
    expect(PRACTICE_LEVELS.map((l) => l.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
  });

  it('LEVELS alias equals PRACTICE_LEVELS', () => {
    expect(LEVELS).toBe(PRACTICE_LEVELS);
  });

  it('every practice level is accuracy-first (no timer, softFail)', () => {
    for (const level of PRACTICE_LEVELS) {
      expect(level.timeLimit).toBe(0);
      expect(level.softFail).toBe(true);
      expect(level.track).toBe('practice');
      expect(level.allowedKeys?.length).toBeGreaterThan(0);
      expect(level.spells.length).toBeGreaterThan(0);
    }
  });

  it('case track: upper then lower then mixed on home-left', () => {
    expect(PRACTICE_LEVELS[0].caseMode).toBe('upper');
    expect(PRACTICE_LEVELS[1].caseMode).toBe('lower');
    expect(PRACTICE_LEVELS[2].caseMode).toBe('mixed');
  });

  it('mixed levels are case-sensitive; upper/lower insensitive', () => {
    for (const level of PRACTICE_LEVELS) {
      if (level.caseMode === 'mixed') {
        expect(level.caseInsensitive).toBe(false);
      } else {
        expect(level.caseInsensitive).toBe(true);
      }
    }
  });

  it('unique spell ids', () => {
    const allIds = PRACTICE_LEVELS.flatMap((l) => l.spells.map((s) => s.id));
    expect(new Set(allIds).size).toBe(allIds.length);
  });
});

describe('CHALLENGE_LEVELS', () => {
  it('contains L0–L15', () => {
    expect(CHALLENGE_LEVELS).toHaveLength(16);
    expect(CHALLENGE_LEVELS.map((l) => l.id)).toEqual([
      0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
    ]);
  });

  it('L15 is boss', () => {
    expect(CHALLENGE_LEVELS[15].tier).toBe('boss');
  });
});

describe('getLevel / getChallengeLevel', () => {
  it('returns practice by id', () => {
    expect(getLevel(1).name).toContain('家鍵左');
    expect(getLevel(12).keysLabel).toBe('o c g');
  });

  it('throws on bad practice id', () => {
    expect(() => getLevel(0)).toThrow();
    expect(() => getLevel(99)).toThrow();
  });

  it('returns challenge by id', () => {
    expect(getChallengeLevel(0).name).toBe('航海圖');
    expect(getChallengeLevel(15).tier).toBe('boss');
  });
});
