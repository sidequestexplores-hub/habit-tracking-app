import { supabase } from './supabase'

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL

function resolveApiUrl(path: string) {
  if (!apiBaseUrl) {
    throw new Error('API is not configured. Set VITE_API_BASE_URL in .env.local.')
  }
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/|\\\\)/i.test(path)) {
    throw new Error('API requests must use a relative path.')
  }

  const baseUrl = new URL(apiBaseUrl)
  if (!['http:', 'https:'].includes(baseUrl.protocol) || baseUrl.search || baseUrl.hash) {
    throw new Error('VITE_API_BASE_URL must be an HTTP(S) base URL without a query or fragment.')
  }

  const basePath = baseUrl.pathname.replace(/\/+$/, '')
  const requestUrl = new URL(path.replace(/^\/+/, ''), `${baseUrl.origin}${basePath}/`)
  if (
    requestUrl.origin !== baseUrl.origin ||
    (basePath && requestUrl.pathname !== basePath && !requestUrl.pathname.startsWith(`${basePath}/`))
  ) {
    throw new Error('API request URL must match the configured API host.')
  }

  return requestUrl
}

export async function apiFetch(path: string, init: RequestInit = {}) {
  if (!supabase) {
    throw new Error('Supabase is not configured.')
  }

  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const accessToken = data.session?.access_token
  if (!accessToken) {
    throw new Error('You must be signed in to make this API request.')
  }

  const headers = new Headers(init.headers)
  headers.set('Authorization', `Bearer ${accessToken}`)

  return fetch(resolveApiUrl(path), { ...init, headers })
}

export async function apiRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await apiFetch(path, init)
  if (!response.ok) {
    const detail = await response.text()
    throw new Error(detail || `API request failed with status ${response.status}.`)
  }
  if (response.status === 204) return undefined as T
  return await response.json() as T
}
