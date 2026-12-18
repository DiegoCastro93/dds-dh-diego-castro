import type { HotelListParams } from '@/api/types'

/** Claves de caché de TanStack Query, centralizadas. */
export const queryKeys = {
  cities: ['cities'] as const,
  roomTypes: ['room-types'] as const,
  accommodations: ['accommodations'] as const,
  /** Prefijo común: invalidarlo refresca listados y detalles. */
  hotels: ['hotels'] as const,
  hotelList: (params: HotelListParams) => ['hotels', 'list', params] as const,
  hotel: (id: number) => ['hotels', 'detail', id] as const,
}
