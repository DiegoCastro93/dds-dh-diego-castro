import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import type { HotelInput } from '@/api/types'
import { useToast } from '@/components/toast/ToastContext'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, LoadingState } from '@/components/ui/States'
import { HotelForm } from '@/features/hotels/HotelForm'
import { useHotelId } from '@/hooks/useHotelId'
import { useCities } from '@/queries/catalogs'
import { useHotel, useUpdateHotel } from '@/queries/hotels'
import { HotelNotFound } from './NotFoundPage'

/** Pantalla 2 (edición): el máximo no puede bajar de las habitaciones ya configuradas. */
export function HotelEditPage() {
  const id = useHotelId()

  return id === null ? <HotelNotFound /> : <HotelEdit id={id} />
}

function HotelEdit({ id }: { id: number }) {
  const navigate = useNavigate()
  const toast = useToast()
  const hotel = useHotel(id)
  const cities = useCities()
  const updateHotel = useUpdateHotel(id)

  if (hotel.error instanceof ApiError && hotel.error.isNotFound) {
    return <HotelNotFound />
  }

  const save = async (input: HotelInput) => {
    const updated = await updateHotel.mutateAsync(input)
    toast.success(`Hotel "${updated.name}" actualizado.`)
    navigate(`/hoteles/${id}`)
  }

  return (
    <>
      <PageHeader
        title={hotel.data ? `Editar ${hotel.data.name}` : 'Editar hotel'}
        back={{ to: `/hoteles/${id}`, label: 'Volver al detalle' }}
      />

      {hotel.isPending || cities.isPending ? (
        <LoadingState />
      ) : hotel.isError || cities.isError ? (
        <ErrorState
          message={(hotel.error ?? cities.error)?.message ?? ''}
          onRetry={() => void Promise.all([hotel.refetch(), cities.refetch()])}
        />
      ) : (
        <HotelForm
          key={hotel.data.updated_at}
          cities={cities.data}
          hotel={hotel.data}
          submitLabel="Guardar cambios"
          cancelTo={`/hoteles/${id}`}
          onSubmit={save}
        />
      )}
    </>
  )
}
