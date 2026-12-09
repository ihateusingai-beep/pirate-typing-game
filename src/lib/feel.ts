// ===========================================================================
// FEEL — gamedev-feel SEN DOM 炮台 juice (central tunables)
// 8 招: hit-stop · shake · edge-flash · debris · squash · trail · combo-pitch · finisher
// ===========================================================================

export const FEEL = Object.freeze({
  /** hit-stop real-time freeze (ms) — SEN medium */
  hitStopMs: 55,
  /** trauma cam offset max px — SEN ≤4 */
  shakeMaxPx: 4,
  shakeMs: 200,
  /** ship → enemy projectile fly */
  projectileMs: 260,
  /** clear attacking pose after impact */
  attackClearMs: 420,
  /** debris pieces on sink */
  debrisCount: 7,
  debrisLifeMs: 600,
  /** correct letter squash pop */
  popMs: 180,
  /** wrong soft red pulse */
  wrongPulseMs: 320,
  /** trail ghost count behind projectile */
  trailN: 6,
  /** stage clear slow-mo window */
  finisherMs: 620,
  finisherZoom: 1.06,
  /** combo pitch steps */
  comboPitchMax: 8,
  baseHz: 392,
  /** SEN soft rim flash (no full white strobe) */
  edgeFlashMs: 90,
});

export type CannonTier = 'normal' | 'fire' | 'ultimate';

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

let audioCtx: AudioContext | null = null;

function ctx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  return audioCtx;
}

export function unlockFeelAudio(): void {
  const c = ctx();
  if (c && c.state === 'suspended') void c.resume();
}

function tone(
  freq: number,
  durMs: number,
  type: OscillatorType = 'square',
  gain = 0.045,
  slideTo?: number,
): void {
  const c = ctx();
  if (!c) return;
  const now = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, now);
  if (slideTo != null) o.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + durMs / 1000);
  g.gain.setValueAtTime(gain, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + durMs / 1000);
  o.connect(g);
  g.connect(c.destination);
  o.start(now);
  o.stop(now + durMs / 1000 + 0.02);
}

function comboMul(combo: number): number {
  const steps = Math.min(FEEL.comboPitchMax, Math.max(0, combo));
  return Math.pow(2, steps / 12);
}

/** 開炮 — 連擊升調 */
export function sfxCannon(combo: number): void {
  unlockFeelAudio();
  const m = comboMul(combo);
  tone(FEEL.baseHz * m, 70, 'square', 0.05);
  tone(FEEL.baseHz * m * 1.5, 50, 'triangle', 0.03);
}

/** 擊中 */
export function sfxImpact(combo: number): void {
  unlockFeelAudio();
  const m = comboMul(combo);
  tone(220 * m, 90, 'sawtooth', 0.04, 90);
}

/** 沉船 */
export function sfxSink(): void {
  unlockFeelAudio();
  tone(180, 180, 'sawtooth', 0.05, 55);
  tone(90, 220, 'triangle', 0.03, 40);
}

/** 錯鍵 soft */
export function sfxMiss(): void {
  unlockFeelAudio();
  tone(160, 80, 'triangle', 0.025, 110);
}

/** 過關 finisher */
export function sfxFinisher(): void {
  unlockFeelAudio();
  tone(523, 100, 'square', 0.05);
  tone(659, 120, 'square', 0.04);
  tone(784, 160, 'triangle', 0.045);
}

export function cannonColor(tier: CannonTier): string {
  if (tier === 'ultimate') return '#fbbf24';
  if (tier === 'fire') return '#f97316';
  return '#ef4444';
}

export type FxKind = 'projectile' | 'spark' | 'debris' | 'float';

export interface FxItem {
  id: string;
  kind: FxKind;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  rot?: number;
  delay?: number;
  color?: string;
  text?: string;
  life: number;
}

let fxSeq = 0;
export function nextFxId(prefix = 'fx'): string {
  fxSeq += 1;
  return `${prefix}-${fxSeq}-${Math.floor(performance.now())}`;
}

/** Build projectile + optional trail ghosts (trail = delayed thinner copies). */
export function buildProjectile(
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  tier: CannonTier,
  reduced: boolean,
): FxItem[] {
  const color = cannonColor(tier);
  const life = reduced ? 40 : FEEL.projectileMs;
  const items: FxItem[] = [
    {
      id: nextFxId('proj'),
      kind: 'projectile',
      x: fromX,
      y: fromY,
      x2: toX,
      y2: toY,
      color,
      life,
    },
  ];
  if (!reduced) {
    for (let i = 1; i <= FEEL.trailN; i++) {
      const t = i / (FEEL.trailN + 1);
      items.push({
        id: nextFxId('trail'),
        kind: 'projectile',
        x: fromX,
        y: fromY,
        x2: toX,
        y2: toY,
        color,
        delay: Math.round(t * 40),
        life: life + 40,
      });
    }
  }
  return items;
}

export function buildSpark(x: number, y: number, tier: CannonTier): FxItem {
  return {
    id: nextFxId('spark'),
    kind: 'spark',
    x,
    y,
    color: cannonColor(tier),
    life: 520,
  };
}

export function buildFloat(x: number, y: number, text = '✓'): FxItem {
  return {
    id: nextFxId('float'),
    kind: 'float',
    x,
    y,
    text,
    color: 'var(--color-pirate-green)',
    life: 900,
  };
}

export function buildDebris(x: number, y: number, reduced: boolean): FxItem[] {
  if (reduced) return [];
  const n = FEEL.debrisCount;
  const items: FxItem[] = [];
  for (let i = 0; i < n; i++) {
    const ang = (Math.PI * 2 * i) / n + (Math.random() - 0.5) * 0.4;
    const dist = 28 + Math.random() * 36;
    items.push({
      id: nextFxId('deb'),
      kind: 'debris',
      x,
      y,
      x2: x + Math.cos(ang) * dist,
      y2: y + Math.sin(ang) * dist + 18,
      rot: Math.random() * 360,
      delay: Math.round(Math.random() * 40),
      color: i % 2 === 0 ? '#b45309' : '#7c2d12',
      life: FEEL.debrisLifeMs,
    });
  }
  return items;
}
