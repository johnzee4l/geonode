import type { FieldValidation, ValidationDraft } from '@/types/domain';
import { getStore, mutate, respond, ServiceError } from './client';

export async function getValidations() {
  return respond(() => getStore().validations, 350, 700);
}

export async function getValidation(id: string) {
  return respond(
    () => getStore().validations.find((v) => v.id === id) ?? null,
    200,
    450
  );
}

export async function createValidation(draft: ValidationDraft, validatorId: string) {
  return respond(
    () =>
      mutate((store) => {
        const user = store.users.find((u) => u.id === validatorId);
        if (!user || !user.flags.includes('fieldValidator'))
          throw new ServiceError(
            'forbidden',
            'Only field validators can record a validation.'
          );
        if (!draft.notes.trim())
          throw new ServiceError('notes-required', 'Add field notes for the record.');
        const validation: FieldValidation = {
          id: `val-${Date.now().toString(36)}`,
          targetId: draft.targetId,
          targetType: draft.targetType,
          validatorId,
          visitDate: draft.visitDate,
          checklist: draft.checklist,
          outcome: draft.outcome,
          notes: draft.notes.trim(),
          followUp: draft.followUp,
        };
        store.validations.unshift(validation);
        if (draft.targetType === 'recommendation') {
          const rec = store.recommendations.find((r) => r.id === draft.targetId);
          if (rec) {
            rec.status = draft.outcome === 'DoesNotSupport' ? 'Rejected' : 'Reviewed';
            rec.reviewNote = `Field validation ${draft.outcome.toLowerCase()} the recommendation.`;
            rec.updatedAt = new Date().toISOString();
          }
        }
        store.audit.unshift({
          id: `aud-${Date.now()}`,
          actorId: validatorId,
          action: 'Recorded field validation',
          target: `${validation.id} · ${validation.targetId}`,
          at: new Date().toISOString(),
        });
        return validation;
      }),
    600,
    1200
  );
}
