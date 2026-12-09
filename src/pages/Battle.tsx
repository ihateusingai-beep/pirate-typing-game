// ===========================================================================
// Battle — SEN accuracy-first combat + gamedev-feel DOM 炮台 juice
// softFail · TTS · case pair · big/qwerty kb · FEEL 8-pack
// ===========================================================================

import { useCallback, useEffect, useRef, useState } from 'react';
import { useGame } from '../contexts/GameContext';
import { useKeyboard } from '../hooks/useKeyboard';
import { HUD } from '../components/HUD';
import { VirtualKeyboard } from '../components/VirtualKeyboard';
import { Ship } from '../components/Ship';
import { EnemyShip } from '../components/EnemyShip';
import { SeaBackground } from '../components/SeaBackground';
import { ComboMeter } from '../components/ComboMeter';
import { CombatFx } from '../components/CombatFx';
import { getLevelByTrack } from '../config/levels';
import { tokensMatchFlexible, tokenDisplay, casePairLabel } from '../lib/spellMatch';
import { calculateStars } from '../lib/stars';
import {
  speakLetter,
  speakCorrect,
  speakWrong,
  unlockSpeech,
  stopSpeak,
} from '../lib/tts';
import {
  FEEL,
  prefersReducedMotion,
  unlockFeelAudio,
  sfxCannon,
  sfxImpact,
  sfxMiss,
  sfxSink,
  sfxFinisher,
  buildProjectile,
  buildSpark,
  buildFloat,
  buildDebris,
  type FxItem,
  type CannonTier,
} from '../lib/feel';
import type { KeyToken, KbMode, LevelTrack, Spell } from '../types';

interface BattleProps {
  levelId: number;
  track?: LevelTrack;
  kbMode?: KbMode;
  onKbModeChange?: (mode: KbMode) => void;
  onExit: (won: boolean, stars: 0 | 1 | 2 | 3) => void;
}

interface ActiveEnemy {
  id: string;
  rune: string;
  hp: number;
  maxHp: number;
  x: number;
  y: number;
}

const VARIANTS: Array<'scout' | 'patrol' | 'frigate' | 'warship' | 'ghost'> = [
  'scout', 'scout', 'patrol', 'frigate', 'warship', 'ghost',
];

const SHIP_X = 50;
const SHIP_Y = 88;

function replayClass(el: HTMLElement | null, cls: string): void {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

export function Battle({
  levelId,
  track = 'practice',
  kbMode = 'big',
  onKbModeChange,
  onExit,
}: BattleProps) {
  const level = getLevelByTrack(track, levelId);
  const game = useGame();
  const [spellIdx, setSpellIdx] = useState(0);
  const [tokenIdx, setTokenIdx] = useState(0);
  const [enemies, setEnemies] = useState<ActiveEnemy[]>([]);
  const [mistakes, setMistakes] = useState(0);
  const [waveComplete, setWaveComplete] = useState(false);
  const [cannonFlash, setCannonFlash] = useState(false);
  const [feedback, setFeedback] = useState<'ok' | 'try' | null>(null);
  const [fxItems, setFxItems] = useState<FxItem[]>([]);
  const [shakeOn, setShakeOn] = useState(false);
  const [hitStopOn, setHitStopOn] = useState(false);
  const [targetPop, setTargetPop] = useState(false);
  const [wrongPulse, setWrongPulse] = useState(false);
  const [okEdge, setOkEdge] = useState(false);
  const [hitEnemyIds, setHitEnemyIds] = useState<string[]>([]);
  const [sinkingIds, setSinkingIds] = useState<string[]>([]);
  const [finisherOn, setFinisherOn] = useState(false);
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const spokenSpellRef = useRef<string>('');
  const arenaRef = useRef<HTMLDivElement>(null);
  const shipWrapRef = useRef<HTMLDivElement>(null);
  const targetWrapRef = useRef<HTMLDivElement>(null);
  const reducedRef = useRef(false);

  const currentSpell: Spell | undefined = level.spells[spellIdx];
  const currentTarget: KeyToken | null = currentSpell?.tokens[tokenIdx] ?? null;
  const caseInsensitive = level.caseInsensitive ?? track === 'practice';
  const softFail = level.softFail ?? track === 'practice';

  useEffect(() => {
    unlockSpeech();
    unlockFeelAudio();
    reducedRef.current = prefersReducedMotion();
  }, []);

  useEffect(() => {
    game.setLevel(level.id, level.spells.length);
    setSpellIdx(0);
    setTokenIdx(0);
    setMistakes(0);
    setWaveComplete(false);
    setFeedback(null);
    setFxItems([]);
    setHitEnemyIds([]);
    setSinkingIds([]);
    setFinisherOn(false);
    spokenSpellRef.current = '';
    spawnWave(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [levelId, track]);

  useEffect(() => {
    const timeouts = timeoutsRef.current;
    return () => {
      timeouts.forEach((t) => clearTimeout(t));
      timeouts.clear();
      stopSpeak();
    };
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, ms: number): void => {
    const id = setTimeout(() => {
      timeoutsRef.current.delete(id);
      fn();
    }, ms);
    timeoutsRef.current.add(id);
  }, []);

  const pushFx = useCallback((items: FxItem[]) => {
    if (items.length === 0) return;
    setFxItems((prev) => [...prev, ...items]);
    for (const it of items) {
      scheduleTimeout(() => {
        setFxItems((prev) => prev.filter((p) => p.id !== it.id));
      }, it.life + (it.delay ?? 0) + 40);
    }
  }, [scheduleTimeout]);

  const spawnWave = useCallback((idx: number) => {
    const spell = level.spells[idx];
    if (!spell) return;
    setHitEnemyIds([]);
    setSinkingIds([]);
    const firstChar = spell.tokens.find((t) => t.kind === 'char');
    if (!firstChar || firstChar.kind !== 'char') {
      setEnemies([{
        id: `e-${idx}-0`,
        rune: '?',
        hp: 1,
        maxHp: 1,
        x: 50,
        y: 32,
      }]);
      return;
    }

    const count = Math.max(1, level.enemiesPerWave);
    const newEnemies: ActiveEnemy[] = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const xPct = 18 + t * 64;
      const yPct = count === 1 ? 32 : 22 + Math.abs(0.5 - t) * 22;
      newEnemies.push({
        id: `e-${idx}-${i}`,
        rune: firstChar.value,
        hp: 1,
        maxHp: 1,
        x: xPct,
        y: yPct,
      });
    }
    setEnemies(newEnemies);
  }, [level.spells, level.enemiesPerWave]);

  // Speak current target letter when it changes
  useEffect(() => {
    if (game.gameStatus !== 'playing' || waveComplete) return;
    if (!currentTarget || currentTarget.kind !== 'char') return;
    const key = `${spellIdx}:${tokenIdx}:${currentTarget.value}`;
    if (spokenSpellRef.current === key) return;
    spokenSpellRef.current = key;
    scheduleTimeout(() => speakLetter(currentTarget.value), 200);
  }, [currentTarget, spellIdx, tokenIdx, game.gameStatus, waveComplete, scheduleTimeout]);

  // Timer — practice usually timeLimit=0
  useEffect(() => {
    if (level.timeLimit <= 0) return;
    if (game.gameStatus !== 'playing' || waveComplete) return;

    const startMs = performance.now();
    const duration = level.timeLimit;
    game.setTimer(duration);

    const interval = setInterval(() => {
      const elapsed = (performance.now() - startMs) / 1000;
      const remaining = Math.max(0, duration - elapsed);
      game.setTimer(remaining);
      if (remaining <= 0) {
        clearInterval(interval);
        game.setStatus('lost');
        onExit(false, 0);
      }
    }, 100);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spellIdx, levelId, track, level.timeLimit, waveComplete, game.gameStatus]);

  const triggerShake = useCallback(() => {
    if (reducedRef.current) return;
    setShakeOn(false);
    scheduleTimeout(() => {
      setShakeOn(true);
      scheduleTimeout(() => setShakeOn(false), FEEL.shakeMs);
    }, 0);
  }, [scheduleTimeout]);

  const triggerHitStop = useCallback(() => {
    if (reducedRef.current) return;
    setHitStopOn(true);
    scheduleTimeout(() => setHitStopOn(false), FEEL.hitStopMs);
  }, [scheduleTimeout]);

  const fireCannonAt = useCallback((
    targets: ActiveEnemy[],
    tier: CannonTier,
    combo: number,
    sinkAfter: boolean,
    isLastWave: boolean,
    onAfterVfx: () => void,
  ) => {
    const reduced = reducedRef.current;
    const primary = targets[0];
    const toX = primary?.x ?? 50;
    const toY = primary?.y ?? 32;

    setCannonFlash(true);
    setOkEdge(true);
    setTargetPop(true);
    replayClass(shipWrapRef.current, 'is-firing-inner');
    replayClass(shipWrapRef.current, 'is-squash');
    replayClass(targetWrapRef.current, 'feel-target-pop');

    sfxCannon(combo);
    pushFx(buildProjectile(SHIP_X, SHIP_Y, toX, toY, tier, reduced));

    const impactDelay = reduced ? 40 : FEEL.projectileMs;

    scheduleTimeout(() => {
      sfxImpact(combo);
      pushFx([buildSpark(toX, toY, tier), buildFloat(toX, toY - 4, '✓')]);
      setHitEnemyIds(targets.map((e) => e.id));
      triggerShake();
      triggerHitStop();
      scheduleTimeout(() => setHitEnemyIds([]), 360);
    }, impactDelay);

    scheduleTimeout(() => {
      setCannonFlash(false);
      setOkEdge(false);
      setTargetPop(false);
      shipWrapRef.current?.classList.remove('is-firing-inner', 'is-squash');
      targetWrapRef.current?.classList.remove('feel-target-pop');
    }, Math.max(impactDelay + 80, FEEL.attackClearMs));

    if (sinkAfter) {
      const sinkAt = impactDelay + 40;
      scheduleTimeout(() => {
        setSinkingIds(targets.map((e) => e.id));
        sfxSink();
        for (const e of targets) {
          pushFx(buildDebris(e.x, e.y, reduced));
        }
      }, sinkAt);

      const finishDelay = sinkAt + (isLastWave && !reduced ? FEEL.finisherMs : 420);
      if (isLastWave && !reduced) {
        scheduleTimeout(() => {
          setFinisherOn(true);
          sfxFinisher();
          scheduleTimeout(() => setFinisherOn(false), FEEL.finisherMs);
        }, sinkAt + 80);
      }

      scheduleTimeout(() => {
        setEnemies([]);
        onAfterVfx();
      }, finishDelay);
    } else {
      scheduleTimeout(onAfterVfx, impactDelay + 60);
    }
  }, [pushFx, scheduleTimeout, triggerShake, triggerHitStop]);

  const handleSpellComplete = useCallback((comboForSfx: number) => {
    setWaveComplete(true);
    setFeedback('ok');
    const next = spellIdx + 1;
    const isLast = next >= level.spells.length;
    const tier = (game.cannonType ?? 'normal') as CannonTier;
    const snapshot = enemies;

    fireCannonAt(snapshot, tier, comboForSfx, true, isLast, () => {
      if (isLast) {
        const stars = softFail
          ? (3 as 0 | 1 | 2 | 3)
          : calculateStars(mistakes, level.spells.length);
        game.setStatus('won');
        onExit(true, stars);
      } else {
        setSpellIdx(next);
        setTokenIdx(0);
        setWaveComplete(false);
        setFeedback(null);
        setSinkingIds([]);
        game.setWave(next + 1, level.spells.length);
        spawnWave(next);
      }
    });
  }, [
    spellIdx, level.spells.length, mistakes, game, onExit, spawnWave,
    softFail, enemies, fireCannonAt,
  ]);

  const handleKey = useCallback((token: KeyToken) => {
    if (game.gameStatus !== 'playing' || waveComplete) return;
    unlockSpeech();
    unlockFeelAudio();

    if (token.kind === 'capslock') {
      const spellExpectsCaps =
        currentTarget?.kind === 'capslock' || currentSpell?.requiresCapsLock === true;
      if (spellExpectsCaps) {
        game.setCapLock(!game.capLockOn);
      }
      if (currentTarget?.kind === 'capslock') {
        if (tokenIdx + 1 >= (currentSpell?.tokens.length ?? 0)) {
          handleSpellComplete(game.combo);
        } else {
          setTokenIdx((i) => i + 1);
        }
      }
      return;
    }

    if (!currentTarget) return;

    if (token.kind === 'char' && level.spellPowerEnabled) {
      const ch = token.value.toLowerCase();
      if (ch === '5' && game.combo >= 3) {
        game.setCannonType('fire');
        return;
      }
      if (ch === '0' && game.combo >= 7) {
        game.setCannonType('ultimate');
        return;
      }
      if (ch === '1') {
        game.setCannonType('normal');
        return;
      }
    }

    if (token.kind === 'backspace') {
      if (level.backspaceEnabled && tokenIdx > 0) {
        setTokenIdx((i) => i - 1);
      }
      return;
    }

    const matches = tokensMatchFlexible(token, currentTarget, caseInsensitive);
    if (!matches) {
      sfxMiss();
      setWrongPulse(true);
      scheduleTimeout(() => setWrongPulse(false), FEEL.wrongPulseMs);
      if (softFail) {
        setFeedback('try');
        speakWrong();
        scheduleTimeout(() => setFeedback(null), 600);
        return;
      }
      setMistakes((m) => m + 1);
      game.resetCombo();
      setFeedback('try');
      speakWrong();
      scheduleTimeout(() => setFeedback(null), 600);
      return;
    }

    // Correct — mid-token juice (projectile) OR full sink on spell end
    setFeedback('ok');
    scheduleTimeout(() => setFeedback(null), 400);

    if (token.kind === 'char') {
      speakCorrect(currentTarget.kind === 'char' ? currentTarget.value : token.value);
    }

    game.addScore(10);
    game.incCombo();
    const nextCombo = game.combo + 1;
    const tier = (game.cannonType ?? 'normal') as CannonTier;
    const isSpellEnd = tokenIdx + 1 >= currentSpell!.tokens.length;

    if (isSpellEnd) {
      handleSpellComplete(nextCombo);
    } else {
      // mid-token: advance immediately, juice flies in parallel (typing stays snappy)
      setTokenIdx((i) => i + 1);
      fireCannonAt(enemies, tier, nextCombo, false, false, () => {});
    }
  }, [
    game, currentTarget, currentSpell, tokenIdx, level, waveComplete,
    handleSpellComplete, scheduleTimeout, caseInsensitive, softFail,
    enemies, fireCannonAt,
  ]);

  useKeyboard({
    enabled: game.gameStatus === 'playing' && !waveComplete,
    capsLockOn: game.capLockOn,
    onKey: handleKey,
  });

  const needsCaps = currentSpell?.requiresCapsLock && !game.capLockOn;
  const variant = VARIANTS[Math.min(level.id % VARIANTS.length, VARIANTS.length - 1)];
  const targetChar =
    currentTarget?.kind === 'char' ? currentTarget.value : null;

  const arenaClass = [
    'feel-arena',
    shakeOn ? 'is-shake' : '',
    hitStopOn ? 'is-hitstop' : '',
    finisherOn ? 'is-finisher' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className="scene h-full w-full overflow-hidden relative">
      <SeaBackground />
      <HUD />

      {wrongPulse && <div className="feel-wrong-pulse" />}
      {okEdge && <div className="feel-ok-edge" />}

      {/* Spell banner */}
      <div className="absolute top-14 left-4 z-10 flex items-center gap-2 flex-wrap max-w-[70%]">
        <div
          className="px-3 py-1.5 rounded-lg text-xs flex items-center gap-2"
          style={{
            background: 'rgba(220, 38, 38, 0.15)',
            border: '1px solid rgba(220, 38, 38, 0.4)',
            color: 'var(--color-pirate-enemy)',
            backdropFilter: 'blur(8px)',
          }}
        >
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span>
            {game.currentWave} / {game.totalWaves}
          </span>
          <span
            style={{
              color: 'var(--color-pirate-gold)',
              paddingLeft: 8,
              borderLeft: '1px solid rgba(220, 38, 38, 0.3)',
            }}
          >
            {level.name}
          </span>
        </div>
        {needsCaps && (
          <div
            className="px-3 py-1.5 rounded-lg text-xs"
            style={{
              background: 'rgba(251, 191, 36, 0.15)',
              border: '1px solid rgba(251, 191, 36, 0.5)',
              color: 'var(--color-pirate-gold)',
            }}
          >
            ⇪ Caps Lock
          </div>
        )}
      </div>

      {/* Big target letter + case pair */}
      {targetChar && (
        <div
          ref={targetWrapRef}
          className={`absolute left-1/2 -translate-x-1/2 z-10 text-center${targetPop ? ' feel-target-pop' : ''}`}
          style={{ top: '12%' }}
        >
          <div
            className="font-mono font-bold leading-none"
            style={{
              fontSize: 'clamp(64px, 14vw, 120px)',
              color: 'var(--color-pirate-gold)',
              textShadow: '0 0 24px rgba(251,191,36,0.45)',
            }}
          >
            {targetChar}
          </div>
          <div
            className="mt-1 text-lg font-semibold"
            style={{ color: 'var(--color-pirate-cyan)' }}
          >
            {casePairLabel(targetChar)}
          </div>
          {feedback === 'ok' && (
            <div className="mt-2 text-3xl font-bold" style={{ color: 'var(--color-pirate-green)' }}>
              ✓ 啱喇
            </div>
          )}
          {feedback === 'try' && (
            <div className="mt-2 text-xl font-bold" style={{ color: 'var(--color-pirate-ink-mute)' }}>
              再試一次
            </div>
          )}
        </div>
      )}

      {/* Arena — camera offset / hit-stop / finisher live here */}
      <div
        ref={arenaRef}
        className={arenaClass}
        style={{
          ['--feel-shake-ms' as string]: `${FEEL.shakeMs}ms`,
          ['--feel-shake-px' as string]: `${FEEL.shakeMaxPx}px`,
          ['--feel-finisher-ms' as string]: `${FEEL.finisherMs}ms`,
          ['--feel-finisher-zoom' as string]: String(FEEL.finisherZoom),
          ['--feel-pop-ms' as string]: `${FEEL.popMs}ms`,
        }}
      >
        {level.comboEnabled && (
          <div className="absolute top-32 right-4 z-10">
            <ComboMeter combo={game.combo} />
          </div>
        )}

        <CombatFx items={fxItems} />

        <div
          ref={shipWrapRef}
          className="absolute bottom-2 left-1/2 feel-ship-wrap z-5"
          style={{
            transform: 'translateX(-50%)',
            filter: cannonFlash ? 'drop-shadow(0 0 16px var(--color-pirate-fire))' : 'none',
            transition: 'filter 0.2s',
          }}
        >
          <Ship size={110} firing={cannonFlash || waveComplete} />
        </div>

        {enemies.map((e) => {
          const isHit = hitEnemyIds.includes(e.id);
          const isSink = sinkingIds.includes(e.id);
          return (
            <div
              key={e.id}
              className={[
                'absolute feel-enemy-wrap',
                isHit ? 'is-hit' : '',
                isSink ? 'is-sinking' : '',
              ].filter(Boolean).join(' ')}
              style={{
                left: `${e.x}%`,
                top: `${e.y}%`,
                transform: 'translate(-50%, -50%)',
                zIndex: 4,
              }}
            >
              <EnemyShip rune={e.rune} hp={e.hp} maxHp={e.maxHp} variant={variant} />
            </div>
          );
        })}

        {currentSpell && currentSpell.tokens.length > 1 && (
          <div
            className="absolute top-4 right-4 z-10 flex flex-col gap-1.5 px-3 py-2 rounded-lg"
            style={{
              background: 'rgba(10, 20, 40, 0.85)',
              border: '1px solid var(--color-pirate-line)',
              backdropFilter: 'blur(8px)',
            }}
          >
            <div
              className="text-[9px] uppercase tracking-wider mb-1"
              style={{ color: 'var(--color-pirate-ink-dim)' }}
            >
              進度
            </div>
            <div className="flex gap-1.5 flex-wrap max-w-[160px]">
              {currentSpell.tokens.map((t, i) => {
                const isDone = i < tokenIdx;
                const isCurrent = i === tokenIdx;
                return (
                  <div
                    key={i}
                    className="w-7 h-7 rounded font-mono text-xs flex items-center justify-center"
                    style={{
                      background: isDone
                        ? 'rgba(74, 222, 128, 0.2)'
                        : isCurrent
                          ? 'rgba(34, 211, 238, 0.2)'
                          : 'var(--color-pirate-bg3)',
                      border: `1px solid ${
                        isDone
                          ? 'var(--color-pirate-green)'
                          : isCurrent
                            ? 'var(--color-pirate-cyan)'
                            : 'var(--color-pirate-line)'
                      }`,
                      color: isDone
                        ? 'var(--color-pirate-green)'
                        : isCurrent
                          ? 'var(--color-pirate-cyan)'
                          : 'var(--color-pirate-ink-mute)',
                    }}
                  >
                    {tokenDisplay(t)}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <VirtualKeyboard
        target={currentTarget}
        capsLockOn={game.capLockOn}
        mode={track === 'practice' ? kbMode : kbMode === 'big' && (level.allowedKeys?.length ?? 0) > 0 ? kbMode : 'qwerty'}
        allowedKeys={level.allowedKeys}
        caseMode={level.caseMode ?? 'upper'}
        onKey={handleKey}
        onToggleMode={
          onKbModeChange
            ? () => onKbModeChange(kbMode === 'big' ? 'qwerty' : 'big')
            : undefined
        }
      />

      <button
        onClick={() => onExit(false, 0)}
        className="absolute top-14 right-3 z-20 px-2.5 py-1.5 rounded text-xs flex items-center gap-1.5"
        style={{
          background: 'rgba(10, 20, 40, 0.85)',
          border: '1px solid var(--color-pirate-line)',
          color: 'var(--color-pirate-ink-mute)',
        }}
      >
        ← 返
      </button>
    </div>
  );
}
