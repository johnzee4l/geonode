import { UNITS, UNIT_PROFILES } from './geo';

export const LAND_COVER_CLASSES = [
  'Forest',
  'Other vegetation',
  'Cropland',
  'Bare and built',
  'Water',
] as const;

export type LandCoverClass = (typeof LAND_COVER_CLASSES)[number];

export interface LandCoverRow {
  unitId: string;
  year: 2015 | 2021;
  class: LandCoverClass;
  areaHa: number;
}

const CLASS_COLORS: Record<LandCoverClass, string> = {
  Forest: '#3F9E62',
  'Other vegetation': '#8CD17D',
  Cropland: '#F4E86B',
  'Bare and built': '#B27A5A',
  Water: '#4E9BFF',
};

export const LAND_COVER_COLORS = CLASS_COLORS;

const hash = (value: string) => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
};

export const LAND_COVER: LandCoverRow[] = UNITS.flatMap((unit) => {
  const profile = UNIT_PROFILES[unit.id];
  const total = unit.areaKm2 * 100;
  const seed = hash(unit.id);
  const water = 0.02 + (seed % 5) * 0.006;
  const bare = 0.05 + profile.erosionRisk * 0.09;
  const cropland = profile.croplandShare * 0.46;
  const vegetation = 1 - water - bare - cropland;
  const forest2021 = Math.max(0.12, profile.canopyCover * 0.82);
  const decline = 0.03 + (seed % 4) * 0.012;
  const forest2015 = Math.min(vegetation, forest2021 + decline);
  return ([2015, 2021] as const).flatMap((year) => {
    const forest = year === 2021 ? forest2021 : forest2015;
    const other = Math.max(0, vegetation - forest);
    const shares: Record<LandCoverClass, number> = {
      Forest: forest,
      'Other vegetation': other,
      Cropland: cropland,
      'Bare and built': bare,
      Water: water,
    };
    return LAND_COVER_CLASSES.map((klass) => ({
      unitId: unit.id,
      year,
      class: klass,
      areaHa: Math.round(shares[klass] * total),
    }));
  });
});

export const landCoverFor = (unitId: string, year: 2015 | 2021) =>
  LAND_COVER.filter((row) => row.unitId === unitId && row.year === year);

export const dominantClass = (unitId: string) => {
  const rows = landCoverFor(unitId, 2021);
  return [...rows].sort((a, b) => b.areaHa - a.areaHa)[0]?.class ?? 'Other vegetation';
};
