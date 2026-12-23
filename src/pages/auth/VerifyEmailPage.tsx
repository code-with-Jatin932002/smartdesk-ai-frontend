import { CheckCircle2, XCircle } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useVerifyEmailMutation } from '../../api/endpoints/auth'
import { Spinner } from '../../components/common/Feedback'
import { useAppDispatch } from '../../hooks/useAppStore'
import { useAuth } from '../../hooks/useAuth'
import { errorMessage } from '../../hooks/useToast'
import { reloadProfile } from '../../utils/session'
import { AuthLayout } from './AuthLayout'

export default function VerifyEmailPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [verify] = useVerifyEmailMutation()
  const [state, setState] = useState<{ status: 'loading' | 'ok' | 'error'; message?: string }>({ status: token ? 'loading' : 'error', message: token ? undefined : 'This verification link is incomplete.' })
  const ran = useRef(false)
  const { status } = useAuth()
  const dispatch = useAppDispatch()

  useEffect(() => {
    if (!token || ran.current) return
    ran.current = true // tokens are single-use: never submit twice (StrictMode)
    verify({ token })
      .unwrap()
      .then(() => {
        setState({ status: 'ok' })
        if (status === 'authenticated') void reloadProfile(dispatch).catch(() => undefined)
      })
      .catch((err: unknown) => setState({ status: 'error', message: errorMessage(err) }))
  }, [token, verify, status, dispatch])

  return (
    <AuthLayout title="Email verification">
      {state.status === 'loading' && <Spinner label="Verifying" />}
      {state.status === 'ok' && (
        <div className="rounded-xl bg-emerald-50 p-5 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <CheckCircle2 className="mb-2 size-6 text-emerald-600" />
          Your email address is verified.{' '}
          <Link to="/" className="font-semibold underline">
            Continue
          </Link>
        </div>
      )}
      {state.status === 'error' && (
        <div className="rounded-xl bg-red-50 p-5 text-sm text-red-900 ring-1 ring-red-200">
          <XCircle className="mb-2 size-6 text-red-600" />
          {state.message} You can request a new link from the banner after signing in.
        </div>
      )}
    </AuthLayout>
  )
}
