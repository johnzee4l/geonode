import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Filter } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getAdvisory, getPublishedAdvisories } from '@/services/api/delivery';
import { MUNICIPALITIES } from '@/data/seed/geo';
import { dateTime, relativeTime } from '@/lib/format';
import {
  Banner,
  Chip,
  EmptyState,
  PageHead,
  Select,
  Skeleton,
  Trust,
} from '@/components/ui/primitives';

const AUDIENCES = ['Farmers', 'DA and LGU', 'Fisherfolk', 'Reforestation teams', 'NGOs'];

export function Advisories() {
  const { t, c, language } = useI18n();
  const advisories = useQuery({ queryKey: ['advisories', 'published'], queryFn: getPublishedAdvisories });
  const [audience, setAudience] = useState('');
  const [municipality, setMunicipality] = useState('');

  const filtered = useMemo(() => {
    return (advisories.data ?? []).filter((advisory) => {
      if (audience && advisory.audience !== audience) return false;
      if (municipality && !advisory.municipalityIds.includes(municipality)) return false;
      return true;
    });
  }, [advisories.data, audience, municipality]);

  return (
    <div className="page stack-24">
      <PageHead
        kicker={c('Published guidance', 'Nailathalang gabay')}
        title={t('nav.advisories')}
        subtitle={c(
          'Crop, sector and community guidance tied to the current outlook, soil moisture and local suitability.',
          'Gabay sa pananim, sektor at komunidad na nakaugnay sa kasalukuyang pananaw, halumigmig ng lupa at angkop na lugar.'
        )}
      />

      <div className="table-toolbar">
        <span className="small faint">
          <Filter size={13} style={{ verticalAlign: -2 }} /> {t('common.filters')}
        </span>
        <Select
          value={audience}
          onChange={(event) => setAudience(event.target.value)}
          aria-label={t('common.audience')}
          style={{ width: 200 }}
        >
          <option value="">{c('All audiences', 'Lahat ng audience')}</option>
          {AUDIENCES.map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </Select>
        <Select
          value={municipality}
          onChange={(event) => setMunicipality(event.target.value)}
          aria-label={t('common.municipality')}
          style={{ width: 200 }}
        >
          <option value="">{c('All municipalities', 'Lahat ng munisipyo')}</option>
          {MUNICIPALITIES.map((m) => (
            <option key={m.id} value={m.id}>
              {m.name}
            </option>
          ))}
        </Select>
        <span className="right small faint">
          {filtered.length} {c('published', 'nailathala')}
        </span>
      </div>

      {advisories.isLoading && <Skeleton height={200} />}

      {filtered.length === 0 && !advisories.isLoading && (
        <EmptyState
          title={c('No advisory matches these filters', 'Walang abisong tumutugma sa mga filter')}
          description={c('Clear the filters to see all published advisories.', 'I-clear ang mga filter upang makita ang lahat ng abiso.')}
          action={
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => {
                setAudience('');
                setMunicipality('');
              }}
            >
              {t('common.clearFilters')}
            </button>
          }
        />
      )}

      <div className="stack">
        {filtered.map((advisory) => (
          <Link
            key={advisory.id}
            to={`/advisories/${advisory.id}`}
            className="surface"
            style={{ display: 'block', padding: 20, color: 'inherit' }}
          >
            <div className="between">
              <div className="row-wrap">
                <Chip tone="accent">{advisory.audience}</Chip>
                {advisory.municipalityIds.length === MUNICIPALITIES.length ? (
                  <Chip tone="outline">{c('Province-wide', 'Buong lalawigan')}</Chip>
                ) : (
                  advisory.municipalityIds.map((id) => (
                    <Chip key={id} tone="outline">
                      {MUNICIPALITIES.find((m) => m.id === id)?.name}
                    </Chip>
                  ))
                )}
              </div>
              <span className="small faint">
                {advisory.publishedAt ? relativeTime(advisory.publishedAt, language) : ''}
              </span>
            </div>
            <h2 style={{ marginTop: 10, fontSize: 19 }}>
              {language === 'tl' ? advisory.titleTl : advisory.title}
            </h2>
            <p className="small muted" style={{ marginTop: 6 }}>
              {(language === 'tl' ? advisory.bodyTl : advisory.body).slice(0, 210)}…
            </p>
            <span className="btn-link small" style={{ marginTop: 10 }}>
              {c('Read the advisory', 'Basahin ang abiso')} <ArrowUpRight size={12} />
            </span>
          </Link>
        ))}
      </div>

      <div className="trust">
        <Trust
          source={c('PENRO Marinduque advisory desk', 'Advisory desk ng PENRO Marinduque')}
          date={c('Updated on publication', 'Na-update sa paglathala')}
          confidence={c('Human-reviewed', 'Sinuri ng tao')}
        />
      </div>
    </div>
  );
}

export function AdvisoryDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const advisory = useQuery({ queryKey: ['advisory', id], queryFn: () => getAdvisory(id) });

  if (advisory.isLoading) return <div className="page"><Skeleton height={260} /></div>;
  if (!advisory.data)
    return (
      <div className="page">
        <Banner>{c('Advisory not found.', 'Hindi mahanap ang abiso.')}</Banner>
      </div>
    );

  const item = advisory.data;
  if (!item.publishedAt) {
    return (
      <div className="page">
        <Banner tone="warn">
          {c('This advisory has not been published yet.', 'Hindi pa nailalathala ang abisong ito.')}
        </Banner>
      </div>
    );
  }

  return (
    <div className="page stack-24" style={{ maxWidth: 900 }}>
      <div className="row-wrap">
        <Link to="/advisories" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('common.back')}
        </Link>
        <span className="right small faint">{dateTime(item.publishedAt, language)}</span>
      </div>
      <div>
        <div className="row-wrap">
          <Chip tone="accent">{item.audience}</Chip>
          {item.municipalityIds.map((id) => (
            <Chip key={id} tone="outline">
              {MUNICIPALITIES.find((m) => m.id === id)?.name}
            </Chip>
          ))}
        </div>
        <h1 style={{ marginTop: 14 }}>{language === 'tl' ? item.titleTl : item.title}</h1>
      </div>
      <div className="document" style={{ maxWidth: 'none' }}>
        <div className="prose" style={{ maxWidth: '68ch', margin: '0 auto' }}>
          <p style={{ whiteSpace: 'pre-wrap' }}>
            {language === 'tl' ? item.bodyTl : item.body}
          </p>
        </div>
        <hr />
        <div className="doc-meta">
          {c(
            'Issued by DENR-PENRO Marinduque with the Provincial Agriculture Office, the Municipal Agriculture Offices and the Office of Civil Defense.',
            'Inilabas ng DENR-PENRO Marinduque kasama ang Provincial Agriculture Office, Municipal Agriculture Offices at Office of Civil Defense.'
          )}
        </div>
        <div className="row" style={{ marginTop: 16 }}>
          <button type="button" className="btn btn-sm btn-ghost no-print" onClick={() => window.print()}>
            {t('common.print')}
          </button>
          <Link to="/weather" className="btn btn-sm btn-ghost no-print">
            {c('See the outlook', 'Tingnan ang pananaw')}
          </Link>
        </div>
        <div className="trust no-print" style={{ marginTop: 12 }}>
          <Trust
            source={c('PENRO advisory desk', 'Advisory desk ng PENRO')}
            date={dateTime(item.publishedAt, language)}
            confidence={c('Audience-specific', 'Para sa partikular na audience')}
          />
        </div>
      </div>
    </div>
  );
}
