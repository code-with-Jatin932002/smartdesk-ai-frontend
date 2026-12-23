import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { usePlatformUsersQuery, useSetUserActiveMutation } from '../../api/endpoints/analytics'
import type { PlatformUser } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Badge, EmptyState, ErrorState, SkeletonRows } from '../../components/common/Feedback'
import { Input, Select } from '../../components/common/Form'
import { ConfirmDialog } from '../../components/common/Modal'
import { DataTable, Pagination } from '../../components/common/Table'
import { useAuth } from '../../hooks/useAuth'
import { useDebounce } from '../../hooks/useDebounce'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { formatDate, timeAgo } from '../../utils/format'

export default function PlatformUsersPage() {
  const { user: me } = useAuth()
  const [f, setF] = useUrlState({ page: '1', search: '', active: '' })
  const [text, setText] = useState(f.search)
  const debounced = useDebounce(text)
  useEffect(() => {
    if (debounced !== f.search) setF({ search: debounced })
  }, [debounced, f.search, setF])
  const q = usePlatformUsersQuery({ page: Number(f.page) || 1, limit: 25, search: f.search || undefined, isActive: f.active === '' ? undefined : f.active === 'true' })
  const [setActive, s] = useSetUserActiveMutation()
  const [confirm, setConfirm] = useState<PlatformUser | null>(null)
  const toast = useToast()
  return (
    <>
      <PageHeader title="Global users" description="All user accounts on the platform." />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search name or email…" className="pl-9" aria-label="Search users" />
          </div>
          <Select aria-label="Status" value={f.active} onChange={(e) => setF({ active: e.target.value })} placeholder="Any status" options={[{ value: 'true', label: 'Active' }, { value: 'false', label: 'Disabled' }]} className="w-auto" />
        </div>
        {q.isLoading ? (
          <SkeletonRows />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : !q.data?.items.length ? (
          <EmptyState title="No users found" />
        ) : (
          <>
            <DataTable
              caption="Users"
              rows={q.data.items}
              rowKey={(u) => u.id}
              columns={[
                { key: 'n', header: 'User', cell: (u) => (<div><p className="font-medium text-slate-900">{u.firstName} {u.lastName} {u.platformRole === 'SUPER_ADMIN' && <Badge className="ml-1 bg-violet-50 text-violet-700 ring-violet-600/20">Super Admin</Badge>}</p><p className="text-xs text-slate-500">{u.email}</p></div>) },
                { key: 'o', header: 'Organizations', cell: (u) => u.organizationCount, align: 'right' },
                { key: 'v', header: 'Email', cell: (u) => (u.emailVerified ? 'Verified' : <span className="text-amber-700">Unverified</span>) },
                { key: 'l', header: 'Last sign-in', cell: (u) => (u.lastLoginAt ? timeAgo(u.lastLoginAt) : 'Never') },
                { key: 'c', header: 'Joined', cell: (u) => formatDate(u.createdAt) },
                { key: 's', header: 'Status', cell: (u) => (u.isActive ? <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20">Active</Badge> : <Badge className="bg-red-50 text-red-700 ring-red-600/20">Disabled</Badge>) },
                {
                  key: 'x',
                  header: <span className="sr-only">Actions</span>,
                  align: 'right',
                  cell: (u) =>
                    u.id === me?.id ? null : (
                      <Button size="sm" variant={u.isActive ? 'ghost' : 'secondary'} onClick={() => (u.isActive ? setConfirm(u) : void setActive({ id: u.id, isActive: true }).unwrap().then(() => toast.success('User enabled')).catch((e: unknown) => toast.error(e)))}>
                        {u.isActive ? 'Disable' : 'Enable'}
                      </Button>
                    ),
                },
              ]}
            />
            <Pagination meta={q.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
          </>
        )}
      </Card>
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Disable this account?"
        message={`${confirm?.email ?? ''} will be signed out everywhere and cannot sign in to any organization.`}
        confirmLabel="Disable"
        danger
        loading={s.isLoading}
        onConfirm={() =>
          void setActive({ id: confirm!.id, isActive: false })
            .unwrap()
            .then(() => (toast.success('User disabled'), setConfirm(null)))
            .catch((e: unknown) => toast.error(e))
        }
      />
    </>
  )
}
