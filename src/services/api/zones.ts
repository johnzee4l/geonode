import { ZONES } from '@/data/seed/series';
import { respond } from './client';

export async function getZones(kind?: 'recharge' | 'retention') {
  return respond(
    () => (kind ? ZONES.filter((z) => z.kind === kind) : ZONES),
    300,
    600
  );
}

export async function getZone(id: string) {
  return respond(() => ZONES.find((z) => z.id === id) ?? null, 200, 400);
}

export async function getZonesForUnit(unitId: string) {
  return respond(() => ZONES.filter((z) => z.unitId === unitId), 250, 500);
}
