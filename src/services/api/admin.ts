import type { DataSource, DenrFlag, Role, User } from '@/types/domain';
import { OFFICES, SEEDED_ACCESS_PHRASE } from '@/data/seed/people';
import { appendAudit, getStore, mutate, respond, ServiceError, writeCredential } from './client';

export async function getUsers() {
  return respond(() => getStore().users, 350, 650);
}

export interface CreateUserInput {
  name: string;
  email: string;
  role: Role;
  flags: DenrFlag[];
  office?: string;
  actorId: string;
}

export async function createGovernmentUser(input: CreateUserInput) {
  return respond(
    () =>
      mutate((store) => {
        const actor = store.users.find((u) => u.id === input.actorId);
        if (!actor || actor.role !== 'admin')
          throw new ServiceError('forbidden', 'Only administrators can create accounts.');
        const email = input.email.trim().toLowerCase();
        if (store.users.some((u) => u.email.toLowerCase() === email))
          throw new ServiceError('email-taken', 'An account already uses this email address.');
        if (!input.name.trim() || !email)
          throw new ServiceError('fields-required', 'Enter a name and email address.');
        const user: User = {
          id: `u-${Date.now().toString(36)}`,
          name: input.name.trim(),
          email,
          role: input.role,
          flags: input.role === 'denr' ? input.flags : [],
          office: input.office || OFFICES[0],
          language: 'en',
          active: true,
        };
        store.users.push(user);
        writeCredential(email, SEEDED_ACCESS_PHRASE);
        appendAudit(input.actorId, 'Created government account', `${user.name} · ${user.role}`);
        return user;
      }),
    500,
    1000
  );
}

export async function setUserActive(userId: string, active: boolean, actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        const user = store.users.find((u) => u.id === userId);
        if (!user) throw new ServiceError('not-found', 'Account not found.');
        user.active = active;
        appendAudit(actorId, active ? 'Activated account' : 'Deactivated account', user.email);
        return user;
      }),
    300,
    650
  );
}

export async function updateUserAccess(
  userId: string,
  role: Role,
  flags: DenrFlag[],
  actorId: string
) {
  return respond(
    () =>
      mutate((store) => {
        const user = store.users.find((u) => u.id === userId);
        if (!user) throw new ServiceError('not-found', 'Account not found.');
        user.role = role;
        user.flags = role === 'denr' ? flags : [];
        appendAudit(actorId, 'Updated account permissions', user.email);
        return user;
      }),
    300,
    650
  );
}

export async function getDataSources() {
  return respond(() => getStore().dataSources, 300, 650);
}

export async function updateDataSource(id: string, patch: Partial<DataSource>, actorId: string) {
  return respond(
    () =>
      mutate((store) => {
        const source = store.dataSources.find((d) => d.id === id);
        if (!source) throw new ServiceError('not-found', 'Data source not found.');
        Object.assign(source, patch);
        appendAudit(actorId, 'Updated data source', source.name);
        return source;
      }),
    300,
    650
  );
}

export async function getAuditLog() {
  return respond(() => getStore().audit, 350, 700);
}

export async function getNotifications(userId: string) {
  return respond(
    () => getStore().notifications.filter((n) => n.userId === userId),
    250,
    500
  );
}

export async function markNotificationsRead(userId: string) {
  return respond(
    () =>
      mutate((store) => {
        store.notifications.forEach((n) => {
          if (n.userId === userId) n.read = true;
        });
        return true;
      }),
    150,
    300
  );
}
