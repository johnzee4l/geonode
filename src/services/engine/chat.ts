import type {
  Anomaly,
  ChatReply,
  IndicatorPoint,
  Language,
  PrioritySite,
  Recommendation,
  Role,
  SubWatershed,
  WsviResult,
  Zone,
} from '@/types/domain';
import { DRIVER_SHORT } from './wsvi';

export interface ChatContext {
  language: Language;
  role: Role;
  units: SubWatershed[];
  municipalities: { id: string; name: string }[];
  results: Record<string, WsviResult>;
  indicators: Record<string, IndicatorPoint>;
  sites: PrioritySite[];
  zones: Zone[];
  recommendations: Recommendation[];
  anomalies: Anomaly[];
}

const fmt = (n: number, digits = 1) => n.toFixed(digits).replace(/\.0$/, '');

const UNIT_ALIASES: Record<string, string> = {
  'boac river': 'boac-river',
  boac: 'boac-river',
  mogpog: 'mogpog-river',
  'santa cruz river': 'santa-cruz-river',
  'santa cruz': 'santa-cruz-river',
  gasan: 'gasan-river',
  torrijos: 'torrijos-river',
  buenavista: 'buenavista-river',
  'pili creek': 'pili-creek',
  pili: 'pili-creek',
  makapuyat: 'makapuyat-river',
  cawit: 'cawit-creek',
  tiguion: 'tiguion-river',
  balanacan: 'balanacan-creek',
};

function resolveUnit(message: string, ctx: ChatContext): SubWatershed | null {
  const text = message.toLowerCase();
  const direct = ctx.units.find((u) => text.includes(u.name.toLowerCase()));
  if (direct) return direct;
  const alias = Object.entries(UNIT_ALIASES)
    .filter(([key]) => text.includes(key))
    .sort((a, b) => b[0].length - a[0].length)[0];
  return alias ? ctx.units.find((u) => u.id === alias[1]) ?? null : null;
}

function resolveMunicipality(message: string, ctx: ChatContext) {
  const text = message.toLowerCase();
  return (
    [...ctx.municipalities]
      .sort((a, b) => b.name.length - a.name.length)
      .find((m) => text.includes(m.name.toLowerCase())) ?? null
  );
}

const has = (message: string, terms: string[]) =>
  terms.some((term) => message.toLowerCase().includes(term));

const rankedUnits = (ctx: ChatContext) =>
  [...ctx.units]
    .map((u) => ({ unit: u, result: ctx.results[u.id] }))
    .filter((x) => x.result)
    .sort((a, b) => b.result.score - a.result.score);

const suggestionSet = (language: Language) =>
  language === 'en'
    ? [
        'Which crops should we plant this dry season?',
        'What mitigation tips apply this dry season?',
        'How should we plan water storage this season?',
        'Which watersheds are most at risk of water scarcity this dry season?',
        'What changed in Boac River this month?',
        'What mitigation and crop recommendations apply this dry season?',
        'Where are the best recharge zones?',
      ]
    : [
        'Anong pananim ang dapat itanim ngayong dry season?',
        'Anong mitigation tips ang dapat gawin ngayong dry season?',
        'Paano magplano ng imbakan ng tubig ngayong season?',
        'Aling mga lugar ang pinakamataas ang panganib ng kakulangan sa tubig?',
        'Ano ang nagbago sa Boac River ngayong buwan?',
        'Anong mitigation at crop recommendation ang dapat gawin ngayong dry season?',
        'Saan ang pinakamainam na recharge zones?',
      ];

function indicatorReply(message: string, ctx: ChatContext, unit: SubWatershed): ChatReply {
  const point = ctx.indicators[unit.id];
  const result = ctx.results[unit.id];
  const metric = has(message, ['rain', 'ulan', 'spi', 'tuyot'])
    ? 'rain'
    : has(message, ['moisture', 'halumigmig', 'soil'])
      ? 'soil'
      : has(message, ['temp', 'init', 'temperatura'])
        ? 'temp'
        : 'veg';
  const drivers = result?.drivers.map((d) => DRIVER_SHORT[d.key]).join(', ') ?? '';
  const isDenr = ctx.role === 'denr' || ctx.role === 'admin';
  if (ctx.language === 'tl') {
    const body =
      metric === 'rain'
        ? `Umabot sa ${Math.round(point.rainfallMm)} mm ang ulan sa ${unit.name} para sa pinakahuling buwan, at ang SPI-3 ay ${fmt(point.spi3, 2)}. Ang deficit na ito ang pangunahing salik sa hazard score ng yunit.`
        : metric === 'soil'
          ? `Ang soil moisture sa ${unit.name} ay ${fmt(point.soilMoisture, 2)} sa pinakahuling buwan. Mababa ito kumpara sa halumigmig na kailangan para sa dry-season cropping.`
          : metric === 'temp'
            ? `Ang temperatura sa ${unit.name} ay ${fmt(point.tempC)}°C. Bahagyang mas mainit kaysa sa normal dahil sa mas mababang halumigmig ng lupa.`
            : `Ang NDVI sa ${unit.name} ay ${fmt(point.ndvi, 2)} at ang NDMI ay ${fmt(point.ndmi, 2)}. ${result && result.score >= 50 ? 'Mababa ang sigla ng vegetation dahil sa moisture stress.' : 'Stable pa ang vegetation condition kumpara sa nakaraang buwan.'}`;
    return {
      text: `${body}${isDenr ? `\n\nPangunahing drivers: ${drivers}.` : ''}`,
      intent: 'get_indicator',
      actions: [
        { kind: 'fly', label: `Pumunta sa ${unit.name}`, unitId: unit.id },
        { kind: 'highlight', label: 'I-highlight sa mapa', unitId: unit.id },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  const body =
    metric === 'rain'
      ? `Rainfall in ${unit.name} was ${Math.round(point.rainfallMm)} mm for the latest month, with SPI-3 at ${fmt(point.spi3, 2)}. The deficit is the main hazard driver for the unit.`
      : metric === 'soil'
        ? `Soil moisture in ${unit.name} is ${fmt(point.soilMoisture, 2)} for the latest month, below the level needed for dry-season cropping.`
        : metric === 'temp'
          ? `Surface temperature in ${unit.name} is ${fmt(point.tempC)}°C, slightly above normal for the month with lower soil moisture.`
          : `NDVI in ${unit.name} is ${fmt(point.ndvi, 2)} and NDMI is ${fmt(point.ndmi, 2)}. ${result && result.score >= 50 ? 'Vegetation vigour is below the seasonal norm under moisture stress.' : 'Vegetation condition is stable against last month.'}`;
  return {
    text: `${body}${isDenr ? `\n\nLeading drivers: ${drivers}.` : ''}`,
    intent: 'get_indicator',
    actions: [
      { kind: 'fly', label: `Fly to ${unit.name}`, unitId: unit.id },
      { kind: 'highlight', label: 'Highlight on map', unitId: unit.id },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function rankReply(ctx: ChatContext): ChatReply {
  const top = rankedUnits(ctx).slice(0, 3);
  const names = top.map((t) => t.unit.name);
  const exposed = top.reduce((sum, t) => sum + ctx.sites.filter((s) => s.unitId === t.unit.id).length, 0);
  if (ctx.language === 'tl') {
    const lines = top
      .map(
        (t, i) =>
          `${i + 1}. ${t.unit.name} — WSVI ${fmt(t.result.score)} (${t.result.class})`
      )
      .join('\n');
    return {
      text: `Ito ang tatlong sub-watershed na may pinakamataas na panganib ngayong buwan:\n\n${lines}\n\nMay ${exposed} priority site sa tatlong yunit na ito. Ang ${names[0]} ang dapat unahin dahil pinakamataas ang iskor at pinakamalaki ang exposed population.`,
      intent: 'rank_sites',
      actions: [
        { kind: 'highlight', label: `I-highlight ang ${names[0]}`, unitId: top[0].unit.id },
        { kind: 'layer', label: 'Ipakita ang WSVI layer', layerId: 'wsvi' },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  const lines = top
    .map(
      (t, i) =>
        `${i + 1}. ${t.unit.name} — WSVI ${fmt(t.result.score)} (${t.result.class})`
    )
    .join('\n');
  const isDenr = ctx.role === 'denr' || ctx.role === 'admin';
  return {
    text: `The three sub-watersheds carrying the highest water-security risk this month:\n\n${lines}\n\nThey hold ${exposed} priority sites. ${names[0]} should come first: highest score with the largest exposed population.${isDenr ? ` Its leading drivers are ${top[0].result.drivers.map((d) => DRIVER_SHORT[d.key]).join(', ')}.` : ''}`,
    intent: 'rank_sites',
    actions: [
      { kind: 'highlight', label: `Highlight ${names[0]}`, unitId: top[0].unit.id },
      { kind: 'layer', label: 'Show the WSVI layer', layerId: 'wsvi' },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function explainUnitReply(unit: SubWatershed, ctx: ChatContext): ChatReply {
  const result = ctx.results[unit.id];
  const point = ctx.indicators[unit.id];
  const recs = ctx.recommendations.filter((r) => r.unitId === unit.id);
  const sites = ctx.sites.filter((s) => s.unitId === unit.id);
  const isDenr = ctx.role === 'denr' || ctx.role === 'admin';
  const drivers = result.drivers.map((d) => DRIVER_SHORT[d.key]).join(', ');
  if (ctx.language === 'tl') {
    return {
      text: `${unit.name} ay sumasakop sa ${fmt(unit.areaKm2)} km² sa ${unit.municipalityIds.length} munisipalidad. Ang pinakahuling WSVI ay ${fmt(result.score)} (${result.class}), at ang pag-ulan ay ${Math.round(point.rainfallMm)} mm ngayong buwan.\n\nMay ${sites.length} priority site at ${recs.length} rekomendasyon sa yunit. ${isDenr ? `Pangunahing drivers: ${drivers}.` : result.score >= 50 ? 'Mataas ang kahinaan dahil sa kakulangan ng ulan at limitadong access sa tubig.' : 'Katamtaman ang kondisyon kumpara sa ibang sub-watershed.'}`,
      intent: 'explain_site',
      actions: [
        { kind: 'fly', label: `Pumunta sa ${unit.name}`, unitId: unit.id },
        { kind: 'highlight', label: 'I-highlight sa mapa', unitId: unit.id },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  return {
    text: `${unit.name} covers ${fmt(unit.areaKm2)} km² across ${unit.municipalityIds.length} municipalit${unit.municipalityIds.length === 1 ? 'y' : 'ies'}. Its latest WSVI is ${fmt(result.score)} (${result.class}), with ${Math.round(point.rainfallMm)} mm of rainfall this month.\n\nThere are ${sites.length} priority sites and ${recs.length} recommendations in the unit. ${isDenr ? `Leading drivers: ${drivers}.` : result.score >= 50 ? 'Vulnerability is high because of the rainfall deficit and limited access to a reliable source.' : 'Conditions are moderate relative to the other sub-watersheds.'}`,
    intent: 'explain_site',
    actions: [
      { kind: 'fly', label: `Fly to ${unit.name}`, unitId: unit.id },
      { kind: 'highlight', label: 'Highlight on map', unitId: unit.id },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function municipalityReply(municipalityId: string, ctx: ChatContext): ChatReply {
  const municipality = ctx.municipalities.find((m) => m.id === municipalityId)!;
  const units = ctx.units.filter((u) => u.municipalityIds.includes(municipalityId));
  const scores = units.map((u) => ctx.results[u.id]?.score ?? 0);
  const mean = scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length);
  const klass = mean >= 75 ? 'Critical' : mean >= 50 ? 'High' : mean >= 25 ? 'Moderate' : 'Low';
  const advisories = ctx.recommendations.filter((r) => units.some((u) => u.id === r.unitId)).length;
  if (ctx.language === 'tl') {
    return {
      text: `${municipality.name} ay may ${units.length} sub-watershed at karaniwang WSVI na ${fmt(mean)} (${klass}). May ${advisories} rekomendasyon at ${ctx.sites.filter((s) => s.municipalityId === municipalityId).length} priority site sa munisipyo. Ang pinakamataas na yunit ay ${[...units].sort((a, b) => (ctx.results[b.id]?.score ?? 0) - (ctx.results[a.id]?.score ?? 0))[0]?.name}.`,
      intent: 'summarise_area',
      actions: [
        { kind: 'fly', label: `Pumunta sa ${municipality.name}`, unitId: units[0]?.id },
        { kind: 'layer', label: 'Ipakita ang WSVI layer', layerId: 'wsvi' },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  const worst = [...units].sort(
    (a, b) => (ctx.results[b.id]?.score ?? 0) - (ctx.results[a.id]?.score ?? 0)
  )[0];
  return {
    text: `${municipality.name} has ${units.length} sub-watersheds with a mean WSVI of ${fmt(mean)} (${klass}). There are ${advisories} recommendations and ${ctx.sites.filter((s) => s.municipalityId === municipalityId).length} priority sites in the municipality. ${worst?.name} carries the highest score at ${fmt(ctx.results[worst.id]?.score ?? 0)}.`,
    intent: 'summarise_area',
    actions: [
      { kind: 'fly', label: `Fly to ${municipality.name}`, unitId: units[0]?.id },
      { kind: 'layer', label: 'Show the WSVI layer', layerId: 'wsvi' },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function zonesReply(ctx: ChatContext): ChatReply {
  const high = ctx.zones.filter((z) => z.kind === 'recharge' && z.class === 'High').slice(0, 3);
  const retention = ctx.zones.filter((z) => z.kind === 'retention' && z.class === 'High').slice(0, 3);
  if (ctx.language === 'tl') {
    return {
      text: `Ang pinakamalakas na recharge zone ay ${high.map((z) => z.name).join(', ')}. Para sa retention, nangunguna ang ${retention.map((z) => z.name).join(', ')}.\n\nMedium o Low ang kumpiyansa ng mga zone dahil wala ang geology layer. Kailangan ng field validation bago ang anumang disenyo o costing.`,
      intent: 'find_recharge_zones',
      actions: [
        { kind: 'layer', label: 'Ipakita ang recharge layer', layerId: 'recharge' },
        { kind: 'fly', label: `Pumunta sa ${high[0]?.unitId ?? ''}`, unitId: high[0]?.unitId },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  return {
    text: `The strongest recharge zones are ${high.map((z) => z.name).join(', ')}. For retention, ${retention.map((z) => z.name).join(', ')} rank highest.\n\nConfidence is Medium or Low because the geology layer is unavailable. Candidate storage sites require field validation before design or costing.`,
    intent: 'find_recharge_zones',
    actions: [
      { kind: 'layer', label: 'Show the recharge layer', layerId: 'recharge' },
              { kind: 'fly', label: `Fly to ${high[0]?.name ?? 'recharge zone'}`, unitId: high[0]?.unitId },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function recommendationReply(ctx: ChatContext): ChatReply {
  const topUnit = rankedUnits(ctx)[0];
  const recs = ctx.recommendations
    .filter((r) => r.unitId === topUnit.unit.id)
    .slice(0, 3);
  if (ctx.language === 'tl') {
    return {
      text: `Para sa ${topUnit.unit.name}, ito ang mga unang inirerekomendang hakbang:\n\n${recs.map((r, i) => `${i + 1}. ${r.type} — ${r.confidence} confidence`).join('\n')}\n\nAng bawat rekomendasyon ay may nakatalang ebidensya at ahensyang makikipagtulungan. Kailangan ng field validation bago ang implementasyon.`,
      intent: 'recommend_interventions',
      actions: [
        { kind: 'layer', label: 'Ipakita ang priority sites', layerId: 'priority' },
        { kind: 'highlight', label: `I-highlight ang ${topUnit.unit.name}`, unitId: topUnit.unit.id },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  return {
    text: `For ${topUnit.unit.name}, the first recommended actions are:\n\n${recs.map((r, i) => `${i + 1}. ${r.type} — ${r.confidence} confidence`).join('\n')}\n\nEach recommendation carries its fired evidence and coordinating agencies. Implementation requires field validation.`,
    intent: 'recommend_interventions',
    actions: [
      { kind: 'layer', label: 'Show priority sites', layerId: 'priority' },
      { kind: 'highlight', label: `Highlight ${topUnit.unit.name}`, unitId: topUnit.unit.id },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function reportReply(ctx: ChatContext): ChatReply {
  const topUnit = rankedUnits(ctx)[0];
  if (ctx.language === 'tl') {
    return {
      text: `Maaari akong maghanda ng technical assessment para sa ${topUnit.unit.name}, na may buod, natuklasan sa kahinaan, drivers, inirerekomendang interbensyon at limitasyon. Buksan ang Reports → Generate report upang piliin ang scope, period at wika. Ang draft ay dadaan sa review bago ma-publish.`,
      intent: 'draft_report',
      actions: [
        { kind: 'fly', label: `Pumunta sa ${topUnit.unit.name}`, unitId: topUnit.unit.id },
      ],
      suggestions: suggestionSet(ctx.language),
    };
  }
  return {
    text: `I can prepare a technical assessment for ${topUnit.unit.name}, with a summary, vulnerability findings, drivers, recommended interventions and limitations. Open Reports → Generate report to choose the scope, period and language. The draft goes through review before publication.`,
    intent: 'draft_report',
    actions: [
      { kind: 'fly', label: `Fly to ${topUnit.unit.name}`, unitId: topUnit.unit.id },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

const REC_PLAIN: Record<string, { en: string; tl: string }> = {
  'Erosion control and slope stabilisation': {
    en: 'Hold the soil on the steep slopes. Contour planting, grass strips and small check dams keep soil, and the water in it, from washing away.',
    tl: 'Pigilan ang pagtangay ng lupa sa matarik na dalisdis. Ang contour planting, grass strips at maliliit na check dam ang humahawak sa lupa at sa tubig nito.',
  },
  'Reforestation and recharge-zone protection': {
    en: 'Keep trees on the ridges and above the springs, so rain sinks into the ground instead of running straight to the sea.',
    tl: 'Panatilihin ang mga puno sa mga ridge at sa itaas ng mga bukal, para lumusot ang ulan sa lupa sa halip na dumiretso sa dagat.',
  },
  'River protection and riparian buffer restoration': {
    en: 'Leave a band of trees and bamboo along the river bank. The shade cools the water and stops the bank from caving in.',
    tl: 'Mag-iwan ng hanay ng puno at kawayan sa tabi ng ilog. Ang lilim ang nagpapalamig sa tubig at pumipigil sa pagguho ng pampang.',
  },
  'Spring protection and source-area rehabilitation': {
    en: 'Fence and clear the ground around the springs, so livestock and land clearing do not damage the spot the water comes from.',
    tl: 'Bakuran at linisin ang paligid ng mga bukal, para hindi masira ng hayop at pagputol ng kahoy ang pinagmumulan ng tubig.',
  },
  'Rainwater harvesting': {
    en: 'Catch roof runoff in barrels, drums and tanks. The cheapest water to store is the rain already falling on the roof.',
    tl: 'Iponin ang tubig mula sa bubong sa mga dram at tangke. Ang pinakamurang maiimbak ay ang ulang bumabagsak na sa bubong.',
  },
  'Water-retention structures and water-storage planning': {
    en: 'Slow the water down with small ponds and retention basins along the drainage lines, so it soaks in and lasts into the dry months.',
    tl: 'Pabagalin ang agos gamit ang maliliit na lawa at retention basin sa mga daanan ng tubig, para sumipsip ito at tumagal hanggang dry season.',
  },
  'Crop adjustment and efficient-irrigation advisory': {
    en: 'Match planting to the water you actually have. Move the crop calendar and water the root zone instead of the whole field.',
    tl: 'Itugma ang pagtatanim sa tubig na talagang meron. Iayos ang panahon ng pagtatanim at diligan ang ugat sa halip na ang buong bukid.',
  },
};

const plainRec = (type: string, language: Language) => {
  const entry = REC_PLAIN[type];
  if (!entry) return type;
  return language === 'tl' ? entry.tl : entry.en;
};

function cropSection(ctx: ChatContext, unit: SubWatershed): string {
  const rain = Math.round(ctx.indicators[unit.id].rainfallMm);
  const result = ctx.results[unit.id];
  const flagged = ctx.recommendations.some(
    (r) => r.unitId === unit.id && r.type === 'Crop adjustment and efficient-irrigation advisory'
  );
  if (ctx.language === 'tl') {
    return [
      `Inirerekomendang pananim para sa ${unit.name} ngayong dry season`,
      '',
      `${rain} mm lang ang ulan dito noong nakaraang buwan at natutuyo na ang lupa, kaya ang buong palayan ay mangangailangan ng irigasyon na maaaring wala.`,
      '',
      'Ang tumutubo sa kaunting tubig',
      '1. Palay na maikli ang panahon ng paglaki (mga 90-105 araw) — sa lupang may nakatakdang irigasyon lamang.',
      '2. Gulay na nakakayanan ang tuyong panahon — okra, kalabasa, ampalaya, kangkong, pechay.',
      '3. Root crops — kamote at kamoteng kahoy, na nabubuhay sa mas kaunting tubig.',
      '4. Munggo o ibang legume bilang panghaliling pananim — mas ligtas na piliin sa rain-fed na bukid kaysa palay.',
      '',
      'Mga tip',
      '• I-stagger ang pagtatanim ng mga dalawang linggo kada block, para hindi masira ng isang tuyong panahon ang buong season.',
      '• Hintayin ang mga 40 mm na ulan sa loob ng tatlong sunod na araw bago ilipat ang punla mula sa nursery.',
      '• Mag-mulch at itanim sa contour, para humawak ang lupa sa anumang ulan na bumagsak.',
      '• Magdilig sa madaling araw o dapit-hapon, at diligan ang ugat sa halip na ang buong bukid.',
      '',
      'Mahalagang punto',
      `• Nasa ${result.class} na antas ng panganib ang ${unit.name} — ${fmt(result.score)} sa 100, kung saan mas mataas ang iskor, mas nanganganib ang lugar.${flagged ? ' Ang unang payo ng sistema para sa lugar na ito ay pagsasaayos ng pananim at mas matipid na irigasyon, na mas mura at mas mabilis gawin kaysa magtayo ng bagong imbakan.' : ''}`,
      '• Ipa-verify ang variety sa Municipal Agriculture Office. Resulta ito ng screening, hindi ng aktuwal na pagsubok sa bukid.',
    ].join('\n');
  }
  return [
    `Recommended crops for ${unit.name} this dry season`,
    '',
    `Only ${rain} mm of rain fell here last month and the soil is drying out, so a full rice crop would need irrigation that may not be available.`,
    '',
    'What grows with less water',
    '1. Short-duration rice (about 90-105 days) — only where irrigation is already scheduled.',
    '2. Vegetables that ride out dry spells — okra, squash, ampalaya, kangkong, pechay.',
    '3. Root crops — camote and cassava, which survive on far less water.',
    '4. Mungbean or another legume as a catch crop — the safer choice on rain-fed plots instead of rice.',
    '',
    'Tips',
    '• Stagger planting by about two weeks per block, so one dry spell cannot take out the whole season.',
    '• Wait for roughly 40 mm of rain over three straight days before moving seedlings out of the nursery.',
    '• Mulch the beds and plant along the contour, so the soil keeps whatever rain does fall.',
    '• Water in the early morning or late afternoon, and soak the root zone instead of the whole field.',
    '',
    'Insights',
    `• ${unit.name} is rated ${result.class} risk — ${fmt(result.score)} out of 100, where a higher score means more at risk.${flagged ? ' The system\u2019s own first advice for this area is crop adjustment and efficient irrigation, which is cheaper and faster to act on than building new storage.' : ''}`,
    '• Confirm the variety with the Municipal Agriculture Office. This is a screening result, not a seed trial.',
  ].join('\n');
}

function mitigationSection(ctx: ChatContext, unit: SubWatershed): string {
  const recs = ctx.recommendations.filter((r) => r.unitId === unit.id);
  const steps = recs.slice(0, 5).map((r, i) => `${i + 1}. ${plainRec(r.type, ctx.language)}`);
  const sites = ctx.sites.filter((s) => s.unitId === unit.id).length;
  const unverified = recs.filter((r) => r.confidence !== 'High').length;
  if (ctx.language === 'tl') {
    return [
      `Paano pagaanin ang dry season sa ${unit.name}`,
      '',
      steps.length > 0
        ? 'Ito ang mga hakbang na nakatala para sa lugar na ito, sa simpleng salita:'
        : 'Wala pang nakatalang hakbang para sa lugar na ito, kaya ang pangkalahatang payo sa ibaba ang gamitin.',
      ...steps,
      '',
      'Mga tip',
      '• Unahin ang pinakamurang hakbang na nagpoprotekta sa tubig na meron na: pagkukumpuni ng tagas, pagpapanatili ng takip sa pampang, at pagpigil sa pagtangay ng lupa sa ilog.',
      '• Karamihan sa mga ito ay lokal at mura — gawain sa barangay, hindi konstruksyon — kaya pwedeng simulan ngayong season.',
      '• Isama ang barangay water committee at Municipal Agriculture Office, dahil sila ang nag-iiskedyul at nagpapatupad ng mga hakbang.',
      ...(unverified > 0
        ? ['• Ang mga hakbang na Medium o Low ang confidence ay kailangang ma-validate sa field bago kostahin.']
        : []),
      '',
      'Mahalagang punto',
      `• ${recs.length} hakbang ang nasa record para sa lugar na ito. Ang pagkukumpuni ng tagas at pagpapabagal ng agos ay kadalasang mas mabilis magbalik ng tubig kaysa magtayo ng bagong suplay.`,
      `• ${sites} priority site ang nasa loob ng ${unit.name}, kaya tao ang pinoprotektahan ng gawaing ito, hindi lang ang ilog.`,
    ].join('\n');
  }
  return [
    `Softening the dry season in ${unit.name}`,
    '',
    steps.length > 0
      ? 'These are the actions on record for this area, in plain terms:'
      : 'No action is on record for this area yet, so the general advice below applies.',
    ...steps,
    '',
    'Tips',
    '• Start with the cheapest thing that protects the water you already have: fixing leaks, keeping cover on the banks, and stopping soil washing into the river.',
    '• Most of these are local and low-cost — barangay work, not construction — so they can start this season.',
    '• Involve the barangay water committee and the Municipal Agriculture Office, since they schedule and enforce the changes.',
    ...(unverified > 0
      ? ['• Anything marked Medium or Low confidence has to be checked on the ground before it is costed.']
      : []),
    '',
    'Insights',
    `• ${recs.length} actions are on record for this area. Repairing leaks and slowing runoff usually bring water back faster than building a new supply.`,
    `• ${sites} priority sites sit inside ${unit.name}, so this work protects people, not just the river.`,
  ].join('\n');
}

function storageSection(ctx: ChatContext, unit: SubWatershed): string {
  const local = ctx.zones.filter((z) => z.kind === 'retention' && z.unitId === unit.id);
  const retention = (local.length > 0 ? local : ctx.zones.filter((z) => z.kind === 'retention')).slice(0, 3);
  const names = retention.map((z) => z.name).join(', ');
  const scope = local.length > 0 ? 'in this area' : 'island-wide';
  const tlScope = local.length > 0 ? 'sa lugar na ito' : 'sa buong isla';
  if (ctx.language === 'tl') {
    return [
      `Pagpaplano ng imbakan ng tubig para sa ${unit.name} ngayong dry season`,
      '',
      'Kapaki-pakinabang ang imbakan, pero sa tamang pagkakasunod-sunod: unahin ang pag-ipon ng ulan sa bahay, sumunod ang communal capacity, at panghuli ang retention basin.',
      '',
      'Saan makatuwiran ang imbakan',
      '1. Sa bahay muna — dram, bariles at gutter sa bubong. Pinakamura at pinakamabilis, at pwedeng simulan bago ang dry months.',
      '2. Communal na tangke o maliit na lawa sa bukid — para sa grupo ng sambahayan at rain-fed na bukid.',
      retention.length > 0
        ? `3. Retention basin sa mga daanan ng tubig — pinakamataas ang iskor ${tlScope}: ${names}. Sila ang may pinakamalaking maiimbak.`
        : '3. Retention basin sa mga daanan ng tubig — wala pang nakatalang site para sa lugar na ito, kaya kailangan muna ng site check kasama ang PENRO.',
      '',
      'Mga tip',
      '• Magplano ng mga 20 litro kada tao kada araw para sa inumin, pagluluto at pangunahing kalinisan — ito ang karaniwang tantya sa pagpaplano.',
      '• Ilagay ang tanke sa mas mataas na bahagi kaysa sa mga bahay para gravity ang agos; dagdag-gasto at madaling masira ang pumping.',
      '• Takpan ang imbak na tubig para mabawasan ang evaporation at hindi pamugaran ng lamok.',
      '• Sukatin muna ang nawawala. Ang tagas na tubo at unlined na canal ay maaaring umubos ng sangkapat o higit pa ng suplay bago pa magamit ang imbakan.',
      '',
      'Mahalagang punto',
      retention.length > 0
        ? '• Medium o Low ang confidence sa mga retention zone na ito dahil wala ang geology layer. Kandidato ang mga ito para sa field validation, hindi pa ayos para sa disenyo o costing.'
        : '• Wala pang retention zone sa record para sa lugar na ito, kaya site check muna kasama ang PENRO bago ang anumang disenyo o costing.',
      '• Hindi kayang isara ng imbakan mag-isa ang kakulangan. Ang mga retention basin sa record ay dagdag sa pagkukumpuni ng canal, hindi kapalit nito.',
    ].join('\n');
  }
  return [
    `Planning water storage for ${unit.name} this dry season`,
    '',
    'Storage is worth planning, but it pays off in the right order: catch rain at the house first, then add communal capacity, and go for retention basins last.',
    '',
    'Where storage makes sense',
    '1. Household first — barrels, drums and roof gutters. Cheapest and fastest, and it can start before the dry months.',
    '2. A communal tank or a small farm pond — for clusters of households and rain-fed plots.',
    retention.length > 0
      ? `3. Retention basins along the drainage lines — highest scoring ${scope}: ${names}. These hold the most water.`
      : '3. Retention basins along the drainage lines — none is on record for this area yet, so a site check with the PENRO comes first.',
    '',
    'Tips',
    '• Plan for about 20 litres per person per day for drinking, cooking and basic hygiene — the usual planning rule of thumb.',
    '• Site a tank higher than the houses so the water flows by gravity; pumping adds cost and breaks down.',
    '• Cover stored water to cut evaporation and stop mosquitoes breeding in it.',
    '• Measure what you lose first. Leaking pipes and unlined canals can waste a quarter or more of the supply before storage is even needed.',
    '',
    'Insights',
    retention.length > 0
      ? '• Confidence in these retention zones is Medium or Low because the geology layer is unavailable, so treat them as candidates for field validation, not as sites ready for design or costing.'
      : '• No retention zone is on record for this area, so a site check with the PENRO comes before any design or costing.',
    '• Storage alone will not close the gap. The retention basins on record are a supplement to canal repair, not a replacement for it.',
  ].join('\n');
}

function cropReply(ctx: ChatContext, unit: SubWatershed, alsoMitigation: boolean): ChatReply {
  const tl = ctx.language === 'tl';
  return {
    text: alsoMitigation
      ? `${cropSection(ctx, unit)}\n\n${mitigationSection(ctx, unit)}`
      : cropSection(ctx, unit),
    intent: 'recommend_interventions',
    actions: [
      { kind: 'highlight', label: tl ? `I-highlight ang ${unit.name}` : `Highlight ${unit.name}`, unitId: unit.id },
      { kind: 'layer', label: tl ? 'Ipakita ang priority sites' : 'Show priority sites', layerId: 'priority' },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function mitigationReply(ctx: ChatContext, unit: SubWatershed): ChatReply {
  const tl = ctx.language === 'tl';
  return {
    text: mitigationSection(ctx, unit),
    intent: 'recommend_interventions',
    actions: [
      { kind: 'layer', label: tl ? 'Ipakita ang priority sites' : 'Show priority sites', layerId: 'priority' },
      { kind: 'highlight', label: tl ? `I-highlight ang ${unit.name}` : `Highlight ${unit.name}`, unitId: unit.id },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

function storageReply(ctx: ChatContext, unit: SubWatershed): ChatReply {
  const tl = ctx.language === 'tl';
  const retention = ctx.zones.find((z) => z.kind === 'retention' && z.unitId === unit.id);
  const target = retention?.unitId ?? unit.id;
  return {
    text: storageSection(ctx, unit),
    intent: 'find_recharge_zones',
    actions: [
      { kind: 'layer', label: tl ? 'Ipakita ang recharge layer' : 'Show the recharge layer', layerId: 'recharge' },
      {
        kind: 'fly',
        label: tl ? `Pumunta sa ${retention?.name ?? unit.name}` : `Fly to ${retention?.name ?? unit.name}`,
        unitId: target,
      },
    ],
    suggestions: suggestionSet(ctx.language),
  };
}

export function answer(message: string, ctx: ChatContext): ChatReply {
  const unit = resolveUnit(message, ctx);
  const municipality = resolveMunicipality(message, ctx);
  const isDenr = ctx.role === 'denr' || ctx.role === 'admin';

  if (has(message, ['report', 'brief', 'ulat', 'draft']) && has(message, ['generate', 'draft', 'gumawa', 'ihanda', 'write'])) {
    return reportReply(ctx);
  }
  const focus = unit ?? rankedUnits(ctx)[0]?.unit ?? null;
  const mitigationAsked = has(message, ['mitigat', 'tips', 'payo']);
  if (focus && has(message, ['crop', 'pananim', 'tanim', 'gulay', 'vegetable'])) {
    return cropReply(ctx, focus, mitigationAsked);
  }
  if (focus && has(message, ['storage', 'imbakan', 'imbak', 'tank', 'tangke', 'cistern', 'reservoir'])) {
    return storageReply(ctx, focus);
  }
  if (focus && mitigationAsked) {
    return mitigationReply(ctx, focus);
  }
  if (has(message, ['recharge', 'retention', 'zone', 'sone'])) {
    return zonesReply(ctx);
  }
  if (has(message, ['recommend', 'intervention', 'rekomendasyon', 'gawin', 'action', 'hakbang'])) {
    return recommendationReply(ctx);
  }
  if (
    has(message, ['most at risk', 'highest risk', 'rank', 'priority', 'pinakamataas', 'panganib', 'nanganganib', 'at risk', 'scarcity'])
  ) {
    return rankReply(ctx);
  }
  if (has(message, ['rain', 'ulan', 'ndvi', 'vegetation', 'halaman', 'moisture', 'halumigmig', 'temperature', 'temperatura', 'init', 'spi']) && unit) {
    return indicatorReply(message, ctx, unit);
  }
  if (unit) return explainUnitReply(unit, ctx);
  if (municipality) return municipalityReply(municipality.id, ctx);

  return {
    text:
      ctx.language === 'tl'
        ? 'Pasensya na, hindi ko natukoy ang lugar o paksa sa tanong. Maaari kong sagutin ang tungkol sa WSVI, ulan, vegetation, recharge zones, priority sites at rekomendasyon para sa mga sub-watershed ng Marinduque. Subukan ang isa sa mga mungkahi sa ibaba.'
        : 'I could not match the place or topic in that question. I can answer on WSVI, rainfall, vegetation, recharge zones, priority sites and recommendations for Marinduque sub-watersheds. Try one of the suggestions below.',
    intent: 'fallback',
    actions: [],
    suggestions: suggestionSet(ctx.language),
  };
}
