import { useEffect, useState } from 'react';
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { BASEMAPS } from '@/data/seed/geo';
import { c } from '@/lib/language';
import { useI18n } from '@/i18n';

const pin = L.divIcon({
  className: '',
  html: '<div class="pin selected" aria-hidden="true">+</div>',
  iconSize: [32, 32],
  iconAnchor: [16, 16],
});

function ClickHandler({ onPick }: { onPick: (latlng: [number, number]) => void }) {
  useMapEvents({
    click(event) {
      onPick([event.latlng.lat, event.latlng.lng]);
    },
  });
  return null;
}

function Recenter({ position }: { position: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.setView(position, map.getZoom(), { animate: true });
  }, [position, map]);
  return null;
}

export function LocationPicker({
  value,
  onChange,
  height = 240,
  defaultCenter = [13.45, 121.86],
}: {
  value: [number, number] | null;
  onChange: (value: [number, number]) => void;
  height?: number;
  defaultCenter?: [number, number];
}) {
  const { c: copy } = useI18n();
  const center = value ?? defaultCenter;
  return (
    <div style={{ position: 'relative', height, borderRadius: 12, overflow: 'hidden' }}>
      <MapContainer
        center={center as [number, number]}
        zoom={10}
        minZoom={9}
        maxZoom={17}
        zoomControl={false}
        attributionControl={false}
        style={{ position: 'absolute', inset: 0 }}
      >
        <TileLayer
          url={BASEMAPS.dark.url}
          maxNativeZoom={BASEMAPS.dark.maxNativeZoom}
          maxZoom={17}
        />
        <ClickHandler
          onPick={(latlng) => {
            onChange(latlng);
          }}
        />
        {value && <Marker position={value} icon={pin} />}
        <Recenter position={center as [number, number]} />
      </MapContainer>
      <div
        style={{
          position: 'absolute',
          left: 10,
          bottom: 10,
          zIndex: 500,
          background: 'var(--glass)',
          borderRadius: 8,
          padding: '4px 8px',
          fontSize: 10.5,
          color: 'var(--text-secondary)',
          pointerEvents: 'none',
        }}
      >
        {copy('Click the map to set the location', 'I-click ang mapa upang itakda ang lokasyon')}
      </div>
    </div>
  );
}

export const pickerCopy = c;
