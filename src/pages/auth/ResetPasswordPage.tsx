import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { z } from 'zod'
import { useResetPasswordMutation } from '../../api/endpoints/auth'
import { Button } from '../../components/common/Button'
import { Alert } from '../../components/common/Feedback'
import { Field, Input } from '../../components/common/Form'
import { errorMessage, useToast } from '../../hooks/useToast'
import { passwordField } from '../../utils/validation'
import { AuthLayout } from './AuthLayout'

const schema = z.object({ password: passwordField, confirm: z.string() }).refine((v) => v.password === v.confirm, { message: 'Passwords do not match', path: ['confirm'] })

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [reset, { isLoading, error }] = useResetPasswordMutation()
  const navigate = useNavigate()
  const toast = useToast()
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await reset({ token, password: v.password }).unwrap()
      toast.success('Password updated', 'Sign in with your new password. Other sessions were signed out.')
      navigate('/login', { replace: true })
    } catch {
      /* shown below */
    }
  })

  return (
    <AuthLayout title="Choose a new password" footer={<Link to="/login" className="font-medium text-brand-600">Back to sign in</Link>}>
      {!token ? (
        <Alert kind="error" title="Invalid reset link">
          This link is incomplete. Request a new one from the <Link to="/forgot-password" className="underline">forgot password</Link> page.
        </Alert>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error && <Alert kind="error">{errorMessage(error)}</Alert>}
          <Field label="New password" htmlFor="pw" error={formState.errors.password?.message} hint="At least 8 characters with a letter and a number.">
            <Input id="pw" type="password" autoComplete="new-password" autoFocus invalid={!!formState.errors.password} {...register('password')} />
          </Field>
          <Field label="Confirm new password" htmlFor="pw2" error={formState.errors.confirm?.message}>
            <Input id="pw2" type="password" autoComplete="new-password" invalid={!!formState.errors.confirm} {...register('confirm')} />
          </Field>
          <Button type="submit" className="w-full" loading={isLoading}>
            Update password
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
