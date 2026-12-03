import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, UserCheck, UserX } from 'lucide-react';
import { useI18n } from '@/i18n';
import { useSession } from '@/store/session';
import { useUi } from '@/store/ui';
import {
  createGovernmentUser,
  getUsers,
  setUserActive,
  updateUserAccess,
} from '@/services/api/admin';
import type { DenrFlag, Role, User } from '@/types/domain';
import {
  Banner,
  Button,
  Checkbox,
  Chip,
  Field,
  Input,
  PageHead,
  Select,
  Skeleton,
  StatusChip,
  Switch,
  Trust,
} from '@/components/ui/primitives';
import { DataTable, type Column } from '@/components/ui/DataTable';
import { Dialog } from '@/components/ui/Dialog';

const ROLES: Role[] = ['denr', 'admin'];
const FLAGS: DenrFlag[] = ['analyst', 'fieldValidator', 'projectManager'];

export default function AdminUsers() {
  const { t, c } = useI18n();
  const user = useSession((s) => s.user);
  const toast = useUi((s) => s.toast);
  const queryClient = useQueryClient();
  const users = useQuery({ queryKey: ['users'], queryFn: getUsers });
  const staff = users.data ?? [];
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [form, setForm] = useState({
    name: '',
    email: '',
    role: 'denr' as Role,
    flags: [] as DenrFlag[],
  });
  const [editForm, setEditForm] = useState({ role: 'denr' as Role, flags: [] as DenrFlag[] });
  const [saving, setSaving] = useState(false);

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ['users'] });
    await users.refetch();
  };

  const create = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await createGovernmentUser({
        name: form.name,
        email: form.email,
        role: form.role,
        flags: form.role === 'denr' ? form.flags : [],
        actorId: user.id,
      });
      await refresh();
      toast(c('Account created.', 'Nagawa ang account.'), 'success');
      setOpen(false);
      setForm({ name: '', email: '', role: 'denr', flags: [] });
    } catch (error) {
      toast(
        error instanceof Error && error.message.includes('already')
          ? c('That email address is already in use.', 'Ginagamit na ang email address na iyon.')
          : c('The account could not be created.', 'Hindi nagawa ang account.'),
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  const saveAccess = async () => {
    if (!user || !editing) return;
    setSaving(true);
    try {
      await updateUserAccess(editing.id, editForm.role, editForm.flags, user.id);
      await refresh();
      toast(c('Access updated and audited.', 'Na-update ang access at naitala.'), 'success');
      setEditing(null);
    } catch {
      toast(c('Access could not be updated.', 'Hindi na-update ang access.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const columns: Column<User>[] = [
    {
      key: 'name',
      header: c('Account', 'Account'),
      render: (row) => (
        <div>
          <div className="primary">{row.name}</div>
          <div className="small faint">{row.email}</div>
        </div>
      ),
      sortValue: (row) => row.name,
    },
    {
      key: 'role',
      header: c('Role', 'Role'),
      render: (row) => <Chip tone={row.role === 'admin' ? 'accent' : 'outline'}>{t(`role.${row.role}`)}</Chip>,
      sortValue: (row) => row.role,
    },
    {
      key: 'flags',
      header: c('Flags', 'Flag'),
      render: (row) =>
        row.flags.length ? (
          <div className="row-wrap" style={{ gap: 4 }}>
            {row.flags.map((flag) => (
              <Chip key={flag} tone="outline">
                {flag}
              </Chip>
            ))}
          </div>
        ) : (
          <span className="small faint">{c('None', 'Wala')}</span>
        ),
    },
    {
      key: 'office',
      header: c('Office', 'Opisina'),
      render: (row) => <span className="small muted">{row.office ?? '—'}</span>,
    },
    {
      key: 'active',
      header: t('common.status'),
      render: (row) => (
        <div onClick={(event) => event.stopPropagation()}>
          <Switch
            checked={row.active}
            label={row.active ? c('Active', 'Aktibo') : c('Inactive', 'Hindi aktibo')}
            onChange={async (value) => {
              if (!user) return;
              await setUserActive(row.id, value, user.id);
              await refresh();
              toast(value ? c('Account activated.', 'Na-activate ang account.') : c('Account deactivated.', 'Na-deactivate ang account.'), 'success');
            }}
          />
        </div>
      ),
      sortValue: (row) => (row.active ? 1 : 0),
    },
    {
      key: 'edit',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          size="sm"
          variant="ghost"
          icon={<KeyRound size={13} />}
          onClick={(event) => {
            event.stopPropagation();
            setEditing(row);
            setEditForm({ role: row.role, flags: row.flags });
          }}
        >
          {c('Access', 'Access')}
        </Button>
      ),
    },
  ];

  return (
    <div className="page stack-24">
      <PageHead
        kicker={c('Administration', 'Administrasyon')}
        title={t('nav.users')}
        subtitle={c(
          'Government accounts are created here. Roles and DENR flags decide which operational controls are visible.',
          'Dito ginagawa ang account ng gobyerno. Ang role at DENR flag ang nagtatakda kung aling kontrol ang nakikita.'
        )}
        actions={
          <Button variant="primary" size="sm" onClick={() => setOpen(true)} icon={<Plus size={13} />}>
            {c('Create account', 'Gumawa ng account')}
          </Button>
        }
      />

      <Banner tone="accent">
        {c(
          'Accounts are scoped to this provincial workspace. Deactivating an account hides it from sign-in but does not erase its audit trail.',
          'Ang account ay para sa provincial workspace na ito. Ang pag-deactivate ay nagtatago nito sa sign-in ngunit hindi binubura ang audit trail.'
        )}
      </Banner>

      {users.isLoading && <Skeleton height={280} />}
      <DataTable
        rows={staff}
        columns={columns}
        rowKey={(row) => row.id}
        searchable
        getSearchText={(row) => `${row.name} ${row.email} ${row.role} ${row.flags.join(' ')}`}
        csvName="accounts"
        pageSize={12}
        initialSort={{ key: 'name', dir: 'asc' }}
        emptyTitle={c('No account on file', 'Walang account sa file')}
      />

      <div className="grid-3">
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('DENR accounts', 'DENR account')}</div>
          <div className="mono" style={{ fontSize: 24 }}>
            {staff.filter((u) => u.role === 'denr').length}
          </div>
        </div>
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('Administrators', 'Administrator')}</div>
          <div className="mono" style={{ fontSize: 24 }}>
            {staff.filter((u) => u.role === 'admin').length}
          </div>
        </div>
        <div className="surface" style={{ padding: 16 }}>
          <div className="label">{c('Inactive', 'Hindi aktibo')}</div>
          <div className="mono" style={{ fontSize: 24 }}>
            {staff.filter((u) => !u.active).length}
          </div>
        </div>
      </div>

      <Trust source="Workspace access register" date={c('Live', 'Live')} cadence={c('Per change', 'Kada pagbabago')} />

      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={c('Create a government account', 'Gumawa ng government account')}
        description={c(
          'The account is created with the standard access phrase and must be changed by the administrator through the normal process.',
          'Ang account ay may standard access phrase at dapat palitan ng administrator sa normal na proseso.'
        )}
        actions={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={saving} onClick={() => void create()} icon={<UserCheck size={14} />}>
              {c('Create account', 'Gumawa ng account')}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label={t('common.fullName')} htmlFor="new-name">
            <Input id="new-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
          </Field>
          <Field label={t('common.email')} htmlFor="new-email">
            <Input id="new-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          </Field>
          <Field label={c('Role', 'Role')} htmlFor="new-role">
            <Select
              id="new-role"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(`role.${role}`)}
                </option>
              ))}
            </Select>
          </Field>
          {form.role === 'denr' && (
            <div>
              <div className="label" style={{ marginBottom: 6 }}>{c('DENR flags', 'DENR flag')}</div>
              <div className="stack">
                {FLAGS.map((flag) => (
                  <Checkbox
                    key={flag}
                    label={flag}
                    checked={form.flags.includes(flag)}
                    onChange={(value) =>
                      setForm({
                        ...form,
                        flags: value ? [...form.flags, flag] : form.flags.filter((f) => f !== flag),
                      })
                    }
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      </Dialog>

      <Dialog
        open={!!editing}
        onClose={() => setEditing(null)}
        title={c('Update access', 'I-update ang access')}
        description={editing?.email}
        actions={
          <>
            <Button variant="ghost" onClick={() => setEditing(null)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" loading={saving} onClick={() => void saveAccess()}>
              {t('common.save')}
            </Button>
          </>
        }
      >
        <div className="stack">
          <Field label={c('Role', 'Role')} htmlFor="edit-role">
            <Select
              id="edit-role"
              value={editForm.role}
              onChange={(event) => setEditForm({ ...editForm, role: event.target.value as Role })}
            >
              {ROLES.map((role) => (
                <option key={role} value={role}>
                  {t(`role.${role}`)}
                </option>
              ))}
            </Select>
          </Field>
          {editForm.role === 'denr' && (
            <div>
              <div className="label" style={{ marginBottom: 6 }}>{c('DENR flags', 'DENR flag')}</div>
              <div className="stack">
                {FLAGS.map((flag) => (
                  <Checkbox
                    key={flag}
                    label={flag}
                    checked={editForm.flags.includes(flag)}
                    onChange={(value) =>
                      setEditForm({
                        ...editForm,
                        flags: value ? [...editForm.flags, flag] : editForm.flags.filter((f) => f !== flag),
                      })
                    }
                  />
                ))}
              </div>
            </div>
          )}
          {editing && !editing.active && (
            <Banner tone="warn">
              <UserX size={13} style={{ verticalAlign: -2 }} />{' '}
              {c('This account is inactive and cannot sign in.', 'Hindi aktibo ang account na ito at hindi makakapag-sign in.')}
            </Banner>
          )}
        </div>
      </Dialog>
    </div>
  );
}
