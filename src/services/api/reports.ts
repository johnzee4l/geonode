import type { Language, Report, ReportStatus } from '@/types/domain';
import { MUNICIPALITIES, UNITS } from '@/data/seed/geo';
import {
  buildReportSections,
  factsForUnits,
  quarterPeriod,
  topRecommendationTypes,
} from '@/services/engine/report';
import { appendAudit, getStore, mutate, respond, ServiceError } from './client';

export async function getReports() {
  return respond(() => getStore().reports, 350, 750);
}

export async function getPublishedReports() {
  return respond(
    () => getStore().reports.filter((r) => r.status === 'Published'),
    350,
    700
  );
}

export async function getReport(id: string) {
  return respond(
    () => getStore().reports.find((r) => r.id === id) ?? null,
    250,
    500
  );
}

export interface GenerateReportInput {
  kind: 'technical' | 'brief' | 'plan';
  scope: 'watershed' | 'municipality';
  scopeId: string;
  language: Language;
  actorId: string;
}

export async function generateReport(input: GenerateReportInput) {
  return respond(
    () =>
      mutate((store) => {
        const unitIds =
          input.scope === 'watershed'
            ? [input.scopeId]
            : UNITS.filter((u) =>
                u.municipalityIds.includes(input.scopeId)
              ).map((u) => u.id);
        if (!unitIds.length)
          throw new ServiceError('scope-required', 'Choose a watershed or municipality.');
        const scopeName =
          input.scope === 'watershed'
            ? (UNITS.find((u) => u.id === input.scopeId)?.name ?? '')
            : (MUNICIPALITIES.find((m) => m.id === input.scopeId)?.name ?? '');
        const recs = store.recommendations.filter((r) => unitIds.includes(r.unitId)).length;
        const sites = 15;
        const facts = factsForUnits(unitIds, { recommendations: recs, sites });
        facts.scopeName = scopeName;
        const period = quarterPeriod();
        const confidence =
          facts.meanScore >= 50 ? 'High' : facts.meanScore >= 30 ? 'Medium' : 'Low';
        const types = topRecommendationTypes(unitIds);
        const scopeLabel =
          input.scope === 'watershed' ? `${scopeName} sub-watershed` : `${scopeName} municipality`;
        const sections = buildReportSections({
          kind: input.kind,
          scopeName,
          scopeLabel,
          period,
          language: input.language,
          facts,
          confidence,
          types,
        });
        const sectionsTl = buildReportSections({
          kind: input.kind,
          scopeName,
          scopeLabel,
          period,
          language: 'tl',
          facts,
          confidence,
          types,
        });
        const report: Report = {
          id: `rpt-${Date.now().toString(36)}`,
          kind: input.kind,
          type:
            input.kind === 'technical'
              ? 'Technical assessment'
              : input.kind === 'brief'
                ? 'Area brief'
                : 'Intervention plan',
          scope: input.scope,
          scopeName,
          period,
          language: input.language,
          status: 'InReview',
          sections,
          sectionsTl,
          generatedAt: new Date().toISOString(),
          authorId: input.actorId,
          confidence,
          facts,
        };
        store.reports.unshift(report);
        appendAudit(
          input.actorId,
          'Generated report for review',
          `${report.type} — ${scopeName}`
        );
        return report;
      }),
    1600,
    3200
  );
}

const TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  InReview: ['Approved'],
  Approved: ['Published'],
  Published: ['Approved'],
};

export async function setReportStatus(
  id: string,
  status: ReportStatus,
  actorId: string
) {
  return respond(
    () =>
      mutate((store) => {
        const report = store.reports.find((r) => r.id === id);
        if (!report) throw new ServiceError('not-found', 'Report not found.');
        if (!TRANSITIONS[report.status].includes(status))
          throw new ServiceError(
            'invalid-transition',
            `A report in ${report.status} cannot move to ${status}.`
          );
        report.status = status;
        store.audit.unshift({
          id: `aud-${Date.now()}`,
          actorId,
          action: `Moved report to ${status}`,
          target: `${report.type} — ${report.scopeName}`,
          at: new Date().toISOString(),
        });
        return report;
      }),
    400,
    800
  );
}
