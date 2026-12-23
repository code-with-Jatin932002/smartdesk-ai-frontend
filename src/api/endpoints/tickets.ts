import { baseApi, toPaged } from '../baseApi'
import type {
  Activity,
  AssignmentSuggestion,
  Attachment,
  ClassificationResult,
  Comment,
  Insight,
  Pagination,
  PriorityResult,
  ResolutionResult,
  SimilarTicket,
  SummaryResult,
  Ticket,
  TicketCategory,
  TicketListQuery,
  TicketPriority,
} from '../types'

type PagedResult<T> = { items: T[]; pagination: Pagination }

export const ticketsApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    tickets: b.query<PagedResult<Ticket>, TicketListQuery>({
      query: (params) => ({ url: '/tickets', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<Ticket>(res),
      providesTags: ['TicketList'],
    }),
    ticket: b.query<Ticket, string>({ query: (id) => ({ url: `/tickets/${id}` }), providesTags: (_r, _e, id) => [{ type: 'Ticket', id }] }),
    createTicket: b.mutation<Ticket, { subject: string; description: string; category: TicketCategory; priority?: TicketPriority }>({
      query: (data) => ({ url: '/tickets', method: 'POST', data }),
      invalidatesTags: ['TicketList', 'Analytics'],
    }),
    updateTicket: b.mutation<Ticket, { id: string; subject?: string; description?: string; category?: TicketCategory; priority?: TicketPriority; dueAt?: string | null }>({
      query: ({ id, ...data }) => ({ url: `/tickets/${id}`, method: 'PATCH', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Ticket', id: a.id }, 'TicketList', 'Activities', 'Insights'],
    }),
    assignTicket: b.mutation<Ticket, { id: string; assigneeMembershipId?: string | null; teamId?: string | null }>({
      query: ({ id, ...data }) => ({ url: `/tickets/${id}/assign`, method: 'POST', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Ticket', id: a.id }, 'TicketList', 'Activities', 'Analytics'],
    }),
    acceptTicket: b.mutation<Ticket, string>({
      query: (id) => ({ url: `/tickets/${id}/accept`, method: 'POST' }),
      invalidatesTags: (_r, _e, id) => [{ type: 'Ticket', id }, 'TicketList', 'Activities', 'Analytics'],
    }),
    changeStatus: b.mutation<Ticket, { id: string; status: 'OPEN' | 'IN_PROGRESS' | 'PENDING' | 'CLOSED'; note?: string }>({
      query: ({ id, ...data }) => ({ url: `/tickets/${id}/status`, method: 'PATCH', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Ticket', id: a.id }, 'TicketList', 'Activities', 'Comments', 'Analytics'],
    }),
    resolveTicket: b.mutation<Ticket, { id: string; resolution: string }>({
      query: ({ id, ...data }) => ({ url: `/tickets/${id}/resolve`, method: 'POST', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Ticket', id: a.id }, 'TicketList', 'Activities', 'Analytics'],
    }),
    reopenTicket: b.mutation<Ticket, { id: string; reason: string }>({
      query: ({ id, ...data }) => ({ url: `/tickets/${id}/reopen`, method: 'POST', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Ticket', id: a.id }, 'TicketList', 'Activities', 'Comments', 'Analytics'],
    }),
    comments: b.query<PagedResult<Comment>, { id: string; page?: number; limit?: number }>({
      query: ({ id, ...params }) => ({ url: `/tickets/${id}/comments`, params, raw: true }),
      transformResponse: (res) => toPaged<Comment>(res),
      providesTags: (_r, _e, a) => [{ type: 'Comments', id: a.id }],
    }),
    addComment: b.mutation<Comment, { id: string; body: string; isInternal?: boolean }>({
      query: ({ id, ...data }) => ({ url: `/tickets/${id}/comments`, method: 'POST', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Comments', id: a.id }, { type: 'Ticket', id: a.id }, 'Activities', 'TicketList'],
    }),
    activities: b.query<PagedResult<Activity>, { id: string; page?: number; limit?: number }>({
      query: ({ id, ...params }) => ({ url: `/tickets/${id}/activities`, params, raw: true }),
      transformResponse: (res) => toPaged<Activity>(res),
      providesTags: ['Activities'],
    }),
    attachments: b.query<Attachment[], string>({ query: (id) => ({ url: `/tickets/${id}/attachments` }), providesTags: (_r, _e, id) => [{ type: 'Attachments', id }] }),
    uploadAttachments: b.mutation<Attachment[], { id: string; files: File[]; isInternal?: boolean; commentId?: string }>({
      query: ({ id, files, isInternal, commentId }) => {
        const form = new FormData()
        files.forEach((f) => form.append('files', f))
        if (isInternal !== undefined) form.append('isInternal', String(isInternal))
        if (commentId) form.append('commentId', commentId)
        return { url: `/tickets/${id}/attachments`, method: 'POST', data: form }
      },
      invalidatesTags: (_r, _e, a) => [{ type: 'Attachments', id: a.id }, { type: 'Comments', id: a.id }, 'Activities'],
    }),
    deleteAttachment: b.mutation<unknown, { id: string; attachmentId: string }>({
      query: ({ id, attachmentId }) => ({ url: `/tickets/${id}/attachments/${attachmentId}`, method: 'DELETE' }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Attachments', id: a.id }, { type: 'Comments', id: a.id }, 'Activities'],
    }),
    assignmentSuggestions: b.query<{ ticketId: string; teamId: string | null; suggestions: AssignmentSuggestion[] }, string>({
      query: (id) => ({ url: `/tickets/${id}/assignment-suggestions` }),
      providesTags: (_r, _e, id) => [{ type: 'Ticket', id }],
    }),

    // ── AI ticket intelligence (suggestions only; humans decide) ──
    insights: b.query<Insight[], string>({ query: (id) => ({ url: `/tickets/${id}/ai/insights` }), providesTags: (_r, _e, id) => [{ type: 'Insights', id }] }),
    triage: b.mutation<Insight<ClassificationResult | PriorityResult>[], { id: string; force?: boolean }>({
      query: ({ id, force }) => ({ url: `/tickets/${id}/ai/triage`, method: 'POST', data: { force: force ?? false } }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Insights', id: a.id }],
    }),
    summarize: b.mutation<Insight<SummaryResult>, { id: string; force?: boolean }>({
      query: ({ id, force }) => ({ url: `/tickets/${id}/ai/summary`, method: 'POST', data: { force: force ?? false } }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Insights', id: a.id }],
    }),
    resolutionAssist: b.mutation<Insight<ResolutionResult>, { id: string; force?: boolean }>({
      query: ({ id, force }) => ({ url: `/tickets/${id}/ai/resolution`, method: 'POST', data: { force: force ?? false } }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Insights', id: a.id }],
    }),
    similarTickets: b.query<SimilarTicket[], string>({ query: (id) => ({ url: `/tickets/${id}/ai/similar` }) }),
    decideInsight: b.mutation<Insight, { id: string; insightId: string; action: 'accept' | 'override' | 'dismiss'; value?: string }>({
      query: ({ id, insightId, ...data }) => ({ url: `/tickets/${id}/ai/insights/${insightId}/decision`, method: 'POST', data }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Insights', id: a.id }, { type: 'Ticket', id: a.id }, 'Activities', 'TicketList'],
    }),
    approveReply: b.mutation<unknown, { id: string; body: string }>({
      query: ({ id, body }) => ({ url: `/tickets/${id}/ai/resolution/reply`, method: 'POST', data: { approve: true, body } }),
      invalidatesTags: (_r, _e, a) => [{ type: 'Insights', id: a.id }, { type: 'Comments', id: a.id }, { type: 'Ticket', id: a.id }, 'Activities'],
    }),
  }),
})

export const {
  useTicketsQuery,
  useTicketQuery,
  useCreateTicketMutation,
  useUpdateTicketMutation,
  useAssignTicketMutation,
  useAcceptTicketMutation,
  useChangeStatusMutation,
  useResolveTicketMutation,
  useReopenTicketMutation,
  useCommentsQuery,
  useAddCommentMutation,
  useActivitiesQuery,
  useAttachmentsQuery,
  useUploadAttachmentsMutation,
  useDeleteAttachmentMutation,
  useAssignmentSuggestionsQuery,
  useInsightsQuery,
  useTriageMutation,
  useSummarizeMutation,
  useResolutionAssistMutation,
  useLazySimilarTicketsQuery,
  useDecideInsightMutation,
  useApproveReplyMutation,
} = ticketsApi
