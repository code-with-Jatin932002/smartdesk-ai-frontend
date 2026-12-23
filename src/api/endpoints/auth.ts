import { baseApi } from '../baseApi'
import type { AuthSession, MyOrganization, Profile, SessionInfo } from '../types'

export const authApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    login: b.mutation<AuthSession, { email: string; password: string }>({ query: (data) => ({ url: '/auth/login', method: 'POST', data }) }),
    register: b.mutation<AuthSession, { organizationName: string; firstName: string; lastName: string; email: string; password: string }>({
      query: (data) => ({ url: '/auth/register', method: 'POST', data }),
    }),
    logout: b.mutation<unknown, void>({ query: () => ({ url: '/auth/logout', method: 'POST' }) }),
    logoutAll: b.mutation<unknown, void>({ query: () => ({ url: '/auth/logout-all', method: 'POST' }), invalidatesTags: ['Sessions'] }),
    forgotPassword: b.mutation<unknown, { email: string }>({ query: (data) => ({ url: '/auth/forgot-password', method: 'POST', data }) }),
    resetPassword: b.mutation<unknown, { token: string; password: string }>({ query: (data) => ({ url: '/auth/reset-password', method: 'POST', data }) }),
    verifyEmail: b.mutation<unknown, { token: string }>({ query: (data) => ({ url: '/auth/verify-email', method: 'POST', data }) }),
    resendVerification: b.mutation<unknown, void>({ query: () => ({ url: '/auth/resend-verification', method: 'POST' }) }),
    switchOrganization: b.mutation<AuthSession, { organizationId: string }>({ query: (data) => ({ url: '/auth/switch-organization', method: 'POST', data }) }),
    sessions: b.query<SessionInfo[], void>({ query: () => ({ url: '/auth/sessions' }), providesTags: ['Sessions'] }),
    revokeSession: b.mutation<unknown, string>({ query: (id) => ({ url: `/auth/sessions/${id}`, method: 'DELETE' }), invalidatesTags: ['Sessions'] }),

    profile: b.query<Profile, void>({ query: () => ({ url: '/users/me' }), providesTags: ['Profile'] }),
    myOrganizations: b.query<MyOrganization[], void>({ query: () => ({ url: '/users/me/organizations' }), providesTags: ['Profile'] }),
    updateProfile: b.mutation<unknown, { firstName?: string; lastName?: string }>({ query: (data) => ({ url: '/users/me', method: 'PATCH', data }), invalidatesTags: ['Profile'] }),
    changePassword: b.mutation<unknown, { currentPassword: string; newPassword: string }>({ query: (data) => ({ url: '/users/me/change-password', method: 'POST', data }) }),

    previewInvitation: b.mutation<{ organization: { name: string }; email: string; role: string; accountExists: boolean; expiresAt: string }, { token: string }>({
      query: (data) => ({ url: '/invitations/preview', method: 'POST', data }),
    }),
    acceptInvitation: b.mutation<AuthSession, { token: string; password: string; firstName?: string; lastName?: string }>({
      query: (data) => ({ url: '/invitations/accept', method: 'POST', data }),
    }),
  }),
})

export const {
  useLoginMutation,
  useRegisterMutation,
  useLogoutMutation,
  useLogoutAllMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useVerifyEmailMutation,
  useResendVerificationMutation,
  useSwitchOrganizationMutation,
  useSessionsQuery,
  useRevokeSessionMutation,
  useProfileQuery,
  useMyOrganizationsQuery,
  useUpdateProfileMutation,
  useChangePasswordMutation,
  usePreviewInvitationMutation,
  useAcceptInvitationMutation,
} = authApi
