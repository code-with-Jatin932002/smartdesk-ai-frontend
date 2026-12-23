import { baseApi, toPaged } from '../baseApi'
import type {
  AgentPerformance,
  AiUsageReport,
  AnalyticsOverview,
  DistributionRow,
  MyStats,
  OrgActivity,
  Pagination,
  PlatformOrganization,
  PlatformOrganizationDetail,
  PlatformOverview,
  PlatformTrendPoint,
  PlatformUser,
  RangeMeta,
  RangeQuery,
  SlaReport,
  SystemStatus,
  TicketReportRow,
  TrendPoint,
  AuditLog,
} from '../types'

type Paged<T> = { items: T[]; pagination: Pagination }

export const analyticsApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    analyticsOverview: b.query<AnalyticsOverview, RangeQuery>({ query: (params) => ({ url: '/analytics/overview', params: { ...params } }), providesTags: ['Analytics'] }),
    analyticsTrends: b.query<{ range: RangeMeta; timezone: string; points: TrendPoint[] }, RangeQuery>({
      query: (params) => ({ url: '/analytics/trends', params: { ...params } }),
      providesTags: ['Analytics'],
    }),
    analyticsDistribution: b.query<{ range: RangeMeta; byCategory: DistributionRow[]; byPriority: DistributionRow[]; byStatus: DistributionRow[] }, RangeQuery>({
      query: (params) => ({ url: '/analytics/distribution', params: { ...params } }),
      providesTags: ['Analytics'],
    }),
    agentPerformance: b.query<Paged<AgentPerformance>, RangeQuery & { page?: number; limit?: number }>({
      query: (params) => ({ url: '/analytics/agents', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<AgentPerformance>(res),
      providesTags: ['Analytics'],
    }),
    slaReport: b.query<SlaReport, RangeQuery>({ query: (params) => ({ url: '/analytics/sla', params: { ...params } }), providesTags: ['Analytics'] }),
    aiUsageReport: b.query<AiUsageReport, RangeQuery>({ query: (params) => ({ url: '/analytics/ai-usage', params: { ...params } }), providesTags: ['Analytics'] }),
    myStats: b.query<MyStats, RangeQuery>({ query: (params) => ({ url: '/analytics/me', params: { ...params } }), providesTags: ['Analytics'] }),
    ticketReport: b.query<Paged<TicketReportRow>, RangeQuery & { page?: number; limit?: number; status?: string; priority?: string; category?: string }>({
      query: (params) => ({ url: '/analytics/reports/tickets', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<TicketReportRow>(res),
      providesTags: ['Analytics'],
    }),

    // ── Super Admin ──
    platformStats: b.query<Record<string, unknown>, void>({ query: () => ({ url: '/platform/stats' }), providesTags: ['Platform'] }),
    platformOverview: b.query<PlatformOverview, RangeQuery>({ query: (params) => ({ url: '/platform/analytics/overview', params: { ...params } }), providesTags: ['Platform'] }),
    platformTrends: b.query<{ range: RangeMeta; points: PlatformTrendPoint[] }, RangeQuery>({
      query: (params) => ({ url: '/platform/analytics/trends', params: { ...params } }),
      providesTags: ['Platform'],
    }),
    platformOrgActivity: b.query<Paged<OrgActivity>, RangeQuery & { page?: number; limit?: number; sort?: string; search?: string }>({
      query: (params) => ({ url: '/platform/analytics/organizations', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<OrgActivity>(res),
      providesTags: ['Platform'],
    }),
    platformAiUsage: b.query<
      { range: RangeMeta; byOperation: AiUsageReport['byOperation']; byProvider: { provider: string; model: string; requests: number; failures: number; tokens: number }[]; topOrganizations: { organizationId: string; name: string; requests: number; tokens: number }[] },
      RangeQuery
    >({ query: (params) => ({ url: '/platform/analytics/ai-usage', params: { ...params } }), providesTags: ['Platform'] }),
    systemStatus: b.query<SystemStatus, void>({ query: () => ({ url: '/platform/system' }), providesTags: ['Platform'] }),
    platformOrganizations: b.query<Paged<PlatformOrganization>, { page?: number; limit?: number; search?: string; isActive?: boolean }>({
      query: (params) => ({ url: '/platform/organizations', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<PlatformOrganization>(res),
      providesTags: ['Platform'],
    }),
    platformOrganization: b.query<PlatformOrganizationDetail, string>({ query: (id) => ({ url: `/platform/organizations/${id}` }), providesTags: ['Platform'] }),
    setOrganizationActive: b.mutation<unknown, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({ url: `/platform/organizations/${id}/status`, method: 'PATCH', data: { isActive } }),
      invalidatesTags: ['Platform'],
    }),
    platformUsers: b.query<Paged<PlatformUser>, { page?: number; limit?: number; search?: string; isActive?: boolean }>({
      query: (params) => ({ url: '/platform/users', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<PlatformUser>(res),
      providesTags: ['Platform'],
    }),
    setUserActive: b.mutation<unknown, { id: string; isActive: boolean }>({
      query: ({ id, isActive }) => ({ url: `/platform/users/${id}/status`, method: 'PATCH', data: { isActive } }),
      invalidatesTags: ['Platform'],
    }),
    platformAuditLogs: b.query<Paged<AuditLog & { organizationId: string | null }>, { page?: number; limit?: number; action?: string }>({
      query: (params) => ({ url: '/platform/audit-logs', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<AuditLog & { organizationId: string | null }>(res),
      providesTags: ['Platform'],
    }),
  }),
})

export const {
  useAnalyticsOverviewQuery,
  useAnalyticsTrendsQuery,
  useAnalyticsDistributionQuery,
  useAgentPerformanceQuery,
  useSlaReportQuery,
  useAiUsageReportQuery,
  useMyStatsQuery,
  useTicketReportQuery,
  usePlatformStatsQuery,
  usePlatformOverviewQuery,
  usePlatformTrendsQuery,
  usePlatformOrgActivityQuery,
  usePlatformAiUsageQuery,
  useSystemStatusQuery,
  usePlatformOrganizationsQuery,
  usePlatformOrganizationQuery,
  useSetOrganizationActiveMutation,
  usePlatformUsersQuery,
  useSetUserActiveMutation,
  usePlatformAuditLogsQuery,
} = analyticsApi
