// Response shapes of the SmartDesk AI backend (/api/v1). Kept in one place so screens stay in sync.

export type Role = 'IT_ADMIN' | 'IT_SUPPORT_AGENT' | 'EMPLOYEE'
export type PlatformRole = 'SUPER_ADMIN'
export type TicketStatus = 'OPEN' | 'IN_PROGRESS' | 'PENDING' | 'RESOLVED' | 'CLOSED' | 'REOPENED'
export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'
export type TicketCategory = 'HARDWARE' | 'SOFTWARE' | 'NETWORK' | 'EMAIL' | 'SECURITY' | 'ACCESS_MANAGEMENT' | 'OTHER'

export interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
  hasNextPage: boolean
  hasPrevPage: boolean
}

export interface ApiEnvelope<T, M = Record<string, unknown>> {
  success: true
  data: T
  meta?: M
}

export interface Paged<T> {
  items: T[]
  pagination: Pagination
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  isActive: boolean
  emailVerified: boolean
  emailVerifiedAt: string | null
  lastLoginAt: string | null
  createdAt: string
  platformRole?: PlatformRole | null
}

export interface Organization {
  id: string
  name: string
  slug: string
  createdAt: string
}

export interface Membership {
  id: string
  role: Role
  isOwner: boolean
  status: 'ACTIVE' | 'DEACTIVATED'
  createdAt: string
  deactivatedAt: string | null
}

export interface AuthSession {
  user: User
  organization: Organization | null
  membership: Membership | null
  permissions: string[]
  accessToken: string
  expiresIn: number
}

export interface Profile {
  user: User
  organization: Organization | null
  membership: Membership | null
  permissions: string[]
}

export interface MyOrganization {
  organization: Organization
  role: Role
  isOwner: boolean
  current: boolean
}

export interface SessionInfo {
  id: string
  userAgent: string | null
  ipAddress: string | null
  createdAt: string
  lastUsedAt: string
  current: boolean
  organization: { id: string; name: string } | null
  expiresAt: string
}

export interface MemberSummary {
  membershipId: string
  userId: string
  role: Role
  firstName: string
  lastName: string
  email: string
}

export type SlaState = 'met' | 'breached' | 'paused' | 'at_risk' | 'on_track' | 'stopped'

export interface SlaInfo {
  state: SlaState
  percentElapsed: number | null
  escalationLevel: number
  firstResponseDueAt: string
  firstResponseAt: string | null
  firstResponseBreached: boolean
  resolutionDueAt: string
  resolutionBreached: boolean
  paused: boolean
  minutesUntilDue: number | null
}

export interface Ticket {
  id: string
  number: number
  ticketNumber: string
  subject: string
  description: string
  category: TicketCategory
  priority: TicketPriority
  status: TicketStatus
  requester: MemberSummary | null
  assignee: MemberSummary | null
  team: { id: string; name: string } | null
  resolution: string | null
  resolvedAt: string | null
  resolvedBy: MemberSummary | null
  closedAt: string | null
  reopenCount: number
  dueAt: string
  sla: SlaInfo
  lastActivityAt: string
  createdAt: string
  updatedAt: string
}

export interface Attachment {
  id: string
  fileName: string
  mimeType: string
  sizeBytes: number
  isInternal: boolean
  commentId: string | null
  createdAt: string
}

export interface Comment {
  id: string
  body: string
  isInternal: boolean
  author: MemberSummary | null
  attachments: Attachment[]
  createdAt: string
}

export interface Activity {
  id: string
  type: string
  actor: MemberSummary | null
  fromValue: string | null
  toValue: string | null
  metadata: Record<string, unknown>
  isInternal: boolean
  createdAt: string
}

export interface TicketListQuery {
  page?: number
  limit?: number
  search?: string
  status?: string
  priority?: string
  category?: string
  assignee?: string
  team?: string
  requester?: string
  overdue?: boolean
  slaBreached?: boolean
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export interface AssignmentSuggestion {
  membershipId: string
  name: string
  role: Role
  activeTickets: number
  resolvedInCategory90d: number
  isCurrentAssignee: boolean
}

// ── AI ticket intelligence ──
export type InsightKind = 'CLASSIFICATION' | 'PRIORITY' | 'SUMMARY' | 'RESOLUTION'
export type InsightDecision = 'PENDING' | 'ACCEPTED' | 'OVERRIDDEN' | 'DISMISSED'

export interface Insight<R = unknown> {
  id: string
  kind: InsightKind
  result: R
  stale: boolean
  cached: boolean
  decision: InsightDecision
  appliedValue: string | null
  decidedBy: { membershipId: string; firstName: string; lastName: string } | null
  decidedAt: string | null
  provider: string
  model: string
  generatedAt: string
  aiGenerated: true
}

export interface ClassificationResult {
  suggestedCategory: TicketCategory
  currentCategory: TicketCategory
  matchesCurrent: boolean
  humanAlreadySet: boolean
  confidence: number
  lowConfidence: boolean
  rationale: string
  evidence: string[]
  warnings: string[]
}

export interface PriorityResult {
  suggestedPriority: TicketPriority
  currentPriority: TicketPriority
  matchesCurrent: boolean
  humanAlreadySet: boolean
  confidence: number
  lowConfidence: boolean
  rationale: string
  evidence: string[]
  ruleAdjustments: string[]
  warnings: string[]
}

export interface SummaryResult {
  overview: string
  symptoms: string[]
  troubleshootingPerformed: string[]
  findings: string[]
  status: TicketStatus
  currentStatus: string
  nextSteps: string[]
  warnings: string[]
}

export interface SourceRef {
  id: string
  type: 'kb_article' | 'ticket'
  articleId?: string
  ticketId?: string
  ticketNumber?: string
  title: string
}

export interface ResolutionResult {
  analysis: string
  likelyCauses: { cause: string; likelihood: 'low' | 'medium' | 'high'; sources: string[] }[]
  recommendedSteps: { title: string; detail: string; sources: string[] }[]
  missingInformation: string[]
  questionsForEmployee: string[]
  previousAttemptsSummary: string
  escalation: { recommended: boolean; reason: string | null; ruleTriggers: string[] }
  replyDraft: { body: string; requiresAgentApproval: boolean }
  sources: SourceRef[]
  grounded: boolean
  confidence: number
  warnings: string[]
}

export interface SimilarTicket {
  ticketId: string
  ticketNumber: string
  subject: string
  category: TicketCategory
  resolution: string
  resolvedAt: string | null
  score: number
}

// ── Knowledge base ──
export type KbStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export interface KbCategory {
  id: string
  name: string
  description: string | null
  sortOrder: number
  articleCount?: number
}
export interface KbArticle {
  id: string
  title: string
  summary: string | null
  content?: string
  status: KbStatus
  audience: 'ALL' | 'STAFF'
  sourceType: 'ARTICLE' | 'DOCUMENT'
  version: number
  category: { id: string; name: string } | null
  author: { membershipId: string; firstName: string; lastName: string } | null
  updatedBy: { membershipId: string; firstName: string; lastName: string } | null
  document: { fileName: string; mimeType: string; sizeBytes: number } | null
  publishedAt: string | null
  updatedAt: string
  createdAt: string
  index?: { status: string; error: string | null; attempts: number; indexedAt: string | null; chunkCount: number; embeddingModel: string | null }
}
export interface KbSearchHit {
  articleId: string
  title: string
  chunkId: string
  score: number
  excerpt: string
}

// ── Chat ──
export interface Conversation {
  id: string
  title: string
  status: 'ACTIVE' | 'RESOLVED' | 'ESCALATED' | 'CLOSED'
  ticket: { id: string; ticketNumber: string; status: string } | null
  lastMessageAt: string
  createdAt: string
}
export interface ChatMessage {
  id: string
  role: 'USER' | 'ASSISTANT'
  content: string
  citations?: { articleId: string; title: string }[]
  grounded?: boolean
  needsMoreInfo?: boolean
  followUpQuestion?: string | null
  askedIfResolved?: boolean
  suggestTicket?: boolean
  ticketDraft?: { subject: string; description: string; category: TicketCategory; priority: TicketPriority } | null
  degraded?: string | null
  ticketId?: string | null
  helpful?: boolean | null
  createdAt: string
  /** client-only: optimistic message not yet confirmed */
  pending?: boolean
}
export interface ConversationDetail extends Conversation {
  messages: ChatMessage[]
}

// ── Notifications ──
export interface AppNotification {
  id: string
  type: string
  title: string
  body: string
  ticketId: string | null
  data: Record<string, unknown>
  readAt: string | null
  createdAt: string
}
export interface NotificationPreferences {
  emailEnabled: boolean
  mutedTypes: string[]
}

// ── Organization ──
export interface Member extends Membership {
  user: { id: string; email: string; firstName: string; lastName: string; emailVerified: boolean; lastLoginAt: string | null }
  teams: { id: string; name: string }[]
}
export interface Team {
  id: string
  name: string
  description: string | null
  memberCount?: number
  createdAt: string
}
export interface Invitation {
  id: string
  email: string
  role: Role
  status: string
  expiresAt: string
  createdAt: string
  teamIds?: string[]
}
export interface AuditLog {
  id: string
  action: string
  actor?: { id: string; email: string; firstName: string; lastName: string } | null
  actorUserId: string | null
  targetType: string | null
  targetId: string | null
  metadata: Record<string, unknown>
  ipAddress: string | null
  createdAt: string
}

export interface SlaTarget {
  firstResponseMinutes: number
  resolutionMinutes: number
}
export interface OrgSettings {
  sla: {
    businessHoursOnly: boolean
    businessHours: { timezone: string; workDays: number[]; start: string; end: string; holidays: string[] }
    warningThresholdPercent: number
    escalation: { enabled: boolean; levels: { afterMinutes: number; notify: ('ASSIGNEE' | 'TEAM' | 'ADMINS')[] }[] }
    reminders: { pendingReplyHours: number | null; unassignedMinutes: number | null }
    low: SlaTarget
    medium: SlaTarget
    high: SlaTarget
    critical: SlaTarget
  }
  ai: {
    chatbotEnabled: boolean
    autoTriageEnabled: boolean
    resolutionSuggestionsEnabled: boolean
    autoReplyEnabled: boolean
    confidenceThreshold: number
  }
}

// ── Analytics ──
export interface RangeMeta {
  from: string
  to: string
  interval: 'day' | 'week' | 'month'
}
export interface RangeQuery {
  from?: string
  to?: string
  interval?: 'day' | 'week' | 'month'
}
export interface AnalyticsOverview {
  range: RangeMeta
  tickets: {
    total: number
    open: number
    inProgress: number
    pending: number
    reopened: number
    openTotal: number
    resolved: number
    criticalOpen: number
    breachedOpen: number
    unassigned: number
    createdInRange: number
    resolvedInRange: number
  }
  sla: {
    resolutionCompliancePercent: number | null
    firstResponseCompliancePercent: number | null
    avgResolutionMinutes: number | null
    avgFirstResponseMinutes: number | null
  }
}
export interface TrendPoint {
  bucket: string
  created: number
  resolved: number
  breached: number
}
export interface DistributionRow {
  key: string
  created: number
  open: number
  resolved: number
  avgResolutionMinutes: number | null
  slaCompliancePercent: number | null
}
export interface AgentPerformance {
  membershipId: string
  name: string
  role: Role
  status: string
  activeAssigned: number
  pending: number
  resolved: number
  slaCompliancePercent: number | null
  avgResolutionMinutes: number | null
  avgFirstResponseMinutes: number | null
  reopenedAfterResolve: number
}
export interface SlaReport {
  range: RangeMeta
  byPriority: { priority: TicketPriority; resolved: number; resolutionCompliancePercent: number | null; firstResponseCompliancePercent: number | null; avgResolutionMinutes: number | null }[]
  events: { firstResponseWarnings: number; firstResponseBreaches: number; resolutionWarnings: number; resolutionBreaches: number; escalations: number }
  openTickets: { breached: number; atRiskSoon: number; paused: number }
}
export interface AiUsageReport {
  range: RangeMeta
  totals: { requests: number; failures: number; tokens: number }
  byOperation: { operation: string; requests: number; failures: number; tokens: number; avgLatencyMs: number | null }[]
  trend: { bucket: string; requests: number; tokens: number }[]
  chatbot: {
    conversations: number
    resolvedByAi: number
    escalatedToTicket: number
    selfServiceRatePercent: number | null
    helpfulFeedback: number
    notHelpfulFeedback: number
    helpfulPercent: number | null
  }
  ticketAi: { kind: string; generated: number; accepted: number; overridden: number; dismissed: number; pending: number; acceptancePercent: number | null }[]
}
export interface MyStats {
  range: RangeMeta
  current: { assigned: number; open: number; inProgress: number; pending: number; breached: number; dueSoon: number }
  performance: { resolved: number; slaCompliancePercent: number | null; avgResolutionMinutes: number | null; avgFirstResponseMinutes: number | null; reopenedAfterResolve: number } | null
  trend: { bucket: string; resolved: number }[]
}
export interface TicketReportRow {
  id: string
  ticketNumber: string
  subject: string
  category: string
  priority: string
  status: string
  requester: string | null
  assignee: string | null
  team: string | null
  createdAt: string
  firstResponseAt: string | null
  resolvedAt: string | null
  resolutionMinutes: number | null
  firstResponseSlaMet: boolean | null
  resolutionSlaMet: boolean | null
  reopenCount: number
  escalationLevel: number
}

// ── Platform ──
export interface PlatformOverview {
  range: RangeMeta
  organizations: number
  activeOrganizations: number
  newOrganizations: number
  users: number
  activeUsers: number
  newUsers: number
  activeMemberships: number
  tickets: number
  ticketsInRange: number
  openTickets: number
  orgsWithTickets: number
  aiRequests: number
  aiTokens: number
  conversations: number
  publishedArticles: number
}
export interface PlatformTrendPoint {
  bucket: string
  tickets: number
  organizations: number
  users: number
  aiRequests: number
  aiTokens: number
}
export interface OrgActivity {
  id: string
  name: string
  slug: string
  isActive: boolean
  createdAt: string
  activeMembers: number
  ticketsInRange: number
  openTickets: number
  aiRequests: number
  aiTokens: number
  lastActivityAt: string | null
}
export interface PlatformOrganization extends Organization {
  isActive: boolean
  memberCount: number
}
export interface PlatformOrganizationDetail extends Organization {
  isActive: boolean
  owner: { id: string; email: string; firstName: string; lastName: string } | null
  counts: { members: number; teams: number }
  membershipsByRole: { role: Role; status: string; count: number }[]
}
export interface PlatformUser extends User {
  organizationCount: number
}
export interface SystemStatus {
  status: 'ok' | 'degraded'
  checkedAt: string
  process: { uptimeSeconds: number; node: string; rssMb: number; heapUsedMb: number; env: string }
  database: { ok: boolean; latencyMs: number | null }
  queues: { mode: string; redisConfigured: boolean }
  email: { smtpConfigured: boolean; pending: number; failed: number; sent24h: number; outboxBacklog: number }
  knowledgeBase: { indexing: { pending: number; failed: number } }
  sla: { breaches24h: number; escalations24h: number }
  ai: {
    chatProviders: { name: string; model: string }[]
    embeddingProvider: { name: string; model: string } | null
    lastHour: { requests: number; failures: number; p95LatencyMs: number | null }
  }
}
