import { BookOpen, FileText, Search, Sparkles } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useKbArticlesQuery, useKbCategoriesQuery, useLazyKbSearchQuery } from '../../api/endpoints/kb'
import { Card, PageHeader } from '../../components/common/Card'
import { EmptyState, ErrorState, SkeletonRows } from '../../components/common/Feedback'
import { Input } from '../../components/common/Form'
import { Pagination } from '../../components/common/Table'
import { useDebounce } from '../../hooks/useDebounce'
import { useUrlState } from '../../hooks/useUrlState'
import { cn, formatDate } from '../../utils/format'

export default function KbBrowsePage() {
  const [f, setF] = useUrlState({ page: '1', q: '', category: '' })
  const [text, setText] = useState(f.q)
  const debounced = useDebounce(text, 400)
  useEffect(() => {
    if (debounced !== f.q) setF({ q: debounced })
  }, [debounced, f.q, setF])
  const categories = useKbCategoriesQuery()
  const articles = useKbArticlesQuery({ page: Number(f.page) || 1, limit: 12, status: 'PUBLISHED', categoryId: f.category || undefined, search: f.q || undefined, sortBy: 'updatedAt', sortOrder: 'desc' })
  const [semantic, sem] = useLazyKbSearchQuery()
  useEffect(() => {
    if (f.q.trim().length >= 3) void semantic({ q: f.q.trim(), limit: 5 }, true)
  }, [f.q, semantic])

  return (
    <>
      <PageHeader title="Knowledge base" description="Guides and answers from your IT team." />
      <div className="relative mb-6">
        <Search className="pointer-events-none absolute top-3 left-3.5 size-5 text-slate-400" />
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search articles, e.g. “VPN not connecting”" className="h-11 pl-11 text-base" aria-label="Search the knowledge base" />
      </div>
      <div className="grid gap-6 lg:grid-cols-4">
        <nav aria-label="Categories" className="lg:col-span-1">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            <li>
              <button type="button" onClick={() => setF({ category: '' })} className={cn('w-full whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm', !f.category ? 'bg-brand-50 font-medium text-brand-700' : 'text-slate-600 hover:bg-slate-100')}>
                All articles
              </button>
            </li>
            {categories.data?.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => setF({ category: c.id })} className={cn('flex w-full justify-between gap-3 whitespace-nowrap rounded-lg px-3 py-2 text-left text-sm', f.category === c.id ? 'bg-brand-50 font-medium text-brand-700' : 'text-slate-600 hover:bg-slate-100')}>
                  {c.name}
                  {c.articleCount !== undefined && <span className="text-xs text-slate-400">{c.articleCount}</span>}
                </button>
              </li>
            ))}
          </ul>
        </nav>
        <div className="space-y-6 lg:col-span-3">
          {f.q.trim().length >= 3 && (sem.data?.length ?? 0) > 0 && !f.category && (
            <Card title={<span className="inline-flex items-center gap-1.5"><Sparkles className="size-4 text-brand-600" /> Best matches</span>} padded={false}>
              <ul className="divide-y divide-slate-100">
                {sem.data!.map((h) => (
                  <li key={h.chunkId}>
                    <Link to={`/kb/${h.articleId}`} className="block px-5 py-3 hover:bg-slate-50">
                      <p className="text-sm font-medium text-brand-700">{h.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{h.excerpt}</p>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          {articles.isLoading ? (
            <SkeletonRows />
          ) : articles.error ? (
            <ErrorState error={articles.error} onRetry={() => void articles.refetch()} />
          ) : !articles.data?.items.length ? (
            <EmptyState icon={<BookOpen className="size-6 text-slate-400" />} title={f.q ? 'No articles match your search' : 'No articles yet'} description={f.q ? 'Try different words, or ask the AI assistant.' : 'Your IT team has not published any articles yet.'} />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                {articles.data.items.map((a) => (
                  <Link key={a.id} to={`/kb/${a.id}`} className="group rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200 hover:ring-brand-300">
                    <div className="flex items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{a.sourceType === 'DOCUMENT' ? <FileText className="size-4" /> : <BookOpen className="size-4" />}</span>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-900 group-hover:text-brand-700">{a.title}</p>
                        {a.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{a.summary}</p>}
                        <p className="mt-2 text-xs text-slate-400">{a.category?.name ?? 'Uncategorized'} · updated {formatDate(a.updatedAt)}</p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              <Pagination meta={articles.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
            </>
          )}
        </div>
      </div>
    </>
  )
}
