import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowUpRight, Droplets, MapPin, Users } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getOverview } from '@/services/api/wsvi';
import { getMunicipalityStatus, getWeather } from '@/services/api/indicators';
import { getPublishedAdvisories } from '@/services/api/delivery';
import { getPublishedReports } from '@/services/api/reports';
import { getLatestIndicators } from '@/services/api/indicators';
import { MONTHS } from '@/data/seed/series';
import { monthShort, nf, relativeTime } from '@/lib/format';
import { MapCanvas } from '@/components/map/MapCanvas';
import { FloatingChat } from '@/components/map/FloatingChat';
import { Ring } from '@/components/ui/Ring';
import { Chip, StatusChip } from '@/components/ui/primitives';

export default function Dashboard() {
  const { t, c, language } = useI18n();
  const [panel, setPanel] = useState<'status' | 'advisories'>('status');
  const overview = useQuery({ queryKey: ['overview'], queryFn: getOverview });
  const municipalities = useQuery({ queryKey: ['municipality-status'], queryFn: getMunicipalityStatus });
  const weather = useQuery({ queryKey: ['weather', 'boac'], queryFn: () => getWeather('boac') });
  const advisories = useQuery({ queryKey: ['advisories', 'published'], queryFn: getPublishedAdvisories });
  const reports = useQuery({ queryKey: ['reports', 'published'], queryFn: getPublishedReports });
  const indicators = useQuery({ queryKey: ['indicators', 'latest'], queryFn: getLatestIndicators });

  const mean = overview.data?.mean ?? 0;
  const droughtLabel =
    mean >= 75
      ? c('Critical', 'Kritikal')
      : mean >= 50
        ? c('High', 'Mataas')
        : mean >= 25
          ? c('Moderate', 'Katamtaman')
          : c('Low', 'Mababa');
  const exposed = municipalities.data?.reduce((sum, m) => sum + m.municipality.population, 0) ?? 0;
  const latestAdvisory = advisories.data
    ?.slice()
    .sort((a, b) => (b.publishedAt ?? '').localeCompare(a.publishedAt ?? ''))[0];
  const publishedReports = reports.data?.length ?? 0;
  const boacIndicators = indicators.data?.['boac-river'];

  return (
    <div className="dashboard">
      <MapCanvas
        mode="public"
        showRail={false}
        showLegend={false}
        showScrubber={false}
        showInspector
        className="fullbleed"
        introPadding={{ top: 84, right: 408, bottom: 264, left: 24 }}
      />

      <div className="veil-top" />
      <div className="veil-bottom" />

      <header className="map-hud dashboard-hero">
        <div className="glass dashboard-hero-card">
          <div className="label">{t('nav.publicSurface')}</div>
          <h1 className="dashboard-title">
            {c('Island water security at a glance', 'Kalagayan ng seguridad ng tubig sa isla')}
          </h1>
          <p className="small muted dashboard-intro">
            {c(
              'Where water security is at risk in Marinduque, why, and which communities are exposed.',
              'Saan nasa panganib ang seguridad ng tubig sa Marinduque, bakit, at aling komunidad ang apektado.'
            )}
          </p>
          <div className="row-wrap" style={{ marginTop: 14, gap: 6 }}>
            <Chip tone={mean >= 50 ? 'high' : 'gain'} dot>
              {droughtLabel}
            </Chip>
            <Chip tone="outline">{monthShort(overview.data?.month ?? MONTHS[MONTHS.length - 1], language)}</Chip>
            <span className="small faint">
              {c('Updated', 'Na-update')} {overview.data ? relativeTime(new Date().toISOString(), language) : '—'}
            </span>
          </div>
          <div className="dashboard-hero-actions">
            <Link to="/map" className="btn btn-sm">
              <MapPin size={13} /> {t('nav.map')}
            </Link>
            <Link to="/advisories" className="btn btn-sm btn-ghost">
              <ArrowUpRight size={13} /> {t('nav.advisories')}
            </Link>
          </div>
        </div>
      </header>

      <aside className="map-hud dashboard-side" aria-label={c('Island status', 'Kalagayan ng isla')}>
        <div className="glass dashboard-side-card">
          <div className="tabs dashboard-tabs">
            <button
              type="button"
              className={`tab ${panel === 'status' ? 'active' : ''}`}
              onClick={() => setPanel('status')}
            >
              {c('Municipalities', 'Mga munisipyo')}
            </button>
            <button
              type="button"
              className={`tab ${panel === 'advisories' ? 'active' : ''}`}
              onClick={() => setPanel('advisories')}
            >
              {t('nav.advisories')}
              <span className="count">{advisories.data?.length ?? 0}</span>
            </button>
          </div>

          <div className="dashboard-side-scroll">
            {panel === 'status' ? (
              <>
                {municipalities.isLoading && <div className="small faint">…</div>}
                {(municipalities.data ?? []).map((row) => (
                  <Link
                    key={row.municipality.id}
                    to={`/municipalities/${row.municipality.id}`}
                    className="dashboard-row"
                  >
                    <div className="grow">
                      <div className="dashboard-row-title">{row.municipality.name}</div>
                      <div className="small faint">
                        {nf(row.municipality.population)} · {c('WSVI', 'WSVI')} {row.meanScore.toFixed(1)}
                      </div>
                    </div>
                    <StatusChip status={row.class} />
                  </Link>
                ))}
                <div className="dashboard-weather">
                  <span className="small faint">
                    {c('Weather', 'Panahon')}: {weather.data?.current.condition ?? '—'} ·{' '}
                    {weather.data ? `${weather.data.current.tempC.toFixed(1)}°C` : '—'}
                  </span>
                  <Link to="/weather" className="btn-link" style={{ fontSize: 11 }}>
                    {t('nav.weather')} <ArrowUpRight size={11} />
                  </Link>
                </div>
              </>
            ) : (
              <div>
                {(advisories.data ?? []).slice(0, 6).map((advisory) => (
                  <Link key={advisory.id} to={`/advisories/${advisory.id}`} className="dashboard-row">
                    <div className="grow">
                      <div className="dashboard-row-title">
                        {language === 'tl' ? advisory.titleTl : advisory.title}
                      </div>
                      <div className="small faint">
                        {advisory.audience} ·{' '}
                        {advisory.publishedAt ? relativeTime(advisory.publishedAt, language) : '—'}
                      </div>
                    </div>
                    <ArrowUpRight size={14} className="faint" />
                  </Link>
                ))}
                {latestAdvisory && (
                  <Link to={`/advisories/${latestAdvisory.id}`} className="btn btn-sm btn-ghost" style={{ marginTop: 8 }}>
                    {t('common.viewAll')}
                  </Link>
                )}
              </div>
            )}
          </div>

          <div className="dashboard-side-foot">
            <Link to="/reports" className="dashboard-foot-link">
              {publishedReports} {c('published reports', 'nailathalang ulat')}
            </Link>
          </div>
        </div>
      </aside>

      <section className="map-hud dashboard-indicators" aria-label={c('Island indicators', 'Mga indikasyon ng isla')}>
        <div className="glass dashboard-indicator-card">
          <div className="between dashboard-indicator-head">
            <div className="label">{c('Island indicators', 'Mga indikasyon ng isla')}</div>
            <Link to="/map" className="btn-link" style={{ fontSize: 11 }}>
              {t('common.viewMap')} <ArrowUpRight size={11} />
            </Link>
          </div>
          <div className="rings dashboard-rings">
            <Ring
              size="M"
              value={mean}
              label={c('Vulnerability', 'Kahinaan')}
              tone="var(--accent)"
            />
            <Ring
              size="M"
              value={boacIndicators?.rainfallMm ?? 0}
              max={320}
              label={c('Rainfall, Boac', 'Ulan, Boac')}
              unit="mm"
              tone="var(--priority-2)"
            />
            <Ring
              size="M"
              value={overview.data?.highCriticalShare ?? 0}
              label={c('High or Critical', 'Mataas o Kritikal')}
              unit="%"
              tone={overview.data && overview.data.highCriticalShare > 50 ? 'var(--sev-high)' : 'var(--sev-low)'}
            />
          </div>
          <div className="dashboard-facts">
            <span className="small faint">
              <Users size={12} style={{ verticalAlign: -2 }} /> {nf(exposed)} {c('residents', 'residente')}
            </span>
            <span className="small faint">
              <Droplets size={12} style={{ verticalAlign: -2 }} /> {overview.data?.unitCount ?? 0}{' '}
              {c('sub-watersheds', 'sub-watershed')}
            </span>
          </div>
        </div>
      </section>

      <FloatingChat />

      <div className="print-only">
        <h1>GeoNode — island water security summary</h1>
        <p>
          Mean WSVI {mean.toFixed(1)}. {overview.data?.unitCount} sub-watersheds assessed.
        </p>
      </div>
    </div>
  );
}
