import type { HotelRoom } from '@/api/types'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/States'
import { formatNumber } from '@/lib/format'

interface RoomsTableProps {
  rooms: HotelRoom[]
  editingId: number | null
  onEdit: (room: HotelRoom) => void
  onDelete: (room: HotelRoom) => void
}

/** Habitaciones configuradas del hotel: cantidad, tipo y acomodación. */
export function RoomsTable({ rooms, editingId, onEdit, onDelete }: RoomsTableProps) {
  if (rooms.length === 0) {
    return (
      <EmptyState title="Este hotel aún no tiene habitaciones configuradas.">
        Usa el formulario para agregar las primeras.
      </EmptyState>
    )
  }

  return (
    <table className="w-full table-fixed text-sm">
      <caption className="sr-only">Habitaciones configuradas</caption>
      <colgroup>
        <col className="w-28" />
        <col />
        <col />
        <col className="w-44" />
      </colgroup>
      <thead className="bg-slate-50 text-left text-xs font-semibold tracking-wide text-slate-500 uppercase">
        <tr>
          <th scope="col" className="px-5 py-3 text-right">
            Cantidad
          </th>
          <th scope="col" className="px-5 py-3">
            Tipo
          </th>
          <th scope="col" className="px-5 py-3">
            Acomodación
          </th>
          <th scope="col" className="px-5 py-3">
            <span className="sr-only">Acciones</span>
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-100">
        {rooms.map((room) => (
          <tr key={room.id} className={room.id === editingId ? 'bg-brand-50' : 'hover:bg-slate-50'}>
            <td className="px-5 py-3 text-right font-semibold tabular-nums text-slate-900">{formatNumber(room.quantity)}</td>
            <td className="truncate px-5 py-3">{room.room_type.name}</td>
            <td className="truncate px-5 py-3">{room.accommodation.name}</td>
            <td className="px-5 py-2 text-right">
              <div className="flex justify-end gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => onEdit(room)}
                  aria-label={`Editar ${room.room_type.name} ${room.accommodation.name}`}
                >
                  Editar
                </Button>
                <Button
                  variant="danger-ghost"
                  size="sm"
                  onClick={() => onDelete(room)}
                  aria-label={`Eliminar ${room.room_type.name} ${room.accommodation.name}`}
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
