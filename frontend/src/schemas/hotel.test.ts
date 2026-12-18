import { describe, expect, it } from 'vitest'
import { hotelSchema } from './hotel'

const valid = { name: 'DECAMERON CARTAGENA', address: 'CALLE 23 58-25', city_id: '2', nit: '12345678-9', max_rooms: 42 }

describe('hotelSchema', () => {
  it('acepta el hotel de ejemplo, normaliza el nombre y convierte la ciudad a número', () => {
    expect(hotelSchema().parse({ ...valid, name: '  Decameron   Cartagena ' })).toEqual({
      ...valid,
      name: 'Decameron Cartagena',
      city_id: 2,
    })
  })

  it.each(['12345-6', '1234567890-1', '12345678-9'])('acepta el NIT %s (sin validar el dígito de verificación)', (nit) => {
    expect(hotelSchema().safeParse({ ...valid, nit }).success).toBe(true)
  })

  it.each(['1234-5', '12345678901-2', '123456789', '12345678-12', 'ABCDEFGH-1', '12.345.678-9'])(
    'rechaza el NIT %s',
    (nit) => {
      const result = hotelSchema().safeParse({ ...valid, nit })

      expect(result.success).toBe(false)
      expect(result.error?.issues[0]?.message).toMatch(/^El NIT debe tener entre 5 y 10 dígitos/)
    },
  )

  it('exige todos los campos con mensajes en español', () => {
    const result = hotelSchema().safeParse({ name: ' ', address: '', city_id: '', nit: '', max_rooms: Number.NaN })
    const messages = Object.fromEntries(result.error!.issues.map((issue) => [issue.path[0], issue.message]))

    expect(messages).toEqual({
      name: 'El nombre es obligatorio.',
      address: 'La dirección es obligatoria.',
      city_id: 'Selecciona una ciudad.',
      nit: 'El NIT es obligatorio.',
      max_rooms: 'Ingresa el número máximo de habitaciones.',
    })
  })

  it.each([0, -3, 2.5, 10_001])('rechaza %s como máximo de habitaciones', (maxRooms) => {
    expect(hotelSchema().safeParse({ ...valid, max_rooms: maxRooms }).success).toBe(false)
  })

  it('al editar, no deja bajar el máximo por debajo de las habitaciones configuradas', () => {
    const schema = hotelSchema(42)
    const result = schema.safeParse({ ...valid, max_rooms: 41 })

    expect(result.error?.issues[0]?.message).toBe('No puede ser menor que las 42 habitaciones ya configuradas.')
    expect(schema.safeParse({ ...valid, max_rooms: 42 }).success).toBe(true)
  })
})
