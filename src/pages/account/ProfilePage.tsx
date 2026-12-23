import { zodResolver } from '@hookform/resolvers/zod'
import { Building2, Check, LogOut, Monitor } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useChangePasswordMutation, useLogoutAllMutation, useMyOrganizationsQuery, useRevokeSessionMutation, useSessionsQuery, useSwitchOrganizationMutation, useUpdateProfileMutation } from '../../api/endpoints/auth'
import { useNotificationPrefsQuery, useUpdateNotificationPrefsMutation } from '../../api/endpoints/notifications'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Badge, ErrorState, SkeletonRows } from '../../components/common/Feedback'
import { Field, Input, Toggle } from '../../components/common/Form'
import { Tabs } from '../../components/common/Tabs'
import { NOTIFICATION_TYPES, ROLE_LABEL } from '../../constants/tickets'
import { useAppDispatch } from '../../hooks/useAppStore'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { formatDateTime, timeAgo } from '../../utils/format'
import { endSession, reloadProfile, startSession } from '../../utils/session'
import { nameField, passwordField } from '../../utils/validation'

function ProfileForm() {
  const { user } = useAuth()
  const [update, { isLoading }] = useUpdateProfileMutation()
  const dispatch = useAppDispatch()
  const toast = useToast()
  const schema = z.object({ firstName: nameField, lastName: nameField })
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema), values: { firstName: user?.firstName ?? '', lastName: user?.lastName ?? '' } })
  return (
    <Card title="Personal details">
      <form
        className="max-w-lg space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            await update(v).unwrap()
            await reloadProfile(dispatch)
            toast.success('Profile updated')
          } catch (e) {
            toast.error(e)
          }
        })}
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" htmlFor="fn" error={formState.errors.firstName?.message}>
            <Input id="fn" {...register('firstName')} />
          </Field>
          <Field label="Last name" htmlFor="ln" error={formState.errors.lastName?.message}>
            <Input id="ln" {...register('lastName')} />
          </Field>
        </div>
        <Field label="Email" htmlFor="em" hint={user?.emailVerified ? 'Verified' : 'Not verified yet'}>
          <Input id="em" value={user?.email ?? ''} disabled readOnly />
        </Field>
        <Button type="submit" loading={isLoading} disabled={!formState.isDirty}>Save</Button>
      </form>
    </Card>
  )
}

function PasswordForm() {
  const [change, { isLoading }] = useChangePasswordMutation()
  const toast = useToast()
  const schema = z.object({ currentPassword: z.string().min(1, 'Required'), newPassword: passwordField, confirm: z.string() }).refine((v) => v.newPassword === v.confirm, { message: 'Passwords do not match', path: ['confirm'] })
  const { register, handleSubmit, formState, reset } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })
  const e = formState.errors
  return (
    <Card title="Change password" description="Changing your password signs you out on all other devices.">
      <form
        className="max-w-lg space-y-4"
        onSubmit={handleSubmit(async (v) => {
          try {
            await change({ currentPassword: v.currentPassword, newPassword: v.newPassword }).unwrap()
            reset()
            toast.success('Password changed', 'Other devices were signed out.')
          } catch (err) {
            toast.error(err)
          }
        })}
      >
        <Field label="Current password" htmlFor="cp" error={e.currentPassword?.message}>
          <Input id="cp" type="password" autoComplete="current-password" {...register('currentPassword')} />
        </Field>
        <Field label="New password" htmlFor="np" error={e.newPassword?.message} hint="At least 8 characters with a letter and a number.">
          <Input id="np" type="password" autoComplete="new-password" {...register('newPassword')} />
        </Field>
        <Field label="Confirm new password" htmlFor="np2" error={e.confirm?.message}>
          <Input id="np2" type="password" autoComplete="new-password" {...register('confirm')} />
        </Field>
        <Button type="submit" loading={isLoading}>Change password</Button>
      </form>
    </Card>
  )
}

function Sessions() {
  const q = useSessionsQuery()
  const [revoke] = useRevokeSessionMutation()
  const [logoutAll, all] = useLogoutAllMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <Card
      title="Active sessions"
      padded={false}
      actions={
        <Button size="sm" variant="secondary" icon={<LogOut className="size-3.5" />} loading={all.isLoading} onClick={() => void logoutAll().unwrap().then(() => (endSession(dispatch), navigate('/login', { replace: true }))).catch((e: unknown) => toast.error(e))}>
          Sign out everywhere
        </Button>
      }
    >
      {q.isLoading ? (
        <SkeletonRows rows={2} />
      ) : q.error ? (
        <ErrorState error={q.error} />
      ) : (
        <ul className="divide-y divide-slate-100">
          {q.data?.map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 px-5 py-3">
              <div className="flex min-w-0 items-center gap-3">
                <Monitor className="size-5 shrink-0 text-slate-400" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900" title={s.userAgent ?? undefined}>
                    {s.userAgent ? s.userAgent.slice(0, 80) : 'Unknown device'} {s.current && <Badge className="ml-1 bg-emerald-50 text-emerald-700 ring-emerald-600/20">This device</Badge>}
                  </p>
                  <p className="text-xs text-slate-500">
                    {s.ipAddress ?? 'Unknown IP'} · active {timeAgo(s.lastUsedAt)} · signed in {formatDateTime(s.createdAt)}
                    {s.organization ? ` · ${s.organization.name}` : ''}
                  </p>
                </div>
              </div>
              {!s.current && (
                <Button size="sm" variant="ghost" onClick={() => void revoke(s.id).unwrap().then(() => toast.success('Session revoked')).catch((e: unknown) => toast.error(e))}>
                  Revoke
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function NotificationPrefs() {
  const q = useNotificationPrefsQuery()
  const [update, { isLoading }] = useUpdateNotificationPrefsMutation()
  const toast = useToast()
  if (q.isLoading) return <SkeletonRows rows={3} />
  if (q.error || !q.data) return <ErrorState error={q.error} />
  const p = q.data
  const save = (patch: Partial<typeof p>) => void update(patch).unwrap().then(() => toast.success('Preferences saved')).catch((e: unknown) => toast.error(e))
  return (
    <Card title="Notifications" description="In-app notifications are always on. Choose what you also receive by email.">
      <Toggle checked={p.emailEnabled} disabled={isLoading} onChange={(v) => save({ emailEnabled: v })} label="Email notifications" description="Send me an email for the notification types enabled below." />
      <fieldset className="mt-6">
        <legend className="mb-3 text-sm font-medium text-slate-700">Notify me about</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {NOTIFICATION_TYPES.map((t) => (
            <label key={t.value} className="flex items-center gap-2 text-sm text-slate-700">
              <input
                type="checkbox"
                disabled={!t.mutable || isLoading}
                checked={!p.mutedTypes.includes(t.value)}
                onChange={(e) => save({ mutedTypes: e.target.checked ? p.mutedTypes.filter((x) => x !== t.value) : [...p.mutedTypes, t.value] })}
              />
              {t.label}
              {!t.mutable && <span className="text-xs text-slate-400">(required)</span>}
            </label>
          ))}
        </div>
      </fieldset>
    </Card>
  )
}

function Organizations() {
  const q = useMyOrganizationsQuery()
  const [switchOrg, s] = useSwitchOrganizationMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <Card title="Organizations" padded={false}>
      {q.isLoading ? (
        <SkeletonRows rows={2} />
      ) : (
        <ul className="divide-y divide-slate-100">
          {q.data?.map((o) => (
            <li key={o.organization.id} className="flex items-center justify-between px-5 py-3">
              <div className="flex items-center gap-3">
                <Building2 className="size-5 text-slate-400" />
                <div>
                  <p className="text-sm font-medium text-slate-900">{o.organization.name}</p>
                  <p className="text-xs text-slate-500">{ROLE_LABEL[o.role]}{o.isOwner ? ' · owner' : ''}</p>
                </div>
              </div>
              {o.current ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><Check className="size-3.5" /> Current</span>
              ) : (
                <Button
                  size="sm"
                  variant="secondary"
                  loading={s.isLoading}
                  onClick={async () => {
                    try {
                      const session = await switchOrg({ organizationId: o.organization.id }).unwrap()
                      startSession(dispatch, session)
                      navigate('/', { replace: true })
                      toast.success(`Switched to ${o.organization.name}`)
                    } catch (e) {
                      toast.error(e)
                    }
                  }}
                >
                  Switch
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export default function ProfilePage() {
  const { organization, membership } = useAuth()
  const [s, setS] = useUrlState({ tab: 'profile' })
  type T = 'profile' | 'security' | 'notifications' | 'organizations'
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Profile & settings" description={organization && membership ? `${ROLE_LABEL[membership.role]} at ${organization.name}` : undefined} />
      <div className="mb-6">
        <Tabs
          value={s.tab as T}
          onChange={(v) => setS({ tab: v })}
          tabs={[
            { value: 'profile', label: 'Profile' },
            { value: 'security', label: 'Security' },
            ...(organization ? [{ value: 'notifications' as T, label: 'Notifications' }] : []),
            { value: 'organizations', label: 'Organizations' },
          ]}
        />
      </div>
      <div className="space-y-6">
        {s.tab === 'profile' && <ProfileForm />}
        {s.tab === 'security' && (
          <>
            <PasswordForm />
            <Sessions />
          </>
        )}
        {s.tab === 'notifications' && organization && <NotificationPrefs />}
        {s.tab === 'organizations' && <Organizations />}
      </div>
    </div>
  )
}
