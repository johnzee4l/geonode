import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  MapContainer,
  Marker,
  Pane,
  Polygon,
  TileLayer,
  Tooltip,
  useMap,
} from 'react-leaflet';
import L from 'leaflet';
import clsx from 'clsx';
import type { Zone } from '@/types/domain';
import { BASEMAPS, ISLAND_RING, MUNICIPALITIES, MUNICIPALITY_BY_ID, UNITS } from '@/data/seed/geo';
import { MONTHS } from '@/data/seed/series';
import { useI18n } from '@/i18n';
import { useMap as useMapStore } from '@/store/map';
import { getGeography } from '@/services/api/geo';
import { getMapMonth } from '@/services/api/wsvi';
import { getPrioritySites } from '@/services/api/priority';
import { getZones } from '@/services/api/zones';
import { getProjects } from '@/services/api/delivery';
import { monthShort } from '@/lib/format';
import { LAYER_UI, zoneColor, type LayerId, type MapData } from './layers';
import { IndicatorPolygons, MapDefs } from './IndicatorPolygons';
import { LayerRail } from './LayerRail';
import { MapLegend, MapZoom, MonthScrubber } from './MapHud';
import { MapInspector } from './MapInspector';

const MAP_CENTER: [number, number] = [13.39, 121.96];
const MAP_BOUNDS = L.latLngBounds([13.04, 121.5], [13.74, 122.36]);

let leafletMap: L.Map | null = null;

function MapBridge() {
  const map = useMap();
  useEffect(() => {
    leafletMap = map;
    return () => {
      if (leafletMap === map) leafletMap = null;
    };
  }, [map]);
  return null;
}

function MapActions() {
  const map = useMap();
  const pending = useMapStore((s) => s.pendingAction);
  const clear = useMapStore((s) => s.clearPendingAction);
  const selectUnit = useMapStore((s) => s.selectUnit);
  useEffect(() => {
    if (!pending) return;
    if (pending.unitId) {
      const unit = UNITS.find((u) => u.id === pending.unitId);
      if (unit) {
        const bounds = L.geoJSON(unit.geometry).getBounds();
        map.flyToBounds(bounds, {
          paddingTopLeft: [90, 90],
          paddingBottomRight: [440, 90],
          maxZoom: 11,
          duration: 1.4,
        });
        selectUnit(unit.id);
      }
    }
    clear();
  }, [pending, map, selectUnit, clear]);
  return null;
}

function SelectionFocus() {
  const map = useMap();
  const selectedUnitId = useMapStore((s) => s.selectedUnitId);
  const selectedSiteId = useMapStore((s) => s.selectedSiteId);
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const lastUnit = useRef<string | null>(null);
  const lastPoint = useRef<string | null>(null);

  useEffect(() => {
    if (!selectedUnitId || selectedUnitId === lastUnit.current) return;
    lastUnit.current = selectedUnitId;
    const unit = UNITS.find((u) => u.id === selectedUnitId);
    if (!unit) return;
    const bounds = L.geoJSON(unit.geometry).getBounds();
    map.flyToBounds(bounds, {
      paddingTopLeft: [90, 90],
      paddingBottomRight: [440, 120],
      maxZoom: 11,
      duration: 1.4,
    });
  }, [selectedUnitId, map]);

  useEffect(() => {
    const site = sites.data?.find((s) => s.id === selectedSiteId);
    if (!site || site.id === lastPoint.current) return;
    lastPoint.current = site.id;
    map.flyTo(site.position, 12, { duration: 1.2 });
  }, [selectedSiteId, sites.data, map]);

  return null;
}

function IntroFit({
  top = 72,
  right = 60,
  bottom = 150,
  left = 88,
}: {
  top?: number;
  right?: number;
  bottom?: number;
  left?: number;
}) {
  const map = useMap();
  const fitted = useRef(false);
  useEffect(() => {
    if (fitted.current) return;
    fitted.current = true;
    const bounds = L.latLngBounds(ISLAND_RING.map(([lng, lat]) => [lat, lng]));
    map.fitBounds(bounds, {
      paddingTopLeft: [left, top],
      paddingBottomRight: [right, bottom],
      maxZoom: 10.75,
      animate: true,
      duration: 1.4,
    });
  }, [map, top, right, bottom, left]);
  return null;
}

function CurtainPane() {
  const map = useMap();
  useEffect(() => {
    const pane = map.getPane('curtain') ?? map.createPane('curtain');
    pane.style.zIndex = '380';
  }, [map]);
  return null;
}

function CurtainClip({ percent }: { percent: number }) {
  const map = useMap();
  useEffect(() => {
    const pane = map.getPane('curtain');
    if (pane) pane.style.clipPath = `inset(0 0 0 ${percent}%)`;
    return () => {
      if (pane) pane.style.clipPath = '';
    };
  }, [map, percent]);
  return null;
}

const toLatLngs = (geometry: { coordinates: [number, number][][] }) =>
  geometry.coordinates[0].map(([lng, lat]) => [lat, lng] as [number, number]);

const pinIcon = (kind: string, label?: string, selected?: boolean) =>
  L.divIcon({
    className: '',
    html: selected
      ? `<div class="pin selected" aria-hidden="true">${label ?? ''}</div>`
      : `<div class="pin ${kind}" aria-hidden="true"></div>`,
    iconSize: selected ? [34, 34] : [12, 12],
    iconAnchor: selected ? [17, 17] : [6, 6],
  });

export function MapCanvas({
  mode,
  showRail = true,
  showLegend = true,
  showScrubber = true,
  showInspector = true,
  interactive = true,
  className,
  introPadding,
}: {
  mode: 'denr' | 'public';
  showRail?: boolean;
  showLegend?: boolean;
  showScrubber?: boolean;
  showInspector?: boolean;
  interactive?: boolean;
  className?: string;
  introPadding?: { top?: number; right?: number; bottom?: number; left?: number };
}) {
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const {
    basemap,
    activeLayerId,
    opacity,
    monthIndex,
    compare,
    compareMonthIndex,
    selectedUnitId,
    selectedSiteId,
    selectUnit,
    selectSite,
    setActiveLayer,
  } = useMapStore();
  const [divider, setDivider] = useState(52);

  const layer = LAYER_UI.find((l) => l.id === activeLayerId) ?? LAYER_UI[0];
  const month = MONTHS[monthIndex];
  const compareMonth = MONTHS[compareMonthIndex];

  const geo = useQuery({ queryKey: ['geography'], queryFn: getGeography });
  const data = useQuery({ queryKey: ['map-month', month], queryFn: () => getMapMonth(month) });
  const compareData = useQuery({
    queryKey: ['map-month', compareMonth],
    queryFn: () => getMapMonth(compareMonth),
    enabled: compare,
  });
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const zones = useQuery({ queryKey: ['zones'], queryFn: () => getZones() });
  const projects = useQuery({
    queryKey: ['projects'],
    queryFn: getProjects,
    enabled: mode === 'denr',
  });
  const exposureByUnit = useMemo(() => {
    const map: Record<string, number> = {};
    UNITS.forEach((unit) => {
      const munis = new Set(unit.municipalityIds);
      map[unit.id] =
        geo.data?.barangays
          .filter((b) => munis.has(b.municipalityId))
          .reduce((a, b) => a + b.population, 0) ?? 0;
    });
    return map;
  }, [geo.data]);

  const unitPopulations = exposureByUnit;
  const unitCropland = useMemo(() => {
    const map: Record<string, number> = {};
    UNITS.forEach((unit) => {
      const munis = new Set(unit.municipalityIds);
      map[unit.id] =
        geo.data?.barangays
          .filter((b) => munis.has(b.municipalityId))
          .reduce((a, b) => a + b.croplandHa, 0) ?? 0;
    });
    return map;
  }, [geo.data]);

  const mapData = data.data as MapData | undefined;
  const compareMapData = compareData.data as MapData | undefined;
  const zonesData: Zone[] = zones.data ?? [];
  const meta = geo.data?.layers.find((l) => l.id === activeLayerId);
  const selection = selectedUnitId || selectedSiteId;

  const closeInspector = () => {
    selectUnit(null);
    selectSite(null);
  };

  const basemapConfig = BASEMAPS[basemap];

  return (
    <div className={clsx('map-canvas', className)} data-basemap={basemap}>
      <MapContainer
        center={MAP_CENTER}
        zoom={10}
        minZoom={9}
        maxZoom={18}
        zoomControl={false}
        attributionControl={false}
        zoomSnap={0.25}
        zoomDelta={0.5}
        wheelPxPerZoomLevel={90}
        preferCanvas={false}
        maxBounds={MAP_BOUNDS}
        maxBoundsViscosity={0.8}
        style={{ position: 'absolute', inset: 0 }}
        keyboard
      >
        <MapBridge />
        <MapActions />
        <SelectionFocus />
        <Pane name="analysis" style={{ zIndex: 250 }} />
        <MapDefs />
        {compare && <CurtainClip percent={divider} />}
        <IntroFit {...(introPadding ?? (className === 'embedded' ? { top: 16, right: 16, bottom: 16, left: 16 } : {}))} />
        <Pane name="basemap" style={{ zIndex: 200 }}>
          <TileLayer
            key={basemap}
            url={basemapConfig.url}
            maxNativeZoom={basemapConfig.maxNativeZoom}
            maxZoom={18}
            attribution={basemapConfig.attribution}
          />
        </Pane>
        <CurtainPane />
        {layer.kind === 'polygon' && (
          <IndicatorPolygons
            data={mapData}
            compareData={compareMapData}
            compare={compare}
            activeLayerId={activeLayerId as LayerId}
            opacity={opacity}
            selectedUnitId={selectedUnitId}
            onSelect={selectUnit}
            interactive={interactive}
            language={language}
            exposureByUnit={exposureByUnit}
            zones={zonesData}
            showLabels
          />
        )}
        {(activeLayerId === 'recharge' || activeLayerId === 'retention') &&
          zonesData
            .filter((zone) => zone.kind === activeLayerId)
            .map((zone) => (
              <Fragment key={zone.id}>
                <Polygon
                  positions={toLatLngs(zone.geometry)}
                  pathOptions={{
                    className: 'gm-zone-body',
                    color: 'rgba(7,10,12,0.82)',
                    weight: 1,
                    opacity: 0.7,
                    fillColor: zoneColor(zone.kind, zone.class),
                    fillOpacity: Math.min(0.58, opacity * 0.6),
                  }}
                  eventHandlers={{
                    click: () => {
                      if (interactive) selectUnit(zone.unitId);
                    },
                  }}
                >
                  <Tooltip className="map-tip" sticky>
                    <strong>{zone.name}</strong>
                    <br />
                    {zone.class} {zone.kind} · {zone.confidence} {c('confidence', 'kumpiyansa')}
                  </Tooltip>
                </Polygon>
                <Polygon
                  positions={toLatLngs(zone.geometry)}
                  pathOptions={{
                    className: 'gm-zone-texture',
                    stroke: false,
                    fillColor: 'url(#gm-tex-grain)',
                    fillOpacity: Math.min(0.4, opacity * 0.4),
                    interactive: false,
                  }}
                />
                <Polygon
                  positions={toLatLngs(zone.geometry)}
                  pathOptions={{
                    className: 'gm-zone-line',
                    color: 'rgba(235,241,239,0.55)',
                    weight: 0.7,
                    opacity: 0.65,
                    fill: false,
                    interactive: false,
                  }}
                />
              </Fragment>
            ))}
        {activeLayerId === 'priority' &&
          (sites.data ?? []).map((site, index) => (
            <Marker
              key={site.id}
              position={site.position}
              icon={pinIcon('site', String(index + 1), selectedSiteId === site.id)}
              eventHandlers={{
                click: () => {
                  if (interactive) selectSite(site.id);
                  else navigate(`/municipalities/${site.municipalityId}`);
                },
              }}
            >
              <Tooltip className="map-tip" direction="top">
                <strong>
                  #{index + 1} {site.name}
                </strong>
                <br />
                {site.recommendedType}
                <br />
                {c('Score', 'Iskor')} {site.score.toFixed(1)}
              </Tooltip>
            </Marker>
          ))}
        {activeLayerId === 'projects' &&
          mode === 'denr' &&
          (projects.data ?? []).map((project) => {
            const municipality = MUNICIPALITY_BY_ID[project.municipalityId];
            if (!municipality) return null;
            return (
              <Marker
                key={project.id}
                position={municipality.center}
                icon={pinIcon('sensor')}
                eventHandlers={{ click: () => navigate(`/app/projects/${project.id}`) }}
              >
                <Tooltip className="map-tip" direction="top">
                  <strong>{project.name}</strong>
                  <br />
                  {project.status}
                </Tooltip>
              </Marker>
            );
          })}
      </MapContainer>

      {!mapData && (
        <div className="no-map-data" role="status">
          {t('common.loading')}
        </div>
      )}

      {showRail && (
        <div className="map-hud hud-tl">
          <LayerRail mode={mode} />
        </div>
      )}
      <div className="map-hud" style={{ top: 'var(--hud-top, 16px)', left: showRail ? 88 : 16, zIndex: 520 }}>
        <MapZoom
          onZoomIn={() => leafletMap?.zoomIn()}
          onZoomOut={() => leafletMap?.zoomOut()}
        />
      </div>
      {showLegend && (
        <div className="map-hud hud-bl" style={{ zIndex: 520 }}>
          <MapLegend
            meta={meta}
            mode={mode}
            divider={divider}
            setDivider={setDivider}
            onZoomIn={() => leafletMap?.zoomIn()}
            onZoomOut={() => leafletMap?.zoomOut()}
          />
        </div>
      )}
      {showScrubber && (
        <div
          className="map-hud map-scrubber"
          style={{ bottom: 20, left: '50%', transform: 'translateX(-50%)', zIndex: 520 }}
        >
          <MonthScrubber />
        </div>
      )}
      {compare && layer.kind === 'polygon' && (
        <>
          <div
            className="curtain"
            aria-hidden
            style={{ pointerEvents: 'none' }}
          >
            <div className="handle" style={{ left: `${divider}%` }} />
            <span className="curtain-label" style={{ left: 12 }}>
              {monthShort(compareMonth, language)}
            </span>
            <span className="curtain-label" style={{ right: 12 }}>
              {monthShort(month, language)}
            </span>
          </div>
        </>
      )}
      <div className="map-attribution" style={{ left: showRail ? 96 : 16 }}>
        {basemapConfig.attribution} · {c('Data', 'Datos')}: Sentinel-2, CHIRPS, Open-Meteo, PSA,
        WorldPop
      </div>
      {showInspector && selection && (
        <div
          className="map-hud"
          style={{ top: 'var(--hud-top, 16px)', right: 16, bottom: 16, zIndex: 540 }}
        >
          <MapInspector
            mode={mode}
            data={mapData}
            sites={sites.data ?? []}
            zones={zonesData}
            exposureByUnit={exposureByUnit}
            unitPopulations={unitPopulations}
            unitCropland={unitCropland}
            onClose={closeInspector}
          />
        </div>
      )}
      {mode === 'denr' && showLegend && !selection && (
        <div className="map-hud hud-tr" style={{ zIndex: 520 }}>
          <button
            type="button"
            className="glass"
            style={{
              borderRadius: 12,
              padding: '8px 12px',
              fontSize: 12,
              color: 'var(--text-secondary)',
            }}
            onClick={() => setActiveLayer('wsvi')}
          >
            {c('Water security vulnerability', 'Kahinaan sa seguridad ng tubig')}
          </button>
        </div>
      )}
    </div>
  );
}
