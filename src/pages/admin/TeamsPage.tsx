import { Plus, Trash2, UserMinus, UsersRound } from 'lucide-react'
import { useState } from 'react'
import { useAddTeamMemberMutation, useCreateTeamMutation, useDeleteTeamMutation, useMembersQuery, useRemoveTeamMemberMutation, useTeamQuery, useTeamsQuery, useUpdateTeamMutation } from '../../api/endpoints/organization'
import type { Team } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { EmptyState, ErrorState, SkeletonRows, Spinner } from '../../components/common/Feedback'
import { Field, Input, Select, Textarea } from '../../components/common/Form'
import { ConfirmDialog, Modal } from '../../components/common/Modal'
import { ROLE_LABEL } from '../../constants/tickets'
import { useToast } from '../../hooks/useToast'
import { cn } from '../../utils/format'

function TeamForm({ team, open, onClose }: { team: Team | null; open: boolean; onClose: () => void }) {
  const [create, c] = useCreateTeamMutation()
  const [update, u] = useUpdateTeamMutation()
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [lastOpen, setLastOpen] = useState(false)
  const toast = useToast()
  if (open !== lastOpen) {
    setLastOpen(open)
    if (open) {
      setName(team?.name ?? '')
      setDescription(team?.description ?? '')
    }
  }
  const valid = name.trim().length >= 2
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={team ? 'Edit team' : 'New team'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!valid}
            loading={c.isLoading || u.isLoading}
            onClick={async () => {
              try {
                if (team) await update({ id: team.id, name: name.trim(), description: description.trim() }).unwrap()
                else await create({ name: name.trim(), description: description.trim() || undefined }).unwrap()
                toast.success(team ? 'Team updated' : 'Team created')
                onClose()
              } catch (e) {
                toast.error(e)
              }
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Name" htmlFor="team-name" hint="e.g. Network, Service Desk L1">
          <Input id="team-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field label="Description" htmlFor="team-desc">
          <Textarea id="team-desc" rows={3} value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

function TeamDetail({ id, onEdit, onDeleted }: { id: string; onEdit: (t: Team) => void; onDeleted: () => void }) {
  const q = useTeamQuery(id)
  const staff = useMembersQuery({ limit: 100, status: 'ACTIVE' })
  const [add, addState] = useAddTeamMemberMutation()
  const [remove] = useRemoveTeamMemberMutation()
  const [del, delState] = useDeleteTeamMutation()
  const [pick, setPick] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const toast = useToast()
  if (q.isLoading) return <Spinner />
  if (q.error || !q.data) return <ErrorState error={q.error} />
  const t = q.data
  const memberIds = new Set(t.members.map((m) => m.id))
  const candidates = (staff.data?.items ?? []).filter((m) => m.role !== 'EMPLOYEE' && !memberIds.has(m.id))
  return (
    <Card
      title={t.name}
      description={t.description ?? undefined}
      actions={
        <>
          <Button size="sm" variant="ghost" onClick={() => onEdit(t)}>Edit</Button>
          <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => setConfirmDelete(true)}>Delete</Button>
        </>
      }
    >
      <div className="mb-4 flex gap-2">
        <Select aria-label="Add a member" value={pick} onChange={(e) => setPick(e.target.value)} placeholder="Add an agent or admin…" options={candidates.map((m) => ({ value: m.id, label: `${m.user.firstName} ${m.user.lastName} (${ROLE_LABEL[m.role]})` }))} />
        <Button
          disabled={!pick}
          loading={addState.isLoading}
          icon={<Plus className="size-4" />}
          onClick={async () => {
            try {
              await add({ teamId: t.id, membershipId: pick }).unwrap()
              setPick('')
              toast.success('Member added')
            } catch (e) {
              toast.error(e)
            }
          }}
        >
          Add
        </Button>
      </div>
      {t.members.length === 0 ? (
        <EmptyState title="No members yet" description="Only support agents and admins can belong to teams." />
      ) : (
        <ul className="divide-y divide-slate-100">
          {t.members.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="text-sm font-medium text-slate-900">{m.user.firstName} {m.user.lastName}</p>
                <p className="text-xs text-slate-500">{ROLE_LABEL[m.role]} · {m.user.email}</p>
              </div>
              <Button
                size="sm"
                variant="ghost"
                icon={<UserMinus className="size-3.5" />}
                onClick={() =>
                  void remove({ teamId: t.id, membershipId: m.id })
                    .unwrap()
                    .then(() => toast.success('Removed from team'))
                    .catch((e: unknown) => toast.error(e))
                }
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete ${t.name}?`}
        message="Tickets routed to this team become unrouted. Members keep their accounts."
        confirmLabel="Delete team"
        danger
        loading={delState.isLoading}
        onConfirm={async () => {
          try {
            await del(t.id).unwrap()
            toast.success('Team deleted')
            setConfirmDelete(false)
            onDeleted()
          } catch (e) {
            toast.error(e)
          }
        }}
      />
    </Card>
  )
}

export default function TeamsPage() {
  const q = useTeamsQuery({ limit: 100 })
  const [selected, setSelected] = useState<string | null>(null)
  const [form, setForm] = useState<{ open: boolean; team: Team | null }>({ open: false, team: null })
  const current = selected ?? q.data?.items[0]?.id ?? null
  return (
    <>
      <PageHeader title="Teams" description="Group agents by expertise. Tickets routed to a team appear in its members' queue." actions={<Button icon={<Plus className="size-4" />} onClick={() => setForm({ open: true, team: null })}>New team</Button>} />
      {q.isLoading ? (
        <SkeletonRows />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : !q.data?.items.length ? (
        <Card>
          <EmptyState icon={<UsersRound className="size-6 text-slate-400" />} title="No teams yet" description="Create teams like 'Network' or 'Access management' to route tickets to the right people." action={<Button onClick={() => setForm({ open: true, team: null })}>Create a team</Button>} />
        </Card>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <Card padded={false}>
            <ul className="divide-y divide-slate-100">
              {q.data.items.map((t) => (
                <li key={t.id}>
                  <button type="button" onClick={() => setSelected(t.id)} className={cn('flex w-full items-center justify-between px-5 py-3 text-left hover:bg-slate-50', current === t.id && 'bg-brand-50')}>
                    <span className="font-medium text-slate-900">{t.name}</span>
                    <span className="text-xs text-slate-500">{t.memberCount ?? 0} members</span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <div className="lg:col-span-2">{current && <TeamDetail key={current} id={current} onEdit={(team) => setForm({ open: true, team })} onDeleted={() => setSelected(null)} />}</div>
        </div>
      )}
      <TeamForm open={form.open} team={form.team} onClose={() => setForm({ open: false, team: null })} />
    </>
  )
}
