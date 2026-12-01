export interface AuthUser {
  id: number
  email: string
  first_name: string
  last_name: string
  phone_number: string
  role: 'citizen' | 'organisation' | 'field_verifier' | 'administrator'
}

export interface ProfileInput {
  first_name: string
  last_name: string
  phone_number: string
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
const authUrl = `${apiBaseUrl}/v1/auth`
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

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET'
  const headers = new Headers({ Accept: 'application/json' })
  const isUnsafeMethod = !['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method.toUpperCase())

  if (options.body !== undefined) headers.set('Content-Type', 'application/json')
  if (isUnsafeMethod) {
    if (!csrfToken) await refreshCsrfToken()
    if (!csrfToken) throw new Error('A CSRF token is required for this request.')
    headers.set('X-CSRFToken', csrfToken)
  }

  const response = await fetch(`${authUrl}/${path}`, {
    method,
    credentials: 'include',
    headers,
    body: options.body === undefined ? undefined : JSON.stringify(options.body),
  })
  const body = await readResponse(response)
  if (!response.ok) {
    const errorBody = response.headers.get('content-type')?.includes('application/json')
      ? body
      : response.statusText
    throw new ApiError(response.status, errorBody)
  }
  return body as T
}

export async function signIn(email: string, password: string): Promise<AuthUser> {
  const user = await request<AuthUser>('login/', {
    method: 'POST',
    body: { email, password },
  })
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
  return request<AuthUser>('register/', { method: 'POST', body: input })
}

export function getCurrentUser(): Promise<AuthUser> {
  return request<AuthUser>('me/')
}

export function updateProfile(input: ProfileInput): Promise<AuthUser> {
  return request<AuthUser>('me/', { method: 'PATCH', body: input })
}

export function signOut(): Promise<void> {
  return request<void>('logout/', { method: 'POST' })
}

export function requestPasswordReset(email: string): Promise<{ detail: string }> {
  return request<{ detail: string }>('password-reset/', {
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
  return request<{ detail: string }>('password-reset/confirm/', {
    method: 'POST',
    body: input,
  })
}

export function formatApiError(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'The request could not be completed. Please try again.'
}
