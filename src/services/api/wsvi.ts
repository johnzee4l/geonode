import type { WeightSet, WeightValues } from '@/types/domain';
import { UNITS } from '@/data/seed/geo';
import {
  COMPONENTS,
  COMPONENTS_BY_UNIT,
  INDICATORS_BY_UNIT,
  LATEST_MONTH,
  MONTHS,
} from '@/data/seed/series';
import type { IndicatorPoint } from '@/types/domain';
import {
  DEFAULT_WEIGHTS,
  WEIGHT_SETS,
  computeWsvi,
  normaliseWeights,
} from '@/services/engine/wsvi';
import { linearTrend } from '@/services/engine/outlook';
import { appendAudit, getStore, mutate, respond, ServiceError } from './client';

let actor = 'u-analyst';
export const setWsviActor = (userId: string) => {
  actor = userId;
};

const activeWeights = (): { weights: WeightValues; setId: string; sets: WeightSet[] } => {
  const store = getStore();
  const sets = store.weights.sets.length ? store.weights.sets : WEIGHT_SETS;
  const active = sets.find((s) => s.id === store.weights.activeSetId) ?? sets[0];
  return { weights: normaliseWeights(active.weights), setId: active.id, sets };
};

export function currentWeights() {
  return activeWeights();
}

export async function getWeightSets() {
  return respond(() => {
    const { setId, sets } = activeWeights();
    return { activeSetId: setId, sets };
  }, 200, 450);
}

export async function getWeights() {
  return respond(() => activeWeights().weights, 150, 350);
}

export async function setActiveWeightSet(setId: string) {
  return respond(
    () =>
      mutate((store) => {
        const set = store.weights.sets.find((s) => s.id === setId);
        if (!set) throw new ServiceError('not-found', 'Weight set not found.');
        store.weights.activeSetId = setId;
        appendAudit(actor, 'Activated weight set', set.name);
        return set;
      }),
    250,
    450
  );
}

export async function updateWeights(weights: WeightValues) {
  return respond(
    () =>
      mutate((store) => {
        const normalised = normaliseWeights(weights);
        const active = store.weights.sets.find((s) => s.id === store.weights.activeSetId);
        if (!active) throw new ServiceError('not-found', 'Weight set not found.');
        active.weights = normalised;
        appendAudit(actor, 'Updated weight set', active.name);
        return normalised;
      }),
    300,
    650
  );
}

export async function resetWeights() {
  return respond(
    () =>
      mutate((store) => {
        const active = store.weights.sets.find((s) => s.id === store.weights.activeSetId);
        if (!active) throw new ServiceError('not-found', 'Weight set not found.');
        active.weights = active.id === 'default' ? DEFAULT_WEIGHTS : WEIGHT_SETS.find((s) => s.id === active.id)!.weights;
        appendAudit(actor, 'Reset weight set', active.name);
        return active;
      }),
    300,
    600
  );
}

export function wsviForMonth(month: string) {
  const { weights, setId } = activeWeights();
  const map: Record<string, ReturnType<typeof computeWsvi>> = {};
  COMPONENTS.filter((c) => c.month === month).forEach((c) => {
    map[c.unitId] = computeWsvi(c, weights, setId);
  });
  return map;
}

export async function getLatestWsvi() {
  return respond(() => {
    const map = wsviForMonth(LATEST_MONTH);
    return { month: LATEST_MONTH, byUnit: map };
  }, 300, 700);
}

export async function getWsviForMonth(month: string) {
  return respond(() => ({ month, byUnit: wsviForMonth(month) }), 180, 420);
}

export function unitHistory(unitId: string) {
  const { weights, setId } = activeWeights();
  return (COMPONENTS_BY_UNIT[unitId] ?? []).map((c) => computeWsvi(c, weights, setId));
}

export async function getUnitHistory(unitId: string) {
  return respond(() => unitHistory(unitId), 200, 450);
}

export async function getMapMonth(month: string) {
  return respond(() => {
    const byUnit = wsviForMonth(month);
    const indicators: Record<string, IndicatorPoint> = {};
    Object.entries(INDICATORS_BY_UNIT).forEach(([unitId, points]) => {
      const point = points.find((p) => p.month === month);
      if (point) indicators[unitId] = point;
    });
    return { month, byUnit, indicators };
  }, 180, 380);
}

export async function getIslandSeries() {
  return respond(() => {
    const { weights, setId } = activeWeights();
    return MONTHS.map((month) => {
      const results = COMPONENTS.filter((c) => c.month === month).map((c) =>
        computeWsvi(c, weights, setId)
      );
      const mean = results.reduce((a, b) => a + b.score, 0) / results.length;
      return {
        month,
        mean: Math.round(mean * 10) / 10,
        highCritical: results.filter((r) => r.score >= 50).length,
      };
    });
  }, 300, 700);
}

export async function getOverview() {
  return respond(() => {
    const latest = wsviForMonth(LATEST_MONTH);
    const previous = wsviForMonth(MONTHS[MONTHS.length - 4]);
    const results = Object.values(latest);
    const previousResults = Object.values(previous);
    const mean = results.reduce((a, b) => a + b.score, 0) / results.length;
    const previousMean =
      previousResults.reduce((a, b) => a + b.score, 0) / previousResults.length;
    const share = Math.round(
      (results.filter((r) => r.score >= 50).length / results.length) * 100
    );
    const monthlyMean = MONTHS.map((month) => {
      const monthResults = COMPONENTS.filter((c) => c.month === month).map((c) => computeWsvi(c, activeWeights().weights));
      return monthResults.reduce((a, b) => a + b.score, 0) / monthResults.length;
    });
    const trend = linearTrend(monthlyMean.slice(-12));
    return {
      month: LATEST_MONTH,
      mean: Math.round(mean * 10) / 10,
      delta: Math.round((mean - previousMean) * 10) / 10,
      highCriticalShare: share,
      unitCount: UNITS.length,
      trend: trend.direction,
      byUnit: latest,
    };
  }, 300, 700);
}
