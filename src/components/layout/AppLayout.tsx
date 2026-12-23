import { useState } from 'react'
import { Outlet } from 'react-router-dom'
import { useRealtimeConnection } from '../../hooks/useRealtime'
import { useAuth } from '../../hooks/useAuth'
import { Alert } from '../common/Feedback'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'
import { EmailVerificationBanner } from './EmailVerificationBanner'

export function AppLayout() {
  const [open, setOpen] = useState(false)
  const { organization, isSuperAdmin } = useAuth()
  useRealtimeConnection()
  return (
    <div className="min-h-screen">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="lg:pl-64">
        <Topbar onMenu={() => setOpen(true)} />
        <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <EmailVerificationBanner />
          {!organization && !isSuperAdmin && (
            <div className="mb-6">
              <Alert kind="warning" title="No active organization">
                Your account is not an active member of any organization. Ask your IT administrator for an invitation.
              </Alert>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  )
}
