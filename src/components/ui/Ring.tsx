import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import clsx from 'clsx';

const SIZES = { S: 56, M: 96, L: 160, XL: 240 } as const;

function useCountUp(target: number, duration = 900) {
  const [value, setValue] = useState(0);
  const previous = useRef(0);
  useEffect(() => {
    const reduced =
      document.documentElement.dataset.motion === 'reduced' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setValue(target);
      previous.current = target;
      return;
    }
    const from = previous.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - (1 - t) ** 3;
      setValue(from + (target - from) * eased);
      if (t < 1) frame = requestAnimationFrame(tick);
      else previous.current = target;
    };
    frame = requestAnimationFrame(tick);
    const settle = window.setTimeout(() => {
      setValue(target);
      previous.current = target;
    }, duration + 120);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, [target, duration]);
  return value;
}

export function Ring({
  value,
  max = 100,
  size = 'M',
  label,
  caption,
  unit,
  tone = 'var(--accent)',
  ariaLabel,
  children,
  showDelta,
}: {
  value: number;
  max?: number;
  size?: keyof typeof SIZES;
  label?: string;
  caption?: string;
  unit?: string;
  tone?: string;
  ariaLabel?: string;
  children?: ReactNode;
  showDelta?: ReactNode;
}) {
  const px = SIZES[size];
  const stroke = Math.max(6, px * 0.08);
  const radius = (px - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const display = useCountUp(value);
  const ratio = Math.min(1, Math.max(0, display / max));
  const offset = circumference * (1 - ratio);

  return (
    <div className={clsx('gauge')} role="img" aria-label={ariaLabel ?? `${label ?? ''} ${value} ${unit ?? ''}`}>
      <div style={{ position: 'relative', width: px, height: px }}>
        <svg width={px} height={px} aria-hidden>
          <circle
            className="ring-track"
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            strokeWidth={Math.max(6, px * 0.08)}
          />
          <circle
            className="ring-arc"
            cx={px / 2}
            cy={px / 2}
            r={radius}
            fill="none"
            stroke={tone}
            strokeWidth={Math.max(6, px * 0.08)}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            transform={`rotate(-90 ${px / 2} ${px / 2})`}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeContent: 'center',
            textAlign: 'center',
          }}
        >
          <div
            className="ring-value"
            style={{ fontSize: Math.max(15, px * 0.3), lineHeight: 1 }}
          >
            {Math.round(display)}
            {unit && (
              <span
                className="ring-unit"
                style={{ display: 'block', marginTop: 3, fontSize: Math.max(8, px * 0.085) }}
              >
                {unit}
              </span>
            )}
          </div>
        </div>
      </div>
      {label && <div className="ring-caption">{label}</div>}
      {caption && <div className="small faint">{caption}</div>}
      {showDelta}
      {children}
    </div>
  );
}
