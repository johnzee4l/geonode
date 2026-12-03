import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { MapContainer, Marker, TileLayer } from 'react-leaflet';
import L from 'leaflet';
import { Battery, Radio, Signal, WifiOff } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getSensors, type SensorWithSeries } from '@/services/api/sensors';
import { MUNICIPALITY_BY_ID, UNITS } from '@/data/seed/geo';
import { relativeTime } from '@/lib/format';
import {
  Banner,
  Chip,
  Kpi,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';
import { LineTrend } from '@/components/ui/charts';

const stationIcon = (selected: boolean, offline: boolean) =>
  L.divIcon({
    className: '',
    html: `<div class="pin ${offline ? 'offline' : 'sensor'}${selected ? ' selected' : ''}" aria-hidden="true"></div>`,
    iconSize: selected ? [20, 20] : [12, 12],
    iconAnchor: selected ? [10, 10] : [6, 6],
  });

const unitFor = (sensor: SensorWithSeries) =>
  sensor.type === 'rain' ? 'mm' : sensor.type === 'soil' ? 'm³/m³' : 'm';

export default function Sensors() {
  const { t, c, language } = useI18n();
  const sensors = useQuery({ queryKey: ['sensors'], queryFn: getSensors });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected =
    (sensors.data ?? []).find((s) => s.id === selectedId) ?? sensors.data?.[0] ?? null;
  const online = (sensors.data ?? []).filter((s) => s.status === 'Online').length;

  const chart = (selected?.series ?? []).map((point) => ({
    time: new Date(point.at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }),
    value: point.value,
  }));

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.delivery')}
        title={t('nav.sensors')}
        subtitle={c(
          'Six field stations report rainfall, soil moisture and water level. A station that has not reported within its cadence is shown offline.',
          'Anim na field station ang nag-uulat ng ulan, halumigmig ng lupa at lebel ng tubig. Ang station na hindi nag-ulat sa takdang oras ay offline.'
        )}
        actions={
          <>
            <Chip tone="gain">{online} {c('online', 'online')}</Chip>
            <Chip tone="outline">{(sensors.data ?? []).length - online} {c('offline', 'offline')}</Chip>
          </>
        }
      />

      {sensors.isLoading && <Skeleton height={300} />}

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="surface" style={{ padding: 8, height: 430 }}>
          <MapContainer
            center={[13.4, 121.95]}
            zoom={10}
            scrollWheelZoom={false}
            attributionControl={false}
            style={{ height: '100%', width: '100%', borderRadius: 12 }}
          >
            <TileLayer
              url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
              attribution="Esri"
            />
            {(sensors.data ?? []).map((sensor) => (
              <Marker
                key={sensor.id}
                position={sensor.position}
                icon={stationIcon(selected?.id === sensor.id, sensor.status === 'Offline')}
                eventHandlers={{ click: () => setSelectedId(sensor.id) }}
              >
              </Marker>
            ))}
          </MapContainer>
        </div>

        <div className="stack">
          {selected && (
            <div className="surface" style={{ padding: 20 }}>
              <div className="between">
                <div>
                  <div className="label">{c('Station', 'Station')}</div>
                  <h2 style={{ marginTop: 4 }}>{selected.name}</h2>
                  <div className="small faint">
                    {MUNICIPALITY_BY_ID[selected.municipalityId]?.name} ·{' '}
                    {UNITS.find((u) => u.id === selected.unitId)?.name}
                  </div>
                </div>
                <StatusChip status={selected.status} />
              </div>
              <div className="grid-3" style={{ marginTop: 16 }}>
                <div>
                  <div className="label">{c('Rain, 24 h', 'Ulan, 24 h')}</div>
                  <div className="mono" style={{ fontSize: 20 }}>{selected.latest.rainMm} mm</div>
                </div>
                <div>
                  <div className="label">{c('Soil moisture', 'Halumigmig ng lupa')}</div>
                  <div className="mono" style={{ fontSize: 20 }}>{selected.latest.soilMoisture.toFixed(2)}</div>
                </div>
                <div>
                  <div className="label">{c('Water level', 'Lebel ng tubig')}</div>
                  <div className="mono" style={{ fontSize: 20 }}>{selected.latest.waterLevelM.toFixed(2)} m</div>
                </div>
              </div>
              <div className="row-wrap" style={{ marginTop: 12, gap: 12 }}>
                <span className="small faint">
                  <Battery size={12} style={{ verticalAlign: -1 }} /> {selected.battery}%
                </span>
                <span className="small faint">
                  <Signal size={12} style={{ verticalAlign: -1 }} /> {selected.signal}%
                </span>
                <span className="small faint">
                  {selected.status === 'Offline' ? (
                    <>
                      <WifiOff size={12} style={{ verticalAlign: -1 }} />{' '}
                      {relativeTime(selected.lastSeenAt, language)}
                    </>
                  ) : (
                    <>
                      <Radio size={12} style={{ verticalAlign: -1 }} />{' '}
                      {relativeTime(selected.lastSeenAt, language)}
                    </>
                  )}
                </span>
              </div>
              <div style={{ marginTop: 14 }}>
                <LineTrend
                  data={chart}
                  xKey="time"
                  height={180}
                  unit={unitFor(selected)}
                  series={[{ key: 'value', label: `${selected.name} · ${selected.type}` }]}
                />
              </div>
            </div>
          )}
          <div className="grid-2">
            <div className="surface" style={{ padding: 16 }}>
              <Kpi label={c('Reporting cadence', 'Cadence ng pag-uulat')} value="3 h" note={c('station telemetry', 'telemetry ng station')} />
            </div>
            <div className="surface" style={{ padding: 16 }}>
              <Kpi label={c('Stations', 'Mga station')} value={sensors.data?.length ?? 0} note={c('rain, soil and water', 'ulan, lupa at tubig')} />
            </div>
          </div>
        </div>
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{c('Station', 'Station')}</th>
              <th>{c('Type', 'Uri')}</th>
              <th>{c('Municipality', 'Munisipyo')}</th>
              <th>{t('common.status')}</th>
              <th>{c('Battery', 'Baterya')}</th>
              <th>{c('Signal', 'Signal')}</th>
              <th>{c('Last report', 'Huling ulat')}</th>
            </tr>
          </thead>
          <tbody>
            {(sensors.data ?? []).map((sensor) => (
              <tr
                key={sensor.id}
                className="clickable"
                onClick={() => setSelectedId(sensor.id)}
              >
                <td className="primary">{sensor.name}</td>
                <td className="small muted">
                  {sensor.type === 'rain' ? c('Rain gauge', 'Rain gauge') : sensor.type === 'soil' ? c('Soil probe', 'Soil probe') : c('Water level', 'Lebel ng tubig')}
                </td>
                <td className="small muted">{MUNICIPALITY_BY_ID[sensor.municipalityId]?.name}</td>
                <td><StatusChip status={sensor.status} /></td>
                <td className="num">{sensor.battery}%</td>
                <td className="num">{sensor.signal}%</td>
                <td className="small faint">{relativeTime(sensor.lastSeenAt, language)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(sensors.data ?? []).some((s) => s.status === 'Offline') && (
        <Banner tone="warn">
          {c(
            'An offline station is not an absent hazard. Readings are withheld rather than interpolated, and the monthly assessment notes the gap.',
            'Ang offline na station ay hindi kawalan ng panganib. Hindi ipinapakita ang reading kaysa i-interpolate, at nababanggit ang gap sa buwanang pagtatasa.'
          )}
        </Banner>
      )}

      <Trust source="DENR-PENRO station telemetry" date={c('Live', 'Live')} cadence={c('Every three hours', 'Kada tatlong oras')} confidence={c('Field hardware', 'Field hardware')} />
    </div>
  );
}
