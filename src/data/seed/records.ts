import type {
  Advisory,
  AuditEntry,
  DataSource,
  FieldValidation,
  Notification,
  Plan,
  PrioritySite,
  Project,
  Recommendation,
  RecStatus,
  Report,
  SensorStation,
  Store,
} from '@/types/domain';
import { MUNICIPALITIES, MUNICIPALITY_BY_ID, UNITS, UNIT_PROFILES } from './geo';
import { USERS } from './people';
import {
  COMPONENTS_BY_UNIT,
  INDICATORS_BY_UNIT,
  LATEST_MONTH,
  MONTHS,
  ZONES,
} from './series';
import { firedRules, RECOMMENDATION_TYPES } from '@/services/engine/recommender';
import { WEIGHT_SETS, DEFAULT_WEIGHTS, computeWsvi } from '@/services/engine/wsvi';
import {
  buildReportSections,
  factsForUnits,
  reportPeriod,
  quarterPeriod,
  topRecommendationTypes,
} from '@/services/engine/report';

const START = new Date();
const daysAgo = (days: number, hour = 9, minute = 15) => {
  const d = new Date(START);
  d.setDate(d.getDate() - days);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
const hoursAgo = (hours: number) => {
  const d = new Date(START);
  d.setHours(d.getHours() - hours);
  return d.toISOString();
};

const unitName = (id: string) => UNITS.find((u) => u.id === id)?.name ?? id;

export const PRIORITY_SITES: PrioritySite[] = [
  { id: 'site-01', name: 'Boac River upper catchment — Sitio Kawayan', unitId: 'boac-river', municipalityId: 'boac', barangayId: 'tampus', impact: 0.92, feasibility: 0.68, recommendedType: 'Erosion control and slope stabilisation', status: 'Plan prepared' },
  { id: 'site-02', name: 'Boac River mid-reach — Barangay Laylay', unitId: 'boac-river', municipalityId: 'boac', barangayId: 'laylay', impact: 0.84, feasibility: 0.74, recommendedType: 'River protection and riparian buffer restoration', status: 'Under review' },
  { id: 'site-03', name: 'Mogpog River headwaters — Sitio Binugsok', unitId: 'mogpog-river', municipalityId: 'mogpog', barangayId: 'hinanggayon', impact: 0.71, feasibility: 0.61, recommendedType: 'Reforestation and recharge-zone protection', status: 'Candidate' },
  { id: 'site-04', name: 'Balanacan Creek source area', unitId: 'balanacan-creek', municipalityId: 'mogpog', barangayId: 'balanacan', impact: 0.38, feasibility: 0.82, recommendedType: 'Spring protection and source-area rehabilitation', status: 'Monitoring' },
  { id: 'site-05', name: 'Santa Cruz River confluence — Barangay Alobo', unitId: 'santa-cruz-river', municipalityId: 'santa-cruz', barangayId: 'alobo', impact: 0.95, feasibility: 0.71, recommendedType: 'Water-retention structures and water-storage planning', status: 'Plan prepared' },
  { id: 'site-06', name: 'Makapuyat upper slopes — Sitio Agoho', unitId: 'makapuyat-river', municipalityId: 'santa-cruz', barangayId: 'kamandag', impact: 0.57, feasibility: 0.65, recommendedType: 'Erosion control and slope stabilisation', status: 'Candidate' },
  { id: 'site-07', name: 'Pili Creek riparian strip', unitId: 'pili-creek', municipalityId: 'santa-cruz', barangayId: 'pili', impact: 0.46, feasibility: 0.88, recommendedType: 'River protection and riparian buffer restoration', status: 'Under review' },
  { id: 'site-08', name: 'Gasan River at Callibago', unitId: 'gasan-river', municipalityId: 'gasan', barangayId: 'callibago', impact: 0.62, feasibility: 0.77, recommendedType: 'Spring protection and source-area rehabilitation', status: 'Candidate' },
  { id: 'site-09', name: 'Tiguion River headwaters', unitId: 'tiguion-river', municipalityId: 'gasan', barangayId: 'tiguion', impact: 0.41, feasibility: 0.69, recommendedType: 'Reforestation and recharge-zone protection', status: 'Monitoring' },
  { id: 'site-10', name: 'Torrijos River at Poctoy', unitId: 'torrijos-river', municipalityId: 'torrijos', barangayId: 'poctoy', impact: 0.78, feasibility: 0.58, recommendedType: 'Erosion control and slope stabilisation', status: 'Under review' },
  { id: 'site-11', name: 'Torrijos upper catchment — Sitio Balite', unitId: 'torrijos-river', municipalityId: 'torrijos', barangayId: 'malibago', impact: 0.66, feasibility: 0.52, recommendedType: 'Water-retention structures and water-storage planning', status: 'Candidate' },
  { id: 'site-12', name: 'Buenavista River at Sihi', unitId: 'buenavista-river', municipalityId: 'buenavista', barangayId: 'sihi', impact: 0.59, feasibility: 0.81, recommendedType: 'Water-retention structures and water-storage planning', status: 'Plan prepared' },
  { id: 'site-13', name: 'Buenavista retention area — Barangay Bagacay', unitId: 'buenavista-river', municipalityId: 'buenavista', barangayId: 'bagacay', impact: 0.44, feasibility: 0.86, recommendedType: 'Rainwater harvesting', status: 'Candidate' },
  { id: 'site-14', name: 'Cawit Creek recharge area', unitId: 'cawit-creek', municipalityId: 'boac', barangayId: 'cawit', impact: 0.35, feasibility: 0.9, recommendedType: 'Reforestation and recharge-zone protection', status: 'Monitoring' },
  { id: 'site-15', name: 'Boac River lower floodplain — Barangay Cawit', unitId: 'boac-river', municipalityId: 'boac', barangayId: 'cawit', impact: 0.69, feasibility: 0.79, recommendedType: 'Crop adjustment and efficient-irrigation advisory', status: 'Plan prepared' },
];

const STATUS_PLAN: RecStatus[] = [
  'Approved', 'Reviewed', 'Suggested', 'Approved', 'Rejected',
  'Suggested', 'Reviewed', 'Approved', 'Suggested', 'Reviewed',
  'Approved', 'Suggested', 'Reviewed', 'Suggested', 'Approved',
  'Suggested', 'Reviewed', 'Suggested', 'Approved', 'Suggested',
];

const buildRecommendations = (): Recommendation[] => {
  const out: Recommendation[] = [];
  let i = 0;
  for (const unit of UNITS) {
    const profile = UNIT_PROFILES[unit.id];
    const rules = firedRules(profile);
    for (const rule of rules) {
      if (out.length >= 20) break;
      const status = STATUS_PLAN[i % STATUS_PLAN.length];
      const relatedSite = PRIORITY_SITES.find(
        (s) => s.unitId === unit.id && s.recommendedType === rule.type
      );
      out.push({
        id: `rec-${String(i + 1).padStart(2, '0')}`,
        type: rule.type,
        unitId: unit.id,
        siteId: relatedSite?.id,
        evidence: rule.evidence(profile),
        confidence: rule.confidence,
        agencies: rule.agencies,
        status,
        reviewNote:
          status === 'Reviewed'
            ? 'Signals confirmed against the latest monthly composite. Proceed to field validation.'
            : status === 'Approved'
              ? 'Approved for plan preparation. Scope and budget to be set with the municipal LGU.'
              : status === 'Rejected'
                ? 'Not pursued this cycle: land status unresolved and access constrained during the wet season.'
                : undefined,
        updatedAt: daysAgo(70 - i * 3, 10, 20),
        title: `${rule.type} — ${unit.name}`,
        rationale: rule.rationale,
      });
      i += 1;
    }
    if (out.length >= 20) break;
  }
  while (out.length < 20) {
    const unit = UNITS[out.length % UNITS.length];
    const type = RECOMMENDATION_TYPES[out.length % RECOMMENDATION_TYPES.length];
    out.push({
      id: `rec-${String(out.length + 1).padStart(2, '0')}`,
      type,
      unitId: unit.id,
      evidence: ['Composite signals reviewed by the analysis section'],
      confidence: 'Medium',
      agencies: ['DENR-PENRO Marinduque'],
      status: 'Suggested',
      updatedAt: daysAgo(40),
      title: `${type} — ${unit.name}`,
      rationale: 'Rule set fired on the unit signals for the latest assessment period.',
    });
  }
  return out;
};

export const RECOMMENDATIONS: Recommendation[] = buildRecommendations();

const approvedRecs = RECOMMENDATIONS.filter((r) => r.status === 'Approved').slice(0, 2);

const buildPlans = (): Plan[] => {
  const defs = [
    {
      name: 'Boac River upper catchment stabilisation',
      rec: approvedRecs[0] ?? RECOMMENDATIONS[0],
      status: 'Approved' as const,
      actions: [
        { id: 'a1', title: 'Validate erosion hot spots and confirm land tenure', agency: 'DENR-PENRO Marinduque', timeline: 'Months 1–3', budgetPhp: 480000 },
        { id: 'a2', title: 'Construct brush check dams and slope drains', agency: 'Municipal LGU · Boac', timeline: 'Months 4–10', budgetPhp: 4200000 },
        { id: 'a3', title: 'Assisted regeneration on 84 hectares of degraded slope', agency: 'DENR-PENRO Marinduque', timeline: 'Months 5–18', budgetPhp: 5100000 },
        { id: 'a4', title: 'Quarterly WSVI and spring-discharge monitoring', agency: 'Geospatial Unit', timeline: 'Months 3–24', budgetPhp: 760000 },
      ],
    },
    {
      name: 'Santa Cruz River riparian corridor restoration',
      rec: approvedRecs[1] ?? RECOMMENDATIONS[1],
      status: 'Approved' as const,
      actions: [
        { id: 'b1', title: 'Delineate the 20 m riparian corridor with the barangay', agency: 'Municipal LGU · Santa Cruz', timeline: 'Months 1–2', budgetPhp: 320000 },
        { id: 'b2', title: 'Plant 12,400 native seedlings along 7.8 km of bank', agency: 'People’s organization · Alobo', timeline: 'Months 3–14', budgetPhp: 2850000 },
        { id: 'b3', title: 'Fence and maintain demonstration plots', agency: 'DENR-PENRO Marinduque', timeline: 'Months 4–20', budgetPhp: 940000 },
      ],
    },
    {
      name: 'Torrijos slope stabilisation and spring protection',
      rec: RECOMMENDATIONS.find((r) => r.unitId === 'torrijos-river') ?? RECOMMENDATIONS[2],
      status: 'InReview' as const,
      actions: [
        { id: 'c1', title: 'Field validation of the Poctoy slope failure', agency: 'Field validation team', timeline: 'Month 1', budgetPhp: 180000 },
        { id: 'c2', title: 'Spring box rehabilitation at Sitio Balite', agency: 'Barangay water committee', timeline: 'Months 2–6', budgetPhp: 1250000 },
      ],
    },
    {
      name: 'Buenavista retention and dry-season storage scheme',
      rec: RECOMMENDATIONS.find((r) => r.unitId === 'buenavista-river') ?? RECOMMENDATIONS[3],
      status: 'Draft' as const,
      actions: [
        { id: 'd1', title: 'Geotechnical screening of three candidate storage sites', agency: 'NIA · Marinduque', timeline: 'Months 2–5', budgetPhp: 680000 },
        { id: 'd2', title: 'Community consultation on water allocation', agency: 'Municipal LGU · Buenavista', timeline: 'Months 3–6', budgetPhp: 210000 },
      ],
    },
  ];
  return defs.map((d, i) => {
    const budget = d.actions.reduce((a, b) => a + b.budgetPhp, 0);
    return {
      id: `plan-${i + 1}`,
      name: d.name,
      recommendationId: d.rec.id,
      unitId: d.rec.unitId,
      status: d.status,
      actions: d.actions,
      budgetPhp: budget,
      updatedAt: daysAgo(14 + i * 9),
    };
  });
};

export const PLANS: Plan[] = buildPlans();

const buildProjects = (): Project[] => {
  const defs = [
    {
      name: 'Boac River erosion control — phase 1',
      planId: 'plan-1',
      unitId: 'boac-river',
      municipalityId: 'boac',
      agencies: ['DENR-PENRO Marinduque', 'Municipal LGU · Boac', 'Barangay council · Tampus'],
      status: 'Ongoing' as const,
      startedDays: 212,
      budgetPhp: 10420000,
      milestones: [
        { title: 'Site validation and tenure confirmation', dueDays: 186, done: true },
        { title: 'Check dams on four gullies', dueDays: 92, done: true },
        { title: 'Assisted regeneration, 84 ha', dueDays: 34, done: false },
        { title: 'Year-one impact review', dueDays: 118, done: false },
      ],
    },
    {
      name: 'Pili Creek riparian buffer establishment',
      planId: 'plan-2',
      unitId: 'pili-creek',
      municipalityId: 'santa-cruz',
      agencies: ['DENR-PENRO Marinduque', 'Barangay council · Pili', 'Alobo farmers association'],
      status: 'Ongoing' as const,
      startedDays: 138,
      budgetPhp: 4110000,
      milestones: [
        { title: 'Corridor delineation', dueDays: 120, done: true },
        { title: 'Seedling nursery contract awarded', dueDays: 61, done: true },
        { title: 'Planting along 7.8 km', dueDays: -9, done: false },
        { title: 'Survival survey', dueDays: 86, done: false },
      ],
    },
    {
      name: 'Balanacan spring protection and source-area rehabilitation',
      planId: 'plan-2',
      unitId: 'balanacan-creek',
      municipalityId: 'mogpog',
      agencies: ['DENR-PENRO Marinduque', 'Barangay council · Balanacan'],
      status: 'Completed' as const,
      startedDays: 402,
      budgetPhp: 1980000,
      milestones: [
        { title: 'Spring box repair', dueDays: 300, done: true },
        { title: 'Fencing and source protection', dueDays: 220, done: true },
        { title: 'Handover to barangay water committee', dueDays: 150, done: true },
      ],
    },
    {
      name: 'Buenavista retention basin detailed design',
      planId: 'plan-1',
      unitId: 'buenavista-river',
      municipalityId: 'buenavista',
      agencies: ['NIA Marinduque', 'DENR-PENRO Marinduque', 'Municipal LGU · Buenavista'],
      status: 'Planned' as const,
      startedDays: 20,
      budgetPhp: 3680000,
      milestones: [
        { title: 'Geotechnical screening', dueDays: 45, done: true },
        { title: 'Hydrologic modelling', dueDays: 12, done: false },
        { title: 'Design review with NIA', dueDays: 96, done: false },
      ],
    },
    {
      name: 'Torrijos slope stabilisation works',
      planId: 'plan-2',
      unitId: 'torrijos-river',
      municipalityId: 'torrijos',
      agencies: ['DENR-PENRO Marinduque', 'Municipal LGU · Torrijos'],
      status: 'OnHold' as const,
      startedDays: 260,
      budgetPhp: 5270000,
      milestones: [
        { title: 'Access road improvement', dueDays: 170, done: true },
        { title: 'Bioengineering works', dueDays: -32, done: false },
        { title: 'Vegetative cover establishment', dueDays: 60, done: false },
      ],
    },
  ];
  return defs.map((d, i) => {
    const baselineComp = COMPONENTS_BY_UNIT[d.unitId].find((c) => c.month === MONTHS[MONTHS.length - 14])!;
    const baseline = computeWsvi(baselineComp, DEFAULT_WEIGHTS);
    const basePoint = INDICATORS_BY_UNIT[d.unitId].find((p) => p.month === MONTHS[MONTHS.length - 14])!;
    return {
      id: `proj-${i + 1}`,
      name: d.name,
      planId: d.planId,
      unitId: d.unitId,
      municipalityId: d.municipalityId,
      agencies: d.agencies,
      status: d.status,
      milestones: d.milestones.map((m, mi) => ({
        id: `m-${i + 1}-${mi + 1}`,
        title: m.title,
        due: daysAgo(-m.dueDays, 12, 0),
        done: m.done,
      })),
      baseline: {
        wsvi: baseline.score,
        ndvi: basePoint.ndvi,
        soilMoisture: basePoint.soilMoisture,
        rainfallMm: basePoint.rainfallMm,
      },
      startedAt: daysAgo(d.startedDays),
      budgetPhp: d.budgetPhp,
    };
  });
};

export const PROJECTS: Project[] = buildProjects();

const VALIDATION_DEFS = [
  { targetId: 'rec-01', targetType: 'recommendation' as const, outcome: 'Supports' as const, offset: 12, followUp: false, notes: 'Gully headcut confirmed at the mapped location. Brush check dams feasible with hand labour and local materials. Land is within the timberland boundary.' },
  { targetId: 'rec-02', targetType: 'recommendation' as const, outcome: 'Partly' as const, offset: 15, followUp: true, notes: 'Riparian planting is feasible on the left bank only. The right bank is under a pending land claim, so the corridor needs re-survey before planting.' },
  { targetId: 'site-03', targetType: 'site' as const, outcome: 'Supports' as const, offset: 18, followUp: false, notes: 'Upper catchment is degraded grassland with active sheet erosion. Community supports assisted regeneration.' },
  { targetId: 'rec-06', targetType: 'recommendation' as const, outcome: 'Supports' as const, offset: 21, followUp: false, notes: 'Retention area confirmed behind the barangay road. Soil is clay loam with a shallow impermeable layer at 1.8 m.' },
  { targetId: 'rec-08', targetType: 'recommendation' as const, outcome: 'DoesNotSupport' as const, offset: 24, followUp: false, notes: 'Reported spring drying could not be reproduced. Flow measured at 0.6 L/s during the visit and residents confirmed year-round flow.' },
  { targetId: 'site-10', targetType: 'site' as const, outcome: 'Partly' as const, offset: 27, followUp: true, notes: 'Slope failure is older than reported and appears stable. Access for heavy equipment is limited; bioengineering is the realistic option.' },
  { targetId: 'rec-12', targetType: 'recommendation' as const, outcome: 'Supports' as const, offset: 31, followUp: false, notes: 'Cropland deficit confirmed. Farmers already practice alternate wetting and drying; advisory should focus on timing and variety selection.' },
  { targetId: 'site-12', targetType: 'site' as const, outcome: 'Supports' as const, offset: 36, followUp: true, notes: 'Candidate basin has adequate catchment area. Geotechnical investigation required before any design commitment.' },
];

const CHECKLIST = {
  access: true,
  conditionMatches: true,
  communityConfirm: true,
  safety: true,
};

export const VALIDATIONS: FieldValidation[] = VALIDATION_DEFS.map((v, i) => ({
  id: `val-${String(i + 1).padStart(2, '0')}`,
  targetId: v.targetId,
  targetType: v.targetType,
  validatorId: i % 2 === 0 ? 'u-validator' : 'u-project-2',
  visitDate: daysAgo(v.offset, 8, 30),
  checklist: { ...CHECKLIST, conditionMatches: v.outcome !== 'DoesNotSupport' },
  outcome: v.outcome,
  notes: v.notes,
  followUp: v.followUp,
}));

const REPORT_DEFS = [
  { kind: 'technical' as const, scope: 'watershed' as const, unitIds: ['boac-river'], name: 'Boac River', status: 'Published' as const, offset: 6, confidence: 'High' as const },
  { kind: 'technical' as const, scope: 'watershed' as const, unitIds: ['santa-cruz-river'], name: 'Santa Cruz River', status: 'Published' as const, offset: 9, confidence: 'High' as const },
  { kind: 'brief' as const, scope: 'municipality' as const, unitIds: ['torrijos-river'], name: 'Torrijos', status: 'Published' as const, offset: 13, confidence: 'Medium' as const },
  { kind: 'technical' as const, scope: 'municipality' as const, unitIds: ['gasan-river', 'tiguion-river'], name: 'Gasan', status: 'InReview' as const, offset: 4, confidence: 'Medium' as const },
  { kind: 'brief' as const, scope: 'municipality' as const, unitIds: ['buenavista-river'], name: 'Buenavista', status: 'InReview' as const, offset: 2, confidence: 'Medium' as const },
  { kind: 'plan' as const, scope: 'watershed' as const, unitIds: ['mogpog-river', 'balanacan-creek'], name: 'Mogpog River', status: 'InReview' as const, offset: 1, confidence: 'Medium' as const },
];

export const REPORTS: Report[] = REPORT_DEFS.map((d, i) => {
  const recs = RECOMMENDATIONS.filter((r) => d.unitIds.includes(r.unitId)).length;
  const sites = PRIORITY_SITES.filter((s) => d.unitIds.includes(s.unitId)).length;
  const facts = factsForUnits(d.unitIds, { recommendations: recs, sites });
  facts.scopeName = d.name;
  const types = topRecommendationTypes(d.unitIds);
  const period = quarterPeriod();
  return {
    id: `rpt-${i + 1}`,
    kind: d.kind,
    type: d.kind === 'technical' ? 'Technical assessment' : d.kind === 'brief' ? 'Area brief' : 'Intervention plan',
    scope: d.scope,
    scopeName: d.name,
    period,
    language: 'en',
    status: d.status,
    sections: buildReportSections({
      kind: d.kind,
      scopeName: d.name,
      scopeLabel: `${d.name}${d.scope === 'municipality' ? ' municipality' : ' sub-watershed'}`,
      period,
      language: 'en',
      facts,
      confidence: d.confidence,
      types,
    }),
    sectionsTl: buildReportSections({
      kind: d.kind,
      scopeName: d.name,
      scopeLabel: `${d.name}${d.scope === 'municipality' ? ' municipality' : ' sub-watershed'}`,
      period,
      language: 'tl',
      facts,
      confidence: d.confidence,
      types,
    }),
    generatedAt: daysAgo(d.offset, 14, 5),
    authorId: i % 2 === 0 ? 'u-analyst' : 'u-gis',
    confidence: d.confidence,
    facts,
  };
});

const ADVISORY_DEFS = [
  {
    audience: 'Farmers',
    municipalityIds: ['boac', 'mogpog'],
    publishedAt: daysAgo(2, 6, 40),
    title: 'Delay transplanting until the first sustained rain',
    titleTl: 'Ipagpaliban ang pagtatanim hanggang sa unang tuloy-tuloy na ulan',
    body: 'Soil moisture in the lower Boac and Mogpog paddies remains below the transplanting threshold. Wait for at least 40 mm over three consecutive days before moving seedlings, and hold nursery stock in shaded beds with reduced watering. Fields that already received the first irrigation should be drained and re-flooded only after the rain. Report unusually dry paddies to the Municipal Agriculture Office for the water-deficit list.',
    bodyTl: 'Mababa pa rin ang soil moisture sa mga palayan sa ibabang Boac at Mogpog. Hintayin ang hindi bababa sa 40 mm na ulan sa loob ng tatlong sunod-sunod na araw bago ilipat ang punla, at itago ang punla sa lilim na may kaunting pagdidilig. Ang mga bukid na nauna nang nadiligan ay patuyuin muna at muling diligan pagkatapos ng ulan. Iulat sa Municipal Agriculture Office ang mga palayang tuyong-tuyo para sa listahan ng kakulangan sa tubig.',
  },
  {
    audience: 'DA and LGU',
    municipalityIds: ['boac', 'mogpog', 'santa-cruz', 'gasan', 'torrijos', 'buenavista'],
    publishedAt: daysAgo(5, 8, 10),
    title: 'Suitable areas and risk zones for the dry-season cropping window',
    titleTl: 'Angkop na lugar at risk zone para sa taniman ng dry season',
    body: 'Sub-watershed screening places the lower reaches of Santa Cruz River and the Buenavista retention area in the suitable band for early dry-season cropping, provided irrigation is scheduled. The upper Boac and Torrijos catchments are in the risk band: rainfall deficit is already below the seasonal normal and vulnerable slopes are losing cover. Prioritise water delivery to the barangays listed in the exposure table and hold planting in the red zones until the February outlook is issued.',
    bodyTl: 'Sa screening ng sub-watershed, ang ibabang bahagi ng Santa Cruz River at ang Buenavista retention area ang angkop para sa maagang taniman ng dry season, kung naka-iskedyul ang irigasyon. Ang itaas na Boac at Torrijos catchment ay nasa risk band: mas mababa na sa normal ang ulan at nawawalan ng takip ang mga slope. Unahin ang paghahatid ng tubig sa mga barangay sa exposure table at ipagpaliban ang pagtatanim sa red zones hanggang mailabas ang February outlook.',
  },
  {
    audience: 'Fisherfolk',
    municipalityIds: ['torrijos', 'buenavista', 'gasan'],
    publishedAt: daysAgo(1, 5, 20),
    title: 'Sea conditions and a reduced early-morning catch window',
    titleTl: 'Kalagayan ng dagat at pinaikling catch window sa madaling araw',
    body: 'Swell from the east-northeast is expected at 1.2 to 1.8 m through the week, with short choppy periods near Poctoy and Tigwi. Small boats should limit trips to the window between 4 and 7 in the morning and stay within 3 km of the coast. Turbidity near the Balanacan and Gasan river mouths will reduce visibility for hook-and-line fishing after heavy rain. Suspend trips when a gale warning is raised.',
    bodyTl: 'Inaasahan ang alon mula silangan-hilagang-silangan na 1.2 hanggang 1.8 m sa buong linggo, may maikling choppy period malapit sa Poctoy at Tigwi. Limitahan ng maliliit na bangka ang biyahe sa pagitan ng 4 at 7 ng umaga at manatili sa loob ng 3 km mula sa baybayin. Bababa ang visibility para sa hook-and-line fishing malapit sa bukana ng Balanacan at Gasan pagkatapos ng malakas na ulan. Itigil ang biyahe kapag may gale warning.',
  },
  {
    audience: 'Reforestation teams',
    municipalityIds: ['santa-cruz', 'boac'],
    publishedAt: daysAgo(7, 7, 0),
    title: 'Planting windows and survival risk on upper slopes',
    titleTl: 'Planting window at panganib sa survival sa itaas na slope',
    body: 'Upper-slope sites in Santa Cruz and Boac have enough residual moisture for planting from the third week of the month, but exposed grassland plots carry a high survival risk. Use native species with a 60% nurse-crop mix, plant on the contour, and schedule watering for the first three weeks. Hold planting on slopes above 35% until the erosion-control works are in place. Record survival by plot every quarter.',
    bodyTl: 'Ang mga site sa itaas na slope ng Santa Cruz at Boac ay may sapat na natitirang halumigmig para sa pagtatanim mula sa ikatlong linggo ng buwan, ngunit mataas ang survival risk sa mga bukas na grassland. Gumamit ng katutubong species na may 60% nurse-crop mix, itanim sa contour, at iiskedyul ang pagdidilig sa unang tatlong linggo. Ipagpaliban ang pagtatanim sa slope na higit sa 35% hanggang matapos ang erosion-control works. Itala ang survival kada plot kada quarter.',
  },
  {
    audience: 'NGOs',
    municipalityIds: ['boac', 'mogpog', 'santa-cruz', 'gasan', 'torrijos', 'buenavista'],
    publishedAt: daysAgo(11, 9, 30),
    title: 'Shareable priority site list for watershed rehabilitation',
    titleTl: 'Listahan ng priority site para sa rehabilitasyon ng watershed',
    body: 'Fifteen priority sites are available for partnership, with the score breakdown, exposed population and recommended intervention for each. Sites in Boac River, Santa Cruz River and Torrijos River carry the highest combined vulnerability and feasibility. Partners should coordinate with the PENRO before community engagement and use the published boundary files rather than redrawn maps. Field validation status is shown for each site.',
    bodyTl: 'May labinlimang priority site na bukas para sa partnership, kasama ang score breakdown, exposed population at inirerekomendang interbensyon para sa bawat isa. Ang mga site sa Boac River, Santa Cruz River at Torrijos River ang pinakamataas ang kombinasyon ng kahinaan at feasibility. Makipag-ugnayan sa PENRO bago ang community engagement at gamitin ang published boundary files sa halip na gumuhit ng bagong mapa. Nakalagay ang field validation status ng bawat site.',
  },
  {
    audience: 'Farmers',
    municipalityIds: ['santa-cruz'],
    publishedAt: daysAgo(16, 6, 15),
    title: 'Soil moisture outlook for the May planting',
    titleTl: 'Outlook ng soil moisture para sa pagtatanim sa Mayo',
    body: 'Soil moisture in the Santa Cruz River units is expected to stay below the five-year median through May. Farmers with access to the communal irrigation system should plant short-duration varieties and stagger transplanting by two weeks per block. Rainfed plots in Alobo and Masaguisi should consider a catch crop instead of rice. Record actual planting dates so the advisory can be adjusted next season.',
    bodyTl: 'Inaasahang mananatiling mas mababa sa five-year median ang soil moisture sa mga yunit ng Santa Cruz River hanggang Mayo. Ang mga magsasakang may access sa communal irrigation system ay dapat magtanim ng short-duration varieties at i-stagger ang pagtatanim ng dalawang linggo kada block. Ang rainfed plots sa Alobo at Masaguisi ay dapat mag-isip ng catch crop sa halip na palay. Itala ang aktwal na petsa ng pagtatanim para maiayos ang advisory sa susunod na season.',
  },
  {
    audience: 'DA and LGU',
    municipalityIds: ['buenavista'],
    publishedAt: daysAgo(20, 10, 45),
    title: 'Irrigation scheduling for the Sihi canal',
    titleTl: 'Iskedyul ng irigasyon para sa Sihi canal',
    body: 'Canal losses between the intake and Sihi are estimated at 28% because of unlined sections and unauthorised withdrawals. Rotate delivery by barangay in three-day blocks and publish the schedule at the barangay hall. Repair the two worst seepage sections before the next cropping cycle. The retention basin design under study would reduce dry-season shortfall but is not a substitute for canal repair.',
    bodyTl: 'Tinatayang 28% ang nawawalang tubig sa canal sa pagitan ng intake at Sihi dahil sa unlined sections at hindi awtorisadong pagkuha. Paikutin ang paghahatid kada barangay sa tatlong araw na block at ipaskil ang iskedyul sa barangay hall. Ayusin ang dalawang pinakamalubhang seepage section bago ang susunod na cropping cycle. Mababawasan ng retention basin design na pinag-aaralan ang kakulangan sa dry season pero hindi ito kapalit ng pagkukumpuni ng canal.',
  },
  {
    audience: 'Fisherfolk',
    municipalityIds: ['mogpog'],
    publishedAt: undefined,
    title: 'Balanacan Cove turbidity advisory',
    titleTl: 'Advisory sa kalinawan ng tubig sa Balanacan Cove',
    body: 'Turbidity in Balanacan Cove has been above the 20 NTU guide level for five days following upstream earthworks. Fishing with nets near the river mouth is not advised until the water clears. Report unusual discolouration and fish kills to the Municipal Agriculture Office. The advisory will be published once the turbidity reading returns below the guide level for two consecutive days.',
    bodyTl: 'Ang turbidity sa Balanacan Cove ay lampas sa 20 NTU guide level sa loob ng limang araw kasunod ng earthworks sa itaas na bahagi. Hindi ipinapayo ang pangingisda gamit ang lambat malapit sa bukana ng ilog hanggang luminaw ang tubig. Iulat sa Municipal Agriculture Office ang kakaibang kulay ng tubig at pagkamatay ng isda. Ilalabas ang advisory kapag bumaba ang turbidity sa ilalim ng guide level nang dalawang sunod na araw.',
  },
];

export const ADVISORIES: Advisory[] = ADVISORY_DEFS.map((a, i) => ({
  id: `adv-${i + 1}`,
  audience: a.audience,
  municipalityIds: a.municipalityIds,
  title: a.title,
  body: a.body,
  titleTl: a.titleTl,
  bodyTl: a.bodyTl,
  publishedAt: a.publishedAt,
  language: 'en',
}));

export const SENSORS: SensorStation[] = [
  { id: 'stn-01', name: 'Boac River at Poblacion', municipalityId: 'boac', unitId: 'boac-river', position: [13.4472, 121.8402], type: 'water', status: 'Online', battery: 86, signal: 4, lastSeenMinutes: 3 },
  { id: 'stn-02', name: 'Mogpog rain gauge at Balanacan', municipalityId: 'mogpog', unitId: 'balanacan-creek', position: [13.5084, 121.9048], type: 'rain', status: 'Online', battery: 72, signal: 3, lastSeenMinutes: 9 },
  { id: 'stn-03', name: 'Santa Cruz soil station at Alobo', municipalityId: 'santa-cruz', unitId: 'santa-cruz-river', position: [13.4212, 122.0124], type: 'soil', status: 'Online', battery: 64, signal: 3, lastSeenMinutes: 14 },
  { id: 'stn-04', name: 'Gasan River at Callibago', municipalityId: 'gasan', unitId: 'gasan-river', position: [13.3312, 121.8742], type: 'water', status: 'Online', battery: 91, signal: 4, lastSeenMinutes: 5 },
  { id: 'stn-05', name: 'Torrijos River at Poctoy', municipalityId: 'torrijos', unitId: 'torrijos-river', position: [13.3374, 122.1178], type: 'water', status: 'Offline', battery: 12, signal: 1, lastSeenMinutes: 2960 },
  { id: 'stn-06', name: 'Buenavista soil station at Sihi', municipalityId: 'buenavista', unitId: 'buenavista-river', position: [13.2634, 121.9721], type: 'soil', status: 'Online', battery: 78, signal: 4, lastSeenMinutes: 8 },
];

export const DATA_SOURCES: DataSource[] = [
  { id: 'ds-01', name: 'Sentinel-2 L2A indices', layer: 'Vegetation, soil exposure, burned area, cropland', source: 'Copernicus / ESA', cadence: 'Monthly composite', lastUpdate: daysAgo(1, 4, 10), licence: 'Copernicus open data', status: 'Operational' },
  { id: 'ds-02', name: 'Surface water extent', layer: 'Surface water', source: 'Sentinel-2 MNDWI · JRC Global Surface Water', cadence: 'Monthly', lastUpdate: daysAgo(1, 4, 20), licence: 'Copernicus open data; JRC open data', status: 'Operational' },
  { id: 'ds-03', name: 'CHIRPS rainfall', layer: 'Rainfall', source: 'UCSB CHIRPS v2.0', cadence: 'Daily', lastUpdate: hoursAgo(6), licence: 'Public domain, CC0', status: 'Operational' },
  { id: 'ds-04', name: 'Open-Meteo forecast', layer: 'Weather, temperature, rainfall, air quality', source: 'Open-Meteo', cadence: 'Hourly', lastUpdate: hoursAgo(1), licence: 'CC BY 4.0', status: 'Operational' },
  { id: 'ds-05', name: 'ERA5-Land reanalysis', layer: 'Temperature, soil moisture', source: 'Copernicus Climate Change Service', cadence: 'Daily', lastUpdate: hoursAgo(9), licence: 'Copernicus licence', status: 'Operational' },
  { id: 'ds-06', name: 'Copernicus DEM', layer: 'Terrain, slope, flow accumulation', source: 'Copernicus DEM GLO-30', cadence: 'Static', lastUpdate: daysAgo(380, 3, 0), licence: 'Copernicus open data', status: 'Operational' },
  { id: 'ds-07', name: 'SoilGrids', layer: 'Soil properties, permeability', source: 'ISRIC SoilGrids', cadence: 'Static', lastUpdate: daysAgo(420, 3, 0), licence: 'CC BY 4.0', status: 'Operational' },
  { id: 'ds-08', name: 'ESA WorldCover', layer: 'Land cover', source: 'ESA WorldCover 2021', cadence: 'Annual', lastUpdate: daysAgo(210, 3, 0), licence: 'CC BY 4.0', status: 'Operational' },
  { id: 'ds-09', name: 'PSA barangay boundaries', layer: 'Communities, administrative boundaries', source: 'Philippine Statistics Authority', cadence: 'Annual', lastUpdate: daysAgo(300, 3, 0), licence: 'Government open data', status: 'Operational' },
  { id: 'ds-10', name: 'WorldPop gridded population', layer: 'Exposed population', source: 'WorldPop', cadence: 'Annual', lastUpdate: daysAgo(280, 3, 0), licence: 'CC BY 4.0', status: 'Operational' },
  { id: 'ds-11', name: 'NOAA Oceanic Niño Index', layer: 'El Niño signal, drought outlook', source: 'NOAA Climate Prediction Center', cadence: 'Monthly', lastUpdate: daysAgo(3, 5, 0), licence: 'Public domain', status: 'Operational' },
  { id: 'ds-12', name: 'Provincial sensor network', layer: 'Ground stations', source: 'PENRO Marinduque automatic stations', cadence: 'Every 15 minutes', lastUpdate: hoursAgo(1), licence: 'Government data', status: 'Degraded' },
  { id: 'ds-13', name: 'Open-Meteo Marine', layer: 'Coastal environment, sea conditions', source: 'Open-Meteo Marine', cadence: 'Hourly', lastUpdate: hoursAgo(2), licence: 'CC BY 4.0', status: 'Operational' },
];

const AUDIT_ACTORS = ['u-admin', 'u-analyst', 'u-gis', 'u-validator', 'u-project', 'u-project-2'];

const AUDIT_ACTIONS: { action: string; target: string }[] = [
  { action: 'Signed in', target: 'Session' },
  { action: 'Reviewed recommendation', target: 'Erosion control and slope stabilisation — Boac River' },
  { action: 'Approved recommendation', target: 'Water-retention structures — Santa Cruz River' },
  { action: 'Generated report', target: 'Technical assessment — Boac River' },
  { action: 'Published advisory', target: 'Delay transplanting until the first sustained rain' },
  { action: 'Created plan', target: 'Boac River upper catchment stabilisation' },
  { action: 'Updated project milestone', target: 'Check dams on four gullies' },
  { action: 'Recorded field validation', target: 'val-01 · rec-01' },
  { action: 'Exported CSV', target: 'Priority sites, 15 rows' },
  { action: 'Updated weight set', target: 'Drought response' },
  { action: 'Updated account permissions', target: 'aileen.fabregas@denr.gov.ph' },
  { action: 'Changed data source cadence', target: 'Provincial sensor network' },
  { action: 'Acknowledged anomaly', target: 'boac-river · NDMI · decline' },
  { action: 'Published report', target: 'Area brief — Torrijos' },
];

const buildAudit = (): AuditEntry[] => {
  const entries: AuditEntry[] = [];
  for (let i = 0; i < 72; i += 1) {
    const a = AUDIT_ACTIONS[i % AUDIT_ACTIONS.length];
    entries.push({
      id: `aud-${String(i + 1).padStart(3, '0')}`,
      actorId: AUDIT_ACTORS[(i * 3 + 1) % AUDIT_ACTORS.length],
      action: a.action,
      target: a.target,
      at: daysAgo(i, 8 + (i % 9), (i * 11) % 60),
    });
  }
  return entries;
};

export const AUDIT: AuditEntry[] = buildAudit();

const buildNotifications = (): Notification[] => {
  const notes: Notification[] = [];
  const add = (userId: string, title: string, body: string, days: number, href?: string) => {
    notes.push({
      id: `ntf-${notes.length + 1}`,
      userId,
      title,
      body,
      at: daysAgo(days, 7, 30),
      read: days > 4,
      href,
    });
  };
  add('u-analyst', 'New field validation recorded', 'Rodel B. Manguera submitted a validation supporting rec-01.', 1, '/app/validations');
  add('u-analyst', 'Report ready for review', 'Technical assessment — Gasan is in review and needs a section check.', 4, '/app/reports');
  add('u-project', 'Milestone overdue', 'Planting along 7.8 km in Pili Creek is past its due date.', 2, '/app/projects');
  add('u-admin', 'Seeded catalogue updated', 'Copernicus DEM metadata was refreshed from the source catalogue.', 7, '/admin/data-sources');
  return notes;
};

export const NOTIFICATIONS: Notification[] = buildNotifications();

export const INITIAL_STORE: Store = {
  version: 8,
  validations: VALIDATIONS,
  reports: REPORTS,
  plans: PLANS,
  projects: PROJECTS,
  recommendations: RECOMMENDATIONS,
  advisories: ADVISORIES,
  audit: AUDIT,
  users: USERS,
  notifications: NOTIFICATIONS,
  acknowledgedAnomalies: [],
  weights: { activeSetId: 'default', sets: WEIGHT_SETS },
  dataSources: DATA_SOURCES,
};

export const UNIT_NAMES = Object.fromEntries(UNITS.map((u) => [u.id, u.name]));
export const MUNICIPALITY_NAMES = Object.fromEntries(MUNICIPALITIES.map((m) => [m.id, m.name]));
export const ZONE_LIST = ZONES;
export const LATEST_MONTH_KEY = LATEST_MONTH;
