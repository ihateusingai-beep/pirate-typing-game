// ===========================================================================
// Pure spell-matching logic — extracted from Battle.tsx for unit testing.
// ===========================================================================

import type { KeyToken } from '../types';

/** Case-sensitive token equality (default). */
export function tokensMatch(a: KeyToken, b: KeyToken): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'char' && b.kind === 'char') {
    return a.value === b.value;
  }
  if (a.kind === 'arrow' && b.kind === 'arrow') {
    return a.direction === b.direction;
  }
  return true;
}

/** SEN upper/lower tracks: letters match ignoring case. */
export function tokensMatchFlexible(
  a: KeyToken,
  b: KeyToken,
  caseInsensitive: boolean,
): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'char' && b.kind === 'char') {
    if (caseInsensitive) return a.value.toLowerCase() === b.value.toLowerCase();
    return a.value === b.value;
  }
  if (a.kind === 'arrow' && b.kind === 'arrow') {
    return a.direction === b.direction;
  }
  return true;
}

/** Display string for a token */
export function tokenDisplay(token: KeyToken): string {
  switch (token.kind) {
    case 'char': return token.value;
    case 'enter': return '↵';
    case 'backspace': return '⌫';
    case 'delete': return '⌦';
    case 'capslock': return '⇪';
    case 'arrow':
      return { up: '↑', down: '↓', left: '←', right: '→' }[token.direction];
  }
}

/** Pair label for case teaching: "I / i" */
export function casePairLabel(ch: string): string {
  if (ch.length !== 1 || !/[a-zA-Z]/.test(ch)) return ch;
  return `${ch.toUpperCase()} / ${ch.toLowerCase()}`;
}
