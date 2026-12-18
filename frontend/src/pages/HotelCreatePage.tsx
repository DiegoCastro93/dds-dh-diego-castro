import { useNavigate } from 'react-router'
import type { HotelInput } from '@/api/types'
import { useToast } from '@/components/toast/ToastContext'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, LoadingState } from '@/components/ui/States'
import { HotelForm } from '@/features/hotels/HotelForm'
import { useCities } from '@/queries/catalogs'
import { useCreateHotel } from '@/queries/hotels'

/** Pantalla 2 (alta): registra un hotel y lleva a su detalle para configurar habitaciones. */
export function HotelCreatePage() {
  const navigate = useNavigate()
  const toast = useToast()
  const cities = useCities()
  const createHotel = useCreateHotel()

  const save = async (input: HotelInput) => {
    const hotel = await createHotel.mutateAsync(input)
    toast.success(`Hotel "${hotel.name}" creado.`)
    navigate(`/hoteles/${hotel.id}`)
  }

  return (
    <>
      <PageHeader
        title="Nuevo hotel"
        description="Registra los datos del hotel. Después podrás configurar sus habitaciones."
        back={{ to: '/hoteles', label: 'Hoteles' }}
      />

      {cities.isPending ? (
        <LoadingState />
      ) : cities.isError ? (
        <ErrorState message={cities.error.message} onRetry={() => void cities.refetch()} />
      ) : (
        <HotelForm cities={cities.data} submitLabel="Crear hotel" cancelTo="/hoteles" onSubmit={save} />
      )}
    </>
  )
}
