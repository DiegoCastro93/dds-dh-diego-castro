import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm, useWatch, type DefaultValues } from 'react-hook-form'
import type { HotelDetail, HotelRoom, RoomType } from '@/api/types'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField, TextField } from '@/components/ui/FormField'
import { useToast } from '@/components/toast/ToastContext'
import { pluralizeRooms } from '@/lib/format'
import { allowedAccommodations, assignableRooms, isCombinationTaken } from '@/lib/rooms'
import { applyServerErrors } from '@/lib/serverErrors'
import { useCreateRoom, useUpdateRoom } from '@/queries/rooms'
import { roomSchema, type RoomFormOutput, type RoomFormValues } from '@/schemas/room'

const FIELDS = ['quantity', 'room_type_id', 'accommodation_id'] as const

const EMPTY: DefaultValues<RoomFormValues> = { room_type_id: '', accommodation_id: '', quantity: undefined }

interface RoomFormProps {
  hotel: HotelDetail
  roomTypes: RoomType[]
  /** Registro que se edita; null para agregar. */
  editing: HotelRoom | null
  /**
   * Se llama tras agregar o editar con éxito. El padre vuelve a montar el
   * formulario (nueva `key`), así queda vacío por completo: valores, errores y alertas.
   */
  onSaved: () => void
  /** Cancela la edición. */
  onCancelEdit: () => void
}

/**
 * Formulario para agregar o editar habitaciones. La acomodación se filtra según
 * el tipo elegido y la cantidad no puede superar las habitaciones disponibles.
 */
export function RoomForm({ hotel, roomTypes, editing, onSaved, onCancelEdit }: RoomFormProps) {
  const toast = useToast()
  const createRoom = useCreateRoom(hotel.id)
  const updateRoom = useUpdateRoom(hotel.id)
  const [formError, setFormError] = useState<string | null>(null)

  const available = assignableRooms(hotel, editing)
  const full = editing === null && available === 0
  const schema = useMemo(() => roomSchema({ roomTypes, available }), [roomTypes, available])

  const {
    register,
    handleSubmit,
    setError,
    setValue,
    getValues,
    control,
    formState: { errors, isSubmitting },
  } = useForm<RoomFormValues, unknown, RoomFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: editing
      ? {
          room_type_id: String(editing.room_type.id),
          accommodation_id: String(editing.accommodation.id),
          quantity: editing.quantity,
        }
      : EMPTY,
  })

  const roomTypeId = Number(useWatch({ control, name: 'room_type_id' }))
  const accommodations = allowedAccommodations(roomTypes, roomTypeId)

  const submit = handleSubmit(async (input) => {
    setFormError(null)

    try {
      if (editing) {
        await updateRoom.mutateAsync({ roomId: editing.id, input })
        toast.success('Habitaciones actualizadas.')
      } else {
        await createRoom.mutateAsync(input)
        toast.success(`Se agregaron ${pluralizeRooms(input.quantity)}.`)
      }

      onSaved()
    } catch (error) {
      setFormError(applyServerErrors(error, setError, FIELDS))
    }
  })

  const typeField = register('room_type_id', {
    // Al cambiar el tipo, se limpia la acomodación si ya no está permitida.
    onChange: () => {
      const allowed = allowedAccommodations(roomTypes, Number(getValues('room_type_id')))

      if (!allowed.some((accommodation) => accommodation.id === Number(getValues('accommodation_id')))) {
        setValue('accommodation_id', '')
      }
    },
  })

  return (
    <Card aria-labelledby="room-form-title">
      <form noValidate onSubmit={submit}>
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 id="room-form-title" className="font-semibold text-slate-900">
            {editing ? 'Editar habitaciones' : 'Agregar habitaciones'}
          </h2>
        </div>

        <fieldset disabled={full || isSubmitting} className="space-y-4 p-5">
          {full && (
            <Alert tone="info" title="Capacidad completa">
              El hotel ya tiene configuradas sus {hotel.max_rooms} habitaciones. Edita o elimina un registro, o aumenta el
              máximo del hotel, para agregar más.
            </Alert>
          )}
          {formError && <Alert>{formError}</Alert>}

          <SelectField label="Tipo de habitación" error={errors.room_type_id?.message} {...typeField}>
            <option value="">Selecciona un tipo</option>
            {roomTypes.map((type) => (
              <option key={type.id} value={type.id}>
                {type.name}
              </option>
            ))}
          </SelectField>

          <SelectField
            label="Acomodación"
            disabled={accommodations.length === 0}
            hint={accommodations.length === 0 ? 'Primero elige el tipo de habitación.' : undefined}
            error={errors.accommodation_id?.message}
            {...register('accommodation_id')}
          >
            <option value="">Selecciona una acomodación</option>
            {accommodations.map((accommodation) => {
              const taken = isCombinationTaken(hotel.rooms, roomTypeId, accommodation.id, editing?.id)

              return (
                <option key={accommodation.id} value={accommodation.id} disabled={taken}>
                  {accommodation.name}
                  {taken ? ' (ya configurada)' : ''}
                </option>
              )
            })}
          </SelectField>

          <TextField
            label="Cantidad"
            type="number"
            inputMode="numeric"
            min={1}
            max={Math.max(available, 1)}
            step={1}
            hint={full ? undefined : `Puedes asignar hasta ${pluralizeRooms(available)}.`}
            error={errors.quantity?.message}
            {...register('quantity', { valueAsNumber: true })}
          />
        </fieldset>

        <div className="flex justify-end gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-5 py-4">
          {editing && (
            <Button variant="secondary" onClick={onCancelEdit} disabled={isSubmitting}>
              Cancelar
            </Button>
          )}
          <Button type="submit" loading={isSubmitting} disabled={full}>
            {editing ? 'Guardar cambios' : 'Agregar'}
          </Button>
        </div>
      </form>
    </Card>
  )
}
