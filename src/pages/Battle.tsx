// ===========================================================================
// Battle — SEN accuracy-first combat
// softFail · TTS · case pair · big/qwerty kb · no timer on practice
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
  const timeoutsRef = useRef<Set<ReturnType<typeof setTimeout>>>(new Set());
  const spokenSpellRef = useRef<string>('');

  const currentSpell: Spell | undefined = level.spells[spellIdx];
  const currentTarget: KeyToken | null = currentSpell?.tokens[tokenIdx] ?? null;
  const caseInsensitive = level.caseInsensitive ?? track === 'practice';
  const softFail = level.softFail ?? track === 'practice';

  useEffect(() => {
    unlockSpeech();
  }, []);

  useEffect(() => {
    game.setLevel(level.id, level.spells.length);
    setSpellIdx(0);
    setTokenIdx(0);
    setMistakes(0);
    setWaveComplete(false);
    setFeedback(null);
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

  const spawnWave = useCallback((idx: number) => {
    const spell = level.spells[idx];
    if (!spell) return;
    const firstChar = spell.tokens.find((t) => t.kind === 'char');
    if (!firstChar || firstChar.kind !== 'char') {
      // non-char lead (delete etc.) — still show a placeholder ship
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

  const handleSpellComplete = useCallback(() => {
    setEnemies([]);
    setWaveComplete(true);
    setFeedback('ok');
    scheduleTimeout(() => {
      const next = spellIdx + 1;
      if (next >= level.spells.length) {
        // softFail practice: stars by completion, mistakes ignored for gold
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
        game.setWave(next + 1, level.spells.length);
        spawnWave(next);
      }
    }, 500);
  }, [spellIdx, level.spells.length, mistakes, game, onExit, spawnWave, scheduleTimeout, softFail]);

  const handleKey = useCallback((token: KeyToken) => {
    if (game.gameStatus !== 'playing' || waveComplete) return;
    unlockSpeech();

    if (token.kind === 'capslock') {
      const spellExpectsCaps =
        currentTarget?.kind === 'capslock' || currentSpell?.requiresCapsLock === true;
      if (spellExpectsCaps) {
        game.setCapLock(!game.capLockOn);
      }
      if (currentTarget?.kind === 'capslock') {
        if (tokenIdx + 1 >= (currentSpell?.tokens.length ?? 0)) {
          handleSpellComplete();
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
      if (softFail) {
        // ignore wrong key — light feedback only, no mistake / no interrupt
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

    // Correct
    setCannonFlash(true);
    setFeedback('ok');
    scheduleTimeout(() => setCannonFlash(false), 200);
    scheduleTimeout(() => setFeedback(null), 400);

    if (token.kind === 'char') {
      speakCorrect(currentTarget.kind === 'char' ? currentTarget.value : token.value);
    }

    game.addScore(10);
    game.incCombo();

    if (tokenIdx + 1 >= currentSpell!.tokens.length) {
      handleSpellComplete();
    } else {
      setTokenIdx((i) => i + 1);
    }
  }, [
    game, currentTarget, currentSpell, tokenIdx, level, waveComplete,
    handleSpellComplete, scheduleTimeout, caseInsensitive, softFail,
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

  return (
    <div className="scene h-full w-full overflow-hidden relative">
      <SeaBackground />
      <HUD />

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
          className="absolute left-1/2 -translate-x-1/2 z-10 text-center"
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

      {/* Arena */}
      <div className="absolute top-0 left-0 right-0 bottom-40">
        {level.comboEnabled && (
          <div className="absolute top-32 right-4 z-10">
            <ComboMeter combo={game.combo} />
          </div>
        )}

        <div
          className="absolute bottom-2 left-1/2 -translate-x-1/2 z-5"
          style={{
            filter: cannonFlash ? 'drop-shadow(0 0 16px var(--color-pirate-fire))' : 'none',
            transition: 'filter 0.2s',
          }}
        >
          <Ship size={110} firing={cannonFlash || waveComplete} />
        </div>

        {enemies.map((e) => (
          <div
            key={e.id}
            className="absolute"
            style={{
              left: `${e.x}%`,
              top: `${e.y}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 4,
            }}
          >
            <EnemyShip rune={e.rune} hp={e.hp} maxHp={e.maxHp} variant={variant} />
          </div>
        ))}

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
