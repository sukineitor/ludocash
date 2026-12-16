import React from 'react';

interface SnowParticle {
  id: number;
  kind: 'puff' | 'flake';
  char: string;
  left: string;
  sizePx: number;
  duration: string;
  delay: string;
  dx: string;
  opacity: number;
}

const PARTICLES: SnowParticle[] = Array.from({ length: 30 }, (_, i) => {
  const isPuff = i % 2 === 0;
  return {
    id: i,
    kind: isPuff ? 'puff' : 'flake',
    char: i % 3 === 1 ? '❄' : '❅',
    left: `${(i * 3.45 + (i % 5) * 2.3) % 99}vw`,
    sizePx: isPuff ? 5 + (i % 4) * 2.2 : 12 + (i % 4) * 3.5,
    duration: `${8.5 + (i % 6) * 2.1}s`,
    delay: `${-((i * 1.65) % 16)}s`,
    dx: `${(i % 2 === 0 ? 1 : -1) * (16 + (i % 4) * 10)}px`,
    opacity: isPuff ? 0.68 + (i % 3) * 0.1 : 0.72 + (i % 2) * 0.15,
  };
});

export const Snowfall: React.FC<{ zClass?: string; lightweight?: boolean }> = ({
  zClass = 'z-[2]',
  lightweight = false,
}) => {
  const list = lightweight ? PARTICLES.slice(0, 10) : PARTICLES;
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 overflow-hidden ${zClass}`}
    >
      {list.map((p) =>
        p.kind === 'puff' ? (
          <span
            key={p.id}
            className="snow-puff"
            style={
              {
                left: p.left,
                width: `${p.sizePx}px`,
                height: `${p.sizePx}px`,
                opacity: p.opacity,
                animationDuration: p.duration,
                animationDelay: p.delay,
                '--dx': p.dx,
              } as React.CSSProperties
            }
          />
        ) : (
          <i
            key={p.id}
            className="snowflake not-italic"
            style={
              {
                left: p.left,
                fontSize: `${p.sizePx}px`,
                opacity: p.opacity,
                animationDuration: p.duration,
                animationDelay: p.delay,
                '--dx': p.dx,
              } as React.CSSProperties
            }
          >
            {p.char}
          </i>
        )
      )}
    </div>
  );
};
