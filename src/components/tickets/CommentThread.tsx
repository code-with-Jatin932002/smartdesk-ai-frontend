import { Lock, Paperclip, Send, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { useAddCommentMutation, useCommentsQuery, useUploadAttachmentsMutation } from '../../api/endpoints/tickets'
import type { Ticket } from '../../api/types'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { cn, formatBytes, formatDateTime, initials, personName, timeAgo } from '../../utils/format'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { EmptyState, ErrorState, SkeletonRows } from '../common/Feedback'
import { Textarea } from '../common/Form'
import { AttachmentChips } from './Attachments'

const MAX_FILES = 5
const MAX_BYTES = 10 * 1024 * 1024
const ACCEPT = '.png,.jpg,.jpeg,.gif,.webp,.pdf,.txt,.log,.csv,.docx,.xlsx,.zip'

export function CommentThread({ ticket, canReply, canInternal }: { ticket: Ticket; canReply: boolean; canInternal: boolean }) {
  const { membership } = useAuth()
  const { data, isLoading, error, refetch } = useCommentsQuery({ id: ticket.id, limit: 100 })
  const [addComment, { isLoading: sending }] = useAddCommentMutation()
  const [upload, { isLoading: uploading }] = useUploadAttachmentsMutation()
  const [body, setBody] = useState('')
  const [internal, setInternal] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const toast = useToast()
  const closed = ticket.status === 'CLOSED'

  const addFiles = (list: FileList | null) => {
    if (!list) return
    const next = [...files, ...Array.from(list)]
    const tooBig = next.find((f) => f.size > MAX_BYTES)
    if (tooBig) return toast.warning('File too large', `${tooBig.name} exceeds ${formatBytes(MAX_BYTES)}.`)
    if (next.length > MAX_FILES) return toast.warning('Too many files', `Attach at most ${MAX_FILES} files.`)
    setFiles(next)
  }

  const submit = async () => {
    const text = body.trim()
    if (!text) return
    try {
      const comment = await addComment({ id: ticket.id, body: text, isInternal: internal }).unwrap()
      if (files.length) await upload({ id: ticket.id, files, isInternal: internal, commentId: comment.id }).unwrap()
      setBody('')
      setFiles([])
      toast.success(internal ? 'Internal note added' : 'Reply sent')
    } catch (err) {
      toast.error(err, 'Could not send')
    }
  }

  return (
    <Card title="Conversation" padded={false}>
      {isLoading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState title="No replies yet" description="Updates from IT support and the requester appear here." />
      ) : (
        <ol className="divide-y divide-slate-100">
          {data.items.map((c) => {
            const mine = c.author?.membershipId === membership?.id
            return (
              <li key={c.id} className={cn('flex gap-3 px-5 py-4', c.isInternal && 'bg-amber-50/60')}>
                <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-semibold', mine ? 'bg-brand-100 text-brand-700' : 'bg-slate-100 text-slate-600')}>
                  {initials(c.author?.firstName, c.author?.lastName)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm">
                    <span className="font-medium text-slate-900">{personName(c.author)}</span>
                    {c.author?.membershipId === ticket.requester?.membershipId ? (
                      <span className="text-xs text-slate-500">Requester</span>
                    ) : (
                      <span className="text-xs text-slate-500">IT support</span>
                    )}
                    {c.isInternal && (
                      <span className="inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">
                        <Lock className="size-3" /> Internal note
                      </span>
                    )}
                    <time className="text-xs text-slate-400" dateTime={c.createdAt} title={formatDateTime(c.createdAt)}>
                      {timeAgo(c.createdAt)}
                    </time>
                  </div>
                  <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-700">{c.body}</p>
                  <AttachmentChips ticketId={ticket.id} items={c.attachments} canDelete={mine} />
                </div>
              </li>
            )
          })}
        </ol>
      )}
      {canReply && !closed && (
        <div className="border-t border-slate-100 p-4">
          {canInternal && (
            <div className="mb-2 inline-flex rounded-lg bg-slate-100 p-0.5 text-xs font-medium" role="radiogroup" aria-label="Reply type">
              <button type="button" role="radio" aria-checked={!internal} onClick={() => setInternal(false)} className={cn('rounded-md px-3 py-1', !internal ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>
                Public reply
              </button>
              <button type="button" role="radio" aria-checked={internal} onClick={() => setInternal(true)} className={cn('inline-flex items-center gap-1 rounded-md px-3 py-1', internal ? 'bg-amber-100 text-amber-900 shadow-sm' : 'text-slate-500')}>
                <Lock className="size-3" /> Internal note
              </button>
            </div>
          )}
          <Textarea
            rows={3}
            value={body}
            maxLength={10000}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => (e.metaKey || e.ctrlKey) && e.key === 'Enter' && void submit()}
            placeholder={internal ? 'Visible to IT staff only…' : 'Write a reply…'}
            className={internal ? 'bg-amber-50/50' : ''}
            aria-label="Reply"
          />
          {files.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-2">
              {files.map((f, i) => (
                <li key={`${f.name}-${i}`} className="flex items-center gap-1 rounded-lg bg-slate-50 py-1 pr-1 pl-2.5 text-xs ring-1 ring-slate-200">
                  {f.name} <span className="text-slate-400">· {formatBytes(f.size)}</span>
                  <button type="button" className="rounded p-0.5 text-slate-400 hover:text-slate-700" onClick={() => setFiles(files.filter((_, j) => j !== i))} aria-label={`Remove ${f.name}`}>
                    <X className="size-3" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-2 flex items-center justify-between gap-2">
            <div>
              <input ref={fileRef} type="file" multiple accept={ACCEPT} className="hidden" onChange={(e) => (addFiles(e.target.files), (e.target.value = ''))} />
              <Button variant="ghost" size="sm" icon={<Paperclip className="size-4" />} onClick={() => fileRef.current?.click()}>
                Attach files
              </Button>
            </div>
            <Button onClick={() => void submit()} loading={sending || uploading} disabled={!body.trim()} icon={<Send className="size-4" />}>
              {internal ? 'Add note' : 'Send reply'}
            </Button>
          </div>
        </div>
      )}
      {closed && <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">This ticket is closed. Create a new ticket if you need more help.</p>}
    </Card>
  )
}
