import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowUpRight, Lightbulb, MapPin, Target } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getPrioritySites, type RankedSite } from '@/services/api/priority';
import { getRecommendations, createRecommendationFromSite } from '@/services/api/recommendations';
import { MUNICIPALITIES } from '@/data/seed/geo';
import { nf } from '@/lib/format';
import {
  Banner,
  Button,
  Chip,
  PageHead,
  Select,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { MapCanvas } from '@/components/map/MapCanvas';

export default function Priority() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const recs = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });
  const [municipality, setMunicipality] = useState('all');
  const [kind, setKind] = useState('all');
  const [creating, setCreating] = useState<string | null>(null);
  const [showMap, setShowMap] = useState(true);

  const canCreate = !!user && (user.role === 'admin' || user.flags.includes('analyst'));
  const rows = useMemo(
    () =>
      (sites.data ?? []).filter(
        (site) =>
          (municipality === 'all' || site.municipalityId === municipality) &&
          (kind === 'all' || site.recommendedType === kind)
      ),
    [sites.data, municipality, kind]
  );
  const types = [...new Set((sites.data ?? []).map((s) => s.recommendedType))];

  const create = async (site: RankedSite) => {
    if (!user) return;
    setCreating(site.id);
    try {
      const rec = await createRecommendationFromSite(site.id, user.id);
      await queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      await queryClient.invalidateQueries({ queryKey: ['priority-sites'] });
      toast(c('A recommendation was created from the site.', 'May rekomendasyong nagawa mula sa site.'), 'success');
      navigate(`/app/recommendations/${rec.id}`);
    } catch {
      toast(c('The recommendation could not be created.', 'Hindi nagawa ang rekomendasyon.'), 'error');
    } finally {
      setCreating(null);
    }
  };

  const columns: Column<RankedSite>[] = [
    {
      key: 'rank',
      header: '#',
      width: '44px',
      render: (row) => (
        <span className="mono faint">{rows.findIndex((r) => r.id === row.id) + 1}</span>
      ),
      sortValue: (row) => row.score,
    },
    {
      key: 'name',
      header: c('Site', 'Site'),
      render: (row) => (
        <div>
          <div className="primary">{row.name}</div>
          <div className="small faint">
            {row.barangayName} · {row.municipalityName}
          </div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: 'unit',
      header: c('Sub-watershed', 'Sub-watershed'),
      render: (row) => <span className="small muted">{row.unitName}</span>,
      sortValue: (row) => row.unitName,
    },
    {
      key: 'wsvi',
      header: 'WSVI',
      align: 'right',
      render: (row) => <span className="mono">{row.wsvi.toFixed(1)}</span>,
      sortValue: (row) => row.wsvi,
    },
    {
      key: 'impact',
      header: c('Impact index', 'Index ng epekto'),
      align: 'right',
      render: (row) => <span className="mono">{row.impact.toFixed(2)}</span>,
      sortValue: (row) => row.impact,
    },
    {
      key: 'feasibility',
      header: c('Feasibility index', 'Index ng posibilidad'),
      align: 'right',
      render: (row) => <span className="mono">{row.feasibility.toFixed(2)}</span>,
      sortValue: (row) => row.feasibility,
    },
    {
      key: 'score',
      header: c('Priority', 'Prioridad'),
      align: 'right',
      render: (row) => (
        <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
          <span className="mono">{row.score.toFixed(1)}</span>
          <div style={{ width: 48, height: 4, background: 'var(--surface-3)', borderRadius: 999 }}>
            <div
              style={{
                height: '100%',
                width: `${row.score}%`,
                background: 'var(--accent)',
                borderRadius: 999,
              }}
            />
          </div>
        </div>
      ),
      sortValue: (row) => row.score,
    },
    {
      key: 'intervention',
      header: c('Intervention', 'Interbensyon'),
      render: (row) => (
        <div>
          <div className="small">{row.recommendedType}</div>
          {row.recommendationId ? (
            <button
              type="button"
              className="btn-link small"
              onClick={(event) => {
                event.stopPropagation();
                navigate(`/app/recommendations/${row.recommendationId}`);
              }}
            >
              {c('Open recommendation', 'Buksan ang rekomendasyon')} <ArrowUpRight size={10} />
            </button>
          ) : canCreate ? (
            <button
              type="button"
              className="btn-link small"
              disabled={creating === row.id}
              onClick={(event) => {
                event.stopPropagation();
                void create(row);
              }}
            >
              {creating === row.id ? c('Creating…', 'Ginagawa…') : c('Create recommendation', 'Gumawa ng rekomendasyon')}
            </button>
          ) : (
            <span className="small faint">{c('No recommendation yet', 'Wala pang rekomendasyon')}</span>
          )}
        </div>
      ),
      sortValue: (row) => row.recommendedType,
    },
    {
      key: 'class',
      header: t('common.status'),
      render: (row) => <StatusChip status={row.klass} />,
      sortValue: (row) => row.wsvi,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.priority')}
        title={c('Priority ranking', 'Ranking ng prioridad')}
        subtitle={c(
          'Sites ranked by vulnerability, impact and feasibility. Create a recommendation from a site when the evidence is sufficient.',
          'Mga site na niraranggo ayon sa kahinaan, epekto at posibilidad. Gumawa ng rekomendasyon mula sa site kapag sapat ang ebidensya.'
        )}
        actions={
          <>
            <Chip tone="outline">{rows.length} {c('sites', 'site')}</Chip>
            <Button size="sm" variant="ghost" onClick={() => setShowMap((v) => !v)}>
              <MapPin size={13} /> {showMap ? c('Hide map', 'Itago ang mapa') : c('Show map', 'Ipakita ang mapa')}
            </Button>
          </>
        }
      />

      {showMap && (
        <div className="surface" style={{ padding: 8, height: 400 }}>
          <div style={{ height: '100%' }}>
            <MapCanvas
              mode="denr"
              className="embedded"
              showRail={false}
              showLegend={false}
              showScrubber={false}
              showInspector={false}
            />
          </div>
        </div>
      )}

      <div className="row-wrap" style={{ gap: 10 }}>
        <Select value={municipality} onChange={(e) => setMunicipality(e.target.value)} aria-label={t('common.municipality')}>
          <option value="all">{c('All municipalities', 'Lahat ng munisipyo')}</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
        <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label={c('Intervention', 'Interbensyon')}>
          <option value="all">{c('All interventions', 'Lahat ng interbensyon')}</option>
          {types.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </Select>
        <span className="small faint">
          {c('Weighted by', 'Tinimbang ng')}: 50% {c('vulnerability', 'kahinaan')} · 30%{' '}
          {c('impact', 'epekto')} · 20% {c('feasibility', 'posibilidad')}
        </span>
      </div>

      {sites.isLoading ? (
        <Skeleton height={300} />
      ) : (
        <DataTable
          rows={rows}
          columns={columns}
          rowKey={(row) => row.id}
          searchable
          getSearchText={(row) =>
            `${row.name} ${row.barangayName} ${row.municipalityName} ${row.unitName} ${row.recommendedType}`
          }
          csvName="priority-sites"
          pageSize={15}
          initialSort={{ key: 'score', dir: 'desc' }}
          onRowClick={(row) => {
            if (row.recommendationId) navigate(`/app/recommendations/${row.recommendationId}`);
          }}
        />
      )}

      <div className="grid-2">
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Target size={16} className="faint" />
            <span className="label">{c('How the score is built', 'Paano binubuo ang iskor')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'The priority score combines the site’s current sub-watershed WSVI with its recorded impact on users and its feasibility for delivery. It ranks where to look first, not what to fund.',
              'Pinagsasama ng priority score ang kasalukuyang WSVI ng sub-watershed, ang naitalang epekto sa mga gumagamit at ang posibilidad ng paghahatid. Nagsasabi ito kung saan titingin muna, hindi kung ano ang popondohan.'
            )}
          </p>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <Lightbulb size={16} className="faint" />
            <span className="label">{c('Recommendation gate', 'Gate ng rekomendasyon')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'A recommendation created from a site starts as Suggested and inherits the site’s evidence. It cannot become a plan until it is approved and a field validation is recorded.',
              'Ang rekomendasyong mula sa site ay nagsisimula bilang Suggested at minamana ang ebidensya ng site. Hindi ito magiging plano hangga’t hindi aprubado at may field validation.'
            )}
          </p>
        </div>
      </div>

      {!canCreate && (
        <Banner tone="accent">
          {c(
            'Creating a recommendation from a site is limited to the analyst role. The ranking and evidence remain readable to every DENR account.',
            'Ang paggawa ng rekomendasyon mula sa site ay para sa analyst role lamang. Nababasa pa rin ng lahat ng DENR account ang ranking at ebidensya.'
          )}
        </Banner>
      )}

      <Trust
        source="GeoNode prioritisation model"
        date={c('Latest assessment', 'Pinakabagong pagtatasa')}
        cadence={c('Reranked on weight or status change', 'Niraranggo muli kapag nagbago ang timbang o status')}
        confidence={c('Screening for field review', 'Screening para sa field review')}
      />
    </div>
  );
}
