import type { ReactNode } from 'react';
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export function Sparkline({
  values,
  width = 96,
  height = 24,
  tone = 'var(--accent)',
  label,
}: {
  values: number[];
  width?: number;
  height?: number;
  tone?: string;
  label?: string;
}) {
  if (!values.length) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const step = width / Math.max(1, values.length - 1);
  const points = values
    .map((value, i) => `${(i * step).toFixed(2)},${(height - ((value - min) / range) * (height - 4) - 2).toFixed(2)}`)
    .join(' ');
  const last = values[values.length - 1];
  const lastY = height - ((last - min) / range) * (height - 4) - 2;
  return (
    <svg
      className="spark"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={label ?? 'Trend sparkline'}
    >
      <polyline
        points={points}
        fill="none"
        stroke={tone}
        strokeWidth={1.5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <circle cx={width} cy={lastY} r={2.4} fill={tone} />
    </svg>
  );
}

export function LineTrend({
  data,
  xKey,
  series,
  height = 220,
  yDomain,
  unit,
  tickFormatter,
  referenceLine,
}: {
  data: Record<string, string | number | null>[];
  xKey: string;
  series: { key: string; label: string; tone?: string; dashed?: boolean }[];
  height?: number;
  yDomain?: [number, number];
  unit?: string;
  tickFormatter?: (value: string) => string;
  referenceLine?: ReactNode;
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="lineFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.22} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} horizontal={false} />
          <XAxis
            dataKey={xKey}
            tickFormatter={tickFormatter}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
            minTickGap={28}
          />
          <YAxis
            domain={yDomain ?? ['auto', 'auto']}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
            width={44}
            tickCount={3}
            unit={unit}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--surface-1)',
              border: 'none',
              borderRadius: 10,
              boxShadow: '0 12px 40px rgba(0,0,0,0.45)',
              fontSize: 12,
              color: 'var(--text-primary)',
            }}
            labelStyle={{ color: 'var(--text-tertiary)', fontSize: 11 }}
            cursor={{ stroke: 'var(--accent)', strokeOpacity: 0.35, strokeWidth: 1 }}
          />
          {referenceLine}
          {series.map((s, index) => (
            <Line
              key={s.key}
              type="monotone"
              dataKey={s.key}
              name={s.label}
              stroke={s.tone ?? (index === 0 ? 'var(--accent)' : 'var(--text-secondary)')}
              strokeWidth={index === 0 ? 2 : 1.5}
              strokeDasharray={s.dashed ? '4 4' : undefined}
              dot={false}
              activeDot={{ r: 3, strokeWidth: 0 }}
              isAnimationActive
              animationDuration={500}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AreaTrend({
  data,
  xKey,
  yKey,
  secondaryKey,
  height = 200,
  unit,
}: {
  data: Record<string, string | number>[];
  xKey: string;
  yKey: string;
  secondaryKey?: string;
  height?: number;
  unit?: string;
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer>
        <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
          <defs>
            <linearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.24} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey={xKey}
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
            minTickGap={24}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            tick={{ fill: 'var(--text-tertiary)', fontSize: 10 }}
            width={44}
            tickCount={3}
            unit={unit}
          />
          <Tooltip
            contentStyle={{
              background: 'var(--surface-1)',
              border: 'none',
              borderRadius: 10,
              boxShadow: '0 12px 40px rgba(0,0,0,0.45)',
              fontSize: 12,
            }}
          />
          <Area
            type="monotone"
            dataKey={yKey}
            stroke="var(--accent)"
            strokeWidth={2}
            fill="url(#areaFill)"
            dot={false}
          />
          {secondaryKey && (
            <Line
              type="monotone"
              dataKey={secondaryKey}
              stroke="var(--text-secondary)"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              dot={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BarRow({
  label,
  value,
  max,
  tone = 'var(--accent)',
  valueLabel,
}: {
  label: string;
  value: number;
  max: number;
  tone?: string;
  valueLabel?: string;
}) {
  return (
    <div className="driver-row">
      <div className="between" style={{ gap: 8 }}>
        <span className="small">{label}</span>
        <span className="mono faint">{valueLabel ?? value.toFixed(1)}</span>
      </div>
      <div className="driver-bar-track">
        <div
          className="driver-bar-fill"
          style={{ width: `${Math.min(100, (value / max) * 100)}%`, background: tone }}
        />
      </div>
    </div>
  );
}
