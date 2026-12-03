import { ChevronLeft, ChevronRight, GitCompareArrows, Minus, Plus } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useMap } from '@/store/map';
import { MONTHS } from '@/data/seed/series';
import { monthShort } from '@/lib/format';
import type { LayerMeta } from '@/types/domain';
import {
  CLASS_COLORS,
  CLASS_ORDER,
  RAMPS,
  LAYER_UI,
  zoneColor,
} from './layers';


export function MapZoom({ onZoomIn, onZoomOut }: { onZoomIn: () => void; onZoomOut: () => void }) {
  const { t } = useI18n();
  return (
    <div className="map-zoom glass" role="group" aria-label={t('map.basemap')}>
      <button type="button" onClick={onZoomIn} aria-label="Zoom in">
        <Plus size={16} />
      </button>
      <button type="button" onClick={onZoomOut} aria-label="Zoom out">
        <Minus size={16} />
      </button>
    </div>
  );
}

export function MonthScrubber() {
  const { t, language } = useI18n();
  const { monthIndex, setMonthIndex, compare, compareMonthIndex, setCompareMonthIndex } = useMap();
  const month = MONTHS[monthIndex];
  return (
    <div className="scrubber" style={{ minWidth: 340 }}>
      <div className="scrubber-head">
        <div>
          <div className="label">{t('map.monthScrubber')}</div>
          <div style={{ fontSize: 15, fontWeight: 500 }}>{monthShort(month, language)}</div>
        </div>
        <div className="row" style={{ gap: 4 }}>
          <button
            type="button"
            className="icon-btn"
            aria-label="Previous month"
            onClick={() => setMonthIndex(monthIndex - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label="Next month"
            onClick={() => setMonthIndex(monthIndex + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>
      <input
        type="range"
        min={0}
        max={MONTHS.length - 1}
        value={monthIndex}
        aria-label={t('map.monthScrubber')}
        onChange={(event) => setMonthIndex(Number(event.target.value))}
      />
      <div className="scrubber-ticks">
        <span>{MONTHS[0]}</span>
        <span>{MONTHS[MONTHS.length - 1]}</span>
      </div>
      {compare && (
        <>
          <div className="between" style={{ marginTop: 4 }}>
            <span className="label">{t('map.before')}</span>
            <span className="small mono">{compareMonthIndex < monthIndex ? monthShort(MONTHS[compareMonthIndex], language) : monthShort(month, language)}</span>
          </div>
          <input
            type="range"
            min={0}
            max={MONTHS.length - 1}
            value={compareMonthIndex}
            aria-label="Compare month"
            onChange={(event) => setCompareMonthIndex(Number(event.target.value))}
          />
        </>
      )}
    </div>
  );
}

export function MapLegend({
  meta,
  mode,
  divider,
  setDivider,
  onZoomIn,
  onZoomOut,
}: {
  meta?: LayerMeta;
  mode: 'denr' | 'public';
  divider: number;
  setDivider: (value: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
}) {
  const { t, c, language } = useI18n();
  const { activeLayerId, opacity, setOpacity, compare, toggleCompare } = useMap();
  const layer = LAYER_UI.find((l) => l.id === activeLayerId);
  const isZones = layer?.kind === 'zones';
  const isSites = layer?.kind === 'sites' || layer?.kind === 'projects';

  const swatches = () => {
    if (activeLayerId === 'wsvi') {
      return (
        <div className="legend">
          {CLASS_ORDER.map((klass) => (
            <div className="legend-row" key={klass}>
              <span className="legend-swatch" style={{ background: CLASS_COLORS[klass] }} />
              {t(`status.${klass}` as never, klass)}
            </div>
          ))}
        </div>
      );
    }
    if (isZones) {
      const palette = ['High', 'Moderate', 'Low'].map((klass) => ({
        klass,
        color: zoneColor(activeLayerId as 'recharge' | 'retention', klass),
      }));
      return (
        <div className="legend">
          {palette.map((item) => (
            <div className="legend-row" key={item.klass}>
              <span className="legend-swatch" style={{ background: item.color }} />
              {t(`status.${item.klass}` as never, item.klass)}
            </div>
          ))}
        </div>
      );
    }
    if (isSites) {
      return (
        <div className="legend">
          <div className="legend-row">
            <span className="pin site" style={{ width: 8, height: 8, boxShadow: 'none' }} />
            {c('Priority site', 'Priority site')}
          </div>
        </div>
      );
    }
    const ramp = RAMPS[
      activeLayerId === 'soil-moisture'
        ? 'soil'
        : activeLayerId === 'surface-water'
          ? 'water'
          : activeLayerId === 'air-quality'
            ? 'air'
            : activeLayerId === 'exposure'
              ? 'exposure'
              : activeLayerId === 'coastal'
                ? 'coastal'
                : activeLayerId === 'temperature'
                  ? 'temperature'
                  : activeLayerId === 'rainfall'
                    ? 'rainfall'
                    : 'ndvi'
    ];
    return (
      <div className="legend">
        <div className="row" style={{ gap: 0 }}>
          {ramp.map((color) => (
            <span key={color} style={{ flex: 1, height: 8, background: color }} />
          ))}
        </div>
        <div className="between small faint">
          <span>{c('Lower', 'Mababa')}</span>
          <span>{c('Higher', 'Mataas')}</span>
        </div>
      </div>
    );
  };

  return (
    <div
      className="glass"
      style={{ borderRadius: 16, padding: '12px 14px', minWidth: 212, maxWidth: 320 }}
    >
      <div className="section-title" style={{ marginBottom: 8 }}>
        <div>
          <div className="label">{meta?.group ?? t('map.layers')}</div>
          <div style={{ fontSize: 13, fontWeight: 500 }}>
            {meta?.label ?? t(`layer.${activeLayerId}` as never, activeLayerId)}
          </div>
        </div>
        <div className="map-zoom" style={{ display: 'none' }}>
          <button type="button" onClick={onZoomIn} aria-label="Zoom in">
            <Plus size={14} />
          </button>
          <button type="button" onClick={onZoomOut} aria-label="Zoom out">
            <Minus size={14} />
          </button>
        </div>
      </div>
      {swatches()}
      {meta && (
        <div className="legend-provenance">
          <div className="label">{c('Source', 'Pinagmulan')}</div>
          <div className="legend-source">{meta.source}</div>
          <div className="legend-meta mono">
            <span>{meta.date}</span>
            <span>{meta.resolution}</span>
            <span>
              {meta.confidence} {c('confidence', 'kumpiyansa')}
            </span>
          </div>
        </div>
      )}
      {!isSites && (
        <div className="opacity-row" style={{ padding: '8px 0 0' }}>
          <span className="label" style={{ minWidth: 54 }}>
            {t('common.opacity')}
          </span>
          <input
            type="range"
            min={10}
            max={100}
            value={Math.round(opacity * 100)}
            aria-label={t('common.opacity')}
            onChange={(event) => setOpacity(Number(event.target.value) / 100)}
          />
        </div>
      )}
      {layer?.kind === 'polygon' && mode === 'denr' && (
        <div className="between" style={{ marginTop: 6 }}>
          <span className="small faint">{c('Before and after', 'Bago at pagkatapos')}</span>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={toggleCompare}
            aria-pressed={compare}
            style={{ color: compare ? 'var(--accent)' : undefined }}
          >
            <GitCompareArrows size={13} /> {compare ? c('On', 'On') : c('Off', 'Off')}
          </button>
        </div>
      )}
      {compare && (
        <div style={{ marginTop: 4 }}>
          <div className="between small faint" style={{ marginBottom: 2 }}>
            <span>{c('Divider', 'Divider')}</span>
            <span className="mono">{divider}%</span>
          </div>
          <input
            type="range"
            min={5}
            max={95}
            value={divider}
            aria-label="Compare divider"
            onChange={(event) => setDivider(Number(event.target.value))}
          />
        </div>
      )}
      {mode === 'public' && activeLayerId === 'wsvi' && (
        <div style={{ marginTop: 6 }}>
          <span className="chip chip-outline">
            {c('Published status', 'Nailathalang katayuan')}
          </span>
        </div>
      )}
    </div>
  );
}
