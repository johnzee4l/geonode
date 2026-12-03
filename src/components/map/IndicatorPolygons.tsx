import { Fragment, useEffect, useMemo, useState } from 'react';
import { Marker, Polygon, Tooltip, useMap } from 'react-leaflet';
import L from 'leaflet';
import type { Language } from '@/types/domain';
import { UNITS } from '@/data/seed/geo';
import { layerValue, type LayerId, type MapData } from './layers';

const DEFS = `
  <linearGradient id="gm-sheen" x1="0" y1="0" x2="0.55" y2="1">
    <stop offset="0" stop-color="#ffffff" stop-opacity="0.16"/>
    <stop offset="0.58" stop-color="#ffffff" stop-opacity="0.035"/>
    <stop offset="1" stop-color="#ffffff" stop-opacity="0"/>
  </linearGradient>
  <pattern id="gm-tex-critical" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
    <line x1="0" y1="0" x2="0" y2="7" stroke="var(--text-primary)" stroke-opacity="0.2" stroke-width="0.9"/>
  </pattern>
  <pattern id="gm-tex-high" width="8" height="8" patternUnits="userSpaceOnUse">
    <circle cx="2" cy="2" r="0.85" fill="var(--text-primary)" fill-opacity="0.2"/>
  </pattern>
  <pattern id="gm-tex-moderate" width="11" height="11" patternUnits="userSpaceOnUse">
    <circle cx="2.5" cy="2.5" r="0.7" fill="var(--text-primary)" fill-opacity="0.14"/>
  </pattern>
  <pattern id="gm-tex-low" width="14" height="14" patternUnits="userSpaceOnUse">
    <path d="M0 14L14 0" stroke="var(--text-primary)" stroke-opacity="0.07" stroke-width="0.8"/>
  </pattern>
  <pattern id="gm-tex-grain" width="16" height="16" patternUnits="userSpaceOnUse">
    <path d="M0 16L16 0" stroke="var(--text-primary)" stroke-opacity="0.055" stroke-width="0.7"/>
  </pattern>
`;

export function MapDefs() {
  const map = useMap();
  useEffect(() => {
    const container = map.getContainer();
    const attach = () => {
      container.querySelectorAll('svg').forEach((svg) => {
        if (svg.querySelector('defs#gm-map-defs')) return;
        const defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
        defs.setAttribute('id', 'gm-map-defs');
        defs.innerHTML = DEFS;
        svg.insertBefore(defs, svg.firstChild);
      });
    };
    attach();
    const observer = new MutationObserver(attach);
    observer.observe(container, { childList: true, subtree: true });
    return () => {
      observer.disconnect();
      container.querySelectorAll('defs#gm-map-defs').forEach((defs) => defs.remove());
    };
  }, [map]);
  return null;
}

const shortName = (name: string) => name.replace(/\s+(River|Creek)$/i, '');

const labelValue = (layer: LayerId, value: number) =>
  layer === 'ndvi' || layer === 'soil-moisture' || layer === 'surface-water'
    ? value.toFixed(2)
    : layer === 'exposure'
      ? `${Math.round(value / 1000)}k`
      : layer === 'wsvi'
        ? value.toFixed(1)
        : Math.round(value).toLocaleString('en-PH');

interface PolygonLayerProps {
  data?: MapData;
  activeLayerId: LayerId;
  opacity: number;
  selectedUnitId: string | null;
  onSelect: (id: string) => void;
  interactive: boolean;
  language: Language;
  exposureByUnit: Record<string, number>;
  zones: Parameters<typeof layerValue>[3];
  pane: 'analysis' | 'curtain';
  compare?: boolean;
}

function PolygonLayer({
  data,
  activeLayerId,
  opacity,
  selectedUnitId,
  onSelect,
  interactive,
  language,
  exposureByUnit,
  zones,
  pane,
  compare = false,
}: PolygonLayerProps) {
  const map = useMap();
  const renderer = useMemo(() => L.svg({ padding: 0.35, pane }), [pane]);
  const fillOpacity = Math.min(0.72, 0.2 + opacity * 0.5);

  useEffect(() => {
    renderer.addTo(map);
    return () => {
      if (map.hasLayer(renderer)) renderer.remove();
    };
  }, [map, renderer]);

  return (
    <>
      {UNITS.map((unit) => {
        const value = layerValue(activeLayerId, unit.id, data, zones, exposureByUnit, language);
        const selected = !compare && selectedUnitId === unit.id;
        const klass = activeLayerId === 'wsvi' ? (data?.byUnit[unit.id]?.class ?? 'Low').toLowerCase() : 'grain';
        const positions = unit.geometry.coordinates[0].map(
          ([lng, lat]) => [lat, lng] as [number, number]
        );
        return (
          <Fragment key={`${compare ? 'before' : 'after'}-${unit.id}-${activeLayerId}`}>
            {selected && (
              <Polygon
                positions={positions}
                renderer={renderer}
                interactive={false}
                pathOptions={{
                  stroke: true,
                  color: 'var(--accent)',
                  weight: 9,
                  opacity: 0.18,
                  fill: false,
                  className: 'gm-poly-glow',
                }}
              />
            )}
            <Polygon
              positions={positions}
              renderer={renderer}
              pathOptions={{
                stroke: false,
                fillColor: value.color,
                fillOpacity: selected ? Math.min(0.86, fillOpacity + 0.12) : fillOpacity,
                className: `gm-poly-body${selected ? ' is-selected' : ''}`,
              }}
              eventHandlers={{
                click: () => {
                  if (interactive && !compare) onSelect(unit.id);
                },
              }}
            >
              <Tooltip className="map-tip gm-tip" sticky>
                <strong>{unit.name}</strong>
                <br />
                {value.label}
                <br />
                <span className="gm-tip-meta">{unit.areaKm2.toFixed(1)} km²</span>
              </Tooltip>
            </Polygon>
            <Polygon
              positions={positions}
              renderer={renderer}
              interactive={false}
              pathOptions={{
                stroke: false,
                fillColor: 'url(#gm-sheen)',
                fillOpacity: 0.85,
                className: 'gm-poly-sheen',
              }}
            />
            <Polygon
              positions={positions}
              renderer={renderer}
              interactive={false}
              pathOptions={{
                stroke: false,
                fillColor: `url(#gm-tex-${klass})`,
                fillOpacity: 0.9,
                className: 'gm-poly-texture',
              }}
            />
            <Polygon
              positions={positions}
              renderer={renderer}
              interactive={false}
              pathOptions={{
                stroke: true,
                color: selected ? 'var(--accent)' : 'var(--text-primary)',
                weight: selected ? 2.2 : 0.8,
                opacity: selected ? 1 : 0.34,
                fill: false,
                className: 'gm-poly-line',
              }}
            />
          </Fragment>
        );
      })}
    </>
  );
}

export function IndicatorPolygons({
  data,
  compareData,
  compare,
  activeLayerId,
  opacity,
  selectedUnitId,
  onSelect,
  interactive,
  language,
  exposureByUnit,
  zones,
  showLabels,
}: {
  data?: MapData;
  compareData?: MapData;
  compare?: boolean;
  activeLayerId: LayerId;
  opacity: number;
  selectedUnitId: string | null;
  onSelect: (id: string) => void;
  interactive: boolean;
  language: Language;
  exposureByUnit: Record<string, number>;
  zones: Parameters<typeof layerValue>[3];
  showLabels: boolean;
}) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  const [viewTick, setViewTick] = useState(0);
  useEffect(() => {
    const sync = () => setZoom(map.getZoom());
    const moved = () => setViewTick((tick) => tick + 1);
    map.on('zoomend', sync);
    map.on('moveend', moved);
    return () => {
      map.off('zoomend', sync);
      map.off('moveend', moved);
    };
  }, [map]);

  const labels = useMemo(() => {
    if (!showLabels || zoom < 9.5) return [];
    const size = map.getSize();
    const placed: { x: number; y: number; w: number; h: number }[] = [];
    const ordered = [...UNITS].sort((a, b) => {
      if (a.id === selectedUnitId) return -1;
      if (b.id === selectedUnitId) return 1;
      return b.areaKm2 - a.areaKm2;
    });
    return ordered.filter((unit) => {
      const point = map.latLngToContainerPoint([unit.center[0], unit.center[1]]);
      if (point.x < 60 || point.y < 40 || point.x > size.x - 60 || point.y > size.y - 40) return false;
      const box = { x: point.x - 56, y: point.y - 17, w: 112, h: 34 };
      const collides = placed.some(
        (other) =>
          box.x < other.x + other.w &&
          box.x + box.w > other.x &&
          box.y < other.y + other.h &&
          box.y + box.h > other.y
      );
      if (collides && unit.id !== selectedUnitId) return false;
      placed.push(box);
      return true;
    });
  }, [map, zoom, viewTick, showLabels, selectedUnitId]);

  return (
    <>
      {compare && compareData && (
        <PolygonLayer
          data={compareData}
          activeLayerId={activeLayerId}
          opacity={opacity}
          selectedUnitId={selectedUnitId}
          onSelect={onSelect}
          interactive={false}
          language={language}
          exposureByUnit={exposureByUnit}
          zones={zones}
          pane="curtain"
          compare
        />
      )}
      <PolygonLayer
        data={data}
        activeLayerId={activeLayerId}
        opacity={opacity}
        selectedUnitId={selectedUnitId}
        onSelect={onSelect}
        interactive={interactive}
        language={language}
        exposureByUnit={exposureByUnit}
        zones={zones}
        pane="analysis"
      />
      {labels.map((unit) => {
          const value = layerValue(activeLayerId, unit.id, data, zones, exposureByUnit, language);
          const selected = selectedUnitId === unit.id;
          const icon = L.divIcon({
            className: 'gm-label-wrap',
            html: `<div class="gm-label${selected ? ' is-selected' : ''}"><span>${shortName(unit.name)}</span><b>${labelValue(activeLayerId, value.value)}</b></div>`,
            iconSize: [104, 26],
            iconAnchor: [52, 13],
          });
          return (
            <Marker
              key={`label-${unit.id}`}
              position={unit.center}
              icon={icon}
              keyboard={false}
              eventHandlers={{ click: () => interactive && onSelect(unit.id) }}
            />
          );
        })}
    </>
  );
}
