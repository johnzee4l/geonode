import type { Advisory, Plan, Project, ProjectStatus } from '@/types/domain';
import { MUNICIPALITIES, UNITS } from '@/data/seed/geo';
import { INDICATORS_BY_UNIT, LATEST_MONTH } from '@/data/seed/series';
import { buildReportSections, quarterPeriod, topRecommendationTypes } from '@/services/engine/report';
import type { ReportFacts } from '@/types/domain';
import { appendAudit, getStore, mutate, respond, ServiceError } from './client';
import { wsviForMonth } from './wsvi';

export const getPlans = () => respond(() => getStore().plans, 350, 700);

export const getPlan = (id: string) =>
  respond(() => getStore().plans.find((p) => p.id === id) ?? null, 250, 500);

export async function createPlanFromRecommendation(
  recommendationId: string,
  name: string,
  actorId: string
) {
  return respond(
    () =>
      mutate((store) => {
        const rec = store.recommendations.find((r) => r.id === recommendationId);
        if (!rec) throw new ServiceError('not-found', 'Recommendation not found.');
        if (rec.status !== 'Approved')
          throw new ServiceError('not-approved', 'Approve the recommendation before creating a plan.');
        if (!name.trim()) throw new ServiceError('name-required', 'Enter a plan name.');
        const plan: Plan = {
          id: `plan-${Date.now().toString(36)}`,
          name: name.trim(),
          recommendationId: rec.id,
          unitId: rec.unitId,
          status: 'Draft',
          actions: [
            {
              id: 'a1',
              title: 'Field validation and site survey',
              agency: 'DENR-PENRO Marinduque',
              timeline: 'Months 1–2',
              budgetPhp: 350000,
            },
            {
              id: 'a2',
              title: rec.type,
              agency: rec.agencies[0] ?? 'DENR-PENRO Marinduque',
              timeline: 'Months 3–12',
              budgetPhp: 2200000,
            },
          ],
          budgetPhp: 2550000,
          updatedAt: new Date().toISOString(),
        };
        store.plans.unshift(plan);
        appendAudit(actorId, 'Created plan', plan.name);
        return plan;
      }),
    500,
    1000
  );
}

export async function setPlanStatus(id: string, status: Plan['status'], actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        const user = store.users.find((u) => u.id === actorId);
        if (!user || (!user.flags.includes('projectManager') && user.role !== 'admin'))
          throw new ServiceError('forbidden', 'Only project managers can approve plans.');
        const plan = store.plans.find((p) => p.id === id);
        if (!plan) throw new ServiceError('not-found', 'Plan not found.');
        plan.status = status;
        plan.updatedAt = new Date().toISOString();
        appendAudit(actorId, `Moved plan to ${status}`, plan.name);
        return plan;
      }),
    450,
    850
  );
}

export const getProjects = () => respond(() => getStore().projects, 350, 700);

export const getProject = (id: string) =>
  respond(() => getStore().projects.find((p) => p.id === id) ?? null, 250, 500);

export interface CreateProjectInput {
  name: string;
  planId: string;
  municipalityId: string;
  agencies: string[];
  status: ProjectStatus;
  budgetPhp: number;
  milestones: { title: string; due: string }[];
  actorId: string;
}

export async function createProject(input: CreateProjectInput) {
  return respond(
    () =>
      mutate((store) => {
        const plan = store.plans.find((p) => p.id === input.planId);
        if (!plan) throw new ServiceError('plan-required', 'Choose an approved plan.');
        if (plan.status !== 'Approved')
          throw new ServiceError('plan-not-approved', 'Projects can only be created from approved plans.');
        if (!input.name.trim()) throw new ServiceError('name-required', 'Enter a project name.');
        const latest = wsviForMonth(LATEST_MONTH)[plan.unitId];
        const point = INDICATORS_BY_UNIT[plan.unitId][INDICATORS_BY_UNIT[plan.unitId].length - 1];
        const project: Project = {
          id: `proj-${Date.now().toString(36)}`,
          name: input.name.trim(),
          planId: plan.id,
          unitId: plan.unitId,
          municipalityId: input.municipalityId,
          agencies: input.agencies,
          status: input.status,
          milestones: input.milestones.map((m, i) => ({
            id: `m-${Date.now()}-${i}`,
            title: m.title,
            due: m.due,
            done: false,
          })),
          baseline: {
            wsvi: latest.score,
            ndvi: point.ndvi,
            soilMoisture: point.soilMoisture,
            rainfallMm: point.rainfallMm,
          },
          startedAt: new Date().toISOString(),
          budgetPhp: input.budgetPhp,
        };
        store.projects.unshift(project);
        appendAudit(input.actorId, 'Created project', project.name);
        return project;
      }),
    550,
    1100
  );
}

export async function toggleMilestone(
  projectId: string,
  milestoneId: string,
  done: boolean,
  actorId: string
) {
  return respond(
    () =>
      mutate((store) => {
        const project = store.projects.find((p) => p.id === projectId);
        if (!project) throw new ServiceError('not-found', 'Project not found.');
        const milestone = project.milestones.find((m) => m.id === milestoneId);
        if (!milestone) throw new ServiceError('not-found', 'Milestone not found.');
        milestone.done = done;
        appendAudit(actorId, 'Updated project milestone', `${project.name} · ${milestone.title}`);
        return project;
      }),
    300,
    650
  );
}

export interface ProjectImpact {
  project: Project;
  current: { wsvi: number; ndvi: number; soilMoisture: number; rainfallMm: number };
  baseline: { wsvi: number; ndvi: number; soilMoisture: number; rainfallMm: number };
  delta: { wsvi: number; ndvi: number; soilMoisture: number; rainfallMm: number };
}

export async function getProjectImpact(projectId: string) {
  return respond(
    () => {
      const project = getStore().projects.find((p) => p.id === projectId);
      if (!project) throw new ServiceError('not-found', 'Project not found.');
      const latest = wsviForMonth(LATEST_MONTH)[project.unitId];
      const points = INDICATORS_BY_UNIT[project.unitId];
      const point = points[points.length - 1];
      const current = {
        wsvi: latest.score,
        ndvi: point.ndvi,
        soilMoisture: point.soilMoisture,
        rainfallMm: point.rainfallMm,
      };
      const baseline = {
        wsvi: project.baseline.wsvi,
        ndvi: project.baseline.ndvi,
        soilMoisture: project.baseline.soilMoisture,
        rainfallMm: project.baseline.rainfallMm,
      };
      return {
        project,
        current,
        baseline,
        delta: {
          wsvi: Math.round((current.wsvi - baseline.wsvi) * 10) / 10,
          ndvi: Math.round((current.ndvi - baseline.ndvi) * 1000) / 1000,
          soilMoisture: Math.round((current.soilMoisture - baseline.soilMoisture) * 1000) / 1000,
          rainfallMm: Math.round(current.rainfallMm - baseline.rainfallMm),
        },
      } satisfies ProjectImpact;
    },
    300,
    650
  );
}

export const getAdvisories = () => respond(() => getStore().advisories, 300, 650);

export const getPublishedAdvisories = () =>
  respond(
    () => getStore().advisories.filter((a) => a.publishedAt),
    300,
    650
  );

export const getAdvisory = (id: string) =>
  respond(() => getStore().advisories.find((a) => a.id === id) ?? null, 200, 450);

export async function createAdvisory(
  input: Pick<Advisory, 'audience' | 'municipalityIds' | 'title' | 'body' | 'titleTl' | 'bodyTl' | 'language'>,
  actorId: string
) {
  return respond(
    () =>
      mutate((store) => {
        if (!input.title.trim() || !input.body.trim())
          throw new ServiceError('content-required', 'Add a title and body.');
        const advisory: Advisory = {
          ...input,
          id: `adv-${Date.now().toString(36)}`,
          publishedAt: undefined,
        };
        store.advisories.unshift(advisory);
        appendAudit(actorId, 'Drafted advisory', advisory.title);
        return advisory;
      }),
    500,
    1000
  );
}

export async function publishAdvisory(id: string, actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        const advisory = store.advisories.find((a) => a.id === id);
        if (!advisory) throw new ServiceError('not-found', 'Advisory not found.');
        advisory.publishedAt = new Date().toISOString();
        appendAudit(actorId, 'Published advisory', advisory.title);
        return advisory;
      }),
    400,
    800
  );
}

export async function getReportFactsForPlan(unitIds: string): Promise<ReportFacts> {
  const { factsForUnits } = await import('@/services/engine/report');
  const unitList = unitIds ? [unitIds] : [];
  return factsForUnits(unitList, { recommendations: 0, sites: 0 });
}

export const planScopeLabel = (unitId: string) =>
  UNITS.find((u) => u.id === unitId)?.name ?? unitId;

export const municipalityLabel = (id: string) =>
  MUNICIPALITIES.find((m) => m.id === id)?.name ?? id;

export const planPeriod = quarterPeriod;

export const planSections = buildReportSections;

export const recommendationTypes = topRecommendationTypes;
