import { request } from './client'
import type { Accommodation, City, RoomType, Wrapped } from './types'

/** GET /cities — ciudades ordenadas por nombre. */
export async function getCities(signal?: AbortSignal): Promise<City[]> {
  return (await request<Wrapped<City[]>>('/cities', { signal })).data
}

/** GET /room-types — tipos de habitación con sus acomodaciones permitidas. */
export async function getRoomTypes(signal?: AbortSignal): Promise<RoomType[]> {
  return (await request<Wrapped<RoomType[]>>('/room-types', { signal })).data
}

/** GET /accommodations — catálogo de acomodaciones. */
export async function getAccommodations(signal?: AbortSignal): Promise<Accommodation[]> {
  return (await request<Wrapped<Accommodation[]>>('/accommodations', { signal })).data
}
