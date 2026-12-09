// ===========================================================================
// CombatFx — disposable DOM VFX layer (projectile / spark / debris / float ✓)
// ===========================================================================

import type { FxItem } from '../lib/feel';

interface CombatFxProps {
  items: FxItem[];
}

export function CombatFx({ items }: CombatFxProps) {
  return (
    <div className="feel-fx-layer" aria-hidden="true">
      {items.map((fx) => {
        if (fx.kind === 'projectile') {
          const isTrail = (fx.delay ?? 0) > 0;
          return (
            <div
              key={fx.id}
              className={`feel-projectile${isTrail ? ' is-trail' : ''}`}
              style={{
                ['--fx-x0' as string]: `${fx.x}%`,
                ['--fx-y0' as string]: `${fx.y}%`,
                ['--fx-x1' as string]: `${fx.x2 ?? fx.x}%`,
                ['--fx-y1' as string]: `${fx.y2 ?? fx.y}%`,
                ['--fx-color' as string]: fx.color ?? '#ef4444',
                animationDelay: fx.delay ? `${fx.delay}ms` : undefined,
                animationDuration: `${fx.life}ms`,
              }}
            />
          );
        }
        if (fx.kind === 'spark') {
          return (
            <div
              key={fx.id}
              className="feel-spark"
              style={{
                left: `${fx.x}%`,
                top: `${fx.y}%`,
                ['--fx-color' as string]: fx.color ?? '#f97316',
              }}
            />
          );
        }
        if (fx.kind === 'debris') {
          const dx = (fx.x2 ?? fx.x) - fx.x;
          const dy = (fx.y2 ?? fx.y) - fx.y;
          // debris x/y are %; convert offset to approx px via % of parent using % units on translate
          return (
            <div
              key={fx.id}
              className="feel-debris"
              style={{
                left: `${fx.x}%`,
                top: `${fx.y}%`,
                ['--fx-dx' as string]: `${dx * 4}px`,
                ['--fx-dy' as string]: `${dy * 3 + 24}px`,
                ['--fx-rot' as string]: `${fx.rot ?? 0}deg`,
                ['--fx-color' as string]: fx.color ?? '#b45309',
                animationDelay: fx.delay ? `${fx.delay}ms` : undefined,
                animationDuration: `${fx.life}ms`,
              }}
            />
          );
        }
        return (
          <div
            key={fx.id}
            className="feel-float"
            style={{
              left: `${fx.x}%`,
              top: `${fx.y}%`,
              color: fx.color ?? 'var(--color-pirate-green)',
            }}
          >
            {fx.text ?? '✓'}
          </div>
        );
      })}
    </div>
  );
}
