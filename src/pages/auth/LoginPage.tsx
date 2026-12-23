import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useLoginMutation } from '../../api/endpoints/auth'
import { Button } from '../../components/common/Button'
import { Alert } from '../../components/common/Feedback'
import { Field, Input } from '../../components/common/Form'
import { useAppDispatch } from '../../hooks/useAppStore'
import { errorMessage } from '../../hooks/useToast'
import { emailField } from '../../utils/validation'
import { startSession } from '../../utils/session'
import { AuthLayout } from './AuthLayout'

const schema = z.object({ email: emailField, password: z.string().min(1, 'Password is required') })
type Values = z.infer<typeof schema>

export default function LoginPage() {
  const [login, { isLoading, error }] = useLoginMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: string } | null)?.from
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async (v) => {
    try {
      const s = await login(v).unwrap()
      startSession(dispatch, s)
      // Only same-app relative paths are followed after login (no open redirects).
      navigate(from && from.startsWith('/') && !from.startsWith('//') ? from : '/', { replace: true })
    } catch {
      /* shown below */
    }
  })

  return (
    <AuthLayout
      title="Sign in to your account"
      subtitle="Welcome back. Enter your work email and password."
      footer={
        <>
          New to SmartDesk AI?{' '}
          <Link to="/register" className="font-medium text-brand-600 hover:text-brand-700">
            Create an organization
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {error && <Alert kind="error">{errorMessage(error)}</Alert>}
        <Field label="Work email" htmlFor="email" error={formState.errors.email?.message}>
          <Input id="email" type="email" autoComplete="email" autoFocus invalid={!!formState.errors.email} {...register('email')} />
        </Field>
        <Field label="Password" htmlFor="password" error={formState.errors.password?.message}>
          <Input id="password" type="password" autoComplete="current-password" invalid={!!formState.errors.password} {...register('password')} />
        </Field>
        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm font-medium text-brand-600 hover:text-brand-700">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full" loading={isLoading}>
          Sign in
        </Button>
      </form>
    </AuthLayout>
  )
}
