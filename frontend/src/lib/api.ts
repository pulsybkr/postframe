import type { ProjectDraft, ProjectFormat } from './projects'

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
  if (init.body && !(init.body instanceof FormData)) headers.set('Content-Type', 'application/json')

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

type ApiProject = {
  id: string
  name: string
  format: ProjectFormat
  background_color: string | null
  content: Record<string, unknown>
  image: {
    filename: string
    url: string
  } | null
  rendered_image: {
    filename: string
    url: string
  } | null
}

function projectPayload(project: Omit<ProjectDraft, 'id'>) {
  const data = new FormData()
  data.set('project[name]', project.name)
  data.set('project[format][id]', project.format.id)
  data.set('project[format][label]', project.format.label)
  data.set('project[format][description]', project.format.description)
  data.set('project[format][width]', String(project.format.width))
  data.set('project[format][height]', String(project.format.height))
  if (project.background) data.set('project[background_color]', project.background)
  if (project.content) data.set('project[content_json]', JSON.stringify(project.content))
  if (project.image?.file) data.set('project[image]', project.image.file)
  if (project.renderedImage) data.set('project[rendered_image]', project.renderedImage)
  return data
}

function projectFromApi(project: ApiProject): ProjectDraft {
  return {
    id: String(project.id),
    name: project.name,
    format: project.format,
    background: project.background_color ?? undefined,
    content: project.content,
    image: project.image ? { name: project.image.filename, url: project.image.url } : undefined,
    renderedImageUrl: project.rendered_image?.url,
  }
}

export async function getProjects(): Promise<ProjectDraft[]> {
  const payload = await request<{ projects: ApiProject[] }>('/api/v1/projects')
  return payload.projects.map(projectFromApi)
}

export async function getProject(id: string): Promise<ProjectDraft> {
  const payload = await request<{ project: ApiProject }>(`/api/v1/projects/${id}`)
  return projectFromApi(payload.project)
}

export async function createProject(project: Omit<ProjectDraft, 'id'>): Promise<ProjectDraft> {
  const payload = await request<{ project: ApiProject }>('/api/v1/projects', {
    method: 'POST',
    body: projectPayload(project),
  })
  return projectFromApi(payload.project)
}

export async function updateProject(project: ProjectDraft): Promise<ProjectDraft> {
  const payload = await request<{ project: ApiProject }>(`/api/v1/projects/${project.id}`, {
    method: 'PATCH',
    body: projectPayload(project),
  })
  return projectFromApi(payload.project)
}

export function deleteProject(id: string): Promise<void> {
  return request<void>(`/api/v1/projects/${id}`, { method: 'DELETE' })
}
