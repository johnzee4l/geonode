export type Role = 'public' | 'denr' | 'admin';
export type DenrFlag = 'analyst' | 'fieldValidator' | 'projectManager';
export type WsviClass = 'Low' | 'Moderate' | 'High' | 'Critical';
export type RecStatus = 'Suggested' | 'Reviewed' | 'Approved' | 'Rejected';
export type ReportStatus = 'InReview' | 'Approved' | 'Published';
export type ProjectStatus = 'Planned' | 'Ongoing' | 'Completed' | 'OnHold';
export type Language = 'en' | 'tl';
export type Confidence = 'High' | 'Medium' | 'Low';
export type Severity = 'Watch' | 'Elevated' | 'Severe';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  flags: DenrFlag[];
  office?: string;
  language: Language;
  active: boolean;
}

export interface Municipality {
  id: string;
  name: string;
  center: [number, number];
  population: number;
  barangayIds: string[];
  geometry: GeoJsonPolygon;
}

export interface SubWatershed {
  id: string;
  name: string;
  municipalityIds: string[];
  areaKm2: number;
  geometry: GeoJsonPolygon;
  center: [number, number];
}

export interface Barangay {
  id: string;
  name: string;
  municipalityId: string;
  population: number;
  croplandHa: number;
  centroid: [number, number];
}

export interface LayerMeta {
  id: string;
  group: string;
  label: string;
  source: string;
  date: string;
  resolution: string;
  confidence: Confidence;
  cadence: string;
  visibility: 'public' | 'denr';
}

export interface IndicatorPoint {
  unitId: string;
  month: string;
  ndvi: number;
  ndmi: number;
  bsi: number;
  nbr: number;
  mndwi: number;
  rainfallMm: number;
  spi3: number;
  tempC: number;
  soilMoisture: number;
}

export interface WsviComponents {
  unitId: string;
  month: string;
  spi3: number;
  ndmiAnomaly: number;
  waterDecline: number;
  erosion: number;
  canopyLoss: number;
  bareSoil: number;
  population: number;
  cropland: number;
  adaptiveGap: number;
}

export type DriverKey =
  | 'spi3'
  | 'ndmiAnomaly'
  | 'waterDecline'
  | 'erosion'
  | 'canopyLoss'
  | 'bareSoil'
  | 'population'
  | 'cropland'
  | 'adaptiveGap';

export interface WsviResult {
  unitId: string;
  month: string;
  score: number;
  class: WsviClass;
  drivers: { key: DriverKey; contribution: number }[];
  weightSetId: string;
}

export interface Anomaly {
  id: string;
  unitId: string;
  indicator: string;
  period: string;
  z: number;
  severity: Severity;
  acknowledged: boolean;
}

export interface Zone {
  id: string;
  name: string;
  kind: 'recharge' | 'retention';
  class: 'High' | 'Moderate' | 'Low';
  confidence: Confidence;
  factors: Record<string, number>;
  geometry: GeoJsonPolygon;
  unitId: string;
  confidenceNote?: string;
}

export interface PrioritySite {
  id: string;
  name: string;
  unitId: string;
  municipalityId: string;
  impact: number;
  feasibility: number;
  recommendedType: string;
  status: string;
  barangayId: string;
}

export interface Recommendation {
  id: string;
  type: string;
  unitId: string;
  siteId?: string;
  evidence: string[];
  confidence: Confidence;
  agencies: string[];
  status: RecStatus;
  reviewNote?: string;
  updatedAt: string;
  title: string;
  rationale: string;
}

export interface FieldValidation {
  id: string;
  targetId: string;
  targetType: 'recommendation' | 'site';
  validatorId: string;
  visitDate: string;
  checklist: Record<string, boolean>;
  outcome: 'Supports' | 'Partly' | 'DoesNotSupport';
  notes: string;
  followUp: boolean;
}

export interface ReportSection {
  title: string;
  body: string;
}

export interface Report {
  id: string;
  kind: 'technical' | 'brief' | 'plan';
  type: string;
  scope: string;
  scopeName: string;
  period: string;
  language: Language;
  status: ReportStatus;
  sections: ReportSection[];
  sectionsTl?: ReportSection[];
  generatedAt: string;
  authorId: string;
  confidence: Confidence;
  facts: ReportFacts;
}

export interface ReportFacts {
  scopeName: string;
  meanScore: number;
  peakScore: number;
  peakMonth: string;
  criticalShare: number;
  population: number;
  croplandHa: number;
  topDrivers: string[];
  /** Driver keys behind topDrivers; absent on reports generated before they were stored. */
  topDriverKeys?: DriverKey[];
  recommendations: number;
  sites: number;
  trend: 'rising' | 'stable' | 'declining';
  rainfallMm: number;
  anomalyCount: number;
  unitCount: number;
}

export interface Plan {
  id: string;
  name: string;
  recommendationId: string;
  unitId: string;
  status: 'Draft' | 'InReview' | 'Approved';
  actions: { id: string; title: string; agency: string; timeline: string; budgetPhp: number }[];
  budgetPhp: number;
  updatedAt: string;
}

export interface Project {
  id: string;
  name: string;
  planId: string;
  unitId: string;
  municipalityId: string;
  agencies: string[];
  status: ProjectStatus;
  milestones: { id: string; title: string; due: string; done: boolean }[];
  baseline: Record<string, number>;
  startedAt: string;
  budgetPhp: number;
}

export interface Advisory {
  id: string;
  audience: string;
  municipalityIds: string[];
  title: string;
  body: string;
  titleTl: string;
  bodyTl: string;
  publishedAt?: string;
  language: Language;
}

export interface SensorStation {
  id: string;
  name: string;
  municipalityId: string;
  unitId: string;
  position: [number, number];
  type: 'rain' | 'soil' | 'water';
  status: 'Online' | 'Offline';
  battery: number;
  signal: number;
  lastSeenMinutes: number;
}

export interface AuditEntry {
  id: string;
  actorId: string;
  action: string;
  target: string;
  at: string;
}

export interface DataSource {
  id: string;
  name: string;
  layer: string;
  source: string;
  cadence: string;
  lastUpdate: string;
  licence: string;
  status: 'Operational' | 'Degraded' | 'Scheduled';
}

export interface Notification {
  id: string;
  userId: string;
  title: string;
  body: string;
  at: string;
  read: boolean;
  href?: string;
}

export interface WeatherSnapshot {
  updatedAt: string;
  current: {
    tempC: number;
    feelsLikeC: number;
    condition: string;
    humidity: number;
    windKph: number;
    windDir: string;
    rainfallMm: number;
    uv: number;
  };
  hourly: { time: string; tempC: number; rainfallMm: number; rainChance: number }[];
  daily: {
    date: string;
    minC: number;
    maxC: number;
    rainfallMm: number;
    rainChance: number;
    condition: string;
  }[];
  rainfallHistory: { month: string; rainfallMm: number; normalMm: number }[];
  airQuality: { aqi: number; label: string; pm25: number; pm10: number; o3: number };
  marine: { waveM: number; swellM: number; waterTempC: number; tide: string; note: string };
  outlook: string;
}

export interface WeightValues {
  spi3: number;
  ndmiAnomaly: number;
  waterDecline: number;
  erosion: number;
  canopyLoss: number;
  bareSoil: number;
  population: number;
  cropland: number;
  adaptiveGap: number;
}

export interface WeightSet {
  id: string;
  name: string;
  weights: WeightValues;
}

export interface ValidationDraft {
  targetId: string;
  targetType: 'recommendation' | 'site';
  visitDate: string;
  checklist: Record<string, boolean>;
  outcome: 'Supports' | 'Partly' | 'DoesNotSupport';
  notes: string;
  followUp: boolean;
}

export interface ChatReply {
  text: string;
  intent: string;
  actions: { kind: 'fly' | 'highlight' | 'layer'; label: string; unitId?: string; layerId?: string }[];
  suggestions: string[];
}

export type GeoJsonPolygon = { type: 'Polygon'; coordinates: [number, number][][] };

export interface Store {
  version: number;
  validations: FieldValidation[];
  reports: Report[];
  plans: Plan[];
  projects: Project[];
  recommendations: Recommendation[];
  advisories: Advisory[];
  audit: AuditEntry[];
  users: User[];
  notifications: Notification[];
  acknowledgedAnomalies: string[];
  weights: { activeSetId: string; sets: WeightSet[] };
  dataSources: DataSource[];
}
