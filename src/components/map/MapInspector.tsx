import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpRight,
  BadgeCheck,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import type { PrioritySite, Zone } from '@/types/domain';
import { useI18n } from '@/i18n';
import { useMap } from '@/store/map';
import { useSession, hasFlag } from '@/store/session';
import { useUi } from '@/store/ui';
import { getUnitHistory } from '@/services/api/wsvi';
import { getIndicators } from '@/services/api/indicators';
import { getRecommendations, createRecommendationFromSite } from '@/services/api/recommendations';
import { getReports as getDenrReports } from '@/services/api/reports';
import type { RankedSite } from '@/services/api/priority';
import { UNITS, MUNICIPALITY_BY_ID } from '@/data/seed/geo';
import { CLASS_COLORS, CLASS_ORDER, type MapData } from './layers';
import {
  Banner,
  Button,
  Chip,
  IconButton,
  StatusChip,
  Tabs,
  Trust,
} from '@/components/ui/primitives';
import { Ring } from '@/components/ui/Ring';
import { BarRow, Sparkline } from '@/components/ui/charts';
import { ChatPanel } from '@/components/chat/ChatPanel';
import { fixed, monthShort } from '@/lib/format';

export function MapInspector({
  mode,
  data,
  sites,
  zones,
  exposureByUnit,
  unitPopulations,
  unitCropland,
  onClose,
}: {
  mode: 'denr' | 'public';
  data?: MapData;
  sites: RankedSite[];
  zones: Zone[];
  exposureByUnit: Record<string, number>;
  unitPopulations: Record<string, number>;
  unitCropland: Record<string, number>;
  onClose: () => void;
}) {
  const { t, c } = useI18n();
  const { selectedUnitId, selectedSiteId } = useMap();
  const [tab, setTab] = useState('site');
  const unit = UNITS.find((u) => u.id === selectedUnitId);
  const site = sites.find((s) => s.id === selectedSiteId);

  const history = useQuery({
    queryKey: ['unit-history', unit?.id, data?.byUnit[unit?.id ?? '']?.score],
    queryFn: () => getUnitHistory(unit!.id),
    enabled: !!unit,
  });
  const indicators = useQuery({
    queryKey: ['unit-indicators', unit?.id],
    queryFn: () => getIndicators(unit!.id),
    enabled: !!unit,
  });
  const recommendations = useQuery({
    queryKey: ['recommendations'],
    queryFn: getRecommendations,
    enabled: !!unit && mode === 'denr',
  });
  const reports = useQuery({
    queryKey: ['reports'],
    queryFn: getDenrReports,
    enabled: !!unit && mode === 'denr',
  });

  if (!unit && !site) return null;

  return (
    <aside className="inspector" aria-label={t('map.inspector')}>
      <div className="inspector-head">
        <div className="grow">
          <div className="label">
            {unit ? c('Sub-watershed', 'Sub-watershed') : c('Priority site', 'Priority site')}
          </div>
          <h2 style={{ fontSize: 19, lineHeight: '27px', marginTop: 2 }}>
            {unit?.name ?? site?.name ?? ''}
          </h2>
          {site && (
            <div className="small faint" style={{ marginTop: 2 }}>
              {site.unitName} · {site.municipalityName}
            </div>
          )}
        </div>
        <StatusChip
          status={unit ? (data?.byUnit[unit.id]?.class ?? 'Low') : (site?.klass ?? 'Low')}
        />
        <IconButton label={t('common.close')} onClick={onClose}>
          <X size={17} />
        </IconButton>
      </div>
      {mode === 'denr' && unit && (
        <div style={{ padding: '0 20px' }}>
          <Tabs
            items={[
              { id: 'site', label: c('Site', 'Pook') },
              { id: 'brief', label: c('Brief', 'Buod') },
              { id: 'chat', label: t('chat.title') },
            ]}
            active={tab}
            onChange={setTab}
          />
        </div>
      )}
      <div className="inspector-body">
        {unit && tab === 'site' && (
          <UnitDetails
            mode={mode}
            unitId={unit.id}
            data={data}
            zones={zones}
            pop={unitPopulations[unit.id] ?? 0}
            cropland={unitCropland[unit.id] ?? 0}
            exposure={exposureByUnit[unit.id] ?? 0}
            history={history.data?.map((r) => r.score) ?? []}
            indicatorSeries={indicators.data ?? []}
            recommendations={recommendations.data ?? []}
            sites={sites}
          />
        )}
        {unit && tab === 'brief' && mode === 'denr' && (
          <BriefPanel unitId={unit.id} reports={reports.data ?? []} />
        )}
        {unit && tab === 'chat' && mode === 'denr' && (
          <div style={{ height: 460 }}>
            <ChatPanel compact />
          </div>
        )}
        {site && <SiteDetails site={site} mode={mode} />}
      </div>
    </aside>
  );
}

function UnitDetails({
  mode,
  unitId,
  data,
  zones,
  pop,
  cropland,
  exposure,
  history,
  indicatorSeries,
  recommendations,
  sites,
}: {
  mode: 'denr' | 'public';
  unitId: string;
  data?: MapData;
  zones: Zone[];
  pop: number;
  cropland: number;
  exposure: number;
  history: number[];
  indicatorSeries: { ndvi: number; ndmi: number; rainfallMm: number; soilMoisture: number; spi3: number; tempC: number }[];
  recommendations: { id: string; type: string; status: string }[];
  sites: RankedSite[];
}) {
  const { t, c, language } = useI18n();
  const result = data?.byUnit[unitId];
  const indicator = data?.indicators[unitId];
  const unit = UNITS.find((u) => u.id === unitId)!;
  const unitZones = zones.filter((z) => z.unitId === unitId);
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const [creating, setCreating] = useState(false);
  const unitSites = sites.filter((s) => s.unitId === unitId);
  const topRec = recommendations[0];

  if (!result) {
    return <div className="skeleton skeleton-line" style={{ height: 240 }} />;
  }

  const plain = (() => {
    switch (result.class) {
      case 'Low':
        return c(
          'Water supply is currently stable. Continue routine monitoring and protect the existing recharge areas.',
          'Stable ang suplay ng tubig sa ngayon. Ipagpatuloy ang regular na pagsubaybay at protektahan ang mga recharge area.'
        );
      case 'Moderate':
        return c(
          'Dry-season pressure is building. Households on shallow wells and rainfed farms should be watched as rainfall declines.',
          'Dumarami ang presyon sa dry season. Bantayan ang mga sambahayang umaasa sa mababaw na balon at rainfed farms habang bumababa ang ulan.'
        );
      case 'High':
        return c(
          'Water supply is likely to be stressed in the dry season. Exposed farms and households should be prioritised for support.',
          'Malamang na ma-stress ang suplay ng tubig sa dry season. Bigyan ng prayoridad ang mga apektadong bukid at sambahayan.'
        );
      default:
        return c(
          'Critical pressure on water supply. Immediate field validation and short-term water delivery should be assessed with the municipal LGU.',
          'Kritikal ang presyon sa suplay ng tubig. Dapat tasahin agad ang field validation at panandaliang paghahatid ng tubig kasama ang LGU.'
        );
    }
  })();

  return (
    <>
      <div className="row" style={{ alignItems: 'flex-start', gap: 18 }}>
        <Ring
          size="M"
          value={result.score}
          label="WSVI"
          tone={CLASS_COLORS[result.class]}
          ariaLabel={`Water security vulnerability ${result.score}, ${result.class}`}
        />
        <div className="grow">
          <div className="label">{c('Current assessment', 'Kasalukuyang pagtatasa')}</div>
          <div className="small muted" style={{ marginTop: 4 }}>
            {data ? monthShort(data.month, language) : ''} · {unit.areaKm2.toFixed(1)} km²
          </div>
          <div className="row" style={{ marginTop: 8, gap: 6 }}>
            <Chip tone="outline">{unit.municipalityIds.map((id) => MUNICIPALITY_BY_ID[id]?.name).join(', ')}</Chip>
          </div>
        </div>
      </div>
      <p className="small muted">{plain}</p>
      <div className="inspector-facts">
        <div className="fact">
          <div className="label">{c('Rainfall', 'Ulan')}</div>
          <div className="fact-value">{Math.round(indicator?.rainfallMm ?? 0)} mm</div>
        </div>
        <div className="fact">
          <div className="label">SPI-3</div>
          <div className="fact-value">{fixed(indicator?.spi3 ?? 0, 2)}</div>
        </div>
        <div className="fact">
          <div className="label">NDVI</div>
          <div className="fact-value">{fixed(indicator?.ndvi ?? 0, 2)}</div>
        </div>
        <div className="fact">
          <div className="label">{c('Soil moisture', 'Halumigmig ng lupa')}</div>
          <div className="fact-value">{fixed(indicator?.soilMoisture ?? 0, 2)}</div>
        </div>
        <div className="fact">
          <div className="label">{c('Exposed population', 'Apektadong populasyon')}</div>
          <div className="fact-value">{pop.toLocaleString('en-PH')}</div>
        </div>
        <div className="fact">
          <div className="label">{c('Cropland', 'Taniman')}</div>
          <div className="fact-value">{cropland.toLocaleString('en-PH')} ha</div>
        </div>
      </div>
      {mode === 'denr' && (
        <div>
          <div className="inspector-section-title">
            <span className="label">{c('Top three drivers', 'Tatlong pangunahing salik')}</span>
          </div>
          {result.drivers.map((driver) => (
            <BarRow
              key={driver.key}
              label={t(`driver.${driver.key}` as never, driver.key)}
              value={driver.contribution}
              max={20}
              valueLabel={`${driver.contribution.toFixed(1)} pts`}
            />
          ))}
        </div>
      )}
      <div>
        <div className="inspector-section-title">
          <span className="label">{c('NDVI, 36 months', 'NDVI, 36 buwan')}</span>
          <span className="small faint">{c('Seasonal baseline applied', 'Ginamit ang seasonal baseline')}</span>
        </div>
        <Sparkline
          values={indicatorSeries.map((p) => p.ndvi)}
          width={320}
          height={40}
          label={c('Vegetation index history', 'Kasaysayan ng vegetation index')}
        />
        {history.length > 1 && (
          <div className="row" style={{ marginTop: 8, gap: 12 }}>
            <span className="small faint">{c('WSVI range', 'Saklaw ng WSVI')}</span>
            <span className="mono small">
              {Math.min(...history).toFixed(0)}–{Math.max(...history).toFixed(0)}
            </span>
          </div>
        )}
      </div>
      <div>
        <div className="inspector-section-title">
          <span className="label">{c('Recharge and retention', 'Recharge at retention')}</span>
        </div>
        {unitZones.map((zone) => (
          <div key={zone.id} className="list-row">
            <div className="grow">
              <div style={{ fontSize: 13 }}>{zone.name}</div>
              <div className="small faint">
                {zone.kind === 'recharge' ? c('Recharge', 'Recharge') : c('Retention', 'Retention')} ·{' '}
                {zone.confidence} {c('confidence', 'kumpiyansa')}
              </div>
            </div>
            <Chip tone={zone.class === 'High' ? 'accent' : zone.class === 'Moderate' ? 'outline' : ''}>
              {t(`status.${zone.class}` as never, zone.class)}
            </Chip>
          </div>
        ))}
        {unitZones.some((z) => z.confidenceNote) && (
          <p className="small faint" style={{ marginTop: 6 }}>
            {unitZones.find((z) => z.confidenceNote)?.confidenceNote}
          </p>
        )}
      </div>
      {mode === 'denr' && (
        <div>
          <div className="inspector-section-title">
            <span className="label">{c('Recommendations', 'Mga rekomendasyon')}</span>
            <span className="small faint">{recommendations.length}</span>
          </div>
          {recommendations.slice(0, 3).map((rec) => (
            <div className="list-row" key={rec.id}>
              <div className="grow">
                <div style={{ fontSize: 13 }}>{rec.type}</div>
              </div>
              <StatusChip status={rec.status} />
            </div>
          ))}
          {recommendations.length === 0 && (
            <p className="small faint">{c('No recommendations recorded for this unit.', 'Walang rekomendasyon para sa yunit na ito.')}</p>
          )}
          {topRec && hasFlag(user, 'analyst') && (
            <Button
              size="sm"
              variant="ghost"
              loading={creating}
              onClick={async () => {
                setCreating(true);
                try {
                  await createRecommendationFromSite(unitSites[0].id, user!.id);
                  toast(c('Recommendation created.', 'Nagawa ang rekomendasyon.'), 'success');
                } catch {
                  toast(c('Could not create the recommendation.', 'Hindi nagawa ang rekomendasyon.'), 'error');
                } finally {
                  setCreating(false);
                }
              }}
              icon={<Target size={13} />}
              disabled={unitSites.length === 0}
            >
              {c('Create recommendation', 'Gumawa ng rekomendasyon')}
            </Button>
          )}
        </div>
      )}
      <div className="row-wrap" style={{ gap: 8 }}>
        {mode === 'denr' ? (
          <>
            <Link to={`/app/watersheds/${unitId}`} className="btn btn-sm btn-primary">
              {c('Open assessment', 'Buksan ang pagtatasa')} <ArrowUpRight size={13} />
            </Link>
            <Link to={`/app/recommendations`} className="btn btn-sm btn-ghost">
              {c('Recommendations', 'Mga rekomendasyon')}
            </Link>
          </>
        ) : (
          <Link to="/advisories" className="btn btn-sm btn-ghost">
            {c('Related advisories', 'Kaugnay na abiso')}
          </Link>
        )}
      </div>
      <div className="trust">
        <ShieldCheck size={12} /> {t('map.published')} · Sentinel-2 · CHIRPS · PSA · WorldPop
      </div>
    </>
  );
}

function BriefPanel({ unitId, reports }: { unitId: string; reports: { id: string; type: string; status: string; scopeName: string; period: string }[] }) {
  const { c } = useI18n();
  const unit = UNITS.find((u) => u.id === unitId)!;
  const related = reports.filter((r) => r.scopeName.toLowerCase().includes(unit.name.toLowerCase()));
  return (
    <div className="stack">
      <Banner tone="accent" icon={<BadgeCheck size={15} />}>
        {c(
          'Briefs are generated from the same indicators, weights and exposure layers as the assessment. AI-assisted sections carry confidence labels.',
          'Ang mga buod ay mula sa parehong indicator, weights at exposure layer ng pagtatasa. May confidence label ang AI-assisted na seksyon.'
        )}
      </Banner>
      {related.map((report) => (
        <div key={report.id} className="list-row">
          <div className="grow">
            <div style={{ fontSize: 13 }}>{report.type}</div>
            <div className="small faint">{report.period}</div>
          </div>
          <StatusChip status={report.status} />
          <Link to={`/app/reports/${report.id}`} className="btn btn-sm btn-ghost">
            {c('Open', 'Buksan')}
          </Link>
        </div>
      ))}
      {related.length === 0 && (
        <p className="small muted">
          {c('No brief has been generated for this unit yet.', 'Wala pang buod na nagawa para sa yunit na ito.')}
        </p>
      )}
      <Link to={`/app/reports/new?scope=watershed&id=${unitId}`} className="btn btn-primary">
        {c('Generate brief', 'Gumawa ng buod')}
      </Link>
    </div>
  );
}

function SiteDetails({ site, mode }: { site: RankedSite; mode: 'denr' | 'public' }) {
  const { c } = useI18n();
  return (
    <div className="stack">
      <div className="row" style={{ gap: 18 }}>
        <Ring size="M" value={site.score} label={c('Priority score', 'Iskor ng priyoridad')} ariaLabel={`Priority score ${site.score}`} />
        <div className="stack" style={{ flex: 1 }}>
          <div className="between">
            <span className="small muted">{c('WSVI', 'WSVI')}</span>
            <span className="mono">{site.wsvi.toFixed(1)}</span>
          </div>
          <div className="between">
            <span className="small muted">{c('Impact', 'Epekto')}</span>
            <span className="mono">{site.impact.toFixed(2)}</span>
          </div>
          <div className="between">
            <span className="small muted">{c('Feasibility', 'Pagiging posible')}</span>
            <span className="mono">{site.feasibility.toFixed(2)}</span>
          </div>
        </div>
      </div>
      <div className="inspector-facts">
        <div className="fact">
          <div className="label">{c('Sub-watershed', 'Sub-watershed')}</div>
          <div className="fact-value">{site.unitName}</div>
        </div>
        <div className="fact">
          <div className="label">{c('Barangay', 'Barangay')}</div>
          <div className="fact-value">{site.barangayName}</div>
        </div>
      </div>
      <div>
        <div className="label">{c('Recommended intervention', 'Inirerekomendang interbensyon')}</div>
        <p style={{ marginTop: 4 }}>{site.recommendedType}</p>
      </div>
      <div className="row-wrap">
        <StatusChip status={site.status} />
        <Chip tone="outline">{site.municipalityName}</Chip>
      </div>
      {mode === 'denr' && (
        <Link to="/app/priority" className="btn btn-sm btn-primary">
          {c('Open priority ranking', 'Buksan ang priority ranking')}
        </Link>
      )}
      <Trust
        source={c('Prioritisation model', 'Modelo ng priyoridad')}
        date={dataMonthLabel()}
        confidence={c('High confidence', 'Mataas na kumpiyansa')}
      />
    </div>
  );
}

const dataMonthLabel = () => {
  const d = new Date();
  d.setMonth(d.getMonth() - 1);
  return d.toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
};
