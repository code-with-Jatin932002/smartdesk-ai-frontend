import { Archive, FilePlus2, FolderPlus, MoreHorizontal, Pencil, RefreshCw, Send, Trash2, Upload } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useCreateKbArticleMutation,
  useCreateKbCategoryMutation,
  useDeleteKbArticleMutation,
  useDeleteKbCategoryMutation,
  useKbArticleActionMutation,
  useKbArticleQuery,
  useKbArticlesQuery,
  useKbCategoriesQuery,
  useKbIndexStatusQuery,
  useKbReindexAllMutation,
  useUpdateKbArticleMutation,
  useUploadKbDocumentMutation,
} from '../../api/endpoints/kb'
import type { KbArticle } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader, StatCard } from '../../components/common/Card'
import { Badge, EmptyState, ErrorState, SkeletonRows, Spinner } from '../../components/common/Feedback'
import { Field, Input, Select, Textarea, Toggle } from '../../components/common/Form'
import { Markdown } from '../../components/common/Markdown'
import { ConfirmDialog, Modal } from '../../components/common/Modal'
import { DataTable, Pagination } from '../../components/common/Table'
import { Tabs } from '../../components/common/Tabs'
import { ActionMenu } from '../../components/layout/Dropdown'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { formatBytes, timeAgo } from '../../utils/format'

const STATUS_STYLE: Record<string, string> = {
  PUBLISHED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  DRAFT: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  ARCHIVED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
}
const INDEX_STYLE: Record<string, string> = {
  INDEXED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  PENDING: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  PROCESSING: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  FAILED: 'bg-red-50 text-red-700 ring-red-600/20',
  STALE: 'bg-amber-50 text-amber-800 ring-amber-600/20',
}

function ArticleEditor({ id, open, onClose }: { id: string | null; open: boolean; onClose: () => void }) {
  const existing = useKbArticleQuery(id ?? '', { skip: !open || !id })
  const categories = useKbCategoriesQuery()
  const [create, c] = useCreateKbArticleMutation()
  const [update, u] = useUpdateKbArticleMutation()
  const [form, setForm] = useState({ title: '', summary: '', content: '', categoryId: '', audience: 'ALL' as 'ALL' | 'STAFF', publish: false })
  const [preview, setPreview] = useState(false)
  const toast = useToast()
  const a = existing.data
  useEffect(() => {
    if (!open) return
    setPreview(false)
    if (!id) setForm({ title: '', summary: '', content: '', categoryId: '', audience: 'ALL', publish: false })
    else if (a) setForm({ title: a.title, summary: a.summary ?? '', content: a.content ?? '', categoryId: a.category?.id ?? '', audience: a.audience, publish: false })
  }, [open, id, a])
  const isDoc = a?.sourceType === 'DOCUMENT'
  const valid = form.title.trim().length >= 3 && (isDoc || form.content.trim().length >= 10)

  const save = async () => {
    try {
      if (id && a) {
        await update({ id, version: a.version, title: form.title.trim(), summary: form.summary.trim() || null, categoryId: form.categoryId || null, audience: form.audience, ...(isDoc ? {} : { content: form.content }) }).unwrap()
        toast.success('Article saved', a.status === 'PUBLISHED' ? 'It will be re-indexed for search and the AI assistant.' : undefined)
      } else {
        await create({ title: form.title.trim(), content: form.content, summary: form.summary.trim() || undefined, categoryId: form.categoryId || null, audience: form.audience, publish: form.publish }).unwrap()
        toast.success(form.publish ? 'Article published' : 'Draft saved')
      }
      onClose()
    } catch (e) {
      toast.error(e, 'Could not save article')
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={id ? 'Edit article' : 'New article'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button disabled={!valid} loading={c.isLoading || u.isLoading} onClick={() => void save()}>{id ? 'Save changes' : form.publish ? 'Publish' : 'Save draft'}</Button>
        </>
      }
    >
      {id && existing.isLoading ? (
        <Spinner />
      ) : (
        <div className="space-y-4">
          <Field label="Title" htmlFor="kb-title">
            <Input id="kb-title" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="Summary" htmlFor="kb-summary" hint="One or two sentences shown in search results.">
            <Input id="kb-summary" value={form.summary} maxLength={500} onChange={(e) => setForm({ ...form, summary: e.target.value })} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" htmlFor="kb-cat">
              <Select id="kb-cat" value={form.categoryId} placeholder="Uncategorized" options={(categories.data ?? []).map((x) => ({ value: x.id, label: x.name }))} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} />
            </Field>
            <Field label="Audience" htmlFor="kb-aud" hint="Staff-only articles are hidden from employees and their AI answers.">
              <Select id="kb-aud" value={form.audience} options={[{ value: 'ALL', label: 'Everyone' }, { value: 'STAFF', label: 'IT staff only' }]} onChange={(e) => setForm({ ...form, audience: e.target.value as 'ALL' | 'STAFF' })} />
            </Field>
          </div>
          {isDoc ? (
            <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600 ring-1 ring-slate-200">The content of this article comes from the uploaded document ({a?.document?.fileName}). Upload a new document to replace it.</p>
          ) : (
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700">Content (Markdown)</span>
                <button type="button" className="text-xs font-medium text-brand-600" onClick={() => setPreview((v) => !v)}>{preview ? 'Edit' : 'Preview'}</button>
              </div>
              {preview ? <div className="max-h-96 overflow-y-auto rounded-lg p-4 ring-1 ring-slate-200"><Markdown>{form.content}</Markdown></div> : <Textarea rows={14} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} className="font-mono text-xs" aria-label="Content" />}
            </div>
          )}
          {!id && <Toggle checked={form.publish} onChange={(v) => setForm({ ...form, publish: v })} label="Publish immediately" description="Published articles are visible to the audience and used by the AI assistant." />}
        </div>
      )}
    </Modal>
  )
}

function UploadModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const categories = useKbCategoriesQuery()
  const [upload, { isLoading }] = useUploadKbDocumentMutation()
  const [file, setFile] = useState<File | null>(null)
  const [form, setForm] = useState({ title: '', categoryId: '', audience: 'ALL' as 'ALL' | 'STAFF', publish: false })
  const ref = useRef<HTMLInputElement>(null)
  const toast = useToast()
  useEffect(() => {
    if (open) {
      setFile(null)
      setForm({ title: '', categoryId: '', audience: 'ALL', publish: false })
    }
  }, [open])
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Upload a document"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button
            disabled={!file}
            loading={isLoading}
            icon={<Upload className="size-4" />}
            onClick={async () => {
              try {
                await upload({ file: file!, title: form.title.trim() || undefined, categoryId: form.categoryId || undefined, audience: form.audience, publish: form.publish }).unwrap()
                toast.success('Document uploaded', 'Text extraction and indexing run in the background.')
                onClose()
              } catch (e) {
                toast.error(e, 'Upload failed')
              }
            }}
          >
            Upload
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div>
          <input ref={ref} type="file" accept=".pdf,.docx,.txt,.md,.markdown,.csv" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          <button type="button" onClick={() => ref.current?.click()} className="flex w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-4 py-8 text-sm text-slate-600 hover:border-brand-400 hover:bg-brand-50/40">
            <Upload className="mb-2 size-6 text-slate-400" />
            {file ? (
              <span>
                <strong>{file.name}</strong> · {formatBytes(file.size)}
              </span>
            ) : (
              <span>Choose a PDF, Word (.docx), text or Markdown file</span>
            )}
          </button>
        </div>
        <Field label="Title" htmlFor="up-title" hint="Defaults to the file name.">
          <Input id="up-title" value={form.title} maxLength={200} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="up-cat">
            <Select id="up-cat" value={form.categoryId} placeholder="Uncategorized" options={(categories.data ?? []).map((x) => ({ value: x.id, label: x.name }))} onChange={(e) => setForm({ ...form, categoryId: e.target.value })} />
          </Field>
          <Field label="Audience" htmlFor="up-aud">
            <Select id="up-aud" value={form.audience} options={[{ value: 'ALL', label: 'Everyone' }, { value: 'STAFF', label: 'IT staff only' }]} onChange={(e) => setForm({ ...form, audience: e.target.value as 'ALL' | 'STAFF' })} />
          </Field>
        </div>
        <Toggle checked={form.publish} onChange={(v) => setForm({ ...form, publish: v })} label="Publish immediately" />
      </div>
    </Modal>
  )
}

function ArticlesTab({ onEdit }: { onEdit: (id: string) => void }) {
  const [f, setF] = useUrlState({ page: '1', status: '', search: '' })
  const q = useKbArticlesQuery({ page: Number(f.page) || 1, limit: 20, status: f.status || undefined, search: f.search || undefined, sortBy: 'updatedAt', sortOrder: 'desc' })
  const [action] = useKbArticleActionMutation()
  const [del, delState] = useDeleteKbArticleMutation()
  const [confirm, setConfirm] = useState<KbArticle | null>(null)
  const toast = useToast()
  const run = (p: Promise<unknown>, ok: string) => p.then(() => toast.success(ok)).catch((e: unknown) => toast.error(e))
  return (
    <Card padded={false}>
      <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
        <Input value={f.search} onChange={(e) => setF({ search: e.target.value })} placeholder="Search titles…" className="max-w-xs" aria-label="Search articles" />
        <Select aria-label="Status" value={f.status} onChange={(e) => setF({ status: e.target.value })} options={[{ value: 'PUBLISHED', label: 'Published' }, { value: 'DRAFT', label: 'Draft' }, { value: 'ARCHIVED', label: 'Archived' }]} placeholder="All statuses" className="w-auto" />
      </div>
      {q.isLoading ? (
        <SkeletonRows />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No articles" description="Write an article or upload existing documentation to power search and the AI assistant." />
      ) : (
        <>
          <DataTable
            caption="Articles"
            rows={q.data.items}
            rowKey={(a) => a.id}
            columns={[
              {
                key: 't',
                header: 'Title',
                cell: (a) => (
                  <div className="max-w-md">
                    <Link to={`/kb/${a.id}`} className="font-medium text-slate-900 hover:text-brand-700">{a.title}</Link>
                    <p className="text-xs text-slate-500">
                      {a.sourceType === 'DOCUMENT' ? `Document · ${a.document?.fileName ?? ''}` : 'Article'} · {a.category?.name ?? 'Uncategorized'}
                      {a.audience === 'STAFF' && ' · staff only'}
                    </p>
                  </div>
                ),
              },
              { key: 's', header: 'Status', cell: (a) => <Badge className={STATUS_STYLE[a.status]}>{a.status.toLowerCase()}</Badge> },
              {
                key: 'i',
                header: 'Search index',
                cell: (a) =>
                  a.index ? (
                    <span title={a.index.error ?? undefined}>
                      <Badge className={INDEX_STYLE[a.index.status]}>{a.index.status.toLowerCase()}</Badge>
                      {a.index.status === 'INDEXED' && <span className="ml-1 text-xs text-slate-400">{a.index.chunkCount} chunks</span>}
                    </span>
                  ) : (
                    '—'
                  ),
              },
              { key: 'u', header: 'Updated', cell: (a) => <span className="whitespace-nowrap text-slate-500">{timeAgo(a.updatedAt)}</span> },
              {
                key: 'a',
                header: <span className="sr-only">Actions</span>,
                align: 'right',
                cell: (a) => (
                  <ActionMenu
                    label={`Actions for ${a.title}`}
                    trigger={<MoreHorizontal className="size-4" />}
                    items={[
                      { label: 'Edit', icon: Pencil, onSelect: () => onEdit(a.id) },
                      ...(a.status !== 'PUBLISHED' ? [{ label: a.status === 'ARCHIVED' ? 'Restore as draft' : 'Publish', icon: Send, onSelect: () => void run(action({ id: a.id, action: a.status === 'ARCHIVED' ? 'restore' : 'publish' }).unwrap(), 'Article updated') }] : []),
                      ...(a.status === 'PUBLISHED' ? [{ label: 'Archive', icon: Archive, onSelect: () => void run(action({ id: a.id, action: 'archive' }).unwrap(), 'Article archived') }] : []),
                      ...(a.status !== 'ARCHIVED' ? [{ label: 'Re-index', icon: RefreshCw, onSelect: () => void run(action({ id: a.id, action: 'reindex' }).unwrap(), 'Re-indexing queued') }] : []),
                      { label: 'Delete', icon: Trash2, danger: true, onSelect: () => setConfirm(a) },
                    ]}
                  />
                ),
              },
            ]}
          />
          <Pagination meta={q.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
        </>
      )}
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title="Delete article?"
        message={`“${confirm?.title ?? ''}” will be removed permanently, including its search index.`}
        confirmLabel="Delete"
        danger
        loading={delState.isLoading}
        onConfirm={() =>
          void del(confirm!.id)
            .unwrap()
            .then(() => (toast.success('Article deleted'), setConfirm(null)))
            .catch((e: unknown) => toast.error(e))
        }
      />
    </Card>
  )
}

function CategoriesTab() {
  const q = useKbCategoriesQuery()
  const [create, c] = useCreateKbCategoryMutation()
  const [del] = useDeleteKbCategoryMutation()
  const [name, setName] = useState('')
  const toast = useToast()
  return (
    <Card>
      <form
        className="mb-4 flex gap-2"
        onSubmit={async (e) => {
          e.preventDefault()
          try {
            await create({ name: name.trim() }).unwrap()
            setName('')
            toast.success('Category created')
          } catch (err) {
            toast.error(err)
          }
        }}
      >
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="New category name" maxLength={80} aria-label="Category name" />
        <Button type="submit" disabled={name.trim().length < 2} loading={c.isLoading} icon={<FolderPlus className="size-4" />}>Add</Button>
      </form>
      {q.isLoading ? (
        <Spinner />
      ) : !q.data?.length ? (
        <EmptyState title="No categories" />
      ) : (
        <ul className="divide-y divide-slate-100">
          {q.data.map((x) => (
            <li key={x.id} className="flex items-center justify-between py-2.5">
              <span className="text-sm font-medium text-slate-900">
                {x.name} <span className="font-normal text-slate-400">· {x.articleCount ?? 0} articles</span>
              </span>
              <Button size="sm" variant="ghost" icon={<Trash2 className="size-3.5" />} onClick={() => void del(x.id).unwrap().then(() => toast.success('Category deleted')).catch((e: unknown) => toast.error(e))}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

export default function KbManagementPage() {
  const [s, setS] = useUrlState({ tab: 'articles', edit: '' })
  const [editor, setEditor] = useState<{ open: boolean; id: string | null }>({ open: !!s.edit, id: s.edit || null })
  const [uploading, setUploading] = useState(false)
  const status = useKbIndexStatusQuery(undefined, { pollingInterval: 15_000 })
  const [reindex, reindexState] = useKbReindexAllMutation()
  const toast = useToast()
  const by = (status.data?.byStatus ?? {}) as Record<string, number>
  return (
    <>
      <PageHeader
        title="Knowledge management"
        description="Articles and documents power search and the AI assistant's grounded answers."
        actions={
          <>
            <Button variant="secondary" icon={<Upload className="size-4" />} onClick={() => setUploading(true)}>Upload document</Button>
            <Button icon={<FilePlus2 className="size-4" />} onClick={() => setEditor({ open: true, id: null })}>New article</Button>
          </>
        }
      />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Indexed" value={by.INDEXED ?? 0} tone="good" />
        <StatCard label="Waiting / processing" value={(by.PENDING ?? 0) + (by.PROCESSING ?? 0) + (by.STALE ?? 0)} />
        <StatCard label="Failed" value={by.FAILED ?? 0} tone={by.FAILED ? 'critical' : 'default'} hint={by.FAILED ? <button type="button" className="font-medium text-brand-600" disabled={reindexState.isLoading} onClick={() => void reindex({ scope: 'failed' }).unwrap().then(() => toast.success('Retry queued')).catch((e: unknown) => toast.error(e))}>Retry failed</button> : undefined} />
        <StatCard label="Searchable chunks" value={Number(status.data?.chunks ?? 0)} />
      </div>
      <div className="mb-4">
        <Tabs value={s.tab as 'articles' | 'categories'} onChange={(v) => setS({ tab: v })} tabs={[{ value: 'articles', label: 'Articles & documents' }, { value: 'categories', label: 'Categories' }]} />
      </div>
      {s.tab === 'categories' ? <CategoriesTab /> : <ArticlesTab onEdit={(id) => setEditor({ open: true, id })} />}
      <ArticleEditor open={editor.open} id={editor.id} onClose={() => (setEditor({ open: false, id: null }), s.edit && setS({ edit: '' }))} />
      <UploadModal open={uploading} onClose={() => setUploading(false)} />
    </>
  )
}
