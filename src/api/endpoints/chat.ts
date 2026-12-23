import { baseApi, toPaged } from '../baseApi'
import type { ChatMessage, Conversation, ConversationDetail, Pagination, Ticket, TicketCategory, TicketPriority } from '../types'

export const chatApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    conversations: b.query<{ items: Conversation[]; pagination: Pagination }, { page?: number; limit?: number; status?: string }>({
      query: (params) => ({ url: '/conversations', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<Conversation>(res),
      providesTags: ['Conversation'],
    }),
    conversation: b.query<ConversationDetail, string>({ query: (id) => ({ url: `/conversations/${id}` }), providesTags: (_r, _e, id) => [{ type: 'Conversation', id }] }),
    startConversation: b.mutation<{ conversation: Conversation; messages: ChatMessage[] }, { message?: string }>({
      query: (data) => ({ url: '/conversations', method: 'POST', data }),
      invalidatesTags: ['Conversation'],
    }),
    sendChatMessage: b.mutation<{ conversation: Conversation; userMessage: ChatMessage; assistantMessage: ChatMessage }, { id: string; content: string }>({
      query: ({ id, content }) => ({ url: `/conversations/${id}/messages`, method: 'POST', data: { content } }),
      invalidatesTags: ['Conversation'],
    }),
    renameConversation: b.mutation<Conversation, { id: string; title: string }>({
      query: ({ id, title }) => ({ url: `/conversations/${id}`, method: 'PATCH', data: { title } }),
      invalidatesTags: ['Conversation'],
    }),
    messageFeedback: b.mutation<unknown, { id: string; messageId: string; helpful: boolean }>({
      query: ({ id, messageId, helpful }) => ({ url: `/conversations/${id}/messages/${messageId}/feedback`, method: 'POST', data: { helpful } }),
    }),
    resolveConversation: b.mutation<Conversation, string>({ query: (id) => ({ url: `/conversations/${id}/resolve`, method: 'POST' }), invalidatesTags: ['Conversation'] }),
    closeConversation: b.mutation<Conversation, string>({ query: (id) => ({ url: `/conversations/${id}/close`, method: 'POST' }), invalidatesTags: ['Conversation'] }),
    ticketFromConversation: b.mutation<
      { ticket: Ticket; conversation: Conversation },
      { id: string; subject?: string; description?: string; category?: TicketCategory; priority?: TicketPriority }
    >({
      query: ({ id, ...data }) => ({ url: `/conversations/${id}/ticket`, method: 'POST', data: { confirm: true, ...data } }),
      invalidatesTags: ['Conversation', 'TicketList'],
    }),
    aiStatus: b.query<{ embeddings: { provider: string; model: string } | null; chat: { provider: string; model: string }[] }, void>({ query: () => ({ url: '/ai/status' }) }),
    backfillSimilar: b.mutation<{ queued: number }, void>({ query: () => ({ url: '/ai/similar-tickets/backfill', method: 'POST' }) }),
  }),
})

export const {
  useConversationsQuery,
  useConversationQuery,
  useStartConversationMutation,
  useSendChatMessageMutation,
  useRenameConversationMutation,
  useMessageFeedbackMutation,
  useResolveConversationMutation,
  useCloseConversationMutation,
  useTicketFromConversationMutation,
  useAiStatusQuery,
  useBackfillSimilarMutation,
} = chatApi
