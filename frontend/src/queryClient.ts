import { QueryClient } from '@tanstack/react-query'
import { ApiError } from '@/api/client'

/**
 * Cliente de TanStack Query. Solo reintenta errores de red o del servidor;
 * un 404 o un 422 no van a cambiar por reintentar.
 */
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          failureCount < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
      },
      mutations: { retry: false },
    },
  })
}
