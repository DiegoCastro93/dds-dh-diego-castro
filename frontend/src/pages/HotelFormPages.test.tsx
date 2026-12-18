import { screen, within } from '@testing-library/react'
import { http } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { renderApp } from '@/test/render'
import { API, db, server } from '@/test/server'

async function fillHotelForm(user: ReturnType<typeof renderApp>['user'], values: Partial<Record<'name' | 'address' | 'nit' | 'max', string>> & { city?: string }) {
  if (values.name !== undefined) await user.type(screen.getByLabelText('Nombre'), values.name)
  if (values.address !== undefined) await user.type(screen.getByLabelText('Dirección'), values.address)
  if (values.city !== undefined) await user.selectOptions(screen.getByLabelText('Ciudad'), values.city)
  if (values.nit !== undefined) await user.type(screen.getByLabelText('NIT'), values.nit)
  if (values.max !== undefined) await user.type(screen.getByLabelText('Número máximo de habitaciones'), values.max)
}

describe('Crear hotel', () => {
  it('valida en el navegador con mensajes en español, sin llamar a la API', async () => {
    const posted = vi.fn()
    server.use(http.post(`${API}/hotels`, posted))
    const { user } = renderApp('/hoteles/nuevo')
    await screen.findByLabelText('Ciudad')

    await user.click(screen.getByRole('button', { name: 'Crear hotel' }))

    expect(await screen.findByText('El nombre es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('La dirección es obligatoria.')).toBeInTheDocument()
    expect(screen.getByText('Selecciona una ciudad.')).toBeInTheDocument()
    expect(screen.getByText('El NIT es obligatorio.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa el número máximo de habitaciones.')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByLabelText('Nombre')).toHaveAccessibleDescription('El nombre es obligatorio.')
    expect(posted).not.toHaveBeenCalled()
  })

  it('rechaza un NIT con formato inválido', async () => {
    const { user } = renderApp('/hoteles/nuevo')
    await screen.findByLabelText('Ciudad')

    await fillHotelForm(user, { nit: '1234-5' })
    await user.click(screen.getByRole('button', { name: 'Crear hotel' }))

    expect(await screen.findByText(/^El NIT debe tener entre 5 y 10 dígitos/)).toBeInTheDocument()
  })

  it('muestra bajo el campo el error 422 del backend', async () => {
    const { user } = renderApp('/hoteles/nuevo')
    await screen.findByLabelText('Ciudad')

    await fillHotelForm(user, { name: 'decameron cartagena', address: 'Calle 1', city: 'Cartagena', nit: '900123456-1', max: '20' })
    await user.click(screen.getByRole('button', { name: 'Crear hotel' }))

    const name = screen.getByLabelText('Nombre')
    expect(await screen.findByText('Ya existe un hotel con ese nombre.')).toBeInTheDocument()
    expect(name).toHaveAccessibleDescription('Ya existe un hotel con ese nombre.')
    expect(name).toHaveFocus()
    expect(db.hotels).toHaveLength(1)
  })

  it('crea el hotel y lleva a su detalle', async () => {
    const { user, router } = renderApp('/hoteles/nuevo')
    await screen.findByLabelText('Ciudad')

    await fillHotelForm(user, { name: '  Decameron   Barú ', address: 'Km 13 vía Barú', city: 'Barú', nit: '900123456-1', max: '30' })
    await user.click(screen.getByRole('button', { name: 'Crear hotel' }))

    expect(await screen.findByRole('heading', { name: 'Decameron Barú' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/hoteles/2')
    expect(screen.getByText('Hotel "Decameron Barú" creado.')).toBeInTheDocument()
    expect(screen.getByText('Configuradas 0 de 30')).toBeInTheDocument()
    expect(db.hotels[1]).toMatchObject({ name: 'Decameron Barú', nit: '900123456-1', max_rooms: 30, city: { name: 'Barú' } })
  })
})

describe('Editar hotel', () => {
  it('carga los datos actuales e indica cuántas habitaciones ya hay configuradas', async () => {
    renderApp('/hoteles/1/editar')

    expect(await screen.findByLabelText('Nombre')).toHaveValue('DECAMERON CARTAGENA')
    expect(screen.getByLabelText('Ciudad')).toHaveDisplayValue('Cartagena')
    expect(screen.getByLabelText('NIT')).toHaveValue('12345678-9')
    expect(screen.getByLabelText('Número máximo de habitaciones')).toHaveValue(42)
    expect(screen.getByLabelText('Número máximo de habitaciones')).toHaveAccessibleDescription('Ya hay 42 configuradas.')
  })

  it('no deja bajar el máximo por debajo de las habitaciones configuradas', async () => {
    const updated = vi.fn()
    server.use(http.put(`${API}/hotels/1`, updated))
    const { user } = renderApp('/hoteles/1/editar')
    const maxRooms = await screen.findByLabelText('Número máximo de habitaciones')

    await user.clear(maxRooms)
    await user.type(maxRooms, '41')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No puede ser menor que las 42 habitaciones ya configuradas.')).toBeInTheDocument()
    expect(updated).not.toHaveBeenCalled()
  })

  it('guarda los cambios y vuelve al detalle', async () => {
    const { user, router } = renderApp('/hoteles/1/editar')
    const maxRooms = await screen.findByLabelText('Número máximo de habitaciones')

    await user.clear(maxRooms)
    await user.type(maxRooms, '50')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Configuradas 42 de 50')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/hoteles/1')
    expect(screen.getByText('Hotel "DECAMERON CARTAGENA" actualizado.')).toBeInTheDocument()
  })

  it('muestra "Hotel no encontrado" si el hotel no existe', async () => {
    renderApp('/hoteles/999/editar')

    const notFound = await screen.findByRole('heading', { name: 'Hotel no encontrado' })
    expect(within(notFound.parentElement!).getByRole('link', { name: 'Ir al listado de hoteles' })).toBeInTheDocument()
  })
})
