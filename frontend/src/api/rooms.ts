import { request } from './client'
import type { HotelRoom, HotelRoomInput, Wrapped } from './types'

/** GET /hotels/{hotelId}/rooms — habitaciones configuradas en el hotel. */
export async function listHotelRooms(hotelId: number, signal?: AbortSignal): Promise<HotelRoom[]> {
  return (await request<Wrapped<HotelRoom[]>>(`/hotels/${hotelId}/rooms`, { signal })).data
}

/** POST /hotels/{hotelId}/rooms — agrega habitaciones. */
export async function createHotelRoom(hotelId: number, input: HotelRoomInput): Promise<HotelRoom> {
  return (await request<Wrapped<HotelRoom>>(`/hotels/${hotelId}/rooms`, { method: 'POST', body: input })).data
}

/** PUT /hotels/{hotelId}/rooms/{roomId} — edita un registro de habitaciones. */
export async function updateHotelRoom(hotelId: number, roomId: number, input: HotelRoomInput): Promise<HotelRoom> {
  return (await request<Wrapped<HotelRoom>>(`/hotels/${hotelId}/rooms/${roomId}`, { method: 'PUT', body: input })).data
}

/** DELETE /hotels/{hotelId}/rooms/{roomId} — elimina un registro de habitaciones. */
export function deleteHotelRoom(hotelId: number, roomId: number): Promise<void> {
  return request<void>(`/hotels/${hotelId}/rooms/${roomId}`, { method: 'DELETE' })
}
