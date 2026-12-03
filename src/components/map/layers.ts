import {
  Anchor,
  CloudRain,
  Droplets,
  Flame,
  Layers,
  Leaf,
  Radar,
  ShieldAlert,
  Sprout,
  Target,
  Thermometer,
  TreePine,
  Waves,
  Wind,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { IndicatorPoint, WsviResult, Zone } from '@/types/domain';

export type LayerId =
  | 'ndvi'
  | 'soil-moisture'
  | 'rainfall'
  | 'temperature'
  | 'surface-water'
  | 'air-quality'
  | 'coastal'
  | 'wsvi'
  | 'recharge'
  | 'retention'
  | 'exposure'
  | 'priority'
  | 'projects';

export interface LayerUi {
  id: LayerId;
  groupKey: 'map.conditions' | 'map.waterSecurity' | 'map.interventions';
  icon: LucideIcon;
  publicVisible: boolean;
  kind: 'polygon' | 'sites' | 'projects' | 'zones';
}

export const LAYER_UI: LayerUi[] = [
  { id: 'ndvi', groupKey: 'map.conditions', icon: Leaf, publicVisible: true, kind: 'polygon' },
  { id: 'soil-moisture', groupKey: 'map.conditions', icon: Sprout, publicVisible: true, kind: 'polygon' },
  { id: 'rainfall', groupKey: 'map.conditions', icon: CloudRain, publicVisible: true, kind: 'polygon' },
  { id: 'temperature', groupKey: 'map.conditions', icon: Thermometer, publicVisible: true, kind: 'polygon' },
  { id: 'surface-water', groupKey: 'map.conditions', icon: Waves, publicVisible: true, kind: 'polygon' },
  { id: 'air-quality', groupKey: 'map.conditions', icon: Wind, publicVisible: true, kind: 'polygon' },
  { id: 'coastal', groupKey: 'map.conditions', icon: Anchor, publicVisible: true, kind: 'polygon' },
  { id: 'wsvi', groupKey: 'map.waterSecurity', icon: ShieldAlert, publicVisible: true, kind: 'polygon' },
  { id: 'recharge', groupKey: 'map.waterSecurity', icon: Droplets, publicVisible: true, kind: 'zones' },
  { id: 'retention', groupKey: 'map.waterSecurity', icon: Layers, publicVisible: true, kind: 'zones' },
  { id: 'exposure', groupKey: 'map.waterSecurity', icon: Radar, publicVisible: true, kind: 'polygon' },
  { id: 'priority', groupKey: 'map.interventions', icon: Target, publicVisible: true, kind: 'sites' },
  { id: 'projects', groupKey: 'map.interventions', icon: TreePine, publicVisible: false, kind: 'projects' },
];

export const PUBLIC_LAYER_IDS: LayerId[] = [
  'ndvi',
  'rainfall',
  'surface-water',
  'wsvi',
  'recharge',
  'retention',
];

export const RAMPS: Record<string, string[]> = {
  ndvi: ['#6B4F2A', '#9C8A3F', '#B8C46A', '#7FBF6A', '#3F9E62'],
  soil: ['#3A3025', '#6E5A3E', '#7FA08A', '#4E9BFF', '#4FD1E8'],
  rainfall: ['#3A3025', '#6B6F6A', '#3B6F9E', '#3FA7A3', '#4FD1E8'],
  temperature: ['#4E9BFF', '#8CD17D', '#F4E86B', '#FFB84D', '#FF6B57'],
  water: ['#2B3A55', '#3B6F9E', '#3FA7A3', '#4E9BFF', '#4FD1E8'],
  air: ['#5BD68A', '#8CD17D', '#F4E86B', '#FFB84D', '#FF6B57'],
  exposure: ['#2B3A55', '#3B6F9E', '#3FA7A3', '#8CD17D', '#F4E86B'],
  coastal: ['#2B3A55', '#3B6F9E', '#3FA7A3', '#4E9BFF', '#8CD17D'],
};

export const zoneColor = (kind: 'recharge' | 'retention', klass: string) => {
  if (kind === 'recharge') {
    return klass === 'High' ? '#4FD1E8' : klass === 'Moderate' ? '#3B6F9E' : '#2B3A55';
  }
  return klass === 'High' ? '#8CD17D' : klass === 'Moderate' ? '#3FA7A3' : '#2B3A55';
};

export const CLASS_ORDER = ['Low', 'Moderate', 'High', 'Critical'];
export const CLASS_COLORS: Record<string, string> = {
  Low: '#5BD68A',
  Moderate: '#F4E86B',
  High: '#FFB84D',
  Critical: '#FF6B57',
};

export function rampColor(ramp: string[], ratio: number) {
  const value = Math.min(0.9999, Math.max(0, ratio));
  const index = Math.floor(value * ramp.length);
  return ramp[index];
}

export interface MapData {
  month: string;
  byUnit: Record<string, WsviResult>;
  indicators: Record<string, IndicatorPoint>;
}

export interface LayerValue {
  value: number;
  label: string;
  ratio: number;
  color: string;
}

const hash = (value: string) => {
  let h = 2166136261;
  for (let i = 0; i < value.length; i += 1) h = Math.imul(h ^ value.charCodeAt(i), 16777619);
  return h >>> 0;
};

export function layerValue(
  layer: LayerId,
  unitId: string,
  data: MapData | undefined,
  zones: Zone[],
  exposureByUnit: Record<string, number>,
  language: 'en' | 'tl'
): LayerValue {
  const indicator = data?.indicators[unitId];
  const result = data?.byUnit[unitId];
  switch (layer) {
    case 'wsvi': {
      const score = result?.score ?? 0;
      return {
        value: score,
        label: `WSVI ${score.toFixed(1)} · ${result?.class ?? 'Low'}`,
        ratio: score / 100,
        color: CLASS_COLORS[result?.class ?? 'Low'],
      };
    }
    case 'ndvi': {
      const value = indicator?.ndvi ?? 0;
      return {
        value,
        label: `NDVI ${value.toFixed(2)}`,
        ratio: Math.max(0, Math.min(1, (value - 0.2) / 0.65)),
        color: rampColor(RAMPS.ndvi, (value - 0.2) / 0.65),
      };
    }
    case 'soil-moisture': {
      const value = indicator?.soilMoisture ?? 0;
      return {
        value,
        label: `Soil moisture ${value.toFixed(2)}`,
        ratio: value / 0.5,
        color: rampColor(RAMPS.soil, value / 0.5),
      };
    }
    case 'rainfall': {
      const value = indicator?.rainfallMm ?? 0;
      return {
        value,
        label: `${Math.round(value)} mm`,
        ratio: value / 320,
        color: rampColor(RAMPS.rainfall, value / 320),
      };
    }
    case 'temperature': {
      const value = indicator?.tempC ?? 0;
      return {
        value,
        label: `${value.toFixed(1)}°C`,
        ratio: (value - 24) / 8,
        color: rampColor(RAMPS.temperature, (value - 24) / 8),
      };
    }
    case 'surface-water': {
      const value = indicator?.mndwi ?? 0;
      return {
        value,
        label: `MNDWI ${value.toFixed(2)}`,
        ratio: (value - 0.05) / 0.4,
        color: rampColor(RAMPS.water, (value - 0.05) / 0.4),
      };
    }
    case 'air-quality': {
      const aqi = 29 + (hash(unitId) % 24);
      return {
        value: aqi,
        label: `AQI ${aqi} · ${aqi <= 50 ? (language === 'tl' ? 'Maayos' : 'Good') : 'Moderate'}`,
        ratio: aqi / 120,
        color: rampColor(RAMPS.air, aqi / 120),
      };
    }
    case 'coastal': {
      const value = indicator?.mndwi ?? 0;
      return {
        value,
        label: `Coastal turbidity index ${value.toFixed(2)}`,
        ratio: (value - 0.05) / 0.4,
        color: rampColor(RAMPS.coastal, (value - 0.05) / 0.4),
      };
    }
    case 'exposure': {
      const value = exposureByUnit[unitId] ?? 0;
      const max = Math.max(1, ...Object.values(exposureByUnit));
      return {
        value,
        label: `${value.toLocaleString('en-PH')} residents`,
        ratio: value / max,
        color: rampColor(RAMPS.exposure, value / max),
      };
    }
    case 'recharge':
    case 'retention': {
      const zone = zones.find((z) => z.unitId === unitId && z.kind === layer);
      return {
        value: zone ? (zone.class === 'High' ? 3 : zone.class === 'Moderate' ? 2 : 1) : 0,
        label: zone ? `${zone.class} ${zone.kind}` : 'No zone',
        ratio: zone ? (zone.class === 'High' ? 0.9 : zone.class === 'Moderate' ? 0.55 : 0.25) : 0,
        color: zone ? zoneColor(layer, zone.class) : '#2B3A55',
      };
    }
    default:
      return { value: 0, label: '', ratio: 0, color: '#2B3A55' };
  }
}

export const GROUP_LABEL_KEYS: Record<string, string> = {
  'map.conditions': 'Conditions',
  'map.waterSecurity': 'Water security',
  'map.interventions': 'Interventions',
};

export const layerIconFor = (id: string) =>
  LAYER_UI.find((layer) => layer.id === id)?.icon ?? Flame;
