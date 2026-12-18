import { z } from 'zod'
import type { RoomType } from '@/api/types'
import { allowedAccommodations } from '@/lib/rooms'
import { MAX_ROOMS_LIMIT } from './hotel'

interface RoomSchemaContext {
  /** Catálogo de tipos con sus acomodaciones permitidas. */
  roomTypes: RoomType[]
  /** Habitaciones que se pueden asignar (disponibles + las del registro editado). */
  available: number
}

/**
 * Esquema del formulario de habitaciones. Refleja las reglas del backend:
 * cantidad dentro de la capacidad y solo combinaciones permitidas.
 */
export function roomSchema({ roomTypes, available }: RoomSchemaContext) {
  const max = Math.min(available, MAX_ROOMS_LIMIT)

  return z
    .object({
      room_type_id: z.string().min(1, 'Selecciona un tipo de habitación.'),
      accommodation_id: z.string().min(1, 'Selecciona una acomodación.'),
      quantity: z
        .number({ error: 'Ingresa la cantidad.' })
        .int('La cantidad debe ser un número entero.')
        .min(1, 'La cantidad debe ser al menos 1.')
        .max(
          max,
          available > 0
            ? `Solo quedan ${available} habitaciones disponibles en el hotel.`
            : 'El hotel no tiene habitaciones disponibles.',
        ),
    })
    .refine(
      (values) =>
        // Si falta el tipo o la acomodación, ya lo reportan sus propios campos.
        values.room_type_id === '' ||
        values.accommodation_id === '' ||
        allowedAccommodations(roomTypes, Number(values.room_type_id)).some(
          (accommodation) => accommodation.id === Number(values.accommodation_id),
        ),
      { path: ['accommodation_id'], message: 'La acomodación no está permitida para ese tipo de habitación.' },
    )
    .transform((values) => ({
      quantity: values.quantity,
      room_type_id: Number(values.room_type_id),
      accommodation_id: Number(values.accommodation_id),
    }))
}

export type RoomFormValues = z.input<ReturnType<typeof roomSchema>>

export type RoomFormOutput = z.output<ReturnType<typeof roomSchema>>
