import type { Anomaly, IndicatorPoint, Severity } from '@/types/domain';

const INDICATORS = [
  { key: 'ndvi' as const, label: 'NDVI', floor: 0.05, unit: 'index' },
  { key: 'ndmi' as const, label: 'NDMI', floor: 0.05, unit: 'index' },
  { key: 'mndwi' as const, label: 'Surface water (MNDWI)', floor: 0.045, unit: 'index' },
  { key: 'rainfallMm' as const, label: 'Rainfall', floor: 28, unit: 'mm' },
];

const severityFor = (absZ: number): Severity => {
  if (absZ >= 3) return 'Severe';
  if (absZ >= 2.2) return 'Elevated';
  return 'Watch';
};

export function computeAnomalies(points: IndicatorPoint[]): Anomaly[] {
  const anomalies: Anomaly[] = [];
  INDICATORS.forEach(({ key, floor }) => {
    const values = points.map((p) => p[key] as number);
    const byMonth = new Map<number, number[]>();
    points.forEach((p) => {
      const mo = Number(p.month.split('-')[1]);
      const bucket = byMonth.get(mo) ?? [];
      bucket.push(p[key] as number);
      byMonth.set(mo, bucket);
    });
    const meanOf = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
    const sdOf = (arr: number[], mean: number) => {
      if (arr.length < 2) return floor;
      const variance = arr.reduce((acc, v) => acc + (v - mean) ** 2, 0) / arr.length;
      return Math.max(Math.sqrt(variance), floor);
    };
    const stats = new Map<number, { mean: number; sd: number }>();
    byMonth.forEach((bucket, mo) => {
      const mean = meanOf(bucket);
      stats.set(mo, { mean, sd: sdOf(bucket, mean) });
    });
    points.forEach((p, i) => {
      const mo = Number(p.month.split('-')[1]);
      const stat = stats.get(mo);
      if (!stat) return;
      const z = (values[i] - stat.mean) / stat.sd;
      if (z <= -1.5) {
        anomalies.push({
          id: `${p.unitId}-${key}-${p.month}`,
          unitId: p.unitId,
          indicator: key,
          period: p.month,
          z: Math.round(z * 100) / 100,
          severity: severityFor(Math.abs(z)),
          acknowledged: false,
        });
      }
    });
  });
  return anomalies.sort((a, b) => b.period.localeCompare(a.period) || a.z - b.z);
}

export const INDICATOR_LABEL: Record<string, string> = {
  ndvi: 'NDVI',
  ndmi: 'NDMI',
  mndwi: 'Surface water',
  rainfallMm: 'Rainfall',
};

export function seasonalBaseline(points: IndicatorPoint[], key: 'ndvi' | 'ndmi' | 'mndwi' | 'rainfallMm') {
  return points.map((p) => {
    const mo = Number(p.month.split('-')[1]);
    const sameMonth = points.filter((q) => Number(q.month.split('-')[1]) === mo);
    const mean = sameMonth.reduce((a, b) => a + (b[key] as number), 0) / sameMonth.length;
    return { month: p.month, value: p[key] as number, baseline: mean };
  });
}
