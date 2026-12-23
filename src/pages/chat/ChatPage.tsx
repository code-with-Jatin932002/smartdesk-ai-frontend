import { BookOpen, Bot, CheckCircle2, MessageSquarePlus, Send, ThumbsDown, ThumbsUp, Ticket as TicketIcon, TriangleAlert } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  useConversationQuery,
  useConversationsQuery,
  useMessageFeedbackMutation,
  useResolveConversationMutation,
  useSendChatMessageMutation,
  useStartConversationMutation,
  useTicketFromConversationMutation,
} from '../../api/endpoints/chat'
import type { ChatMessage, ConversationDetail, TicketCategory, TicketPriority } from '../../api/types'
import { Button } from '../../components/common/Button'
import { EmptyState, ErrorState, Skeleton, Spinner } from '../../components/common/Feedback'
import { Field, Input, Select, Textarea } from '../../components/common/Form'
import { Markdown } from '../../components/common/Markdown'
import { Modal } from '../../components/common/Modal'
import { CATEGORIES, PRIORITIES } from '../../constants/tickets'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { cn, timeAgo } from '../../utils/format'

const SUGGESTED = ['My laptop cannot connect to the office Wi-Fi', 'How do I set up the VPN on a new laptop?', 'I forgot my password – how can I reset it?', 'The printer on my floor is not working']
const MAX = 2000

function TicketConfirmModal({ conversation, draft, open, onClose }: { conversation: ConversationDetail; draft: ChatMessage['ticketDraft']; open: boolean; onClose: () => void }) {
  const [create, { isLoading }] = useTicketFromConversationMutation()
  const [form, setForm] = useState({ subject: draft?.subject ?? conversation.title, description: draft?.description ?? '', category: (draft?.category ?? 'OTHER') as TicketCategory, priority: (draft?.priority ?? 'MEDIUM') as TicketPriority })
  const toast = useToast()
  const navigate = useNavigate()
  useEffect(() => {
    if (open) setForm({ subject: draft?.subject ?? conversation.title, description: draft?.description ?? '', category: draft?.category ?? 'OTHER', priority: draft?.priority ?? 'MEDIUM' })
  }, [open, draft, conversation.title])
  const valid = form.subject.trim().length >= 5 && (form.description.trim().length === 0 || form.description.trim().length >= 10)
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create a support ticket?"
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Not now
          </Button>
          <Button
            loading={isLoading}
            disabled={!valid}
            icon={<TicketIcon className="size-4" />}
            onClick={async () => {
              try {
                const r = await create({ id: conversation.id, subject: form.subject.trim(), description: form.description.trim() || undefined, category: form.category, priority: form.priority }).unwrap()
                toast.success(`Ticket ${r.ticket.ticketNumber} created`, 'The conversation was attached so IT has full context.')
                onClose()
                navigate(`/tickets/${r.ticket.id}`)
              } catch (err) {
                toast.error(err, 'Could not create ticket')
              }
            }}
          >
            Yes, create ticket
          </Button>
        </>
      }
    >
      <p className="mb-4 text-sm text-slate-600">Review the details the assistant prepared. Nothing is submitted until you confirm.</p>
      <div className="space-y-4">
        <Field label="Subject" htmlFor="tsubject">
          <Input id="tsubject" value={form.subject} maxLength={200} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category" htmlFor="tcat">
            <Select id="tcat" value={form.category} options={CATEGORIES} onChange={(e) => setForm({ ...form, category: e.target.value as TicketCategory })} />
          </Field>
          <Field label="Urgency" htmlFor="tpri">
            <Select id="tpri" value={form.priority} options={PRIORITIES} onChange={(e) => setForm({ ...form, priority: e.target.value as TicketPriority })} />
          </Field>
        </div>
        <Field label="Description" htmlFor="tdesc" hint="Leave empty to use the conversation transcript.">
          <Textarea id="tdesc" rows={6} value={form.description} maxLength={8000} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </Field>
      </div>
    </Modal>
  )
}

function AssistantBubble({ m, conversation, onQuick, onTicket, isLast }: { m: ChatMessage; conversation: ConversationDetail; onQuick: (q: string) => void; onTicket: (m: ChatMessage) => void; isLast: boolean }) {
  const [feedback] = useMessageFeedbackMutation()
  const [resolveConv, resolveState] = useResolveConversationMutation()
  const [vote, setVote] = useState<boolean | null>(m.helpful ?? null)
  const toast = useToast()
  const active = conversation.status === 'ACTIVE'
  return (
    <div className="flex gap-3">
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-600 text-white">
        <Bot className="size-4" />
      </span>
      <div className="min-w-0 max-w-[85%] flex-1">
        <div className="rounded-2xl rounded-tl-sm bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200">
          {m.degraded && (
            <p className="mb-2 flex items-center gap-1.5 text-xs text-amber-700">
              <TriangleAlert className="size-3.5" /> The assistant is partly unavailable right now.
            </p>
          )}
          <Markdown>{m.content}</Markdown>
          {m.citations && m.citations.length > 0 && (
            <div className="mt-3 border-t border-slate-100 pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Sources</p>
              <ul className="mt-1 flex flex-wrap gap-1.5">
                {m.citations.map((c) => (
                  <li key={c.articleId}>
                    <Link to={`/kb/${c.articleId}`} className="inline-flex items-center gap-1 rounded-md bg-slate-50 px-2 py-1 text-xs text-brand-700 ring-1 ring-slate-200 hover:bg-brand-50">
                      <BookOpen className="size-3" /> {c.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {m.grounded === false && !m.degraded && <p className="mt-2 text-[11px] text-slate-400">Not based on a knowledge-base article.</p>}
        </div>
        <div className="mt-1.5 flex flex-wrap items-center gap-2">
          <span className="text-[11px] text-slate-400">{timeAgo(m.createdAt)}</span>
          <button
            type="button"
            aria-label="Helpful"
            aria-pressed={vote === true}
            className={cn('rounded p-1 hover:bg-slate-100', vote === true ? 'text-emerald-600' : 'text-slate-400')}
            onClick={() => {
              setVote(true)
              void feedback({ id: conversation.id, messageId: m.id, helpful: true })
            }}
          >
            <ThumbsUp className="size-3.5" />
          </button>
          <button
            type="button"
            aria-label="Not helpful"
            aria-pressed={vote === false}
            className={cn('rounded p-1 hover:bg-slate-100', vote === false ? 'text-red-600' : 'text-slate-400')}
            onClick={() => {
              setVote(false)
              void feedback({ id: conversation.id, messageId: m.id, helpful: false })
            }}
          >
            <ThumbsDown className="size-3.5" />
          </button>
        </div>
        {isLast && active && (
          <div className="mt-2 flex flex-wrap gap-2">
            {m.followUpQuestion && (
              <button type="button" onClick={() => onQuick(m.followUpQuestion!)} className="rounded-full bg-white px-3 py-1 text-xs text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50">
                {m.followUpQuestion}
              </button>
            )}
            {m.askedIfResolved && (
              <Button
                size="sm"
                variant="subtle"
                icon={<CheckCircle2 className="size-3.5" />}
                loading={resolveState.isLoading}
                onClick={async () => {
                  try {
                    await resolveConv(conversation.id).unwrap()
                    toast.success('Glad it is solved!')
                  } catch (err) {
                    toast.error(err)
                  }
                }}
              >
                Yes, this solved it
              </Button>
            )}
            {(m.suggestTicket || m.askedIfResolved || m.degraded) && !conversation.ticket && (
              <Button size="sm" variant="secondary" icon={<TicketIcon className="size-3.5" />} onClick={() => onTicket(m)}>
                {m.suggestTicket ? 'Create a ticket' : "No – create a ticket"}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function Thread({ id }: { id: string }) {
  const { data, isLoading, error, refetch } = useConversationQuery(id)
  const [send, { isLoading: sending }] = useSendChatMessageMutation()
  const [pending, setPending] = useState<string | null>(null)
  const [text, setText] = useState('')
  const [ticketFor, setTicketFor] = useState<ChatMessage | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const toast = useToast()
  const { can } = useAuth()

  useEffect(() => bottom.current?.scrollIntoView({ behavior: 'smooth' }), [data?.messages.length, pending])

  const submit = async (content: string) => {
    const c = content.trim()
    if (!c || sending) return
    setPending(c)
    setText('')
    try {
      await send({ id, content: c }).unwrap()
      await refetch()
    } catch (err) {
      setText(c)
      toast.error(err, 'Message not sent')
    } finally {
      setPending(null)
    }
  }

  if (isLoading) return <div className="flex flex-1 items-center justify-center"><Spinner /></div>
  if (error || !data) return <ErrorState error={error} onRetry={() => void refetch()} />
  const last = [...data.messages].reverse().find((m) => m.role === 'ASSISTANT')

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-5 py-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{data.title}</p>
          <p className="text-xs text-slate-500">
            {data.status === 'RESOLVED' ? 'Solved by the assistant' : data.status === 'ESCALATED' ? 'Escalated to IT support' : data.status === 'CLOSED' ? 'Closed' : 'Active'}
          </p>
        </div>
        {data.ticket && (
          <Link to={`/tickets/${data.ticket.id}`} className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:underline">
            <TicketIcon className="size-4" /> {data.ticket.ticketNumber}
          </Link>
        )}
      </div>
      <div className="flex-1 space-y-5 overflow-y-auto bg-slate-50 px-4 py-6 sm:px-6" aria-live="polite">
        {data.messages.map((m) =>
          m.role === 'USER' ? (
            <div key={m.id} className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-brand-600 px-4 py-2.5 text-sm text-white shadow-sm">{m.content}</div>
            </div>
          ) : (
            <AssistantBubble key={m.id} m={m} conversation={data} isLast={m.id === last?.id && !pending} onQuick={(q) => void submit(q)} onTicket={setTicketFor} />
          ),
        )}
        {pending && (
          <>
            <div className="flex justify-end">
              <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-tr-sm bg-brand-600/80 px-4 py-2.5 text-sm text-white">{pending}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-600 text-white">
                <Bot className="size-4" />
              </span>
              <div className="flex gap-1 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-slate-200" aria-label="Assistant is typing">
                {[0, 1, 2].map((i) => (
                  <span key={i} className="size-1.5 animate-bounce rounded-full bg-slate-400" style={{ animationDelay: `${i * 150}ms` }} />
                ))}
              </div>
            </div>
          </>
        )}
        <div ref={bottom} />
      </div>
      {data.status === 'ACTIVE' || data.status === 'RESOLVED' || data.status === 'ESCALATED' ? (
        <form
          className="border-t border-slate-200 bg-white p-3"
          onSubmit={(e) => {
            e.preventDefault()
            void submit(text)
          }}
        >
          <div className="flex items-end gap-2">
            <Textarea
              rows={1}
              value={text}
              maxLength={MAX}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  void submit(text)
                }
              }}
              placeholder="Describe your IT issue…"
              className="max-h-40 min-h-10 resize-none"
              aria-label="Message"
            />
            <Button type="submit" disabled={!text.trim()} loading={sending} aria-label="Send" icon={<Send className="size-4" />} />
          </div>
          <p className="mt-1 flex justify-between text-[11px] text-slate-400">
            <span>AI answers can be wrong. It never performs actions on your account.</span>
            <span>
              {text.length}/{MAX}
            </span>
          </p>
        </form>
      ) : (
        <p className="border-t border-slate-200 bg-white p-4 text-center text-sm text-slate-500">This conversation is closed.</p>
      )}
      {can('tickets:create') && <TicketConfirmModal conversation={data} draft={ticketFor?.ticketDraft ?? null} open={ticketFor !== null} onClose={() => setTicketFor(null)} />}
    </div>
  )
}

export default function ChatPage() {
  const { conversationId } = useParams()
  const navigate = useNavigate()
  const list = useConversationsQuery({ limit: 30 })
  const [start, startState] = useStartConversationMutation()
  const [text, setText] = useState('')
  const toast = useToast()

  const begin = async (message: string) => {
    const c = message.trim()
    if (!c) return
    try {
      const r = await start({ message: c }).unwrap()
      navigate(`/chat/${r.conversation.id}`)
    } catch (err) {
      toast.error(err, 'Could not start the conversation')
    }
  }

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100vh-4rem)] sm:-mx-6 lg:-mx-8">
      <aside className={cn('w-full shrink-0 flex-col border-r border-slate-200 bg-white md:flex md:w-72', conversationId ? 'hidden' : 'flex')}>
        <div className="p-3">
          <Button className="w-full" icon={<MessageSquarePlus className="size-4" />} onClick={() => navigate('/chat')}>
            New conversation
          </Button>
        </div>
        <nav className="flex-1 overflow-y-auto px-2 pb-3" aria-label="Conversation history">
          {list.isLoading ? (
            <div className="space-y-2 p-2">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : list.data?.items.length ? (
            <ul className="space-y-0.5">
              {list.data.items.map((c) => (
                <li key={c.id}>
                  <Link to={`/chat/${c.id}`} className={cn('block rounded-lg px-3 py-2 text-sm hover:bg-slate-50', c.id === conversationId && 'bg-brand-50 text-brand-800')}>
                    <span className="block truncate font-medium">{c.title}</span>
                    <span className="text-xs text-slate-500">
                      {timeAgo(c.lastMessageAt)}
                      {c.ticket ? ` · ${c.ticket.ticketNumber}` : c.status === 'RESOLVED' ? ' · solved' : ''}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-3 py-6 text-center text-sm text-slate-500">No conversations yet.</p>
          )}
        </nav>
      </aside>
      <section className={cn('min-w-0 flex-1 flex-col', conversationId ? 'flex' : 'hidden md:flex')}>
        {conversationId ? (
          <Thread key={conversationId} id={conversationId} />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center overflow-y-auto bg-slate-50 px-6 py-10">
            <EmptyState
              icon={<Bot className="size-6 text-brand-600" />}
              title="How can I help you today?"
              description="I answer from your company's knowledge base and can help you raise a ticket when needed."
            />
            <div className="grid w-full max-w-2xl gap-2 sm:grid-cols-2">
              {SUGGESTED.map((q) => (
                <button key={q} type="button" disabled={startState.isLoading} onClick={() => void begin(q)} className="rounded-xl bg-white px-4 py-3 text-left text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 hover:ring-brand-300 disabled:opacity-60">
                  {q}
                </button>
              ))}
            </div>
            <form
              className="mt-6 flex w-full max-w-2xl gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                void begin(text)
              }}
            >
              <Input value={text} maxLength={MAX} onChange={(e) => setText(e.target.value)} placeholder="Or describe your issue…" aria-label="Your question" />
              <Button type="submit" loading={startState.isLoading} disabled={!text.trim()} icon={<Send className="size-4" />}>
                Ask
              </Button>
            </form>
          </div>
        )}
      </section>
    </div>
  )
}
