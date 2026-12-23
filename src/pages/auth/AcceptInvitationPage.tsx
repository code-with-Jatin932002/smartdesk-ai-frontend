import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAcceptInvitationMutation, usePreviewInvitationMutation } from '../../api/endpoints/auth'
import { Button } from '../../components/common/Button'
import { Alert, Spinner } from '../../components/common/Feedback'
import { Field, Input } from '../../components/common/Form'
import { ROLE_LABEL } from '../../constants/tickets'
import { useAppDispatch } from '../../hooks/useAppStore'
import { errorMessage } from '../../hooks/useToast'
import { startSession } from '../../utils/session'
import { nameField, passwordField } from '../../utils/validation'
import { AuthLayout } from './AuthLayout'

export default function AcceptInvitationPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [preview, previewState] = usePreviewInvitationMutation()
  const [accept, acceptState] = useAcceptInvitationMutation()
  const [form, setForm] = useState({ firstName: '', lastName: '', password: '' })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const ran = useRef(false)

  useEffect(() => {
    if (token && !ran.current) {
      ran.current = true
      void preview({ token })
    }
  }, [token, preview])

  const inv = previewState.data
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}
    if (!inv?.accountExists) {
      const fn = nameField.safeParse(form.firstName)
      const ln = nameField.safeParse(form.lastName)
      const pw = passwordField.safeParse(form.password)
      if (!fn.success) errs.firstName = fn.error.issues[0]!.message
      if (!ln.success) errs.lastName = ln.error.issues[0]!.message
      if (!pw.success) errs.password = pw.error.issues[0]!.message
    } else if (!form.password) errs.password = 'Enter your current password'
    setErrors(errs)
    if (Object.keys(errs).length) return
    try {
      const s = await accept({ token, password: form.password, ...(inv?.accountExists ? {} : { firstName: form.firstName, lastName: form.lastName }) }).unwrap()
      startSession(dispatch, s)
      navigate('/', { replace: true })
    } catch {
      /* shown below */
    }
  }

  return (
    <AuthLayout title="Join your team" footer={<Link to="/login" className="font-medium text-brand-600">Back to sign in</Link>}>
      {!token && <Alert kind="error">This invitation link is incomplete.</Alert>}
      {previewState.isLoading && <Spinner />}
      {previewState.error && <Alert kind="error" title="Invitation unavailable">{errorMessage(previewState.error)}</Alert>}
      {inv && (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <div className="rounded-lg bg-slate-50 p-4 text-sm ring-1 ring-slate-200">
            You're invited to join <strong>{inv.organization.name}</strong> as <strong>{ROLE_LABEL[inv.role] ?? inv.role}</strong> with <strong>{inv.email}</strong>.
          </div>
          {acceptState.error && <Alert kind="error">{errorMessage(acceptState.error)}</Alert>}
          {!inv.accountExists && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="First name" htmlFor="fn" error={errors.firstName}>
                <Input id="fn" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} invalid={!!errors.firstName} />
              </Field>
              <Field label="Last name" htmlFor="ln" error={errors.lastName}>
                <Input id="ln" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} invalid={!!errors.lastName} />
              </Field>
            </div>
          )}
          <Field
            label={inv.accountExists ? 'Your current password' : 'Choose a password'}
            htmlFor="pw"
            error={errors.password}
            hint={inv.accountExists ? 'You already have an account – confirm it is you.' : 'At least 8 characters with a letter and a number.'}
          >
            <Input id="pw" type="password" autoComplete={inv.accountExists ? 'current-password' : 'new-password'} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} invalid={!!errors.password} />
          </Field>
          <Button type="submit" className="w-full" loading={acceptState.isLoading}>
            Accept invitation
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
