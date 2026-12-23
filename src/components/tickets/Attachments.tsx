import { Download, Lock, Paperclip, Trash2 } from 'lucide-react'
import { useState } from 'react'
import api from '../../api/axios'
import { useDeleteAttachmentMutation } from '../../api/endpoints/tickets'
import type { Attachment } from '../../api/types'
import { useToast } from '../../hooks/useToast'
import { formatBytes } from '../../utils/format'

/** Downloads through the authenticated API (Bearer token), never via a public URL. */
export async function downloadAttachment(ticketId: string, a: Attachment) {
  const res = await api.get<Blob>(`/tickets/${ticketId}/attachments/${a.id}/download`, { responseType: 'blob' })
  const url = URL.createObjectURL(res.data)
  const link = document.createElement('a')
  link.href = url
  link.download = a.fileName
  link.rel = 'noopener'
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

export function AttachmentChips({ ticketId, items, canDelete }: { ticketId: string; items: Attachment[]; canDelete?: boolean }) {
  const toast = useToast()
  const [remove] = useDeleteAttachmentMutation()
  const [busy, setBusy] = useState<string | null>(null)
  if (!items.length) return null
  return (
    <ul className="mt-2 flex flex-wrap gap-2">
      {items.map((a) => (
        <li key={a.id} className="flex items-center gap-1 rounded-lg bg-slate-50 py-1 pr-1 pl-2.5 text-xs text-slate-700 ring-1 ring-slate-200">
          {a.isInternal ? <Lock className="size-3 text-amber-600" aria-label="Internal" /> : <Paperclip className="size-3 text-slate-400" />}
          <span className="max-w-48 truncate" title={a.fileName}>
            {a.fileName}
          </span>
          <span className="text-slate-400">· {formatBytes(a.sizeBytes)}</span>
          <button
            type="button"
            className="rounded p-1 text-slate-500 hover:bg-white hover:text-slate-800"
            aria-label={`Download ${a.fileName}`}
            disabled={busy === a.id}
            onClick={async () => {
              setBusy(a.id)
              try {
                await downloadAttachment(ticketId, a)
              } catch (err) {
                toast.error(err, 'Download failed')
              } finally {
                setBusy(null)
              }
            }}
          >
            <Download className="size-3.5" />
          </button>
          {canDelete && (
            <button
              type="button"
              className="rounded p-1 text-slate-400 hover:bg-white hover:text-red-600"
              aria-label={`Delete ${a.fileName}`}
              onClick={async () => {
                try {
                  await remove({ id: ticketId, attachmentId: a.id }).unwrap()
                  toast.success('Attachment removed')
                } catch (err) {
                  toast.error(err, 'Could not remove attachment')
                }
              }}
            >
              <Trash2 className="size-3.5" />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}
