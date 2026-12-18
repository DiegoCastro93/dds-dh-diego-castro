import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'
import { makeHotel, makeRoom } from '@/test/fixtures'
import { renderApp } from '@/test/render'
import { API, db, resetDb, server } from '@/test/server'

const optionNames = (select: HTMLElement) => within(select).getAllByRole('option').map((option) => option.textContent)

/** Hotel con 10 habitaciones máximo y 8 configuradas (Estándar Sencilla): quedan 2. */
function hotelWithTwoFree() {
  resetDb([makeHotel({ id: 1, name: 'Decameron Barú', max_rooms: 10, rooms: [makeRoom(1, 1, 8, 'STANDARD', 'SINGLE')] })])
}

describe('Detalle del hotel', () => {
  it('muestra los datos, "Configuradas X de Y" y la tabla de habitaciones', async () => {
    renderApp('/hoteles/1')

    expect(await screen.findByRole('heading', { name: 'DECAMERON CARTAGENA' })).toBeInTheDocument()
    expect(screen.getByText('Configuradas 42 de 42')).toBeInTheDocument()
    expect(screen.getByText('12345678-9')).toBeInTheDocument()

    const rows = within(screen.getByRole('table', { name: 'Habitaciones configuradas' })).getAllByRole('row').slice(1)
    expect(rows.map((row) => within(row).getAllByRole('cell').slice(0, 3).map((cell) => cell.textContent))).toEqual([
      ['25', 'Estándar', 'Sencilla'],
      ['12', 'Junior', 'Triple'],
      ['5', 'Estándar', 'Doble'],
    ])
  })

  it('desactiva el formulario cuando el hotel está completo', async () => {
    renderApp('/hoteles/1')

    expect(await screen.findByText('Capacidad completa', { selector: 'p' })).toBeInTheDocument()
    expect(screen.getByLabelText('Tipo de habitación')).toBeDisabled()
    expect(screen.getByLabelText('Cantidad')).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Agregar' })).toBeDisabled()
  })

  it('filtra las acomodaciones según el tipo y limpia la elección al cambiar de tipo', async () => {
    hotelWithTwoFree()
    const { user } = renderApp('/hoteles/1')
    const type = await screen.findByLabelText('Tipo de habitación')
    const accommodation = screen.getByLabelText('Acomodación')

    expect(accommodation).toBeDisabled()

    await user.selectOptions(type, 'Junior')
    expect(optionNames(accommodation)).toEqual(['Selecciona una acomodación', 'Triple', 'Cuádruple'])

    await user.selectOptions(accommodation, 'Cuádruple')
    await user.selectOptions(type, 'Suite')

    expect(optionNames(accommodation)).toEqual(['Selecciona una acomodación', 'Sencilla', 'Doble', 'Triple'])
    expect(accommodation).toHaveValue('')
  })

  it('marca como no disponible la combinación que el hotel ya tiene', async () => {
    hotelWithTwoFree()
    const { user } = renderApp('/hoteles/1')

    await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Estándar')

    expect(screen.getByRole('option', { name: 'Sencilla (ya configurada)' })).toBeDisabled()
    expect(screen.getByRole('option', { name: 'Doble' })).toBeEnabled()
  })

  it('no deja agregar más habitaciones de las disponibles', async () => {
    hotelWithTwoFree()
    const posted = vi.fn()
    server.use(http.post(`${API}/hotels/1/rooms`, posted))
    const { user } = renderApp('/hoteles/1')

    await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Suite')
    await user.selectOptions(screen.getByLabelText('Acomodación'), 'Doble')
    await user.type(screen.getByLabelText('Cantidad'), '3')
    await user.click(screen.getByRole('button', { name: 'Agregar' }))

    expect(await screen.findByText('Solo quedan 2 habitaciones disponibles en el hotel.')).toBeInTheDocument()
    expect(screen.getByLabelText('Cantidad')).toHaveAccessibleDescription(/Solo quedan 2/)
    expect(posted).not.toHaveBeenCalled()
  })

  it('agrega habitaciones y actualiza el total configurado', async () => {
    hotelWithTwoFree()
    const { user } = renderApp('/hoteles/1')

    await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Suite')
    await user.selectOptions(screen.getByLabelText('Acomodación'), 'Doble')
    await user.type(screen.getByLabelText('Cantidad'), '2')
    await user.click(screen.getByRole('button', { name: 'Agregar' }))

    expect(await screen.findByText('Configuradas 10 de 10')).toBeInTheDocument()
    expect(screen.getByText('Se agregaron 2 habitaciones.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar Suite Doble' })).toBeInTheDocument()
    expect(db.hotels[0].rooms).toHaveLength(2)
    // El hotel quedó completo: el formulario se desactiva.
    expect(screen.getByLabelText('Tipo de habitación')).toBeDisabled()
  })

  it('muestra bajo el campo el error 422 del backend', async () => {
    hotelWithTwoFree()
    server.use(
      http.post(`${API}/hotels/1/rooms`, () =>
        HttpResponse.json(
          {
            message: 'El hotel ya tiene habitaciones de ese tipo con esa acomodación.',
            errors: { accommodation_id: ['El hotel ya tiene habitaciones de ese tipo con esa acomodación.'] },
          },
          { status: 422 },
        ),
      ),
    )
    const { user } = renderApp('/hoteles/1')

    await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Junior')
    await user.selectOptions(screen.getByLabelText('Acomodación'), 'Triple')
    await user.type(screen.getByLabelText('Cantidad'), '1')
    await user.click(screen.getByRole('button', { name: 'Agregar' }))

    expect(await screen.findByLabelText('Acomodación')).toHaveAccessibleDescription(
      'El hotel ya tiene habitaciones de ese tipo con esa acomodación.',
    )
  })

  it('edita un registro con el mismo formulario, contando sus propias habitaciones como disponibles', async () => {
    hotelWithTwoFree()
    const { user } = renderApp('/hoteles/1')

    await user.click(await screen.findByRole('button', { name: 'Editar Estándar Sencilla' }))

    expect(screen.getByRole('heading', { name: 'Editar habitaciones' })).toBeInTheDocument()
    const quantity = screen.getByLabelText('Cantidad')
    expect(quantity).toHaveValue(8)
    expect(quantity).toHaveAccessibleDescription('Puedes asignar hasta 10 habitaciones.')

    await user.clear(quantity)
    await user.type(quantity, '10')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('Configuradas 10 de 10')).toBeInTheDocument()
    expect(screen.getByText('Habitaciones actualizadas.')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Agregar habitaciones' })).toBeInTheDocument()
  })

  it('pide confirmación antes de eliminar habitaciones', async () => {
    const { user } = renderApp('/hoteles/1')

    await user.click(await screen.findByRole('button', { name: 'Eliminar Estándar Doble' }))
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar estas habitaciones?' })
    expect(dialog).toHaveTextContent('5 habitaciones Estándar · Doble')

    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Configuradas 37 de 42')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Eliminar Estándar Doble' })).not.toBeInTheDocument()
    // Con cupo libre, el formulario vuelve a estar activo.
    await waitFor(() => expect(screen.getByLabelText('Tipo de habitación')).toBeEnabled())
  })

  it('elimina el hotel tras confirmar y vuelve al listado', async () => {
    const { user, router } = renderApp('/hoteles/1')

    await user.click(await screen.findByRole('button', { name: 'Eliminar hotel' }))
    await user.click(within(screen.getByRole('dialog', { name: '¿Eliminar este hotel?' })).getByRole('button', { name: 'Eliminar' }))

    expect(await screen.findByText('Aún no hay hoteles registrados.')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/hoteles')
  })

  describe('reinicio del formulario de habitaciones', () => {
    /** Tipo, acomodación y cantidad deben quedar vacíos, listos para un alta nueva. */
    function expectEmptyAddForm() {
      expect(screen.getByRole('heading', { name: 'Agregar habitaciones' })).toBeInTheDocument()
      expect(screen.getByLabelText('Tipo de habitación')).toHaveValue('')
      expect(screen.getByLabelText('Acomodación')).toHaveValue('')
      expect(screen.getByLabelText('Cantidad')).toHaveValue(null)
    }

    it('queda vacío después de agregar habitaciones', async () => {
      resetDb([makeHotel({ id: 1, max_rooms: 20, rooms: [makeRoom(1, 1, 8, 'STANDARD', 'SINGLE')] })])
      const { user } = renderApp('/hoteles/1')

      await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Suite')
      await user.selectOptions(screen.getByLabelText('Acomodación'), 'Doble')
      await user.type(screen.getByLabelText('Cantidad'), '8')
      await user.click(screen.getByRole('button', { name: 'Agregar' }))

      expect(await screen.findByText('Configuradas 16 de 20')).toBeInTheDocument()
      expectEmptyAddForm()
    })

    it('queda vacío al eliminar habitaciones de un hotel que se había llenado', async () => {
      // Se llena el hotel (el formulario se desactiva) y luego se libera cupo.
      resetDb([makeHotel({ id: 1, max_rooms: 10, rooms: [makeRoom(1, 1, 2, 'STANDARD', 'SINGLE')] })])
      const { user } = renderApp('/hoteles/1')

      await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Junior')
      await user.selectOptions(screen.getByLabelText('Acomodación'), 'Triple')
      await user.type(screen.getByLabelText('Cantidad'), '8')
      await user.click(screen.getByRole('button', { name: 'Agregar' }))
      expect(await screen.findByText('Configuradas 10 de 10')).toBeInTheDocument()

      await user.click(screen.getByRole('button', { name: 'Eliminar Estándar Sencilla' }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }))

      expect(await screen.findByText('Configuradas 8 de 10')).toBeInTheDocument()
      await waitFor(() => expect(screen.getByLabelText('Tipo de habitación')).toBeEnabled())
      expectEmptyAddForm()
    })

    it('descarta lo que se estaba escribiendo al eliminar otra fila', async () => {
      resetDb([makeHotel({ id: 1, max_rooms: 20, rooms: [makeRoom(1, 1, 8, 'STANDARD', 'SINGLE')] })])
      const { user } = renderApp('/hoteles/1')

      await user.selectOptions(await screen.findByLabelText('Tipo de habitación'), 'Suite')
      await user.selectOptions(screen.getByLabelText('Acomodación'), 'Triple')
      await user.type(screen.getByLabelText('Cantidad'), '3')
      await user.click(screen.getByRole('button', { name: 'Eliminar Estándar Sencilla' }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }))

      expect(await screen.findByText('Configuradas 0 de 20')).toBeInTheDocument()
      expectEmptyAddForm()
    })

    it('vuelve al alta vacía después de guardar una edición', async () => {
      hotelWithTwoFree()
      const { user } = renderApp('/hoteles/1')

      await user.click(await screen.findByRole('button', { name: 'Editar Estándar Sencilla' }))
      await user.clear(screen.getByLabelText('Cantidad'))
      await user.type(screen.getByLabelText('Cantidad'), '9')
      await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

      expect(await screen.findByText('Configuradas 9 de 10')).toBeInTheDocument()
      expectEmptyAddForm()
    })

    it('sale del modo edición si se elimina la fila que se estaba editando', async () => {
      hotelWithTwoFree()
      const { user } = renderApp('/hoteles/1')

      await user.click(await screen.findByRole('button', { name: 'Editar Estándar Sencilla' }))
      expect(screen.getByLabelText('Cantidad')).toHaveValue(8)

      await user.click(screen.getByRole('button', { name: 'Eliminar Estándar Sencilla' }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }))

      expect(await screen.findByText('Configuradas 0 de 10')).toBeInTheDocument()
      expect(screen.queryByRole('heading', { name: 'Editar habitaciones' })).not.toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Cancelar' })).not.toBeInTheDocument()
      expectEmptyAddForm()
    })

    it('mantiene el modo edición si se elimina otra fila, con los datos guardados del registro', async () => {
      resetDb([
        makeHotel({ id: 1, max_rooms: 20, rooms: [makeRoom(1, 1, 8, 'STANDARD', 'SINGLE'), makeRoom(2, 1, 4, 'SUITE', 'DOUBLE')] }),
      ])
      const { user } = renderApp('/hoteles/1')

      await user.click(await screen.findByRole('button', { name: 'Editar Estándar Sencilla' }))
      await user.clear(screen.getByLabelText('Cantidad'))
      await user.type(screen.getByLabelText('Cantidad'), '1')
      await user.click(screen.getByRole('button', { name: 'Eliminar Suite Doble' }))
      await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }))

      expect(await screen.findByText('Configuradas 8 de 20')).toBeInTheDocument()
      expect(screen.getByRole('heading', { name: 'Editar habitaciones' })).toBeInTheDocument()
      expect(screen.getByLabelText('Cantidad')).toHaveValue(8)
      expect(screen.getByLabelText('Cantidad')).toHaveAccessibleDescription('Puedes asignar hasta 20 habitaciones.')
    })
  })

  it('muestra "Hotel no encontrado" para un id inexistente o inválido', async () => {
    renderApp('/hoteles/999')
    expect(await screen.findByRole('heading', { name: 'Hotel no encontrado' })).toBeInTheDocument()
  })
})
