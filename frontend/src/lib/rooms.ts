import type { Accommodation, HotelDetail, HotelRoom, RoomType } from '@/api/types'

/** Acomodaciones permitidas para un tipo de habitación (según el catálogo de la API). */
export function allowedAccommodations(roomTypes: RoomType[], roomTypeId: number): Accommodation[] {
  return roomTypes.find((type) => type.id === roomTypeId)?.accommodations ?? []
}

/**
 * Habitaciones que se pueden asignar en el formulario: las disponibles del hotel
 * más las del registro que se está editando (que se reemplazan).
 */
export function assignableRooms(hotel: Pick<HotelDetail, 'rooms_available'>, editing?: Pick<HotelRoom, 'quantity'> | null): number {
  return hotel.rooms_available + (editing?.quantity ?? 0)
}

/**
 * ¿Ya existe un registro con esa combinación tipo + acomodación en el hotel?
 * Se ignora el registro que se está editando.
 */
export function isCombinationTaken(
  rooms: HotelRoom[],
  roomTypeId: number,
  accommodationId: number,
  editingId?: number | null,
): boolean {
  return rooms.some(
    (room) => room.id !== editingId && room.room_type.id === roomTypeId && room.accommodation.id === accommodationId,
  )
}
