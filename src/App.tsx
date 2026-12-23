import { lazy, Suspense, type ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { PageLoader } from './components/common/Feedback'
import { AppLayout } from './components/layout/AppLayout'
import { NotFoundPage } from './pages/errors/ErrorPages'
import { GuestOnly, HomeRedirect, RequireAuth, RequirePermission, RequireSuperAdmin } from './routes/guards'

// Auth
const LoginPage = lazy(() => import('./pages/auth/LoginPage'))
const RegisterPage = lazy(() => import('./pages/auth/RegisterPage'))
const ForgotPasswordPage = lazy(() => import('./pages/auth/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/auth/ResetPasswordPage'))
const VerifyEmailPage = lazy(() => import('./pages/auth/VerifyEmailPage'))
const AcceptInvitationPage = lazy(() => import('./pages/auth/AcceptInvitationPage'))
// Workspace
const DashboardPage = lazy(() => import('./pages/dashboard/DashboardPage'))
const ChatPage = lazy(() => import('./pages/chat/ChatPage'))
const CreateTicketPage = lazy(() => import('./pages/tickets/CreateTicketPage'))
const TicketDetailPage = lazy(() => import('./pages/tickets/TicketDetailPage'))
const MyTicketsPage = lazy(() => import('./pages/tickets/TicketListPages').then((m) => ({ default: m.MyTicketsPage })))
const AgentQueuePage = lazy(() => import('./pages/tickets/TicketListPages').then((m) => ({ default: m.AgentQueuePage })))
const AllTicketsPage = lazy(() => import('./pages/tickets/TicketListPages').then((m) => ({ default: m.AllTicketsPage })))
const KbBrowsePage = lazy(() => import('./pages/kb/KbBrowsePage'))
const KbArticlePage = lazy(() => import('./pages/kb/KbArticlePage'))
const NotificationsPage = lazy(() => import('./pages/account/NotificationsPage'))
const ProfilePage = lazy(() => import('./pages/account/ProfilePage'))
// Admin
const AdminOverviewPage = lazy(() => import('./pages/admin/AdminOverviewPage'))
const PeoplePage = lazy(() => import('./pages/admin/PeoplePage'))
const TeamsPage = lazy(() => import('./pages/admin/TeamsPage'))
const KbManagementPage = lazy(() => import('./pages/admin/KbManagementPage'))
const SlaSettingsPage = lazy(() => import('./pages/admin/SlaSettingsPage'))
const AiSettingsPage = lazy(() => import('./pages/admin/AiSettingsPage'))
const ReportsPage = lazy(() => import('./pages/admin/ReportsPage'))
const AuditLogPage = lazy(() => import('./pages/admin/AuditLogPage'))
// Platform
const PlatformOverviewPage = lazy(() => import('./pages/platform/PlatformOverviewPage'))
const PlatformOrganizationsPage = lazy(() => import('./pages/platform/PlatformOrganizationsPage'))
const PlatformUsersPage = lazy(() => import('./pages/platform/PlatformUsersPage'))
const SystemMonitoringPage = lazy(() => import('./pages/platform/SystemMonitoringPage'))

const guest = (el: ReactNode) => <GuestOnly>{el}</GuestOnly>
const perm = (any: string[], el: ReactNode) => <RequirePermission any={any}>{el}</RequirePermission>
const platform = (el: ReactNode) => <RequireSuperAdmin>{el}</RequireSuperAdmin>

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route path="/login" element={guest(<LoginPage />)} />
        <Route path="/register" element={guest(<RegisterPage />)} />
        <Route path="/forgot-password" element={guest(<ForgotPasswordPage />)} />
        <Route path="/reset-password" element={guest(<ResetPasswordPage />)} />
        {/* usable both signed in and signed out */}
        <Route path="/verify-email" element={<VerifyEmailPage />} />
        <Route path="/accept-invitation" element={<AcceptInvitationPage />} />

        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route index element={<HomeRedirect />} />
          <Route path="profile" element={<ProfilePage />} />

          {/* Workspace */}
          <Route path="dashboard" element={perm([], <DashboardPage />)} />
          <Route path="chat" element={perm(['ai:chat'], <ChatPage />)} />
          <Route path="chat/:conversationId" element={perm(['ai:chat'], <ChatPage />)} />
          <Route path="my-tickets" element={perm(['tickets:read:own'], <MyTicketsPage />)} />
          <Route path="tickets/new" element={perm(['tickets:create'], <CreateTicketPage />)} />
          <Route path="tickets/:ticketId" element={perm([], <TicketDetailPage />)} />
          <Route path="kb" element={perm(['kb:read'], <KbBrowsePage />)} />
          <Route path="kb/:articleId" element={perm(['kb:read'], <KbArticlePage />)} />
          <Route path="notifications" element={perm([], <NotificationsPage />)} />

          {/* Support */}
          <Route path="queue" element={perm(['tickets:read:assigned'], <AgentQueuePage key="mine" scope="mine" />)} />
          <Route path="queue/team" element={perm(['tickets:read:team', 'tickets:read:all'], <AgentQueuePage key="team" scope="team" />)} />

          {/* IT Admin */}
          <Route path="admin" element={perm(['analytics:read'], <AdminOverviewPage />)} />
          <Route path="admin/tickets" element={perm(['tickets:read:all'], <AllTicketsPage />)} />
          <Route path="admin/people" element={perm(['members:read'], <PeoplePage />)} />
          <Route path="admin/teams" element={perm(['teams:manage'], <TeamsPage />)} />
          <Route path="admin/kb" element={perm(['kb:manage'], <KbManagementPage />)} />
          <Route path="admin/sla" element={perm(['organization:settings:manage'], <SlaSettingsPage />)} />
          <Route path="admin/ai" element={perm(['organization:settings:manage'], <AiSettingsPage />)} />
          <Route path="admin/reports" element={perm(['analytics:read'], <ReportsPage />)} />
          <Route path="admin/audit" element={perm(['audit:read'], <AuditLogPage />)} />

          {/* Super Admin */}
          <Route path="platform" element={platform(<PlatformOverviewPage />)} />
          <Route path="platform/organizations" element={platform(<PlatformOrganizationsPage />)} />
          <Route path="platform/users" element={platform(<PlatformUsersPage />)} />
          <Route path="platform/system" element={platform(<SystemMonitoringPage />)} />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  )
}
