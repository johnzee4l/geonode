import type { UnitProfile } from '@/data/seed/geo';
import type { Confidence } from '@/types/domain';

export interface RecommendationRule {
  id: string;
  type: string;
  agencies: string[];
  confidence: Confidence;
  test: (p: UnitProfile) => boolean;
  evidence: (p: UnitProfile) => string[];
  rationale: string;
}

export const RECOMMENDATION_TYPES = [
  'Erosion control and slope stabilisation',
  'Reforestation and recharge-zone protection',
  'River protection and riparian buffer restoration',
  'Spring protection and source-area rehabilitation',
  'Rainwater harvesting',
  'Water-retention structures and water-storage planning',
  'Crop adjustment and efficient-irrigation advisory',
] as const;

export const RULES: RecommendationRule[] = [
  {
    id: 'rule-erosion',
    type: 'Erosion control and slope stabilisation',
    agencies: ['DENR-PENRO Marinduque', 'Municipal LGU', 'Barangay council'],
    confidence: 'High',
    test: (p) => p.slope >= 0.45 && p.erosionRisk >= 0.5 && p.canopyCover <= 0.55,
    evidence: (p) => [
      `Steep or very steep slopes cover ${Math.round(p.slope * 100)}% of the sub-watershed`,
      `Erosion risk index ${p.erosionRisk.toFixed(2)} on a 0–1 screening scale`,
      `Canopy cover ${Math.round(p.canopyCover * 100)}% with bare or degraded patches on upper slopes`,
    ],
    rationale:
      'Steep terrain with high erosion risk and degraded cover produces sediment loading into the river network during the wet season.',
  },
  {
    id: 'rule-reforest',
    type: 'Reforestation and recharge-zone protection',
    agencies: ['DENR-PENRO Marinduque', 'Municipal LGU', 'People’s organizations'],
    confidence: 'High',
    test: (p) => p.rechargePotential >= 0.55 && p.canopyCover < 0.6,
    evidence: (p) => [
      `Recharge potential scored ${Math.round(p.rechargePotential * 100)}% for the unit`,
      `Canopy cover is ${Math.round(p.canopyCover * 100)}%, below the 60% protection threshold`,
      'Recharge zone overlap with degraded forest land',
    ],
    rationale:
      'Areas that recharge the aquifer are carrying degraded cover, so protection and assisted regeneration protect dry-season baseflow.',
  },
  {
    id: 'rule-riparian',
    type: 'River protection and riparian buffer restoration',
    agencies: ['DENR-PENRO Marinduque', 'Municipal Agriculture Office', 'Barangay council'],
    confidence: 'Medium',
    test: (p) => p.bufferVegetation < 0.45,
    evidence: (p) => [
      `Stream-buffer vegetation cover ${Math.round(p.bufferVegetation * 100)}%`,
      'Cropland and settlement encroach within the 20 m riparian corridor',
    ],
    rationale:
      'Low vegetation inside the stream buffer removes shade and bank stability, raising water temperature and turbidity.',
  },
  {
    id: 'rule-spring',
    type: 'Spring protection and source-area rehabilitation',
    agencies: ['DENR-PENRO Marinduque', 'Barangay water committee', 'Municipal engineering office'],
    confidence: 'Medium',
    test: (p) => p.springDrying,
    evidence: () => [
      'Reported drying of springs near headwater and perennial reaches',
      'Field validation records support the signal',
    ],
    rationale:
      'Verified spring drying in headwater areas points to declining recharge and unmanaged withdrawal at the source.',
  },
  {
    id: 'rule-rainwater',
    type: 'Rainwater harvesting',
    agencies: ['Municipal LGU', 'Barangay council', 'Department of Agriculture'],
    confidence: 'Medium',
    test: (p) => p.exposurePop >= 0.55 && p.adaptiveGap >= 0.55,
    evidence: (p) => [
      `Exposed population index ${p.exposurePop.toFixed(2)}`,
      `Adaptive-capacity gap ${p.adaptiveGap.toFixed(2)} — distance to a perennial source or storage`,
      'Adequate wet-season rainfall for roof catchment yield',
    ],
    rationale:
      'Settlements with limited access to a reliable source can bridge the dry-season gap with household and communal catchment.',
  },
  {
    id: 'rule-retention',
    type: 'Water-retention structures and water-storage planning',
    agencies: ['DENR-PENRO Marinduque', 'National Irrigation Administration', 'Municipal LGU'],
    confidence: 'High',
    test: (p) => p.retentionPotential >= 0.55 && p.runoff >= 0.55,
    evidence: (p) => [
      `Retention potential ${Math.round(p.retentionPotential * 100)}% along drainage lines`,
      `Runoff index ${p.runoff.toFixed(2)} with a dry-season deficit`,
      'Candidate storage sites flagged for field validation',
    ],
    rationale:
      'High retention potential with strong runoff gives a cost-effective way to hold wet-season water for the dry months.',
  },
  {
    id: 'rule-crop',
    type: 'Crop adjustment and efficient-irrigation advisory',
    agencies: ['Department of Agriculture', 'Municipal Agriculture Office', 'DENR-PENRO Marinduque'],
    confidence: 'Medium',
    test: (p) => p.croplandShare >= 0.45,
    evidence: (p) => [
      `Cropland covers ${Math.round(p.croplandShare * 100)}% of the unit`,
      'Cropland sits under a high rainfall-deficit signal in the dry season',
    ],
    rationale:
      'Cropland under a persistent deficit responds better to crop timing and irrigation efficiency than to new storage alone.',
  },
];

export function firedRules(profile: UnitProfile) {
  return RULES.filter((rule) => rule.test(profile));
}
