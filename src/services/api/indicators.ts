import type {
  Anomaly,
  IndicatorPoint,
  Municipality,
  WeatherSnapshot,
} from '@/types/domain';
import { BARANGAYS, MUNICIPALITIES, UNITS } from '@/data/seed/geo';
import {
  COMPONENTS_BY_UNIT,
  INDICATORS,
  INDICATORS_BY_UNIT,
  LATEST_MONTH,
  MONTHS,
  monthOf,
} from '@/data/seed/series';
import { computeAnomalies, seasonalBaseline } from '@/services/engine/anomalies';
import { droughtOutlook, linearTrend, wsviTrend } from '@/services/engine/outlook';
import { computeWsvi } from '@/services/engine/wsvi';
import { getStore, mutate, respond } from './client';
import { currentWeights, wsviForMonth } from './wsvi';

const dismissed = () => new Set(getStore().acknowledgedAnomalies);

export function anomaliesWithState(): Anomaly[] {
  const all = computeAnomalies(INDICATORS);
  const handled = dismissed();
  const acknowledged = new Set(
    getStore().acknowledgedAnomalies.map((id) => id)
  );
  return all
    .filter((a) => !handled.has(`dismissed:${a.id}`))
    .map((a) => ({ ...a, acknowledged: acknowledged.has(`ack:${a.id}`) }))
    .sort((a, b) => {
      if (a.acknowledged !== b.acknowledged) return a.acknowledged ? 1 : -1;
      const order = { Severe: 0, Elevated: 1, Watch: 2 };
      return order[a.severity] - order[b.severity] || b.period.localeCompare(a.period);
    });
}

export async function getAnomalies() {
  return respond(() => anomaliesWithState(), 400, 800);
}

export async function acknowledgeAnomaly(id: string, actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        store.acknowledgedAnomalies.push(`ack:${id}`);
        store.audit.unshift({
          id: `aud-${Date.now()}`,
          actorId,
          action: 'Acknowledged anomaly',
          target: id,
          at: new Date().toISOString(),
        });
        return anomaliesWithState();
      }),
    250,
    500
  );
}

export async function dismissAnomaly(id: string, actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        store.acknowledgedAnomalies.push(`dismissed:${id}`);
        store.audit.unshift({
          id: `aud-${Date.now()}`,
          actorId,
          action: 'Dismissed anomaly',
          target: id,
          at: new Date().toISOString(),
        });
        return anomaliesWithState();
      }),
    250,
    500
  );
}

export async function getIndicators(unitId: string) {
  return respond(() => INDICATORS_BY_UNIT[unitId] ?? [], 250, 600);
}

export async function getLatestIndicators() {
  return respond(() => {
    const map: Record<string, IndicatorPoint> = {};
    Object.entries(INDICATORS_BY_UNIT).forEach(([unitId, points]) => {
      map[unitId] = points[points.length - 1];
    });
    return map;
  }, 250, 550);
}

export async function getAnomalyCount() {
  return respond(() => anomaliesWithState().filter((a) => !a.acknowledged).length, 150, 300);
}

export interface MunicipalityStatus {
  municipality: Municipality;
  meanScore: number;
  class: string;
  delta: number;
  rainfallTrend: 'rising' | 'stable' | 'declining';
  latestRainfallMm: number;
  normalRainfallMm: number;
  advisoryCount: number;
  unitIds: string[];
  exposedBarangays: number;
}

export async function getMunicipalityStatus(): Promise<MunicipalityStatus[]> {
  return respond(() => {
    const latest = wsviForMonth(LATEST_MONTH);
    const store = getStore();
    const published = store.advisories.filter((a) => a.publishedAt);
    return MUNICIPALITIES.map((m) => {
      const units = UNITS.filter((u) => u.municipalityIds.includes(m.id));
      const scores = units.map((u) => latest[u.id]?.score ?? 0);
      const mean = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
      const unitIds = units.map((u) => u.id);
      const latestRain = unitIds.reduce((acc, id) => {
        const pts = INDICATORS_BY_UNIT[id];
        return acc + pts[pts.length - 1].rainfallMm;
      }, 0) / Math.max(1, unitIds.length);
      const normals = unitIds.map((id) => {
        const pts = INDICATORS_BY_UNIT[id].slice(-12);
        return pts.reduce((a, b) => a + b.rainfallMm, 0) / 12;
      });
      const normal = normals.reduce((a, b) => a + b, 0) / Math.max(1, normals.length);
      const rainfallSeries = unitIds.length
        ? INDICATORS_BY_UNIT[unitIds[0]].slice(-12).map((p) => p.rainfallMm)
        : [];
      const trend = linearTrend(rainfallSeries);
      const cls = mean >= 75 ? 'Critical' : mean >= 50 ? 'High' : mean >= 25 ? 'Moderate' : 'Low';
      const prevMonth = MONTHS[MONTHS.length - 4];
      const prev = wsviForMonth(prevMonth);
      const prevScores = units.map((u) => prev[u.id]?.score ?? 0);
      const prevMean = prevScores.length ? prevScores.reduce((a, b) => a + b, 0) / prevScores.length : 0;
      return {
        municipality: m,
        meanScore: Math.round(mean * 10) / 10,
        class: cls,
        delta: Math.round((mean - prevMean) * 10) / 10,
        rainfallTrend: trend.direction,
        latestRainfallMm: Math.round(latestRain),
        normalRainfallMm: Math.round(normal),
        advisoryCount: published.filter((a) => a.municipalityIds.includes(m.id)).length,
        unitIds,
        exposedBarangays: BARANGAYS.filter((b) => b.municipalityId === m.id).length,
      };
    });
  }, 400, 800);
}

export async function getMunicipality(id: string) {
  return respond(() => MUNICIPALITIES.find((m) => m.id === id) ?? null, 200, 450);
}

export async function getTrends() {
  return respond(() =>
    UNITS.map((unit) => {
      const points = INDICATORS_BY_UNIT[unit.id];
      const spiTrend = linearTrend(points.slice(-12).map((p) => p.spi3));
      const ndviTrend = linearTrend(points.slice(-12).map((p) => p.ndvi));
      const { weights, setId } = currentWeights();
      const results = (COMPONENTS_BY_UNIT[unit.id] ?? []).slice(-12).map((c) =>
        computeWsvi(c, weights, setId)
      );
      return {
        unitId: unit.id,
        unitName: unit.name,
        spiTrend,
        ndviTrend,
        wsviTrend: wsviTrend(results),
      };
    })
  , 350, 700);
}

export async function getOutlook(unitId: string) {
  return respond(() => {
    const points = INDICATORS_BY_UNIT[unitId] ?? [];
    return droughtOutlook(points, MONTHS, 3);
  }, 300, 650);
}

export async function getSeasonalBaseline(unitId: string) {
  return respond(() => {
    const points = INDICATORS_BY_UNIT[unitId] ?? [];
    return {
      ndvi: seasonalBaseline(points, 'ndvi'),
      ndmi: seasonalBaseline(points, 'ndmi'),
      rainfall: seasonalBaseline(points, 'rainfallMm'),
      water: seasonalBaseline(points, 'mndwi'),
    };
  }, 250, 550);
}

const conditionFor = (rainChance: number, hour: number) => {
  if (rainChance > 70) return 'Rain showers';
  if (rainChance > 45) return hour > 12 ? 'Cloudy with showers' : 'Partly cloudy';
  if (rainChance > 25) return 'Partly cloudy';
  return 'Clear';
};

const hashDay = (d: Date) => d.getFullYear() * 372 + (d.getMonth() + 1) * 31 + d.getDate();

export async function getWeather(municipalityId = 'boac'): Promise<WeatherSnapshot> {
  return respond(() => {
    const now = new Date();
    const hour = now.getHours();
    const daySeed = hashDay(now);
    const muni = MUNICIPALITIES.find((m) => m.id === municipalityId) ?? MUNICIPALITIES[0];
    const units = UNITS.filter((u) => u.municipalityIds.includes(muni.id));
    const points = units.length ? INDICATORS_BY_UNIT[units[0].id] : INDICATORS_BY_UNIT['boac-river'];
    const latest = points[points.length - 1];
    const diurnal = Math.sin(((hour - 6) / 24) * Math.PI * 2);
    const tempC = 25.8 + diurnal * 3.1 + (daySeed % 7) * 0.18;
    const rainChance = Math.round(
      28 + Math.max(0, Math.sin(((hour - 12) / 24) * Math.PI * 2)) * 32 + (daySeed % 5) * 4
    );
    const condition = conditionFor(rainChance, hour);
    const hourly = Array.from({ length: 24 }, (_, i) => {
      const h = (hour + i) % 24;
      const localDiurnal = Math.sin(((h - 6) / 24) * Math.PI * 2);
      const localChance = Math.round(
        22 + Math.max(0, Math.sin(((h - 12) / 24) * Math.PI * 2)) * 38 + ((daySeed + i) % 5) * 3
      );
      return {
        time: `${String(h).padStart(2, '0')}:00`,
        tempC: Math.round((25.4 + localDiurnal * 3.3 + ((daySeed + i) % 3) * 0.2) * 10) / 10,
        rainfallMm: localChance > 65 ? Math.round(((daySeed + i) % 4) * 0.8 * 10) / 10 : 0,
        rainChance: localChance,
      };
    });
    const daily = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now);
      d.setDate(d.getDate() + i);
      const seed = hashDay(d);
      const chance = 25 + (seed % 55);
      const min = 23.5 + (seed % 4) * 0.4;
      return {
        date: d.toISOString().slice(0, 10),
        minC: Math.round(min * 10) / 10,
        maxC: Math.round((30.2 + (seed % 5) * 0.3) * 10) / 10,
        rainfallMm: chance > 60 ? Math.round((seed % 9) * 2.1 * 10) / 10 : Math.round((seed % 3) * 0.6 * 10) / 10,
        rainChance: chance,
        condition: conditionFor(chance, 12),
      };
    });
    const rainfallHistory = MONTHS.slice(-12).map((month) => {
      const values = units.map((u) => {
        const point = INDICATORS_BY_UNIT[u.id].find((p) => p.month === month);
        return point?.rainfallMm ?? 0;
      });
      const calMonth = monthOf(month);
      const normals = units.flatMap((u) =>
        INDICATORS_BY_UNIT[u.id]
          .filter((p) => monthOf(p.month) === calMonth)
          .map((p) => p.rainfallMm)
      );
      return {
        month,
        rainfallMm: Math.round(values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)),
        normalMm: Math.round(normals.reduce((a, b) => a + b, 0) / Math.max(1, normals.length)),
      };
    });
    const aqi = 34 + (daySeed % 18);
    const latestMean = wsviForMonth(LATEST_MONTH);
    const unitScores = units.map((u) => latestMean[u.id]?.score ?? 0);
    const mean = unitScores.reduce((a, b) => a + b, 0) / Math.max(1, unitScores.length);
    return {
      updatedAt: now.toISOString(),
      current: {
        tempC: Math.round(tempC * 10) / 10,
        feelsLikeC: Math.round((tempC + 2.4) * 10) / 10,
        condition,
        humidity: Math.min(94, Math.round(66 + (daySeed % 18) + (rainChance > 60 ? 8 : 0))),
        windKph: 9 + (daySeed % 12),
        windDir: ['NE', 'E', 'SE', 'SW'][daySeed % 4],
        rainfallMm: Math.round(Math.max(0, (rainChance - 55) / 18) * 10) / 10,
        uv: hour >= 9 && hour <= 15 ? 7 + (daySeed % 4) : 1,
      },
      hourly,
      daily,
      rainfallHistory,
      airQuality: {
        aqi,
        label: aqi <= 50 ? 'Good' : aqi <= 100 ? 'Moderate' : 'Unhealthy for sensitive groups',
        pm25: Math.round((aqi * 0.42 + 4) * 10) / 10,
        pm10: Math.round((aqi * 0.68 + 9) * 10) / 10,
        o3: Math.round((38 + (daySeed % 12)) * 10) / 10,
      },
      marine: {
        waveM: Math.round((1.1 + (daySeed % 5) * 0.2) * 10) / 10,
        swellM: Math.round((1.4 + (daySeed % 4) * 0.3) * 10) / 10,
        waterTempC: 28.4,
        tide: hour < 12 ? 'Falling' : 'Rising',
        note: 'Swell from the east-northeast with short choppy periods near exposed landings.',
      },
      outlook:
        mean >= 50
          ? 'Above-normal dry-season pressure is likely to persist across the assessed units.'
          : 'Near-normal conditions expected, with localised deficits in the inland barangays.',
    } satisfies WeatherSnapshot;
  }, 350, 800);
}

export const monthLabel = (month: string) => {
  const [y, mo] = month.split('-').map(Number);
  return new Date(y, mo - 1, 1).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
};

export const indicatorMonth = (month: string) => monthOf(month);
