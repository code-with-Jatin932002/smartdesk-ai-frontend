import { useState } from 'react'
import { useResendVerificationMutation } from '../../api/endpoints/auth'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'

export function EmailVerificationBanner() {
  const { user } = useAuth()
  const [resend, { isLoading }] = useResendVerificationMutation()
  const [sent, setSent] = useState(false)
  const toast = useToast()
  if (!user || user.emailVerified) return null
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900 ring-1 ring-inset ring-amber-200">
      <p>Please verify your email address ({user.email}). Check your inbox for the verification link.</p>
      <button
        type="button"
        disabled={isLoading || sent}
        className="font-semibold underline underline-offset-2 disabled:no-underline disabled:opacity-60"
        onClick={async () => {
          try {
            await resend().unwrap()
            setSent(true)
            toast.success('Verification email sent')
          } catch (err) {
            toast.error(err)
          }
        }}
      >
        {sent ? 'Email sent' : 'Resend email'}
      </button>
    </div>
  )
}
