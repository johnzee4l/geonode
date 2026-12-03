import type { RecStatus, Recommendation } from '@/types/domain';
import { UNITS, UNIT_PROFILES } from '@/data/seed/geo';
import { PRIORITY_SITES } from '@/data/seed/records';
import { RECOMMENDATION_TYPES, firedRules } from '@/services/engine/recommender';
import { appendAudit, getStore, mutate, respond, ServiceError } from './client';

const requireDenr = (actorId: string) => {
  const user = getStore().users.find((u) => u.id === actorId);
  if (!user || (user.role !== 'denr' && user.role !== 'admin'))
    throw new ServiceError('forbidden', 'Only DENR personnel can review recommendations.');
  return user;
};

export async function getRecommendations() {
  return respond(() => getStore().recommendations, 350, 750);
}

export async function getRecommendation(id: string) {
  return respond(
    () => getStore().recommendations.find((r) => r.id === id) ?? null,
    250,
    500
  );
}

export async function updateRecommendationStatus(
  id: string,
  status: RecStatus,
  note: string,
  actorId: string
) {
  return respond(
    () =>
      mutate((store) => {
        requireDenr(actorId);
        if (!note.trim())
          throw new ServiceError('note-required', 'A review note is required to change status.');
        const rec = store.recommendations.find((r) => r.id === id);
        if (!rec) throw new ServiceError('not-found', 'Recommendation not found.');
        rec.status = status;
        rec.reviewNote = note.trim();
        rec.updatedAt = new Date().toISOString();
        store.audit.unshift({
          id: `aud-${Date.now()}`,
          actorId,
          action: `Marked recommendation ${status.toLowerCase()}`,
          target: rec.title,
          at: new Date().toISOString(),
        });
        const authorless = store.notifications.filter((n) => n.userId === 'u-analyst');
        if (authorless.length < 40) {
          store.notifications.unshift({
            id: `ntf-${Date.now()}`,
            userId: 'u-analyst',
            title: `Recommendation ${status}`,
            body: rec.title,
            at: new Date().toISOString(),
            read: false,
            href: `/app/recommendations/${rec.id}`,
          });
        }
        return rec;
      }),
    450,
    900
  );
}

export async function createRecommendationFromSite(siteId: string, actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        requireDenr(actorId);
        const site = PRIORITY_SITES.find((s) => s.id === siteId);
        if (!site) throw new ServiceError('not-found', 'Priority site not found.');
        const unit = UNITS.find((u) => u.id === site.unitId)!;
        const profile = UNIT_PROFILES[unit.id];
        const rule =
          firedRules(profile).find((r) => r.type === site.recommendedType) ??
          firedRules(profile)[0];
        const rec: Recommendation = {
          id: `rec-${Date.now().toString(36)}`,
          type: site.recommendedType,
          unitId: site.unitId,
          siteId: site.id,
          evidence: rule ? rule.evidence(profile) : ['Site signals reviewed by the analysis section'],
          confidence: rule?.confidence ?? 'Medium',
          agencies: rule?.agencies ?? ['DENR-PENRO Marinduque'],
          status: 'Suggested',
          updatedAt: new Date().toISOString(),
          title: `${site.recommendedType} — ${unit.name}`,
          rationale:
            rule?.rationale ??
            'Site-level signals support the recommended intervention for this sub-watershed.',
        };
        store.recommendations.unshift(rec);
        appendAudit(actorId, 'Created recommendation', rec.title);
        return rec;
      }),
    500,
    1000
  );
}
