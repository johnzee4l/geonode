import type { ChatReply, Language, Role } from '@/types/domain';
import { MUNICIPALITIES, UNITS } from '@/data/seed/geo';
import { INDICATORS_BY_UNIT, LATEST_MONTH } from '@/data/seed/series';
import { PRIORITY_SITES } from '@/data/seed/records';
import { ZONES } from '@/data/seed/series';
import { answer } from '@/services/engine/chat';
import { getStore, simulateLatency } from './client';
import { anomaliesWithState } from './indicators';
import { wsviForMonth } from './wsvi';

export async function askAssistant(
  message: string,
  options: { language: Language; role: Role }
): Promise<ChatReply> {
  await simulateLatency(1500, 3200);
  const latest = wsviForMonth(LATEST_MONTH);
  const indicators: Record<string, (typeof INDICATORS_BY_UNIT)[string][number]> = {};
  Object.entries(INDICATORS_BY_UNIT).forEach(([unitId, points]) => {
    indicators[unitId] = points[points.length - 1];
  });
  return answer(message, {
    language: options.language,
    role: options.role,
    units: UNITS,
    municipalities: MUNICIPALITIES.map((m) => ({ id: m.id, name: m.name })),
    results: latest,
    indicators,
    sites: PRIORITY_SITES,
    zones: ZONES,
    recommendations: getStore().recommendations,
    anomalies: anomaliesWithState(),
  });
}
