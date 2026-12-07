// ===========================================================================
// VirtualKeyboard — big keys (本組) + full QWERTY, touchable, target pulse
// ===========================================================================

import type { CSSProperties } from 'react';
import { KEYBOARD_LAYOUT, displayKey } from '../config/keyboard';
import type { KeyToken, KbMode } from '../types';

interface VirtualKeyboardProps {
  target?: KeyToken | null;
  capsLockOn?: boolean;
  mode?: KbMode;
  /** lowercase letters for big-key mode */
  allowedKeys?: string[];
  /** SEN case display on big keys */
  caseMode?: 'upper' | 'lower' | 'mixed';
  onKey?: (token: KeyToken) => void;
  onToggleMode?: () => void;
}

function modeStyle(active: boolean): CSSProperties {
  return {
    background: active ? 'rgba(251, 191, 36, 0.25)' : 'rgba(20, 42, 64, 0.8)',
    border: `1px solid ${active ? 'var(--color-pirate-gold)' : 'var(--color-pirate-line)'}`,
    color: active ? 'var(--color-pirate-gold)' : 'var(--color-pirate-ink-mute)',
  };
}

export function VirtualKeyboard({
  target = null,
  capsLockOn = false,
  mode = 'big',
  allowedKeys = [],
  caseMode = 'upper',
  onKey,
  onToggleMode,
}: VirtualKeyboardProps) {
  const handlePress = (token: KeyToken) => {
    onKey?.(token);
  };

  return (
    <div
      className="absolute bottom-0 left-0 right-0 px-3 py-2 z-10"
      style={{
        background: 'linear-gradient(180deg, rgba(10, 20, 40, 0.55), rgba(10, 20, 40, 0.96))',
        borderTop: '1px solid var(--color-pirate-line)',
        backdropFilter: 'blur(8px)',
      }}
    >
      {onToggleMode && (
        <div className="flex justify-center gap-2 mb-2">
          <button
            type="button"
            className="px-3 py-1 rounded-full text-xs font-semibold"
            style={modeStyle(mode === 'big')}
            onClick={() => mode !== 'big' && onToggleMode()}
          >
            本組大掣
          </button>
          <button
            type="button"
            className="px-3 py-1 rounded-full text-xs font-semibold"
            style={modeStyle(mode === 'qwerty')}
            onClick={() => mode !== 'qwerty' && onToggleMode()}
          >
            完整鍵盤
          </button>
        </div>
      )}

      {mode === 'big' ? (
        <BigKeys
          allowedKeys={allowedKeys}
          target={target}
          caseMode={caseMode}
          onPress={handlePress}
        />
      ) : (
        <QwertyBoard target={target} capsLockOn={capsLockOn} onPress={handlePress} />
      )}
    </div>
  );
}

function BigKeys({
  allowedKeys,
  target,
  caseMode,
  onPress,
}: {
  allowedKeys: string[];
  target: KeyToken | null;
  caseMode: 'upper' | 'lower' | 'mixed';
  onPress: (t: KeyToken) => void;
}) {
  const keys = allowedKeys.length > 0 ? allowedKeys : ['a', 's', 'd', 'f'];
  return (
    <div className="flex flex-wrap gap-3 justify-center py-2 px-2">
      {keys.map((k) => {
        const upper = k.toUpperCase();
        const lower = k.toLowerCase();
        const show = caseMode === 'lower' ? lower : upper;
        const isTarget =
          target?.kind === 'char' &&
          target.value.toLowerCase() === k.toLowerCase();

        const emitValue =
          isTarget && target?.kind === 'char'
            ? target.value
            : caseMode === 'lower'
              ? lower
              : upper;

        return (
          <button
            key={k}
            type="button"
            onClick={() => onPress({ kind: 'char', value: emitValue })}
            className={`rounded-2xl font-mono font-bold flex flex-col items-center justify-center ${
              isTarget ? 'pulse-glow' : ''
            }`}
            style={{
              minWidth: 72,
              minHeight: 72,
              padding: '0.5rem 0.75rem',
              background: isTarget
                ? 'rgba(34, 211, 238, 0.22)'
                : 'rgba(20, 42, 64, 0.95)',
              border: `2px solid ${
                isTarget ? 'var(--color-pirate-cyan)' : 'var(--color-pirate-line)'
              }`,
              color: isTarget ? 'var(--color-pirate-cyan)' : 'var(--color-pirate-ink)',
              boxShadow: isTarget ? '0 0 18px var(--color-pirate-cyan)' : 'none',
              fontSize: 28,
              touchAction: 'manipulation',
            }}
          >
            <span>{show}</span>
            <span style={{ fontSize: 12, opacity: 0.7, marginTop: 2 }}>
              {upper} / {lower}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function QwertyBoard({
  target,
  capsLockOn,
  onPress,
}: {
  target: KeyToken | null;
  capsLockOn: boolean;
  onPress: (t: KeyToken) => void;
}) {
  return (
    <>
      {KEYBOARD_LAYOUT.map((row, ri) => (
        <div key={ri} className="flex gap-1 justify-center mb-1 last:mb-0">
          {row.keys.map((k, ki) => {
            const isTarget = target && softMatch(target, k.token);
            const width = (k.width ?? 1) * 32;
            return (
              <button
                key={ki}
                type="button"
                onClick={() => onPress(k.token)}
                className={`rounded flex items-center justify-center font-mono text-xs ${
                  isTarget ? 'pulse-glow' : ''
                }`}
                style={{
                  width,
                  height: 36,
                  minHeight: 36,
                  background: isTarget
                    ? 'rgba(34, 211, 238, 0.15)'
                    : 'rgba(20, 42, 64, 0.9)',
                  border: `1px solid ${
                    isTarget ? 'var(--color-pirate-cyan)' : 'var(--color-pirate-line)'
                  }`,
                  color: isTarget
                    ? 'var(--color-pirate-cyan)'
                    : 'var(--color-pirate-ink-mute)',
                  boxShadow: isTarget ? '0 0 12px var(--color-pirate-cyan)' : 'none',
                  fontSize: k.label.length > 1 ? 10 : 12,
                  touchAction: 'manipulation',
                }}
              >
                {displayKey(k.token, capsLockOn)}
              </button>
            );
          })}
        </div>
      ))}
    </>
  );
}

function softMatch(a: KeyToken, b: KeyToken): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'char' && b.kind === 'char') {
    return a.value.toLowerCase() === b.value.toLowerCase();
  }
  if (a.kind === 'arrow' && b.kind === 'arrow') {
    return a.direction === b.direction;
  }
  return true;
}
