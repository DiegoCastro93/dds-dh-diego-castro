import type { Accommodation, City, Hotel, HotelDetail, HotelRoom, RoomType, RoomTypeSummary } from '@/api/types'

export const cities: City[] = [
  { id: 1, name: 'Barú' },
  { id: 2, name: 'Cartagena' },
  { id: 3, name: 'San Andrés' },
]

export const accommodation = {
  SINGLE: { id: 1, code: 'SINGLE', name: 'Sencilla' },
  DOUBLE: { id: 2, code: 'DOUBLE', name: 'Doble' },
  TRIPLE: { id: 3, code: 'TRIPLE', name: 'Triple' },
  QUADRUPLE: { id: 4, code: 'QUADRUPLE', name: 'Cuádruple' },
} satisfies Record<string, Accommodation>

/** Misma tabla de combinaciones que siembra el backend. */
export const roomTypes: RoomType[] = [
  { id: 1, code: 'STANDARD', name: 'Estándar', accommodations: [accommodation.SINGLE, accommodation.DOUBLE] },
  { id: 2, code: 'JUNIOR', name: 'Junior', accommodations: [accommodation.TRIPLE, accommodation.QUADRUPLE] },
  {
    id: 3,
    code: 'SUITE',
    name: 'Suite',
    accommodations: [accommodation.SINGLE, accommodation.DOUBLE, accommodation.TRIPLE],
  },
]

const TIMESTAMP = '2026-12-17T12:00:00+00:00'

/** Arma un registro de habitaciones por código de tipo y acomodación. */
export function makeRoom(
  id: number,
  hotelId: number,
  quantity: number,
  typeCode: RoomType['code'],
  accommodationCode: Accommodation['code'],
): HotelRoom {
  return {
    id,
    hotel_id: hotelId,
    quantity,
    room_type: toRoomTypeSummary(roomTypes.find((item) => item.code === typeCode)!),
    accommodation: accommodation[accommodationCode],
    created_at: TIMESTAMP,
    updated_at: TIMESTAMP,
  }
}

/** Tipo de habitación como aparece dentro de un registro (sin sus acomodaciones). */
export function toRoomTypeSummary({ id, code, name }: RoomType): RoomTypeSummary {
  return { id, code, name }
}

/** Hotel como aparece en el listado (sin sus habitaciones). */
export function toListItem(hotel: HotelDetail): Hotel {
  return {
    id: hotel.id,
    name: hotel.name,
    address: hotel.address,
    nit: hotel.nit,
    max_rooms: hotel.max_rooms,
    rooms_configured: hotel.rooms_configured,
    rooms_available: hotel.rooms_available,
    city: hotel.city,
    created_at: hotel.created_at,
    updated_at: hotel.updated_at,
  }
}

/** Hotel con totales calculados a partir de sus habitaciones. */
export function makeHotel(overrides: Partial<Omit<HotelDetail, 'rooms_configured' | 'rooms_available'>> = {}): HotelDetail {
  const hotel = {
    id: 1,
    name: 'DECAMERON CARTAGENA',
    address: 'CALLE 23 58-25',
    nit: '12345678-9',
    max_rooms: 42,
    city: cities[1],
    rooms: [],
    created_at: TIMESTAMP,
    updated_at: TIMESTAMP,
    ...overrides,
  }

  return withTotals(hotel)
}

/** Recalcula `rooms_configured` y `rooms_available`, como hace el backend. */
export function withTotals(hotel: Omit<HotelDetail, 'rooms_configured' | 'rooms_available'>): HotelDetail {
  const configured = hotel.rooms.reduce((sum, room) => sum + room.quantity, 0)

  return { ...hotel, rooms_configured: configured, rooms_available: Math.max(0, hotel.max_rooms - configured) }
}

/** Hotel de ejemplo (DECAMERON CARTAGENA): 42 de 42 configuradas. */
export function exampleHotel(): HotelDetail {
  return makeHotel({
    rooms: [makeRoom(1, 1, 25, 'STANDARD', 'SINGLE'), makeRoom(2, 1, 12, 'JUNIOR', 'TRIPLE'), makeRoom(3, 1, 5, 'STANDARD', 'DOUBLE')],
  })
}
