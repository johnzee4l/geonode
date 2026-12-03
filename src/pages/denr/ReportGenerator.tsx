import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { Helix } from 'ldrs/react';
import 'ldrs/react/Helix.css';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import { generateReport } from '@/services/api/reports';
import { UNITS, MUNICIPALITIES } from '@/data/seed/geo';
import type { Language } from '@/types/domain';
import {
  Banner,
  Button,
  Chip,
  Field,
  PageHead,
  ProgressBar,
  Select,
} from '@/components/ui/primitives';

const STAGES = [
  { at: 0, en: 'Reading published layers', tl: 'Binabasa ang nailathalang layer' },
  { at: 25, en: 'Computing facts for the scope', tl: 'Kinukuwenta ang facts ng saklaw' },
  { at: 55, en: 'Linking recommendations and sites', tl: 'Iniuugnay ang rekomendasyon at site' },
  { at: 78, en: 'Assembling bilingual sections', tl: 'Binubuo ang bilingual na seksyon' },
  { at: 94, en: 'Sealing the record for review', tl: 'Sinaselyuhan ang record para sa pagsusuri' },
];

/** The helix runs for at least this long, so the assembly step is never a flicker. */
const MIN_GENERATION_MS = 4500;

const hold = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

export default function ReportGenerator() {
  const { t, c } = useI18n();
  const navigate = useNavigate();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const [kind, setKind] = useState<'technical' | 'brief' | 'plan'>('technical');
  const [scope, setScope] = useState<'watershed' | 'municipality'>('watershed');
  const [scopeId, setScopeId] = useState(UNITS[0]?.id ?? '');
  const [language, setLanguage] = useState<Language>('en');
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const timer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) window.clearInterval(timer.current);
    };
  }, []);

  const options =
    scope === 'watershed'
      ? UNITS.map((u) => ({ id: u.id, name: u.name }))
      : MUNICIPALITIES.map((m) => ({ id: m.id, name: m.name }));

  const generate = async () => {
    if (!user) return;
    setBusy(true);
    setProgress(6);
    timer.current = window.setInterval(() => {
      setProgress((value) => Math.min(96, value + 3 + Math.random() * 2));
    }, 200);
    try {
      const [report] = await Promise.all([
        generateReport({ kind, scope, scopeId, language, actorId: user.id }),
        hold(MIN_GENERATION_MS),
      ]);
      if (timer.current) window.clearInterval(timer.current);
      setProgress(100);
      toast(
        c(
          'Report generated into review and added to the register.',
          'Nagawa ang ulat para sa pagsusuri at naidagdag sa rehistro.'
        ),
        'success'
      );
      navigate(`/app/reports/${report.id}`);
    } catch {
      if (timer.current) window.clearInterval(timer.current);
      setProgress(0);
      toast(c('The report could not be generated.', 'Hindi nagawa ang ulat.'), 'error');
    } finally {
      setBusy(false);
    }
  };

  const stage = [...STAGES].reverse().find((s) => progress >= s.at) ?? STAGES[0];
  const unitIds =
    scope === 'watershed'
      ? [scopeId]
      : UNITS.filter((u) => u.municipalityIds.includes(scopeId)).map((u) => u.id);

  return (
    <div className="page stack-24" style={{ maxWidth: 900 }}>
      <Link to="/app/reports" className="btn btn-sm btn-ghost">
        <ArrowLeft size={13} /> {t('nav.reportManagement')}
      </Link>
      <PageHead
        kicker={c('Report generator', 'Generator ng ulat')}
        title={c('Assemble a report from published facts', 'Bumuo ng ulat mula sa nailathalang facts')}
        subtitle={c(
          'The generator reads the current monthly assessment, its recommendations and its sites. It never invents figures outside that assessment.',
          'Binabasa ng generator ang kasalukuyang buwanang pagtatasa, rekomendasyon at site. Hindi ito gumagawa ng figure sa labas ng pagtatasa.'
        )}
      />

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="surface" style={{ padding: 22 }}>
          <div className="stack">
            <Field label={c('Report kind', 'Uri ng ulat')} htmlFor="report-kind">
              <Select id="report-kind" value={kind} onChange={(event) => setKind(event.target.value as typeof kind)}>
                <option value="technical">{c('Technical assessment', 'Technical assessment')}</option>
                <option value="brief">{c('Area brief', 'Area brief')}</option>
                <option value="plan">{c('Intervention plan summary', 'Buod ng intervention plan')}</option>
              </Select>
            </Field>
            <div className="field-row">
              <Field label={c('Scope', 'Saklaw')} htmlFor="report-scope">
                <Select
                  id="report-scope"
                  value={scope}
                  onChange={(event) => {
                    const next = event.target.value as typeof scope;
                    setScope(next);
                    setScopeId(next === 'watershed' ? UNITS[0].id : MUNICIPALITIES[0].id);
                  }}
                >
                  <option value="watershed">{c('Sub-watershed', 'Sub-watershed')}</option>
                  <option value="municipality">{c('Municipality', 'Munisipyo')}</option>
                </Select>
              </Field>
              <Field label={c('Area', 'Lugar')} htmlFor="report-area">
                <Select id="report-area" value={scopeId} onChange={(event) => setScopeId(event.target.value)}>
                  {options.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.name}
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            <Field
              label={c('Primary language', 'Pangunahing wika')}
              htmlFor="report-language"
              hint={c('Sections are generated in both languages; this sets the reading language.', 'Ang seksyon ay nasa dalawang wika; ito ang pipiliing wika sa pagbasa.')}
            >
              <Select
                id="report-language"
                value={language}
                onChange={(event) => setLanguage(event.target.value as Language)}
              >
                <option value="en">English</option>
                <option value="tl">Tagalog</option>
              </Select>
            </Field>
            {busy && (
              <div className="surface helix-panel" style={{ padding: 18 }} aria-busy="true">
                <div className="label">{c('Generating report', 'Ginagawa ang ulat')}</div>
                <div style={{ marginTop: 12 }}>
                  <Helix size={86} speed={2.2} color="var(--accent)" />
                </div>
                <div className="row" style={{ gap: 8, marginTop: 14 }}>
                  <span className="small">{c(stage.en, stage.tl)}</span>
                  <span className="mono small right">{Math.round(progress)}%</span>
                </div>
                <div style={{ marginTop: 10 }}>
                  <ProgressBar value={progress} />
                </div>
              </div>
            )}
            <Button variant="primary" size="lg" loading={busy} onClick={() => void generate()}>
              <FileText size={15} /> {busy ? c('Generating…', 'Ginagawa…') : c('Generate report', 'Gumawa ng ulat')}
            </Button>
          </div>
        </div>

        <div className="stack">
          <div className="surface" style={{ padding: 20 }}>
            <div className="label">{c('What will be included', 'Ano ang isasama')}</div>
            <ul className="bullets" style={{ marginTop: 8 }}>
              <li>{c('Current WSVI, peak, critical share and trend', 'Kasalukuyang WSVI, peak, kritikal na bahagi at takbo')}</li>
              <li>{c('Top three drivers and indicator anomalies', 'Tatlong pangunahing driver at indicator anomaly')}</li>
              <li>{c('Exposed population and cropland from PSA and WorldPop', 'Apektadong populasyon at taniman mula sa PSA at WorldPop')}</li>
              <li>{c('Recommendations, priority sites and their status', 'Rekomendasyon, priority site at status')}</li>
              <li>{c('Bilingual sections with a confidence label', 'Bilingual na seksyon na may confidence label')}</li>
              <li>{c('A key-figures table that matches every other screen', 'Talahanayan ng key figures na tugma sa lahat ng screen')}</li>
            </ul>
            <div className="row-wrap" style={{ marginTop: 10 }}>
              <Chip tone="outline">{unitIds.length} {c('units in scope', 'yunit sa saklaw')}</Chip>
              <Chip tone="accent">{c('AI-assisted', 'AI-assisted')}</Chip>
            </div>
          </div>
          <Banner tone="warn">
            {c(
              'The report is generated straight into review and locked: nothing in it can be edited. It is not shared or cited until an officer approves it, and only then can it be published.',
              'Ang ulat ay direktang napupunta sa pagsusuri at naka-lock: walang mae-edit dito. Hindi ito shared o sinasangguni hangga’t hindi inaprubahan ng opisyal, at pagkatapos lamang nito mailalathala.'
            )}
          </Banner>
        </div>
      </div>
    </div>
  );
}
