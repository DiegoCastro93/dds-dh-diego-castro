import { describe, expect, it } from 'vitest'
import { makeRoom, roomTypes } from '@/test/fixtures'
import { allowedAccommodations, assignableRooms, isCombinationTaken } from './rooms'

describe('allowedAccommodations', () => {
  it('filtra las acomodaciones según el tipo de habitación', () => {
    expect(allowedAccommodations(roomTypes, 2).map((item) => item.name)).toEqual(['Triple', 'Cuádruple'])
    expect(allowedAccommodations(roomTypes, 3).map((item) => item.name)).toEqual(['Sencilla', 'Doble', 'Triple'])
  })

  it('devuelve una lista vacía si no hay tipo elegido', () => {
    expect(allowedAccommodations(roomTypes, Number.NaN)).toEqual([])
  })
})

describe('assignableRooms', () => {
  it('al editar, suma las habitaciones del propio registro a las disponibles', () => {
    expect(assignableRooms({ rooms_available: 2 })).toBe(2)
    expect(assignableRooms({ rooms_available: 2 }, { quantity: 8 })).toBe(10)
  })
})

describe('isCombinationTaken', () => {
  const rooms = [makeRoom(1, 1, 25, 'STANDARD', 'SINGLE')]

  it('detecta una combinación ya configurada, salvo la del registro que se edita', () => {
    expect(isCombinationTaken(rooms, 1, 1)).toBe(true)
    expect(isCombinationTaken(rooms, 1, 1, 1)).toBe(false)
    expect(isCombinationTaken(rooms, 3, 1)).toBe(false)
  })
})
