import { Bot, Cpu, Lock } from 'lucide-react'
import { useAiStatusQuery, useBackfillSimilarMutation } from '../../api/endpoints/chat'
import { useOrgSettingsQuery, useUpdateOrgSettingsMutation } from '../../api/endpoints/organization'
import type { OrgSettings } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { ErrorState, PageLoader } from '../../components/common/Feedback'
import { Toggle } from '../../components/common/Form'
import { useToast } from '../../hooks/useToast'

export default function AiSettingsPage() {
  const q = useOrgSettingsQuery()
  const status = useAiStatusQuery()
  const [save, saveState] = useUpdateOrgSettingsMutation()
  const [backfill, backfillState] = useBackfillSimilarMutation()
  const toast = useToast()
  if (q.isLoading) return <PageLoader />
  if (q.error || !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />
  const ai = q.data.ai
  const update = async (patch: Partial<OrgSettings['ai']>) => {
    try {
      await save({ ai: patch }).unwrap()
      toast.success('AI settings saved')
    } catch (e) {
      toast.error(e, 'Could not save')
    }
  }
  return (
    <>
      <PageHeader title="AI settings" description="Control which AI features are available in your organization." />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card title="Features">
            <div className="space-y-5">
              <Toggle disabled={saveState.isLoading} checked={ai.chatbotEnabled} onChange={(v) => void update({ chatbotEnabled: v })} label="AI assistant for employees" description="Employees can chat with an assistant that answers from your published knowledge base and can help them create tickets (always with their confirmation)." />
              <Toggle disabled={saveState.isLoading} checked={ai.autoTriageEnabled} onChange={(v) => void update({ autoTriageEnabled: v })} label="Triage suggestions on new tickets" description="Suggest category and priority when a ticket is created. Suggestions are only applied when an agent accepts them." />
              <Toggle disabled={saveState.isLoading} checked={ai.resolutionSuggestionsEnabled} onChange={(v) => void update({ resolutionSuggestionsEnabled: v })} label="Resolution assistant for agents" description="Agents can request troubleshooting steps grounded in your knowledge base and similar resolved tickets, plus a reply draft they must approve before sending." />
              <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600 ring-1 ring-slate-200">
                <Lock className="mt-0.5 size-4 shrink-0 text-slate-400" />
                <p>
                  <span className="font-medium text-slate-800">Human approval is always required.</span> AI never sends replies to employees, changes assignment, status or priority, or performs account actions on its own.
                </p>
              </div>
            </div>
          </Card>
          <Card title="Similar-ticket index" description="Builds search vectors for already resolved tickets so agents can find similar past solutions.">
            <Button variant="secondary" loading={backfillState.isLoading} onClick={() => void backfill().unwrap().then((r) => toast.success('Indexing queued', `${r.queued} resolved tickets will be processed in the background.`)).catch((e: unknown) => toast.error(e))}>
              Index resolved tickets
            </Button>
          </Card>
        </div>
        <Card title={<span className="inline-flex items-center gap-1.5"><Cpu className="size-4" /> Providers</span>} description="Configured by the platform. Keys are never shown.">
          {status.isLoading ? (
            <PageLoader />
          ) : status.data ? (
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-slate-500">Chat models (in fallback order)</dt>
                <dd className="mt-1 space-y-1">
                  {status.data.chat.length ? (
                    status.data.chat.map((c) => (
                      <p key={`${c.provider}-${c.model}`} className="flex items-center gap-1.5 font-medium text-slate-800">
                        <Bot className="size-3.5 text-slate-400" /> {c.provider} · <span className="font-mono text-xs">{c.model}</span>
                      </p>
                    ))
                  ) : (
                    <span className="text-amber-700">Not configured</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">Embeddings</dt>
                <dd className="mt-1 font-medium text-slate-800">{status.data.embeddings ? <>{status.data.embeddings.provider} · <span className="font-mono text-xs">{status.data.embeddings.model}</span></> : <span className="text-amber-700">Not configured</span>}</dd>
              </div>
            </dl>
          ) : (
            <ErrorState error={status.error} />
          )}
        </Card>
      </div>
    </>
  )
}
