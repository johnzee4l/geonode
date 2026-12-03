import { create } from 'zustand';
import type { BasemapKey } from '@/data/seed/geo';
import { MONTHS } from '@/data/seed/series';

export interface MapAction {
  kind: 'fly' | 'highlight' | 'layer';
  label: string;
  unitId?: string;
  layerId?: string;
  nonce: number;
}

interface MapState {
  basemap: BasemapKey;
  activeLayerId: string;
  opacity: number;
  monthIndex: number;
  selectedUnitId: string | null;
  selectedSiteId: string | null;
  compare: boolean;
  compareMonthIndex: number;
  highlightedUnitId: string | null;
  weightsOpen: boolean;
  pendingAction: MapAction | null;
  setBasemap: (basemap: BasemapKey) => void;
  setActiveLayer: (id: string) => void;
  setOpacity: (value: number) => void;
  setMonthIndex: (index: number) => void;
  selectUnit: (unitId: string | null) => void;
  selectSite: (siteId: string | null) => void;
  toggleCompare: () => void;
  setCompareMonthIndex: (index: number) => void;
  highlightUnit: (unitId: string | null) => void;
  setWeightsOpen: (open: boolean) => void;
  dispatchAction: (action: Omit<MapAction, 'nonce'>) => void;
  clearPendingAction: () => void;
  reset: () => void;
}

export const useMap = create<MapState>((set, get) => ({
  basemap: 'dark',
  activeLayerId: 'wsvi',
  opacity: 0.72,
  monthIndex: MONTHS.length - 1,
  selectedUnitId: null,
  selectedSiteId: null,
  compare: false,
  compareMonthIndex: Math.max(0, MONTHS.length - 13),
  highlightedUnitId: null,
  weightsOpen: false,
  pendingAction: null,
  setBasemap: (basemap) => set({ basemap }),
  setActiveLayer: (activeLayerId) => set({ activeLayerId }),
  setOpacity: (opacity) => set({ opacity }),
  setMonthIndex: (monthIndex) =>
    set({ monthIndex: Math.min(MONTHS.length - 1, Math.max(0, monthIndex)) }),
  selectUnit: (unitId) => set({ selectedUnitId: unitId, selectedSiteId: null }),
  selectSite: (siteId) => set({ selectedSiteId: siteId, selectedUnitId: null }),
  toggleCompare: () => set({ compare: !get().compare }),
  setCompareMonthIndex: (compareMonthIndex) =>
    set({
      compareMonthIndex: Math.min(MONTHS.length - 1, Math.max(0, compareMonthIndex)),
    }),
  highlightUnit: (highlightedUnitId) => set({ highlightedUnitId }),
  setWeightsOpen: (weightsOpen) => set({ weightsOpen }),
  dispatchAction: (action) =>
    set({
      pendingAction: { ...action, nonce: Date.now() },
      ...(action.kind === 'layer' && action.layerId ? { activeLayerId: action.layerId } : {}),
      ...(action.unitId ? { highlightedUnitId: action.unitId } : {}),
    }),
  clearPendingAction: () => set({ pendingAction: null }),
  reset: () =>
    set({
      selectedUnitId: null,
      selectedSiteId: null,
      highlightedUnitId: null,
      compare: false,
      weightsOpen: false,
    }),
}));
