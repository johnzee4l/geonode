import type { PrioritySite } from '@/types/domain';
import { BARANGAY_BY_ID, MUNICIPALITIES, MUNICIPALITY_BY_ID, UNITS } from '@/data/seed/geo';
import { LATEST_MONTH } from '@/data/seed/series';
import { PRIORITY_SITES } from '@/data/seed/records';
import { priorityScore } from '@/services/engine/wsvi';
import { getStore, respond } from './client';
import { wsviForMonth } from './wsvi';

export interface RankedSite extends PrioritySite {
  score: number;
  wsvi: number;
  klass: string;
  unitName: string;
  municipalityName: string;
  barangayName: string;
  drivers: string[];
  recommendationId?: string;
  position: [number, number];
}

export function rankSites(month = LATEST_MONTH): RankedSite[] {
  const latest = wsviForMonth(month);
  const store = getStore();
  return PRIORITY_SITES.map((site) => {
    const result = latest[site.unitId];
    const wsvi = result?.score ?? 0;
    const score = priorityScore(site, wsvi);
    const recommendation = store.recommendations.find((r) => r.siteId === site.id);
    return {
      ...site,
      score,
      wsvi,
      klass: result?.class ?? 'Low',
      unitName: UNITS.find((u) => u.id === site.unitId)?.name ?? site.unitId,
      municipalityName: MUNICIPALITY_BY_ID[site.municipalityId]?.name ?? site.municipalityId,
      barangayName: BARANGAY_BY_ID[site.barangayId]?.name ?? '',
      drivers: result?.drivers.map((d) => d.key) ?? [],
      recommendationId: recommendation?.id,
      position: BARANGAY_BY_ID[site.barangayId]?.centroid ?? [
        MUNICIPALITY_BY_ID[site.municipalityId]?.center[0] ?? 13.4,
        MUNICIPALITY_BY_ID[site.municipalityId]?.center[1] ?? 121.95,
      ],
    };
  }).sort((a, b) => b.score - a.score);
}

export async function getPrioritySites(month = LATEST_MONTH) {
  return respond(() => rankSites(month), 350, 750);
}

export async function getPrioritySite(id: string) {
  return respond(() => rankSites().find((s) => s.id === id) ?? null, 250, 500);
}

export async function getSiteForUnit(unitId: string) {
  return respond(
    () => rankSites().filter((s) => s.unitId === unitId),
    250,
    550
  );
}

export const getSiteGeography = () =>
  respond(
    () => ({
      municipalities: MUNICIPALITIES,
      units: UNITS,
      sites: PRIORITY_SITES,
    }),
    250,
    450
  );
