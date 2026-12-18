import { z } from 'zod'

/** Mismo formato que valida el backend (no se valida el dígito de verificación). */
export const NIT_PATTERN = /^\d{5,10}-\d$/

/** Límite superior que acepta el backend para habitaciones. */
export const MAX_ROOMS_LIMIT = 10_000

/**
 * Esquema del formulario de hotel.
 *
 * @param configuredRooms Habitaciones ya configuradas (al editar): el máximo
 *                        no puede quedar por debajo de ellas.
 */
export function hotelSchema(configuredRooms = 0) {
  const minRooms = Math.max(1, configuredRooms)

  return z.object({
    name: z
      .string()
      .transform((value) => value.replace(/\s+/g, ' ').trim())
      .pipe(z.string().min(1, 'El nombre es obligatorio.').max(150, 'El nombre no debe tener más de 150 caracteres.')),
    address: z
      .string()
      .trim()
      .min(1, 'La dirección es obligatoria.')
      .max(255, 'La dirección no debe tener más de 255 caracteres.'),
    city_id: z
      .string()
      .min(1, 'Selecciona una ciudad.')
      .transform((value) => Number(value)),
    nit: z
      .string()
      .trim()
      .min(1, { error: 'El NIT es obligatorio.', abort: true })
      .regex(NIT_PATTERN, 'El NIT debe tener entre 5 y 10 dígitos, un guion y un dígito de verificación (ej. 12345678-9).'),
    max_rooms: z
      .number({ error: 'Ingresa el número máximo de habitaciones.' })
      .int('El número máximo de habitaciones debe ser un número entero.')
      .min(
        minRooms,
        configuredRooms > 0
          ? `No puede ser menor que las ${configuredRooms} habitaciones ya configuradas.`
          : 'Debe haber al menos 1 habitación.',
      )
      .max(MAX_ROOMS_LIMIT, `No puede ser mayor que ${MAX_ROOMS_LIMIT.toLocaleString('es-CO')}.`),
  })
}

export type HotelFormValues = z.input<ReturnType<typeof hotelSchema>>

export type HotelFormOutput = z.output<ReturnType<typeof hotelSchema>>
