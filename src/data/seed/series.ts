import type { IndicatorPoint, WsviComponents, Zone } from '@/types/domain';
import type { UnitProfile } from './geo';
import { MUNICIPALITIES, UNIT_PROFILES, UNITS } from './geo';

const hashString = (value: string) => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) {
    h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  }
  return h >>> 0;
};

const mulberry32 = (seed: number) => {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = t;
    r = Math.imul(r ^ (r >>> 15), r | 1);
    r ^= r + Math.imul(r ^ (r >>> 7), r | 61);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
};

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

export const monthKey = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

export const addMonths = (date: Date, months: number) => {
  const d = new Date(date.getFullYear(), date.getMonth() + months, 1);
  return d;
};

export const latestCompleteMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth() - 1, 1);
};

export const MONTHS: string[] = (() => {
  const latest = latestCompleteMonth();
  return Array.from({ length: 36 }, (_, i) => monthKey(addMonths(latest, i - 35)));
})();

export const LATEST_MONTH = MONTHS[MONTHS.length - 1];

export const MONTH_LABELS: string[] = MONTHS.map((m) => {
  const [y, mo] = m.split('-').map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
});

export const monthOf = (month: string) => Number(month.split('-')[1]);

const MONTHLY_RAIN_FACTOR = [0.55, 0.4, 0.3, 0.32, 0.75, 1.1, 1.35, 1.3, 1.25, 1.25, 1.0, 0.75];

const RAIN_BASE: Record<string, number> = {
  'boac-river': 218,
  'mogpog-river': 206,
  'santa-cruz-river': 192,
  'gasan-river': 228,
  'torrijos-river': 199,
  'buenavista-river': 181,
  'pili-creek': 212,
  'makapuyat-river': 196,
  'cawit-creek': 224,
  'tiguion-river': 232,
  'balanacan-creek': 201,
};

type EventIndicator = 'hazard' | 'ndvi' | 'ndmi' | 'rainfall' | 'spi3';

interface EventSeed {
  offset: number;
  indicator: EventIndicator;
  magnitude: number;
}

const EVENTS: Record<string, EventSeed[]> = {
  'boac-river': [
    { offset: -15, indicator: 'hazard', magnitude: 0.1 },
    { offset: -14, indicator: 'rainfall', magnitude: 0.45 },
    { offset: -8, indicator: 'ndvi', magnitude: 0.12 },
    { offset: -1, indicator: 'hazard', magnitude: 0.07 },
  ],
  'mogpog-river': [
    { offset: -11, indicator: 'hazard', magnitude: 0.08 },
    { offset: -5, indicator: 'rainfall', magnitude: 0.35 },
    { offset: -2, indicator: 'ndmi', magnitude: 0.08 },
  ],
  'santa-cruz-river': [
    { offset: -12, indicator: 'ndvi', magnitude: 0.14 },
    { offset: -6, indicator: 'hazard', magnitude: 0.09 },
    { offset: -3, indicator: 'spi3', magnitude: 1.1 },
  ],
  'gasan-river': [
    { offset: -10, indicator: 'ndmi', magnitude: 0.1 },
    { offset: -4, indicator: 'rainfall', magnitude: 0.4 },
  ],
  'torrijos-river': [
    { offset: -18, indicator: 'rainfall', magnitude: 0.5 },
    { offset: -9, indicator: 'ndvi', magnitude: 0.1 },
    { offset: -2, indicator: 'hazard', magnitude: 0.08 },
  ],
  'buenavista-river': [
    { offset: -13, indicator: 'ndvi', magnitude: 0.09 },
    { offset: -7, indicator: 'spi3', magnitude: 1.1 },
  ],
  'pili-creek': [{ offset: -6, indicator: 'ndmi', magnitude: 0.09 }],
  'makapuyat-river': [{ offset: -16, indicator: 'rainfall', magnitude: 0.3 }],
  'cawit-creek': [],
  'tiguion-river': [{ offset: -8, indicator: 'rainfall', magnitude: 0.28 }],
  'balanacan-creek': [{ offset: -12, indicator: 'ndmi', magnitude: 0.07 }],
};

const buildUnitSeries = (unitId: string, profile: UnitProfile) => {
  const rand = mulberry32(hashString(unitId));
  const indicators: IndicatorPoint[] = [];
  const components: WsviComponents[] = [];
  const chronic = (profile.pressure - 0.45) * 0.5;

  MONTHS.forEach((month, index) => {
    const calMonth = monthOf(month);
    const dry = calMonth >= 3 && calMonth <= 5;
    const wet = calMonth >= 7 && calMonth <= 10;
    const events = (EVENTS[unitId] ?? []).filter(
      (e) => index === MONTHS.length + e.offset
    );
    let hazard =
      0.05 +
      0.5 * profile.pressure +
      (dry ? 0.22 : 0.03) +
      chronic +
      (rand() - 0.5) * 0.07;
    let rainfallFactor = 1.18 - hazard * 1.1;
    let ndvi = 0.75 - hazard * 0.24 + (wet ? 0.018 : 0);
    let ndmi = 0.5 - hazard * 0.28;
    let spi3 = (0.35 - hazard) * 3.6;
    let rainfall = RAIN_BASE[unitId] * MONTHLY_RAIN_FACTOR[calMonth - 1] * rainfallFactor;

    events.forEach((event) => {
      if (event.indicator === 'hazard') hazard += event.magnitude;
      if (event.indicator === 'rainfall') rainfall *= 1 - event.magnitude;
      if (event.indicator === 'ndvi') ndvi -= event.magnitude;
      if (event.indicator === 'ndmi') ndmi -= event.magnitude;
      if (event.indicator === 'spi3') spi3 -= event.magnitude;
    });

    hazard = clamp(hazard);

    const mndwi = clamp(0.3 - hazard * 0.2 + (rand() - 0.5) * 0.018, 0.02, 0.55);
    const bsi = clamp(0.08 + hazard * 0.24 + (rand() - 0.5) * 0.02, 0.01, 0.6);
    const nbr = clamp(0.7 - hazard * 0.22 + (rand() - 0.5) * 0.02, 0.1, 0.9);
    const soilMoisture = clamp(0.44 - hazard * 0.26 + (rand() - 0.5) * 0.02, 0.05, 0.55);
    const tempC = 26.2 + hazard * 3.4 + (dry ? 1.1 : 0) + (rand() - 0.5) * 0.8;

    indicators.push({
      unitId,
      month,
      ndvi: Number(clamp(ndvi + (rand() - 0.5) * 0.03, 0.15, 0.95).toFixed(3)),
      ndmi: Number(clamp(ndmi + (rand() - 0.5) * 0.03, -0.1, 0.75).toFixed(3)),
      bsi: Number(bsi.toFixed(3)),
      nbr: Number(nbr.toFixed(3)),
      mndwi: Number(mndwi.toFixed(3)),
      rainfallMm: Math.round(rainfall * (0.92 + rand() * 0.16)),
      spi3: Number((spi3 + (rand() - 0.5) * 0.22).toFixed(2)),
      tempC: Number(tempC.toFixed(1)),
      soilMoisture: Number(soilMoisture.toFixed(3)),
    });

    components.push({
      unitId,
      month,
      spi3: Number(clamp(hazard + (rand() - 0.5) * 0.05).toFixed(3)),
      ndmiAnomaly: Number(
        clamp(hazard + (profile.dryingTrend ? 0.03 : 0) + (rand() - 0.5) * 0.05).toFixed(3)
      ),
      waterDecline: Number(clamp(hazard - 0.14 + (rand() - 0.5) * 0.05).toFixed(3)),
      erosion: Number(clamp(profile.erosionRisk * 0.8 + 0.06 + chronic).toFixed(3)),
      canopyLoss: Number(
        clamp((1 - profile.canopyCover) * 0.85 + 0.08 + chronic).toFixed(3)
      ),
      bareSoil: Number(clamp(profile.erosionRisk * 0.75 + 0.05 + chronic).toFixed(3)),
      population: Number(clamp(profile.exposurePop * 0.95 + 0.03 + chronic).toFixed(3)),
      cropland: Number(clamp(profile.croplandShare * 0.9 + 0.04 + chronic).toFixed(3)),
      adaptiveGap: Number(clamp(profile.adaptiveGap * 0.95 + 0.03 + chronic).toFixed(3)),
    });
  });

  return { indicators, components };
};

const ALL = UNITS.map((unit) => ({
  unit,
  ...buildUnitSeries(unit.id, UNIT_PROFILES[unit.id]),
}));

export const INDICATORS: IndicatorPoint[] = ALL.flatMap((u) => u.indicators);
export const COMPONENTS: WsviComponents[] = ALL.flatMap((u) => u.components);

export const INDICATORS_BY_UNIT: Record<string, IndicatorPoint[]> = Object.fromEntries(
  ALL.map((u) => [u.unit.id, u.indicators])
);

export const COMPONENTS_BY_UNIT: Record<string, WsviComponents[]> = Object.fromEntries(
  ALL.map((u) => [u.unit.id, u.components])
);

export const componentAt = (unitId: string, month: string) =>
  COMPONENTS_BY_UNIT[unitId]?.find((c) => c.month === month);

export const indicatorsAt = (unitId: string, month: string) =>
  INDICATORS_BY_UNIT[unitId]?.find((c) => c.month === month);

const MUNI_BY_UNIT = (unitId: string) => {
  const unit = UNITS.find((u) => u.id === unitId);
  return unit?.municipalityIds[0] ?? MUNICIPALITIES[0].id;
};

export const ZONES: Zone[] = UNITS.flatMap((unit, index) => {
  const profile = UNIT_PROFILES[unit.id];
  const [lat, lng] = unit.center;
  const rechargeClass =
    profile.rechargePotential >= 0.6 ? 'High' : profile.rechargePotential >= 0.48 ? 'Moderate' : 'Low';
  const retentionClass =
    profile.retentionPotential >= 0.6 ? 'High' : profile.retentionPotential >= 0.48 ? 'Moderate' : 'Low';
  const shift = 0.012;
  const hexAt = (clat: number, clng: number, r: number, seedOffset = 0) => {
    const pts: [number, number][] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI / 3) * i + Math.PI / 6 + seedOffset;
      pts.push([clat + Math.sin(a) * r * 0.8, clng + Math.cos(a) * r * 1.05]);
    }
    const ring = pts.map(([la, lo]) => [lo, la] as [number, number]);
    return { type: 'Polygon' as const, coordinates: [[...ring, ring[0]]] };
  };
  const muniId = MUNI_BY_UNIT(unit.id);
  const muni = MUNICIPALITIES.find((m) => m.id === muniId);
  return [
    {
      id: `zone-${unit.id}-recharge`,
      name: `${unit.name} recharge area`,
      kind: 'recharge' as const,
      class: rechargeClass as 'High' | 'Moderate' | 'Low',
      confidence: profile.rechargePotential >= 0.6 ? 'High' : 'Medium',
      factors: {
        slope: Math.round(profile.slope * 100),
        landCover: Math.round(profile.canopyCover * 100),
        soilPermeability: 38 + (index % 5) * 7,
        rainfall: RAIN_BASE[unit.id],
        drainageDensity: 1.2 + (index % 4) * 0.3,
      } as Record<string, number>,
      geometry: hexAt(lat + shift, lng - shift, 0.014, 0.1),
      unitId: unit.id,
      confidenceNote:
        'Geology layer unavailable for this zone; confidence reduced until bedrock mapping is supplied.',
    },
    {
      id: `zone-${unit.id}-retention`,
      name: `${unit.name} retention area`,
      kind: 'retention' as const,
      class: retentionClass as 'High' | 'Moderate' | 'Low',
      confidence: profile.retentionPotential >= 0.65 ? 'High' : 'Medium',
      factors: {
        topographicWetness: Math.round(profile.retentionPotential * 100),
        slope: Math.round(profile.slope * 100),
        soil: 42 + (index % 4) * 8,
        landCover: Math.round(profile.canopyCover * 100),
        flowAccumulation: Math.round(profile.runoff * 100),
      } as Record<string, number>,
      geometry: hexAt(lat - shift, lng + shift, 0.013, 0.4),
      unitId: unit.id,
      confidenceNote:
        'Candidate storage site; requires field validation before design or costing.',
    },
  ];
});

export const ZONE_BY_ID = Object.fromEntries(ZONES.map((z) => [z.id, z]));
