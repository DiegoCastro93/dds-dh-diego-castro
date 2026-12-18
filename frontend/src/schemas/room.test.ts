import { describe, expect, it } from 'vitest'
import { roomTypes } from '@/test/fixtures'
import { roomSchema } from './room'

// Ids de la tabla de fixtures: tipos 1 Estándar, 2 Junior, 3 Suite;
// acomodaciones 1 Sencilla, 2 Doble, 3 Triple, 4 Cuádruple.
const values = (roomType: number, accommodation: number, quantity: number) => ({
  room_type_id: String(roomType),
  accommodation_id: String(accommodation),
  quantity,
})

describe('roomSchema', () => {
  const schema = roomSchema({ roomTypes, available: 5 })

  it.each([
    ['Estándar', 'Sencilla', 1, 1],
    ['Estándar', 'Doble', 1, 2],
    ['Junior', 'Triple', 2, 3],
    ['Junior', 'Cuádruple', 2, 4],
    ['Suite', 'Sencilla', 3, 1],
    ['Suite', 'Doble', 3, 2],
    ['Suite', 'Triple', 3, 3],
  ])('acepta %s + %s', (_type, _accommodation, roomType, accommodation) => {
    expect(schema.parse(values(roomType, accommodation, 5))).toEqual({
      room_type_id: roomType,
      accommodation_id: accommodation,
      quantity: 5,
    })
  })

  it.each([
    ['Estándar', 'Triple', 1, 3],
    ['Estándar', 'Cuádruple', 1, 4],
    ['Junior', 'Sencilla', 2, 1],
    ['Junior', 'Doble', 2, 2],
    ['Suite', 'Cuádruple', 3, 4],
  ])('rechaza %s + %s', (_type, _accommodation, roomType, accommodation) => {
    const result = schema.safeParse(values(roomType, accommodation, 1))

    expect(result.error?.issues[0]).toMatchObject({
      path: ['accommodation_id'],
      message: 'La acomodación no está permitida para ese tipo de habitación.',
    })
  })

  it('no deja asignar más habitaciones de las disponibles', () => {
    const result = schema.safeParse(values(1, 1, 6))

    expect(result.error?.issues[0]).toMatchObject({
      path: ['quantity'],
      message: 'Solo quedan 5 habitaciones disponibles en el hotel.',
    })
  })

  it.each([
    [0, 'La cantidad debe ser al menos 1.'],
    [1.5, 'La cantidad debe ser un número entero.'],
    [Number.NaN, 'Ingresa la cantidad.'],
  ])('rechaza la cantidad %s', (quantity, message) => {
    expect(schema.safeParse(values(1, 1, quantity)).error?.issues[0]?.message).toBe(message)
  })

  it('exige tipo y acomodación', () => {
    const result = schema.safeParse({ room_type_id: '', accommodation_id: '', quantity: 1 })

    expect(result.error?.issues.map((issue) => issue.message)).toEqual([
      'Selecciona un tipo de habitación.',
      'Selecciona una acomodación.',
    ])
  })
})
