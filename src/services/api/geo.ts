import { BARANGAYS, LAYERS, MUNICIPALITIES, UNITS, UNIT_PROFILES } from '@/data/seed/geo';
import { respond } from './client';

export const getGeography = () =>
  respond(() => ({
    municipalities: MUNICIPALITIES,
    barangays: BARANGAYS,
    units: UNITS,
    profiles: UNIT_PROFILES,
    layers: LAYERS,
  }));

export const getLayers = () => respond(() => LAYERS, 200, 450);

export const getBarangays = () => respond(() => BARANGAYS, 200, 500);

export const getMunicipalities = () => respond(() => MUNICIPALITIES, 200, 500);

export const getSubWatersheds = () => respond(() => UNITS, 200, 500);

export const getUnit = (unitId: string) =>
  respond(() => UNITS.find((u) => u.id === unitId) ?? null, 200, 450);
