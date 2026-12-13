export interface AuthUser {
  id: number
  email: string
  first_name: string
  last_name: string
  phone_number: string
  role: 'citizen' | 'organisation' | 'administrator'
  must_change_password: boolean
}

export interface ProfileInput {
  first_name: string
  last_name: string
  phone_number: string
}

export interface InfrastructureCategory {
  id: number
  name: string
  description: string
}

export interface CountyOption {
  id: number
  code: string
  name: string
}

export interface SubCountyOption {
  id: number
  name: string
}

export interface WardOption {
  id: number
  name: string
}

export interface CreatedInfrastructureReport {
  id: number
  reference: string
  category: number
  category_name: string
  ward: number | null
  ward_name: string | null
  status: string
  is_public: boolean
}

export type InfrastructureReportStatus =
  | 'submitted'
  | 'under_review'
  | 'verified'
  | 'referred'
  | 'resolved'
  | 'rejected'

export interface PublicInfrastructureReport {
  id: number
  reference: string
  category: number
  category_name: string
  ward: number | null
  ward_name: string | null
  subcounty_name: string | null
  county_name: string | null
  location_detail: string
  title: string
  description: string
  latitude: string | null
  longitude: string | null
  status: InfrastructureReportStatus
  submitted_at: string
}

export interface InfrastructureReportStatusHistory {
  previous_status: InfrastructureReportStatus | ''
  new_status: InfrastructureReportStatus
  note: string
  changed_at: string
}

export interface CitizenInfrastructureReport extends PublicInfrastructureReport {
  status_history: InfrastructureReportStatusHistory[]
}

export interface InfrastructureModerationReport extends PublicInfrastructureReport {
  is_public: boolean
  status_history: InfrastructureReportStatusHistory[]
  allowed_transitions: InfrastructureReportStatus[]
  publication_eligible: boolean
}

export interface InfrastructureReportStatusTransitionResult {
  id: number
  reference: string
  status: InfrastructureReportStatus
  history: InfrastructureReportStatusHistory & { changed_by: number }
}

export interface InfrastructureReportFilters {
  search?: string
  category?: string
  status?: string
  county?: string
  subcounty?: string
  ward?: string
}

export type OrganisationApplicationStatus = 'pending' | 'verified' | 'rejected'

export interface OrganisationApplicationInput {
  name: string
  registration_number: string
  description: string
  contact_email: string
  contact_phone: string
  website: string
  county: number | null
}

export interface OrganisationApplication extends OrganisationApplicationInput {
  id: number
  county_name: string | null
  status: OrganisationApplicationStatus
  review_note: string
  submitted_at: string
  reviewed_at: string | null
}

export interface OrganisationReviewApplication extends OrganisationApplication {
  applicant_email: string
}

export interface PublicOrganisation {
  id: number
  name: string
  description: string
  website: string
  county_name: string | null
}

export type CampaignStatus = 'draft' | 'pending' | 'approved' | 'rejected'

export interface CampaignCategory {
  id: number
  name: string
  description: string
}

export interface CampaignInput {
  title: string
  summary: string
  description: string
  category: number
  county: number | null
  target_amount: string | null
  non_cash_needs: string
}

export interface Campaign extends CampaignInput {
  id: number
  category_name: string
  county_name: string | null
  status: CampaignStatus
  review_note: string
  created_at: string
  updated_at: string
  submitted_at: string | null
  reviewed_at: string | null
}

export interface CampaignReviewItem extends Campaign {
  organisation_email: string
}

export interface PublicCampaign {
  id: number
  title: string
  summary: string
  description: string
  category_name: string
  county_name: string | null
  organisation_name: string
  organisation_website: string
  target_amount: string | null
  non_cash_needs: string
  fulfilled_monetary_amount: string
  fulfilled_contribution_count: number
  created_at: string
  updated_at: string
}

export type ContributionType = 'monetary' | 'goods' | 'services' | 'volunteer'

export type ContributionStatus =
  | 'pending'
  | 'accepted'
  | 'fulfilled'
  | 'declined'
  | 'withdrawn'

export interface ContributionInput {
  contribution_type: ContributionType
  amount: string | null
  description: string
}

export interface CitizenContribution extends ContributionInput {
  id: number
  campaign_id: number
  campaign_title: string
  organisation_name: string
  campaign_is_public: boolean
  organisation_email: string | null
  status: ContributionStatus
  created_at: string
  updated_at: string
  accepted_at: string | null
  fulfilled_at: string | null
}

export interface OrganisationContribution extends CitizenContribution {
  contributor_name: string
  contributor_email: string | null
}

export type AssistantTask = 'guidance' | 'report_draft' | 'campaign_draft'
export type AssistantLanguage = 'en' | 'sw'

export interface AssistantInput {
  task: AssistantTask
  language: AssistantLanguage
  message: string
}

export interface AssistantResponse {
  response: string
  task: AssistantTask
  language: AssistantLanguage
}

export type NotificationKind =
  | 'report_status'
  | 'organisation_review'
  | 'campaign_review'
  | 'contribution_status'

export interface UserNotification {
  id: number
  kind: NotificationKind
  title: string
  message: string
  target_url: string
  created_at: string
  read_at: string | null
}

export interface AuditEvent {
  id: number
  actor_email: string
  action: string
  entity_type: 'report' | 'organisation_application' | 'campaign' | 'contribution'
  entity_id: number
  summary: string
  details: Record<string, string | number | boolean>
  created_at: string
}

interface ApiErrorBody {
  detail?: string
  [key: string]: unknown
}

interface RequestOptions {
  method?: string
  body?: unknown
}

const apiBaseUrl = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '')
const apiUrl = `${apiBaseUrl}/v1`
const authUrl = `${apiUrl}/auth`
const organisationsUrl = `${apiUrl}/organisations`
const campaignsUrl = `${apiUrl}/campaigns`
const contributionsUrl = `${apiUrl}/contributions`
const assistantUrl = `${apiUrl}/assistant`
const activityUrl = `${apiUrl}/activity`
let csrfToken: string | null = null

export class ApiError extends Error {
  readonly status: number
  readonly body: unknown

  constructor(
    status: number,
    body: unknown,
  ) {
    super(formatApiErrorBody(body))
    this.status = status
    this.body = body
    this.name = 'ApiError'
  }
}

function formatApiErrorBody(body: unknown): string {
  if (typeof body === 'string') return body
  if (!body || typeof body !== 'object') return 'The request could not be completed.'

  const record = body as ApiErrorBody
  if (typeof record.detail === 'string') return record.detail

  const messages = Object.values(record).flatMap((value) => {
    if (typeof value === 'string') return [value]
    if (Array.isArray(value)) return value.filter((item): item is string => typeof item === 'string')
    return []
  })
  return messages.length > 0 ? messages.join(' ') : 'Please check the information and try again.'
}

async function readResponse(response: Response): Promise<unknown> {
  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') ?? ''
  if (contentType.includes('application/json')) return response.json()
  return response.text()
}

export async function refreshCsrfToken(): Promise<void> {
  const response = await fetch(`${authUrl}/csrf/`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  })
  const body = await readResponse(response) as { csrfToken?: string } | null
  if (!response.ok) throw new ApiError(response.status, body)
  if (!body?.csrfToken) throw new Error('The server did not provide a CSRF token.')
  csrfToken = body.csrfToken
}

async function request<T>(
  baseUrl: string,
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const method = options.method ?? 'GET'
  const headers = new Headers({ Accept: 'application/json' })
  const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method.toUpperCase())

  let body: BodyInit | undefined
  if (options.body instanceof FormData) {
    body = options.body
  } else if (options.body !== undefined) {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(options.body)
  }
  if (isUnsafeMethod) {
    if (!csrfToken) await refreshCsrfToken()
    if (!csrfToken) throw new Error('A CSRF token is required for this request.')
    headers.set('X-CSRFToken', csrfToken)
  }

  const response = await fetch(`${baseUrl}/${path}`, {
    method,
    credentials: 'include',
    headers,
    body,
  })
  const responseBody = await readResponse(response)
  if (!response.ok) {
    const errorBody = response.headers.get('content-type')?.includes('application/json')
      ? responseBody
      : response.statusText
    throw new ApiError(response.status, errorBody)
  }
  return responseBody as T
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const user = await request<AuthUser>(authUrl, 'login/', {
    method: 'POST',
    body: { email, password },
  })
  await refreshCsrfToken()
  return user
}

export interface ChangePasswordInput {
  current_password: string
  new_password: string
  new_password_confirm: string
}

export async function changePassword(input: ChangePasswordInput): Promise<AuthUser> {
  const user = await request<AuthUser>(authUrl, 'change-password/', {
    method: 'POST',
    body: input,
  })
  // Django rotates the CSRF token when the session hash changes.
  await refreshCsrfToken()
  return user
}

export function registerCitizen(input: {
  email: string
  first_name: string
  last_name: string
  phone_number: string
  password: string
  password_confirm: string
}): Promise<AuthUser> {
  return request<AuthUser>(authUrl, 'register/', { method: 'POST', body: input })
}

export function getCurrentUser(): Promise<AuthUser> {
  return request<AuthUser>(authUrl, 'me/')
}

export function updateProfile(input: ProfileInput): Promise<AuthUser> {
  return request<AuthUser>(authUrl, 'me/', { method: 'PATCH', body: input })
}

export function signOut(): Promise<void> {
  return request<void>(authUrl, 'logout/', { method: 'POST' })
}

export function requestPasswordReset(email: string): Promise<{ detail: string }> {
  return request<{ detail: string }>(authUrl, 'password-reset/', {
    method: 'POST',
    body: { email },
  })
}

export function confirmPasswordReset(input: {
  uid: string
  token: string
  password: string
  password_confirm: string
}): Promise<{ detail: string }> {
  return request<{ detail: string }>(authUrl, 'password-reset/confirm/', {
    method: 'POST',
    body: input,
  })
}

export function getInfrastructureCategories(): Promise<InfrastructureCategory[]> {
  return request<InfrastructureCategory[]>(apiUrl, 'infrastructure/categories/')
}

export function getCounties(): Promise<CountyOption[]> {
  return request<CountyOption[]>(apiUrl, 'infrastructure/counties/')
}

export function getSubCounties(countyId: number): Promise<SubCountyOption[]> {
  return request<SubCountyOption[]>(apiUrl, `infrastructure/counties/${countyId}/subcounties/`)
}

export function getWards(subcountyId: number): Promise<WardOption[]> {
  return request<WardOption[]>(apiUrl, `infrastructure/subcounties/${subcountyId}/wards/`)
}

export function getPublicInfrastructureReports(
  filters: InfrastructureReportFilters = {},
): Promise<PublicInfrastructureReport[]> {
  const searchParams = new URLSearchParams()
  Object.entries(filters).forEach(([key, value]) => {
    if (value?.trim()) searchParams.set(key, value.trim())
  })
  const query = searchParams.toString()
  return request<PublicInfrastructureReport[]>(
    apiUrl,
    `infrastructure/reports/${query ? `?${query}` : ''}`,
  )
}

export function getPublicInfrastructureReport(reportId: number): Promise<PublicInfrastructureReport> {
  return request<PublicInfrastructureReport>(apiUrl, `infrastructure/reports/${reportId}/`)
}

export function getCitizenInfrastructureReports(): Promise<CitizenInfrastructureReport[]> {
  return request<CitizenInfrastructureReport[]>(apiUrl, 'infrastructure/my-reports/')
}

export function getInfrastructureModerationReports(): Promise<InfrastructureModerationReport[]> {
  return request<InfrastructureModerationReport[]>(apiUrl, 'infrastructure/moderation/reports/')
}

export function transitionInfrastructureReportStatus(
  reportId: number,
  status: InfrastructureReportStatus,
  note?: string,
): Promise<InfrastructureReportStatusTransitionResult> {
  return request<InfrastructureReportStatusTransitionResult>(
    apiUrl,
    `infrastructure/reports/${reportId}/status/`,
    {
      method: 'PATCH',
      body: note ? { status, note } : { status },
    },
  )
}

export function publishInfrastructureReport(
  reportId: number,
  isPublic: boolean,
): Promise<{ id: number; reference: string; is_public: boolean }> {
  return request<{ id: number; reference: string; is_public: boolean }>(
    apiUrl,
    `infrastructure/reports/${reportId}/publication/`,
    {
      method: 'PATCH',
      body: { is_public: isPublic },
    },
  )
}

export function submitInfrastructureReport(formData: FormData): Promise<CreatedInfrastructureReport> {
  return request<CreatedInfrastructureReport>(apiUrl, 'infrastructure/reports/', {
    method: 'POST',
    body: formData,
  })
}

export function getOrganisationApplication(): Promise<{
  application: OrganisationApplication | null
}> {
  return request<{ application: OrganisationApplication | null }>(
    organisationsUrl,
    'application/',
  )
}

export function createOrganisationApplication(
  input: OrganisationApplicationInput,
): Promise<OrganisationApplication> {
  return request<OrganisationApplication>(organisationsUrl, 'application/', {
    method: 'POST',
    body: input,
  })
}

export function updateOrganisationApplication(
  input: OrganisationApplicationInput,
): Promise<OrganisationApplication> {
  return request<OrganisationApplication>(organisationsUrl, 'application/', {
    method: 'PATCH',
    body: input,
  })
}

export function getOrganisationReviewQueue(): Promise<OrganisationReviewApplication[]> {
  return request<OrganisationReviewApplication[]>(organisationsUrl, 'applications/')
}

export function reviewOrganisationApplication(
  profileId: number,
  decision: 'verified' | 'rejected',
  reviewNote: string,
): Promise<OrganisationReviewApplication> {
  return request<OrganisationReviewApplication>(
    organisationsUrl,
    `applications/${profileId}/review/`,
    {
      method: 'PATCH',
      body: { status: decision, review_note: reviewNote },
    },
  )
}

export function getVerifiedOrganisations(): Promise<PublicOrganisation[]> {
  return request<PublicOrganisation[]>(organisationsUrl, '')
}

export function getCampaignCategories(): Promise<CampaignCategory[]> {
  return request<CampaignCategory[]>(campaignsUrl, 'categories/')
}

export function getMyCampaigns(): Promise<Campaign[]> {
  return request<Campaign[]>(campaignsUrl, 'mine/')
}

export function createCampaign(input: CampaignInput): Promise<Campaign> {
  return request<Campaign>(campaignsUrl, 'mine/', {
    method: 'POST',
    body: input,
  })
}

export function updateCampaign(campaignId: number, input: CampaignInput): Promise<Campaign> {
  return request<Campaign>(campaignsUrl, `mine/${campaignId}/`, {
    method: 'PATCH',
    body: input,
  })
}

export function submitCampaign(campaignId: number): Promise<Campaign> {
  return request<Campaign>(campaignsUrl, `mine/${campaignId}/submit/`, {
    method: 'POST',
  })
}

export function getCampaignReviewQueue(): Promise<CampaignReviewItem[]> {
  return request<CampaignReviewItem[]>(campaignsUrl, 'review/')
}

export function reviewCampaign(
  campaignId: number,
  decision: 'approved' | 'rejected',
  reviewNote: string,
): Promise<CampaignReviewItem> {
  return request<CampaignReviewItem>(
    campaignsUrl,
    `review/${campaignId}/`,
    {
      method: 'PATCH',
      body: { status: decision, review_note: reviewNote },
    },
  )
}

export function getPublicCampaigns(): Promise<PublicCampaign[]> {
  return request<PublicCampaign[]>(campaignsUrl, '')
}

export function getPublicCampaign(campaignId: number): Promise<PublicCampaign> {
  return request<PublicCampaign>(campaignsUrl, `${campaignId}/`)
}

export function createCampaignContribution(
  campaignId: number,
  input: ContributionInput,
): Promise<CitizenContribution> {
  return request<CitizenContribution>(
    contributionsUrl,
    `campaigns/${campaignId}/`,
    { method: 'POST', body: input },
  )
}

export function getMyContributions(): Promise<CitizenContribution[]> {
  return request<CitizenContribution[]>(contributionsUrl, 'mine/')
}

export function withdrawContribution(contributionId: number): Promise<CitizenContribution> {
  return request<CitizenContribution>(
    contributionsUrl,
    `mine/${contributionId}/withdraw/`,
    { method: 'POST' },
  )
}

export function getOrganisationContributions(): Promise<OrganisationContribution[]> {
  return request<OrganisationContribution[]>(contributionsUrl, 'organisation/')
}

export function updateOrganisationContributionStatus(
  contributionId: number,
  status: 'accepted' | 'declined' | 'fulfilled',
): Promise<OrganisationContribution> {
  return request<OrganisationContribution>(
    contributionsUrl,
    `organisation/${contributionId}/status/`,
    { method: 'PATCH', body: { status } },
  )
}

export function sendAssistantMessage(
  input: AssistantInput,
): Promise<AssistantResponse> {
  return request<AssistantResponse>(assistantUrl, 'chat/', {
    method: 'POST',
    body: input,
  })
}

export function getMyNotifications(): Promise<UserNotification[]> {
  return request<UserNotification[]>(activityUrl, 'notifications/')
}

export function markNotificationRead(notificationId: number): Promise<UserNotification> {
  return request<UserNotification>(
    activityUrl,
    `notifications/${notificationId}/read/`,
    { method: 'PATCH' },
  )
}

export function getAuditEvents(): Promise<AuditEvent[]> {
  return request<AuditEvent[]>(activityUrl, 'audit-events/')
}

export function formatApiError(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'The request could not be completed. Please try again.'
}
