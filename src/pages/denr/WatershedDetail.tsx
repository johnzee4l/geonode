import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Map as MapIcon } from 'lucide-react';
import { ReferenceLine } from 'recharts';
import { useI18n } from '@/i18n';
import { UNITS, MUNICIPALITY_BY_ID } from '@/data/seed/geo';
import { monthShort } from '@/lib/format';
import { getLatestWsvi, getUnitHistory } from '@/services/api/wsvi';
import { getIndicators } from '@/services/api/indicators';
import { getRecommendations } from '@/services/api/recommendations';
import { getValidations } from '@/services/api/validations';
import { getZonesForUnit } from '@/services/api/zones';
import { getSiteForUnit } from '@/services/api/priority';
import type { Zone } from '@/types/domain';
import { DRIVER_LABELS } from '@/services/engine/wsvi';
import {
  Banner,
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';
import { Ring } from '@/components/ui/Ring';
import { LineTrend } from '@/components/ui/charts';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { CLASS_COLORS } from '@/components/map/layers';
import { useMap } from '@/store/map';

type Metric = 'ndvi' | 'ndmi' | 'rainfallMm' | 'spi3' | 'soilMoisture' | 'mndwi';

const METRICS: { id: Metric; label: string; unit: string }[] = [
  { id: 'ndvi', label: 'NDVI', unit: '' },
  { id: 'ndmi', label: 'NDMI', unit: '' },
  { id: 'rainfallMm', label: 'Rainfall', unit: 'mm' },
  { id: 'spi3', label: 'SPI-3', unit: '' },
  { id: 'soilMoisture', label: 'Soil moisture', unit: 'm³/m³' },
  { id: 'mndwi', label: 'Surface water', unit: '' },
];

export default function WatershedDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const unit = UNITS.find((u) => u.id === id);
  const [metric, setMetric] = useState<Metric>('ndvi');
  const latest = useQuery({ queryKey: ['latest-wsvi'], queryFn: getLatestWsvi });
  const history = useQuery({
    queryKey: ['unit-history', id],
    queryFn: () => getUnitHistory(id),
    enabled: !!unit,
  });
  const indicators = useQuery({
    queryKey: ['indicators', id],
    queryFn: () => getIndicators(id),
    enabled: !!unit,
  });
  const recommendations = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });
  const validations = useQuery({ queryKey: ['validations'], queryFn: getValidations });
  const zones = useQuery({ queryKey: ['zones', id], queryFn: () => getZonesForUnit(id), enabled: !!unit });
  const sites = useQuery({ queryKey: ['sites', id], queryFn: () => getSiteForUnit(id), enabled: !!unit });
  const selectUnit = useMap((s) => s.selectUnit);

  if (!unit) {
    return (
      <div className="page">
        <Banner>{c('This sub-watershed does not exist.', 'Wala ang sub-watershed na ito.')}</Banner>
      </div>
    );
  }

  const result = latest.data?.byUnit[unit.id];
  const recs = (recommendations.data ?? []).filter((r) => r.unitId === unit.id);
  const linked = (validations.data ?? []).filter(
    (v) => recs.some((r) => r.id === v.targetId) || (sites.data ?? []).some((s) => s.id === v.targetId)
  );
  const points = indicators.data ?? [];
  const series = (history.data ?? []).slice(-24).map((row) => ({
    month: monthShort(row.month, language),
    score: row.score,
  }));
  const metricData = points.slice(-24).map((p) => ({
    month: monthShort(p.month, language),
    value: p[metric] as number,
  }));
  const activeMetric = METRICS.find((m) => m.id === metric)!;

  const zoneRows: Column<Zone>[] = [
    {
      key: 'name',
      header: c('Zone', 'Zone'),
      render: (zone) => (
        <div>
          <div className="primary">{zone.name}</div>
          <div className="small faint">{zone.kind === 'recharge' ? c('Recharge', 'Recharge') : c('Retention', 'Retention')}</div>
        </div>
      ),
      sortValue: (zone) => zone.name,
    },
    {
      key: 'class',
      header: c('Class', 'Kategorya'),
      render: (zone) => <StatusChip status={zone.class} />,
      sortValue: (zone) => zone.class,
    },
    {
      key: 'confidence',
      header: t('common.confidence'),
      render: (zone) => <Chip tone="outline">{zone.confidence}</Chip>,
      sortValue: (zone) => zone.confidence,
    },
    {
      key: 'note',
      header: c('Field note', 'Tala sa field'),
      render: (zone) => <span className="small muted">{zone.confidenceNote ?? '—'}</span>,
    },
  ];

  return (
    <div className="page stack-24">
      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <Link to="/app/watersheds" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('nav.watersheds')}
        </Link>
        <div className="row" style={{ gap: 8 }}>
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => selectUnit(unit.id)}
          >
            <MapIcon size={13} /> {c('Show on map', 'Ipakita sa mapa')}
          </button>
          <Chip tone="outline">{monthShort(latest.data?.month ?? '')}</Chip>
        </div>
      </div>
      <PageHead
        kicker={c('Sub-watershed', 'Sub-watershed')}
        title={unit.name}
        subtitle={`${unit.municipalityIds
          .map((m) => MUNICIPALITY_BY_ID[m]?.name)
          .join(', ')} · ${unit.areaKm2} km² · ${c('assessed monthly', 'sinusuri kada buwan')}`}
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="surface" style={{ padding: 22 }}>
          <div className="row" style={{ gap: 20 }}>
            <Ring
              size="L"
              value={result?.score ?? 0}
              tone={CLASS_COLORS[(result?.class ?? 'Low') as 'Low']}
              label={c('WSVI this month', 'WSVI ngayong buwan')}
              caption={result ? t(`status.${result.class}` as never, result.class) : ''}
            />
            <div style={{ flex: 1 }}>
              <div className="label">{c('Top drivers', 'Pangunahing driver')}</div>
              {(result?.drivers ?? []).map((driver) => (
                <div key={driver.key} style={{ marginTop: 10 }}>
                  <div className="between">
                    <span className="small">{DRIVER_LABELS[driver.key]}</span>
                    <span className="mono small">{driver.contribution.toFixed(1)}%</span>
                  </div>
                  <div style={{ height: 4, background: 'var(--surface-3)', borderRadius: 999, marginTop: 4 }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, (driver.contribution / Math.max(1, result?.drivers[0]?.contribution ?? 1)) * 100)}%`,
                        background: 'var(--accent)',
                        borderRadius: 999,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="grid-3" style={{ marginTop: 20 }}>
            <div>
              <div className="label">{c('Area', 'Lawak')}</div>
              <div style={{ fontSize: 18 }}>{unit.areaKm2} km²</div>
              <div className="small faint">{c('assessed extent', 'sinuring lawak')}</div>
            </div>
            <div>
              <div className="label">{c('Recommendations', 'Rekomendasyon')}</div>
              <div style={{ fontSize: 18 }}>{recs.length}</div>
              <div className="small faint">{recs.filter((r) => r.status === 'Approved').length} {c('approved', 'aprubado')}</div>
            </div>
            <div>
              <div className="label">{c('Field validations', 'Field validation')}</div>
              <div style={{ fontSize: 18 }}>{linked.length}</div>
              <div className="small faint">{linked.filter((v) => v.followUp).length} {c('follow-up', 'follow-up')}</div>
            </div>
          </div>
        </div>
        <div className="surface" style={{ padding: 22 }}>
          <div className="between">
            <h2>{c('Monthly vulnerability', 'Buwanang kahinaan')}</h2>
            <span className="small faint">{c('24 months', '24 na buwan')}</span>
          </div>
          <LineTrend
            data={series}
            xKey="month"
            height={230}
            yDomain={[0, 100]}
            series={[{ key: 'score', label: c('WSVI', 'WSVI') }]}
            referenceLine={
              <ReferenceLine
                y={50}
                stroke="var(--sev-high)"
                strokeDasharray="4 4"
                strokeOpacity={0.55}
              />
            }
          />
          <div className="small faint">
            {c('Dashed line marks the High threshold at 50.', 'Ang putol na linya ay High threshold sa 50.')}
          </div>
        </div>
      </div>

      <section>
        <div className="section-title">
          <h2>{c('Indicator series', 'Serye ng indicator')}</h2>
          <div className="tabs" role="tablist">
            {METRICS.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={metric === m.id}
                className={`tab${metric === m.id ? ' active' : ''}`}
                onClick={() => setMetric(m.id)}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <LineTrend
            data={metricData}
            xKey="month"
            height={220}
            unit={activeMetric.unit ? ` ${activeMetric.unit}` : undefined}
            series={[{ key: 'value', label: activeMetric.label }]}
          />
          <Trust
            source="Sentinel-2 · CHIRPS · ERA5-Land"
            date={monthShort(latest.data?.month ?? '')}
            resolution={c('10 m optical, 5.5 km rainfall', '10 m optical, 5.5 km rainfall')}
            cadence={c('Monthly composite', 'Buwanang composite')}
          />
        </div>
      </section>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <section>
          <div className="section-title">
            <h2>{c('Recharge and retention zones', 'Recharge at retention zone')}</h2>
            <span className="small faint">{zones.data?.length ?? 0} {c('zones', 'zone')}</span>
          </div>
          {zones.isLoading && <Skeleton height={160} />}
          {zones.data && (
            <DataTable
              rows={zones.data}
              columns={zoneRows}
              rowKey={(zone) => zone.id}
              pageSize={4}
              hideFooter
              emptyTitle={c('No zones mapped for this unit', 'Walang zone para sa yunit na ito')}
            />
          )}
          <Banner tone="warn">
            {c(
              'Geology is not available for this unit. Recharge and retention zones carry reduced confidence and require field validation.',
              'Walang geology para sa yunit na ito. Mababa ang kumpiyansa ng recharge at retention zone at kailangan ng field validation.'
            )}
          </Banner>
        </section>
        <section>
          <div className="section-title">
            <h2>{c('Priority sites', 'Priority site')}</h2>
            <span className="small faint">{sites.data?.length ?? 0}</span>
          </div>
          {(sites.data ?? []).map((site) => (
            <div key={site.id} className="surface" style={{ padding: 14, marginBottom: 8 }}>
              <div className="between">
                <div>
                  <div>{site.name}</div>
                  <div className="small faint">
                    {site.barangayName} · {c('impact index', 'index ng epekto')} {site.impact.toFixed(2)} ·{' '}
                    {c('feasibility index', 'index ng posibilidad')} {site.feasibility.toFixed(2)}
                  </div>
                </div>
                <StatusChip status={site.klass} />
              </div>
              <div className="between" style={{ marginTop: 8 }}>
                <span className="small muted">{site.recommendedType}</span>
                <span className="mono small">{site.score.toFixed(1)}</span>
              </div>
            </div>
          ))}
          {!sites.isLoading && (sites.data ?? []).length === 0 && (
            <p className="small muted">{c('No priority site in this unit.', 'Walang priority site sa yunit na ito.')}</p>
          )}
        </section>
      </div>

      <section>
        <div className="section-title">
          <h2>{c('Recommendations for this unit', 'Rekomendasyon para sa yunit na ito')}</h2>
          <Link to="/app/recommendations" className="btn btn-sm btn-ghost">
            {c('All recommendations', 'Lahat ng rekomendasyon')} <ArrowUpRight size={12} />
          </Link>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>{c('Recommendation', 'Rekomendasyon')}</th>
                <th>{t('common.confidence')}</th>
                <th>{c('Agencies', 'Ahensya')}</th>
                <th>{t('common.status')}</th>
                <th>{t('common.updated')}</th>
              </tr>
            </thead>
            <tbody>
              {recs.map((rec) => (
                <tr key={rec.id}>
                  <td>
                    <Link to={`/app/recommendations/${rec.id}`} className="primary">
                      {rec.type}
                    </Link>
                    <div className="small faint">{rec.evidence[0]}</div>
                  </td>
                  <td>
                    <Chip tone="outline">{rec.confidence}</Chip>
                  </td>
                  <td className="small muted">{rec.agencies.join(', ')}</td>
                  <td>
                    <StatusChip status={rec.status} />
                  </td>
                  <td className="small faint">{monthShort(rec.updatedAt.slice(0, 7), language)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {recs.length === 0 && (
          <p className="small muted">{c('No recommendation has been raised yet.', 'Wala pang rekomendasyong naisulong.')}</p>
        )}
      </section>

      <div className="trust">
        <Trust
          source="GeoNode assessment engine"
          date={monthShort(latest.data?.month ?? '')}
          cadence={c('Recomputed on weight change', 'Kinukuwenta muli kapag nagbago ang timbang')}
          confidence={result ? `${result.score.toFixed(1)} / 100` : undefined}
        />
      </div>
    </div>
  );
}
