import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import type { HotelDetail, HotelInput, HotelRoomInput } from '@/api/types'
import { accommodation, cities, exampleHotel, roomTypes, toListItem, toRoomTypeSummary, withTotals } from './fixtures'

export const API = 'http://api.test/api/v1'

/**
 * API simulada con estado en memoria: imita las respuestas y las reglas
 * principales del backend (422 por nombre repetido o capacidad superada).
 */
export const db = {
  hotels: [] as HotelDetail[],
  nextHotelId: 1,
  nextRoomId: 1,
}

/** Deja la "base de datos" con el hotel de ejemplo (42 de 42). */
export function resetDb(hotels: HotelDetail[] = [exampleHotel()]): void {
  db.hotels = structuredClone(hotels)
  db.nextHotelId = Math.max(0, ...db.hotels.map((hotel) => hotel.id)) + 1
  db.nextRoomId = Math.max(0, ...db.hotels.flatMap((hotel) => hotel.rooms.map((room) => room.id))) + 1
}

const notFound = () => HttpResponse.json({ message: 'Recurso no encontrado.' }, { status: 404 })

const invalid = (errors: Record<string, string[]>) =>
  HttpResponse.json({ message: Object.values(errors)[0][0], errors }, { status: 422 })

function findHotel(id: unknown): HotelDetail | undefined {
  return db.hotels.find((hotel) => hotel.id === Number(id))
}

function saveHotel(hotel: HotelDetail): HotelDetail {
  const updated = withTotals(hotel)
  db.hotels = db.hotels.map((item) => (item.id === updated.id ? updated : item))
  return updated
}

function nameTaken(name: string, exceptId?: number): boolean {
  return db.hotels.some((hotel) => hotel.id !== exceptId && hotel.name.toLowerCase() === name.trim().toLowerCase())
}

function buildRoom(hotelId: number, id: number, input: HotelRoomInput) {
  return {
    id,
    hotel_id: hotelId,
    quantity: input.quantity,
    room_type: toRoomTypeSummary(roomTypes.find((type) => type.id === input.room_type_id)!),
    accommodation: Object.values(accommodation).find((item) => item.id === input.accommodation_id)!,
    created_at: null,
    updated_at: null,
  }
}

export const handlers = [
  http.get(`${API}/cities`, () => HttpResponse.json({ data: cities })),
  http.get(`${API}/room-types`, () => HttpResponse.json({ data: roomTypes })),
  http.get(`${API}/accommodations`, () => HttpResponse.json({ data: Object.values(accommodation) })),

  http.get(`${API}/hotels`, ({ request }) => {
    const url = new URL(request.url)
    const search = (url.searchParams.get('search') ?? '').toLowerCase()
    const perPage = Number(url.searchParams.get('per_page') ?? 10)
    const page = Number(url.searchParams.get('page') ?? 1)
    const matches = db.hotels.filter((hotel) => hotel.name.toLowerCase().includes(search))
    const slice = matches.slice((page - 1) * perPage, page * perPage)

    return HttpResponse.json({
      data: slice.map(toListItem),
      meta: {
        current_page: page,
        from: slice.length ? (page - 1) * perPage + 1 : null,
        last_page: Math.max(1, Math.ceil(matches.length / perPage)),
        per_page: perPage,
        to: slice.length ? (page - 1) * perPage + slice.length : null,
        total: matches.length,
      },
    })
  }),

  http.get(`${API}/hotels/:id`, ({ params }) => {
    const hotel = findHotel(params.id)
    return hotel ? HttpResponse.json({ data: hotel }) : notFound()
  }),

  http.post(`${API}/hotels`, async ({ request }) => {
    const input = (await request.json()) as HotelInput

    if (nameTaken(input.name)) {
      return invalid({ name: ['Ya existe un hotel con ese nombre.'] })
    }

    const { city_id: cityId, ...data } = input
    const hotel = withTotals({
      ...data,
      id: db.nextHotelId++,
      city: cities.find((city) => city.id === cityId)!,
      rooms: [],
      created_at: null,
      updated_at: null,
    })
    db.hotels.push(hotel)

    return HttpResponse.json({ data: hotel }, { status: 201 })
  }),

  http.put(`${API}/hotels/:id`, async ({ params, request }) => {
    const hotel = findHotel(params.id)
    if (!hotel) return notFound()

    const input = (await request.json()) as HotelInput

    if (nameTaken(input.name, hotel.id)) {
      return invalid({ name: ['Ya existe un hotel con ese nombre.'] })
    }

    const { city_id: cityId, ...data } = input

    return HttpResponse.json({ data: saveHotel({ ...hotel, ...data, city: cities.find((city) => city.id === cityId)! }) })
  }),

  http.delete(`${API}/hotels/:id`, ({ params }) => {
    if (!findHotel(params.id)) return notFound()
    db.hotels = db.hotels.filter((hotel) => hotel.id !== Number(params.id))
    return new HttpResponse(null, { status: 204 })
  }),

  http.post(`${API}/hotels/:id/rooms`, async ({ params, request }) => {
    const hotel = findHotel(params.id)
    if (!hotel) return notFound()

    const input = (await request.json()) as HotelRoomInput

    if (input.quantity > hotel.rooms_available) {
      return invalid({ quantity: [`La cantidad supera el máximo del hotel: quedan ${hotel.rooms_available} disponibles.`] })
    }

    const room = buildRoom(hotel.id, db.nextRoomId++, input)
    saveHotel({ ...hotel, rooms: [...hotel.rooms, room] })

    return HttpResponse.json({ data: room }, { status: 201 })
  }),

  http.put(`${API}/hotels/:id/rooms/:roomId`, async ({ params, request }) => {
    const hotel = findHotel(params.id)
    const current = hotel?.rooms.find((room) => room.id === Number(params.roomId))
    if (!hotel || !current) return notFound()

    const input = (await request.json()) as HotelRoomInput

    if (input.quantity > hotel.rooms_available + current.quantity) {
      return invalid({ quantity: ['La cantidad supera el máximo del hotel.'] })
    }

    const room = buildRoom(hotel.id, current.id, input)
    saveHotel({ ...hotel, rooms: hotel.rooms.map((item) => (item.id === room.id ? room : item)) })

    return HttpResponse.json({ data: room })
  }),

  http.delete(`${API}/hotels/:id/rooms/:roomId`, ({ params }) => {
    const hotel = findHotel(params.id)
    if (!hotel?.rooms.some((room) => room.id === Number(params.roomId))) return notFound()
    saveHotel({ ...hotel, rooms: hotel.rooms.filter((room) => room.id !== Number(params.roomId)) })
    return new HttpResponse(null, { status: 204 })
  }),
]

export const server = setupServer(...handlers)
