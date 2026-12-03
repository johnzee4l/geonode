import { SENSORS } from '@/data/seed/records';
import type { SensorStation } from '@/types/domain';
import { respond } from './client';

export interface SensorReading {
  at: string;
  value: number;
}

export interface SensorWithSeries extends SensorStation {
  latest: { rainMm: number; soilMoisture: number; waterLevelM: number };
  series: SensorReading[];
  lastSeenAt: string;
}

const hash = (value: number) => {
  let x = value;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  x = ((x >> 16) ^ x) * 0x45d9f3b;
  return ((x >> 16) ^ x) >>> 0;
};

export function sensorSeries(station: SensorStation): SensorWithSeries {
  const now = new Date();
  const seed = hash(Number(station.id.replace('stn-', '')) + now.getDate());
  const series = Array.from({ length: 56 }, (_, i) => {
    const at = new Date(now);
    at.setHours(at.getHours() - (55 - i) * 3);
    const hour = at.getHours();
    const diurnal = Math.sin(((hour - 6) / 24) * Math.PI * 2);
    const noise = ((seed + i * 37) % 100) / 100;
    const value =
      station.type === 'rain'
        ? Math.max(0, Math.round(((seed + i * 13) % 9) * 1.4 * 10) / 10)
        : station.type === 'soil'
          ? Math.round((0.22 + Math.max(0, diurnal) * 0.06 + noise * 0.05) * 1000) / 1000
          : Math.round((1.42 + Math.sin(i / 6) * 0.18 + noise * 0.08) * 100) / 100;
    return { at: at.toISOString(), value };
  });
  const recent = series.slice(-8);
  const latest = {
    rainMm: Math.round(recent.filter((r) => r.value > 0 && station.type === 'rain').reduce((a, b) => a + b.value, 0) * 10) / 10,
    soilMoisture: station.type === 'soil' ? recent[recent.length - 1].value : 0.26,
    waterLevelM: station.type === 'water' ? recent[recent.length - 1].value : 1.46,
  };
  const lastSeenAt = new Date(now.getTime() - station.lastSeenMinutes * 60 * 1000).toISOString();
  return { ...station, latest, series, lastSeenAt };
}

export async function getSensors() {
  return respond(() => SENSORS.map(sensorSeries), 350, 700);
}

export async function getSensor(id: string) {
  return respond(() => {
    const station = SENSORS.find((s) => s.id === id);
    return station ? sensorSeries(station) : null;
  }, 250, 500);
}
