import { useParams } from 'react-router'

/** Id del hotel de la URL (`/hoteles/:id`), o null si no es un entero positivo. */
export function useHotelId(): number | null {
  const { id } = useParams()
  const value = Number(id)

  return Number.isInteger(value) && value > 0 ? value : null
}
