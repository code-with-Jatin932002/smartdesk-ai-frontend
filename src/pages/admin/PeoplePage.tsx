import { MailPlus, RotateCw, Search, XCircle } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useCreateInvitationMutation, useInvitationsQuery, useMembersQuery, useResendInvitationMutation, useRevokeInvitationMutation, useTeamsQuery, useUpdateMemberRoleMutation, useUpdateMemberStatusMutation } from '../../api/endpoints/organization'
import type { Member, Role } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Badge, EmptyState, ErrorState, SkeletonRows } from '../../components/common/Feedback'
import { Field, Input, Select } from '../../components/common/Form'
import { ConfirmDialog, Modal } from '../../components/common/Modal'
import { DataTable, Pagination } from '../../components/common/Table'
import { Tabs } from '../../components/common/Tabs'
import { ROLE_LABEL } from '../../constants/tickets'
import { useAuth } from '../../hooks/useAuth'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { formatDate, initials, timeAgo } from '../../utils/format'
import { emailField } from '../../utils/validation'

const ROLES: { value: Role; label: string }[] = [
  { value: 'EMPLOYEE', label: 'Employee' },
  { value: 'IT_SUPPORT_AGENT', label: 'Support agent' },
  { value: 'IT_ADMIN', label: 'IT Admin' },
]

function InviteModal({ open, onClose, defaultRole }: { open: boolean; onClose: () => void; defaultRole: Role }) {
  const [create, { isLoading }] = useCreateInvitationMutation()
  const teams = useTeamsQuery({ limit: 100 }, { skip: !open })
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<Role>(defaultRole)
  const [teamIds, setTeamIds] = useState<string[]>([])
  const [err, setErr] = useState<string>()
  const toast = useToast()
  useEffect(() => {
    if (open) {
      setEmail('')
      setRole(defaultRole)
      setTeamIds([])
      setErr(undefined)
    }
  }, [open, defaultRole])
  const submit = async () => {
    const parsed = emailField.safeParse(email)
    if (!parsed.success) return setErr(parsed.error.issues[0]!.message)
    try {
      await create({ email: parsed.data, role, teamIds: role === 'EMPLOYEE' ? undefined : teamIds }).unwrap()
      toast.success('Invitation sent', `${parsed.data} will receive an email with a link to join.`)
      onClose()
    } catch (e) {
      toast.error(e, 'Could not send invitation')
    }
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Invite a person"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button loading={isLoading} onClick={() => void submit()}>Send invitation</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Email" htmlFor="inv-email" error={err}>
          <Input id="inv-email" type="email" value={email} invalid={!!err} onChange={(e) => (setEmail(e.target.value), setErr(undefined))} />
        </Field>
        <Field label="Role" htmlFor="inv-role">
          <Select id="inv-role" value={role} options={ROLES} onChange={(e) => setRole(e.target.value as Role)} />
        </Field>
        {role !== 'EMPLOYEE' && (teams.data?.items.length ?? 0) > 0 && (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-slate-700">Teams</legend>
            <div className="flex flex-wrap gap-2">
              {teams.data!.items.map((t) => (
                <label key={t.id} className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm ring-1 ring-slate-200">
                  <input type="checkbox" checked={teamIds.includes(t.id)} onChange={(e) => setTeamIds(e.target.checked ? [...teamIds, t.id] : teamIds.filter((x) => x !== t.id))} />
                  {t.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>
    </Modal>
  )
}

function MembersTab({ roleFilter }: { roleFilter: string }) {
  const { membership, can } = useAuth()
  const [f, setF] = useUrlState({ page: '1', search: '', status: 'ACTIVE' })
  const [search, setSearch] = useState(f.search)
  const debounced = useDebounce(search)
  useEffect(() => {
    if (debounced !== f.search) setF({ search: debounced })
  }, [debounced, f.search, setF])
  const q = useMembersQuery({ page: Number(f.page) || 1, limit: 20, search: f.search || undefined, role: (roleFilter || undefined) as Role | undefined, status: (f.status || undefined) as 'ACTIVE' | 'DEACTIVATED' | undefined })
  const [setRole] = useUpdateMemberRoleMutation()
  const [setStatus, statusState] = useUpdateMemberStatusMutation()
  const [confirm, setConfirm] = useState<Member | null>(null)
  const toast = useToast()
  const canRole = can('members:update_role')
  const canStatus = can('members:update_status')

  return (
    <Card padded={false}>
      <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name or email…" className="pl-9" aria-label="Search people" />
        </div>
        <Select aria-label="Status" value={f.status} onChange={(e) => setF({ status: e.target.value })} options={[{ value: 'ACTIVE', label: 'Active' }, { value: 'DEACTIVATED', label: 'Deactivated' }]} placeholder="Any status" className="w-auto" />
      </div>
      {q.isLoading ? (
        <SkeletonRows />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No people found" />
      ) : (
        <>
          <DataTable
            caption="Members"
            rows={q.data.items}
            rowKey={(m) => m.id}
            columns={[
              {
                key: 'name',
                header: 'Name',
                cell: (m) => (
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-full bg-slate-100 text-xs font-semibold text-slate-600">{initials(m.user.firstName, m.user.lastName)}</span>
                    <div>
                      <p className="font-medium text-slate-900">
                        {m.user.firstName} {m.user.lastName} {m.isOwner && <Badge className="ml-1">Owner</Badge>} {m.id === membership?.id && <span className="text-xs text-slate-400">(you)</span>}
                      </p>
                      <p className="text-xs text-slate-500">{m.user.email}{!m.user.emailVerified && ' · unverified'}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'role',
                header: 'Role',
                cell: (m) =>
                  canRole && !m.isOwner && m.id !== membership?.id && m.status === 'ACTIVE' ? (
                    <Select
                      aria-label={`Role of ${m.user.firstName}`}
                      className="h-8 w-40 text-xs"
                      value={m.role}
                      options={ROLES}
                      onChange={async (e) => {
                        try {
                          await setRole({ id: m.id, role: e.target.value as Role }).unwrap()
                          toast.success('Role updated', 'Their active sessions were refreshed with the new permissions.')
                        } catch (err) {
                          toast.error(err, 'Could not change role')
                        }
                      }}
                    />
                  ) : (
                    ROLE_LABEL[m.role]
                  ),
              },
              { key: 'teams', header: 'Teams', cell: (m) => (m.teams.length ? m.teams.map((t) => t.name).join(', ') : <span className="text-slate-400">—</span>) },
              { key: 'login', header: 'Last sign-in', cell: (m) => <span className="whitespace-nowrap text-slate-500">{m.user.lastLoginAt ? timeAgo(m.user.lastLoginAt) : 'Never'}</span> },
              { key: 'status', header: 'Status', cell: (m) => (m.status === 'ACTIVE' ? <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20">Active</Badge> : <Badge>Deactivated</Badge>) },
              {
                key: 'actions',
                header: <span className="sr-only">Actions</span>,
                align: 'right',
                cell: (m) =>
                  canStatus && !m.isOwner && m.id !== membership?.id ? (
                    <Button size="sm" variant={m.status === 'ACTIVE' ? 'ghost' : 'secondary'} onClick={() => (m.status === 'ACTIVE' ? setConfirm(m) : void setStatus({ id: m.id, status: 'ACTIVE' }).unwrap().then(() => toast.success('Member reactivated')).catch((e: unknown) => toast.error(e)))}>
                      {m.status === 'ACTIVE' ? 'Deactivate' : 'Reactivate'}
                    </Button>
                  ) : null,
              },
            ]}
          />
          <Pagination meta={q.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
        </>
      )}
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Deactivate member?"
        message={confirm ? `${confirm.user.firstName} ${confirm.user.lastName} will be signed out immediately and lose access to this organization. Their open tickets are unassigned so nothing is lost.` : ''}
        confirmLabel="Deactivate"
        danger
        loading={statusState.isLoading}
        onConfirm={async () => {
          try {
            await setStatus({ id: confirm!.id, status: 'DEACTIVATED' }).unwrap()
            toast.success('Member deactivated')
            setConfirm(null)
          } catch (e) {
            toast.error(e)
          }
        }}
      />
    </Card>
  )
}

function InvitationsTab() {
  const [page, setPage] = useState(1)
  const q = useInvitationsQuery({ page, limit: 20, status: 'pending' })
  const [resend] = useResendInvitationMutation()
  const [revoke] = useRevokeInvitationMutation()
  const toast = useToast()
  const act = (p: Promise<unknown>, ok: string) => p.then(() => toast.success(ok)).catch((e: unknown) => toast.error(e))
  return (
    <Card padded={false}>
      {q.isLoading ? (
        <SkeletonRows />
      ) : q.error ? (
        <ErrorState error={q.error} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No pending invitations" />
      ) : (
        <>
          <DataTable
            caption="Pending invitations"
            rows={q.data.items}
            rowKey={(i) => i.id}
            columns={[
              { key: 'e', header: 'Email', cell: (i) => <span className="font-medium text-slate-900">{i.email}</span> },
              { key: 'r', header: 'Role', cell: (i) => ROLE_LABEL[i.role] },
              { key: 's', header: 'Sent', cell: (i) => timeAgo(i.createdAt) },
              { key: 'x', header: 'Expires', cell: (i) => formatDate(i.expiresAt) },
              {
                key: 'a',
                header: <span className="sr-only">Actions</span>,
                align: 'right',
                cell: (i) => (
                  <div className="flex justify-end gap-1">
                    <Button size="sm" variant="ghost" icon={<RotateCw className="size-3.5" />} onClick={() => void act(resend(i.id).unwrap(), 'Invitation re-sent')}>Resend</Button>
                    <Button size="sm" variant="ghost" icon={<XCircle className="size-3.5" />} onClick={() => void act(revoke(i.id).unwrap(), 'Invitation revoked')}>Revoke</Button>
                  </div>
                ),
              },
            ]}
          />
          <Pagination meta={q.data.pagination} onPage={setPage} />
        </>
      )}
    </Card>
  )
}

export default function PeoplePage() {
  const { can } = useAuth()
  const [s, setS] = useUrlState({ tab: 'all' })
  const [inviting, setInviting] = useState(false)
  const tab = s.tab
  return (
    <>
      <PageHeader
        title="People"
        description="Manage employees, support agents and administrators."
        actions={can('members:invite') && <Button icon={<MailPlus className="size-4" />} onClick={() => setInviting(true)}>Invite</Button>}
      />
      <div className="mb-4">
        <Tabs
          value={tab}
          onChange={(v) => setS({ tab: v })}
          tabs={[
            { value: 'all', label: 'Everyone' },
            { value: 'EMPLOYEE', label: 'Employees' },
            { value: 'IT_SUPPORT_AGENT', label: 'Agents' },
            { value: 'IT_ADMIN', label: 'Admins' },
            ...(can('members:invite') ? [{ value: 'invitations', label: 'Invitations' }] : []),
          ]}
        />
      </div>
      {tab === 'invitations' ? <InvitationsTab /> : <MembersTab key={tab} roleFilter={tab === 'all' ? '' : tab} />}
      <InviteModal open={inviting} onClose={() => setInviting(false)} defaultRole={tab === 'IT_SUPPORT_AGENT' || tab === 'IT_ADMIN' ? (tab as Role) : 'EMPLOYEE'} />
    </>
  )
}
