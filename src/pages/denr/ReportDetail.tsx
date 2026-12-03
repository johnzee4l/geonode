import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Check, Eye, Printer, Send, Undo2 } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { getReport, setReportStatus } from '@/services/api/reports';
import { dateTime, nf } from '@/lib/format';
import type { ReportStatus } from '@/types/domain';
import {
  Banner,
  Button,
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';

export default function ReportDetail() {
  const { id = '' } = useParams();
  const { t, c, language } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const report = useQuery({ queryKey: ['report', id], queryFn: () => getReport(id) });
  const [previewLanguage, setPreviewLanguage] = useState<'en' | 'tl'>(language);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (report.data) setPreviewLanguage(report.data.language);
  }, [report.data]);

  const move = async (status: ReportStatus) => {
    if (!user) return;
    setBusy(true);
    try {
      await setReportStatus(id, status, user.id);
      await report.refetch();
      await queryClient.invalidateQueries({ queryKey: ['reports'] });
      toast(c('Report moved and audited.', 'Nailipat ang ulat at naitala.'), 'success');
    } catch {
      toast(c('The report could not move to that state.', 'Hindi nailipat ang ulat sa status na iyon.'), 'error');
    } finally {
      setBusy(false);
    }
  };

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
  const previewSections =
    previewLanguage === 'tl' && item.sectionsTl ? item.sectionsTl : item.sections;

  return (
    <div className="page stack-24">
      <div className="row-wrap">
        <Link to="/app/reports" className="btn btn-sm btn-ghost">
          <ArrowLeft size={13} /> {t('nav.reportManagement')}
        </Link>
        <div className="right row-wrap">
          <StatusChip status={item.status} />
          {item.status === 'Published' && (
            <Link to={`/reports/${item.id}`} className="btn btn-sm btn-ghost">
              <Eye size={13} /> {c('Public page', 'Pampublikong pahina')}
            </Link>
          )}
          <Button size="sm" variant="ghost" onClick={() => window.print()} icon={<Printer size={13} />}>
            {t('common.print')}
          </Button>
        </div>
      </div>

      <PageHead
        kicker={c('Report record', 'Record ng ulat')}
        title={`${item.type} — ${item.scopeName}`}
        subtitle={`${item.period} · ${dateTime(item.generatedAt, language)} · ${item.confidence} ${c('confidence', 'kumpiyansa')}`}
        actions={
          <>
            {item.status === 'Published' && (
              <Button size="sm" loading={busy} onClick={() => void move('Approved')} icon={<Undo2 size={13} />}>
                {c('Withdraw to approved', 'Ibawi sa approved')}
              </Button>
            )}
            {item.status === 'InReview' && (
              <Button
                size="sm"
                variant="primary"
                loading={busy}
                onClick={() => void move('Approved')}
                icon={<Check size={13} />}
              >
                {c('Approve report', 'Aprubahan ang ulat')}
              </Button>
            )}
            {item.status === 'Approved' && (
              <Button
                size="sm"
                variant="primary"
                loading={busy}
                onClick={() => void move('Published')}
                icon={<Send size={13} />}
              >
                {c('Publish report', 'Ilathala ang ulat')}
              </Button>
            )}
          </>
        }
      />

      {item.status === 'InReview' ? (
        <Banner tone="warn">
          {c(
            'Generated straight into review and locked: sections and figures cannot be edited. Approve it to publish, or leave it in review.',
            'Direktang napunta sa pagsusuri at naka-lock: hindi mae-edit ang seksyon at figure. Aprubahan upang mailathala, o iwan sa pagsusuri.'
          )}
        </Banner>
      ) : item.status === 'Approved' ? (
        <Banner tone="accent">
          {c(
            'Approved. Publish it to the public surface, or withdraw it later if a figure needs to be regenerated.',
            'Aprubado. Ilathala sa pampublikong bahagi, o ibawi mamaya kung kailangang gawing muli ang isang figure.'
          )}
        </Banner>
      ) : null}

      <div className="row-wrap" style={{ justifyContent: 'space-between' }}>
        <div className="label">{c('Read-only document', 'Dokumentong basahin lamang')}</div>
        <div className="tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={previewLanguage === 'en'}
            className={`tab${previewLanguage === 'en' ? ' active' : ''}`}
            onClick={() => setPreviewLanguage('en')}
          >
            English
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewLanguage === 'tl'}
            className={`tab${previewLanguage === 'tl' ? ' active' : ''}`}
            onClick={() => setPreviewLanguage('tl')}
          >
            Tagalog
          </button>
        </div>
      </div>

      <article className="document">
        <header>
          <div className="label">{item.type}</div>
          <h1>
            {item.type} — {item.scopeName}
          </h1>
          <div className="doc-meta">
            {item.period} · {c('Generated', 'Nagawa')} {dateTime(item.generatedAt, language)} ·{' '}
            {item.confidence} {c('confidence', 'kumpiyansa')}
          </div>
        </header>
        <hr />
        {previewSections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            <p style={{ whiteSpace: 'pre-wrap' }}>{section.body}</p>
          </section>
        ))}
        <hr />
        <div className="doc-meta">
          {c(
            'AI-assisted report assembled from published layers. Figures require field validation before procurement or design.',
            'AI-assisted ulat mula sa nailathalang layer. Kailangan ng field validation ang figures bago procurement o disenyo.'
          )}
        </div>
      </article>

      <div className="surface" style={{ padding: 18 }}>
        <div className="label">{c('The numbers at a glance', 'Ang mga numero sa isang tingin')}</div>
        <div className="row-wrap" style={{ marginTop: 8, gap: 18 }}>
          <span className="small">
            {c('Average score', 'Karaniwang iskor')}: <span className="mono">{item.facts.meanScore.toFixed(1)}</span>{' '}
            {c('out of 100', 'sa 100')}
          </span>
          <span className="small">
            {c('Highest score', 'Pinakamataas na iskor')}: <span className="mono">{item.facts.peakScore.toFixed(1)}</span>
          </span>
          <span className="small">
            {c('Already at high risk', 'Nasa mataas na panganib na')}: <span className="mono">{item.facts.criticalShare}%</span>
          </span>
          <span className="small">
            {c('People in the area', 'Mga tao sa lugar')}: <span className="mono">{nf(item.facts.population)}</span>
          </span>
        </div>
        <div className="small faint" style={{ marginTop: 6 }}>
          {c(
            'Figures are computed, not editable. Change the scope or weights and regenerate to update them.',
            'Ang figure ay kinukuwenta, hindi nae-edit. Baguhin ang saklaw o timbang at gumawa muli para ma-update.'
          )}
        </div>
      </div>

      <div className="grid-2">
        <div className="surface" style={{ padding: 18 }}>
          <div className="label">{c('Transition path', 'Landas ng transition')}</div>
          <div className="row-wrap" style={{ marginTop: 8 }}>
            {(['InReview', 'Approved', 'Published'] as ReportStatus[]).map((status) => (
              <Chip key={status} tone={status === item.status ? 'accent' : 'outline'}>
                {t(`status.${status}` as never, status)}
              </Chip>
            ))}
          </div>
          <div className="small faint" style={{ marginTop: 8 }}>
            {c(
              'A report is generated into review and is never edited. Published reports can be withdrawn to Approved. Withdrawal removes the page from the public surface immediately.',
              'Ang ulat ay napupunta sa pagsusuri at hindi kailanman ine-edit. Ang nailathalang ulat ay maaaring bawiin pabalik sa Approved. Agad na inaalis ang pahina sa pampublikong bahagi.'
            )}
          </div>
        </div>
        <div className="surface" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 8 }}>
            <ArrowUpRight size={15} className="faint" />
            <span className="label">{c('Audit', 'Audit')}</span>
          </div>
          <p className="small muted" style={{ marginTop: 6 }}>
            {c(
              'Every status change records the actor, target and time. The audit register is visible to administrators only.',
              'Bawat pagbabago ng status ay may actor, target at oras. Ang audit register ay para sa administrator lamang.'
            )}
          </p>
        </div>
      </div>

      <Trust source="DENR-PENRO document register" date={item.period} cadence={c('Reviewed before publication', 'Sinuri bago ilathala')} />
    </div>
  );
}
