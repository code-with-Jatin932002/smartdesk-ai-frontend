import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Building2,
  ClipboardList,
  Gauge,
  Inbox,
  LayoutDashboard,
  Library,
  type LucideIcon,
  PlusCircle,
  ScrollText,
  Server,
  Settings2,
  ShieldCheck,
  Ticket,
  Timer,
  Users,
  UsersRound,
} from 'lucide-react'

export interface NavItem {
  to: string
  label: string
  icon: LucideIcon
  /** shown when the user holds at least one of these permissions (empty = everyone) */
  any?: string[]
  /** shown only for these roles */
  roles?: string[]
  end?: boolean
}
export interface NavSection {
  title: string
  items: NavItem[]
  org?: boolean
  superAdmin?: boolean
}

export const NAV: NavSection[] = [
  {
    title: 'Workspace',
    org: true,
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['EMPLOYEE', 'IT_SUPPORT_AGENT'] },
      { to: '/chat', label: 'AI assistant', icon: Bot, any: ['ai:chat'] },
      { to: '/my-tickets', label: 'My tickets', icon: Ticket, roles: ['EMPLOYEE'] },
      { to: '/tickets/new', label: 'New ticket', icon: PlusCircle, roles: ['EMPLOYEE'] },
      { to: '/kb', label: 'Knowledge base', icon: BookOpen, any: ['kb:read'] },
      { to: '/notifications', label: 'Notifications', icon: Bell },
    ],
  },
  {
    title: 'Support',
    org: true,
    items: [
      { to: '/queue', label: 'My queue', icon: Inbox, any: ['tickets:read:assigned'], roles: ['IT_SUPPORT_AGENT'] },
      { to: '/queue/team', label: 'Team tickets', icon: UsersRound, any: ['tickets:read:team'], roles: ['IT_SUPPORT_AGENT'] },
    ],
  },
  {
    title: 'Administration',
    org: true,
    items: [
      { to: '/admin', label: 'Overview', icon: Gauge, any: ['analytics:read'], end: true },
      { to: '/admin/tickets', label: 'All tickets', icon: ClipboardList, any: ['tickets:read:all'] },
      { to: '/admin/people', label: 'People', icon: Users, any: ['members:read'] },
      { to: '/admin/teams', label: 'Teams', icon: UsersRound, any: ['teams:manage'] },
      { to: '/admin/kb', label: 'Knowledge management', icon: Library, any: ['kb:manage'] },
      { to: '/admin/sla', label: 'SLA & automation', icon: Timer, any: ['organization:settings:manage'] },
      { to: '/admin/ai', label: 'AI settings', icon: Settings2, any: ['organization:settings:manage'] },
      { to: '/admin/reports', label: 'Reports & analytics', icon: BarChart3, any: ['analytics:read'] },
      { to: '/admin/audit', label: 'Audit log', icon: ScrollText, any: ['audit:read'] },
    ],
  },
  {
    title: 'Platform',
    superAdmin: true,
    items: [
      { to: '/platform', label: 'Platform overview', icon: Activity, end: true },
      { to: '/platform/organizations', label: 'Organizations', icon: Building2 },
      { to: '/platform/users', label: 'Global users', icon: ShieldCheck },
      { to: '/platform/system', label: 'System monitoring', icon: Server },
    ],
  },
]
