import { useQuery } from '@tanstack/react-query'
import { getCities, getRoomTypes } from '@/api/catalogs'
import { queryKeys } from './keys'

// Los catálogos solo cambian con seeders: se piden una vez por sesión.
const catalogOptions = { staleTime: Infinity, gcTime: Infinity } as const

export function useCities() {
  return useQuery({ queryKey: queryKeys.cities, queryFn: ({ signal }) => getCities(signal), ...catalogOptions })
}

export function useRoomTypes() {
  return useQuery({ queryKey: queryKeys.roomTypes, queryFn: ({ signal }) => getRoomTypes(signal), ...catalogOptions })
}

