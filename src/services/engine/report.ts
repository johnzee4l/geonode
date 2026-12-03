import type {
  Confidence,
  DriverKey,
  Language,
  ReportFacts,
  ReportSection,
  WsviClass,
} from '@/types/domain';
import { BARANGAYS, UNITS, UNIT_PROFILES } from '@/data/seed/geo';
import { COMPONENTS_BY_UNIT, INDICATORS_BY_UNIT, LATEST_MONTH, MONTHS } from '@/data/seed/series';
import { computeAnomalies } from './anomalies';
import { DEFAULT_WEIGHTS, DRIVER_SHORT, computeWsvi } from './wsvi';
import { linearTrend } from './outlook';

// Report prose is written for a reader who is not a specialist: short sentences,
// everyday words, and the plain meaning of every number. The underlying figures
// are unchanged; only the wording is.

const CLASS_PLAIN: Record<WsviClass, { en: string; tl: string }> = {
  Low: { en: 'low', tl: 'mababa' },
  Moderate: { en: 'moderate', tl: 'katamtaman' },
  High: { en: 'high', tl: 'mataas' },
  Critical: { en: 'critical', tl: 'kritikal' },
};

const TREND_PLAIN: Record<ReportFacts['trend'], { en: string; tl: string }> = {
  rising: { en: 'still getting worse', tl: 'lumalala pa' },
  stable: { en: 'holding steady', tl: 'halos hindi nagbabago' },
  declining: { en: 'slowly improving', tl: 'unti-unting gumaganda' },
};

const DRIVER_PLAIN: Record<DriverKey, { en: string; tl: string }> = {
  spi3: { en: 'less rain than usual', tl: 'kulang ang ulan kaysa dati' },
  ndmiAnomaly: { en: 'dry land and stressed plants', tl: 'tuyo ang lupa at stressed ang pananim' },
  waterDecline: { en: 'shrinking water sources', tl: 'kumikipot ang pinagmumulan ng tubig' },
  erosion: { en: 'soil washing away', tl: 'natatangay ang lupa' },
  canopyLoss: { en: 'loss of tree cover', tl: 'kabawasan ng puno' },
  bareSoil: { en: 'bare, exposed soil', tl: 'hubad at walang takip na lupa' },
  population: { en: 'more people sharing the same water', tl: 'dumaraming tao sa iisang tubig' },
  cropland: { en: 'more farmland using the same water', tl: 'lumalaking taniman sa iisang tubig' },
  adaptiveGap: { en: 'few systems in place to cope', tl: 'kakaunti ang sistemang pantugon' },
};

const ACTION_PLAIN: Record<string, { en: string; tl: string }> = {
  'erosion control': { en: 'stopping soil from washing away', tl: 'pagsugpo sa pagtangay ng lupa' },
  reforestation: { en: 'replanting trees', tl: 'muling pagtatanim ng puno' },
  'water retention': { en: 'small water storage', tl: 'maliit na imbakan ng tubig' },
  'irrigation advisory': { en: 'farm and irrigation advice', tl: 'payo sa pananim at irigasyon' },
};

const CONFIDENCE_PLAIN: Record<Confidence, { en: string; tl: string }> = {
  High: { en: 'high', tl: 'mataas' },
  Medium: { en: 'medium', tl: 'katamtaman' },
  Low: { en: 'low', tl: 'mababa' },
};

const listWords = (words: string[], en: boolean) =>
  words.length === 0
    ? ''
    : words.length === 1
      ? words[0]
      : `${words.slice(0, -1).join(', ')} ${en ? 'and' : 'at'} ${words[words.length - 1]}`;

const countWord = (count: number, word: string, en: boolean) =>
  en ? `${count} ${word}${count === 1 ? '' : 's'}` : `${count} ${word}`;

const monthLabel = (month: string) => {
  const [year, number] = month.split('-').map(Number);
  return new Date(year, number - 1, 1).toLocaleDateString('en-PH', {
    month: 'short',
    year: 'numeric',
  });
};

export function factsForUnits(
  unitIds: string[],
  extra: { recommendations: number; sites: number }
): ReportFacts {
  const latestResults = unitIds.map((id) => {
    const components = COMPONENTS_BY_UNIT[id].find((c) => c.month === LATEST_MONTH)!;
    return computeWsvi(components, DEFAULT_WEIGHTS);
  });
  const meanScore = Math.round(
    (latestResults.reduce((a, b) => a + b.score, 0) / latestResults.length) * 10
  ) / 10;
  let peakScore = 0;
  let peakMonth = LATEST_MONTH;
  const monthlyMeans: number[] = [];
  MONTHS.slice(-12).forEach((month) => {
    const scores = unitIds.map((id) => {
      const comp = COMPONENTS_BY_UNIT[id].find((c) => c.month === month)!;
      return computeWsvi(comp, DEFAULT_WEIGHTS).score;
    });
    const m = scores.reduce((a, b) => a + b, 0) / scores.length;
    monthlyMeans.push(m);
    scores.forEach((score) => {
      if (score > peakScore) {
        peakScore = score;
        peakMonth = month;
      }
    });
  });
  const highCritical = latestResults.filter((r) => r.score >= 50).length;
  const municipalities = new Set<string>();
  unitIds.forEach((id) => {
    UNITS.find((u) => u.id === id)?.municipalityIds.forEach((m) => municipalities.add(m));
  });
  const barangays = BARANGAYS.filter((b) => municipalities.has(b.municipalityId));
  const population = barangays.reduce((a, b) => a + b.population, 0);
  const croplandHa = barangays.reduce((a, b) => a + b.croplandHa, 0);
  const driverTotals: Record<string, number> = {};
  latestResults.forEach((r) =>
    r.drivers.forEach((d) => {
      driverTotals[d.key] = (driverTotals[d.key] ?? 0) + d.contribution;
    })
  );
  const topDriverKeys = Object.entries(driverTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([key]) => key as DriverKey);
  const trend = linearTrend(monthlyMeans).direction;
  const anomalyCount = computeAnomalies(
    unitIds.flatMap((id) => INDICATORS_BY_UNIT[id])
  ).filter((a) => a.period >= MONTHS[MONTHS.length - 6]).length;
  const latestRain = unitIds.reduce((acc, id) => {
    const pts = INDICATORS_BY_UNIT[id].slice(-3);
    return acc + pts.reduce((a, b) => a + b.rainfallMm, 0);
  }, 0) / unitIds.length;
  return {
    scopeName: '',
    meanScore,
    peakScore: Math.round(peakScore * 10) / 10,
    peakMonth,
    criticalShare: Math.round((highCritical / latestResults.length) * 100),
    population,
    croplandHa,
    topDrivers: topDriverKeys.map((key) => DRIVER_SHORT[key]),
    topDriverKeys,
    recommendations: extra.recommendations,
    sites: extra.sites,
    trend,
    rainfallMm: Math.round(latestRain),
    anomalyCount,
    unitCount: unitIds.length,
  };
}

export function topRecommendationTypes(unitIds: string[], limit = 3) {
  const seen: string[] = [];
  unitIds.forEach((id) => {
    const profile = UNIT_PROFILES[id];
    if (!profile) return;
    if (profile.erosionRisk >= 0.6 && !seen.includes('erosion control')) seen.push('erosion control');
    if (profile.rechargePotential >= 0.55 && !seen.includes('reforestation')) seen.push('reforestation');
    if (profile.retentionPotential >= 0.55 && !seen.includes('water retention')) seen.push('water retention');
    if (profile.croplandShare >= 0.45 && !seen.includes('irrigation advisory')) seen.push('irrigation advisory');
  });
  return seen.slice(0, limit);
}

interface SectionInput {
  kind: 'technical' | 'brief' | 'plan';
  scopeName: string;
  scopeLabel: string;
  period: string;
  language: Language;
  facts: ReportFacts;
  confidence: Confidence;
  types: string[];
}

export function buildReportSections(input: SectionInput): ReportSection[] {
  const { kind, scopeName, scopeLabel, period, language, facts, confidence, types } = input;
  const en = language === 'en';
  const classWord = en
    ? CLASS_PLAIN[computeClassLabel(facts.meanScore)].en
    : CLASS_PLAIN[computeClassLabel(facts.meanScore)].tl;
  const trendWord = en ? TREND_PLAIN[facts.trend].en : TREND_PLAIN[facts.trend].tl;
  const confidenceWord = en ? CONFIDENCE_PLAIN[confidence].en : CONFIDENCE_PLAIN[confidence].tl;
  const driverKeys = facts.topDriverKeys ?? [];
  const drivers = driverKeys.length
    ? listWords(
        driverKeys.map((key) => (en ? DRIVER_PLAIN[key].en : DRIVER_PLAIN[key].tl)),
        en
      )
    : listWords(facts.topDrivers, en);
  const actionWords = types.map((type) => ACTION_PLAIN[type] ?? { en: type, tl: type });
  const actions = actionWords.length
    ? listWords(
        actionWords.map((word) => (en ? word.en : word.tl)),
        en
      )
    : en
      ? 'protecting the watershed and planning water storage'
      : 'pangangalaga sa watershed at pagpaplano ng imbakan ng tubig';
  const unitWord = en
    ? `${facts.unitCount} watershed ${facts.unitCount === 1 ? 'area' : 'areas'}`
    : `${facts.unitCount} watershed area`;
  const people = facts.population.toLocaleString('en-PH');
  const cropland = facts.croplandHa.toLocaleString('en-PH');

  if (kind === 'brief') {
    return en
      ? [
          {
            title: 'Where things stand',
            body: `${scopeLabel} scores ${facts.meanScore} out of 100 on water security for ${period} — ${classWord} risk, and a higher score means the area is more at risk. About ${facts.criticalShare}% of the area is already at high or critical risk, and the trend over the past year is ${trendWord}.`,
          },
          {
            title: 'What changed',
            body: `Rain over the last three months averaged ${facts.rainfallMm} mm, and ${countWord(facts.anomalyCount, 'warning sign', en)} appeared in the last six months. The main reasons are ${drivers}. ${countWord(facts.sites, 'site', en)} to check first, and ${countWord(facts.recommendations, 'action', en)} already on record.`,
          },
          {
            title: 'Who is affected',
            body: `About ${people} people and ${cropland} hectares of farmland are inside the affected areas. Most households rely on springs and shallow wells, which drop quickly when rain is short.`,
          },
          {
            title: 'What to do next',
            body: `Start with ${actions}. A DENR field check should confirm access and land ownership before any design work. Our confidence in this brief is ${confidenceWord}.`,
          },
        ]
      : [
          {
            title: 'Ang kalagayan ngayon',
            body: `${scopeName} ay may iskor na ${facts.meanScore} sa 100 para sa seguridad ng tubig sa ${period} — ${classWord} ang panganib, at mas mataas ang iskor, mas nanganganib ang lugar. Nasa mataas o kritikal na panganib na ang ${facts.criticalShare}% ng lugar, at ${trendWord} ang takbo sa nakaraang taon.`,
          },
          {
            title: 'Ano ang nagbago',
            body: `${facts.rainfallMm} mm ang karaniwang ulan sa huling tatlong buwan, at may ${facts.anomalyCount} babala sa nakalipas na anim na buwan. Ang pangunahing dahilan ay ${drivers}. May ${facts.sites} pook na dapat unahing tingnan at ${facts.recommendations} aksyon na naitala.`,
          },
          {
            title: 'Sino ang apektado',
            body: `Tinatayang ${people} katao at ${cropland} ektarya ng taniman ang nasa loob ng apektadong lugar. Karamihan sa mga pamilya ay umaasa sa bukal at mababaw na balon, na mabilis matuyo kapag kulang ang ulan.`,
          },
          {
            title: 'Ano ang susunod na gawin',
            body: `Simulan sa ${actions}. Kailangan kumpirmahin ng pagbisita ng DENR sa pook ang daan at kung kanino ang lupa bago ang disenyo. ${confidenceWord} ang kumpiyansa sa buod na ito.`,
          },
        ];
  }

  if (kind === 'plan') {
    return en
      ? [
          {
            title: 'What this plan is for',
            body: `Keep ${scopeName} safer for water: protect the areas that feed springs and rivers, hold soil in place on eroded slopes, and keep water available through the dry season. The area now scores ${facts.meanScore} out of 100 — ${classWord} risk.`,
          },
          {
            title: 'Where it applies',
            body: `The plan covers ${unitWord} and ${countWord(facts.sites, 'site', en)} to check first. About ${people} people and ${cropland} hectares of farmland are inside the area.`,
          },
          {
            title: 'What we will do',
            body: `1. Visit the priority sites and confirm who owns and uses the land.\n2. Hold soil in place on the steepest eroded slopes with check dams, brush barriers and drainage.\n3. Protect and replant the areas that feed springs and rivers with native trees.\n4. Plan small water storage with the LGU and NIA, after the site checks.\n5. Send farm and irrigation advice with the Municipal Agriculture Office.`,
          },
          {
            title: 'Who does what',
            body: 'DENR-PENRO Marinduque leads. Municipal LGUs and barangays organise the sites and work with residents. The Department of Agriculture and the National Irrigation Administration help with the advice and the water storage.',
          },
          {
            title: 'Time and money',
            body: 'Work runs for 24 months after approval, with a check every three months. Budget figures are estimates and still need the usual procurement review.',
          },
          {
            title: 'How we will know it worked',
            body: `We compare against today's score of ${facts.meanScore}. The water security score, plant cover, soil moisture and spring flow are checked every three months. If the score has not improved by at least five points within a year, the plan is revised.`,
          },
        ]
      : [
          {
            title: 'Para saan ang planong ito',
            body: `Gawing mas ligtas sa tubig ang ${scopeName}: protektahan ang mga lugar na pinagmumulan ng bukal at ilog, pigilan ang pagtangay ng lupa sa eroded na dalisdis, at tiyakin ang tubig sa dry season. Kasalukuyang iskor: ${facts.meanScore} sa 100 — ${classWord} ang panganib.`,
          },
          {
            title: 'Saan ito gagawin',
            body: `Sakop ng plano ang ${unitWord} at ${facts.sites} pook na dapat unahing tingnan. Tinatayang ${people} katao at ${cropland} ektarya ng taniman ang nasa loob ng lugar.`,
          },
          {
            title: 'Ano ang gagawin',
            body: `1. Bisitahin ang mga priority site at kumpirmahin kung kanino ang lupa.\n2. Pigilan ang pagtangay ng lupa sa pinakamatarik na dalisdis sa pamamagitan ng check dam, brush barrier at drainage.\n3. Protektahan at muling taniman ng katutubong puno ang mga lugar na pinagmumulan ng bukal at ilog.\n4. Planuhin ang maliit na imbakan ng tubig kasama ang LGU at NIA, pagkatapos ng pagbisita sa pook.\n5. Maglabas ng payo sa pananim at irigasyon kasama ang Municipal Agriculture Office.`,
          },
          {
            title: 'Sino ang gagawa',
            body: 'Pangunahing tagapamahala ang DENR-PENRO Marinduque. Ang municipal LGU at barangay ang nangangasiwa sa pook at nakikipag-ugnayan sa mga residente. Tumutulong ang Department of Agriculture at National Irrigation Administration sa payo at imbakan ng tubig.',
          },
          {
            title: 'Tagal at gastos',
            body: 'Dalawampu’t apat na buwan ang trabaho mula sa pag-apruba, may pagsusuri kada tatlong buwan. Tantya lamang ang badyet at kailangan pa ng karaniwang procurement review.',
          },
          {
            title: 'Paano malalaman kung umubra',
            body: `Ihahambing namin sa kasalukuyang iskor na ${facts.meanScore}. Sinusuri kada tatlong buwan ang iskor sa seguridad ng tubig, takip ng halaman, halumigmig ng lupa at daloy ng bukal. Kung hindi bababa ng limang puntos ang iskor sa loob ng isang taon, babaguhin ang plano.`,
          },
        ];
  }

  return en
    ? [
        {
          title: 'What this report says',
          body: `This report covers ${scopeName} for ${period}. Across ${unitWord}, the water security score is ${facts.meanScore} out of 100 — ${classWord} risk, and a higher score means the area is more at risk. The hardest month in the past year was ${monthLabel(facts.peakMonth)}, at ${facts.peakScore}. About ${facts.criticalShare}% of the area is already at high or critical risk, and roughly ${people} people and ${cropland} hectares of farmland are inside it.`,
        },
        {
          title: 'What is pushing the score up',
          body: `The main reasons are ${drivers}. Rain over the last three months averaged ${facts.rainfallMm} mm, ${countWord(facts.anomalyCount, 'warning sign', en)} appeared in the last six months, and the trend over the past year is ${trendWord}.`,
        },
        {
          title: 'What we suggest doing',
          body: `${countWord(facts.sites, 'site', en)} to check first, and ${countWord(facts.recommendations, 'action', en)} already prepared for this area. The first steps should be ${actions}. Ask for a field check from DENR staff before any construction or purchase.`,
        },
        {
          title: 'What we are not sure about',
          body: `The score comes from satellite images, rainfall records and population counts — it is a first look, not a visit to the site. We have no information on what is under the ground here, so any plan for water storage or spring recharge has to be checked on location. Our confidence in this report is ${confidenceWord}.`,
        },
        {
          title: 'Where the numbers come from',
          body: 'Satellite images (Sentinel-2), rainfall records (CHIRPS, Open-Meteo), temperature and soil moisture (ERA5-Land), terrain and soil maps (Copernicus DEM, SoilGrids), land cover (ESA WorldCover), and population and farmland counts (PSA, WorldPop). PENRO Marinduque updates these every month.',
        },
      ]
    : [
        {
          title: 'Ano ang sinasabi ng ulat',
          body: `Saklaw ng ulat na ito ang ${scopeName} para sa ${period}. Sa ${unitWord}, ang iskor sa seguridad ng tubig ay ${facts.meanScore} sa 100 — ${classWord} ang panganib, at mas mataas ang iskor, mas nanganganib ang lugar. Ang pinakamalubhang buwan sa nakaraang taon ay ${monthLabel(facts.peakMonth)}, na umabot sa ${facts.peakScore}. Nasa mataas o kritikal na panganib na ang ${facts.criticalShare}% ng lugar, at tinatayang ${people} katao at ${cropland} ektarya ng taniman ang nasa loob nito.`,
        },
        {
          title: 'Ano ang nagpapataas ng iskor',
          body: `Ang pangunahing dahilan ay ${drivers}. ${facts.rainfallMm} mm ang karaniwang ulan sa huling tatlong buwan, may ${facts.anomalyCount} babala sa nakalipas na anim na buwan, at ${trendWord} ang takbo sa nakaraang taon.`,
        },
        {
          title: 'Ang inirerekomenda namin',
          body: `May ${facts.sites} pook na dapat unahing tingnan at ${facts.recommendations} aksyon na nakahanda na para sa lugar na ito. Simulan sa ${actions}. Kailangan ng pagbisita ng DENR sa pook bago ang anumang konstruksyon o pagbili.`,
        },
        {
          title: 'Ang hindi pa namin tiyak',
          body: `Galing sa satellite image, talaan ng ulan at bilang ng tao ang iskor — unang tingin lamang ito, hindi kapalit ng pagbisita sa pook. Wala kaming datos sa ilalim ng lupa, kaya dapat tiyakin sa aktwal na lugar ang anumang plano sa imbakan o recharge ng bukal. ${confidenceWord} ang kumpiyansa namin sa ulat na ito.`,
        },
        {
          title: 'Saan galing ang mga numero',
          body: 'Satellite image (Sentinel-2), talaan ng ulan (CHIRPS, Open-Meteo), temperatura at halumigmig ng lupa (ERA5-Land), mapa ng lupain at lupa (Copernicus DEM, SoilGrids), takip ng lupa (ESA WorldCover), at bilang ng tao at taniman (PSA, WorldPop). Pina-uupdate ito ng PENRO Marinduque kada buwan.',
        },
      ];
}

export function computeClassLabel(score: number): WsviClass {
  if (score < 25) return 'Low';
  if (score < 50) return 'Moderate';
  if (score < 75) return 'High';
  return 'Critical';
}

export function reportPeriod(monthsBack = 0) {
  const latest = MONTHS[MONTHS.length - 1 - monthsBack];
  const [y, m] = latest.split('-').map(Number);
  const d = new Date(y, m - 1, 1);
  return d.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
}

export function quarterPeriod() {
  const latest = MONTHS[MONTHS.length - 1];
  const [y, m] = latest.split('-').map(Number);
  const end = new Date(y, m - 1, 1);
  const start = new Date(y, m - 3, 1);
  return `${start.toLocaleDateString('en-PH', { month: 'short' })}–${end.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' })}`;
}
