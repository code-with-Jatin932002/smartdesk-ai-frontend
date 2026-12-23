import { ArrowLeft, Download, FileText } from 'lucide-react'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import api from '../../api/axios'
import { useKbArticleQuery } from '../../api/endpoints/kb'
import { Button } from '../../components/common/Button'
import { Card } from '../../components/common/Card'
import { Badge, ErrorState, PageLoader } from '../../components/common/Feedback'
import { Markdown } from '../../components/common/Markdown'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { formatBytes, formatDate, personName } from '../../utils/format'

export default function KbArticlePage() {
  const { articleId = '' } = useParams()
  const { data: a, isLoading, error, refetch } = useKbArticleQuery(articleId)
  const { can } = useAuth()
  const toast = useToast()
  const [downloading, setDownloading] = useState(false)
  if (isLoading) return <PageLoader />
  if (error || !a) return <ErrorState error={error} onRetry={() => void refetch()} title="Article not available" />

  const download = async () => {
    setDownloading(true)
    try {
      const res = await api.get<Blob>(`/kb/articles/${a.id}/document`, { responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const link = document.createElement('a')
      link.href = url
      link.download = a.document?.fileName ?? 'document'
      link.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (e) {
      toast.error(e, 'Download failed')
    } finally {
      setDownloading(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/kb" className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="size-4" /> Knowledge base
      </Link>
      <Card>
        <div className="mb-6 border-b border-slate-100 pb-5">
          <div className="mb-2 flex flex-wrap gap-2">
            {a.category && <Badge>{a.category.name}</Badge>}
            {a.status !== 'PUBLISHED' && <Badge className="bg-amber-50 text-amber-800 ring-amber-600/20">{a.status.toLowerCase()}</Badge>}
            {a.audience === 'STAFF' && <Badge className="bg-violet-50 text-violet-700 ring-violet-600/20">IT staff only</Badge>}
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{a.title}</h1>
          {a.summary && <p className="mt-2 text-slate-600">{a.summary}</p>}
          <p className="mt-3 text-xs text-slate-400">
            {a.author ? `By ${personName(a.author)} · ` : ''}Updated {formatDate(a.updatedAt)}
          </p>
          {can('kb:manage') && (
            <Link to={`/admin/kb?edit=${a.id}`} className="mt-3 inline-block text-sm font-medium text-brand-600 hover:underline">
              Edit in knowledge management
            </Link>
          )}
        </div>
        {a.document && (
          <div className="mb-6 flex items-center justify-between gap-3 rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
            <span className="flex items-center gap-2 text-sm text-slate-700">
              <FileText className="size-4 text-slate-400" /> {a.document.fileName} <span className="text-slate-400">· {formatBytes(a.document.sizeBytes)}</span>
            </span>
            <Button size="sm" variant="secondary" icon={<Download className="size-3.5" />} loading={downloading} onClick={() => void download()}>
              Download
            </Button>
          </div>
        )}
        <Markdown>{a.content ?? ''}</Markdown>
      </Card>
      <p className="mt-6 text-center text-sm text-slate-500">
        Didn't solve your problem? <Link to="/tickets/new" className="font-medium text-brand-600 hover:underline">Create a ticket</Link>
      </p>
    </div>
  )
}
