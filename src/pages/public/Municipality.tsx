import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, MapPin, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getMunicipalityStatus } from '@/services/api/indicators';
import { getLatestWsvi } from '@/services/api/wsvi';
import { getPublishedAdvisories } from '@/services/api/delivery';
import { BARANGAYS, UNITS } from '@/data/seed/geo';
import { nf, monthShort, relativeTime } from '@/lib/format';
import {
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
  Banner,
} from '@/components/ui/primitives';
import { Ring } from '@/components/ui/Ring';
import { Sparkline } from '@/components/ui/charts';
import { CLASS_COLORS } from '@/components/map/layers';
import { MONTHS } from '@/data/seed/series';

export default function Municipality() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const statuses = useQuery({ queryKey: ['municipality-status'], queryFn: getMunicipalityStatus });
  const latest = useQuery({ queryKey: ['wsvi', 'latest'], queryFn: getLatestWsvi });
  const advisories = useQuery({ queryKey: ['advisories', 'published'], queryFn: getPublishedAdvisories });
  const row = statuses.data?.find((s) => s.municipality.id === id);
  const units = UNITS.filter((u) => u.municipalityIds.includes(id));
  const barangays = BARANGAYS.filter((b) => b.municipalityId === id);
  const relatedAdvisories = (advisories.data ?? []).filter((a) => a.municipalityIds.includes(id));

  if (statuses.isLoading) {
    return (
      <div className="page stack">
        <Skeleton height={32} width="40%" />
        <Skeleton height={200} />
      </div>
    );
  }

  if (!row) {
    return (
      <div className="page">
        <Banner>{c('Municipality not found.', 'Hindi mahanap ang munisipyo.')}</Banner>
      </div>
    );
  }

  const klass = row.class as 'Low' | 'Moderate' | 'High' | 'Critical';

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.municipalities')}
        title={row.municipality.name}
        subtitle={c(
          `Published water security status for ${row.municipality.name}, based on ${units.length} sub-watersheds.`,
          `Nailathalang kalagayan ng seguridad ng tubig sa ${row.municipality.name}, mula sa ${units.length} sub-watershed.`
        )}
        actions={
          <>
            <StatusChip status={row.class} />
            <Link to="/map" className="btn btn-sm">
              <MapPin size={13} /> {t('common.viewMap')}
            </Link>
          </>
        }
      />
      <div className="grid-3">
        <div className="surface" style={{ padding: 20 }}>
          <div className="row" style={{ alignItems: 'flex-start', gap: 18 }}>
            <Ring
              size="M"
              value={row.meanScore}
              tone={CLASS_COLORS[klass]}
              label="WSVI"
              ariaLabel={`Water security vulnerability ${row.meanScore}, ${row.class}`}
            />
            <div>
              <div className="label">{c('Mean vulnerability', 'Karaniwang kahinaan')}</div>
              <div className="small muted" style={{ marginTop: 4 }}>
                {monthShort(latest.data?.month ?? MONTHS[MONTHS.length - 1], language)}
              </div>
              <div className="small" style={{ marginTop: 8 }}>
                {c('Change since previous quarter', 'Pagbabago mula sa nakaraang quarter')}
              </div>
              <span className={`delta ${row.delta > 0 ? 'down' : 'up'}`} style={{ fontSize: 14 }}>
                {row.delta > 0 ? '▲' : '▼'} {Math.abs(row.delta).toFixed(1)}
              </span>
            </div>
          </div>
        </div>
        <div className="surface" style={{ padding: 20 }}>
          <div className="label">{c('Population and exposure', 'Populasyon at pagkakalantad')}</div>
          <div className="metric-xl" style={{ fontSize: 42, marginTop: 8 }}>
            {nf(row.municipality.population)}
          </div>
          <div className="small muted">
            {barangays.length} {c('barangays', 'barangay')} · {nf(barangays.reduce((a, b) => a + b.croplandHa, 0))} ha{' '}
            {c('cropland', 'taniman')}
          </div>
          <div className="row" style={{ marginTop: 12, gap: 6 }}>
            <Chip tone="outline">
              <Users size={11} /> {c('Exposed communities', 'Apektadong komunidad')}
            </Chip>
          </div>
        </div>
        <div className="surface" style={{ padding: 20 }}>
          <div className="label">{c('Rainfall versus normal', 'Ulan kumpara sa normal')}</div>
          <div className="row" style={{ alignItems: 'baseline', gap: 8, marginTop: 8 }}>
            <span className="metric-xl" style={{ fontSize: 42 }}>{row.latestRainfallMm}</span>
            <span className="small faint">mm</span>
          </div>
          <div className="small muted">
            {c('Normal near', 'Normal malapit sa')} {row.normalRainfallMm} mm ·{' '}
            {row.rainfallTrend === 'declining'
              ? c('declining', 'bumababa')
              : row.rainfallTrend === 'rising'
                ? c('rising', 'tumataas')
                : c('stable', 'stabil')}
          </div>
          <div style={{ marginTop: 12 }}>
            <Sparkline
              values={[0, 1, 2, 3, 4, 5, 6, 7].map((i) => row.latestRainfallMm * (0.7 + 0.1 * i))}
              width={220}
              height={30}
              label={c('Rainfall trend', 'Takbo ng ulan')}
            />
          </div>
        </div>
      </div>

      <section>
        <div className="section-title">
          <h2>{c('Sub-watershed status', 'Kalagayan ng sub-watershed')}</h2>
          <span className="small faint">{c('Published classes', 'Nailathalang kategorya')}</span>
        </div>
        <div className="grid-2">
          {units.map((unit) => {
            const result = latest.data?.byUnit[unit.id];
            return (
              <div key={unit.id} className="surface" style={{ padding: 18 }}>
                <div className="between">
                  <div>
                    <div style={{ fontWeight: 500 }}>{unit.name}</div>
                    <div className="small faint">
                      {unit.areaKm2.toFixed(1)} km² · {unit.municipalityIds.length}{' '}
                      {c('municipalities', 'munisipalidad')}
                    </div>
                  </div>
                  <StatusChip status={result?.class ?? 'Low'} />
                </div>
                <div className="between" style={{ marginTop: 12 }}>
                  <span className="small muted">{c('Vulnerability index', 'Index ng kahinaan')}</span>
                  <span className="mono">{(result?.score ?? 0).toFixed(1)}</span>
                </div>
                <div className="small muted" style={{ marginTop: 6 }}>
                  {c(
                    'Plain-language result: published class with seasonal context.',
                    'Resulta sa simpleng salita: nailathalang kategorya na may konteksto ng panahon.'
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section>
        <div className="section-title">
          <h2>{c('Advisories for this municipality', 'Mga abiso para sa munisipalidad')}</h2>
          <Link to="/advisories" className="btn-link" style={{ fontSize: 12 }}>
            {t('common.viewAll')} <ArrowUpRight size={12} />
          </Link>
        </div>
        {relatedAdvisories.length === 0 && (
          <p className="small muted">{c('No published advisory at the moment.', 'Walang nailathalang abiso sa ngayon.')}</p>
        )}
        {relatedAdvisories.map((advisory) => (
          <Link key={advisory.id} to={`/advisories/${advisory.id}`} className="list-row" style={{ color: 'inherit' }}>
            <div className="grow">
              <div style={{ color: 'var(--text-primary)' }}>
                {language === 'tl' ? advisory.titleTl : advisory.title}
              </div>
              <div className="small faint">
                {advisory.audience} ·{' '}
                {advisory.publishedAt ? relativeTime(advisory.publishedAt, language) : ''}
              </div>
            </div>
            <ArrowUpRight size={14} className="faint" />
          </Link>
        ))}
      </section>

      <div className="trust">
        <Trust
          source="Sentinel-2 · CHIRPS · Open-Meteo · PSA · WorldPop"
          date={monthShort(latest.data?.month ?? '', language)}
          confidence={c('Screening result', 'Resulta ng screening')}
        />
      </div>
    </div>
  );
}
