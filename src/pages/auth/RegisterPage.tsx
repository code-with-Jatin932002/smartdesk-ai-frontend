import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useRegisterMutation } from '../../api/endpoints/auth'
import { Button } from '../../components/common/Button'
import { Alert } from '../../components/common/Feedback'
import { Field, Input } from '../../components/common/Form'
import { useAppDispatch } from '../../hooks/useAppStore'
import { errorMessage } from '../../hooks/useToast'
import { startSession } from '../../utils/session'
import { emailField, nameField, passwordField } from '../../utils/validation'
import { AuthLayout } from './AuthLayout'

const schema = z
  .object({
    organizationName: z.string().trim().min(2, 'At least 2 characters').max(120),
    firstName: nameField,
    lastName: nameField,
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: 'Passwords do not match', path: ['confirmPassword'] })
type Values = z.infer<typeof schema>

export default function RegisterPage() {
  const [registerAccount, { isLoading, error }] = useRegisterMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  const { register, handleSubmit, formState } = useForm<Values>({ resolver: zodResolver(schema) })
  const e = formState.errors

  const onSubmit = handleSubmit(async ({ confirmPassword: _c, ...v }) => {
    try {
      const s = await registerAccount(v).unwrap()
      startSession(dispatch, s)
      navigate('/', { replace: true })
    } catch {
      /* shown below */
    }
  })

  return (
    <AuthLayout
      title="Create your organization"
      subtitle="Set up SmartDesk AI for your company. You'll be the IT administrator."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-brand-600 hover:text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {error && <Alert kind="error">{errorMessage(error)}</Alert>}
        <Field label="Organization name" htmlFor="org" error={e.organizationName?.message}>
          <Input id="org" autoComplete="organization" invalid={!!e.organizationName} {...register('organizationName')} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="First name" htmlFor="fn" error={e.firstName?.message}>
            <Input id="fn" autoComplete="given-name" invalid={!!e.firstName} {...register('firstName')} />
          </Field>
          <Field label="Last name" htmlFor="ln" error={e.lastName?.message}>
            <Input id="ln" autoComplete="family-name" invalid={!!e.lastName} {...register('lastName')} />
          </Field>
        </div>
        <Field label="Work email" htmlFor="email" error={e.email?.message}>
          <Input id="email" type="email" autoComplete="email" invalid={!!e.email} {...register('email')} />
        </Field>
        <Field label="Password" htmlFor="pw" error={e.password?.message} hint="At least 8 characters with a letter and a number.">
          <Input id="pw" type="password" autoComplete="new-password" invalid={!!e.password} {...register('password')} />
        </Field>
        <Field label="Confirm password" htmlFor="pw2" error={e.confirmPassword?.message}>
          <Input id="pw2" type="password" autoComplete="new-password" invalid={!!e.confirmPassword} {...register('confirmPassword')} />
        </Field>
        <Button type="submit" className="w-full" loading={isLoading}>
          Create organization
        </Button>
      </form>
    </AuthLayout>
  )
}
