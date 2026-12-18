import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import type { City, HotelInput } from '@/api/types'
import { Alert } from '@/components/ui/Alert'
import { Button, LinkButton } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { SelectField, TextField } from '@/components/ui/FormField'
import { applyServerErrors } from '@/lib/serverErrors'
import { hotelSchema, MAX_ROOMS_LIMIT, type HotelFormOutput, type HotelFormValues } from '@/schemas/hotel'

const FIELDS = ['name', 'address', 'city_id', 'nit', 'max_rooms'] as const

/** Datos actuales del hotel, al editar. */
export interface HotelFormInitial {
  name: string
  address: string
  nit: string
  max_rooms: number
  rooms_configured: number
  city: City
}

interface HotelFormProps {
  cities: City[]
  /** Hotel que se edita; sin él, el formulario es de alta. */
  hotel?: HotelFormInitial
  submitLabel: string
  cancelTo: string
  /** Guarda los datos. Si lanza un error 422, se muestra bajo cada campo. */
  onSubmit: (input: HotelInput) => Promise<unknown>
}

/** Formulario compartido para crear y editar hoteles. */
export function HotelForm({ cities, hotel, submitLabel, cancelTo, onSubmit }: HotelFormProps) {
  const configured = hotel?.rooms_configured ?? 0
  const schema = useMemo(() => hotelSchema(configured), [configured])
  const [formError, setFormError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<HotelFormValues, unknown, HotelFormOutput>({
    resolver: zodResolver(schema),
    defaultValues: hotel
      ? { name: hotel.name, address: hotel.address, city_id: String(hotel.city.id), nit: hotel.nit, max_rooms: hotel.max_rooms }
      : { name: '', address: '', city_id: '', nit: '' },
  })

  const submit = handleSubmit(async (values) => {
    setFormError(null)

    try {
      await onSubmit(values)
    } catch (error) {
      setFormError(applyServerErrors(error, setError, FIELDS))
    }
  })

  return (
    <Card className="max-w-3xl">
      <form noValidate onSubmit={submit}>
        <div className="space-y-5 p-6">
          {formError && <Alert title="No se pudo guardar el hotel">{formError}</Alert>}

          <TextField label="Nombre" placeholder="DECAMERON CARTAGENA" autoComplete="off" error={errors.name?.message} {...register('name')} />

          <div className="grid gap-5 sm:grid-cols-2">
            <TextField label="Dirección" placeholder="CALLE 23 58-25" autoComplete="off" error={errors.address?.message} {...register('address')} />

            <SelectField label="Ciudad" error={errors.city_id?.message} {...register('city_id')}>
              <option value="">Selecciona una ciudad</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </SelectField>

            <TextField
              label="NIT"
              placeholder="12345678-9"
              autoComplete="off"
              hint="Entre 5 y 10 dígitos, guion y dígito de verificación."
              error={errors.nit?.message}
              {...register('nit')}
            />

            <TextField
              label="Número máximo de habitaciones"
              type="number"
              inputMode="numeric"
              min={Math.max(1, configured)}
              max={MAX_ROOMS_LIMIT}
              step={1}
              placeholder="42"
              hint={configured > 0 ? `Ya hay ${configured} ${configured === 1 ? 'configurada' : 'configuradas'}.` : undefined}
              error={errors.max_rooms?.message}
              {...register('max_rooms', { valueAsNumber: true })}
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4">
          <LinkButton to={cancelTo} variant="secondary">
            Cancelar
          </LinkButton>
          <Button type="submit" loading={isSubmitting}>
            {submitLabel}
          </Button>
        </div>
      </form>
    </Card>
  )
}
