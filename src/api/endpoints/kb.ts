import { baseApi, toPaged } from '../baseApi'
import type { KbArticle, KbCategory, KbSearchHit, Pagination } from '../types'

export interface ArticleListQuery {
  page?: number
  limit?: number
  search?: string
  status?: string
  categoryId?: string
  audience?: 'ALL' | 'STAFF'
  sourceType?: 'ARTICLE' | 'DOCUMENT'
  sortBy?: 'updatedAt' | 'createdAt' | 'publishedAt' | 'title'
  sortOrder?: 'asc' | 'desc'
}

export const kbApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    kbCategories: b.query<KbCategory[], void>({ query: () => ({ url: '/kb/categories' }), providesTags: ['KbCategory'] }),
    createKbCategory: b.mutation<KbCategory, { name: string; description?: string }>({
      query: (data) => ({ url: '/kb/categories', method: 'POST', data }),
      invalidatesTags: ['KbCategory'],
    }),
    updateKbCategory: b.mutation<KbCategory, { id: string; name?: string; description?: string }>({
      query: ({ id, ...data }) => ({ url: `/kb/categories/${id}`, method: 'PATCH', data }),
      invalidatesTags: ['KbCategory', 'KbArticle'],
    }),
    deleteKbCategory: b.mutation<unknown, string>({ query: (id) => ({ url: `/kb/categories/${id}`, method: 'DELETE' }), invalidatesTags: ['KbCategory', 'KbArticle'] }),

    kbArticles: b.query<{ items: KbArticle[]; pagination: Pagination }, ArticleListQuery>({
      query: (params) => ({ url: '/kb/articles', params: { ...params }, raw: true }),
      transformResponse: (res) => toPaged<KbArticle>(res),
      providesTags: ['KbArticle'],
    }),
    kbArticle: b.query<KbArticle, string>({ query: (id) => ({ url: `/kb/articles/${id}` }), providesTags: (_r, _e, id) => [{ type: 'KbArticle', id }] }),
    createKbArticle: b.mutation<KbArticle, { title: string; content: string; summary?: string; categoryId?: string | null; audience?: 'ALL' | 'STAFF'; publish?: boolean }>({
      query: (data) => ({ url: '/kb/articles', method: 'POST', data }),
      invalidatesTags: ['KbArticle', 'KbCategory'],
    }),
    updateKbArticle: b.mutation<KbArticle, { id: string; version: number; title?: string; content?: string; summary?: string | null; categoryId?: string | null; audience?: 'ALL' | 'STAFF' }>({
      query: ({ id, ...data }) => ({ url: `/kb/articles/${id}`, method: 'PATCH', data }),
      invalidatesTags: ['KbArticle'],
    }),
    kbArticleAction: b.mutation<KbArticle, { id: string; action: 'publish' | 'archive' | 'restore' | 'reindex' }>({
      query: ({ id, action }) => ({ url: `/kb/articles/${id}/${action}`, method: 'POST', data: action === 'reindex' ? { force: true } : {} }),
      invalidatesTags: ['KbArticle', 'KbCategory'],
    }),
    deleteKbArticle: b.mutation<unknown, string>({ query: (id) => ({ url: `/kb/articles/${id}`, method: 'DELETE' }), invalidatesTags: ['KbArticle', 'KbCategory'] }),
    uploadKbDocument: b.mutation<KbArticle, { file: File; title?: string; summary?: string; categoryId?: string; audience?: 'ALL' | 'STAFF'; publish?: boolean }>({
      query: ({ file, ...fields }) => {
        const form = new FormData()
        Object.entries(fields).forEach(([k, v]) => v !== undefined && v !== '' && form.append(k, String(v)))
        form.append('file', file)
        return { url: '/kb/documents', method: 'POST', data: form }
      },
      invalidatesTags: ['KbArticle', 'KbCategory'],
    }),
    kbIndexStatus: b.query<Record<string, unknown>, void>({ query: () => ({ url: '/kb/index-status' }), providesTags: ['KbArticle'] }),
    kbReindexAll: b.mutation<unknown, { scope: 'failed' | 'stale' | 'all' }>({ query: (data) => ({ url: '/kb/reindex', method: 'POST', data }), invalidatesTags: ['KbArticle'] }),
    kbSearch: b.query<KbSearchHit[], { q: string; limit?: number }>({ query: (params) => ({ url: '/kb/search', params }) }),
  }),
})

export const {
  useKbCategoriesQuery,
  useCreateKbCategoryMutation,
  useUpdateKbCategoryMutation,
  useDeleteKbCategoryMutation,
  useKbArticlesQuery,
  useKbArticleQuery,
  useCreateKbArticleMutation,
  useUpdateKbArticleMutation,
  useKbArticleActionMutation,
  useDeleteKbArticleMutation,
  useUploadKbDocumentMutation,
  useKbIndexStatusQuery,
  useKbReindexAllMutation,
  useLazyKbSearchQuery,
} = kbApi
