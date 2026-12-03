import type {
  Barangay,
  GeoJsonPolygon,
  LayerMeta,
  Municipality,
  SubWatershed,
} from '@/types/domain';
import { ISLAND_RING, MUNICIPALITY_GEOMETRY, WATERSHED_GEOMETRY } from './boundaries';

export { ISLAND_RING };

const poly = (points: [number, number][]): GeoJsonPolygon => {
  const ring = points.map(([lat, lng]) => [lng, lat] as [number, number]);
  return { type: 'Polygon', coordinates: [[...ring, ring[0]]] };
};

const hex = (lat: number, lng: number, r: number): GeoJsonPolygon => {
  const points: [number, number][] = [];
  for (let i = 0; i < 6; i += 1) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    points.push([lat + Math.sin(a) * r * 0.84, lng + Math.cos(a) * r * 1.12]);
  }
  return poly(points);
};

export const BARANGAYS: Barangay[] = [
  // Boac
  { id: 'poblacion-boac', name: 'Poblacion', municipalityId: 'boac', population: 7420, croplandHa: 118, centroid: [13.448, 121.839] },
  { id: 'tampus', name: 'Tampus', municipalityId: 'boac', population: 4980, croplandHa: 384, centroid: [13.462, 121.831] },
  { id: 'isok', name: 'Isok I', municipalityId: 'boac', population: 3210, croplandHa: 296, centroid: [13.474, 121.848] },
  { id: 'laylay', name: 'Laylay', municipalityId: 'boac', population: 6120, croplandHa: 442, centroid: [13.432, 121.812] },
  { id: 'cawit', name: 'Cawit', municipalityId: 'boac', population: 5405, croplandHa: 510, centroid: [13.418, 121.803] },
  { id: 'san-miguel-boac', name: 'San Miguel', municipalityId: 'boac', population: 2860, croplandHa: 233, centroid: [13.456, 121.866] },
  { id: 'bantad', name: 'Bantad', municipalityId: 'boac', population: 2140, croplandHa: 198, centroid: [13.486, 121.872] },
  { id: 'balimbing', name: 'Balimbing', municipalityId: 'boac', population: 3350, croplandHa: 267, centroid: [13.441, 121.890] },
  // Mogpog
  { id: 'poblacion-mogpog', name: 'Poblacion', municipalityId: 'mogpog', population: 5680, croplandHa: 96, centroid: [13.474, 121.861] },
  { id: 'balanacan', name: 'Balanacan', municipalityId: 'mogpog', population: 4410, croplandHa: 302, centroid: [13.508, 121.905] },
  { id: 'hinanggayon', name: 'Hinanggayon', municipalityId: 'mogpog', population: 3520, croplandHa: 388, centroid: [13.521, 121.878] },
  { id: 'nangka', name: 'Nangka', municipalityId: 'mogpog', population: 2980, croplandHa: 344, centroid: [13.496, 121.840] },
  { id: 'silangan', name: 'Silangan', municipalityId: 'mogpog', population: 3110, croplandHa: 271, centroid: [13.489, 121.892] },
  // Gasan
  { id: 'poblacion-gasan', name: 'Poblacion', municipalityId: 'gasan', population: 4910, croplandHa: 84, centroid: [13.313, 121.851] },
  { id: 'tiguion', name: 'Tiguion', municipalityId: 'gasan', population: 3870, croplandHa: 356, centroid: [13.290, 121.895] },
  { id: 'callibago', name: 'Callibago', municipalityId: 'gasan', population: 2540, croplandHa: 288, centroid: [13.331, 121.874] },
  { id: 'mahunig', name: 'Mahunig', municipalityId: 'gasan', population: 2130, croplandHa: 246, centroid: [13.298, 121.912] },
  { id: 'bognuyan', name: 'Bognuyan', municipalityId: 'gasan', population: 1860, croplandHa: 202, centroid: [13.342, 121.842] },
  // Buenavista
  { id: 'poblacion-buenavista', name: 'Poblacion', municipalityId: 'buenavista', population: 4120, croplandHa: 76, centroid: [13.248, 121.943] },
  { id: 'sihi', name: 'Sihi', municipalityId: 'buenavista', population: 2670, croplandHa: 322, centroid: [13.263, 121.972] },
  { id: 'bagacay', name: 'Bagacay', municipalityId: 'buenavista', population: 2210, croplandHa: 264, centroid: [13.238, 121.988] },
  { id: 'daykitin', name: 'Daykitin', municipalityId: 'buenavista', population: 1890, croplandHa: 208, centroid: [13.272, 122.008] },
  { id: 'malbog', name: 'Malbog', municipalityId: 'buenavista', population: 1750, croplandHa: 186, centroid: [13.225, 121.965] },
  // Torrijos
  { id: 'poblacion-torrijos', name: 'Poblacion', municipalityId: 'torrijos', population: 5830, croplandHa: 132, centroid: [13.318, 122.084] },
  { id: 'poctoy', name: 'Poctoy', municipalityId: 'torrijos', population: 3280, croplandHa: 294, centroid: [13.337, 122.118] },
  { id: 'malibago', name: 'Malibago', municipalityId: 'torrijos', population: 2440, croplandHa: 268, centroid: [13.357, 122.092] },
  { id: 'tigwi', name: 'Tigwi', municipalityId: 'torrijos', population: 2980, croplandHa: 312, centroid: [13.301, 122.131] },
  { id: 'cabuyagan', name: 'Cabuyagan', municipalityId: 'torrijos', population: 2060, croplandHa: 224, centroid: [13.286, 122.098] },
  // Santa Cruz
  { id: 'poblacion-santa-cruz', name: 'Poblacion', municipalityId: 'santa-cruz', population: 6840, croplandHa: 102, centroid: [13.405, 121.978] },
  { id: 'alobo', name: 'Alobo', municipalityId: 'santa-cruz', population: 3780, croplandHa: 402, centroid: [13.421, 122.012] },
  { id: 'balogo', name: 'Balogo', municipalityId: 'santa-cruz', population: 3120, croplandHa: 348, centroid: [13.388, 122.031] },
  { id: 'kamandag', name: 'Kamandag', municipalityId: 'santa-cruz', population: 2460, croplandHa: 276, centroid: [13.436, 122.046] },
  { id: 'masaguisi', name: 'Masaguisi', municipalityId: 'santa-cruz', population: 1980, croplandHa: 244, centroid: [13.372, 121.998] },
  { id: 'pili', name: 'Pili', municipalityId: 'santa-cruz', population: 3540, croplandHa: 366, centroid: [13.456, 121.955] },
  { id: 'san-isidro-sc', name: 'San Isidro', municipalityId: 'santa-cruz', population: 2890, croplandHa: 318, centroid: [13.398, 122.062] },
  { id: 'tapaan', name: 'Tapaan', municipalityId: 'santa-cruz', population: 2240, croplandHa: 258, centroid: [13.429, 121.936] },
];

const barangaysOf = (muni: string) => BARANGAYS.filter((b) => b.municipalityId === muni).map((b) => b.id);

export const MUNICIPALITIES: Municipality[] = [
  {
    id: 'boac',
    name: 'Boac',
    center: [13.446, 121.84],
    population: 57633,
    barangayIds: barangaysOf('boac'),
    geometry: poly([
      [13.52, 121.775],
      [13.481, 121.821],
      [13.47, 121.892],
      [13.443, 121.94],
      [13.381, 121.91],
      [13.369, 121.842],
      [13.42, 121.778],
      [13.462, 121.752],
    ]),
  },
  {
    id: 'mogpog',
    name: 'Mogpog',
    center: [13.474, 121.861],
    population: 35464,
    barangayIds: barangaysOf('mogpog'),
    geometry: poly([
      [13.564, 121.797],
      [13.553, 121.898],
      [13.505, 121.941],
      [13.47, 121.892],
      [13.481, 121.821],
      [13.518, 121.781],
    ]),
  },
  {
    id: 'santa-cruz',
    name: 'Santa Cruz',
    center: [13.405, 121.978],
    population: 61229,
    barangayIds: barangaysOf('santa-cruz'),
    geometry: poly([
      [13.505, 121.941],
      [13.47, 122.028],
      [13.441, 122.098],
      [13.381, 122.081],
      [13.362, 122.021],
      [13.401, 121.962],
      [13.443, 121.94],
    ]),
  },
  {
    id: 'torrijos',
    name: 'Torrijos',
    center: [13.318, 122.084],
    population: 32710,
    barangayIds: barangaysOf('torrijos'),
    geometry: poly([
      [13.441, 122.098],
      [13.402, 122.168],
      [13.331, 122.158],
      [13.312, 122.102],
      [13.362, 122.021],
      [13.381, 122.081],
    ]),
  },
  {
    id: 'buenavista',
    name: 'Buenavista',
    center: [13.248, 121.943],
    population: 27322,
    barangayIds: barangaysOf('buenavista'),
    geometry: poly([
      [13.362, 122.021],
      [13.312, 122.102],
      [13.281, 122.118],
      [13.199, 122.022],
      [13.219, 121.961],
      [13.279, 121.981],
      [13.321, 122.03],
    ]),
  },
  {
    id: 'gasan',
    name: 'Gasan',
    center: [13.313, 121.851],
    population: 37946,
    barangayIds: barangaysOf('gasan'),
    geometry: poly([
      [13.369, 121.842],
      [13.381, 121.91],
      [13.362, 121.961],
      [13.321, 122.03],
      [13.279, 121.981],
      [13.239, 121.902],
      [13.258, 121.842],
      [13.322, 121.792],
    ]),
  },
];

export interface UnitProfile {
  slope: number;
  erosionRisk: number;
  canopyCover: number;
  bufferVegetation: number;
  springDrying: boolean;
  retentionPotential: number;
  runoff: number;
  croplandShare: number;
  exposurePop: number;
  adaptiveGap: number;
  rechargePotential: number;
  pressure: number;
  dryingTrend: boolean;
}

export const UNITS: SubWatershed[] = [
  { id: 'boac-river', name: 'Boac River', municipalityIds: ['boac', 'mogpog'], areaKm2: 268.4, geometry: hex(13.455, 121.852, 0.032), center: [13.455, 121.852] },
  { id: 'mogpog-river', name: 'Mogpog River', municipalityIds: ['mogpog'], areaKm2: 141.7, geometry: hex(13.512, 121.873, 0.026), center: [13.512, 121.873] },
  { id: 'santa-cruz-river', name: 'Santa Cruz River', municipalityIds: ['santa-cruz'], areaKm2: 214.2, geometry: hex(13.422, 121.994, 0.031), center: [13.422, 121.994] },
  { id: 'gasan-river', name: 'Gasan River', municipalityIds: ['gasan'], areaKm2: 132.9, geometry: hex(13.306, 121.856, 0.026), center: [13.306, 121.856] },
  { id: 'torrijos-river', name: 'Torrijos River', municipalityIds: ['torrijos'], areaKm2: 118.6, geometry: hex(13.345, 122.108, 0.027), center: [13.345, 122.108] },
  { id: 'buenavista-river', name: 'Buenavista River', municipalityIds: ['buenavista'], areaKm2: 109.8, geometry: hex(13.254, 121.982, 0.029), center: [13.254, 121.982] },
  { id: 'pili-creek', name: 'Pili Creek', municipalityIds: ['boac', 'santa-cruz'], areaKm2: 46.3, geometry: hex(13.472, 121.902, 0.021), center: [13.472, 121.902] },
  { id: 'makapuyat-river', name: 'Makapuyat River', municipalityIds: ['santa-cruz'], areaKm2: 58.1, geometry: hex(13.399, 122.042, 0.023), center: [13.399, 122.042] },
  { id: 'cawit-creek', name: 'Cawit Creek', municipalityIds: ['boac'], areaKm2: 31.5, geometry: hex(13.432, 121.801, 0.019), center: [13.432, 121.801] },
  { id: 'tiguion-river', name: 'Tiguion River', municipalityIds: ['gasan'], areaKm2: 39.7, geometry: hex(13.289, 121.897, 0.021), center: [13.289, 121.897] },
  { id: 'balanacan-creek', name: 'Balanacan Creek', municipalityIds: ['mogpog'], areaKm2: 27.4, geometry: hex(13.514, 121.907, 0.019), center: [13.514, 121.907] },
];

// The municipal outlines come from the PSA/NAMRIA boundary file; the watershed
// surfaces are clipped to the same coastline so the canvas reads as one place.
for (const municipality of MUNICIPALITIES) {
  const geometry = MUNICIPALITY_GEOMETRY[municipality.id];
  if (geometry) municipality.geometry = geometry;
}
for (const unit of UNITS) {
  const geometry = WATERSHED_GEOMETRY[unit.id];
  if (geometry) unit.geometry = geometry;
}

export const UNIT_PROFILES: Record<string, UnitProfile> = {
  'boac-river': { slope: 0.58, erosionRisk: 0.66, canopyCover: 0.48, bufferVegetation: 0.31, springDrying: true, retentionPotential: 0.44, runoff: 0.72, croplandShare: 0.41, exposurePop: 0.78, adaptiveGap: 0.62, rechargePotential: 0.57, pressure: 0.83, dryingTrend: true },
  'mogpog-river': { slope: 0.66, erosionRisk: 0.71, canopyCover: 0.41, bufferVegetation: 0.28, springDrying: true, retentionPotential: 0.39, runoff: 0.77, croplandShare: 0.37, exposurePop: 0.61, adaptiveGap: 0.58, rechargePotential: 0.49, pressure: 0.74, dryingTrend: false },
  'santa-cruz-river': { slope: 0.44, erosionRisk: 0.52, canopyCover: 0.55, bufferVegetation: 0.42, springDrying: false, retentionPotential: 0.67, runoff: 0.63, croplandShare: 0.58, exposurePop: 0.85, adaptiveGap: 0.66, rechargePotential: 0.62, pressure: 0.79, dryingTrend: false },
  'gasan-river': { slope: 0.52, erosionRisk: 0.58, canopyCover: 0.5, bufferVegetation: 0.36, springDrying: true, retentionPotential: 0.51, runoff: 0.68, croplandShare: 0.46, exposurePop: 0.66, adaptiveGap: 0.71, rechargePotential: 0.55, pressure: 0.63, dryingTrend: false },
  'torrijos-river': { slope: 0.71, erosionRisk: 0.77, canopyCover: 0.38, bufferVegetation: 0.24, springDrying: false, retentionPotential: 0.33, runoff: 0.81, croplandShare: 0.34, exposurePop: 0.69, adaptiveGap: 0.6, rechargePotential: 0.46, pressure: 0.69, dryingTrend: false },
  'buenavista-river': { slope: 0.37, erosionRisk: 0.43, canopyCover: 0.61, bufferVegetation: 0.53, springDrying: false, retentionPotential: 0.72, runoff: 0.51, croplandShare: 0.62, exposurePop: 0.58, adaptiveGap: 0.64, rechargePotential: 0.7, pressure: 0.46, dryingTrend: false },
  'pili-creek': { slope: 0.34, erosionRisk: 0.4, canopyCover: 0.57, bufferVegetation: 0.46, springDrying: true, retentionPotential: 0.61, runoff: 0.49, croplandShare: 0.52, exposurePop: 0.44, adaptiveGap: 0.57, rechargePotential: 0.64, pressure: 0.31, dryingTrend: false },
  'makapuyat-river': { slope: 0.47, erosionRisk: 0.55, canopyCover: 0.52, bufferVegetation: 0.39, springDrying: false, retentionPotential: 0.58, runoff: 0.6, croplandShare: 0.5, exposurePop: 0.52, adaptiveGap: 0.55, rechargePotential: 0.59, pressure: 0.41, dryingTrend: false },
  'cawit-creek': { slope: 0.29, erosionRisk: 0.36, canopyCover: 0.63, bufferVegetation: 0.58, springDrying: false, retentionPotential: 0.66, runoff: 0.42, croplandShare: 0.59, exposurePop: 0.38, adaptiveGap: 0.45, rechargePotential: 0.61, pressure: 0.18, dryingTrend: false },
  'tiguion-river': { slope: 0.42, erosionRisk: 0.47, canopyCover: 0.6, bufferVegetation: 0.49, springDrying: false, retentionPotential: 0.63, runoff: 0.5, croplandShare: 0.44, exposurePop: 0.34, adaptiveGap: 0.52, rechargePotential: 0.66, pressure: 0.22, dryingTrend: false },
  'balanacan-creek': { slope: 0.39, erosionRisk: 0.44, canopyCover: 0.56, bufferVegetation: 0.44, springDrying: false, retentionPotential: 0.59, runoff: 0.48, croplandShare: 0.4, exposurePop: 0.29, adaptiveGap: 0.48, rechargePotential: 0.6, pressure: 0.09, dryingTrend: false },
};

export const MUNICIPALITY_BY_ID = Object.fromEntries(MUNICIPALITIES.map((m) => [m.id, m]));
export const UNIT_BY_ID = Object.fromEntries(UNITS.map((u) => [u.id, u]));
export const BARANGAY_BY_ID = Object.fromEntries(BARANGAYS.map((b) => [b.id, b]));

export const LAYERS: LayerMeta[] = [
  { id: 'ndvi', group: 'Conditions', label: 'Vegetation condition', source: 'Sentinel-2 L2A NDVI', date: '2026-11 composite', resolution: '10 m', confidence: 'High', cadence: 'Monthly composite', visibility: 'public' },
  { id: 'soil-moisture', group: 'Conditions', label: 'Soil moisture', source: 'Open-Meteo · ERA5-Land', date: '2026-11-30', resolution: '9 km', confidence: 'Medium', cadence: 'Daily', visibility: 'public' },
  { id: 'rainfall', group: 'Conditions', label: 'Rainfall', source: 'CHIRPS · Open-Meteo', date: '2026-11-30', resolution: '5.5 km', confidence: 'High', cadence: 'Daily', visibility: 'public' },
  { id: 'temperature', group: 'Conditions', label: 'Surface temperature', source: 'Open-Meteo · ERA5-Land', date: '2026-11-30', resolution: '9 km', confidence: 'Medium', cadence: 'Daily', visibility: 'public' },
  { id: 'surface-water', group: 'Conditions', label: 'Surface water extent', source: 'Sentinel-2 MNDWI · JRC Global Surface Water', date: '2026-11 composite', resolution: '10 m', confidence: 'High', cadence: 'Monthly', visibility: 'public' },
  { id: 'air-quality', group: 'Conditions', label: 'Air quality', source: 'Open-Meteo Air Quality', date: '2026-11-30', resolution: '11 km', confidence: 'Medium', cadence: 'Hourly', visibility: 'public' },
  { id: 'coastal', group: 'Conditions', label: 'Coastal environment', source: 'Sentinel-2 turbidity · Open-Meteo Marine', date: '2026-11', resolution: '30 m', confidence: 'Medium', cadence: 'Monthly, hourly', visibility: 'public' },
  { id: 'wsvi', group: 'Water security', label: 'Water security vulnerability', source: 'Computed from Sentinel-2, CHIRPS, PSA, WorldPop', date: '2026-11', resolution: 'Sub-watershed', confidence: 'High', cadence: 'Monthly', visibility: 'public' },
  { id: 'recharge', group: 'Water security', label: 'Recharge zones', source: 'Terrain, soil and land-cover screening (Copernicus DEM, SoilGrids, ESA WorldCover)', date: '2026-08', resolution: '30 m', confidence: 'Medium', cadence: 'Annual', visibility: 'public' },
  { id: 'retention', group: 'Water security', label: 'Retention zones', source: 'Topographic wetness and flow accumulation screening', date: '2026-08', resolution: '30 m', confidence: 'Medium', cadence: 'Annual', visibility: 'public' },
  { id: 'exposure', group: 'Water security', label: 'Exposed communities', source: 'PSA barangay boundaries · WorldPop', date: '2026-01', resolution: 'Barangay', confidence: 'Medium', cadence: 'Annual', visibility: 'public' },
  { id: 'priority', group: 'Interventions', label: 'Priority sites', source: 'Prioritisation model output', date: '2026-11', resolution: 'Site', confidence: 'High', cadence: 'Monthly', visibility: 'public' },
  { id: 'projects', group: 'Interventions', label: 'Projects', source: 'PENRO project monitoring', date: '2026-11-28', resolution: 'Site', confidence: 'High', cadence: 'Weekly', visibility: 'denr' },
];

export const BASEMAPS = {
  satellite: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxNativeZoom: 17,
    attribution:
      'Tiles © Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community',
  },
  dark: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maxNativeZoom: 16,
    attribution: 'Tiles © Esri — HERE, DeLorme, MapmyIndia, © OpenStreetMap contributors',
  },
  light: {
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    maxNativeZoom: 16,
    attribution: 'Tiles © Esri — Esri, DeLorme, NAVTEQ',
  },
} as const;

export type BasemapKey = keyof typeof BASEMAPS;
