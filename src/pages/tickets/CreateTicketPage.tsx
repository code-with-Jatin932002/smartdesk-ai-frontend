import { zodResolver } from '@hookform/resolvers/zod'
import { BookOpen, Lightbulb, Paperclip, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { z } from 'zod'
import { useLazyKbSearchQuery } from '../../api/endpoints/kb'
import { useCreateTicketMutation, useUploadAttachmentsMutation } from '../../api/endpoints/tickets'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Alert } from '../../components/common/Feedback'
import { Field, Input, Select, Textarea } from '../../components/common/Form'
import { CATEGORIES, PRIORITIES } from '../../constants/tickets'
import { useAuth } from '../../hooks/useAuth'
import { useDebounce } from '../../hooks/useDebounce'
import { errorMessage, useToast } from '../../hooks/useToast'
import { formatBytes } from '../../utils/format'

const schema = z.object({
  subject: z.string().trim().min(5, 'At least 5 characters').max(200),
  description: z.string().trim().min(10, 'Please describe the issue (at least 10 characters)').max(10000),
  category: z.enum(['HARDWARE', 'SOFTWARE', 'NETWORK', 'EMAIL', 'SECURITY', 'ACCESS_MANAGEMENT', 'OTHER'], { message: 'Choose a category' }),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']),
})
type Values = z.infer<typeof schema>

export default function CreateTicketPage() {
  const [create, { isLoading, error }] = useCreateTicketMutation()
  const [upload] = useUploadAttachmentsMutation()
  const [files, setFiles] = useState<File[]>([])
  const fileRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const toast = useToast()
  const { can } = useAuth()
  const { register, handleSubmit, formState, watch } = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { priority: 'MEDIUM' } })
  const e = formState.errors

  // Self-service: suggest knowledge-base articles while the user types the subject.
  const subject = useDebounce(watch('subject') ?? '', 600)
  const [searchKb, kb] = useLazyKbSearchQuery()
  useEffect(() => {
    if (can('kb:read') && subject.trim().length >= 8) void searchKb({ q: subject.trim(), limit: 3 }, true)
  }, [subject, searchKb, can])

  const onSubmit = handleSubmit(async (v) => {
    try {
      const t = await create(v).unwrap()
      if (files.length) {
        try {
          await upload({ id: t.id, files }).unwrap()
        } catch (err) {
          toast.warning('Ticket created, but attachments failed', errorMessage(err))
        }
      }
      toast.success(`Ticket ${t.ticketNumber} created`, 'We will notify you about every update.')
      navigate(`/tickets/${t.id}`)
    } catch {
      /* shown below */
    }
  })

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Create a ticket" description="Describe your issue and our IT team will get back to you." />
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <form onSubmit={onSubmit} className="space-y-5" noValidate>
            {error && <Alert kind="error">{errorMessage(error)}</Alert>}
            <Field label="Subject" htmlFor="subject" required error={e.subject?.message}>
              <Input id="subject" placeholder="e.g. Laptop does not connect to office Wi-Fi" invalid={!!e.subject} {...register('subject')} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" htmlFor="category" required error={e.category?.message}>
                <Select id="category" options={CATEGORIES} placeholder="Select a category" invalid={!!e.category} {...register('category')} />
              </Field>
              <Field label="Urgency" htmlFor="priority" hint="IT may adjust this based on impact.">
                <Select id="priority" options={PRIORITIES} {...register('priority')} />
              </Field>
            </div>
            <Field label="Description" htmlFor="description" required error={e.description?.message} hint="What happened, since when, what you already tried, and any error messages.">
              <Textarea id="description" rows={8} invalid={!!e.description} {...register('description')} />
            </Field>
            <div>
              <input
                ref={fileRef}
                type="file"
                multiple
                className="hidden"
                onChange={(ev) => {
                  const list = Array.from(ev.target.files ?? [])
                  ev.target.value = ''
                  const next = [...files, ...list].slice(0, 5)
                  if (next.some((f) => f.size > 10 * 1024 * 1024)) return toast.warning('File too large', 'Each file must be 10 MB or smaller.')
                  setFiles(next)
                }}
              />
              <Button variant="secondary" size="sm" icon={<Paperclip className="size-4" />} onClick={() => fileRef.current?.click()}>
                Add attachments
              </Button>
              {files.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {files.map((f, i) => (
                    <li key={i} className="flex items-center gap-1 rounded-lg bg-slate-50 py-1 pr-1 pl-2.5 text-xs ring-1 ring-slate-200">
                      {f.name} <span className="text-slate-400">· {formatBytes(f.size)}</span>
                      <button type="button" aria-label={`Remove ${f.name}`} className="p-0.5 text-slate-400 hover:text-slate-700" onClick={() => setFiles(files.filter((_, j) => j !== i))}>
                        <X className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
              <Button variant="secondary" onClick={() => navigate(-1)}>
                Cancel
              </Button>
              <Button type="submit" loading={isLoading}>
                Submit ticket
              </Button>
            </div>
          </form>
        </Card>
        <div className="space-y-4">
          <Card title={<span className="inline-flex items-center gap-1.5"><Lightbulb className="size-4 text-amber-500" /> Try these first</span>}>
            {kb.data?.length ? (
              <ul className="space-y-3">
                {kb.data.map((h) => (
                  <li key={h.chunkId}>
                    <Link to={`/kb/${h.articleId}`} className="inline-flex items-center gap-1.5 text-sm font-medium text-brand-600 hover:underline">
                      <BookOpen className="size-3.5" /> {h.title}
                    </Link>
                    <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">{h.excerpt}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">Matching knowledge-base articles appear here as you type the subject.</p>
            )}
          </Card>
          {can('ai:chat') && (
            <Card>
              <p className="text-sm text-slate-600">Prefer a quick answer? The AI assistant can often solve common issues instantly.</p>
              <Link to="/chat" className="mt-3 inline-block">
                <Button variant="subtle" size="sm">
                  Ask the AI assistant
                </Button>
              </Link>
            </Card>
          )}
        </div>
      </div>
    </div>
  )
}
