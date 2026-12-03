import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Printer } from 'lucide-react';
import { useI18n } from '@/i18n';
import { getPublishedReports, getReport } from '@/services/api/reports';
import { dateTime, nf, monthShort } from '@/lib/format';
import {
  Banner,
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';

export function Reports() {
  const { t, c, language } = useI18n();
  const reports = useQuery({ queryKey: ['reports', 'published'], queryFn: getPublishedReports });

  return (
    <div className="page stack-24">
      <PageHead
        kicker={c('Published documents', 'Nailathalang dokumento')}
        title={t('nav.reports')}
        subtitle={c(
          'Approved technical assessments and area briefs. Only approved reports can be published to the public surface.',
          'Mga aprubadong technical assessment at area brief. Tanging aprubadong ulat lamang ang nailalathala sa pampublikong bahagi.'
        )}
      />
      {reports.isLoading && <Skeleton height={200} />}
      <div className="stack">
        {(reports.data ?? []).map((report) => (
          <Link
            key={report.id}
            to={`/reports/${report.id}`}
            className="report-row"
          >
            <div className="between">
              <div className="row-wrap">
                <Chip tone="accent">{report.type}</Chip>
                <Chip tone="outline">
                  {report.scope === 'municipality'
                    ? c('Municipality', 'Munisipyo')
                    : c('Sub-watershed', 'Sub-watershed')}
                </Chip>
                <span className="small faint">{report.period}</span>
              </div>
              <StatusChip status={report.status} />
            </div>
            <h2 style={{ marginTop: 10, fontSize: 20 }}>
              {c(report.type, report.type)} — {report.scopeName}
            </h2>
            <p className="small muted" style={{ marginTop: 6 }}>
              {(report.sections[0]?.body ?? '').slice(0, 180)}…
            </p>
            <div className="row-wrap" style={{ marginTop: 10, gap: 14 }}>
              <span className="small faint">
                {c('Generated', 'Nagawa')} {dateTime(report.generatedAt, language)}
              </span>
              <span className="small faint">
                {report.confidence} {c('confidence', 'kumpiyansa')}
              </span>
              <span className="btn-link small">
                {c('Read report', 'Basahin ang ulat')} <ArrowUpRight size={12} />
              </span>
            </div>
          </Link>
        ))}
        {!reports.isLoading && (reports.data ?? []).length === 0 && (
          <Banner>{c('No reports have been published yet.', 'Wala pang nailalathalang ulat.')}</Banner>
        )}
      </div>
      <div className="trust">
        <Trust
          source="Sentinel-2 · CHIRPS · Open-Meteo · PSA · WorldPop"
          date={monthShort('2026-11', language)}
          confidence={c('Reviewed before publication', 'Sinuri bago ilathala')}
        />
      </div>
    </div>
  );
}

export function ReportReader() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const report = useQuery({ queryKey: ['report', id], queryFn: () => getReport(id) });

  if (report.isLoading) {
    return (
      <div className="page">
        <Skeleton height={400} />
      </div>
    );
  }
  if (!report.data) {
    return (
      <div className="page">
        <Banner>{c('Report not found.', 'Hindi mahanap ang ulat.')}</Banner>
      </div>
    );
  }
  const item = report.data;
  if (item.status !== 'Published') {
    return (
      <div className="page">
        <Banner tone="warn">
          {c('This report is not published yet.', 'Hindi pa nailalathala ang ulat na ito.')}
        </Banner>
      </div>
    );
  }
  const sections = language === 'tl' && item.sectionsTl ? item.sectionsTl : item.sections;
  return (
    <div className="page" style={{ maxWidth: 980 }}>
      <div className="row-wrap no-print" style={{ marginBottom: 16 }}>
        <Link to="/reports" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('common.back')}
        </Link>
        <div className="right row" style={{ gap: 8 }}>
          <span className="chip chip-accent">{c('AI-assisted', 'AI-assisted')}</span>
          <Chip tone="outline">{item.confidence}</Chip>
          <button type="button" className="btn btn-sm" onClick={() => window.print()}>
            <Printer size={13} /> {t('common.print')}
          </button>
        </div>
      </div>
      <article className="document">
        <header>
          <div className="label">{item.type}</div>
          <h1>
            {c(item.type, item.type)} — {item.scopeName}
          </h1>
          <div className="doc-meta" style={{ marginTop: 6 }}>
            {item.period} · {c('Generated', 'Nagawa')} {dateTime(item.generatedAt, language)} ·{' '}
            {c('Reviewed by DENR-PENRO Marinduque', 'Sinuri ng DENR-PENRO Marinduque')}
          </div>
        </header>
        <hr />
        {sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>{section.body}</p>
          </section>
        ))}
        <hr />
        <h2>{c('Key figures', 'Mahahalagang datos')}</h2>
        <table>
          <tbody>
            <tr>
              <td>{c('Mean WSVI', 'Karaniwang WSVI')}</td>
              <td>{item.facts.meanScore.toFixed(1)}</td>
            </tr>
            <tr>
              <td>{c('Peak WSVI', 'Pinakamataas na WSVI')}</td>
              <td>
                {item.facts.peakScore.toFixed(1)} · {monthShort(item.facts.peakMonth, language)}
              </td>
            </tr>
            <tr>
              <td>{c('Share High or Critical', 'Bahaging Mataas o Kritikal')}</td>
              <td>{item.facts.criticalShare}%</td>
            </tr>
            <tr>
              <td>{c('Exposed population', 'Apektadong populasyon')}</td>
              <td>{nf(item.facts.population)}</td>
            </tr>
            <tr>
              <td>{c('Cropland', 'Taniman')}</td>
              <td>{nf(item.facts.croplandHa)} ha</td>
            </tr>
            <tr>
              <td>{c('Priority sites', 'Priority sites')}</td>
              <td>{item.facts.sites}</td>
            </tr>
            <tr>
              <td>{c('Recommendations', 'Rekomendasyon')}</td>
              <td>{item.facts.recommendations}</td>
            </tr>
            <tr>
              <td>{c('Indicator anomalies, six months', 'Indicator anomaly, anim na buwan')}</td>
              <td>{item.facts.anomalyCount}</td>
            </tr>
          </tbody>
        </table>
        <div className="doc-meta" style={{ marginTop: 20 }}>
          {c(
            'This document was assembled from computed facts over published layers. Figures are a screening result and require field validation before procurement or design.',
            'Ang dokumentong ito ay binuo mula sa nakalkulang datos sa mga nailathalang layer. Resulta ito ng screening at kailangan ng field validation bago ang procurement o disenyo.'
          )}
        </div>
      </article>
      <div className="trust no-print" style={{ marginTop: 12, justifyContent: 'center' }}>
        <Trust source="Sentinel-2 · CHIRPS · Open-Meteo · PSA · WorldPop" date={item.period} />
      </div>
    </div>
  );
}
