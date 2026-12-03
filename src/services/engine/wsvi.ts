import type {
  DriverKey,
  PrioritySite,
  WeightSet,
  WeightValues,
  WsviClass,
  WsviComponents,
  WsviResult,
} from '@/types/domain';

export const DEFAULT_WEIGHTS: WeightValues = {
  spi3: 0.15,
  ndmiAnomaly: 0.1,
  waterDecline: 0.1,
  erosion: 0.1,
  canopyLoss: 0.1,
  bareSoil: 0.1,
  population: 0.15,
  cropland: 0.1,
  adaptiveGap: 0.1,
};

export const DRIVER_LABELS: Record<DriverKey, string> = {
  spi3: 'Rainfall deficit (SPI-3)',
  ndmiAnomaly: 'Vegetation moisture stress (NDMI)',
  waterDecline: 'Surface-water decline',
  erosion: 'Erosion risk',
  canopyLoss: 'Canopy loss',
  bareSoil: 'Bare-soil fraction',
  population: 'Exposed population',
  cropland: 'Exposed cropland',
  adaptiveGap: 'Low adaptive capacity',
};

export const DRIVER_SHORT: Record<DriverKey, string> = {
  spi3: 'Rainfall deficit',
  ndmiAnomaly: 'Moisture stress',
  waterDecline: 'Water decline',
  erosion: 'Erosion',
  canopyLoss: 'Canopy loss',
  bareSoil: 'Bare soil',
  population: 'Population',
  cropland: 'Cropland',
  adaptiveGap: 'Adaptive gap',
};

export const COMPONENT_GROUP: Record<DriverKey, string> = {
  spi3: 'Hazard',
  ndmiAnomaly: 'Hazard',
  waterDecline: 'Hazard',
  erosion: 'Sensitivity',
  canopyLoss: 'Sensitivity',
  bareSoil: 'Sensitivity',
  population: 'Exposure',
  cropland: 'Exposure',
  adaptiveGap: 'Low adaptive capacity',
};

export const WEIGHT_SETS: WeightSet[] = [
  { id: 'default', name: 'Default weighting', weights: DEFAULT_WEIGHTS },
  {
    id: 'drought-response',
    name: 'Drought response',
    weights: {
      spi3: 0.2,
      ndmiAnomaly: 0.14,
      waterDecline: 0.12,
      erosion: 0.07,
      canopyLoss: 0.07,
      bareSoil: 0.07,
      population: 0.14,
      cropland: 0.09,
      adaptiveGap: 0.1,
    },
  },
  {
    id: 'exposure-led',
    name: 'Exposure-led planning',
    weights: {
      spi3: 0.1,
      ndmiAnomaly: 0.07,
      waterDecline: 0.08,
      erosion: 0.08,
      canopyLoss: 0.08,
      bareSoil: 0.08,
      population: 0.24,
      cropland: 0.17,
      adaptiveGap: 0.1,
    },
  },
];

export const WEIGHT_SET_BY_ID = Object.fromEntries(WEIGHT_SETS.map((s) => [s.id, s]));

export function normaliseWeights(w: WeightValues): WeightValues {
  const total = Object.values(w).reduce((a, b) => a + b, 0) || 1;
  const out = {} as WeightValues;
  (Object.keys(w) as DriverKey[]).forEach((k) => {
    out[k] = w[k] / total;
  });
  return out;
}

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export function classify(score: number): WsviClass {
  if (score < 25) return 'Low';
  if (score < 50) return 'Moderate';
  if (score < 75) return 'High';
  return 'Critical';
}

export const CLASS_COLOR: Record<WsviClass, string> = {
  Low: 'var(--sev-low)',
  Moderate: 'var(--sev-moderate)',
  High: 'var(--sev-high)',
  Critical: 'var(--sev-critical)',
};

export const CLASS_HEX: Record<WsviClass, string> = {
  Low: '#5BD68A',
  Moderate: '#F4E86B',
  High: '#FFB84D',
  Critical: '#FF6B57',
};

export function computeWsvi(
  components: WsviComponents,
  weights: WeightValues,
  weightSetId = 'default'
): WsviResult {
  const w = normaliseWeights(weights);
  const keys = Object.keys(w) as DriverKey[];
  let weighted = 0;
  const contributions = keys.map((key) => {
    const value = clamp(components[key]);
    const contribution = value * w[key];
    weighted += contribution;
    return { key, contribution };
  });
  const score = Math.round(clamp(weighted) * 1000) / 10;
  const drivers = [...contributions]
    .sort((a, b) => b.contribution - a.contribution)
    .slice(0, 3)
    .map((d) => ({ key: d.key, contribution: Math.round(d.contribution * 1000) / 10 }));
  return {
    unitId: components.unitId,
    month: components.month,
    score,
    class: classify(score),
    drivers,
    weightSetId,
  };
}

export function componentGroupScores(components: WsviComponents) {
  const groups: Record<string, number> = {
    Hazard: (components.spi3 + components.ndmiAnomaly + components.waterDecline) / 3,
    Sensitivity: (components.erosion + components.canopyLoss + components.bareSoil) / 3,
    Exposure: (components.population + components.cropland) / 2,
    'Low adaptive capacity': components.adaptiveGap,
  };
  return groups;
}

export function priorityScore(site: PrioritySite, wsviScore: number) {
  const raw = (wsviScore / 100) * site.impact * site.feasibility * 100;
  return Math.round(raw * 10) / 10;
}

export function rankPrioritySites(sites: PrioritySite[], wsviByUnit: Record<string, number>) {
  return [...sites]
    .map((site) => ({ ...site, score: priorityScore(site, wsviByUnit[site.unitId] ?? 0) }))
    .sort((a, b) => b.score - a.score);
}
