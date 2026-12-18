import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { ApiError } from '@/api/client'

/**
 * Muestra bajo cada campo los errores 422 del backend.
 *
 * Devuelve el mensaje que no corresponde a ningún campo del formulario
 * (o el de un error que no es de validación) para mostrarlo como alerta;
 * null si todos los errores quedaron asignados a un campo.
 */
export function applyServerErrors<T extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<T>,
  fields: readonly Path<T>[],
): string | null {
  if (!(error instanceof ApiError)) {
    return 'Ocurrió un error inesperado. Inténtalo de nuevo.'
  }

  if (!error.isValidation) {
    return error.message
  }

  const unassigned: string[] = []
  let focused = false

  for (const [field, messages] of Object.entries(error.errors)) {
    const message = messages[0] ?? error.message

    if ((fields as readonly string[]).includes(field)) {
      setError(field as Path<T>, { type: 'server', message }, { shouldFocus: !focused })
      focused = true
    } else {
      unassigned.push(message)
    }
  }

  if (unassigned.length > 0) {
    return unassigned.join(' ')
  }

  return focused ? null : error.message
}
