import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ClipboardCheck, Plus } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { getValidations } from '@/services/api/validations';
import { getRecommendations } from '@/services/api/recommendations';
import { getPrioritySites } from '@/services/api/priority';
import { getUsers } from '@/services/api/admin';
import { UNITS } from '@/data/seed/geo';
import { dateTime } from '@/lib/format';
import type { FieldValidation } from '@/types/domain';
import {
  Banner,
  Chip,
  PageHead,
  Skeleton,
  StatusChip,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';

export default function Validations() {
  const { t, c, language } = useI18n();
  const navigate = useNavigate();
  const user = useSession((s) => s.user);
  const validations = useQuery({ queryKey: ['validations'], queryFn: getValidations });
  const recs = useQuery({ queryKey: ['recommendations'], queryFn: getRecommendations });
  const sites = useQuery({ queryKey: ['priority-sites'], queryFn: () => getPrioritySites() });
  const users = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const canAdd = !!user && (user.role === 'admin' || user.flags.includes('fieldValidator'));

  const targetName = (row: FieldValidation) =>
    row.targetType === 'recommendation'
      ? (recs.data ?? []).find((r) => r.id === row.targetId)?.title ?? row.targetId
      : (sites.data ?? []).find((s) => s.id === row.targetId)?.name ?? row.targetId;

  const columns: Column<FieldValidation>[] = [
    {
      key: 'target',
      header: c('Target', 'Target'),
      render: (row) => (
        <div>
          <div className="primary">{targetName(row)}</div>
          <div className="small faint">
            {row.targetType === 'recommendation' ? c('Recommendation', 'Rekomendasyon') : c('Priority site', 'Priority site')}
          </div>
        </div>
      ),
      sortValue: (row) => targetName(row),
    },
    {
      key: 'outcome',
      header: c('Outcome', 'Resulta'),
      render: (row) => (
        <Chip tone={row.outcome === 'Supports' ? 'gain' : row.outcome === 'DoesNotSupport' ? 'loss' : 'warn'}>
          {row.outcome === 'Supports'
            ? c('Supports', 'Sinusuportahan')
            : row.outcome === 'Partly'
              ? c('Partly', 'Bahagya')
              : c('Does not support', 'Hindi sinusuportahan')}
        </Chip>
      ),
      sortValue: (row) => row.outcome,
    },
    {
      key: 'validator',
      header: c('Validator', 'Validator'),
      render: (row) => (
        <span className="small muted">
          {(users.data ?? []).find((u) => u.id === row.validatorId)?.name ?? row.validatorId}
        </span>
      ),
      sortValue: (row) => row.validatorId,
    },
    {
      key: 'visit',
      header: c('Visit date', 'Petsa ng pagbisita'),
      render: (row) => <span className="small faint">{dateTime(row.visitDate, language)}</span>,
      sortValue: (row) => row.visitDate,
    },
    {
      key: 'followup',
      header: c('Follow-up', 'Follow-up'),
      render: (row) =>
        row.followUp ? (
          <StatusChip status="Watch" />
        ) : (
          <span className="small faint">{c('None', 'Wala')}</span>
        ),
      sortValue: (row) => (row.followUp ? 1 : 0),
    },
    {
      key: 'notes',
      header: c('Notes', 'Tala'),
      render: (row) => <span className="small muted">{row.notes.slice(0, 80)}…</span>,
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={t('nav.priority')}
        title={t('nav.validations')}
        subtitle={c(
          'Field validation is the only evidence that can override a desk assessment. Every visit records a checklist, an outcome and a note.',
          'Ang field validation ang tanging ebidensyang makakapagpabago ng desk assessment. Bawat pagbisita ay may checklist, resulta at tala.'
        )}
        actions={
          canAdd ? (
            <Link to="/app/validations/new" className="btn btn-primary btn-sm">
              <Plus size={13} /> {c('Record validation', 'Magtala ng validation')}
            </Link>
          ) : (
            <Chip tone="outline">{c('Field validator role required', 'Kailangan ang field validator role')}</Chip>
          )
        }
      />

      {!canAdd && (
        <Banner tone="accent">
          {c(
            'You can read every validation, but recording a visit is limited to accounts with the field validator flag.',
            'Nababasa mo ang lahat ng validation, ngunit ang pagtatala ng pagbisita ay para sa field validator flag lamang.'
          )}
        </Banner>
      )}

      {validations.isLoading && <Skeleton height={300} />}
      <DataTable
        rows={validations.data ?? []}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${targetName(row)} ${row.notes} ${row.outcome}`}
        csvName="field-validations"
        pageSize={10}
        initialSort={{ key: 'visit', dir: 'desc' }}
        onRowClick={(row) => navigate(`/app/validations/${row.id}`)}
        emptyTitle={c('No field validation recorded', 'Walang field validation')}
        emptyDescription={c(
          'Validations recorded by field staff appear here with their checklist and outcome.',
          'Lumalabas dito ang validation ng field staff kasama ang checklist at resulta.'
        )}
      />

      <div className="grid-3">
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('Supports', 'Sinusuportahan')}</div>
          <div className="mono" style={{ fontSize: 24 }}>
            {(validations.data ?? []).filter((v) => v.outcome === 'Supports').length}
          </div>
          <div className="small faint">{c('desk assessment confirmed', 'kumpirmado ang desk assessment')}</div>
        </div>
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('Partly', 'Bahagya')}</div>
          <div className="mono" style={{ fontSize: 24 }}>
            {(validations.data ?? []).filter((v) => v.outcome === 'Partly').length}
          </div>
          <div className="small faint">{c('revise before approval', 'baguhin bago aprubahan')}</div>
        </div>
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('Does not support', 'Hindi sinusuportahan')}</div>
          <div className="mono" style={{ fontSize: 24 }}>
            {(validations.data ?? []).filter((v) => v.outcome === 'DoesNotSupport').length}
          </div>
          <div className="small faint">{c('recommendation rejected', 'tinanggihan ang rekomendasyon')}</div>
        </div>
      </div>

      <div className="surface" style={{ padding: 18 }}>
        <div className="row" style={{ gap: 8 }}>
          <ClipboardCheck size={16} className="faint" />
          <span className="label">{c('Effect on the record', 'Epekto sa record')}</span>
        </div>
        <p className="small muted" style={{ marginTop: 6 }}>
          {c(
            'Recording a validation on a recommendation moves it to Reviewed, or to Rejected when the visit does not support it. The linked plan cannot proceed until the recommendation is Approved.',
            'Ang validation sa rekomendasyon ay naglilipat dito sa Reviewed, o Rejected kapag hindi sinusuportahan ng pagbisita. Hindi makakausad ang kaugnay na plano hangga’t hindi Approved ang rekomendasyon.'
          )}
        </p>
      </div>

      <Trust source="DENR-PENRO field records" date={c('Rolling', 'Rolling')} cadence={c('Per visit', 'Kada pagbisita')} />
    </div>
  );
}
