import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ApiError } from '@/api/client'
import type { HotelDetail, HotelRoom, RoomType } from '@/api/types'
import { useToast } from '@/components/toast/ToastContext'
import { Alert } from '@/components/ui/Alert'
import { Button, LinkButton } from '@/components/ui/Button'
import { CapacityBar } from '@/components/ui/CapacityBar'
import { Card } from '@/components/ui/Card'
import { ConfirmDialog } from '@/components/ui/ConfirmDialog'
import { PageHeader } from '@/components/ui/PageHeader'
import { ErrorState, LoadingState } from '@/components/ui/States'
import { RoomForm } from '@/features/rooms/RoomForm'
import { RoomsTable } from '@/features/rooms/RoomsTable'
import { useHotelId } from '@/hooks/useHotelId'
import { formatNumber, pluralizeRooms } from '@/lib/format'
import { useRoomTypes } from '@/queries/catalogs'
import { useDeleteHotel, useHotel } from '@/queries/hotels'
import { useDeleteRoom } from '@/queries/rooms'
import { HotelNotFound } from './NotFoundPage'

/** Pantalla 3: datos del hotel, habitaciones configuradas y formulario para agregar. */
export function HotelDetailPage() {
  const id = useHotelId()

  return id === null ? <HotelNotFound /> : <HotelDetailView id={id} />
}

function HotelDetailView({ id }: { id: number }) {
  const hotel = useHotel(id)
  const roomTypes = useRoomTypes()

  if (hotel.error instanceof ApiError && hotel.error.isNotFound) {
    return <HotelNotFound />
  }

  if (hotel.isPending || roomTypes.isPending) {
    return <LoadingState label="Cargando hotel…" />
  }

  if (hotel.isError || roomTypes.isError) {
    return (
      <ErrorState
        message={(hotel.error ?? roomTypes.error)?.message ?? ''}
        onRetry={() => void Promise.all([hotel.refetch(), roomTypes.refetch()])}
      />
    )
  }

  return <HotelDetailContent hotel={hotel.data} roomTypes={roomTypes.data} />
}

function HotelDetailContent({ hotel, roomTypes }: { hotel: HotelDetail; roomTypes: RoomType[] }) {
  const navigate = useNavigate()
  const toast = useToast()
  const deleteHotel = useDeleteHotel()
  const deleteRoom = useDeleteRoom(hotel.id)

  const [editingId, setEditingId] = useState<number | null>(null)
  // Cambiarla vuelve a montar el formulario de habitaciones, que queda vacío.
  const [roomFormVersion, setRoomFormVersion] = useState(0)
  const resetRoomForm = () => setRoomFormVersion((version) => version + 1)
  const [deletingRoom, setDeletingRoom] = useState<HotelRoom | null>(null)
  const [deletingHotel, setDeletingHotel] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  // Se busca en los datos frescos: si el registro desaparece, se sale de la edición.
  const editing = hotel.rooms.find((room) => room.id === editingId) ?? null

  const confirmDeleteRoom = async () => {
    if (!deletingRoom) return
    setActionError(null)

    try {
      await deleteRoom.mutateAsync(deletingRoom.id)
      toast.success(`Se eliminaron ${pluralizeRooms(deletingRoom.quantity)} ${deletingRoom.room_type.name} · ${deletingRoom.accommodation.name}.`)
      // Si se borró la fila en edición, se vuelve al alta; si no, se conserva la
      // edición, recargada con los datos guardados (cambia el cupo disponible).
      if (editingId === deletingRoom.id) setEditingId(null)
      resetRoomForm()
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : 'No se pudieron eliminar las habitaciones.')
    } finally {
      setDeletingRoom(null)
    }
  }

  const confirmDeleteHotel = async () => {
    setActionError(null)

    try {
      await deleteHotel.mutateAsync(hotel.id)
      toast.success(`Hotel "${hotel.name}" eliminado.`)
      navigate('/hoteles')
    } catch (error) {
      setActionError(error instanceof ApiError ? error.message : 'No se pudo eliminar el hotel.')
      setDeletingHotel(false)
    }
  }

  return (
    <>
      <PageHeader
        title={hotel.name}
        description={`${hotel.city.name} · ${hotel.address}`}
        back={{ to: '/hoteles', label: 'Hoteles' }}
        actions={
          <>
            <LinkButton to={`/hoteles/${hotel.id}/editar`} variant="secondary">
              Editar hotel
            </LinkButton>
            <Button variant="danger" onClick={() => setDeletingHotel(true)}>
              Eliminar hotel
            </Button>
          </>
        }
      />

      {actionError && (
        <div className="mb-4">
          <Alert>{actionError}</Alert>
        </div>
      )}

      <div className="mb-6 grid gap-6 lg:grid-cols-3">
        <Card className="flex items-center p-5 lg:col-span-2">
          <h2 className="sr-only">Datos del hotel</h2>
          <dl className="grid w-full grid-cols-2 gap-x-6 gap-y-4 text-sm xl:grid-cols-4">
            <HotelFact label="Ciudad" value={hotel.city.name} />
            <HotelFact label="Dirección" value={hotel.address} />
            <HotelFact label="NIT" value={hotel.nit} />
            <HotelFact label="Máximo de habitaciones" value={formatNumber(hotel.max_rooms)} />
          </dl>
        </Card>

        <Card className="p-5">
          <h2 className="text-sm font-medium text-slate-500">Habitaciones</h2>
          <p className="mt-1 text-lg font-semibold text-slate-900">
            Configuradas {formatNumber(hotel.rooms_configured)} de {formatNumber(hotel.max_rooms)}
          </p>
          <div className="mt-3">
            <CapacityBar configured={hotel.rooms_configured} max={hotel.max_rooms} />
          </div>
          <p className="mt-2 text-sm text-slate-500">
            {hotel.rooms_available > 0 ? `Quedan ${pluralizeRooms(hotel.rooms_available)} por configurar.` : 'Capacidad completa.'}
          </p>
        </Card>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-3">
        <Card className="overflow-hidden lg:col-span-2" aria-labelledby="rooms-title">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 id="rooms-title" className="font-semibold text-slate-900">
              Habitaciones configuradas
            </h2>
          </div>
          <RoomsTable
            rooms={hotel.rooms}
            editingId={editingId}
            onEdit={(room) => setEditingId(room.id)}
            onDelete={setDeletingRoom}
          />
        </Card>

        <RoomForm
          key={`${editing?.id ?? 'new'}-${roomFormVersion}`}
          hotel={hotel}
          roomTypes={roomTypes}
          editing={editing}
          onSaved={() => {
            setEditingId(null)
            resetRoomForm()
          }}
          onCancelEdit={() => setEditingId(null)}
        />
      </div>

      <ConfirmDialog
        open={deletingRoom !== null}
        title="¿Eliminar estas habitaciones?"
        pending={deleteRoom.isPending}
        onCancel={() => setDeletingRoom(null)}
        onConfirm={() => void confirmDeleteRoom()}
      >
        {deletingRoom && (
          <p>
            Se eliminarán{' '}
            <strong className="text-slate-900">
              {pluralizeRooms(deletingRoom.quantity)} {deletingRoom.room_type.name} · {deletingRoom.accommodation.name}
            </strong>{' '}
            de este hotel.
          </p>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={deletingHotel}
        title="¿Eliminar este hotel?"
        pending={deleteHotel.isPending}
        onCancel={() => setDeletingHotel(false)}
        onConfirm={() => void confirmDeleteHotel()}
      >
        <p>
          Se eliminará <strong className="text-slate-900">{hotel.name}</strong>
          {hotel.rooms_configured > 0 && <> junto con sus {pluralizeRooms(hotel.rooms_configured)} configuradas</>}. Esta
          acción no se puede deshacer.
        </p>
      </ConfirmDialog>
    </>
  )
}

function HotelFact({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-0.5 truncate font-medium text-slate-900" title={value}>
        {value}
      </dd>
    </div>
  )
}
