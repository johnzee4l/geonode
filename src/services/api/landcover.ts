import { LAND_COVER, LAND_COVER_CLASSES, dominantClass } from '@/data/seed/landcover';
import { UNITS } from '@/data/seed/geo';
import { respond } from './client';

export interface LandCoverSummary {
  unitId: string;
  unitName: string;
  year: 2015 | 2021;
  class: string;
  areaHa: number;
  share: number;
}

export async function getLandCover() {
  return respond(() => {
    const summaries: LandCoverSummary[] = UNITS.flatMap((unit) => {
      const total = unit.areaKm2 * 100;
      return LAND_COVER.filter((row) => row.unitId === unit.id).map((row) => ({
        unitId: row.unitId,
        unitName: unit.name,
        year: row.year,
        class: row.class,
        areaHa: row.areaHa,
        share: Math.round((row.areaHa / total) * 1000) / 10,
      }));
    });
    return {
      rows: summaries,
      classes: [...LAND_COVER_CLASSES],
      dominant: Object.fromEntries(UNITS.map((unit) => [unit.id, dominantClass(unit.id)])),
      totals: LAND_COVER_CLASSES.map((klass) => {
        const area2021 = LAND_COVER.filter((r) => r.class === klass && r.year === 2021).reduce(
          (a, b) => a + b.areaHa,
          0
        );
        const area2015 = LAND_COVER.filter((r) => r.class === klass && r.year === 2015).reduce(
          (a, b) => a + b.areaHa,
          0
        );
        return { class: klass, area2021, area2015, changeHa: area2021 - area2015 };
      }),
    };
  }, 350, 750);
}
