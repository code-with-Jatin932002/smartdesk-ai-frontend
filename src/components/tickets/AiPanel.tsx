import { AlertTriangle, BookOpen, Check, Link2, RefreshCw, Send, Sparkles, X } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  useApproveReplyMutation,
  useDecideInsightMutation,
  useInsightsQuery,
  useLazySimilarTicketsQuery,
  useResolutionAssistMutation,
  useSummarizeMutation,
  useTriageMutation,
} from '../../api/endpoints/tickets'
import type { ClassificationResult, Insight, PriorityResult, ResolutionResult, SummaryResult, Ticket } from '../../api/types'
import { CATEGORIES, PRIORITIES, labelOf } from '../../constants/tickets'
import { useAuth } from '../../hooks/useAuth'
import { errorMessage, useToast } from '../../hooks/useToast'
import { cn, timeAgo } from '../../utils/format'
import { Button } from '../common/Button'
import { Card } from '../common/Card'
import { Alert, Badge, EmptyState, Spinner } from '../common/Feedback'
import { Select, Textarea } from '../common/Form'
import { Tabs } from '../common/Tabs'

const pct = (n: number) => `${Math.round(n * 100)}%`
const WARNING_TEXT: Record<string, string> = {
  no_verifiable_evidence: 'No evidence from the ticket text could be verified – treat as a weak suggestion.',
  unverified_evidence_removed: 'Some quoted evidence was not found in the ticket and was removed.',
  resolution_claim_removed: 'A premature "resolved" claim was removed from the draft.',
  command_or_account_change_flagged: 'The suggestion involves commands or account changes – perform them only through approved procedures.',
}

function AiLabel({ insight }: { insight: Insight }) {
  return (
    <p className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-slate-400">
      <Sparkles className="size-3" /> AI-generated · {timeAgo(insight.generatedAt)}
      {insight.stale && <Badge className="bg-amber-50 text-amber-800 ring-amber-600/20">Outdated – ticket changed</Badge>}
      {insight.decision !== 'PENDING' && (
        <Badge>
          {insight.decision.toLowerCase()}
          {insight.decidedBy ? ` by ${insight.decidedBy.firstName}` : ''}
        </Badge>
      )}
    </p>
  )
}

function Warnings({ list }: { list: string[] }) {
  if (!list.length) return null
  return (
    <ul className="mt-2 space-y-1">
      {list.map((w) => (
        <li key={w} className="flex gap-1.5 text-xs text-amber-800">
          <AlertTriangle className="mt-0.5 size-3 shrink-0" /> {WARNING_TEXT[w] ?? w.replace(/_/g, ' ')}
        </li>
      ))}
    </ul>
  )
}

function SuggestionCard({ ticket, insight, kind }: { ticket: Ticket; insight: Insight; kind: 'CLASSIFICATION' | 'PRIORITY' }) {
  const toast = useToast()
  const [decide, { isLoading }] = useDecideInsightMutation()
  const r = insight.result as unknown as ClassificationResult & PriorityResult
  const isCat = kind === 'CLASSIFICATION'
  const suggested = isCat ? r.suggestedCategory : r.suggestedPriority
  const current = isCat ? ticket.category : ticket.priority
  const options = isCat ? CATEGORIES : PRIORITIES
  const [override, setOverride] = useState<string>(current)
  const act = async (action: 'accept' | 'override' | 'dismiss', value?: string) => {
    try {
      await decide({ id: ticket.id, insightId: insight.id, action, value }).unwrap()
      toast.success(action === 'dismiss' ? 'Suggestion dismissed' : 'Ticket updated')
    } catch (err) {
      toast.error(err, 'Could not apply decision')
    }
  }
  const pending = insight.decision === 'PENDING' && !insight.stale
  return (
    <div className="rounded-lg p-4 ring-1 ring-slate-200">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{isCat ? 'Category' : 'Priority'}</p>
        <span className={cn('text-xs', r.lowConfidence ? 'text-amber-700' : 'text-slate-500')}>Confidence {pct(r.confidence)}{r.lowConfidence ? ' (low)' : ''}</span>
      </div>
      <p className="mt-1 text-sm">
        Suggests <strong>{labelOf(options, suggested)}</strong>
        <span className="text-slate-500"> · current {labelOf(options, current)}</span>
        {suggested === current && <span className="ml-1 text-emerald-700">(matches)</span>}
      </p>
      <p className="mt-2 text-sm text-slate-600">{r.rationale}</p>
      {r.evidence.length > 0 && (
        <ul className="mt-2 space-y-1">
          {r.evidence.map((e) => (
            <li key={e} className="border-l-2 border-slate-200 pl-2 text-xs italic text-slate-500">
              “{e}”
            </li>
          ))}
        </ul>
      )}
      {!isCat && r.ruleAdjustments?.length > 0 && <p className="mt-2 text-xs text-slate-500">Policy rules applied: {r.ruleAdjustments.join('; ')}</p>}
      {r.humanAlreadySet && <p className="mt-2 text-xs text-slate-500">A person already set this value – the AI will not override it.</p>}
      <Warnings list={r.warnings} />
      {pending && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {suggested !== current && (
            <Button size="sm" icon={<Check className="size-3.5" />} loading={isLoading} onClick={() => void act('accept')}>
              Apply suggestion
            </Button>
          )}
          <Select aria-label="Override value" value={override} onChange={(e) => setOverride(e.target.value)} options={options} className="h-8 w-auto text-xs" />
          <Button size="sm" variant="secondary" disabled={isLoading} onClick={() => void act('override', override)}>
            Set instead
          </Button>
          <Button size="sm" variant="ghost" icon={<X className="size-3.5" />} disabled={isLoading} onClick={() => void act('dismiss')}>
            Dismiss
          </Button>
        </div>
      )}
      <AiLabel insight={insight} />
    </div>
  )
}

function SourceList({ sources }: { sources: ResolutionResult['sources'] }) {
  if (!sources.length) return null
  return (
    <div className="mt-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Sources</p>
      <ul className="mt-1 space-y-1 text-sm">
        {sources.map((s) => (
          <li key={s.id} className="flex items-center gap-2">
            <span className="rounded bg-slate-100 px-1.5 font-mono text-[11px] text-slate-600">{s.id}</span>
            {s.type === 'kb_article' ? (
              <Link to={`/kb/${s.articleId}`} className="inline-flex items-center gap-1 text-brand-600 hover:underline">
                <BookOpen className="size-3.5" /> {s.title}
              </Link>
            ) : (
              <Link to={`/tickets/${s.ticketId}`} className="inline-flex items-center gap-1 text-brand-600 hover:underline">
                <Link2 className="size-3.5" /> {s.ticketNumber}: {s.title}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function ResolutionView({ ticket, insight }: { ticket: Ticket; insight: Insight<ResolutionResult> }) {
  const r = insight.result
  const toast = useToast()
  const [draft, setDraft] = useState(r.replyDraft.body)
  const [approve, { isLoading }] = useApproveReplyMutation()
  const closed = ticket.status === 'CLOSED' || ticket.status === 'RESOLVED'
  return (
    <div className="space-y-4 text-sm">
      {!r.grounded && <Alert kind="warning">No knowledge-base article or similar resolved ticket supports these steps. Verify before acting.</Alert>}
      {r.escalation.recommended && (
        <Alert kind="warning" title="Escalation recommended">
          {r.escalation.reason}
        </Alert>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Analysis</p>
        <p className="mt-1 text-slate-700">{r.analysis}</p>
        <p className="mt-1 text-xs text-slate-500">Confidence {pct(r.confidence)}</p>
      </div>
      {r.likelyCauses.length > 0 && (
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Likely causes</p>
          <ul className="mt-1 space-y-1">
            {r.likelyCauses.map((c, i) => (
              <li key={i} className="flex gap-2">
                <Badge className={c.likelihood === 'high' ? 'bg-orange-50 text-orange-700 ring-orange-600/20' : undefined}>{c.likelihood}</Badge>
                <span className="text-slate-700">
                  {c.cause} {c.sources.length > 0 && <span className="text-xs text-slate-400">[{c.sources.join(', ')}]</span>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Recommended steps</p>
        <ol className="mt-1 list-decimal space-y-2 pl-5">
          {r.recommendedSteps.map((s, i) => (
            <li key={i}>
              <span className="font-medium text-slate-800">{s.title}</span>
              {s.sources.length > 0 && <span className="ml-1 text-xs text-slate-400">[{s.sources.join(', ')}]</span>}
              <p className="whitespace-pre-wrap text-slate-600">{s.detail}</p>
            </li>
          ))}
        </ol>
      </div>
      {(r.missingInformation.length > 0 || r.questionsForEmployee.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {r.missingInformation.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Missing information</p>
              <ul className="mt-1 list-disc pl-5 text-slate-600">
                {r.missingInformation.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}
          {r.questionsForEmployee.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Questions for the employee</p>
              <ul className="mt-1 list-disc pl-5 text-slate-600">
                {r.questionsForEmployee.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
      <SourceList sources={r.sources} />
      <Warnings list={r.warnings} />
      <div className="rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Draft reply to the employee</p>
        <p className="mb-2 text-xs text-slate-500">Review and edit before sending. Nothing is sent without your approval.</p>
        <Textarea rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Draft reply" disabled={closed} />
        <div className="mt-2 flex justify-end">
          <Button
            size="sm"
            icon={<Send className="size-3.5" />}
            loading={isLoading}
            disabled={!draft.trim() || closed || insight.decision !== 'PENDING'}
            onClick={async () => {
              try {
                await approve({ id: ticket.id, body: draft.trim() }).unwrap()
                toast.success('Reply approved and sent')
              } catch (err) {
                toast.error(err, 'Could not send reply')
              }
            }}
          >
            {insight.decision === 'PENDING' ? 'Approve & send' : 'Already sent'}
          </Button>
        </div>
      </div>
      <AiLabel insight={insight} />
    </div>
  )
}

function SummaryView({ insight }: { insight: Insight<SummaryResult> }) {
  const r = insight.result
  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-600">
          {items.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </div>
    )
  return (
    <div className="space-y-3 text-sm">
      <p className="text-slate-700">{r.overview}</p>
      {list('Symptoms', r.symptoms)}
      {list('Troubleshooting performed', r.troubleshootingPerformed)}
      {list('Findings', r.findings)}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Current status</p>
        <p className="mt-1 text-slate-600">{r.currentStatus}</p>
      </div>
      {list('Next steps', r.nextSteps)}
      <Warnings list={r.warnings} />
      <AiLabel insight={insight} />
    </div>
  )
}

type Tab = 'triage' | 'summary' | 'resolution' | 'similar'

/** AI assistance for IT staff. Every suggestion requires a human decision; nothing changes automatically. */
export function AiPanel({ ticket }: { ticket: Ticket }) {
  const { can } = useAuth()
  const [tab, setTab] = useState<Tab>('resolution')
  const insights = useInsightsQuery(ticket.id)
  const [triage, triageState] = useTriageMutation()
  const [summarize, summaryState] = useSummarizeMutation()
  const [resolve, resolveState] = useResolutionAssistMutation()
  const [loadSimilar, similar] = useLazySimilarTicketsQuery()
  const toast = useToast()
  if (!can('ai:recommendations')) return null

  const byKind = (k: string) => insights.data?.find((i) => i.kind === k)
  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn()
    } catch (err) {
      toast.error(err, 'AI request failed')
    }
  }
  const generating = triageState.isLoading || summaryState.isLoading || resolveState.isLoading

  const actionFor: Record<Tab, { label: string; run: (force: boolean) => void; has: boolean }> = {
    triage: { label: 'Suggest category & priority', run: (force) => void run(() => triage({ id: ticket.id, force }).unwrap()), has: !!byKind('CLASSIFICATION') },
    summary: { label: 'Summarize ticket', run: (force) => void run(() => summarize({ id: ticket.id, force }).unwrap()), has: !!byKind('SUMMARY') },
    resolution: { label: 'Suggest resolution', run: (force) => void run(() => resolve({ id: ticket.id, force }).unwrap()), has: !!byKind('RESOLUTION') },
    similar: { label: 'Find similar tickets', run: () => void loadSimilar(ticket.id), has: !!similar.data },
  }
  const a = actionFor[tab]

  return (
    <Card
      title={
        <span className="inline-flex items-center gap-1.5">
          <Sparkles className="size-4 text-brand-600" /> AI assistant
        </span>
      }
      description="Suggestions only – you decide what is applied or sent."
      padded={false}
    >
      <div className="px-5 pt-2">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: 'resolution', label: 'Resolution' },
            { value: 'summary', label: 'Summary' },
            { value: 'triage', label: 'Triage' },
            { value: 'similar', label: 'Similar' },
          ]}
        />
      </div>
      <div className="p-5">
        <div className="mb-4 flex flex-wrap gap-2">
          <Button size="sm" variant={a.has ? 'secondary' : 'primary'} icon={a.has ? <RefreshCw className="size-3.5" /> : <Sparkles className="size-3.5" />} loading={generating || similar.isFetching} onClick={() => a.run(a.has)}>
            {a.has ? 'Regenerate' : a.label}
          </Button>
        </div>
        {insights.isLoading ? (
          <Spinner />
        ) : tab === 'triage' ? (
          byKind('CLASSIFICATION') ? (
            <div className="space-y-3">
              <SuggestionCard ticket={ticket} insight={byKind('CLASSIFICATION')!} kind="CLASSIFICATION" />
              {byKind('PRIORITY') && <SuggestionCard ticket={ticket} insight={byKind('PRIORITY')!} kind="PRIORITY" />}
            </div>
          ) : (
            <EmptyState title="No triage yet" description="Generate category and priority suggestions with evidence from the ticket." />
          )
        ) : tab === 'summary' ? (
          byKind('SUMMARY') ? <SummaryView insight={byKind('SUMMARY') as Insight<SummaryResult>} /> : <EmptyState title="No summary yet" description="Summarize long ticket conversations in seconds." />
        ) : tab === 'resolution' ? (
          byKind('RESOLUTION') ? (
            <ResolutionView key={byKind('RESOLUTION')!.generatedAt} ticket={ticket} insight={byKind('RESOLUTION') as Insight<ResolutionResult>} />
          ) : (
            <EmptyState title="No resolution suggestion yet" description="Get evidence-based troubleshooting steps from your knowledge base and similar resolved tickets." />
          )
        ) : similar.error ? (
          <Alert kind="error">{errorMessage(similar.error)}</Alert>
        ) : similar.data ? (
          similar.data.length ? (
            <ul className="space-y-3">
              {similar.data.map((s) => (
                <li key={s.ticketId} className="rounded-lg p-3 ring-1 ring-slate-200">
                  <div className="flex items-center justify-between gap-2">
                    <Link to={`/tickets/${s.ticketId}`} className="text-sm font-medium text-brand-600 hover:underline">
                      {s.ticketNumber}: {s.subject}
                    </Link>
                    <span className="text-xs text-slate-500">{Math.round(s.score * 100)}% similar</span>
                  </div>
                  <p className="mt-1 line-clamp-3 text-sm text-slate-600">{s.resolution}</p>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No similar resolved tickets" />
          )
        ) : (
          <EmptyState title="Find similar resolved tickets" description="Looks for previously resolved tickets you are allowed to see." />
        )}
      </div>
    </Card>
  )
}
