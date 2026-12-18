/**
 * Tipos de la API REST (`/api/v1`), espejo de los API Resources del backend.
 */

export type RoomTypeCode = 'STANDARD' | 'JUNIOR' | 'SUITE'

export type AccommodationCode = 'SINGLE' | 'DOUBLE' | 'TRIPLE' | 'QUADRUPLE'

export interface City {
  id: number
  name: string
}

export interface Accommodation {
  id: number
  code: AccommodationCode
  name: string
}

export interface RoomTypeSummary {
  id: number
  code: RoomTypeCode
  name: string
}

/** Tipo de habitación con sus acomodaciones permitidas (`GET /room-types`). */
export interface RoomType extends RoomTypeSummary {
  accommodations: Accommodation[]
}

export interface HotelRoom {
  id: number
  hotel_id: number
  quantity: number
  room_type: RoomTypeSummary
  accommodation: Accommodation
  created_at: string | null
  updated_at: string | null
}

/** Hotel tal como aparece en el listado. */
export interface Hotel {
  id: number
  name: string
  address: string
  nit: string
  max_rooms: number
  rooms_configured: number
  rooms_available: number
  city: City
  created_at: string | null
  updated_at: string | null
}

/** Detalle del hotel: incluye sus habitaciones. */
export interface HotelDetail extends Hotel {
  rooms: HotelRoom[]
}

export interface PaginationMeta {
  current_page: number
  from: number | null
  last_page: number
  per_page: number
  to: number | null
  total: number
}

export interface Paginated<T> {
  data: T[]
  meta: PaginationMeta
}

/** Respuesta de un recurso individual. */
export interface Wrapped<T> {
  data: T
}

export interface HotelInput {
  name: string
  address: string
  city_id: number
  nit: string
  max_rooms: number
}

export interface HotelRoomInput {
  quantity: number
  room_type_id: number
  accommodation_id: number
}

export interface HotelListParams {
  search?: string
  page?: number
  perPage?: number
}
