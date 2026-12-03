import clsx from 'clsx';
import { Moon, Satellite, Sun } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useMap } from '@/store/map';
import { LAYER_UI, PUBLIC_LAYER_IDS } from './layers';
import type { BasemapKey } from '@/data/seed/geo';

const BASEMAP_ITEMS: { id: BasemapKey; icon: typeof Sun; label: string }[] = [
  { id: 'satellite', icon: Satellite, label: 'map.satellite' },
  { id: 'dark', icon: Moon, label: 'map.dark' },
  { id: 'light', icon: Sun, label: 'map.light' },
];

const GROUPS = ['map.conditions', 'map.waterSecurity', 'map.interventions'] as const;

export function LayerRail({ mode }: { mode: 'denr' | 'public' }) {
  const { t } = useI18n();
  const { activeLayerId, setActiveLayer, basemap, setBasemap } = useMap();
  const layers = LAYER_UI.filter((layer) => {
    if (mode === 'public' && !PUBLIC_LAYER_IDS.includes(layer.id)) return false;
    return true;
  });

  return (
    <div className="layer-rail" role="toolbar" aria-label={t('map.layers')}>
      <div className="rail-group-label">{t('map.basemap')}</div>
      {BASEMAP_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={clsx('rail-item', basemap === item.id && 'active')}
          onClick={() => setBasemap(item.id)}
          aria-pressed={basemap === item.id}
          title={t(item.label)}
        >
          <item.icon size={18} />
          <span>{t(item.label)}</span>
        </button>
      ))}
      {GROUPS.map((group) => {
        const items = layers.filter((layer) => layer.groupKey === group);
        if (!items.length) return null;
        return (
          <div key={group}>
            <div className="rail-group-label">{t(group)}</div>
            {items.map((layer) => (
              <button
                key={layer.id}
                type="button"
                className={clsx('rail-item', activeLayerId === layer.id && 'active')}
                onClick={() => setActiveLayer(layer.id)}
                aria-pressed={activeLayerId === layer.id}
                title={t(`layer.${layer.id}` as never, layer.id)}
              >
                <layer.icon size={18} />
                <span>{t(`layer.${layer.id}` as never, layer.id)}</span>
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
