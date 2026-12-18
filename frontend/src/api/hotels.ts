import { request } from './client'
import type { Hotel, HotelDetail, HotelInput, HotelListParams, Paginated, Wrapped } from './types'

/** GET /hotels — listado paginado con búsqueda por nombre. */
export function listHotels(params: HotelListParams = {}, signal?: AbortSignal): Promise<Paginated<Hotel>> {
  return request<Paginated<Hotel>>('/hotels', {
    query: { search: params.search, page: params.page, per_page: params.perPage },
    signal,
  })
}

/** GET /hotels/{id} — detalle con habitaciones y total configurado. */
export async function getHotel(id: number, signal?: AbortSignal): Promise<HotelDetail> {
  return (await request<Wrapped<HotelDetail>>(`/hotels/${id}`, { signal })).data
}

/** POST /hotels — crea un hotel. */
export async function createHotel(input: HotelInput): Promise<HotelDetail> {
  return (await request<Wrapped<HotelDetail>>('/hotels', { method: 'POST', body: input })).data
}

/** PUT /hotels/{id} — edita un hotel. */
export async function updateHotel(id: number, input: HotelInput): Promise<HotelDetail> {
  return (await request<Wrapped<HotelDetail>>(`/hotels/${id}`, { method: 'PUT', body: input })).data
}

/** DELETE /hotels/{id} — elimina el hotel y sus habitaciones. */
export function deleteHotel(id: number): Promise<void> {
  return request<void>(`/hotels/${id}`, { method: 'DELETE' })
}
