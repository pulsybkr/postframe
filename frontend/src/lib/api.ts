export type User = {
  id: number
  first_name: string
  email: string
}

type ErrorPayload = {
  error?: {
    code?: string
    message?: string
    fields?: Record<string, string[]>
  }
}

export class ApiError extends Error {
  code?: string
  fields: Record<string, string[]>

  constructor(message: string, fields: Record<string, string[]> = {}, code?: string) {
    super(message)
    this.name = 'ApiError'
    this.code = code
    this.fields = fields
  }
}

const apiBase = import.meta.env.DEV
  ? (import.meta.env.VITE_API_URL ?? 'http://localhost:3001').replace(/\/$/, '')
  : ''

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body) headers.set('Content-Type', 'application/json')

  let response: Response

  try {
    response = await fetch(`${apiBase}${path}`, {
      ...init,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new ApiError("Impossible de joindre l’application. Vérifiez votre connexion.")
  }

  if (!response.ok) {
    const payload = (await response.json().catch(() => ({}))) as ErrorPayload
    throw new ApiError(
      payload.error?.message ?? 'Une erreur inattendue est survenue.',
      payload.error?.fields,
      payload.error?.code,
    )
  }

  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

export async function getCurrentUser(): Promise<User | null> {
  try {
    const payload = await request<{ user: User }>('/api/v1/session')
    return payload.user
  } catch (error) {
    if (error instanceof ApiError && error.code === 'authentication_required') return null
    throw error
  }
}

export async function register(input: {
  firstName: string
  email: string
  password: string
}): Promise<User> {
  const payload = await request<{ user: User }>('/api/v1/registration', {
    method: 'POST',
    body: JSON.stringify({
      user: {
        first_name: input.firstName,
        email_address: input.email,
        password: input.password,
      },
    }),
  })

  return payload.user
}

export async function login(input: { email: string; password: string }): Promise<User> {
  const payload = await request<{ user: User }>('/api/v1/session', {
    method: 'POST',
    body: JSON.stringify({ email_address: input.email, password: input.password }),
  })

  return payload.user
}

export function logout(): Promise<void> {
  return request<void>('/api/v1/session', { method: 'DELETE' })
}
