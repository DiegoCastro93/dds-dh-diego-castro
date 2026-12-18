import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { ApiError } from '@/api/client'
import type { Hotel } from '@/api/types'
import { useToast } from '@/components/toast/ToastContext'
import { Alert } from '@/components/ui/Alert'
import { Button, LinkButton } from '@/components/ui/Button'
import { CapacityBar } from '@/components/ui/CapacityBar'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { Pagination } from '@/components/ui/Pagination'
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { pluralizeRooms } from '@/lib/format'
import { useDeleteHotel, useHotels } from '@/queries/hotels'

/** Pantalla 1: listado de hoteles con búsqueda por nombre y paginación. */
export function HotelListPage() {
  const toast = useToast()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const page = Math.max(1, Number(searchParams.get('page')) || 1)

  const [term, setTerm] = useState(search)
  const debouncedTerm = useDebouncedValue(term.trim(), 300)

  // La búsqueda vive en la URL: se puede compartir y sobrevive a recargar.
  useEffect(() => {
    if (debouncedTerm === search) {
      return
    }

    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (debouncedTerm) next.set('search', debouncedTerm)
        else next.delete('search')
        next.delete('page')
        return next
      },
      { replace: true },
    )
  }, [debouncedTerm, search, setSearchParams])

  const hotels = useHotels({ search: search || undefined, page })
  const deleteHotel = useDeleteHotel()
  const [deleting, setDeleting] = useState<Hotel | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const goToPage = (nextPage: number) => {
    setSearchParams((current) => {
      const next = new URLSearchParams(current)
      if (nextPage > 1) next.set('page', String(nextPage))
      else next.delete('page')
      return next
    })
  }

  const confirmDelete = async () => {
    if (!deleting) return

    try {
      await deleteHotel.mutateAsync(deleting.id)
      toast.success(`Hotel "${deleting.name}" eliminado.`)
      // Si era el último de la página, se vuelve a la anterior.
      if (hotels.data?.data.length === 1 && page > 1) goToPage(page - 1)
    } catch (error) {
      setDeleteError(error instanceof ApiError ? error.message : 'No se pudo eliminar el hotel.')
    } finally {
      setDeleting(null)
    }
  }

  return (
    <>
      <PageHeader
        title="Hoteles"
        description="Hoteles de la compañía y sus habitaciones configuradas."
        actions={<LinkButton to="/hoteles/nuevo">Nuevo hotel</LinkButton>}
      />

      {deleteError && (
        <div className="mb-4">
          <Alert title="No se pudo eliminar el hotel">{deleteError}</Alert>
        </div>
      )}

      <Card>
        <div className="border-b border-slate-200 p-4">
          <label htmlFor="hotel-search" className="sr-only">
            Buscar hotel por nombre
          </label>
          <input
            id="hotel-search"
            type="search"
            value={term}
            onChange={(event) => setTerm(event.target.value)}
            placeholder="Buscar por nombre…"
            className="h-10 w-full max-w-sm rounded-lg border border-slate-300 px-3 text-sm shadow-sm placeholder:text-slate-400 focus:border-brand-600 focus:outline-2 focus:outline-brand-600/30"
          />
        </div>

        {hotels.isPending ? (
          <LoadingState label="Cargando hoteles…" />
        ) : hotels.isError ? (
          <ErrorState message={hotels.error.message} onRetry={() => void hotels.refetch()} />
        ) : hotels.data.data.length === 0 ? (
          search ? (
            <EmptyState title={`No hay hoteles que coincidan con "${search}".`}>Prueba con otro nombre.</EmptyState>
          ) : (
            <EmptyState title="Aún no hay hoteles registrados.">
              <LinkButton to="/hoteles/nuevo" variant="secondary" size="sm" className="mt-2">
                Registrar el primero
              </LinkButton>
            </EmptyState>
          )
        ) : (
          <>
            <div className={hotels.isPlaceholderData ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
              <HotelsTable hotels={hotels.data.data} onDelete={setDeleting} />
            </div>
            <Pagination meta={hotels.data.meta} onPageChange={goToPage} itemsLabel="hoteles" />
          </>
        )}
      </Card>

      <ConfirmDialog
        open={deleting !== null}
        title="¿Eliminar este hotel?"
        pending={deleteHotel.isPending}
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          setDeleteError(null)
          void confirmDelete()
        }}
      >
        {deleting && (
          <p>
            Se eliminará <strong className="text-slate-900">{deleting.name}</strong>
            {deleting.rooms_configured > 0 && <> junto con sus {pluralizeRooms(deleting.rooms_configured)} configuradas</>}.
            Esta acción no se puede deshacer.
          </p>
        )}
      </ConfirmDialog>
    </>
  )
}

function HotelsTable({ hotels, onDelete }: { hotels: Hotel[]; onDelete: (hotel: Hotel) => void }) {
  return (
    <table className="w-full table-fixed text-sm">
      <caption className="sr-only">Listado de hoteles</caption>
      <colgroup>
        <col className="w-[30%]" />
        <col className="w-[15%]" />
        <col className="w-[14%]" />
        <col className="w-[17%]" />
        <col className="w-[24%]" />
      </colgroup>
      <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
        <tr>
          <th scope="col" className="px-6 py-3">
            Hotel
          </th>
          <th scope="col" className="px-4 py-3">
            Ciudad
          </th>
          <th scope="col" className="px-4 py-3">
            NIT
          </th>
          <th scope="col" className="px-4 py-3">
            Configuradas / máximo
          </th>
          <th scope="col" className="px-6 py-3">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {hotels.map((hotel) => (
          <tr key={hotel.id} className="hover:bg-slate-50">
            <td className="px-6 py-3">
              <Link
                to={`/hoteles/${hotel.id}`}
                className="block truncate font-medium text-slate-900 hover:text-brand-700"
                title={hotel.name}
              >
                {hotel.name}
              </Link>
              <span className="block truncate text-xs text-slate-500" title={hotel.address}>
                {hotel.address}
              </span>
            </td>
            <td className="truncate px-4 py-3" title={hotel.city.name}>
              {hotel.city.name}
            </td>
            <td className="truncate px-4 py-3 tabular-nums">{hotel.nit}</td>
            <td className="px-4 py-3">
              <CapacityBar configured={hotel.rooms_configured} max={hotel.max_rooms} compact />
            </td>
            <td className="px-6 py-2">
              <div className="flex justify-end gap-1">
                <LinkButton to={`/hoteles/${hotel.id}`} variant="ghost" size="sm" aria-label={`Ver ${hotel.name}`}>
                  Ver
                </LinkButton>
                <LinkButton to={`/hoteles/${hotel.id}/editar`} variant="ghost" size="sm" aria-label={`Editar ${hotel.name}`}>
                  Editar
                </LinkButton>
                <Button
                  variant="danger-ghost"
                  size="sm"
                  onClick={() => onDelete(hotel)}
                  aria-label={`Eliminar ${hotel.name}`}
                >
                  Eliminar
                </Button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
