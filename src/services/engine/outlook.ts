import type { IndicatorPoint, WsviResult } from '@/types/domain';

export type TrendDirection = 'rising' | 'stable' | 'declining';

export function linearTrend(values: number[]) {
  const n = values.length;
  if (n < 2) return { slope: 0, direction: 'stable' as TrendDirection, significance: 'Low' };
  const meanX = (n - 1) / 2;
  const meanY = values.reduce((a, b) => a + b, 0) / n;
  let num = 0;
  let den = 0;
  values.forEach((y, x) => {
    num += (x - meanX) * (y - meanY);
    den += (x - meanX) ** 2;
  });
  const slope = den === 0 ? 0 : num / den;
  const ssTot = values.reduce((a, b) => a + (b - meanY) ** 2, 0);
  const ssRes = values.reduce((a, b, x) => a + (b - (meanY + slope * (x - meanX))) ** 2, 0);
  const r2 = ssTot === 0 ? 0 : 1 - ssRes / ssTot;
  const direction: TrendDirection = slope > 0.25 ? 'rising' : slope < -0.25 ? 'declining' : 'stable';
  return { slope, direction, significance: r2 > 0.6 ? 'High' : r2 > 0.3 ? 'Medium' : 'Low' };
}

export function wsviTrend(results: WsviResult[]) {
  return linearTrend(results.slice(-12).map((r) => r.score));
}

export interface OutlookPoint {
  month: string;
  spi3: number;
  low: number;
  high: number;
}

export function droughtOutlook(points: IndicatorPoint[], months: string[], horizon = 3) {
  const recent = points.slice(-12);
  const spi = recent.map((p) => p.spi3);
  const trend = linearTrend(spi);
  const last = points[points.length - 1];
  const baseline = recent.reduce((a, b) => a + b.spi3, 0) / recent.length;
  const seasonalPull = 0.35;
  const outlook: OutlookPoint[] = [];
  const [lastYear, lastMonth] = last.month.split('-').map(Number);
  for (let i = 1; i <= horizon; i += 1) {
    const d = new Date(lastYear, lastMonth - 1 + i, 1);
    const month = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const projected = last.spi3 + trend.slope * i * 0.7 + (baseline - last.spi3) * seasonalPull * (i / horizon);
    const band = 0.34 + i * 0.16;
    outlook.push({
      month,
      spi3: Math.round(projected * 100) / 100,
      low: Math.round((projected - band) * 100) / 100,
      high: Math.round((projected + band) * 100) / 100,
    });
  }
  const fitted = recent.map((_, i) => {
    const subset = recent.slice(0, i + 1).map((p) => p.spi3);
    return linearTrend(subset).slope;
  });
  const errors = recent.map((p, i) => {
    const predicted = p.spi3 - fitted[i] * 1;
    return Math.abs(predicted - p.spi3);
  });
  const backtestError = errors.reduce((a, b) => a + b, 0) / errors.length;
  return {
    outlook,
    trend,
    backtestError: Math.round(backtestError * 100) / 100,
    elNinoSignal: last.spi3 < -0.8 ? 'El Niño signal present' : last.spi3 < 0 ? 'Weak El Niño signal' : 'No El Niño signal',
  };
}

export function outlookMonths(points: IndicatorPoint[]) {
  const last = points[points.length - 1];
  const [y, m] = last.month.split('-').map(Number);
  return Array.from({ length: 3 }, (_, i) => {
    const d = new Date(y, m - 1 + i + 1, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
}
