import { baseApi, toPaged } from '../baseApi'
import type { AuditLog, Invitation, Member, OrgSettings, Organization, Pagination, Role, Team } from '../types'

type Paged<T> = { items: T[]; pagination: Pagination }
export interface TeamDetail extends Team {
  members: { id: string; role: Role; status: string; user: { id: string; email: string; firstName: string; lastName: string }; addedAt: string }[]
}
type DeepPartial<T> = { [K in keyof T]?: T[K] extends object ? (T[K] extends unknown[] ? T[K] : DeepPartial<T[K]>) : T[K] }

export const organizationApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    currentOrganization: b.query<Organization & Record<string, unknown>, void>({ query: () => ({ url: '/organizations/current' }), providesTags: ['Settings'] }),
    updateOrganization: b.mutation<Organization, { name: string }>({ query: (data) => ({ url: '/organizations/current', method: 'PATCH', data }), invalidatesTags: ['Settings', 'Profile'] }),
    orgSettings: b.query<OrgSettings, void>({ query: () => ({ url: '/organizations/current/settings' }), providesTags: ['Settings'] }),
    updateOrgSettings: b.mutation<OrgSettings, DeepPartial<OrgSettings>>({
      query: (data) => ({ url: '/organizations/current/settings', method: 'PATCH', data }),
      invalidatesTags: ['Settings'],
    }),

    members: b.query<Paged<Member>, { page?: number; limit?: number; search?: string; role?: Role; status?: 'ACTIVE' | 'DEACTIVATED'; teamId?: string }>({
      query: (params) => ({ url: '/organizations/current/members', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<Member>(res),
      providesTags: ['Member'],
    }),
    updateMemberRole: b.mutation<Member, { id: string; role: Role }>({
      query: ({ id, role }) => ({ url: `/organizations/current/members/${id}/role`, method: 'PATCH', data: { role } }),
      invalidatesTags: ['Member', 'Team'],
    }),
    updateMemberStatus: b.mutation<Member, { id: string; status: 'ACTIVE' | 'DEACTIVATED' }>({
      query: ({ id, status }) => ({ url: `/organizations/current/members/${id}/status`, method: 'PATCH', data: { status } }),
      invalidatesTags: ['Member', 'Team', 'TicketList'],
    }),

    invitations: b.query<Paged<Invitation>, { page?: number; limit?: number; status?: 'pending' | 'accepted' | 'revoked' | 'expired' }>({
      query: (params) => ({ url: '/organizations/current/invitations', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<Invitation>(res),
      providesTags: ['Invitation'],
    }),
    createInvitation: b.mutation<Invitation, { email: string; role: Role; teamIds?: string[] }>({
      query: (data) => ({ url: '/organizations/current/invitations', method: 'POST', data }),
      invalidatesTags: ['Invitation'],
    }),
    resendInvitation: b.mutation<unknown, string>({ query: (id) => ({ url: `/organizations/current/invitations/${id}/resend`, method: 'POST' }), invalidatesTags: ['Invitation'] }),
    revokeInvitation: b.mutation<unknown, string>({ query: (id) => ({ url: `/organizations/current/invitations/${id}`, method: 'DELETE' }), invalidatesTags: ['Invitation'] }),

    teams: b.query<Paged<Team>, { page?: number; limit?: number; search?: string; mine?: boolean }>({
      query: (params) => ({ url: '/teams', params: { ...params, mine: params.mine ? 'true' : undefined }, raw: true }),
      transformResponse: (res) => toPaged<Team>(res),
      providesTags: ['Team'],
    }),
    team: b.query<TeamDetail, string>({ query: (id) => ({ url: `/teams/${id}` }), providesTags: (_r, _e, id) => [{ type: 'Team', id }] }),
    createTeam: b.mutation<Team, { name: string; description?: string }>({ query: (data) => ({ url: '/teams', method: 'POST', data }), invalidatesTags: ['Team'] }),
    updateTeam: b.mutation<Team, { id: string; name?: string; description?: string }>({
      query: ({ id, ...data }) => ({ url: `/teams/${id}`, method: 'PATCH', data }),
      invalidatesTags: ['Team'],
    }),
    deleteTeam: b.mutation<unknown, string>({ query: (id) => ({ url: `/teams/${id}`, method: 'DELETE' }), invalidatesTags: ['Team', 'Member'] }),
    addTeamMember: b.mutation<unknown, { teamId: string; membershipId: string }>({
      query: ({ teamId, membershipId }) => ({ url: `/teams/${teamId}/members`, method: 'POST', data: { membershipId } }),
      invalidatesTags: ['Team', 'Member'],
    }),
    removeTeamMember: b.mutation<unknown, { teamId: string; membershipId: string }>({
      query: ({ teamId, membershipId }) => ({ url: `/teams/${teamId}/members/${membershipId}`, method: 'DELETE' }),
      invalidatesTags: ['Team', 'Member'],
    }),

    auditLogs: b.query<Paged<AuditLog>, { page?: number; limit?: number; action?: string; from?: string; to?: string }>({
      query: (params) => ({ url: '/organizations/current/audit-logs', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<AuditLog>(res),
      providesTags: ['Audit'],
    }),
  }),
})

export const {
  useCurrentOrganizationQuery,
  useUpdateOrganizationMutation,
  useOrgSettingsQuery,
  useUpdateOrgSettingsMutation,
  useMembersQuery,
  useUpdateMemberRoleMutation,
  useUpdateMemberStatusMutation,
  useInvitationsQuery,
  useCreateInvitationMutation,
  useResendInvitationMutation,
  useRevokeInvitationMutation,
  useTeamsQuery,
  useTeamQuery,
  useCreateTeamMutation,
  useUpdateTeamMutation,
  useDeleteTeamMutation,
  useAddTeamMemberMutation,
  useRemoveTeamMemberMutation,
  useAuditLogsQuery,
} = organizationApi
