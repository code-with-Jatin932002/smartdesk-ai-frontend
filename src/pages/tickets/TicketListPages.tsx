import { PlusCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../../components/common/Button'
import { PageHeader } from '../../components/common/Card'
import { TicketTable } from '../../components/tickets/TicketTable'

const NewTicketButton = () => (
  <Link to="/tickets/new">
    <Button icon={<PlusCircle className="size-4" />}>New ticket</Button>
  </Link>
)

export function MyTicketsPage() {
  return (
    <>
      <PageHeader title="My tickets" description="Track the status of the requests you submitted." actions={<NewTicketButton />} />
      <TicketTable
        fixed={{ requester: 'me' }}
        columns={['number', 'subject', 'status', 'priority', 'assignee', 'updated']}
        emptyTitle="You have no tickets yet"
        emptyDescription="When you report an issue, you can follow its progress here."
        emptyAction={<NewTicketButton />}
      />
    </>
  )
}

export function AgentQueuePage({ scope }: { scope: 'mine' | 'team' }) {
  return (
    <>
      <PageHeader
        title={scope === 'mine' ? 'My queue' : 'Team tickets'}
        description={scope === 'mine' ? 'Tickets assigned to you, most recently active first.' : 'Tickets routed to your teams – accept unassigned ones to start working.'}
      />
      <TicketTable
        fixed={scope === 'mine' ? { assignee: 'me' } : {}}
        showAssigneeFilter={scope === 'team'}
        columns={['number', 'subject', 'status', 'priority', 'sla', 'requester', ...(scope === 'team' ? (['assignee'] as const) : []), 'updated']}
        emptyTitle={scope === 'mine' ? 'Nothing assigned to you' : 'No team tickets'}
        emptyDescription={scope === 'mine' ? 'New assignments will appear here and you will be notified in real time.' : undefined}
      />
    </>
  )
}

export function AllTicketsPage() {
  return (
    <>
      <PageHeader title="All tickets" description="Every ticket in your organization. Use filters to find unassigned or breached tickets." actions={<NewTicketButton />} />
      <TicketTable showAssigneeFilter columns={['number', 'subject', 'status', 'priority', 'sla', 'category', 'requester', 'assignee', 'updated']} />
    </>
  )
}
