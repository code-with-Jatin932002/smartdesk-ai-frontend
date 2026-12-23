import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { z } from 'zod'
import { useForgotPasswordMutation } from '../../api/endpoints/auth'
import { Button } from '../../components/common/Button'
import { Alert } from '../../components/common/Feedback'
import { Field, Input } from '../../components/common/Form'
import { errorMessage } from '../../hooks/useToast'
import { emailField } from '../../utils/validation'
import { AuthLayout } from './AuthLayout'

const schema = z.object({ email: emailField })

export default function ForgotPasswordPage() {
  const [forgot, { isLoading, error }] = useForgotPasswordMutation()
  const [sentTo, setSentTo] = useState<string | null>(null)
  const { register, handleSubmit, formState } = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) })

  const onSubmit = handleSubmit(async (v) => {
    try {
      await forgot(v).unwrap()
      setSentTo(v.email)
    } catch {
      /* shown below */
    }
  })

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="Enter your account email and we'll send you a reset link."
      footer={
        <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
          Back to sign in
        </Link>
      }
    >
      {sentTo ? (
        <div className="rounded-xl bg-emerald-50 p-5 text-sm text-emerald-900 ring-1 ring-emerald-200">
          <MailCheck className="mb-2 size-6 text-emerald-600" />
          If an account exists for <strong>{sentTo}</strong>, a password reset link is on its way. The link expires soon, so use it right away.
        </div>
      ) : (
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          {error && <Alert kind="error">{errorMessage(error)}</Alert>}
          <Field label="Email" htmlFor="email" error={formState.errors.email?.message}>
            <Input id="email" type="email" autoComplete="email" autoFocus invalid={!!formState.errors.email} {...register('email')} />
          </Field>
          <Button type="submit" className="w-full" loading={isLoading}>
            Send reset link
          </Button>
        </form>
      )}
    </AuthLayout>
  )
}
