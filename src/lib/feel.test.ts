import { describe, expect, it } from 'vitest';
import {
  FEEL,
  buildProjectile,
  buildDebris,
  buildSpark,
  buildFloat,
  cannonColor,
  prefersReducedMotion,
} from './feel';

describe('FEEL config (gamedev-feel SEN)', () => {
  it('keeps SEN shake ≤4px and hit-stop in 40–80ms', () => {
    expect(FEEL.shakeMaxPx).toBeLessThanOrEqual(4);
    expect(FEEL.hitStopMs).toBeGreaterThanOrEqual(40);
    expect(FEEL.hitStopMs).toBeLessThanOrEqual(80);
  });

  it('centralizes 8-pack tunables', () => {
    expect(FEEL.projectileMs).toBeGreaterThan(0);
    expect(FEEL.debrisCount).toBeGreaterThanOrEqual(6);
    expect(FEEL.trailN).toBeGreaterThanOrEqual(4);
    expect(FEEL.finisherMs).toBeGreaterThan(0);
    expect(FEEL.comboPitchMax).toBeGreaterThan(0);
    expect(FEEL.edgeFlashMs).toBeGreaterThan(0);
  });

  it('builds projectile + trail ghosts', () => {
    const full = buildProjectile(50, 88, 40, 30, 'fire', false);
    expect(full.length).toBe(1 + FEEL.trailN);
    expect(full[0].kind).toBe('projectile');
    expect(full[0].color).toBe(cannonColor('fire'));

    const reduced = buildProjectile(50, 88, 40, 30, 'normal', true);
    expect(reduced.length).toBe(1);
    expect(reduced[0].life).toBeLessThan(FEEL.projectileMs);
  });

  it('builds debris only when motion allowed', () => {
    expect(buildDebris(40, 30, true)).toHaveLength(0);
    const d = buildDebris(40, 30, false);
    expect(d.length).toBe(FEEL.debrisCount);
    expect(d.every((x) => x.kind === 'debris')).toBe(true);
  });

  it('builds spark + float markers', () => {
    expect(buildSpark(10, 20, 'ultimate').kind).toBe('spark');
    expect(buildFloat(10, 20, '✓').text).toBe('✓');
  });

  it('prefersReducedMotion is boolean', () => {
    expect(typeof prefersReducedMotion()).toBe('boolean');
  });
});
