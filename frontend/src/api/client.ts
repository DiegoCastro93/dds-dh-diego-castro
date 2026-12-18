/**
 * Cliente HTTP de la API. Es el único lugar de la app que llama a `fetch`.
 */

const BASE_URL = `${String(import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '')}/v1`

/** Errores de validación por campo, con la forma estándar de Laravel. */
export type ValidationErrors = Record<string, string[]>

const NETWORK_ERROR = 'No se pudo conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.'
const SERVER_ERROR = 'Ocurrió un error en el servidor. Inténtalo de nuevo en unos minutos.'
const NOT_FOUND = 'Recurso no encontrado.'

/** Error de la API: código HTTP, mensaje y errores por campo (422). */
export class ApiError extends Error {
  readonly status: number
  readonly errors: ValidationErrors

  constructor(status: number, message: string, errors: ValidationErrors = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.errors = errors
  }

  get isValidation(): boolean {
    return this.status === 422
  }

  get isNotFound(): boolean {
    return this.status === 404
  }
}

type QueryValue = string | number | null | undefined

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  body?: unknown
  query?: Record<string, QueryValue>
  signal?: AbortSignal
}

/** Arma la URL completa: base + ruta + query string (omite valores vacíos). */
export function buildUrl(path: string, query: Record<string, QueryValue> = {}): string {
  const params = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== null && value !== '') {
      params.set(key, String(value))
    }
  }

  const search = params.toString()

  return `${BASE_URL}${path}${search ? `?${search}` : ''}`
}

/**
 * Hace una petición JSON. Devuelve el cuerpo ya parseado (o `undefined` en 204)
 * y lanza `ApiError` si la respuesta no es exitosa o no hay conexión.
 */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, query, signal } = options
  const headers: Record<string, string> = { Accept: 'application/json' }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }

  let response: Response

  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw error
    }

    throw new ApiError(0, NETWORK_ERROR)
  }

  if (response.status === 204) {
    return undefined as T
  }

  const payload: unknown = await response.json().catch(() => null)

  if (!response.ok) {
    throw toApiError(response.status, payload)
  }

  return payload as T
}

function toApiError(status: number, payload: unknown): ApiError {
  // Los errores 5xx pueden traer detalles técnicos en inglés: se muestra un mensaje genérico.
  if (status >= 500) {
    return new ApiError(status, SERVER_ERROR)
  }

  const body = (payload ?? {}) as { message?: unknown; errors?: unknown }
  const fallback = status === 404 ? NOT_FOUND : SERVER_ERROR
  const message = typeof body.message === 'string' && body.message !== '' ? body.message : fallback
  const errors = body.errors && typeof body.errors === 'object' ? (body.errors as ValidationErrors) : {}

  return new ApiError(status, message, errors)
}
